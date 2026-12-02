const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const { criarServidor } = require('../backend/servidor.js');
const senhas = require('../backend/senhas.js');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const { criarSessoes, VALIDADE_SEGUNDOS } = require('../backend/sessoes.js');
const { criarAutorizacao } = require('../backend/autorizacao.js');
const { criarLimitador } = require('../backend/limitador.js');
const { criarArmazenamento } = require('../backend/armazenamento.js');

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'doe-sangue-'));
const arquivo = path.join(pasta, 'banco.json');
const servidor = criarServidor({ arquivo });
let base = '';

test.before(async () => {
  await new Promise((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  base = 'http://127.0.0.1:' + servidor.address().port;
});

test.after(() => {
  servidor.close();
  servidor.closeAllConnections();
  fs.rmSync(pasta, { recursive: true, force: true });
});

async function pedir(metodo, caminho, corpo, token) {
  const cabecalhos = { 'Content-Type': 'application/json' };
  if (token) cabecalhos.Authorization = 'Bearer ' + token;
  const r = await fetch(base + caminho, {
    method: metodo,
    headers: cabecalhos,
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });
  let json = null;
  try { json = await r.json(); } catch (erro) { json = null; }
  return { status: r.status, json };
}

function pedirBruto(caminho) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: servidor.address().port, path: caminho }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
}

const entrar = async (email, senha) => (await pedir('POST', '/api/auth/login', { email, senha })).json;

const novoDoador = {
  nome: 'Rita de Souza', email: 'rita@teste.com', senha: 'senha1234', sexo: 'F', tipoSanguineo: 'B+',
  dataNascimento: '1999-04-10', cidade: 'Campina Grande', consentimento: true
};

test('senhas: bcrypt, hash diferente a cada vez e so confere a senha certa', () => {
  const a = senhas.gerar('senha1234');
  const b = senhas.gerar('senha1234');
  assert.notEqual(a, b);
  assert.match(a, /^\$2[aby]\$10\$/);
  assert.ok(senhas.conferir('senha1234', a));
  assert.equal(senhas.conferir('outrasenha', a), false);
  assert.equal(senhas.conferir('senha1234', 'lixo'), false);
  assert.equal(senhas.conferir('senha1234', ''), false);
});

test('senhas: contas antigas (scrypt) continuam entrando', () => {
  const sal = crypto.randomBytes(16);
  const antigo = 'scrypt$' + sal.toString('hex') + '$' + crypto.scryptSync('senha1234', sal, 64).toString('hex');
  assert.ok(senhas.conferir('senha1234', antigo));
  assert.equal(senhas.conferir('outrasenha', antigo), false);
  assert.equal(senhas.conferir('senha1234', 'scrypt$00$'), false);
});

test('sessoes: JWT assinado, vence em 7 dias, e o logout revoga o token', () => {
  let agora = 1000000;
  const sessoes = criarSessoes({ segredo: 'segredo-de-teste', relogio: () => agora });
  const token = sessoes.criar(7);

  const [cabecalho, corpo] = token.split('.').slice(0, 2).map((parte) => JSON.parse(Buffer.from(parte, 'base64url').toString()));
  assert.equal(cabecalho.alg, 'HS256');
  assert.equal(corpo.sub, '7');
  assert.equal(corpo.exp - corpo.iat, VALIDADE_SEGUNDOS);

  assert.equal(sessoes.usuarioDe(token), 7);
  assert.equal(sessoes.usuarioDe('token-local-7'), null);
  assert.equal(sessoes.usuarioDe(undefined), null);
  assert.equal(sessoes.usuarioDe(''), null);

  const adulterado = token.slice(0, -2) + (token.endsWith('aa') ? 'bb' : 'aa');
  assert.equal(sessoes.usuarioDe(adulterado), null);

  const deOutroSegredo = criarSessoes({ segredo: 'outro-segredo', relogio: () => agora }).criar(7);
  assert.equal(sessoes.usuarioDe(deOutroSegredo), null);

  const semAssinatura = jwt.sign({ sub: '7' }, '', { algorithm: 'none' });
  assert.equal(sessoes.usuarioDe(semAssinatura), null);

  const outro = sessoes.criar(8);
  sessoes.encerrar(outro);
  assert.equal(sessoes.usuarioDe(outro), null);
  assert.equal(sessoes.usuarioDe(token), 7); // revogar um token nao derruba os outros

  agora += VALIDADE_SEGUNDOS * 1000 + 1000;
  assert.equal(sessoes.usuarioDe(token), null);
});

