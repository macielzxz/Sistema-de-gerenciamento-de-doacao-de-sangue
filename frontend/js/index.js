var sessaoAtual = lerSessao();

if (sessaoAtual) {
  var linkEntrar = document.getElementById('linkEntrar');
  linkEntrar.innerHTML = icone('Dashboard') + ' Meu painel';
  linkEntrar.href = paginaInicial(sessaoAtual.usuario);
}

carregarNumeros();

async function carregarNumeros() {
  try {
    var n = await chamarApi('GET', '/api/estatisticas');
    document.getElementById('numPessoas').textContent = n.pessoasAjudadas;
    document.getElementById('numSangue').textContent = formatarVolume(n.mlDoados);
    document.getElementById('numDoacoes').textContent = n.doacoes;
  } catch (erro) {
    console.warn('Não foi possível carregar os números gerais: ' + erro.message);
  }
}

carregarMapa();

async function carregarMapa() {
  try {
    var hemocentros = await chamarApi('GET', '/api/hemocentros');
    desenharMapa('mapaHome', hemocentros);
  } catch (erro) {
    console.warn('Não foi possível carregar o mapa: ' + erro.message);
  }
}

carregarDepoimentos();

async function carregarDepoimentos() {
  try {
    var lista = await chamarApi('GET', '/api/depoimentos');
    desenharDepoimentos('depoimentosHome', lista, 3);
  } catch (erro) {
    console.warn('Não foi possível carregar os depoimentos: ' + erro.message);
  }
}
