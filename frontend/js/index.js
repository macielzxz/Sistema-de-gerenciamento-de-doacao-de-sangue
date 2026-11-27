var sessaoAtual = lerSessao();

if (sessaoAtual) {
  var linkEntrar = document.getElementById('linkEntrar');
  linkEntrar.innerHTML = icone('Dashboard') + ' Meu painel';
  linkEntrar.href = paginaInicial(sessaoAtual.usuario);
}
