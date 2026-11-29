function desenharDepoimentos(idContainer, lista, limite) {
  var area = document.getElementById(idContainer);

  if (lista.length === 0) {
    area.innerHTML = '<p class="muted">Ainda não há depoimentos publicados.</p>';
    return;
  }

  var quantidade = limite ? Math.min(limite, lista.length) : lista.length;
  var html = '';

  for (var i = 0; i < quantidade; i++) {
    var d = lista[i];
    html += '<figure class="depoimento">' + icone('Favorite') +
      '<blockquote>' + limpar(d.texto) + '</blockquote>' +
      '<figcaption>' + limpar(d.origem) + ' · ' + formatarDataBR(d.data) +
      (d.exemplo ? '<span class="selo">Exemplo</span>' : '') + '</figcaption></figure>';
  }
  area.innerHTML = html;
}
