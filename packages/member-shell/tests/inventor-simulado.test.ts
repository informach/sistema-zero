import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  type Correcao,
  EXPLICADA,
  estadoDaResposta,
  lerSimulado,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  JOGOS_DO_INVENTOR,
  jogoDaAulaDoInventor,
} from '../src/components/activity-library/explorador-simulado/modelo-inventor'
import {
  avisoDeEntregaDoInventor,
  conviteAComparar,
  duracaoDaProva,
  ritmoDosTrechos,
  rotuloDoTreinoDoInventor,
  rubricaEmNiveis,
  separarSimbolos,
  somaDaSegundaFase,
  textosDaAberturaDoInventor,
  unidadesDaProva,
} from '../src/components/activity-library/explorador-simulado/modelo-inventor-telas'
import {
  manifestoDoSimulado,
  PROVAS_DO_INVENTOR,
  simuladoDoInventorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from './support/simulado-falso'

const content = tentativaDoSimulado(simuladoDoInventorDeTeste()).view().content

test('lerSimulado: no Inventor, a questão em itens (a e b de número, c explicado) com o contexto', () => {
  const simulado = lerSimulado(content)
  expect(simulado?.questoes.map((q) => q.tipo)).toEqual([
    'escolha',
    'numero',
    'escolha',
    'numero',
    'numero',
    'explicacao',
    'escolha',
    'numero',
    'escolha',
  ])
  const c = simulado?.questoes[5]
  expect(c?.item).toMatchObject({ letra: 'c', primeiro: 3 })
  expect(c?.item?.contexto.startsWith('Mesas quadradas')).toBe(true)
  expect(c?.item?.pergunta.startsWith('Alguma fila acomoda')).toBe(true)
  expect(c?.limite).toBe(600)
  expect(simulado?.questoes[3]?.item?.letra).toBe('a')
  expect(simulado?.questoes[1]?.item).toBeUndefined()
  expect(unidadesDaProva(simulado!).map((u) => u.passos)).toEqual([
    [0],
    [1],
    [2],
    [3, 4, 5],
    [6],
    [7],
    [8],
  ])
  // Fora do Inventor, a explicada não abre o simulado; fora do molde (sem o a e o b), também não.
  expect(lerSimulado({ ...content, ageBand: 'construtor' })).toBeNull()
  expect(lerSimulado({ ...content, steps: content.steps.filter((_, i) => i !== 4) })).toBeNull()
})

test('a explicação vai ao servidor com o texto, o desenho e a fala; em branco só na entrega', () => {
  const simulado = lerSimulado(content)!
  const c = simulado.questoes[5]!
  expect(estadoDaResposta(c, null, true, { texto: '' })).toEqual({
    kind: 'justification',
    answer: '',
    blank: true,
  })
  expect(estadoDaResposta(c, null, false, { texto: ' ' })).toEqual({
    kind: 'justification',
    answer: ' ',
  })
  expect(estadoDaResposta(c, EXPLICADA, true, { texto: 'Par.' })).toEqual({
    kind: 'justification',
    answer: 'Par.',
  })
})

test('as contas da casca: ritmo, duração, símbolos, rubrica, treino e o aviso de entrega', () => {
  expect(ritmoDosTrechos(150, 4)).toEqual([38, 75, 113, 150])
  expect(ritmoDosTrechos(180, 3)).toEqual([60, 120, 180])
  expect(duracaoDaProva(150)).toBe('2h30')
  expect(duracaoDaProva(180)).toBe('3h')
  expect(separarSimbolos('Some 2 e 2.\n\nEm símbolos: 2 + 2 = 4')).toEqual({
    comoPensar: 'Some 2 e 2.',
    simbolos: '2 + 2 = 4',
  })
  expect(separarSimbolos('Some 2 e 2.')).toEqual({ comoPensar: 'Some 2 e 2.', simbolos: null })
  expect(rubricaEmNiveis(['10 pontos: Tudo.', '0 ponto: Nada.'])).toEqual([
    { pontos: '10 pts', texto: 'Tudo.' },
    { pontos: '0', texto: 'Nada.' },
  ])
  expect(jogoDaAulaDoInventor(9)).toBe(11)
  expect(rotuloDoTreinoDoInventor(11)).toBe(`Treinar: jogo 11 · ${JOGOS_DO_INVENTOR[11]}`)
  const simulado = lerSimulado(content)!
  const resp = simulado.questoes.map((_, i) => (i < 4 ? 'x' : null))
  expect(avisoDeEntregaDoInventor(simulado, resp, 1)).toBe(
    'Faltam 3 questões e 2 itens e 1 ficou para verificar. Quer entregar mesmo assim?',
  )
})

test('as provas v2 do Inventor que já existem abrem no player: 1ª fase em 4 trechos de 5, 2ª fase em itens', () => {
  for (const prova of PROVAS_DO_INVENTOR) {
    if (!manifestoDoSimulado(prova)) continue
    const view = tentativaDoSimulado(simuladoPublicado(prova)).view()
    expect(view.content.ageBand).toBe('inventor')
    const simulado = lerSimulado(view.content)
    expect(simulado, prova).not.toBeNull()
    for (const questao of simulado?.questoes ?? [])
      expect(questao.figura, `${prova} · ${questao.numero}`).not.toBeNull()
    if (prova === 'inventor/obmep-1-fase-1') {
      expect(simulado?.trechos).toHaveLength(4)
      expect(textosDaAberturaDoInventor(simulado!).cartoes[0]?.[0]).toBe(
        '20 questões, em 4 trechos de 5',
      )
    }
    if (prova === 'inventor/obmep-1-fase-2') {
      const unidades = unidadesDaProva(simulado!)
      expect(unidades.every((u) => u.itens)).toBe(true)
      expect(textosDaAberturaDoInventor(simulado!).cartoes[0]?.[0]).toBe(
        `${unidades.length} questões, em 3 trechos de ${unidades.length / 3}`,
      )
    }
  }
})

test('2ª fase: a soma vai até 120 e o convite a comparar só sai com as contas certas e nenhuma nota dada', () => {
  const simulado = lerSimulado(
    tentativaDoSimulado(simuladoPublicado('inventor/obmep-1-fase-2')).view().content,
  )!
  const correcao = (erradas: readonly number[]) =>
    simulado.questoes.map((q, i) => ({
      acertou: q.tipo !== 'explicacao' && !erradas.includes(i),
    })) as unknown as Correcao[]
  const notas = (porQuestao: readonly (10 | 6 | 2 | 0 | null)[]) =>
    simulado.questoes.map((_, i) => (i % 3 === 2 ? (porQuestao[(i - 2) / 3] ?? null) : null))
  const nenhuma = notas([])
  expect(conviteAComparar(simulado, correcao([]), nenhuma)).toBe(
    'Você acertou os 12 itens de conta. Agora compare as suas 6 explicações.',
  )
  expect(conviteAComparar(simulado, correcao([4]), nenhuma)).toBeNull()
  expect(conviteAComparar(simulado, correcao([]), notas([null, 6]))).toBeNull()
  // a vale 4, b vale 6 e c, a nota da pessoa.
  expect(somaDaSegundaFase(simulado, correcao([]), nenhuma)).toBe('60 de 120 pontos')
  expect(somaDaSegundaFase(simulado, correcao([0, 4]), nenhuma)).toBe('50 de 120 pontos')
  expect(somaDaSegundaFase(simulado, correcao([]), notas([10, 10, 10, 10, 10, 10]))).toBe(
    '120 de 120 pontos',
  )
})

// HappyDOM só no processo filho, como no Simulado do Construtor.
test('Simulado do Inventor: as telas só com toques, conferi e vou verificar, o relógio, a questão em itens e a correção, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/inventor-simulado-dom.fixture.tsx'),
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
    expect(output).toMatch(/\b4 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 55_000)
