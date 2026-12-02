var MS_POR_DIA = 24 * 60 * 60 * 1000;

function lerData(texto) {
  var partes = texto.split('-').map(Number);
  return new Date(Date.UTC(partes[0], partes[1] - 1, partes[2]));
}

function formatarData(data) {
  return data.toISOString().slice(0, 10);
}

function somarDias(texto, dias) {
  var data = lerData(texto);
  data.setUTCDate(data.getUTCDate() + dias);
  return formatarData(data);
}

function somarMeses(texto, meses) {
  var data = lerData(texto);
  data.setUTCMonth(data.getUTCMonth() + meses);
  return formatarData(data);
}

function diferencaEmDias(inicio, fim) {
  return Math.round((lerData(fim) - lerData(inicio)) / MS_POR_DIA);
}

function hojeEmCampinaGrande() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' });
}

function dataValida(texto) {
  return /^\d{4}-\d{2}-\d{2}$/.test(texto) && formatarData(lerData(texto)) === texto;
}

function idadeEm(hoje, nascimento) {
  var idade = Number(hoje.slice(0, 4)) - Number(nascimento.slice(0, 4));
  if (hoje.slice(5) < nascimento.slice(5)) {
    idade--;
  }
  return idade;
}

function formatarDataBR(texto) {
  var partes = texto.split('-');
  return partes[2] + '/' + partes[1] + '/' + partes[0];
}


var REGRAS = {
  M: { intervaloDias: 60, maxPorAno: 4 },
  F: { intervaloDias: 90, maxPorAno: 3 }
};

function calcularProximaDoacao(sexo, datasDasDoacoes) {
  var regra = REGRAS[sexo];
  if (!regra) {
    throw new Error('Sexo inválido: use "M" ou "F"');
  }
  if (datasDasDoacoes.length === 0) {
    return { proximaData: null, motivo: null };
  }

  var datas = datasDasDoacoes.slice().sort();
  var proximaData = somarDias(datas[datas.length - 1], regra.intervaloDias);
  var motivo = 'intervalo';

  if (datas.length >= regra.maxPorAno) {
    var liberaPeloLimite = somarMeses(datas[datas.length - regra.maxPorAno], 12);
    if (liberaPeloLimite > proximaData) {
      proximaData = liberaPeloLimite;
      motivo = 'limite_anual';
    }
  }

  return { proximaData: proximaData, motivo: motivo };
}

function verificarAptidao(sexo, datasDasDoacoes, hoje) {
  var r = calcularProximaDoacao(sexo, datasDasDoacoes);

  if (r.proximaData === null || r.proximaData <= hoje) {
    return { apto: true, proximaData: r.proximaData, diasRestantes: 0, motivo: null };
  }
  return {
    apto: false,
    proximaData: r.proximaData,
    diasRestantes: diferencaEmDias(hoje, r.proximaData),
    motivo: r.motivo
  };
}

var PESSOAS_POR_DOACAO = 4;

var ML_POR_DOACAO = 450;

var MARGEM_VOLTA_DIAS = 7;

function calcularImpacto(totalDoacoes) {
  return {
    doacoes: totalDoacoes,
    pessoasAjudadas: totalDoacoes * PESSOAS_POR_DOACAO,
    mlDoados: totalDoacoes * ML_POR_DOACAO
  };
}

function formatarVolume(ml) {
  if (ml < 1000) {
    return ml + ' ml';
  }
  var litros = String(Math.round(ml / 10) / 100).replace('.', ',');
  return litros + (ml === 1000 ? ' litro' : ' litros');
}

function montarRanking(participantes) {
  var ordenados = participantes.slice().sort(function (a, b) {
    if (b.doacoes !== a.doacoes) {
      return b.doacoes - a.doacoes;
    }
    return a.apelido.localeCompare(b.apelido, 'pt-BR');
  });

  var posicao = 0;
  return ordenados.map(function (p, i) {
    if (i === 0 || p.doacoes !== ordenados[i - 1].doacoes) {
      posicao = i + 1;
    }
    return Object.assign({}, p, { posicao: posicao });
  });
}

var VALIDADE_BENEFICIO_DIAS = 30;

var VALOR_VOUCHER_APP = 15;

var TIPOS_BENEFICIO = {
  app: {
    nome: 'Voucher de app (Uber ou 99)',
    descricao: 'Crédito de R$ ' + VALOR_VOUCHER_APP.toFixed(2).replace('.', ',') + ' para ir ou voltar do hemocentro.'
  },
  onibus: {
    nome: 'Passagem de ônibus gratuita',
    descricao: 'Uma ida e volta de ônibus urbano para ir doar.'
  }
};

function calcularBeneficios(totalDoacoes, totalResgatados) {
  var ganhos = Math.max(0, totalDoacoes - 1);
  return {
    ganhos: ganhos,
    resgatados: totalResgatados,
    disponiveis: Math.max(0, ganhos - totalResgatados)
  };
}

