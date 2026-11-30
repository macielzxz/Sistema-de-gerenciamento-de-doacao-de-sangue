var sessao = exigirSessao(['doador']);
var hemocentros = [];

if (sessao) {
  iniciar();
}

function agoraLocal() {
  var d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

async function iniciar() {
  try {
    hemocentros = await chamarApi('GET', '/api/hemocentros');
    desenharMapa('mapaHemocentros', hemocentros);
    await carregar();
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function carregar() {
  var dados = await chamarApi('GET', '/api/doador/resumo');
  desenharAviso(dados.aptidao);
  desenharAgendar(dados);
}

function desenharAviso(apt) {
  var banner = document.getElementById('banner');

  if (apt.apto) {
    banner.innerHTML = '<div class="banner apto">' + icone('CheckCircle') + '<span>Você já pode doar! Escolha o dia e o horário abaixo.</span></div>';
    return;
  }

  var texto = 'Você poderá doar a partir de ' + formatarDataBR(apt.proximaData) + '.';
  if (apt.motivo === 'limite_anual') {
    texto += ' Esse é o limite de doações por ano.';
  }
  banner.innerHTML = '<div class="banner espera">' + icone('Schedule') + '<span>' + texto + '</span></div>';
}

function desenharAgendar(dados) {
  var area = document.getElementById('areaAgendar');

  if (dados.agendamento) {
    area.innerHTML = '<p>Doação agendada para <strong>' + formatarDataHora(dados.agendamento.dataHora) +
      '</strong> no ' + limpar(dados.agendamento.hemocentro) + '.</p>' +
      '<button type="button" class="btn sec" id="btnCancelar" style="margin-top:12px">' + icone('EventBusy') + ' Cancelar agendamento</button>';
    document.getElementById('btnCancelar').addEventListener('click', function () {
      cancelar(dados.agendamento.id);
    });
    return;
  }

  var opcoes = '';
  for (var i = 0; i < hemocentros.length; i++) {
    opcoes += '<option value="' + hemocentros[i].id + '">' + limpar(hemocentros[i].nome) + '</option>';
  }

  var minimo = agoraLocal();
  if (!dados.aptidao.apto) {
    minimo = dados.aptidao.proximaData + 'T00:00';
  }

  area.innerHTML =
    '<form id="formAgendar">' +
      '<div class="linha2">' +
        '<div class="campo"><label for="hemocentro">Hemocentro</label><select id="hemocentro">' + opcoes + '</select></div>' +
        '<div class="campo"><label for="dataHora">Data e hora</label><input id="dataHora" type="datetime-local" step="1800" min="' + minimo + '" required></div>' +
      '</div>' +
      '<p class="muted" id="dicaHorario" style="margin-bottom:12px"></p>' +
      '<button type="submit" class="btn">' + icone('EventAvailable') + ' Agendar</button>' +
    '</form>';

  document.getElementById('formAgendar').addEventListener('submit', agendar);
  document.getElementById('hemocentro').addEventListener('change', atualizarDicaHorario);
  atualizarDicaHorario();
}

async function agendar(evento) {
  evento.preventDefault();
  try {
    await chamarApi('POST', '/api/doacoes/agendar', {
      hemocentroId: document.getElementById('hemocentro').value,
      dataHora: document.getElementById('dataHora').value
    });
    await carregar();
    mostrarMensagem('Doação agendada!', 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

async function cancelar(id) {
  try {
    await chamarApi('POST', '/api/doacoes/' + id + '/cancelar');
    await carregar();
    mostrarMensagem('Agendamento cancelado.', 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function atualizarDicaHorario() {
  var id = Number(document.getElementById('hemocentro').value);
  var texto = '';

  for (var i = 0; i < hemocentros.length; i++) {
    if (hemocentros[i].id === id && hemocentros[i].funcionamento) {
      texto = 'Atendimento: ' + hemocentros[i].funcionamento + '.';
    }
  }
  document.getElementById('dicaHorario').textContent = texto;
}
