// Servidor do Doe Sangue: entrega as telas (pasta frontend) e a API (/api/...).
// Uso: npm start   ->   http://localhost:3000

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { criarRotas } = require('./rotas.js');
const { erroHttp } = require('./erros.js');

const RAIZ_FRONTEND = path.join(__dirname, '..', 'frontend');
const LIMITE_CORPO = 100 * 1024;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const METODOS_DA_API = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function responderJson(res, status, corpo) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(texto),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(texto);
}

function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.method === 'GET') {
      resolve(null);
      return;
    }

    const partes = [];
    let total = 0;
    let estourou = false;

    req.on('data', function (pedaco) {
      if (estourou) {
        return; // continua escoando o que o navegador manda, sem guardar
      }
      total += pedaco.length;
      if (total > LIMITE_CORPO) {
        estourou = true;
        reject(erroHttp(413, 'Os dados enviados são grandes demais.'));
        return;
      }
      partes.push(pedaco);
    });
    req.on('end', function () {
      if (estourou) {
        return;
      }
      const texto = Buffer.concat(partes).toString('utf8');
      if (texto.trim() === '') {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(texto));
      } catch (erro) {
        reject(erroHttp(400, 'Os dados enviados não são um JSON válido.'));
      }
    });
    req.on('error', reject);
  });
}

function extrairToken(req) {
  const cabecalho = String(req.headers.authorization || '');
  return cabecalho.indexOf('Bearer ') === 0 ? cabecalho.slice(7).trim() : null;
}

function servirArquivo(req, res, caminhoUrl) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    responderJson(res, 405, { erro: 'Método não permitido.' });
    return;
  }

  let relativo;
  try {
    relativo = decodeURIComponent(caminhoUrl);
  } catch (erro) {
    responderJson(res, 400, { erro: 'Endereço inválido.' });
    return;
  }
  if (relativo.indexOf('\0') !== -1) {
    responderJson(res, 400, { erro: 'Endereço inválido.' });
    return;
  }

  let absoluto = path.normalize(path.join(RAIZ_FRONTEND, relativo));
  if (absoluto !== RAIZ_FRONTEND && absoluto.indexOf(RAIZ_FRONTEND + path.sep) !== 0) {
    responderJson(res, 403, { erro: 'Acesso negado.' });
    return;
  }

  fs.stat(absoluto, function (erroStat, info) {
    if (!erroStat && info.isDirectory()) {
      absoluto = path.join(absoluto, 'index.html');
    }

    fs.stat(absoluto, function (erro, arquivo) {
      if (erro || !arquivo.isFile()) {
        responderJson(res, 404, { erro: 'Página não encontrada.' });
        return;
      }

      res.writeHead(200, {
        'Content-Type': TIPOS[path.extname(absoluto).toLowerCase()] || 'application/octet-stream',
        'Content-Length': arquivo.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(absoluto).pipe(res);
    });
  });
}

function criarServidor(opcoes) {
  const rotas = criarRotas(opcoes);

  return http.createServer(async function (req, res) {
    let caminho;
    try {
      caminho = new URL(req.url, 'http://localhost').pathname;
    } catch (erro) {
      responderJson(res, 400, { erro: 'Endereço inválido.' });
      return;
    }

    if (caminho.indexOf('/api/') !== 0) {
      servirArquivo(req, res, caminho);
      return;
    }

    if (METODOS_DA_API.indexOf(req.method) === -1) {
      responderJson(res, 405, { erro: 'Método não permitido.' });
      return;
    }

    try {
      const corpo = await lerCorpo(req);
      const resposta = await rotas.tratar(req.method, caminho, corpo, extrairToken(req), req.socket.remoteAddress);
      responderJson(res, resposta.status, resposta.corpo);
    } catch (erro) {
      if (erro && erro.status) {
        responderJson(res, erro.status, { erro: erro.message });
      } else {
        console.error(erro);
        responderJson(res, 500, { erro: 'Erro interno do servidor.' });
      }
    }
  });
}

module.exports = { criarServidor };

if (require.main === module) {
  // Le o arquivo .env da raiz do projeto, se existir (precisa do Node 20.12 ou mais novo).
  const arquivoEnv = path.join(__dirname, '..', '.env');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(arquivoEnv)) {
    process.loadEnvFile(arquivoEnv);
  }
  if (!process.env.JWT_SECRET) {
    console.warn('Aviso: JWT_SECRET não definido. Usando um segredo temporário: os logins valem só até reiniciar o servidor.');
  }

  const porta = Number(process.env.PORT) || 3000;
  const endereco = process.env.HOST || '127.0.0.1';
  const arquivo = process.env.DOE_ARQUIVO_DADOS || path.join(__dirname, 'dados', 'banco.json');
  const servidor = criarServidor({
    arquivo: arquivo,
    modoTeste: process.env.DOE_MODO_TESTE !== 'false',
    segredoJwt: process.env.JWT_SECRET
  });

  servidor.on('error', function (erro) {
    if (erro.code === 'EADDRINUSE') {
      console.error('A porta ' + porta + ' já está em uso. Feche o outro programa ou use outra porta (veja o README).');
    } else {
      console.error(erro);
    }
    process.exit(1);
  });

  servidor.listen(porta, endereco, function () {
    console.log('Doe Sangue rodando em http://localhost:' + porta);
    console.log('Dados guardados em: ' + arquivo);
  });
}