test('middleware de autorizacao: 401 sem login, 403 com perfil errado, rota publica passa', () => {
  const sessoes = criarSessoes({ segredo: 'segredo-de-teste' });
  const usuarios = { 1: { id: 1, nome: 'Atendente', perfil: 'atendente', hemocentroId: 1 }, 2: { id: 2, nome: 'Ana', perfil: 'doador', hemocentroId: null } };
  const { autenticar, autorizar } = criarAutorizacao(sessoes, (id) => usuarios[id]);

  const tokenAna = sessoes.criar(2);
  const tokenFantasma = sessoes.criar(99); // token valido de alguem que nao existe mais

  assert.equal(autenticar(undefined), null);
  assert.equal(autenticar(tokenFantasma), null);
  const sessaoAna = autenticar(tokenAna);
  assert.deepEqual(sessaoAna, { usuario: usuarios[2] });

  const publica = { perfis: null };
  const soAtendente = { perfis: ['atendente', 'admin'] };
  assert.doesNotThrow(() => autorizar(publica, null));
  assert.throws(() => autorizar(soAtendente, null), (e) => e.status === 401);
  assert.throws(() => autorizar(soAtendente, sessaoAna), (e) => e.status === 403);
  assert.doesNotThrow(() => autorizar({ perfis: ['doador'] }, sessaoAna));
});

test('limitador: bloqueia depois de 5 falhas e libera quando a janela passa', () => {
  let agora = 0;
  const limitador = criarLimitador({ maximo: 5, janelaMs: 1000 }, () => agora);
  for (let i = 0; i < 4; i++) limitador.registrarFalha('a');
  assert.equal(limitador.bloqueado('a'), false);
  limitador.registrarFalha('a');
  assert.equal(limitador.bloqueado('a'), true);
  assert.equal(limitador.bloqueado('b'), false);
  agora = 1001;
  assert.equal(limitador.bloqueado('a'), false);
});

test('armazenamento: grava em arquivo, relê e nao sobrescreve arquivo corrompido', () => {
  const caminho = path.join(pasta, 'teste-armazenamento.json');
  const a = criarArmazenamento(caminho);
  assert.equal(a.getItem('x'), null);
  a.setItem('x', JSON.stringify({ n: 1 }));
  a.setItem('texto', 'ola');

  const b = criarArmazenamento(caminho);
  assert.deepEqual(JSON.parse(b.getItem('x')), { n: 1 });
  assert.equal(b.getItem('texto'), 'ola');
  b.removeItem('x');
  assert.equal(criarArmazenamento(caminho).getItem('x'), null);

  fs.writeFileSync(caminho, '{ quebrado');
  assert.throws(() => criarArmazenamento(caminho), /corrompido/);
  assert.equal(fs.readFileSync(caminho, 'utf8'), '{ quebrado');
});

test('arquivos das telas: sao servidos e o que esta fora da pasta frontend e barrado', async () => {
  const inicio = await fetch(base + '/');
  assert.equal(inicio.status, 200);
  assert.match(inicio.headers.get('content-type'), /text\/html/);

  const pagina = await fetch(base + '/html/usuario/index.html');
  assert.equal(pagina.status, 200);
  assert.match(await pagina.text(), /Doe/);

  const css = await fetch(base + '/css/style.css');
  assert.match(css.headers.get('content-type'), /text\/css/);

  assert.equal((await fetch(base + '/nao-existe.html')).status, 404);
  assert.equal(await pedirBruto('/..%2fbackend%2frotas.js'), 403);
  assert.equal(await pedirBruto('/..%2f..%2fpackage.json'), 403);
  assert.equal(await pedirBruto('/%00'), 400);
});

