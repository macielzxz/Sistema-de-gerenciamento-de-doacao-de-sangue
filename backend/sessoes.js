const crypto = require('node:crypto');

const VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;

function criarSessoes(agora) {
  const relogio = agora || function () { return Date.now(); };
  const ativas = new Map();

  function limparVencidas() {
    ativas.forEach(function (sessao, token) {
      if (sessao.expiraEm < relogio()) {
        ativas.delete(token);
      }
    });
  }

  return {
    criar(usuarioId) {
      limparVencidas();
      const token = crypto.randomBytes(32).toString('hex');
      ativas.set(token, { usuarioId: usuarioId, expiraEm: relogio() + VALIDADE_MS });
      return token;
    },
    usuarioDe(token) {
      if (typeof token !== 'string') {
        return null;
      }
      const sessao = ativas.get(token);
      if (!sessao) {
        return null;
      }
      if (sessao.expiraEm < relogio()) {
        ativas.delete(token);
        return null;
      }
      return sessao.usuarioId;
    },
    encerrar(token) {
      ativas.delete(token);
    }
  };
}

module.exports = { criarSessoes, VALIDADE_MS };
