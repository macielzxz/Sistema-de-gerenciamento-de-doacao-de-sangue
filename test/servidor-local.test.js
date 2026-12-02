const test = require('node:test');
const assert = require('node:assert/strict');

const memoria = {};
global.localStorage = {
  getItem: (k) => (k in memoria ? memoria[k] : null),
  setItem: (k, v) => { memoria[k] = String(v); },
  removeItem: (k) => { delete memoria[k]; }
};

const { chamarApiLocal, apagarDadosLocais, definirModoTeste, definirCodificadorDeSenha } = require('../frontend/js/servidor-local.js');
const { hojeEmCampinaGrande, somarDias, lerData } = require('../frontend/js/regras.js');

const chamar = (metodo, url, corpo, sessao) => chamarApiLocal(metodo, url, corpo, sessao);
const falhaCom = (status) => (erro) => erro.status === status;

const novo = { nome: 'Maria da Silva', email: 'maria@teste.com', senha: 'senha1234', sexo: 'F', tipoSanguineo: 'A+', dataNascimento: '2000-05-01', cidade: 'Campina Grande', consentimento: true };

function diaDaSemana(dia) {
  return lerData(dia).getUTCDay();
}

// Primeiro dia util (segunda a sexta) a partir de hoje + "dias". O hemocentro so atende em dia util.
function diaUtil(dias) {
  let dia = somarDias(hojeEmCampinaGrande(), dias);
  while (diaDaSemana(dia) === 0 || diaDaSemana(dia) === 6) {
    dia = somarDias(dia, 1);
  }
  return dia;
}

function proximoDiaDaSemana(diaSemana, aPartirDeDias) {
  let dia = somarDias(hojeEmCampinaGrande(), aPartirDeDias);
  while (diaDaSemana(dia) !== diaSemana) {
    dia = somarDias(dia, 1);
  }
  return dia;
}

async function entrar(email, senha) {
  return chamar('POST', '/api/auth/login', { email, senha });
}

test.beforeEach(() => apagarDadosLocais());

test('contas de teste existem e senha errada falha', async () => {
  assert.equal((await entrar('atendente@exemplo.com', 'senha1234')).usuario.perfil, 'atendente');
  assert.equal((await entrar('ana@exemplo.com', 'senha1234')).usuario.perfil, 'doador');
  await assert.rejects(entrar('ana@exemplo.com', 'outrasenha'), falhaCom(401));
});

test('cadastro valida os campos e cria a conta', async () => {
  const cad = (extra) => chamar('POST', '/api/usuarios', { ...novo, ...extra });

  await assert.rejects(cad({ senha: '123' }), falhaCom(400));
  await assert.rejects(cad({ consentimento: false }), falhaCom(400));
  await assert.rejects(cad({ dataNascimento: '2000-13-45' }), falhaCom(400));
  await assert.rejects(cad({ dataNascimento: hojeEmCampinaGrande() }), falhaCom(400));
  await assert.rejects(cad({ tipoSanguineo: 'X+' }), falhaCom(400));

  await cad({});
  await assert.rejects(cad({}), falhaCom(409)); 
  assert.equal((await entrar(novo.email, novo.senha)).usuario.nome, 'Maria da Silva');
});

test('rotas protegidas', async () => {
  await assert.rejects(chamar('GET', '/api/doadores/me/resumo'), falhaCom(401));
  const ana = await entrar('ana@exemplo.com', 'senha1234');
  await assert.rejects(chamar('GET', '/api/doacoes', null, ana), falhaCom(403));
  await assert.rejects(chamar('GET', '/api/rota/que/nao/existe', null, ana), falhaCom(404));
});

test('resumo de quem nunca doou', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const sessao = await entrar(novo.email, novo.senha);
  const r = await chamar('GET', '/api/doadores/me/resumo', null, sessao);

  assert.equal(r.aptidao.apto, true);
  assert.equal(r.nivel.atual, null);
  assert.equal(r.impacto.doacoes, 0);
  assert.equal(r.beneficios.disponiveis, 0);
  assert.equal(r.conquistas.length, 5);
  assert.equal(r.conquistas.filter((c) => c.ganha).length, 0);
  assert.equal(r.agendamento, null);
});