test('cadastro e login: 201 ao criar, senha com bcrypt e token JWT emitido pelo servidor', async () => {
  const cadastro = await pedir('POST', '/api/usuarios', novoDoador);
  assert.equal(cadastro.status, 201);
  assert.equal((await pedir('POST', '/api/usuarios', novoDoador)).status, 409);
  assert.equal((await pedir('POST', '/api/usuarios', { ...novoDoador, email: 'x@teste.com', senha: '123' })).status, 400);

  const banco = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const usuarios = banco.doacao_dados_locais.usuarios;
  const rita = usuarios.find((u) => u.email === 'rita@teste.com');
  assert.match(rita.senhaHash, /^\$2[aby]\$10\$/);
  assert.ok(usuarios.every((u) => /^\$2[aby]\$10\$/.test(u.senhaHash)));
  assert.ok(!JSON.stringify(banco).includes('senha1234'));

  assert.equal((await pedir('POST', '/api/auth/login', { email: 'rita@teste.com', senha: 'errada123' })).status, 401);
  const login = await pedir('POST', '/api/auth/login', { email: 'rita@teste.com', senha: 'senha1234' });
  assert.equal(login.status, 200);
  const sessao = login.json;
  assert.equal(sessao.token.split('.').length, 3);
  assert.equal(jwt.decode(sessao.token).sub, String(sessao.usuario.id));
  assert.equal(sessao.usuario.nome, 'Rita de Souza');
  assert.equal(sessao.usuario.senhaHash, undefined);

  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, sessao.token)).status, 200);
});

test('sessao: sem token, com token falso ou depois do logout nao entra', async () => {
  const sessao = await entrar('ana@exemplo.com', 'senha1234');

  assert.equal((await pedir('GET', '/api/doadores/me/resumo')).status, 401);
  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, 'token-local-2')).status, 401);
  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, sessao.token)).status, 200);

  const adulterado = sessao.token.slice(0, -2) + (sessao.token.endsWith('aa') ? 'bb' : 'aa');
  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, adulterado)).status, 401);

  assert.equal((await pedir('POST', '/api/auth/logout', undefined, sessao.token)).status, 200);
  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, sessao.token)).status, 401);
});

test('perfis: o servidor decide quem e atendente e quem e doador', async () => {
  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');

  assert.equal((await pedir('GET', '/api/doacoes', undefined, ana.token)).status, 403);
  assert.equal((await pedir('GET', '/api/doacoes', undefined, atendente.token)).status, 200);
  assert.equal((await pedir('GET', '/api/doadores/me/resumo', undefined, atendente.token)).status, 403);
  assert.equal((await pedir('GET', '/api/rota/que/nao/existe', undefined, ana.token)).status, 404);
});

test('as telas funcionam pela rede: publico, ranking, beneficios e depoimentos', async () => {
  assert.equal((await pedir('GET', '/api/hemocentros')).json.length, 1);
  assert.equal((await pedir('GET', '/api/estatisticas')).status, 200);
  assert.equal((await pedir('GET', '/api/depoimentos')).json.length, 3);

  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const resumo = (await pedir('GET', '/api/doadores/me/resumo', undefined, ana.token)).json;
  assert.equal(resumo.impacto.doacoes, 3);

  const ranking = (await pedir('GET', '/api/ranking', undefined, ana.token)).json;
  assert.equal(ranking.total, 3);

  const resgate = await pedir('POST', '/api/beneficios', { tipo: 'onibus' }, ana.token);
  assert.equal(resgate.status, 201);
  assert.match(resgate.json.codigo, /^DOE-BUS-\d{6}$/);

  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  const publicado = await pedir('POST', '/api/depoimentos',
    { texto: 'Gracas a voces, minha mae voltou para casa e esta bem.', origem: 'Filho de paciente', autorizado: true }, atendente.token);
  assert.equal(publicado.status, 201);
  assert.equal((await pedir('GET', '/api/depoimentos')).json.length, 4);

  const apagado = await pedir('DELETE', '/api/depoimentos/' + publicado.json.id, undefined, atendente.token);
  assert.equal(apagado.status, 200);
  assert.equal((await pedir('DELETE', '/api/depoimentos/' + publicado.json.id, undefined, atendente.token)).status, 404);
  assert.equal((await pedir('GET', '/api/depoimentos')).json.length, 3);
});

