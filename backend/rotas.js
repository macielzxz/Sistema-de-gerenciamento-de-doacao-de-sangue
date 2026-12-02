// Rotas da API. As regras de negocio e a tabela de rotas (verbos, caminhos, status e perfis) ficam em
// frontend/js/servidor-local.js, as mesmas das telas de teste. Aqui entra o que so existe num servidor de verdade:
// dados em arquivo, senha com bcrypt, login com JWT, middleware de autorizacao e limite de tentativas de login.

const crypto = require('node:crypto');
const { criarArmazenamento } = require('./armazenamento.js');
const senhas = require('./senhas.js');
const { criarSessoes } = require('./sessoes.js');
const { criarAutorizacao } = require('./autorizacao.js');
const { criarLimitador } = require('./limitador.js');
const { erroHttp } = require('./erros.js');

function criarRotas(opcoes) {
  // O servidor-local.js le e grava os dados em "localStorage". No servidor, esse nome aponta para o arquivo JSON.
  global.localStorage = criarArmazenamento(opcoes.arquivo);

  const local = require('../frontend/js/servidor-local.js');
  local.definirCodificadorDeSenha({ gerar: senhas.gerar, conferir: senhas.conferir });
  local.definirModoTeste(opcoes.modoTeste !== false);
  local.lerDados(); // na primeira vez, cria o arquivo com os dados iniciais

  const sessoes = criarSessoes({
    segredo: opcoes.segredoJwt || crypto.randomBytes(32).toString('hex'),
    relogio: opcoes.relogio
  });
  const limitador = criarLimitador({ maximo: 5, janelaMs: 10 * 60 * 1000 }, opcoes.relogio);
  const autorizacao = criarAutorizacao(sessoes, function (usuarioId) {
    return local.lerDados().usuarios.find(function (u) { return u.id === usuarioId; });
  });

  async function entrar(corpo, ip) {
    const email = String((corpo && corpo.email) || '').trim().toLowerCase();
    const chave = String(ip) + '|' + email;

    if (limitador.bloqueado(chave)) {
      throw erroHttp(429, 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.');
    }

    try {
      const resposta = await local.chamarApiLocal('POST', '/api/auth/login', corpo || {}, null);
      limitador.zerar(chave);
      return { token: sessoes.criar(resposta.usuario.id), usuario: resposta.usuario };
    } catch (erro) {
      if (erro.status === 401) {
        limitador.registrarFalha(chave);
      }
      throw erro;
    }
  }

  // Devolve { status, corpo }. Erros saem como excecoes com .status (404, 405, 401, 403, 400, 409, 429...).
  async function tratar(metodo, caminho, corpo, token, ip) {
    const rota = local.encontrarRota(metodo, caminho).rota;

    const sessao = autorizacao.autenticar(token);
    autorizacao.autorizar(rota, sessao);

    if (rota.nome === 'login') {
      return { status: rota.status, corpo: await entrar(corpo, ip) };
    }

    const resposta = await local.chamarApiLocal(metodo, caminho, corpo, sessao);
    if (rota.nome === 'logout') {
      sessoes.encerrar(token);
    }
    return { status: rota.status, corpo: resposta };
  }

  return { tratar };
}

module.exports = { criarRotas };
