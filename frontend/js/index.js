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