test('resumo da conta de teste Ana', async () => {
  const sessao = await entrar('ana@exemplo.com', 'senha1234');
  const r = await chamar('GET', '/api/doadores/me/resumo', null, sessao);

  assert.equal(r.doador.nome, 'Ana Souza');
  assert.equal(r.impacto.doacoes, 3);
  assert.equal(r.impacto.mlDoados, 1350);
  assert.equal(r.beneficios.disponiveis, 2);
  assert.equal(r.nivel.atual.nome, 'Bronze');
  assert.equal(r.historico.length, 3);
  assert.equal(r.historico[0].data, '2026-05-02'); // mais recente primeiro
  assert.ok(r.conquistas.find((c) => c.codigo === 'primeira_doacao').ganha);
});

test('agendar, nao deixar dois e cancelar', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const sessao = await entrar(novo.email, novo.senha);
  const amanha = diaUtil(1) + 'T10:00';
  const agendar = (corpo) => chamar('POST', '/api/doacoes', corpo, sessao);

  await assert.rejects(agendar({ hemocentroId: 1, dataHora: '2020-01-01T10:00' }), falhaCom(400));
  await assert.rejects(agendar({ hemocentroId: 99, dataHora: amanha }), falhaCom(404));

  const { id } = await agendar({ hemocentroId: 1, dataHora: amanha });
  await assert.rejects(agendar({ hemocentroId: 1, dataHora: amanha }), falhaCom(409));

  const resumo = await chamar('GET', '/api/doadores/me/resumo', null, sessao);
  assert.equal(resumo.agendamento.id, id);

  await chamar('PATCH', `/api/doacoes/${id}/cancelar`, null, sessao);
  await assert.rejects(chamar('PATCH', `/api/doacoes/${id}/cancelar`, null, sessao), falhaCom(404));
});

test('atendente confirma a doacao e o doador ganha recompensas', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const doador = await entrar(novo.email, novo.senha);
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  const amanha = diaUtil(1) + 'T10:00';

  const { id } = await chamar('POST', '/api/doacoes', { hemocentroId: 1, dataHora: amanha }, doador);

  const lista = await chamar('GET', '/api/doacoes', null, atendente);
  assert.ok(lista.some((a) => a.id === id && a.nome === 'Maria da Silva' && a.tipoSanguineo === 'A+'));
  await assert.rejects(chamar('PATCH', `/api/doacoes/${id}/confirmar`, null, doador), falhaCom(403));

  await chamar('PATCH', `/api/doacoes/${id}/confirmar`, null, atendente); // modo teste: aceita data futura
  await assert.rejects(chamar('PATCH', `/api/doacoes/${id}/confirmar`, null, atendente), falhaCom(409));

  const r = await chamar('GET', '/api/doadores/me/resumo', null, doador);
  assert.equal(r.impacto.doacoes, 1);
  assert.equal(r.nivel.atual.nome, 'Iniciante');
  assert.equal(r.aptidao.apto, false); 
  assert.equal(r.historico.length, 1);
  assert.deepEqual(r.conquistas.filter((c) => c.ganha).map((c) => c.codigo), ['primeira_doacao']);

  const logo = diaUtil(10) + 'T10:00';
  await assert.rejects(chamar('POST', '/api/doacoes', { hemocentroId: 1, dataHora: logo }, doador),
    (e) => e.status === 409 && /a partir de/.test(e.message));
  const depois = diaUtil(100) + 'T10:00';
  await chamar('POST', '/api/doacoes', { hemocentroId: 1, dataHora: depois }, doador);
});

test('com o modo teste desligado, so confirma a partir do dia agendado', async () => {
  definirModoTeste(false);
  try {
    await chamar('POST', '/api/usuarios', novo);
    const doador = await entrar(novo.email, novo.senha);
    const atendente = await entrar('atendente@exemplo.com', 'senha1234');
    const { id } = await chamar('POST', '/api/doacoes',
      { hemocentroId: 1, dataHora: diaUtil(3) + 'T10:00' }, doador);

    await assert.rejects(chamar('PATCH', `/api/doacoes/${id}/confirmar`, null, atendente),
      (e) => e.status === 409 && /a partir do dia/.test(e.message));
    const r = await chamar('PATCH', `/api/doacoes/${id}/faltou`, null, atendente);
    assert.equal(r.mensagem, 'Falta registrada.');
  } finally {
    definirModoTeste(true);
  }
});

