// Middleware de autenticacao e autorizacao. Roda antes de qualquer rota, nesta ordem:
//   1. autenticar: le o token (JWT) e descobre quem e a pessoa, olhando os dados do servidor
//   2. autorizar: confere se o perfil dela pode usar a rota (401 sem login, 403 sem permissao)

const { erroHttp } = require('./erros.js');

function criarAutorizacao(sessoes, buscarUsuario) {
  function autenticar(token) {
    const usuarioId = sessoes.usuarioDe(token);
    if (usuarioId === null) {
      return null;
    }
    const usuario = buscarUsuario(usuarioId);
    if (!usuario) {
      return null;
    }
    // O perfil vem dos dados do servidor, nao do token: mudar o perfil de alguem vale na hora.
    return { usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil, hemocentroId: usuario.hemocentroId } };
  }

  function autorizar(rota, sessao) {
    if (rota.perfis === null) {
      return;
    }
    if (!sessao) {
      throw erroHttp(401, 'Faça login para continuar.');
    }
    if (rota.perfis.indexOf(sessao.usuario.perfil) === -1) {
      throw erroHttp(403, 'Você não tem acesso a esta área.');
    }
  }

  return { autenticar, autorizar };
}

module.exports = { criarAutorizacao };
