if (typeof module !== 'undefined') {
  Object.assign(globalThis, require('./regras.js'));
}

var CHAVE_DADOS = 'doacao_dados_locais';

var MODO_TESTE = true;

var HEMOCENTROS_LOCAIS = [
  { id: 1, nome: 'Hemocentro Regional de Campina Grande', cidade: 'Campina Grande', endereco: null, telefone: null }
];

var NIVEIS_LOCAIS = [
  { nome: 'Iniciante', minimoDoacoes: 1 },
  { nome: 'Bronze', minimoDoacoes: 3 },
  { nome: 'Prata', minimoDoacoes: 5 },
  { nome: 'Ouro', minimoDoacoes: 10 }
];

var CONQUISTAS_LOCAIS = [
  { codigo: 'primeira_doacao', nome: 'Primeira doação', descricao: 'Você fez a sua primeira doação confirmada.' },
  { codigo: 'voltou_logo', nome: 'Voltou logo', descricao: 'Voltou a doar até 7 dias depois de ficar apto.' },
  { codigo: 'constante_3', nome: 'Constante', descricao: 'Voltou a doar logo que ficou apto 3 vezes seguidas.' },
  { codigo: 'dia_mundial_doador', nome: 'Dia Mundial do Doador', descricao: 'Doou no dia 14 de junho.' },
  { codigo: 'amigo_trazido', nome: 'Trouxe um amigo', descricao: 'Um amigo convidado por você fez a primeira doação.' }
];

var TIPOS_SANGUINEOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
var IDADE_MINIMA = 16; 

function hashSimples(texto) {
  var h = 2166136261;
  for (var i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  }
  return String(h >>> 0);
}

function criarDoacaoLocal(id, doadorId, dia, status) {
  return {
    id: id,
    doadorId: doadorId,
    hemocentroId: 1,
    dataHora: new Date(dia + 'T12:00:00-03:00').toISOString(),
    dia: dia,
    status: status
  };
}

function dadosIniciais() {
  return {
    ultimoId: 10,
    usuarios: [
      { id: 1, nome: 'Atendente Demo', email: 'atendente@exemplo.com', senhaHash: hashSimples('senha1234'), perfil: 'atendente', hemocentroId: 1 },
      { id: 2, nome: 'Ana Souza', email: 'ana@exemplo.com', senhaHash: hashSimples('senha1234'), perfil: 'doador', hemocentroId: null }
    ],
    doadores: [
      { usuarioId: 2, sexo: 'F', tipoSanguineo: 'O+', dataNascimento: '1998-03-12', cidade: 'Campina Grande' }
    ],
    doacoes: [
      criarDoacaoLocal(3, 2, '2025-09-12', 'confirmada'),
      criarDoacaoLocal(4, 2, '2026-01-20', 'confirmada'),
      criarDoacaoLocal(5, 2, '2026-05-02', 'confirmada')
    ],
    conquistas: [{ doadorId: 2, codigo: 'primeira_doacao' }]
  };
}

function lerDados() {
  var texto = localStorage.getItem(CHAVE_DADOS);
  if (texto === null) {
    var inicial = dadosIniciais();
    salvarDados(inicial);
    return inicial;
  }
  return JSON.parse(texto);
}

function salvarDados(dados) {
  localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
}

function apagarDadosLocais() {
  localStorage.removeItem(CHAVE_DADOS);
}

function definirModoTeste(valor) {
  MODO_TESTE = valor;
}