test('estatisticas gerais contam so doacoes confirmadas e nao exigem login', async () => {
  const antes = await chamar('GET', '/api/estatisticas');
  assert.deepEqual(antes, { doacoes: 20, pessoasAjudadas: 80, mlDoados: 9000 });

  await chamar('POST', '/api/usuarios', novo);
  const doador = await entrar(novo.email, novo.senha);
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  const amanha = diaUtil(1) + 'T10:00';
  const { id } = await chamar('POST', '/api/doacoes', { hemocentroId: 1, dataHora: amanha }, doador);

  assert.equal((await chamar('GET', '/api/estatisticas')).doacoes, 20); // agendada ainda nao conta

  await chamar('PATCH', `/api/doacoes/${id}/confirmar`, null, atendente);
  assert.deepEqual(await chamar('GET', '/api/estatisticas'), { doacoes: 21, pessoasAjudadas: 84, mlDoados: 9450 });
});

test('ranking: so aparece quem participa, com apelido, e a area e protegida', async () => {
  await assert.rejects(chamar('GET', '/api/ranking'), falhaCom(401));

  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  await assert.rejects(chamar('GET', '/api/ranking', null, atendente), falhaCom(403));

  const antes = await chamar('GET', '/api/ranking', null, ana);
  assert.equal(antes.total, 3);
  assert.deepEqual(antes.participantes.map((p) => p.apelido), ['Carlão CG', 'Marina A.', 'PedroS']);
  assert.equal(antes.participantes[0].posicao, 1);
  assert.equal(antes.participantes[0].nivel, 'Prata');
  assert.deepEqual(antes.eu, { participa: false, apelido: '', posicao: null, doacoes: 3 });

  const definir = (corpo) => chamar('PUT', '/api/doadores/me/ranking', corpo, ana);
  await assert.rejects(definir({ participa: true, apelido: 'ab' }), falhaCom(400));
  await assert.rejects(definir({ participa: true, apelido: 'Ana <script>' }), falhaCom(400));
  await assert.rejects(definir({ participa: true, apelido: 'pedros' }), falhaCom(409)); // em uso, sem diferenciar maiusculas
  await definir({ participa: true, apelido: 'Ana CG' });

  const depois = await chamar('GET', '/api/ranking', null, ana);
  assert.equal(depois.total, 4);
  assert.deepEqual(depois.eu, { participa: true, apelido: 'Ana CG', posicao: 3, doacoes: 3 });
  assert.deepEqual(depois.participantes.filter((p) => p.posicao === 3).map((p) => p.apelido), ['Ana CG', 'PedroS']);
  assert.equal(depois.participantes.find((p) => p.souEu).apelido, 'Ana CG');

  await definir({ participa: false });
  assert.equal((await chamar('GET', '/api/ranking', null, ana)).total, 3);
});

test('ranking: quem ainda nao doou participa mas nao aparece na lista', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const maria = await entrar(novo.email, novo.senha);
  await chamar('PUT', '/api/doadores/me/ranking', { participa: true, apelido: 'Maria Nova' }, maria);

  const r = await chamar('GET', '/api/ranking', null, maria);
  assert.equal(r.total, 3);
  assert.deepEqual(r.eu, { participa: true, apelido: 'Maria Nova', posicao: null, doacoes: 0 });
});

