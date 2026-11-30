const fs = require('node:fs');
const path = require('node:path');

function criarArmazenamento(arquivo) {
  let dados = {};

  if (fs.existsSync(arquivo)) {
    try {
      dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch (erro) {
      throw new Error('O arquivo de dados está corrompido e não foi alterado: ' + arquivo);
    }
  } else {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  }

  function gravar() {
    const temporario = arquivo + '.tmp';
    fs.writeFileSync(temporario, JSON.stringify(dados, null, 2));
    fs.renameSync(temporario, arquivo);
  }

  return {
    getItem(chave) {
      if (!Object.prototype.hasOwnProperty.call(dados, chave)) {
        return null;
      }
      const valor = dados[chave];
      return typeof valor === 'string' ? valor : JSON.stringify(valor);
    },
    setItem(chave, valor) {
      try {
        dados[chave] = JSON.parse(valor); 
      } catch (erro) {
        dados[chave] = String(valor);
      }
      gravar();
    },
    removeItem(chave) {
      delete dados[chave];
      gravar();
    }
  };
}

module.exports = { criarArmazenamento };
