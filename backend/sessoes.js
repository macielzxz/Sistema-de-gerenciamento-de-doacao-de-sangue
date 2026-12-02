// Login com JWT (HS256). O servidor assina o token com um segredo que so ele conhece.
// O token vale 7 dias. Como um JWT nao pode ser "desligado" sozinho, o logout guarda o identificador
// do token (jti) numa lista de revogados ate ele vencer.

const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const VALIDADE_SEGUNDOS = 7 * 24 * 60 * 60;

function criarSessoes(opcoes) {
  const segredo = opcoes.segredo;
  const relogio = opcoes.relogio || function () { return Date.now(); };
  const revogados = new Map(); // jti -> quando o token venceria (em segundos)

  function agora() {
    return Math.floor(relogio() / 1000);
  }

  function limparRevogadosVencidos() {
    revogados.forEach(function (venceEm, jti) {
      if (venceEm < agora()) {
        revogados.delete(jti);
      }
    });
  }

  function ler(token) {
    if (typeof token !== 'string' || token === '') {
      return null;
    }
    try {
      const dados = jwt.verify(token, segredo, { algorithms: ['HS256'], clockTimestamp: agora() });
      if (revogados.has(dados.jti)) {
        return null;
      }
      return dados;
    } catch (erro) {
      return null;
    }
  }

  return {
    criar(usuarioId) {
      const emitidoEm = agora();
      return jwt.sign(
        { sub: String(usuarioId), iat: emitidoEm, exp: emitidoEm + VALIDADE_SEGUNDOS, jti: crypto.randomUUID() },
        segredo,
        { algorithm: 'HS256' }
      );
    },
    usuarioDe(token) {
      const dados = ler(token);
      if (dados === null) {
        return null;
      }
      const id = Number(dados.sub);
      return Number.isInteger(id) ? id : null;
    },
    encerrar(token) {
      const dados = ler(token);
      if (dados !== null) {
        limparRevogadosVencidos();
        revogados.set(dados.jti, dados.exp);
      }
    }
  };
}

module.exports = { criarSessoes, VALIDADE_SEGUNDOS };
