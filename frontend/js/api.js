var CHAVE_SESSAO = 'doacao_sessao';

var PASTA_USUARIO = '../usuario/';
var PASTA_ATENDENTE = '../atendente/';

function lerSessao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SESSAO));
  } catch (e) {
    return null;
  }
}

function salvarSessao(sessao) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
}

function sair() {
  localStorage.removeItem(CHAVE_SESSAO);
  window.location.href = PASTA_USUARIO + 'index.html';
}

function paginaInicial(usuario) {
  if (usuario.perfil === 'doador') {
    return PASTA_USUARIO + 'painel.html';
  }
  return PASTA_ATENDENTE + 'painel.html';
}

function exigirSessao(perfisPermitidos) {
  var sessao = lerSessao();

  if (!sessao) {
    window.location.href = PASTA_USUARIO + 'login.html';
    return null;
  }
  if (perfisPermitidos.indexOf(sessao.usuario.perfil) === -1) {
    window.location.href = paginaInicial(sessao.usuario);
    return null;
  }

  var botaoSair = document.getElementById('btnSair');
  if (botaoSair) {
    botaoSair.addEventListener('click', sair);
  }
  return sessao;
}

async function chamarApi(metodo, url, corpo) {
  var sessao = lerSessao();

  try {
    return await chamarApiLocal(metodo, url, corpo, sessao);
  } catch (erro) {
    if (erro.status === 401 && sessao) {
      localStorage.removeItem(CHAVE_SESSAO);
      window.location.href = PASTA_USUARIO + 'login.html';
    }
    throw erro;
  }
}

function limpar(texto) {
  var div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function formatarDataHora(iso) {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Fortaleza',
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function mostrarMensagem(texto, tipo) {
  var caixa = document.getElementById('mensagem');
  caixa.textContent = texto;
  caixa.className = 'mensagem ' + tipo;
}
