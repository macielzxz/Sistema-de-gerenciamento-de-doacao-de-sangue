var sessao = exigirSessao(['doador']);

if (sessao) {
  carregar();
}

async function carregar() {
  try {
    var dados = await chamarApi('GET', '/api/beneficios');
    desenharAviso(dados);
    desenharEscolha(dados);
    desenharLista(dados.beneficios);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function iconeDoTipo(tipo) {
  return tipo === 'app' ? icone('LocalTaxi') : icone('DirectionsBus');
}

function montarAviso(classe, nomeIcone, texto) {
  return '<div class="banner ' + classe + '">' + icone(nomeIcone) + '<span>' + texto + '</span></div>';
}

function desenharAviso(dados) {
  var aviso = document.getElementById('avisoBeneficios');

  if (dados.disponiveis > 0) {
    aviso.innerHTML = montarAviso('apto', 'CardGiftcard',
      'Você tem ' + dados.disponiveis + ' benefício(s) disponível(is). Escolha abaixo.');
  } else if (dados.doacoes < 2) {
    var faltam = 2 - dados.doacoes;
    aviso.innerHTML = montarAviso('info', 'CardGiftcard',
      'O benefício é liberado a partir da 2ª doação confirmada. Faltam ' + faltam + ' doação(ões).');
  } else {
    aviso.innerHTML = montarAviso('info', 'CardGiftcard',
      'Você já resgatou todos os benefícios. Um novo é liberado a cada doação confirmada.');
  }
}

function desenharEscolha(dados) {
  var area = document.getElementById('areaEscolha');

  if (dados.disponiveis <= 0) {
    area.innerHTML = '<p class="muted">Nenhum benefício para resgatar agora.</p>';
    return;
  }

  var html = '<div class="opcoes-beneficio">';
  for (var i = 0; i < dados.tipos.length; i++) {
    var t = dados.tipos[i];
    html += '<button type="button" class="opcao-beneficio" data-tipo="' + limpar(t.tipo) + '">' +
      iconeDoTipo(t.tipo) + '<strong>' + limpar(t.nome) + '</strong><span>' + limpar(t.descricao) + '</span></button>';
  }
  area.innerHTML = html + '</div>';
}

function desenharLista(lista) {
  var ul = document.getElementById('listaBeneficios');

  if (lista.length === 0) {
    ul.innerHTML = '<li class="muted">Você ainda não resgatou nenhum benefício.</li>';
    return;
  }

  var rotulos = { ativo: 'Ativo', usado: 'Usado', expirado: 'Expirado' };
  var html = '';

  for (var i = 0; i < lista.length; i++) {
    var b = lista[i];
    var botao = '';
    if (b.status === 'ativo') {
      botao = '<button type="button" class="btn sec" data-usar="' + b.id + '">' + icone('Check') + ' Marcar como usado</button>';
    }
    html += '<li><span><strong>' + limpar(b.nome) + '</strong><br>Código: <code>' + limpar(b.codigo) + '</code><br>' +
      '<span class="muted">Válido até ' + formatarDataBR(b.validoAte) + '</span></span>' +
      '<span><span class="selo ' + b.status + '">' + rotulos[b.status] + '</span> ' + botao + '</span></li>';
  }
  ul.innerHTML = html;
}

document.getElementById('areaEscolha').addEventListener('click', function (evento) {
  var botao = evento.target.closest('button[data-tipo]');
  if (botao) {
    resgatar(botao.getAttribute('data-tipo'));
  }
});

document.getElementById('listaBeneficios').addEventListener('click', function (evento) {
  var botao = evento.target.closest('button[data-usar]');
  if (botao) {
    usar(botao.getAttribute('data-usar'));
  }
});

async function resgatar(tipo) {
  try {
    var resposta = await chamarApi('POST', '/api/beneficios/resgatar', { tipo: tipo });
    await carregar();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function usar(id) {
  try {
    var resposta = await chamarApi('POST', '/api/beneficios/' + id + '/usar');
    await carregar();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}