test('dados enviados: JSON quebrado da 400 e corpo grande demais da 413', async () => {
  const quebrado = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{quebrado' });
  assert.equal(quebrado.status, 400);

  const grande = await pedir('POST', '/api/auth/login', { email: 'a@b.com', senha: 'x'.repeat(150000) });
  assert.equal(grande.status, 413);

  const metodo = await fetch(base + '/api/hemocentros', { method: 'DELETE' });
  assert.equal(metodo.status, 405);
  const inexistente = await fetch(base + '/api/hemocentros/1', { method: 'GET' });
  assert.equal(inexistente.status, 404);
  const outroVerbo = await fetch(base + '/api/hemocentros', { method: 'OPTIONS' });
  assert.equal(outroVerbo.status, 405);
});

test('login: depois de 5 senhas erradas o servidor bloqueia, mesmo com a senha certa', async () => {
  await pedir('POST', '/api/usuarios', { ...novoDoador, nome: 'Bruno Alves', email: 'bruno@teste.com' });

  for (let i = 0; i < 5; i++) {
    assert.equal((await pedir('POST', '/api/auth/login', { email: 'bruno@teste.com', senha: 'errada' + i })).status, 401);
  }
  assert.equal((await pedir('POST', '/api/auth/login', { email: 'bruno@teste.com', senha: 'senha1234' })).status, 429);
  assert.equal((await pedir('POST', '/api/auth/login', { email: 'ana@exemplo.com', senha: 'senha1234' })).status, 200);
});

test('REST: criar responde 201, mudar estado usa PATCH e PUT, e verbo errado responde 405', async () => {
  const doador = await pedir('POST', '/api/usuarios', { ...novoDoador, nome: 'Paula Dias', email: 'paula@teste.com' });
  assert.equal(doador.status, 201);
  const sessao = (await pedir('POST', '/api/auth/login', { email: 'paula@teste.com', senha: 'senha1234' })).json;
  const atendente = (await pedir('POST', '/api/auth/login', { email: 'atendente@exemplo.com', senha: 'senha1234' })).json;

  let dia = new Date(Date.now() + 8 * 86400000);
  while (dia.getUTCDay() === 0 || dia.getUTCDay() === 6) dia = new Date(dia.getTime() + 86400000);
  const dataHora = dia.toISOString().slice(0, 10) + 'T10:00';

  const agendamento = await pedir('POST', '/api/doacoes', { hemocentroId: 1, dataHora }, sessao.token);
  assert.equal(agendamento.status, 201);

  assert.equal((await pedir('POST', '/api/doacoes/' + agendamento.json.id + '/confirmar', undefined, atendente.token)).status, 405);
  assert.equal((await pedir('GET', '/api/doacoes/' + agendamento.json.id + '/cancelar', undefined, sessao.token)).status, 405);
  assert.equal((await pedir('PATCH', '/api/doacoes/' + agendamento.json.id + '/confirmar', undefined, sessao.token)).status, 403);
  assert.equal((await pedir('PATCH', '/api/doacoes/' + agendamento.json.id + '/confirmar', undefined, atendente.token)).status, 200);
  assert.equal((await pedir('PATCH', '/api/doacoes/' + agendamento.json.id + '/confirmar', undefined, atendente.token)).status, 409);

  assert.equal((await pedir('PUT', '/api/doadores/me/ranking', { participa: true, apelido: 'Paula D' }, sessao.token)).status, 200);
});
