// Erro com codigo HTTP: o servidor transforma em { "erro": "mensagem" } com o status certo.

function erroHttp(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

module.exports = { erroHttp };
