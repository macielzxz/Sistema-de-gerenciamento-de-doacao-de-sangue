const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const { criarServidor } = require('../backend/servidor.js');
const senhas = require('../backend/senhas.js');
const { criarSessoes, VALIDADE_MS } = require('../backend/sessoes.js');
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

test('senhas: o hash muda a cada vez e so confere a senha certa', () => {
  const a = senhas.gerar('senha1234');
  const b = senhas.gerar('senha1234');
  assert.notEqual(a, b);
  assert.match(a, /^scrypt\$/);
  assert.ok(senhas.conferir('senha1234', a));
  assert.equal(senhas.conferir('outrasenha', a), false);
  assert.equal(senhas.conferir('senha1234', 'lixo'), false);
  assert.equal(senhas.conferir('senha1234', 'scrypt$00$'), false);
});

test('sessoes: o token vence depois de 7 dias e pode ser encerrado', () => {
  let agora = 1000;
  const sessoes = criarSessoes(() => agora);
  const token = sessoes.criar(7);
  assert.match(token, /^[0-9a-f]{64}$/);
  assert.equal(sessoes.usuarioDe(token), 7);
  assert.equal(sessoes.usuarioDe('token-local-7'), null);
  assert.equal(sessoes.usuarioDe(undefined), null);

  agora += VALIDADE_MS + 1;
  assert.equal(sessoes.usuarioDe(token), null);

  const outro = sessoes.criar(8);
  sessoes.encerrar(outro);
  assert.equal(sessoes.usuarioDe(outro), null);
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

test('cadastro e login: senha guardada com hash e token sorteado pelo servidor', async () => {
  const cadastro = await pedir('POST', '/api/auth/cadastro', novoDoador);
  assert.equal(cadastro.status, 200);
  assert.equal((await pedir('POST', '/api/auth/cadastro', novoDoador)).status, 409);

  const banco = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const usuarios = banco.doacao_dados_locais.usuarios;
  const rita = usuarios.find((u) => u.email === 'rita@teste.com');
  assert.match(rita.senhaHash, /^scrypt\$/);
  assert.ok(!JSON.stringify(banco).includes('senha1234'));

  assert.equal((await pedir('POST', '/api/auth/login', { email: 'rita@teste.com', senha: 'errada123' })).status, 401);
  const sessao = await entrar('rita@teste.com', 'senha1234');
  assert.match(sessao.token, /^[0-9a-f]{64}$/);
  assert.equal(sessao.usuario.nome, 'Rita de Souza');
  assert.equal(sessao.usuario.senhaHash, undefined);

  assert.equal((await pedir('GET', '/api/doador/resumo', undefined, sessao.token)).status, 200);
});

test('sessao: sem token, com token falso ou depois do logout nao entra', async () => {
  const sessao = await entrar('ana@exemplo.com', 'senha1234');

  assert.equal((await pedir('GET', '/api/doador/resumo')).status, 401);
  assert.equal((await pedir('GET', '/api/doador/resumo', undefined, 'token-local-2')).status, 401);
  assert.equal((await pedir('GET', '/api/doador/resumo', undefined, sessao.token)).status, 200);

  await pedir('POST', '/api/auth/logout', undefined, sessao.token);
  assert.equal((await pedir('GET', '/api/doador/resumo', undefined, sessao.token)).status, 401);
});

test('perfis: o servidor decide quem e atendente e quem e doador', async () => {
  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');

  assert.equal((await pedir('GET', '/api/atendente/agendamentos', undefined, ana.token)).status, 403);
  assert.equal((await pedir('GET', '/api/atendente/agendamentos', undefined, atendente.token)).status, 200);
  assert.equal((await pedir('GET', '/api/doador/resumo', undefined, atendente.token)).status, 403);
  assert.equal((await pedir('GET', '/api/rota/que/nao/existe', undefined, ana.token)).status, 404);
});

test('as telas funcionam pela rede: publico, ranking, beneficios e depoimentos', async () => {
  assert.equal((await pedir('GET', '/api/hemocentros')).json.length, 1);
  assert.equal((await pedir('GET', '/api/estatisticas')).status, 200);
  assert.equal((await pedir('GET', '/api/depoimentos')).json.length, 3);

  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const resumo = (await pedir('GET', '/api/doador/resumo', undefined, ana.token)).json;
  assert.equal(resumo.impacto.doacoes, 3);

  const ranking = (await pedir('GET', '/api/ranking', undefined, ana.token)).json;
  assert.equal(ranking.total, 3);

  const resgate = await pedir('POST', '/api/beneficios/resgatar', { tipo: 'onibus' }, ana.token);
  assert.equal(resgate.status, 200);
  assert.match(resgate.json.codigo, /^DOE-BUS-\d{6}$/);

  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  const publicado = await pedir('POST', '/api/atendente/depoimentos',
    { texto: 'Gracas a voces, minha mae voltou para casa e esta bem.', origem: 'Filho de paciente', autorizado: true }, atendente.token);
  assert.equal(publicado.status, 200);
  assert.equal((await pedir('GET', '/api/depoimentos')).json.length, 4);
});

test('dados enviados: JSON quebrado da 400 e corpo grande demais da 413', async () => {
  const quebrado = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{quebrado' });
  assert.equal(quebrado.status, 400);

  const grande = await pedir('POST', '/api/auth/login', { email: 'a@b.com', senha: 'x'.repeat(150000) });
  assert.equal(grande.status, 413);

  const metodo = await fetch(base + '/api/doador/resumo', { method: 'DELETE' });
  assert.equal(metodo.status, 405);
});

test('login: depois de 5 senhas erradas o servidor bloqueia, mesmo com a senha certa', async () => {
  await pedir('POST', '/api/auth/cadastro', { ...novoDoador, nome: 'Bruno Alves', email: 'bruno@teste.com' });

  for (let i = 0; i < 5; i++) {
    assert.equal((await pedir('POST', '/api/auth/login', { email: 'bruno@teste.com', senha: 'errada' + i })).status, 401);
  }
  assert.equal((await pedir('POST', '/api/auth/login', { email: 'bruno@teste.com', senha: 'senha1234' })).status, 429);
  assert.equal((await pedir('POST', '/api/auth/login', { email: 'ana@exemplo.com', senha: 'senha1234' })).status, 200);
});
