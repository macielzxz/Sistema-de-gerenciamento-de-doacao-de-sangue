var sessao = exigirSessao(['atendente', 'admin']);

if (sessao) {
  document.getElementById('nomeAtendente').textContent = sessao.usuario.nome;
  carregar();
  carregarDepoimentos();
}

async function carregar() {
  try {
    var lista = await chamarApi('GET', '/api/atendente/agendamentos');
    desenharLinhas(lista);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function desenharLinhas(lista) {
  var corpo = document.getElementById('linhas');

  if (lista.length === 0) {
    corpo.innerHTML = '<tr><td colspan="5" class="muted">Nenhum agendamento em aberto.</td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < lista.length; i++) {
    var a = lista[i];
    html += '<tr>' +
      '<td>' + formatarDataHora(a.dataHora) + '</td>' +
      '<td>' + limpar(a.nome) + '</td>' +
      '<td>' + limpar(a.tipoSanguineo) + '</td>' +
      '<td>' + limpar(a.hemocentro) + '</td>' +
      '<td><button type="button" class="btn ok" data-acao="confirmar" data-id="' + a.id + '">' + icone('Check') + ' Confirmar</button>' +
      '<button type="button" class="btn sec" data-acao="faltou" data-id="' + a.id + '">' + icone('Close') + ' Faltou</button></td>' +
      '</tr>';
  }
  corpo.innerHTML = html;
}

document.getElementById('linhas').addEventListener('click', async function (evento) {
  var botao = evento.target.closest('button[data-acao]');
  if (!botao) {
    return;
  }

  var id = botao.getAttribute('data-id');
  var acao = botao.getAttribute('data-acao');

  try {
    var resposta = await chamarApi('POST', '/api/atendente/doacoes/' + id + '/' + acao);
    await carregar();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
});

async function carregarDepoimentos() {
  try {
    var lista = await chamarApi('GET', '/api/depoimentos');
    desenharListaDepoimentos(lista);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function desenharListaDepoimentos(lista) {
  var ul = document.getElementById('listaDepoimentos');

  if (lista.length === 0) {
    ul.innerHTML = '<li class="muted">Nenhum depoimento publicado.</li>';
    return;
  }

  var html = '';
  for (var i = 0; i < lista.length; i++) {
    var d = lista[i];
    html += '<li><span>' + limpar(d.texto) + '<br><span class="muted">' + limpar(d.origem) + ' · ' +
      formatarDataBR(d.data) + (d.exemplo ? ' · exemplo' : '') + '</span></span>' +
      '<button type="button" class="btn sec" data-remover="' + d.id + '">' + icone('Close') + ' Remover</button></li>';
  }
  ul.innerHTML = html;
}

document.getElementById('listaDepoimentos').addEventListener('click', async function (evento) {
  var botao = evento.target.closest('button[data-remover]');
  if (!botao) {
    return;
  }

  try {
    var resposta = await chamarApi('POST', '/api/atendente/depoimentos/' + botao.getAttribute('data-remover') + '/remover');
    await carregarDepoimentos();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
});

document.getElementById('formDepoimento').addEventListener('submit', async function (evento) {
  evento.preventDefault();

  try {
    var resposta = await chamarApi('POST', '/api/atendente/depoimentos', {
      texto: document.getElementById('depTexto').value,
      origem: document.getElementById('depOrigem').value,
      autorizado: document.getElementById('depAutorizado').checked
    });
    document.getElementById('formDepoimento').reset();
    await carregarDepoimentos();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
});
