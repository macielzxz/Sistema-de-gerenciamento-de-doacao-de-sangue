const { criarArmazenamento } = require('./armazenamento.js');
const senhas = require('./senhas.js');
const { criarSessoes } = require('./sessoes.js');
const { criarLimitador } = require('./limitador.js');

function erroHttp(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function criarRotas(opcoes) {
  global.localStorage = criarArmazenamento(opcoes.arquivo);

  const local = require('../frontend/js/servidor-local.js');
  local.definirCodificadorDeSenha({ gerar: senhas.gerar, conferir: senhas.conferir });
  local.definirModoTeste(opcoes.modoTeste !== false);
  local.lerDados(); 

  const sessoes = criarSessoes(opcoes.relogio);
  const limitador = criarLimitador({ maximo: 5, janelaMs: 10 * 60 * 1000 }, opcoes.relogio);

  function montarSessao(token) {
    const usuarioId = sessoes.usuarioDe(token);
    if (usuarioId === null) {
      return null;
    }
    const usuario = local.lerDados().usuarios.find(function (u) { return u.id === usuarioId; });
    if (!usuario) {
      return null;
    }
    return { usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil, hemocentroId: usuario.hemocentroId } };
  }

  async function tratar(metodo, caminho, corpo, token, ip) {
    const rota = metodo + ' ' + caminho;

    if (rota === 'POST /api/auth/login') {
      const email = String((corpo && corpo.email) || '').trim().toLowerCase();
      const chave = String(ip) + '|' + email;

      if (limitador.bloqueado(chave)) {
        throw erroHttp(429, 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.');
      }

      try {
        const resposta = await local.chamarApiLocal(metodo, caminho, corpo || {}, null);
        limitador.zerar(chave);
        return { token: sessoes.criar(resposta.usuario.id), usuario: resposta.usuario };
      } catch (erro) {
        if (erro.status === 401) {
          limitador.registrarFalha(chave);
        }
        throw erro;
      }
    }

    if (rota === 'POST /api/auth/logout') {
      sessoes.encerrar(token);
      return { mensagem: 'Sessão encerrada.' };
    }

    return local.chamarApiLocal(metodo, caminho, corpo, montarSessao(token));
  }

  return { tratar };
}

module.exports = { criarRotas, erroHttp };
