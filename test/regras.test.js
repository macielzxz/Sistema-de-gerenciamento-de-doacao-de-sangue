const test = require('node:test');
const assert = require('node:assert/strict');

const {
  calcularProximaDoacao, verificarAptidao, calcularImpacto, calcularNivel,
  calcularSequencia, avaliarConquistas, montarResumoDoador, dataValida, idadeEm, formatarVolume, montarRanking, calcularBeneficios, statusBeneficio, descreverFuncionamento, validarHorarioAtendimento
} = require('../frontend/js/regras.js');

const NIVEIS = [
  { nome: 'Iniciante', minimoDoacoes: 1 },
  { nome: 'Bronze', minimoDoacoes: 3 },
  { nome: 'Prata', minimoDoacoes: 5 },
  { nome: 'Ouro', minimoDoacoes: 10 }
];


test('quem nunca doou ja esta apto', () => {
  const r = verificarAptidao('M', [], '2026-10-27');
  assert.equal(r.apto, true);
  assert.equal(r.proximaData, null);
});

test('homem espera 60 dias', () => {
  assert.deepEqual(calcularProximaDoacao('M', ['2026-01-10']), { proximaData: '2026-03-11', motivo: 'intervalo' });
});

test('mulher espera 90 dias', () => {
  assert.deepEqual(calcularProximaDoacao('F', ['2026-01-10']), { proximaData: '2026-04-10', motivo: 'intervalo' });
});

test('a ordem das datas nao importa', () => {
  assert.equal(calcularProximaDoacao('M', ['2026-03-10', '2026-01-01']).proximaData, '2026-05-09');
});

test('homem com 4 doacoes em 12 meses espera o limite anual', () => {
  const datas = ['2026-01-01', '2026-03-10', '2026-05-15', '2026-07-20'];
  assert.deepEqual(calcularProximaDoacao('M', datas), { proximaData: '2027-01-01', motivo: 'limite_anual' });
});

test('mulher com 3 doacoes em 12 meses espera o limite anual', () => {
  const datas = ['2026-01-01', '2026-04-15', '2026-08-01'];
  assert.deepEqual(calcularProximaDoacao('F', datas), { proximaData: '2027-01-01', motivo: 'limite_anual' });
});

test('doacoes antigas nao seguram o doador', () => {
  const datas = ['2024-01-01', '2024-03-10', '2024-05-15', '2024-07-20'];
  assert.equal(calcularProximaDoacao('M', datas).proximaData, '2025-01-01');
  assert.equal(verificarAptidao('M', datas, '2026-10-27').apto, true);
});

test('apto so a partir do dia certo', () => {
  const antes = verificarAptidao('M', ['2026-01-10'], '2026-03-10');
  assert.equal(antes.apto, false);
  assert.equal(antes.diasRestantes, 1);
  assert.equal(verificarAptidao('M', ['2026-01-10'], '2026-03-11').apto, true);
});

test('sexo invalido da erro', () => {
  assert.throws(() => calcularProximaDoacao('X', []));
});


test('datas validas e idade', () => {
  assert.equal(dataValida('2000-02-29'), true);
  assert.equal(dataValida('2001-02-29'), false);
  assert.equal(dataValida('2000-13-45'), false);
  assert.equal(idadeEm('2026-10-28', '2010-10-29'), 15);
  assert.equal(idadeEm('2026-10-28', '2010-10-28'), 16);
});


test('impacto', () => {
  assert.deepEqual(calcularImpacto(3), { doacoes: 3, pessoasAjudadas: 12, mlDoados: 1350 });
});

test('formata o volume de sangue', () => {
  assert.equal(formatarVolume(0), '0 ml');
  assert.equal(formatarVolume(450), '450 ml');
  assert.equal(formatarVolume(1000), '1 litro');
  assert.equal(formatarVolume(1350), '1,35 litros');
  assert.equal(formatarVolume(2250), '2,25 litros');
});

test('nivel', () => {
  const zero = calcularNivel(0, NIVEIS);
  assert.equal(zero.atual, null);
  assert.equal(zero.proximo.nome, 'Iniciante');
  assert.equal(zero.faltam, 1);

  const quatro = calcularNivel(4, NIVEIS);
  assert.equal(quatro.atual.nome, 'Bronze');
  assert.equal(quatro.proximo.nome, 'Prata');
  assert.equal(quatro.faltam, 1);

  const doze = calcularNivel(12, NIVEIS);
  assert.equal(doze.atual.nome, 'Ouro');
  assert.equal(doze.proximo, null);
});

test('sequencia de retornos em dia', () => {
  const emDia = ['2026-01-01', '2026-03-03', '2026-05-05'];
  assert.deepEqual(calcularSequencia('M', emDia), { atual: 2, melhor: 2 });
  assert.deepEqual(calcularSequencia('M', [...emDia, '2026-08-20']), { atual: 0, melhor: 2 });
});

test('conquistas', () => {
  assert.deepEqual(avaliarConquistas('M', ['2026-06-14']), ['primeira_doacao', 'dia_mundial_doador']);
  const tres = ['2026-01-01', '2026-03-03', '2026-05-05', '2026-07-06'];
  assert.deepEqual(avaliarConquistas('M', tres), ['primeira_doacao', 'voltou_logo', 'constante_3']);
});

