if (typeof module !== 'undefined') {
  Object.assign(globalThis, require('./regras.js'));
}

var CHAVE_DADOS = 'doacao_dados_locais';

var MODO_TESTE = true;

// Lista de periodos (dias: 0 = domingo ... 6 = sabado). O agendamento so e aceito dentro deles. Confirme com o hemocentro antes da entrega.
var ATENDIMENTO_CAMPINA_GRANDE = [
  { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' },
  { dias: [6], abre: '07:00', fecha: '13:00' }
];

var HEMOCENTROS_LOCAIS = [
  {
    id: 1,
    nome: 'Hemocentro Regional de Campina Grande',
    cidade: 'Campina Grande',
    endereco: 'Rua Professora Eutécia Vital Ribeiro, s/n, Catolé, Campina Grande - PB, CEP 58104-460',
    telefone: '(83) 3344-5482 / 3344-5475 / 3344-5476',
    atendimento: ATENDIMENTO_CAMPINA_GRANDE,
    funcionamento: descreverFuncionamento(ATENDIMENTO_CAMPINA_GRANDE)
  }
];

var NIVEIS_LOCAIS = [
  { nome: 'Iniciante', minimoDoacoes: 1 },
  { nome: 'Bronze', minimoDoacoes: 3 },
  { nome: 'Prata', minimoDoacoes: 5 },
  { nome: 'Ouro', minimoDoacoes: 10 }
];

var CONQUISTAS_LOCAIS = [
  { codigo: 'primeira_doacao', nome: 'Primeira doação', descricao: 'Você fez a sua primeira doação confirmada.' },
  { codigo: 'voltou_logo', nome: 'Voltou logo', descricao: 'Voltou a doar até 7 dias depois de ficar apto.' },
  { codigo: 'constante_3', nome: 'Constante', descricao: 'Voltou a doar logo que ficou apto 3 vezes seguidas.' },
  { codigo: 'dia_mundial_doador', nome: 'Dia Mundial do Doador', descricao: 'Doou no dia 14 de junho.' },
  { codigo: 'amigo_trazido', nome: 'Trouxe um amigo', descricao: 'Um amigo convidado por você fez a primeira doação.' }
];

var TIPOS_SANGUINEOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
var IDADE_MINIMA = 16; 

var LIMITE_RANKING = 10;

function hashSimples(texto) {
  var h = 2166136261;
  for (var i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  }
  return String(h >>> 0);
}

var codificadorPadrao = {
  gerar: function (senha) { return hashSimples(senha); },
  conferir: function (senha, guardado) { return hashSimples(senha) === guardado; }
};

var codificadorSenha = codificadorPadrao;

function definirCodificadorDeSenha(codificador) {
  codificadorSenha = codificador || codificadorPadrao;
}

function criarDoacaoLocal(id, doadorId, dia, status) {
  return {
    id: id,
    doadorId: doadorId,
    hemocentroId: 1,
    dataHora: new Date(dia + 'T12:00:00-03:00').toISOString(),
    dia: dia,
    status: status
  };
}

function criarDoacoesDemo(primeiroId, doadorId, dias) {
  return dias.map(function (dia, i) {
    return criarDoacaoLocal(primeiroId + i, doadorId, dia, 'confirmada');
  });
}

function dadosIniciais() {
  var senha = codificadorSenha.gerar('senha1234');
  var doacoes = [
    criarDoacaoLocal(3, 2, '2025-09-12', 'confirmada'),
    criarDoacaoLocal(4, 2, '2026-01-20', 'confirmada'),
    criarDoacaoLocal(5, 2, '2026-05-02', 'confirmada')
  ].concat(
    criarDoacoesDemo(20, 11, ['2024-02-10', '2024-04-15', '2024-06-20', '2024-08-30', '2024-11-05', '2025-01-15', '2025-04-01']),
    criarDoacoesDemo(30, 12, ['2024-03-01', '2024-06-10', '2024-09-20', '2025-01-05', '2025-04-20']),
    criarDoacoesDemo(40, 13, ['2025-02-01', '2025-05-10', '2025-08-20']),
    criarDoacoesDemo(50, 14, ['2025-06-01', '2025-10-15'])
  );

  return {
    ultimoId: 100,
    usuarios: [
      { id: 1, nome: 'Atendente Demo', email: 'atendente@exemplo.com', senhaHash: senha, perfil: 'atendente', hemocentroId: 1 },
      { id: 2, nome: 'Ana Souza', email: 'ana@exemplo.com', senhaHash: senha, perfil: 'doador', hemocentroId: null },
      { id: 11, nome: 'Carlos Lima', email: 'carlos@exemplo.com', senhaHash: senha, perfil: 'doador', hemocentroId: null },
      { id: 12, nome: 'Marina Alves', email: 'marina@exemplo.com', senhaHash: senha, perfil: 'doador', hemocentroId: null },
      { id: 13, nome: 'Pedro Santos', email: 'pedro@exemplo.com', senhaHash: senha, perfil: 'doador', hemocentroId: null },
      { id: 14, nome: 'Julia Costa', email: 'julia@exemplo.com', senhaHash: senha, perfil: 'doador', hemocentroId: null }
    ],
    doadores: [
      { usuarioId: 2, sexo: 'F', tipoSanguineo: 'O+', dataNascimento: '1998-03-12', cidade: 'Campina Grande', participaRanking: false, apelido: null },
      { usuarioId: 11, sexo: 'M', tipoSanguineo: 'A+', dataNascimento: '1990-07-21', cidade: 'Campina Grande', participaRanking: true, apelido: 'Carlão CG' },
      { usuarioId: 12, sexo: 'F', tipoSanguineo: 'B+', dataNascimento: '1995-11-02', cidade: 'Campina Grande', participaRanking: true, apelido: 'Marina A.' },
      { usuarioId: 13, sexo: 'M', tipoSanguineo: 'O-', dataNascimento: '2001-01-30', cidade: 'Campina Grande', participaRanking: true, apelido: 'PedroS' },
      { usuarioId: 14, sexo: 'F', tipoSanguineo: 'AB+', dataNascimento: '1999-09-09', cidade: 'Campina Grande', participaRanking: false, apelido: null }
    ],
    doacoes: doacoes,
    conquistas: [{ doadorId: 2, codigo: 'primeira_doacao' }],
    beneficios: [],
    depoimentos: [
      { id: 60, texto: 'Precisei de uma transfusão depois de uma cirurgia e fui atendido com muito cuidado. Quero agradecer a quem doa sem nem saber quem vai ajudar.', origem: 'Paciente atendido em Campina Grande', data: '2026-10-20', exemplo: true },
      { id: 61, texto: 'Meu pai ficou internado e recebeu sangue na hora em que mais precisava. Hoje ele está em casa, com a família. Obrigada, doadores.', origem: 'Filha de paciente', data: '2026-11-02', exemplo: true },
      { id: 62, texto: 'Meu tratamento é longo e cada bolsa de sangue me deu mais um dia ao lado dos meus filhos. Sou grata a cada doação.', origem: 'Paciente em tratamento', data: '2026-11-15', exemplo: true }
    ]

  };
}

function lerDados() {
  var texto = localStorage.getItem(CHAVE_DADOS);
  if (texto === null) {
    var inicial = dadosIniciais();
    salvarDados(inicial);
    return inicial;
  }
  return JSON.parse(texto);
}

function salvarDados(dados) {
  localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
}

function apagarDadosLocais() {
  localStorage.removeItem(CHAVE_DADOS);
}

function definirModoTeste(valor) {
  MODO_TESTE = valor;
}

function falhar(status, mensagem) {
  var erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function exigir(sessao, perfis) {
  if (!sessao) {
    throw falhar(401, 'Faça login para continuar.');
  }
  if (perfis.indexOf(sessao.usuario.perfil) === -1) {
    throw falhar(403, 'Você não tem acesso a esta área.');
  }
  return sessao.usuario;
}

function acharPorId(lista, campo, id) {
  for (var i = 0; i < lista.length; i++) {
    if (lista[i][campo] === id) {
      return lista[i];
    }
  }
  return null;
}

function datasConfirmadas(dados, doadorId) {
  return dados.doacoes
    .filter(function (d) { return d.doadorId === doadorId && d.status === 'confirmada'; })
    .map(function (d) { return d.dia; })
    .sort();
}

function nomeDoHemocentro(id) {
  return acharPorId(HEMOCENTROS_LOCAIS, 'id', id).nome;
}

function cadastrarLocal(dados, b) {
  var nome = String(b.nome || '').trim();
  var email = String(b.email || '').trim().toLowerCase();
  var senha = String(b.senha || '');
  var cidade = String(b.cidade || '').trim();
  var nascimento = String(b.dataNascimento || '');

  if (nome.split(/\s+/).length < 2) throw falhar(400, 'Informe o nome completo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw falhar(400, 'Digite um e-mail válido.');
  if (senha.length < 8) throw falhar(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (b.sexo !== 'M' && b.sexo !== 'F') throw falhar(400, 'Informe o sexo (usado para calcular o intervalo entre doações).');
  if (TIPOS_SANGUINEOS.indexOf(b.tipoSanguineo) === -1) throw falhar(400, 'Escolha o tipo sanguíneo.');
  if (!dataValida(nascimento)) throw falhar(400, 'Informe uma data de nascimento válida.');
  if (idadeEm(hojeEmCampinaGrande(), nascimento) < IDADE_MINIMA) throw falhar(400, 'É preciso ter pelo menos ' + IDADE_MINIMA + ' anos para doar.');
  if (cidade === '') throw falhar(400, 'Informe a sua cidade.');
  if (b.consentimento !== true) throw falhar(400, 'É preciso aceitar o uso dos seus dados para se cadastrar.');

  if (dados.usuarios.some(function (u) { return u.email === email; })) {
    throw falhar(409, 'Já existe uma conta com este e-mail.');
  }

  dados.ultimoId++;
  dados.usuarios.push({ id: dados.ultimoId, nome: nome, email: email, senhaHash: codificadorSenha.gerar(senha), perfil: 'doador', hemocentroId: null });
  dados.doadores.push({ usuarioId: dados.ultimoId, sexo: b.sexo, tipoSanguineo: b.tipoSanguineo, dataNascimento: nascimento, cidade: cidade, participaRanking: false, apelido: null });
  salvarDados(dados);
  return { mensagem: 'Conta criada! Entre com o seu e-mail e a sua senha.' };
}

function entrarLocal(dados, b) {
  var email = String(b.email || '').trim().toLowerCase();
  var senha = String(b.senha || '');

  var usuario = null;
  dados.usuarios.forEach(function (u) {
    if (u.email === email && codificadorSenha.conferir(senha, u.senhaHash)) {
      usuario = u;
    }
  });
  if (usuario === null) {
    throw falhar(401, 'E-mail ou senha incorretos.');
  }

  var dadosUsuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil, hemocentroId: usuario.hemocentroId };
  return { token: 'token-local-' + usuario.id, usuario: dadosUsuario };
}

function resumoDoDoador(dados, usuarioId) {
  var usuario = acharPorId(dados.usuarios, 'id', usuarioId);
  var doador = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  if (!doador) throw falhar(404, 'Doador não encontrado.');

  var datas = datasConfirmadas(dados, usuarioId);
  var resumo = montarResumoDoador(doador.sexo, datas, hojeEmCampinaGrande(), NIVEIS_LOCAIS);

  var conquistas = CONQUISTAS_LOCAIS.map(function (c) {
    return { codigo: c.codigo, nome: c.nome, descricao: c.descricao, ganha: resumo.conquistas.indexOf(c.codigo) !== -1 };
  });

  var agendamento = null;
  dados.doacoes.forEach(function (d) {
    if (d.doadorId === usuarioId && d.status === 'agendada') {
      agendamento = { id: d.id, dataHora: d.dataHora, hemocentro: nomeDoHemocentro(d.hemocentroId) };
    }
  });

  var historico = datas.slice().reverse().map(function (dia) {
    return { data: dia, hemocentro: HEMOCENTROS_LOCAIS[0].nome };
  });

  return {
    doador: { nome: usuario.nome, tipoSanguineo: doador.tipoSanguineo },
    aptidao: resumo.aptidao,
    impacto: resumo.impacto,
    nivel: resumo.nivel,
    sequencia: resumo.sequencia,
    conquistas: conquistas,
    agendamento: agendamento,
    historico: historico,
    beneficios: { disponiveis: calcularBeneficios(datas.length, beneficiosDoDoador(dados, usuarioId).length).disponiveis }
  };
}

function agendarLocal(dados, usuarioId, b) {
  var hemocentroId = Number(b.hemocentroId);
  var dataHora = String(b.dataHora || ''); 

  if (!Number.isInteger(hemocentroId) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dataHora)) {
    throw falhar(400, 'Escolha o hemocentro e a data e hora.');
  }
  var quando = new Date(dataHora + ':00-03:00');
  if (isNaN(quando.getTime()) || !dataValida(dataHora.slice(0, 10))) throw falhar(400, 'Data e hora inválidas.');
  if (quando <= new Date()) throw falhar(400, 'Escolha uma data futura.');
  var hemocentro = acharPorId(HEMOCENTROS_LOCAIS, 'id', hemocentroId);
  if (!hemocentro) throw falhar(404, 'Hemocentro não encontrado.');
  var foraDoHorario = validarHorarioAtendimento(dataHora, hemocentro.atendimento);
  if (foraDoHorario) throw falhar(400, foraDoHorario);

  var doador = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  var aptidao = verificarAptidao(doador.sexo, datasConfirmadas(dados, usuarioId), dataHora.slice(0, 10));
  if (!aptidao.apto) {
    throw falhar(409, 'Você só poderá doar a partir de ' + formatarDataBR(aptidao.proximaData) + '.');
  }

  var jaTem = dados.doacoes.some(function (d) { return d.doadorId === usuarioId && d.status === 'agendada'; });
  if (jaTem) {
    throw falhar(409, 'Você já tem um agendamento em aberto. Cancele o atual para marcar outro.');
  }

  dados.ultimoId++;
  dados.doacoes.push({
    id: dados.ultimoId,
    doadorId: usuarioId,
    hemocentroId: hemocentroId,
    dataHora: quando.toISOString(),
    dia: dataHora.slice(0, 10),
    status: 'agendada'
  });
  salvarDados(dados);
  return { id: dados.ultimoId };
}

function cancelarLocal(dados, usuarioId, id) {
  var doacao = acharPorId(dados.doacoes, 'id', id);
  if (!doacao || doacao.doadorId !== usuarioId || doacao.status !== 'agendada') {
    throw falhar(404, 'Agendamento não encontrado.');
  }
  doacao.status = 'cancelada';
  salvarDados(dados);
  return { mensagem: 'Agendamento cancelado.' };
}

function listarAgendamentos(dados, usuario) {
  return dados.doacoes
    .filter(function (d) {
      var doMesmoLugar = usuario.perfil === 'admin' || d.hemocentroId === usuario.hemocentroId;
      return d.status === 'agendada' && doMesmoLugar;
    })
    .sort(function (a, b) { return a.dataHora < b.dataHora ? -1 : 1; })
    .map(function (d) {
      return {
        id: d.id,
        dataHora: d.dataHora,
        nome: acharPorId(dados.usuarios, 'id', d.doadorId).nome,
        tipoSanguineo: acharPorId(dados.doadores, 'usuarioId', d.doadorId).tipoSanguineo,
        hemocentro: nomeDoHemocentro(d.hemocentroId)
      };
    });
}

function buscarAgendamento(dados, usuario, id) {
  var doacao = acharPorId(dados.doacoes, 'id', id);
  if (!doacao) throw falhar(404, 'Agendamento não encontrado.');
  if (doacao.status !== 'agendada') throw falhar(409, 'Este agendamento já foi finalizado.');
  if (usuario.perfil === 'atendente' && doacao.hemocentroId !== usuario.hemocentroId) {
    throw falhar(403, 'Este agendamento é de outro hemocentro.');
  }
  return doacao;
}

function confirmarLocal(dados, usuario, id) {
  var doacao = buscarAgendamento(dados, usuario, id);

  if (!MODO_TESTE && doacao.dia > hojeEmCampinaGrande()) {
    throw falhar(409, 'Só é possível confirmar a partir do dia agendado.');
  }

  var doador = acharPorId(dados.doadores, 'usuarioId', doacao.doadorId);
  var datas = datasConfirmadas(dados, doacao.doadorId);
  var aptidao = verificarAptidao(doador.sexo, datas, doacao.dia);
  if (!aptidao.apto) {
    throw falhar(409, 'O doador só poderia doar a partir de ' + formatarDataBR(aptidao.proximaData) + '.');
  }

  doacao.status = 'confirmada';

  avaliarConquistas(doador.sexo, datas.concat([doacao.dia])).forEach(function (codigo) {
    var jaTem = dados.conquistas.some(function (c) { return c.doadorId === doacao.doadorId && c.codigo === codigo; });
    if (!jaTem) {
      dados.conquistas.push({ doadorId: doacao.doadorId, codigo: codigo });
    }
  });

  salvarDados(dados);
  return { mensagem: 'Doação confirmada.' };
}

function marcarFalta(dados, usuario, id) {
  var doacao = buscarAgendamento(dados, usuario, id);
  doacao.status = 'faltou';
  salvarDados(dados);
  return { mensagem: 'Falta registrada.' };
}

function rankingLocal(dados, usuarioId) {
  var eu = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  if (!eu) throw falhar(404, 'Doador não encontrado.');

  var participantes = [];
  dados.doadores.forEach(function (d) {
    var total = datasConfirmadas(dados, d.usuarioId).length;
    if (d.participaRanking === true && total > 0) {
      participantes.push({ usuarioId: d.usuarioId, apelido: d.apelido, doacoes: total });
    }
  });

  var ordenados = montarRanking(participantes);
  var minhaLinha = acharPorId(ordenados, 'usuarioId', usuarioId);

  return {
    total: ordenados.length,
    participantes: ordenados.slice(0, LIMITE_RANKING).map(function (p) {
      var nivel = calcularNivel(p.doacoes, NIVEIS_LOCAIS).atual;
      return {
        posicao: p.posicao,
        apelido: p.apelido,
        doacoes: p.doacoes,
        nivel: nivel ? nivel.nome : 'Sem nível',
        souEu: p.usuarioId === usuarioId
      };
    }),
    eu: {
      participa: eu.participaRanking === true,
      apelido: eu.apelido || '',
      posicao: minhaLinha ? minhaLinha.posicao : null,
      doacoes: datasConfirmadas(dados, usuarioId).length
    }
  };
}

function definirRankingLocal(dados, usuarioId, b) {
  var participa = b.participa === true;
  var apelido = String(b.apelido || '').trim();

  if (participa) {
    if (apelido.length < 3 || apelido.length > 20) throw falhar(400, 'O apelido precisa ter de 3 a 20 caracteres.');
    if (!/^[A-Za-zÀ-ÿ0-9 ._-]+$/.test(apelido)) throw falhar(400, 'Use só letras, números, espaço, ponto, hífen ou sublinhado no apelido.');

    var emUso = dados.doadores.some(function (d) {
      return d.usuarioId !== usuarioId && d.participaRanking === true && String(d.apelido).toLowerCase() === apelido.toLowerCase();
    });
    if (emUso) throw falhar(409, 'Esse apelido já está em uso.');
  }

  var doador = acharPorId(dados.doadores, 'usuarioId', usuarioId);
  doador.participaRanking = participa;
  if (participa) {
    doador.apelido = apelido;
  }
  salvarDados(dados);
  return { mensagem: participa ? 'Você agora aparece no ranking.' : 'Você saiu do ranking.' };
}

function depoimentosLocal(dados) {
  return (dados.depoimentos || [])
    .slice()
    .sort(function (a, b) { return b.id - a.id; })
    .map(function (d) {
      return { id: d.id, texto: d.texto, origem: d.origem, data: d.data, exemplo: d.exemplo === true };
    });
}

function publicarDepoimentoLocal(dados, b) {
  var texto = String(b.texto || '').trim();
  var origem = String(b.origem || '').trim();

  if (texto.length < 20 || texto.length > 280) throw falhar(400, 'A mensagem precisa ter de 20 a 280 caracteres.');
  if (origem.length > 60) throw falhar(400, 'O campo "quem enviou" aceita até 60 caracteres.');
  if (b.autorizado !== true) throw falhar(400, 'Confirme que a pessoa autorizou a publicação.');

  dados.depoimentos = dados.depoimentos || [];
  dados.ultimoId++;
  dados.depoimentos.push({
    id: dados.ultimoId,
    texto: texto,
    origem: origem === '' ? 'Mensagem anônima' : origem,
    data: hojeEmCampinaGrande(),
    exemplo: false
  });
  salvarDados(dados);
  return { id: dados.ultimoId, mensagem: 'Depoimento publicado.' };
}

function removerDepoimentoLocal(dados, id) {
  var lista = dados.depoimentos || [];
  var posicao = -1;
  lista.forEach(function (d, i) {
    if (d.id === id) {
      posicao = i;
    }
  });
  if (posicao === -1) throw falhar(404, 'Depoimento não encontrado.');

  lista.splice(posicao, 1);
  salvarDados(dados);
  return { mensagem: 'Depoimento removido.' };
}

function beneficiosDoDoador(dados, usuarioId) {
  return (dados.beneficios || []).filter(function (b) { return b.doadorId === usuarioId; });
}

function gerarCodigoBeneficio(id, tipo) {
  var numero = 100000 + (Number(hashSimples(tipo + id)) % 900000);
  return 'DOE-' + (tipo === 'app' ? 'APP' : 'BUS') + '-' + numero;
}

function resumoBeneficios(dados, usuarioId) {
  var doacoes = datasConfirmadas(dados, usuarioId).length;
  var meus = beneficiosDoDoador(dados, usuarioId);
  var calculo = calcularBeneficios(doacoes, meus.length);
  var hoje = hojeEmCampinaGrande();

  return {
    doacoes: doacoes,
    ganhos: calculo.ganhos,
    resgatados: calculo.resgatados,
    disponiveis: calculo.disponiveis,
    tipos: Object.keys(TIPOS_BENEFICIO).map(function (tipo) {
      return { tipo: tipo, nome: TIPOS_BENEFICIO[tipo].nome, descricao: TIPOS_BENEFICIO[tipo].descricao };
    }),
    beneficios: meus
      .slice()
      .sort(function (a, b) { return b.id - a.id; })
      .map(function (b) {
        return {
          id: b.id,
          tipo: b.tipo,
          nome: TIPOS_BENEFICIO[b.tipo].nome,
          codigo: b.codigo,
          validoAte: b.validoAte,
          status: statusBeneficio(b, hoje)
        };
      })
  };
}

function resgatarBeneficioLocal(dados, usuarioId, b) {
  var tipo = String(b.tipo || '');
  if (!Object.prototype.hasOwnProperty.call(TIPOS_BENEFICIO, tipo)) throw falhar(400, 'Escolha o tipo de benefício.');

  if (resumoBeneficios(dados, usuarioId).disponiveis <= 0) {
    throw falhar(409, 'Você ainda não tem benefício disponível. Ele é liberado a partir da 2ª doação confirmada.');
  }

  var hoje = hojeEmCampinaGrande();
  var validoAte = somarDias(hoje, VALIDADE_BENEFICIO_DIAS);

  dados.beneficios = dados.beneficios || [];
  dados.ultimoId++;
  dados.beneficios.push({
    id: dados.ultimoId,
    doadorId: usuarioId,
    tipo: tipo,
    codigo: gerarCodigoBeneficio(dados.ultimoId, tipo),
    criadoEm: hoje,
    validoAte: validoAte,
    status: 'ativo'
  });
  salvarDados(dados);

  return {
    id: dados.ultimoId,
    codigo: gerarCodigoBeneficio(dados.ultimoId, tipo),
    mensagem: 'Benefício resgatado! Use o código até ' + formatarDataBR(validoAte) + '.'
  };
}

function usarBeneficioLocal(dados, usuarioId, id) {
  var beneficio = acharPorId(dados.beneficios || [], 'id', id);
  if (!beneficio || beneficio.doadorId !== usuarioId) throw falhar(404, 'Benefício não encontrado.');

  var status = statusBeneficio(beneficio, hojeEmCampinaGrande());
  if (status === 'usado') throw falhar(409, 'Este benefício já foi usado.');
  if (status === 'expirado') throw falhar(409, 'Este benefício expirou.');

  beneficio.status = 'usado';
  salvarDados(dados);
  return { mensagem: 'Benefício marcado como usado.' };
}

function estatisticasGerais(dados) {
  var confirmadas = dados.doacoes.filter(function (d) { return d.status === 'confirmada'; });
  return calcularImpacto(confirmadas.length);
}

// Tabela de rotas da API (REST).
//   perfis: quem pode usar a rota (null = qualquer pessoa, mesmo sem login)
//   status: codigo HTTP de sucesso (201 quando cria algo)
//   tratar: funcao que atende o pedido; recebe { dados, usuario, corpo, id }
var ROTAS_API = [
  { nome: 'cadastrar', metodo: 'POST', caminho: '/api/usuarios', perfis: null, status: 201,
    descricao: 'Cadastra um doador',
    tratar: function (c) { return cadastrarLocal(c.dados, c.corpo); } },
  { nome: 'login', metodo: 'POST', caminho: '/api/auth/login', perfis: null, status: 200,
    descricao: 'Entra e devolve o token',
    tratar: function (c) { return entrarLocal(c.dados, c.corpo); } },
  { nome: 'logout', metodo: 'POST', caminho: '/api/auth/logout', perfis: ['doador', 'atendente', 'admin'], status: 200,
    descricao: 'Encerra a sessão',
    tratar: function () { return { mensagem: 'Sessão encerrada.' }; } },

  { nome: 'hemocentros', metodo: 'GET', caminho: '/api/hemocentros', perfis: null, status: 200,
    descricao: 'Lista hemocentros, endereço e horário',
    tratar: function () { return HEMOCENTROS_LOCAIS; } },
  { nome: 'estatisticas', metodo: 'GET', caminho: '/api/estatisticas', perfis: null, status: 200,
    descricao: 'Totais gerais de doações',
    tratar: function (c) { return estatisticasGerais(c.dados); } },

  { nome: 'listar-depoimentos', metodo: 'GET', caminho: '/api/depoimentos', perfis: null, status: 200,
    descricao: 'Lista os depoimentos',
    tratar: function (c) { return depoimentosLocal(c.dados); } },
  { nome: 'publicar-depoimento', metodo: 'POST', caminho: '/api/depoimentos', perfis: ['atendente', 'admin'], status: 201,
    descricao: 'Publica um depoimento',
    tratar: function (c) { return publicarDepoimentoLocal(c.dados, c.corpo); } },
  { nome: 'remover-depoimento', metodo: 'DELETE', caminho: '/api/depoimentos/:id', perfis: ['atendente', 'admin'], status: 200,
    descricao: 'Remove um depoimento',
    tratar: function (c) { return removerDepoimentoLocal(c.dados, c.id); } },

  { nome: 'resumo', metodo: 'GET', caminho: '/api/doadores/me/resumo', perfis: ['doador'], status: 200,
    descricao: 'Painel do doador: aptidão, nível, impacto, histórico e conquistas',
    tratar: function (c) { return resumoDoDoador(c.dados, c.usuario.id); } },
  { nome: 'ranking', metodo: 'GET', caminho: '/api/ranking', perfis: ['doador'], status: 200,
    descricao: 'Top 10 e a posição do próprio doador',
    tratar: function (c) { return rankingLocal(c.dados, c.usuario.id); } },
  { nome: 'definir-ranking', metodo: 'PUT', caminho: '/api/doadores/me/ranking', perfis: ['doador'], status: 200,
    descricao: 'Entra ou sai do ranking',
    tratar: function (c) { return definirRankingLocal(c.dados, c.usuario.id, c.corpo); } },

  { nome: 'agendar', metodo: 'POST', caminho: '/api/doacoes', perfis: ['doador'], status: 201,
    descricao: 'Agenda uma doação',
    tratar: function (c) { return agendarLocal(c.dados, c.usuario.id, c.corpo); } },
  { nome: 'listar-agendamentos', metodo: 'GET', caminho: '/api/doacoes', perfis: ['atendente', 'admin'], status: 200,
    descricao: 'Lista as doações agendadas (em aberto)',
    tratar: function (c) { return listarAgendamentos(c.dados, c.usuario); } },
  { nome: 'cancelar', metodo: 'PATCH', caminho: '/api/doacoes/:id/cancelar', perfis: ['doador'], status: 200,
    descricao: 'Cancela o agendamento',
    tratar: function (c) { return cancelarLocal(c.dados, c.usuario.id, c.id); } },
  { nome: 'confirmar', metodo: 'PATCH', caminho: '/api/doacoes/:id/confirmar', perfis: ['atendente', 'admin'], status: 200,
    descricao: 'Confirma a doação',
    tratar: function (c) { return confirmarLocal(c.dados, c.usuario, c.id); } },
  { nome: 'faltou', metodo: 'PATCH', caminho: '/api/doacoes/:id/faltou', perfis: ['atendente', 'admin'], status: 200,
    descricao: 'Registra a falta',
    tratar: function (c) { return marcarFalta(c.dados, c.usuario, c.id); } },

  { nome: 'beneficios', metodo: 'GET', caminho: '/api/beneficios', perfis: ['doador'], status: 200,
    descricao: 'Benefícios disponíveis e já resgatados',
    tratar: function (c) { return resumoBeneficios(c.dados, c.usuario.id); } },
  { nome: 'resgatar', metodo: 'POST', caminho: '/api/beneficios', perfis: ['doador'], status: 201,
    descricao: 'Resgata um benefício (app ou onibus)',
    tratar: function (c) { return resgatarBeneficioLocal(c.dados, c.usuario.id, c.corpo); } },
  { nome: 'usar-beneficio', metodo: 'PATCH', caminho: '/api/beneficios/:id/usar', perfis: ['doador'], status: 200,
    descricao: 'Marca o benefício como usado',
    tratar: function (c) { return usarBeneficioLocal(c.dados, c.usuario.id, c.id); } }
];

ROTAS_API.forEach(function (rota) {
  rota.padrao = new RegExp('^' + rota.caminho.replace(':id', '(\\d+)') + '$');
});

// Acha a rota pelo metodo e pelo caminho (sem a query). 404 se o caminho nao existe, 405 se existe com outro metodo.
function encontrarRota(metodo, caminho) {
  var existeComOutroMetodo = false;

  for (var i = 0; i < ROTAS_API.length; i++) {
    var achou = caminho.match(ROTAS_API[i].padrao);
    if (!achou) {
      continue;
    }
    if (ROTAS_API[i].metodo === metodo) {
      return { rota: ROTAS_API[i], id: achou[1] === undefined ? null : Number(achou[1]) };
    }
    existeComOutroMetodo = true;
  }

  if (existeComOutroMetodo) {
    throw falhar(405, 'Método não permitido para esta rota.');
  }
  throw falhar(404, 'Rota não encontrada.');
}

async function chamarApiLocal(metodo, url, corpo, sessao) {
  var dados = lerDados();
  var encontrada = encontrarRota(metodo, url);
  var usuario = null;

  if (encontrada.rota.perfis !== null) {
    usuario = exigir(sessao, encontrada.rota.perfis);
  }
  return encontrada.rota.tratar({ dados: dados, usuario: usuario, corpo: corpo || {}, id: encontrada.id });
}

if (typeof module !== 'undefined') {
  module.exports = {
    chamarApiLocal, apagarDadosLocais, definirModoTeste, definirCodificadorDeSenha, lerDados, encontrarRota, ROTAS_API
  };
}
