var sessao = exigirSessao(['doador']);

if (sessao) {
  iniciar();
}

async function iniciar() {
  try {
    var dados = await chamarApi('GET', '/api/doadores/me/resumo');
    desenharConquistas(dados.conquistas);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function desenharConquistas(lista) {
  var ganhas = 0;
  var html = '';

  for (var i = 0; i < lista.length; i++) {
    var c = lista[i];
    if (c.ganha) {
      ganhas++;
    }
    html += '<div class="conquista' + (c.ganha ? '' : ' bloqueada') + '">' +
      '<strong>' + icone(c.ganha ? 'EmojiEvents' : 'Lock') + limpar(c.nome) + '</strong>' +
      '<span>' + limpar(c.descricao) + '</span></div>';
  }

  document.getElementById('resumoConquistas').textContent = ganhas + ' de ' + lista.length + ' conquistas';
  document.getElementById('conquistas').innerHTML = html;
}