test('resumo do doador', () => {
  const r = montarResumoDoador('M', ['2026-01-10'], '2026-03-10', NIVEIS);
  assert.equal(r.aptidao.apto, false);
  assert.equal(r.aptidao.proximaData, '2026-03-11');
  assert.equal(r.nivel.atual.nome, 'Iniciante');
  assert.equal(r.impacto.pessoasAjudadas, 4);
  assert.deepEqual(r.conquistas, ['primeira_doacao']);
});

test('ranking ordena por doacoes e empata na mesma posicao', () => {
  const r = montarRanking([
    { apelido: 'Bia', doacoes: 3 },
    { apelido: 'Ana', doacoes: 3 },
    { apelido: 'Caio', doacoes: 5 },
    { apelido: 'Davi', doacoes: 1 }
  ]);
  assert.deepEqual(r.map((p) => [p.apelido, p.posicao]), [['Caio', 1], ['Ana', 2], ['Bia', 2], ['Davi', 4]]);
});

test('beneficio de transporte so a partir da 2a doacao', () => {
  assert.deepEqual(calcularBeneficios(0, 0), { ganhos: 0, resgatados: 0, disponiveis: 0 });
  assert.deepEqual(calcularBeneficios(1, 0), { ganhos: 0, resgatados: 0, disponiveis: 0 });
  assert.deepEqual(calcularBeneficios(2, 0), { ganhos: 1, resgatados: 0, disponiveis: 1 });
  assert.deepEqual(calcularBeneficios(5, 3), { ganhos: 4, resgatados: 3, disponiveis: 1 });
  assert.equal(calcularBeneficios(2, 5).disponiveis, 0);
});

test('status do beneficio: ativo, usado ou expirado', () => {
  const b = { status: 'ativo', validoAte: '2026-12-10' };
  assert.equal(statusBeneficio(b, '2026-12-10'), 'ativo');
  assert.equal(statusBeneficio(b, '2026-12-11'), 'expirado');
  assert.equal(statusBeneficio({ ...b, status: 'usado' }, '2026-12-01'), 'usado');
});

test('descreve o funcionamento do hemocentro', () => {
  assert.equal(descreverFuncionamento({ dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' }), 'Segunda a sexta, das 7h às 18h');
  assert.equal(descreverFuncionamento({ dias: [1, 3, 5], abre: '07:30', fecha: '12:00' }), 'Segunda, quarta e sexta, das 7h30 às 12h');
  assert.equal(descreverFuncionamento({ dias: [1, 2], abre: '08:00', fecha: '17:00' }), 'Segunda e terça, das 8h às 17h');
  assert.equal(descreverFuncionamento({ dias: [6], abre: '08:00', fecha: '12:00' }), 'Sábado, das 8h às 12h');
  assert.equal(descreverFuncionamento([
    { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' },
    { dias: [6], abre: '07:00', fecha: '13:00' }
  ]), 'Segunda a sexta, das 7h às 18h; sábado, das 7h às 13h');
});

test('horario de atendimento: dia da semana, abertura e fechamento', () => {
  const atendimento = { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' };
  // 2026-12-01 e terca, 2026-12-05 e sabado e 2026-12-06 e domingo
  assert.equal(validarHorarioAtendimento('2026-12-01T10:00', atendimento), null);
  assert.equal(validarHorarioAtendimento('2026-12-01T07:00', atendimento), null);
  assert.equal(validarHorarioAtendimento('2026-12-01T17:59', atendimento), null);
  assert.match(validarHorarioAtendimento('2026-12-01T06:59', atendimento), /fora do atendimento/);
  assert.match(validarHorarioAtendimento('2026-12-01T18:00', atendimento), /fora do atendimento/);
  assert.match(validarHorarioAtendimento('2026-12-05T10:00', atendimento), /não atende neste dia/);
  assert.match(validarHorarioAtendimento('2026-12-06T10:00', atendimento), /não atende neste dia/);
});

test('horario de atendimento com mais de um periodo: semana e sabado', () => {
  const atendimento = [
    { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' },
    { dias: [6], abre: '07:00', fecha: '13:00' }
  ];
  // 2026-12-01 e terca, 2026-12-05 e sabado e 2026-12-06 e domingo
  assert.equal(validarHorarioAtendimento('2026-12-01T17:30', atendimento), null);
  assert.equal(validarHorarioAtendimento('2026-12-05T07:00', atendimento), null);
  assert.equal(validarHorarioAtendimento('2026-12-05T12:30', atendimento), null);
  assert.match(validarHorarioAtendimento('2026-12-05T13:00', atendimento), /fora do atendimento/);
  assert.match(validarHorarioAtendimento('2026-12-05T15:00', atendimento), /fora do atendimento/);
  assert.match(validarHorarioAtendimento('2026-12-06T10:00', atendimento), /não atende neste dia/);
  assert.match(validarHorarioAtendimento('2026-12-06T10:00', atendimento), /sábado, das 7h às 13h/);
});
