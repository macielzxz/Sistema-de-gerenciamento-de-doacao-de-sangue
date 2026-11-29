const test = require('node:test');
const assert = require('node:assert/strict');

const { enderecoParaMapa, urlMapaEmbutido, urlComoChegar } = require('../frontend/js/mapa.js');

const hemocentro = {
  nome: 'Hemocentro Regional de Campina Grande',
  cidade: 'Campina Grande',
  endereco: 'Rua Professora Eutécia Vital Ribeiro, s/n, Catolé, Campina Grande - PB, CEP 58104-460'
};

test('o mapa localiza pelo nome e pelo endereco', () => {
  assert.equal(enderecoParaMapa(hemocentro), hemocentro.nome + ', ' + hemocentro.endereco);
});

test('sem endereco, usa o nome e a cidade', () => {
  const semEndereco = { nome: 'Hemonucleo de Patos', cidade: 'Patos', endereco: null };
  assert.equal(enderecoParaMapa(semEndereco), 'Hemonucleo de Patos, Patos - PB');
});

test('links do mapa e do como chegar', () => {
  const consulta = encodeURIComponent(enderecoParaMapa(hemocentro));
  assert.equal(urlMapaEmbutido(hemocentro), 'https://www.google.com/maps?q=' + consulta + '&output=embed');
  assert.equal(urlComoChegar(hemocentro), 'https://www.google.com/maps/dir/?api=1&destination=' + consulta);
});
