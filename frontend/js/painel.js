var sessao = exigirSessao(['doador']);

if (sessao) {
  iniciar();
}

async function iniciar() {
  document.getElementById('nomeDoador').textContent = sessao.usuario.nome;

  try {
    var dados = await chamarApi('GET', '/api/doadores/me/resumo');
    desenharBanner(dados);
    desenharCartoes(dados);
    desenharHistorico(dados.historico);
    desenharDepoimentos('depoimentos', await chamarApi('GET', '/api/depoimentos'), 3);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function montarBanner(classe, nomeIcone, html) {
  return '<div class="banner ' + classe + '">' + icone(nomeIcone) + '<span>' + html + '</span></div>';
}

function desenharBanner(dados) {
  var apt = dados.aptidao;
  var banner = document.getElementById('banner');
  var link = ' <a class="link" style="color:inherit" href="agendar.html">';

  if (dados.agendamento) {
    banner.innerHTML = montarBanner('info', 'Event', 'Você tem uma doação agendada para ' +
      formatarDataHora(dados.agendamento.dataHora) + ' no ' + limpar(dados.agendamento.hemocentro) + '.' +
      link + 'Ver agendamento</a>');
  } else if (apt.apto && apt.proximaData === null) {
    banner.innerHTML = montarBanner('apto', 'CheckCircle', 'Você está pronto para a sua primeira doação!' +
      link + 'Agende agora.</a>');
  } else if (apt.apto) {
    banner.innerHTML = montarBanner('apto', 'CheckCircle', 'Você já pode doar novamente!' +
      link + 'Agende a sua próxima doação.</a>');
  } else {
    var texto = 'Você poderá doar novamente em ' + formatarDataBR(apt.proximaData) +
      ' (faltam ' + apt.diasRestantes + ' dias).';
    if (apt.motivo === 'limite_anual') {
      texto += ' Esse é o limite de doações por ano.';
    }
    banner.innerHTML = montarBanner('espera', 'Schedule', texto);
  }
}

function desenharCartoes(dados) {
  var apt = dados.aptidao;
  var nivel = dados.nivel;
  var total = dados.impacto.doacoes;

  var proxima = 'Disponível agora';
  if (!apt.apto && apt.proximaData !== null) {
    proxima = formatarDataBR(apt.proximaData);
  }

  var nomeNivel = 'Ainda sem nível';
  if (nivel.atual) {
    nomeNivel = nivel.atual.nome;
  }

  var progresso = '<p class="muted">Nível máximo alcançado!</p>';
  if (nivel.proximo) {
    var base = nivel.atual ? nivel.atual.minimoDoacoes : 0;
    var porcento = Math.round(((total - base) / (nivel.proximo.minimoDoacoes - base)) * 100);
    progresso = '<div class="barra"><div style="width:' + porcento + '%"></div></div>' +
      '<p class="muted">Faltam ' + nivel.faltam + ' doação(ões) para ' + limpar(nivel.proximo.nome) + '</p>';
  }

  var textoImpacto = 'Faça a sua primeira doação para começar a ajudar pessoas.';
  if (total > 0) {
    textoImpacto = 'Estimativa de até ' + PESSOAS_POR_DOACAO + ' pessoas por doação. Você já doou ' + total +
      ' vez(es), um total de ' + formatarVolume(dados.impacto.mlDoados) + ' de sangue.';
  }

  var disponiveis = dados.beneficios.disponiveis;
  var textoBeneficio = disponiveis > 0 ? 'Resgatar agora' : 'Liberado a partir da 2ª doação';

  document.getElementById('cartoes').innerHTML =
    '<div class="card"><p class="muted rotulo">' + icone('Event') + 'Próxima doação</p><p class="numero">' + proxima + '</p>' +
      '<p class="muted">Tipo sanguíneo: ' + limpar(dados.doador.tipoSanguineo) + '</p></div>' +
    '<div class="card"><p class="muted rotulo">' + icone('TrendingUp') + 'Seu nível</p><p class="numero">' + limpar(nomeNivel) + '</p>' + progresso + '</div>' +
    '<div class="card"><p class="muted rotulo">' + icone('Favorite') + 'Pessoas ajudadas</p><p class="numero">' + dados.impacto.pessoasAjudadas + '</p>' +
      '<p class="muted">' + textoImpacto + '</p></div>' +
    '<div class="card"><p class="muted rotulo">' + icone('LocalFireDepartment') + 'Sequência em dia</p><p class="numero">' + dados.sequencia.atual + '</p>' +
      '<p class="muted">Melhor sequência: ' + dados.sequencia.melhor + '</p></div>' +
    '<div class="card"><p class="muted rotulo">' + icone('CardGiftcard') + 'Benefícios de transporte</p><p class="numero">' + disponiveis + '</p>' +
      '<p class="muted"><a class="link" href="beneficios.html">' + textoBeneficio + '</a></p></div>';

}

function desenharHistorico(lista) {
  var html = '<li class="muted">Nenhuma doação confirmada ainda.</li>';

  if (lista.length > 0) {
    html = '';
    for (var i = 0; i < lista.length; i++) {
      html += '<li><span>' + formatarDataBR(lista[i].data) + '</span><span>' + limpar(lista[i].hemocentro) + '</span></li>';
    }
  }
  document.getElementById('historico').innerHTML = html;
}