function statusBeneficio(beneficio, hoje) {
  if (beneficio.status === 'usado') {
    return 'usado';
  }
  return beneficio.validoAte < hoje ? 'expirado' : 'ativo';
}

var NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function formatarHora(horaMinuto) {
  var minutos = horaMinuto.slice(3, 5);
  return Number(horaMinuto.slice(0, 2)) + 'h' + (minutos === '00' ? '' : minutos);
}

// Um periodo de atendimento: { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' } (dias: 0 = domingo ... 6 = sabado).
// O atendimento de um hemocentro e uma lista de periodos (por exemplo, a semana e o sabado).
function periodosDe(atendimento) {
  return Array.isArray(atendimento) ? atendimento : [atendimento];
}

function descreverPeriodo(periodo) {
  var dias = periodo.dias.slice().sort(function (a, b) { return a - b; });
  var seguidos = dias.every(function (dia, i) { return i === 0 || dia === dias[i - 1] + 1; });
  var nomes = dias.map(function (dia) { return NOMES_DIAS[dia]; });
  var texto;

  if (nomes.length === 1) {
    texto = nomes[0];
  } else if (seguidos && nomes.length > 2) {
    texto = nomes[0] + ' a ' + nomes[nomes.length - 1];
  } else {
    texto = nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
  }
  return texto + ', das ' + formatarHora(periodo.abre) + ' às ' + formatarHora(periodo.fecha);
}

function descreverFuncionamento(atendimento) {
  var texto = periodosDe(atendimento).map(descreverPeriodo).join('; ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// dataHora no formato 'AAAA-MM-DDTHH:MM'. Devolve a mensagem de erro, ou null se estiver dentro do atendimento.
function validarHorarioAtendimento(dataHora, atendimento) {
  var dia = lerData(dataHora.slice(0, 10)).getUTCDay();
  var hora = dataHora.slice(11, 16);
  var aviso = ' Atendimento: ' + descreverFuncionamento(atendimento) + '.';

  var periodoDoDia = periodosDe(atendimento).filter(function (periodo) {
    return periodo.dias.indexOf(dia) !== -1;
  })[0];

  if (!periodoDoDia) {
    return 'O hemocentro não atende neste dia da semana.' + aviso;
  }
  if (hora < periodoDoDia.abre || hora >= periodoDoDia.fecha) {
    return 'Esse horário está fora do atendimento do hemocentro.' + aviso;
  }
  return null;
}

function calcularNivel(totalDoacoes, niveis) {
  var ordenados = niveis.slice().sort(function (a, b) {
    return a.minimoDoacoes - b.minimoDoacoes;
  });
  var atual = null;
  var proximo = null;

  for (var i = 0; i < ordenados.length; i++) {
    if (ordenados[i].minimoDoacoes <= totalDoacoes) {
      atual = ordenados[i];
    } else if (proximo === null) {
      proximo = ordenados[i];
    }
  }
  return { atual: atual, proximo: proximo, faltam: proximo ? proximo.minimoDoacoes - totalDoacoes : 0 };
}

function calcularSequencia(sexo, datasDasDoacoes) {
  var datas = datasDasDoacoes.slice().sort();
  var atual = 0;
  var melhor = 0;

  for (var i = 1; i < datas.length; i++) {
    var r = calcularProximaDoacao(sexo, datas.slice(0, i));
    if (datas[i] <= somarDias(r.proximaData, MARGEM_VOLTA_DIAS)) {
      atual++;
      if (atual > melhor) {
        melhor = atual;
      }
    } else {
      atual = 0;
    }
  }
  return { atual: atual, melhor: melhor };
}

function avaliarConquistas(sexo, datas) {
  var codigos = [];
  var melhor = calcularSequencia(sexo, datas).melhor;

  if (datas.length >= 1) {
    codigos.push('primeira_doacao');
  }
  if (melhor >= 1) {
    codigos.push('voltou_logo');
  }
  if (melhor >= 3) {
    codigos.push('constante_3');
  }
  if (datas.some(function (data) { return data.slice(5) === '06-14'; })) {
    codigos.push('dia_mundial_doador');
  }
  return codigos;
}

function montarResumoDoador(sexo, datas, hoje, niveis) {
  return {
    aptidao: verificarAptidao(sexo, datas, hoje),
    impacto: calcularImpacto(datas.length),
    nivel: calcularNivel(datas.length, niveis),
    sequencia: calcularSequencia(sexo, datas),
    conquistas: avaliarConquistas(sexo, datas)
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    lerData, formatarData, somarDias, somarMeses, diferencaEmDias, hojeEmCampinaGrande,
    dataValida, idadeEm, formatarDataBR, REGRAS, calcularProximaDoacao, verificarAptidao,
    calcularImpacto, formatarVolume, ML_POR_DOACAO, montarRanking, VALIDADE_BENEFICIO_DIAS, TIPOS_BENEFICIO, calcularBeneficios, statusBeneficio, descreverFuncionamento, validarHorarioAtendimento, calcularNivel, calcularSequencia, avaliarConquistas, montarResumoDoador
  };
}