function falhar(status, mensagem) {
  var erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function exigir(sessao, perfis) {
  if (!sessao) {
    throw falhar(401, 'Faça login para continuar.');
  }
  if (perfis.indexOf(sessao.usuario.perfil) === -1) {
    throw falhar(403, 'Você não tem acesso a esta área.');
  }
  return sessao.usuario;
}

function acharPorId(lista, campo, id) {
  for (var i = 0; i < lista.length; i++) {
    if (lista[i][campo] === id) {
      return lista[i];
    }
  }
  return null;
}

function datasConfirmadas(dados, doadorId) {
  return dados.doacoes
    .filter(function (d) { return d.doadorId === doadorId && d.status === 'confirmada'; })
    .map(function (d) { return d.dia; })
    .sort();
}

function nomeDoHemocentro(id) {
  return acharPorId(HEMOCENTROS_LOCAIS, 'id', id).nome;
}

function cadastrarLocal(dados, b) {
  var nome = String(b.nome || '').trim();
  var email = String(b.email || '').trim().toLowerCase();
  var senha = String(b.senha || '');
  var cidade = String(b.cidade || '').trim();
  var nascimento = String(b.dataNascimento || '');

  if (nome.split(/\s+/).length < 2) throw falhar(400, 'Informe o nome completo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw falhar(400, 'Digite um e-mail válido.');
  if (senha.length < 8) throw falhar(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (b.sexo !== 'M' && b.sexo !== 'F') throw falhar(400, 'Informe o sexo (usado para calcular o intervalo entre doações).');
  if (TIPOS_SANGUINEOS.indexOf(b.tipoSanguineo) === -1) throw falhar(400, 'Escolha o tipo sanguíneo.');
  if (!dataValida(nascimento)) throw falhar(400, 'Informe uma data de nascimento válida.');
  if (idadeEm(hojeEmCampinaGrande(), nascimento) < IDADE_MINIMA) throw falhar(400, 'É preciso ter pelo menos ' + IDADE_MINIMA + ' anos para doar.');
  if (cidade === '') throw falhar(400, 'Informe a sua cidade.');
  if (b.consentimento !== true) throw falhar(400, 'É preciso aceitar o uso dos seus dados para se cadastrar.');

  if (dados.usuarios.some(function (u) { return u.email === email; })) {
    throw falhar(409, 'Já existe uma conta com este e-mail.');
  }

  dados.ultimoId++;
  dados.usuarios.push({ id: dados.ultimoId, nome: nome, email: email, senhaHash: hashSimples(senha), perfil: 'doador', hemocentroId: null });
  dados.doadores.push({ usuarioId: dados.ultimoId, sexo: b.sexo, tipoSanguineo: b.tipoSanguineo, dataNascimento: nascimento, cidade: cidade });
  salvarDados(dados);
  return { mensagem: 'Conta criada! Entre com o seu e-mail e a sua senha.' };
}

function entrarLocal(dados, b) {
  var email = String(b.email || '').trim().toLowerCase();
  var senha = String(b.senha || '');

  var usuario = null;
  dados.usuarios.forEach(function (u) {
    if (u.email === email && u.senhaHash === hashSimples(senha)) {
      usuario = u;
    }
  });
  if (usuario === null) {
    throw falhar(401, 'E-mail ou senha incorretos.');
  }

  var dadosUsuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil, hemocentroId: usuario.hemocentroId };
  return { token: 'token-local-' + usuario.id, usuario: dadosUsuario };
}

function resumoDoDoador(dados, usuarioId) {
  var usuario = acharPorId(dados.usuarios, 'id', usuarioId);
  var doador = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  if (!doador) throw falhar(404, 'Doador não encontrado.');

  var datas = datasConfirmadas(dados, usuarioId);
  var resumo = montarResumoDoador(doador.sexo, datas, hojeEmCampinaGrande(), NIVEIS_LOCAIS);

  var conquistas = CONQUISTAS_LOCAIS.map(function (c) {
    return { codigo: c.codigo, nome: c.nome, descricao: c.descricao, ganha: resumo.conquistas.indexOf(c.codigo) !== -1 };
  });

  var agendamento = null;
  dados.doacoes.forEach(function (d) {
    if (d.doadorId === usuarioId && d.status === 'agendada') {
      agendamento = { id: d.id, dataHora: d.dataHora, hemocentro: nomeDoHemocentro(d.hemocentroId) };
    }
  });

  var historico = datas.slice().reverse().map(function (dia) {
    return { data: dia, hemocentro: HEMOCENTROS_LOCAIS[0].nome };
  });

  return {
    doador: { nome: usuario.nome, tipoSanguineo: doador.tipoSanguineo },
    aptidao: resumo.aptidao,
    impacto: resumo.impacto,
    nivel: resumo.nivel,
    sequencia: resumo.sequencia,
    conquistas: conquistas,
    agendamento: agendamento,
    historico: historico
  };
}

function agendarLocal(dados, usuarioId, b) {
  var hemocentroId = Number(b.hemocentroId);
  var dataHora = String(b.dataHora || ''); 

  if (!Number.isInteger(hemocentroId) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dataHora)) {
    throw falhar(400, 'Escolha o hemocentro e a data e hora.');
  }
  var quando = new Date(dataHora + ':00-03:00');
  if (isNaN(quando.getTime()) || !dataValida(dataHora.slice(0, 10))) throw falhar(400, 'Data e hora inválidas.');
  if (quando <= new Date()) throw falhar(400, 'Escolha uma data futura.');
  if (!acharPorId(HEMOCENTROS_LOCAIS, 'id', hemocentroId)) throw falhar(404, 'Hemocentro não encontrado.');

  var doador = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  var aptidao = verificarAptidao(doador.sexo, datasConfirmadas(dados, usuarioId), dataHora.slice(0, 10));
  if (!aptidao.apto) {
    throw falhar(409, 'Você só poderá doar a partir de ' + formatarDataBR(aptidao.proximaData) + '.');
  }

  var jaTem = dados.doacoes.some(function (d) { return d.doadorId === usuarioId && d.status === 'agendada'; });
  if (jaTem) {
    throw falhar(409, 'Você já tem um agendamento em aberto. Cancele o atual para marcar outro.');
  }

  dados.ultimoId++;
  dados.doacoes.push({
    id: dados.ultimoId,
    doadorId: usuarioId,
    hemocentroId: hemocentroId,
    dataHora: quando.toISOString(),
    dia: dataHora.slice(0, 10),
    status: 'agendada'
  });
  salvarDados(dados);
  return { id: dados.ultimoId };
}

function cancelarLocal(dados, usuarioId, id) {
  var doacao = acharPorId(dados.doacoes, 'id', id);
  if (!doacao || doacao.doadorId !== usuarioId || doacao.status !== 'agendada') {
    throw falhar(404, 'Agendamento não encontrado.');
  }
  doacao.status = 'cancelada';
  salvarDados(dados);
  return { mensagem: 'Agendamento cancelado.' };
}

function listarAgendamentos(dados, usuario) {
  return dados.doacoes
    .filter(function (d) {
      var doMesmoLugar = usuario.perfil === 'admin' || d.hemocentroId === usuario.hemocentroId;
      return d.status === 'agendada' && doMesmoLugar;
    })
    .sort(function (a, b) { return a.dataHora < b.dataHora ? -1 : 1; })
    .map(function (d) {
      return {
        id: d.id,
        dataHora: d.dataHora,
        nome: acharPorId(dados.usuarios, 'id', d.doadorId).nome,
        tipoSanguineo: acharPorId(dados.doadores, 'usuarioId', d.doadorId).tipoSanguineo,
        hemocentro: nomeDoHemocentro(d.hemocentroId)
      };
    });
}

function buscarAgendamento(dados, usuario, id) {
  var doacao = acharPorId(dados.doacoes, 'id', id);
  if (!doacao) throw falhar(404, 'Agendamento não encontrado.');
  if (doacao.status !== 'agendada') throw falhar(409, 'Este agendamento já foi finalizado.');
  if (usuario.perfil === 'atendente' && doacao.hemocentroId !== usuario.hemocentroId) {
    throw falhar(403, 'Este agendamento é de outro hemocentro.');
  }
  return doacao;
}

function confirmarLocal(dados, usuario, id) {
  var doacao = buscarAgendamento(dados, usuario, id);

  if (!MODO_TESTE && doacao.dia > hojeEmCampinaGrande()) {
    throw falhar(409, 'Só é possível confirmar a partir do dia agendado.');
  }

  var doador = acharPorId(dados.doadores, 'usuarioId', doacao.doadorId);
  var datas = datasConfirmadas(dados, doacao.doadorId);
  var aptidao = verificarAptidao(doador.sexo, datas, doacao.dia);
  if (!aptidao.apto) {
    throw falhar(409, 'O doador só poderia doar a partir de ' + formatarDataBR(aptidao.proximaData) + '.');
  }

  doacao.status = 'confirmada';

  avaliarConquistas(doador.sexo, datas.concat([doacao.dia])).forEach(function (codigo) {
    var jaTem = dados.conquistas.some(function (c) { return c.doadorId === doacao.doadorId && c.codigo === codigo; });
    if (!jaTem) {
      dados.conquistas.push({ doadorId: doacao.doadorId, codigo: codigo });
    }
  });

  salvarDados(dados);
  return { mensagem: 'Doação confirmada.' };
}

function marcarFalta(dados, usuario, id) {
  var doacao = buscarAgendamento(dados, usuario, id);
  doacao.status = 'faltou';
  salvarDados(dados);
  return { mensagem: 'Falta registrada.' };
}

function estatisticasGerais(dados) {
  var confirmadas = dados.doacoes.filter(function (d) { return d.status === 'confirmada'; });
  return calcularImpacto(confirmadas.length);
}

async function chamarApiLocal(metodo, url, corpo, sessao) {
  var dados = lerDados();
  var rota = metodo + ' ' + url;
  var achou;

  if (rota === 'POST /api/auth/cadastro') return cadastrarLocal(dados, corpo || {});
  if (rota === 'POST /api/auth/login') return entrarLocal(dados, corpo || {});
  if (rota === 'GET /api/hemocentros') return HEMOCENTROS_LOCAIS;
  if (rota === 'GET /api/estatisticas') return estatisticasGerais(dados);

  if (rota === 'GET /api/doador/resumo') {
    return resumoDoDoador(dados, exigir(sessao, ['doador']).id);
  }
  if (rota === 'POST /api/doacoes/agendar') {
    return agendarLocal(dados, exigir(sessao, ['doador']).id, corpo || {});
  }
  achou = url.match(/^\/api\/doacoes\/(\d+)\/cancelar$/);
  if (metodo === 'POST' && achou) {
    return cancelarLocal(dados, exigir(sessao, ['doador']).id, Number(achou[1]));
  }

  if (rota === 'GET /api/atendente/agendamentos') {
    return listarAgendamentos(dados, exigir(sessao, ['atendente', 'admin']));
  }
  achou = url.match(/^\/api\/atendente\/doacoes\/(\d+)\/(confirmar|faltou)$/);
  if (metodo === 'POST' && achou) {
    var usuario = exigir(sessao, ['atendente', 'admin']);
    if (achou[2] === 'confirmar') return confirmarLocal(dados, usuario, Number(achou[1]));
    return marcarFalta(dados, usuario, Number(achou[1]));
  }

  throw falhar(404, 'Rota não encontrada.');
}

if (typeof module !== 'undefined') {
  module.exports = { chamarApiLocal, apagarDadosLocais, definirModoTeste };
}
