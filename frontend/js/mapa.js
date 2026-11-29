function enderecoParaMapa(hemocentro) {
  if (hemocentro.endereco) {
    return hemocentro.nome + ', ' + hemocentro.endereco;
  }
  return hemocentro.nome + ', ' + hemocentro.cidade + ' - PB';
}

function urlMapaEmbutido(hemocentro) {
  return 'https://www.google.com/maps?q=' + encodeURIComponent(enderecoParaMapa(hemocentro)) + '&output=embed';
}

function urlComoChegar(hemocentro) {
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(enderecoParaMapa(hemocentro));
}

function desenharMapa(idContainer, hemocentros) {
  var area = document.getElementById(idContainer);

  if (!hemocentros || hemocentros.length === 0) {
    area.innerHTML = '<p class="muted">Nenhum hemocentro cadastrado.</p>';
    return;
  }

  var seletor = '';
  if (hemocentros.length > 1) {
    var opcoes = '';
    for (var i = 0; i < hemocentros.length; i++) {
      opcoes += '<option value="' + i + '">' + limpar(hemocentros[i].nome) + '</option>';
    }
    seletor = '<div class="campo"><label for="mapaSeletor">Hemocentro no mapa</label>' +
      '<select id="mapaSeletor">' + opcoes + '</select></div>';
  }

  area.innerHTML = seletor +
    '<p class="mapa-info" id="mapaInfo"></p>' +
    '<div class="mapa-moldura"><iframe id="mapaQuadro" title="Mapa do hemocentro" loading="lazy" ' +
      'referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
    '<a class="btn sec" id="mapaComoChegar" target="_blank" rel="noopener">' + icone('Place') + ' Como chegar</a>';

  function mostrar(posicao) {
    var h = hemocentros[posicao];
    var info = '<strong>' + limpar(h.nome) + '</strong><br>' + limpar(h.endereco || 'Endereço não informado');
    if (h.telefone) {
      info += '<br>Telefone: ' + limpar(h.telefone);
    }
    if (h.funcionamento) {
      info += '<br>' + limpar(h.funcionamento);
    }
    document.getElementById('mapaInfo').innerHTML = info;
    document.getElementById('mapaQuadro').src = urlMapaEmbutido(h);
    document.getElementById('mapaComoChegar').href = urlComoChegar(h);
  }

  mostrar(0);

  if (hemocentros.length > 1) {
    document.getElementById('mapaSeletor').addEventListener('change', function (evento) {
      mostrar(Number(evento.target.value));
    });
  }
}

if (typeof module !== 'undefined') {
  module.exports = { enderecoParaMapa, urlMapaEmbutido, urlComoChegar };
}
