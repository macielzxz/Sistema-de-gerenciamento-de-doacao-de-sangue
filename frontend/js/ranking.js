var sessao = exigirSessao(['doador']);

if (sessao) {
  carregar();
}

async function carregar() {
  try {
    var dados = await chamarApi('GET', '/api/ranking');
    desenharAviso(dados.eu);
    desenharParticipacao(dados.eu);
    desenharTabela(dados);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}

function montarAviso(classe, nomeIcone, texto) {
  return '<div class="banner ' + classe + '">' + icone(nomeIcone) + '<span>' + texto + '</span></div>';
}

function desenharAviso(eu) {
  var aviso = document.getElementById('avisoRanking');

  if (!eu.participa) {
    aviso.innerHTML = montarAviso('info', 'Leaderboard', 'Você não aparece no ranking. Participe com um apelido para se comparar com a comunidade.');
  } else if (eu.posicao === null) {
    aviso.innerHTML = montarAviso('info', 'Leaderboard', 'Você está participando. Faça a sua primeira doação confirmada para entrar na lista.');
  } else {
    aviso.innerHTML = montarAviso('apto', 'EmojiEvents', 'Você está em ' + eu.posicao + 'º lugar, com ' + eu.doacoes + ' doação(ões).');
  }
}

function desenharParticipacao(eu) {
  var area = document.getElementById('areaParticipacao');
  var textoBotao = eu.participa ? 'Atualizar apelido' : 'Participar do ranking';
  var botaoSair = '';

  if (eu.participa) {
    botaoSair = '<button type="button" class="btn sec" id="btnSairRanking">' + icone('Close') + ' Sair do ranking</button>';
  }

  area.innerHTML =
    '<form id="formRanking" class="form-ranking">' +
      '<div class="campo"><label for="apelido">Apelido (não use o seu nome completo)</label>' +
        '<input id="apelido" maxlength="20" required></div>' +
      '<button type="submit" class="btn">' + icone('Check') + ' ' + textoBotao + '</button>' + botaoSair +
    '</form>';

  document.getElementById('apelido').value = eu.apelido;
  document.getElementById('formRanking').addEventListener('submit', function (evento) {
    evento.preventDefault();
    salvarParticipacao(true, document.getElementById('apelido').value);
  });

  if (eu.participa) {
    document.getElementById('btnSairRanking').addEventListener('click', function () {
      salvarParticipacao(false, '');
    });
  }
}

function desenharTabela(dados) {
  var corpo = document.getElementById('linhasRanking');
  var lista = dados.participantes;

  document.getElementById('resumoRanking').textContent =
    'Mostrando ' + lista.length + ' de ' + dados.total + ' participante(s).';

  if (lista.length === 0) {
    corpo.innerHTML = '<tr><td colspan="4" class="muted">Ninguém no ranking ainda. Seja o primeiro!</td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < lista.length; i++) {
    var p = lista[i];
    var medalha = p.posicao <= 3 ? icone('EmojiEvents') : '';
    html += '<tr' + (p.souEu ? ' class="meu"' : '') + '>' +
      '<td class="posicao">' + medalha + p.posicao + 'º</td>' +
      '<td>' + limpar(p.apelido) + (p.souEu ? ' (você)' : '') + '</td>' +
      '<td>' + limpar(p.nivel) + '</td>' +
      '<td>' + p.doacoes + '</td>' +
      '</tr>';
  }
  corpo.innerHTML = html;
}

async function salvarParticipacao(participa, apelido) {
  try {
    var resposta = await chamarApi('PUT', '/api/doadores/me/ranking', { participa: participa, apelido: apelido });
    await carregar();
    mostrarMensagem(resposta.mensagem, 'sucesso');
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
}
