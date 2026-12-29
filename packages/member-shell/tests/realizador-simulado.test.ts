import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  aulaDaHabilidade,
  corrigir,
  lerSimulado,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  CONFIRA_A_CONTA,
  CONSULTA_DO_REALIZADOR,
  calculadoraEConsulta,
  calcularExpressao,
  ehProvaOlimpica,
  enderecoDoResumo,
  escoposDoDiaDoRealizador,
  leituraDasPartes,
  lembreteDaSegundaVoltaDoRealizador,
  metaNaProva,
  metasDaProva,
  rotuloDoTreinoDoRealizador,
  semQuebra,
  simuladoSemQuebra,
  TECLAS_DA_CALCULADORA,
  teclarNaCalculadora,
  textoDoNivelDoResumo,
  textosDaAberturaDoRealizador,
  valeAte,
} from '../src/components/activity-library/explorador-simulado/modelo-realizador'
import { tituloDoInvestigue } from '../src/components/activity-library/explorador-simulado/modelo-visionario'
import {
  comoFez,
  jogosParaTreinar,
  leituraDoResultado,
  tituloDoJogo,
} from '../src/components/activity-library/explorador-simulado/resumo-do-realizador'
import {
  manifestoDoSimulado,
  PROVAS_DO_REALIZADOR,
  simuladoDoRealizadorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from './support/simulado-falso'

test('a calculadora: vírgula, + − × ÷, parênteses e % (o do celular depois de + ou −)', () => {
  expect(calcularExpressao('80×25%')).toBe('20')
  expect(calcularExpressao('200+10%')).toBe('220')
  expect(calcularExpressao('200−10%')).toBe('180')
  expect(calcularExpressao('29÷5')).toBe('5,8')
  expect(calcularExpressao('6,5−5,8')).toBe('0,7')
  expect(calcularExpressao('(30+4×10)×2')).toBe('140')
  expect(calcularExpressao('1÷3')).toBe('0,33333333')
  expect(calcularExpressao('2−5')).toBe('−3')
  expect(calcularExpressao('−3+5')).toBe('2')
  expect(calcularExpressao('50%')).toBe('0,5')
  for (const ruim of ['1÷0', '3+', '(2+3', '2+3)', '', '×4', '1,2,3'])
    expect(calcularExpressao(ruim)).toBe(CONFIRA_A_CONTA)
  // O teclado: o "=" com conta avisa; "Confira a conta" some na próxima tecla.
  expect(teclarNaCalculadora('12×3', '=')).toEqual({ visor: '36', calculou: true })
  expect(teclarNaCalculadora('12×', '=')).toEqual({ visor: CONFIRA_A_CONTA, calculou: false })
  expect(teclarNaCalculadora(CONFIRA_A_CONTA, '7')).toEqual({ visor: '7', calculou: false })
  expect(teclarNaCalculadora('', '=')).toEqual({ visor: '', calculou: false })
  expect(teclarNaCalculadora('123', '⌫').visor).toBe('12')
  expect(teclarNaCalculadora('123', 'C').visor).toBe('')
  expect(teclarNaCalculadora('9'.repeat(40), '9').visor).toHaveLength(40)
  // O teclado do canvas: 21 teclas, nesta ordem, com os nomes falados.
  expect(TECLAS_DA_CALCULADORA.map((t) => t.tecla).join(' ')).toBe(
    '7 8 9 ÷ 4 5 6 × 1 2 3 − 0 , % + C ⌫ ( ) =',
  )
  expect(TECLAS_DA_CALCULADORA.find((t) => t.tecla === '%')?.aria).toBe('por cento')
})

test('lerSimulado no Realizador: Ler em partes, Onde aparece, a aula do Realizador e o NBSP', () => {
  expect(aulaDaHabilidade('realizador-aula-49')).toBe(49)
  expect(aulaDaHabilidade('realizador-aula-68')).toBe(68)
  expect(aulaDaHabilidade('realizador-aula-x')).toBeNull()
  const tentativa = tentativaDoSimulado(simuladoDoRealizadorDeTeste(), {
    respostas: ['c', 'a', 'd'],
  })
  const view = tentativa.view()
  expect(view.content.ageBand).toBe('realizador')
  const simulado = lerSimulado(view.content)!
  expect(simulado.titulo).toBe('Prova intermediária')
  expect(simulado.questoes.map((q) => q.tipo)).toEqual(['escolha', 'escolha', 'escolha'])
  expect(simulado.questoes[0]?.leitura).toEqual({
    sei: ['Pacote de 1 kg: R$ 6,50.', 'Pacote de 5 kg: R$ 29,00.'],
    pede: 'Quanto o quilo do pacote de 5 kg custa a menos que o do pacote de 1 kg.',
  })
  const correcao = corrigir(simulado, view)!
  expect(correcao.map((c) => c.acertou)).toEqual([true, false, true])
  expect(correcao[1]?.aula).toBe(62)
  expect(correcao[1]?.ondeAparece).toContain('cheque especial')
  expect(correcao[1]?.investigue?.kind).toBe('compound-doubling')
  // "R$ 6,50", "1 kg": sem quebra (só na tela).
  expect(semQuebra('pacote de 1 kg por R$ 6,50 e 20 GB')).toBe('pacote de 1 kg por R$ 6,50 e 20 GB')
  const firme = simuladoSemQuebra(simulado)
  expect(firme.questoes[0]?.enunciado).toContain('R$ 6,50')
  expect(firme.questoes[0]?.alternativas[0]?.label).toBe('R$ 3,50')
  expect(firme.questoes[0]?.leitura?.sei[0]).toBe('Pacote de 1 kg: R$ 6,50.')
  // O Ouvir com as partes abertas lê o que sei, o que pede e as alternativas.
  const lido = leituraDasPartes(simulado.questoes[0]!)
  expect(lido[0]).toBe('O que você sabe: Pacote de 1 kg: R$ 6,50. Pacote de 5 kg: R$ 29,00.')
  expect(lido[1]).toContain('O que a pergunta pede: ')
  expect(lido[2]).toContain('C: R$ 0,70')
  // "Como você conferiu": a calculadora e a consulta.
  const est = [0, null, null] as (0 | 1 | 2 | null)[]
  expect(
    calculadoraEConsulta(simulado, correcao, est, [true, false, false], [true, true, false], true),
  ).toEqual([
    'Estimativas: na faixa certa em 1 de 1.',
    'Usou a calculadora em 2 questões.',
    'Abriu a consulta em 1 questão.',
  ])
  expect(
    calculadoraEConsulta(
      simulado,
      correcao,
      [null, null, null],
      [false, false, false],
      [false, false, false],
      true,
    ),
  ).toEqual([
    'Você não estimou antes da conta.',
    'Não usou a calculadora.',
    'Não abriu a consulta.',
  ])
  // Sem calculadora (a olímpica "como na OBMEP"), nem a linha dela.
  expect(
    calculadoraEConsulta(
      simulado,
      correcao,
      est,
      [false, false, false],
      [false, false, false],
      false,
    ),
  ).toEqual(['Estimativas: na faixa certa em 1 de 1.', 'Não abriu a consulta.'])
})

test('os textos: abertura, meta, prova olímpica, dicas, quem vê o resumo, consulta e treino', () => {
  const simulado = lerSimulado(tentativaDoSimulado(simuladoDoRealizadorDeTeste()).view().content)!
  const abertura = textosDaAberturaDoRealizador(simulado, false)
  expect(abertura.subtitulo).toBe(
    '3 questões com cinco alternativas, num trecho só. Sem pressa: o tempo não entra no resultado. Escolha como vai fazer; dá para parar e continuar outro dia.',
  )
  expect(abertura.subtituloCurto).toBe(
    '3 questões num trecho só. Sem pressa: o tempo não entra no resultado. Calculadora permitida.',
  )
  expect(abertura.cartoes.map(([a]) => a)).toEqual([
    'Calculadora e consulta',
    'Antes da calculadora',
    'Ler em partes',
    'Correção com o porquê',
  ])
  for (const linha of abertura.ouvir) expect(linha.includes('adulto')).toBe(false)
  expect(escoposDoDiaDoRealizador(simulado).map(([, nome]) => nome)).toEqual([
    'A prova toda',
    '1 trecho hoje',
  ])
  const doRealizador = metasDaProva({ realizador: true, financas: false })
  expect(metaNaProva(doRealizador, 38)).toBe(0)
  expect(metaNaProva(doRealizador, 45)).toBe(45)
  // A prova de Educação financeira leva 100 minutos em quatro trechos.
  const deFinancas = metasDaProva({ realizador: false, financas: true })
  expect(deFinancas).toEqual({ metas: [20, 25, 30], padrao: 25 })
  expect(metaNaProva(deFinancas, 38)).toBe(25)
  expect(metaNaProva(deFinancas, 20)).toBe(20)
  expect(metasDaProva({ realizador: true, financas: true })).toEqual({
    metas: [0, 20, 25, 30],
    padrao: 0,
  })
  expect(metasDaProva({ realizador: false, financas: false })).toEqual({
    metas: [30, 38, 45],
    padrao: 38,
  })
  expect(ehProvaOlimpica(simulado)).toBe(false)
  expect(ehProvaOlimpica({ ...simulado, titulo: 'Prova olímpica · OBMEP 3 · 1ª fase' })).toBe(true)
  expect(lembreteDaSegundaVoltaDoRealizador('start', false)).toEqual({
    titulo: 'Segunda volta · você pulou: não sei por onde começar',
    dica: 'Abra a consulta ou teste um caso pequeno: o que o enunciado dá e o que pede?',
  })
  expect(lembreteDaSegundaVoltaDoRealizador('none', false).dica).toBe(
    'Risque o que não faz sentido e escolha entre as que sobram: aqui, errar não desconta.',
  )
  expect(textoDoNivelDoResumo('me')).toBe('O resumo fica só com você. Dá para mudar depois.')
  expect(textoDoNivelDoResumo('scores')).toContain('a turma da EJA')
  expect(enderecoDoResumo('https://kids.exemplo/', 'x'.repeat(43))).toBe(
    `https://kids.exemplo/resumo/${'x'.repeat(43)}`,
  )
  expect(valeAte('2027-01-18T13:00:00.000Z')).toBe('vale até 18/01/2027')
  expect(CONSULTA_DO_REALIZADOR).toHaveLength(13)
  expect(new Set(CONSULTA_DO_REALIZADOR.map((c) => c.id)).size).toBe(13)
  expect(CONSULTA_DO_REALIZADOR.map((c) => c.id).slice(-2)).toEqual(['pitagoras', 'calculadora'])
  expect(rotuloDoTreinoDoRealizador(3)).toBe('Treinar: jogo 03 · Produtos e lotes')
  expect(tituloDoInvestigue('linear-vs-linear')).toBe('Investigue: mexa no uso do mês')
  expect(tituloDoInvestigue('linear-vs-factor')).toBe('Investigue: mexa e veja a resposta mudar')
})

test('o resumo: os jogos para treinar, como fez e a leitura do resultado', () => {
  const pergunta = (n: number, outcome: 'correct' | 'wrong' | 'blank', lesson: number) => ({
    number: n,
    theme: `Tema ${n}`,
    lesson,
    outcome,
    answer: outcome === 'blank' ? null : { letter: 'A', text: 'R$ 1' },
    correctLetter: 'C',
    errorHint: outcome === 'wrong' ? 'Dividiu errado.' : null,
    points: null,
    activeSeconds: null,
    readAloud: null,
    flagged: false,
    checked: null,
    clockShown: null,
    grade: null,
    checkMethod: n === 1 ? ('back' as const) : null,
    errorKind: outcome === 'wrong' ? ('relation' as const) : null,
    estimateInBand: n === 1 ? true : null,
    consulted: n === 1 ? (true as const) : null,
    calculator: n === 1 ? (true as const) : null,
    skipReason: n === 2 ? ('long' as const) : null,
    explained: null,
  })
  const report = {
    format: 'assessment' as const,
    total: 3,
    correct: 1,
    wrong: 1,
    blank: 1,
    recorded: 0,
    durationSeconds: 900,
    canguru: null,
    questions: [pergunta(1, 'correct', 49), pergunta(2, 'wrong', 41), pergunta(3, 'blank', 37)],
    practice: [],
    sections: [{ number: 1, from: 1, to: 3, activeSeconds: 600 }],
    readQuestions: null,
    readAloudTotal: null,
    markedQuestions: null,
    markedCorrect: null,
    checkedQuestions: null,
    checkedCorrect: null,
    clockShownQuestions: null,
    errorKinds: [{ kind: 'relation' as const, questions: 1 }],
    plan: { strategy: 'two_passes' as const, goalMinutes: 0 as const, calculator: null },
    estimates: { questions: 1, inBand: 1 },
    consultedQuestions: 1,
    calculatorQuestions: 1,
    skipReasons: [{ reason: 'long' as const, questions: 1, correct: 0 }],
    obmep: null,
  }
  // As aulas 41 e 37 levam aos jogos 20 e 23 (a tabela do core); a certa não entra.
  expect(jogosParaTreinar(report)).toMatchObject([
    { level: 'basico', game: 20 },
    { level: 'basico', game: 23 },
  ])
  // Com o destino escrito na questão, vale ele; a ideia do dia a dia continua a da aula.
  const comDestino = {
    ...report,
    questions: [
      { ...report.questions[1]!, training: { level: 'intermediario' as const, game: 7 } },
      report.questions[2]!,
    ],
  }
  const [daAula, escrito] = jogosParaTreinar(comDestino)
  expect(tituloDoJogo(daAula!)).toBe('Jogo 23 · Triângulos e cabos')
  expect(tituloDoJogo(escrito!)).toBe('Jogo 07 do Intermediário · Variações de preço')
  expect(escrito!.ideia).toBe(jogosParaTreinar(report)[0]!.ideia)
  expect(comoFez(report.questions[0]!)).toEqual([
    'fiz a conta de volta',
    'estimou na faixa',
    'abriu a consulta',
    'usou a calculadora',
  ])
  expect(comoFez(report.questions[2]!)).toEqual([])
  expect(leituraDoResultado(report, false)).toBe(
    'Os trechos levaram 10 min, sem meta de tempo. O que os enganos indicam: usou uma relação que não vale, 1. O resumo não mostra o tempo de cada questão: rapidez não mede o que se sabe. Nada disso entra em ranking.',
  )
  expect(leituraDoResultado(report, true)).toContain(
    'Usou a calculadora em 1 e a consulta em 1. Pulou 1 porque “a conta é longa” e acertou 0 na segunda volta.',
  )
})

test('as provas do Realizador que o gerador já escreveu abrem no player', () => {
  for (const prova of PROVAS_DO_REALIZADOR) {
    if (!manifestoDoSimulado(prova)) continue
    const view = tentativaDoSimulado(simuladoPublicado(prova)).view()
    expect(view.content.ageBand, prova).toBe('realizador')
    const simulado = lerSimulado(view.content)
    expect(simulado, prova).not.toBeNull()
    expect(ehProvaOlimpica(simulado!), prova).toBe(prova.includes('olimpica'))
  }
})

// HappyDOM só no processo filho, como no Simulado do Visionário.
test('Simulado do Realizador: calculadora, Ler em partes, sem meta, a olímpica sem calculadora, o link e o resumo, só com toques, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/realizador-simulado-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 50_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b5 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 55_000)