test('lista de hemocentros e publica e tem endereco, telefone e horario', async () => {
  const lista = await chamar('GET', '/api/hemocentros');
  assert.equal(lista.length, 1);
  assert.match(lista[0].endereco, /Eutécia Vital Ribeiro/);
  assert.match(lista[0].telefone, /^\(83\)/);
  assert.equal(lista[0].funcionamento, 'Segunda a sexta, das 7h às 18h; sábado, das 7h às 13h');
  assert.deepEqual(lista[0].atendimento, [
    { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' },
    { dias: [6], abre: '07:00', fecha: '13:00' }
  ]);
  assert.equal(lista[0].telefone, '(83) 3344-5482 / 3344-5475 / 3344-5476');
});

test('depoimentos: qualquer pessoa le, so atendente publica e remove, e exige autorizacao', async () => {
  const antes = await chamar('GET', '/api/depoimentos');
  assert.equal(antes.length, 3);
  assert.ok(antes.every((d) => d.exemplo === true));

  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  const publicar = (corpo, sessao) => chamar('POST', '/api/depoimentos', corpo, sessao);
  const texto = 'Obrigado a todos que doam. Foi gracas a voces que voltei para casa.';

  await assert.rejects(publicar({ texto, autorizado: true }, null), falhaCom(401));
  await assert.rejects(publicar({ texto, autorizado: true }, ana), falhaCom(403));
  await assert.rejects(publicar({ texto: 'curto', autorizado: true }, atendente), falhaCom(400));
  await assert.rejects(publicar({ texto: 'x'.repeat(281), autorizado: true }, atendente), falhaCom(400));
  await assert.rejects(publicar({ texto, autorizado: false }, atendente), falhaCom(400));

  const { id } = await publicar({ texto, origem: 'Paciente atendida', autorizado: true }, atendente);
  const anonimo = await publicar({ texto, autorizado: true }, atendente);

  const depois = await chamar('GET', '/api/depoimentos');
  assert.equal(depois.length, 5);
  assert.equal(depois[0].id, anonimo.id); // mais recente primeiro
  assert.equal(depois[0].origem, 'Mensagem anônima');
  assert.equal(depois[1].origem, 'Paciente atendida');
  assert.equal(depois[1].exemplo, false);

  await assert.rejects(chamar('DELETE', `/api/depoimentos/${id}`, null, ana), falhaCom(403));
  await chamar('DELETE', `/api/depoimentos/${id}`, null, atendente);
  await assert.rejects(chamar('DELETE', `/api/depoimentos/${id}`, null, atendente), falhaCom(404));
  assert.equal((await chamar('GET', '/api/depoimentos')).length, 4);
});

test('beneficios: liberados so a partir da 2a doacao, o doador escolhe o tipo e usa o codigo', async () => {
  await assert.rejects(chamar('GET', '/api/beneficios'), falhaCom(401));
  const atendente = await entrar('atendente@exemplo.com', 'senha1234');
  await assert.rejects(chamar('GET', '/api/beneficios', null, atendente), falhaCom(403));

  const ana = await entrar('ana@exemplo.com', 'senha1234'); // 3 doacoes: 2 beneficios
  const inicio = await chamar('GET', '/api/beneficios', null, ana);
  assert.deepEqual([inicio.doacoes, inicio.ganhos, inicio.disponiveis], [3, 2, 2]);
  assert.deepEqual(inicio.tipos.map((t) => t.tipo), ['app', 'onibus']);

  const resgatar = (corpo) => chamar('POST', '/api/beneficios', corpo, ana);
  await assert.rejects(resgatar({ tipo: 'foguete' }), falhaCom(400));
  await assert.rejects(resgatar({ tipo: 'constructor' }), falhaCom(400));

  const app = await resgatar({ tipo: 'app' });
  assert.match(app.codigo, /^DOE-APP-\d{6}$/);
  const onibus = await resgatar({ tipo: 'onibus' });
  assert.match(onibus.codigo, /^DOE-BUS-\d{6}$/);
  await assert.rejects(resgatar({ tipo: 'app' }), (e) => e.status === 409 && /2ª doação/.test(e.message));

  const depois = await chamar('GET', '/api/beneficios', null, ana);
  assert.equal(depois.disponiveis, 0);
  assert.deepEqual(depois.beneficios.map((b) => [b.tipo, b.status]), [['onibus', 'ativo'], ['app', 'ativo']]);

  const usar = (id, sessao) => chamar('PATCH', `/api/beneficios/${id}/usar`, null, sessao);
  await usar(app.id, ana);
  await assert.rejects(usar(app.id, ana), falhaCom(409));
  await assert.rejects(usar(99999, ana), falhaCom(404));
  const final = await chamar('GET', '/api/beneficios', null, ana);
  assert.equal(final.beneficios.find((b) => b.id === app.id).status, 'usado');
});

test('beneficios: quem nao doou 2 vezes nao resgata e ninguem usa o beneficio de outra pessoa', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const maria = await entrar(novo.email, novo.senha);
  const inicio = await chamar('GET', '/api/beneficios', null, maria);
  assert.deepEqual([inicio.doacoes, inicio.disponiveis], [0, 0]);
  await assert.rejects(chamar('POST', '/api/beneficios', { tipo: 'app' }, maria), falhaCom(409));

  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const { id } = await chamar('POST', '/api/beneficios', { tipo: 'onibus' }, ana);
  await assert.rejects(chamar('PATCH', `/api/beneficios/${id}/usar`, null, maria), falhaCom(404));
});

