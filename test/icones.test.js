const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { CAMINHOS_ICONES, icone } = require('../frontend/js/icones.js');
const raiz = path.join(__dirname, '..', 'frontend');

function arquivos(pasta, extensao) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = path.join(pasta, item.name);
    if (item.isDirectory()) return arquivos(caminho, extensao);
    return caminho.endsWith(extensao) ? [caminho] : [];
  });
}

test('todo icone usado no HTML e no JS existe na lista', () => {
  const usados = new Set();

  for (const arq of arquivos(raiz, '.html')) {
    const texto = fs.readFileSync(arq, 'utf8');
    for (const m of texto.matchAll(/data-icone="(\w+)"/g)) usados.add(m[1]);
  }
  for (const arq of arquivos(path.join(raiz, 'js'), '.js')) {
    if (arq.endsWith('icones.js')) continue;
    const texto = fs.readFileSync(arq, 'utf8');
    for (const chamada of texto.matchAll(/\bicone\(([^)]*)\)/g)) {
      for (const m of chamada[1].matchAll(/'(\w+)'/g)) usados.add(m[1]);
    }
  }

  assert.ok(usados.size >= 15, 'esperava achar varios icones, achou ' + usados.size);
  const faltando = [...usados].filter((nome) => !CAMINHOS_ICONES[nome]);
  assert.deepEqual(faltando, []);
});

test('icone() monta o svg', () => {
  const svg = icone('Bloodtype');
  assert.match(svg, /^<svg class="icone" viewBox="0 0 24 24"/);
  assert.match(svg, /<path d="M12 2c/);
  assert.equal(icone('Schedule').match(/<path/g).length, 2); 
  assert.match(icone('Check', 'extra'), /class="icone extra"/);
});

test('nao sobrou emoji nas paginas', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2696}\u{2764}]/u;
  const todos = [...arquivos(raiz, '.html'), ...arquivos(raiz, '.js'), ...arquivos(raiz, '.css')];
  for (const arq of todos) {
    assert.ok(!emoji.test(fs.readFileSync(arq, 'utf8')), 'emoji em ' + path.relative(raiz, arq));
  }
});
