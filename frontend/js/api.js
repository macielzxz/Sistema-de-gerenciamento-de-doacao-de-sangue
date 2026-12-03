var CHAVE_SESSAO = 'doacao_sessao';

// De onde vem a API:
//   'servidor' = o servidor Node (http://localhost:3000), com login de verdade;
//   'local'    = o servidor de teste que roda dentro do navegador (dados no localStorage).
// A pagina descobre sozinha: aberta com dois cliques (file://) ou por um servidor sem API (como o Live Server
// do VS Code), usa o modo local; aberta pelo servidor Node, usa a API de verdade.
var MODO_API = window.location.protocol === 'file:' ? 'local' : null;
var descobrindoModo = null;

function descobrirModoApi() {
  if (MODO_API !== null) {
    return Promise.resolve(MODO_API);
  }
  if (descobrindoModo === null) {
    descobrindoModo = fetch('/api/hemocentros', { headers: { Accept: 'application/json' } })
      .then(function (resposta) {
        var tipo = resposta.headers.get('Content-Type') || '';
        MODO_API = resposta.ok && tipo.indexOf('application/json') !== -1 ? 'servidor' : 'local';
        return MODO_API;
      })
      .catch(function () {
        MODO_API = 'local';
        return MODO_API;
      });
  }
  return descobrindoModo;
}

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
  var sessao = lerSessao();
  localStorage.removeItem(CHAVE_SESSAO);

  if (MODO_API === 'servidor' && sessao && sessao.token) {
    fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + sessao.token },
      keepalive: true
    }).catch(function () {});
  }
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
    var modo = await descobrirModoApi();
    if (modo === 'local') {
      return await chamarApiLocal(metodo, url, corpo, sessao);
    }
    return await chamarServidor(metodo, url, corpo, sessao);
  } catch (erro) {
    if (erro.status === 401 && sessao) {
      localStorage.removeItem(CHAVE_SESSAO);
      window.location.href = PASTA_USUARIO + 'login.html';
    }
    throw erro;
  }
}

async function chamarServidor(metodo, url, corpo, sessao) {
  var cabecalhos = { 'Content-Type': 'application/json' };
  if (sessao && sessao.token) {
    cabecalhos.Authorization = 'Bearer ' + sessao.token;
  }

  var resposta;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: cabecalhos,
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch (e) {
    var semServidor = new Error('Não foi possível falar com o servidor. Ele está rodando? (npm start)');
    semServidor.status = 0;
    throw semServidor;
  }

  var dados = null;
  try {
    dados = await resposta.json();
  } catch (e) {
    dados = null;
  }

  if (!resposta.ok) {
    var erro = new Error((dados && dados.erro) || 'Erro inesperado (código ' + resposta.status + ').');
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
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