test('beneficios: vencido nao pode ser usado e o credito nao volta', async () => {
  const ana = await entrar('ana@exemplo.com', 'senha1234');
  const { id } = await chamar('POST', '/api/beneficios', { tipo: 'app' }, ana);

  const chave = 'doacao_dados_locais';
  const dados = JSON.parse(memoria[chave]);
  dados.beneficios.find((b) => b.id === id).validoAte = '2020-01-01';
  memoria[chave] = JSON.stringify(dados);

  const r = await chamar('GET', '/api/beneficios', null, ana);
  assert.equal(r.beneficios[0].status, 'expirado');
  assert.equal(r.disponiveis, 1);
  await assert.rejects(chamar('PATCH', `/api/beneficios/${id}/usar`, null, ana), (e) => e.status === 409 && /expirou/.test(e.message));
});

test('o codificador de senha pode ser trocado (como faz o backend) e volta ao padrao', async () => {
  definirCodificadorDeSenha({ gerar: (s) => 'x:' + s, conferir: (s, guardado) => guardado === 'x:' + s });
  try {
    apagarDadosLocais(); // os dados iniciais passam a ser criados com o novo codificador
    assert.equal((await entrar('ana@exemplo.com', 'senha1234')).usuario.nome, 'Ana Souza');
    await assert.rejects(entrar('ana@exemplo.com', 'outrasenha'), falhaCom(401));
  } finally {
    definirCodificadorDeSenha(null);
    apagarDadosLocais();
  }
  assert.equal((await entrar('ana@exemplo.com', 'senha1234')).usuario.nome, 'Ana Souza');
});

test('agendamento so em dia e horario de atendimento do hemocentro', async () => {
  await chamar('POST', '/api/usuarios', novo);
  const sessao = await entrar(novo.email, novo.senha);
  const agendar = (dataHora) => chamar('POST', '/api/doacoes', { hemocentroId: 1, dataHora }, sessao);
  const foraDoDia = (e) => e.status === 400 && /não atende neste dia/.test(e.message)
    && /Segunda a sexta, das 7h às 18h; sábado, das 7h às 13h/.test(e.message);
  const foraDaHora = (e) => e.status === 400 && /fora do atendimento/.test(e.message);

  const domingo = proximoDiaDaSemana(0, 2);
  const sabado = proximoDiaDaSemana(6, 2);
  await assert.rejects(agendar(domingo + 'T10:00'), foraDoDia);

  // sabado: so ate as 13h
  await assert.rejects(agendar(sabado + 'T06:59'), foraDaHora);
  await assert.rejects(agendar(sabado + 'T13:00'), foraDaHora);
  await assert.rejects(agendar(sabado + 'T15:00'), foraDaHora);

  // segunda a sexta: das 7h as 18h
  const dia = diaUtil(7);
  await assert.rejects(agendar(dia + 'T06:59'), foraDaHora);
  await assert.rejects(agendar(dia + 'T18:00'), foraDaHora);
  await assert.rejects(agendar(dia + 'T23:30'), foraDaHora);

  const ultimoDaSemana = await agendar(dia + 'T17:59');
  await chamar('PATCH', `/api/doacoes/${ultimoDaSemana.id}/cancelar`, null, sessao);
  const primeiroDaSemana = await agendar(dia + 'T07:00');
  await chamar('PATCH', `/api/doacoes/${primeiroDaSemana.id}/cancelar`, null, sessao);

  const ultimoDoSabado = await agendar(sabado + 'T12:59');
  await chamar('PATCH', `/api/doacoes/${ultimoDoSabado.id}/cancelar`, null, sessao);
  const primeiroDoSabado = await agendar(sabado + 'T07:00');
  assert.ok(primeiroDoSabado.id);
});
