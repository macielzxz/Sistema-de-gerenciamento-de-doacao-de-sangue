function criarLimitador(opcoes, agora) {
  const relogio = agora || function () { return Date.now(); };
  const falhas = new Map();

  function recentes(chave) {
    const limite = relogio() - opcoes.janelaMs;
    const lista = (falhas.get(chave) || []).filter(function (momento) { return momento > limite; });
    if (lista.length === 0) {
      falhas.delete(chave);
    } else {
      falhas.set(chave, lista);
    }
    return lista;
  }

  return {
    bloqueado(chave) {
      return recentes(chave).length >= opcoes.maximo;
    },
    registrarFalha(chave) {
      const lista = recentes(chave);
      lista.push(relogio());
      falhas.set(chave, lista);
    },
    zerar(chave) {
      falhas.delete(chave);
    }
  };
}

module.exports = { criarLimitador };
