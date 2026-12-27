// A primeira vez num jogo de finanças abre pelo exemplo, numa tela pequena, com o nome das três
// rodadas. Depois que a pessoa mexe, o jogo volta direto para a rodada dela.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { FinanceEdition } from '../src/components/activity-library/games/construtor-financeira/screen'
import { liso } from './support/tela-das-financas'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

async function abrir(tier: FinanceEdition, progresso: object = {}, jogo = 1, level = 0) {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  const element = document.createElement('div')
  document.body.append(element)
  const board = mountFinance(element, {
    tier,
    screen: 'attempt',
    game: jogo,
    level,
    progress: { done: {}, draft: {}, last: jogo, rounds: {}, ...progresso },
    speak: () => {},
    stop: () => {},
    onChange: () => {},
  })
  const raiz = element.shadowRoot as ShadowRoot
  const texto = (seletor: string) => liso(raiz.querySelector(seletor)?.textContent)
  return {
    texto,
    naAbertura: () => !!raiz.querySelector('.kz-telinha'),
    titulo: () => texto('.kz-telinha .kz-nome'),
    cor: () => raiz.querySelector('.kz-nomes-das-rodadas')?.getAttribute('style'),
    rodadas: () =>
      Array.from(raiz.querySelectorAll('.kz-nomes-das-rodadas li b'), (b) => liso(b.textContent)),
    toque: (acao: string) => raiz.querySelector<HTMLElement>(`[data-do="${acao}"]`)?.click(),
    fechar() {
      board.destroy()
      element.remove()
    },
  }
}

// Um nível de cada roteiro que desenha a mesa.
for (const [tier, convite] of [
  ['basico', 'Veja o exemplo. Depois é a sua vez!'],
  ['inventor-avancado', 'Veja o exemplo. Depois é a sua vez!'],
  ['arquiteto', 'Veja o exemplo antes de começar.'],
  ['arquiteto-intermediario', 'Veja o exemplo antes de começar.'],
  ['visionario', 'Veja o exemplo antes de começar.'],
  ['realizador-avancado', 'Veja o exemplo antes de começar.'],
] as const)
  test(`${tier} · a primeira vez mostra o exemplo e as três rodadas; o "Vamos!" começa`, async () => {
    const tela = await abrir(tier)
    expect(tela.naAbertura()).toBe(true)
    expect(tela.texto('.kz-balao')).toContain(convite)
    expect(tela.rodadas().length).toBe(3)
    expect(tela.rodadas().every(Boolean)).toBe(true)
    const total = Number(/passo 1 de (\d)/.exec(tela.titulo())?.[1])
    expect(total).toBeGreaterThan(1)
    for (let passo = 2; passo <= total; passo++) {
      tela.toque('demoNext')
      expect(tela.titulo()).toBe(`Exemplo, passo ${passo} de ${total}`)
    }
    tela.toque('againDemo')
    expect([tela.naAbertura(), tela.titulo()]).toEqual([true, `Exemplo, passo 1 de ${total}`])
    expect(tela.texto('.kz-abertura__acao')).toBe('Vamos!')
    tela.toque('endDemo')
    expect(tela.naAbertura()).toBe(false)
    expect(tela.texto('#palco')).not.toBe('')
    tela.fechar()
  })

test('quem já ganhou uma estrela ou deixou uma rodada no meio volta direto para o jogo', async () => {
  for (const progresso of [{ done: { '1-0': 1 }, rounds: { 1: 1 } }, { draft: { '1-1': {} } }]) {
    const tela = await abrir('basico', progresso)
    expect(tela.naAbertura()).toBe(false)
    tela.fechar()
  }
})

test('a última calculadora aberta conserva sua escala só até fechar', async () => {
  const { escalaDaConta, escalaDoDinheiro } = await import(
    '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
  )
  const { M } = await import(
    '../src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
  )
  const anterior = await abrir('realizador', {}, 7)
  expect([escalaDoDinheiro(), escalaDaConta()]).toEqual([20, 20])
  anterior.fechar()
  expect([escalaDoDinheiro(), escalaDaConta()]).toEqual([1, 1])
  const atual = await abrir('visionario-intermediario')
  expect([escalaDoDinheiro(), escalaDaConta()]).toEqual([5, 1])
  atual.fechar()
  expect(M(1000 * 1.005 ** 2)).toBe('R$ 1.010,03')
  expect([escalaDoDinheiro(), escalaDaConta()]).toEqual([1, 1])
})

test('fechar uma tela antiga não muda a escala da tela atual', async () => {
  const { escalaDoDinheiro, usarEscalaDoJogo } = await import(
    '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
  )
  const anterior = new AbortController()
  const atual = new AbortController()
  usarEscalaDoJogo('realizador', 'lab', 7, anterior.signal)
  usarEscalaDoJogo('visionario-intermediario', 'lab', 1, atual.signal)
  anterior.abort()
  usarEscalaDoJogo('realizador', 'lab', 7, anterior.signal)
  expect(escalaDoDinheiro()).toBe(5)
  atual.abort()
  expect(escalaDoDinheiro()).toBe(1)
})

const fecharMes = ['Fechar o mês', 'Repartir o saldo', 'Uma conta mudou']
for (const [tier, nomes] of [
  ['basico', ['O caixa dos sucos', 'Outro dia de venda', 'Uma nota esquecida']],
  ['inventor', ['O caixa de março', 'Os ingressos do clube', 'A conta de maio']],
  ['arquiteto', fecharMes],
  ['visionario', fecharMes],
  ['realizador', fecharMes],
] as const) {
  test(`${tier} · a abertura do caixa mostra o assunto de cada rodada e a cor da matéria`, async () => {
    const tela = await abrir(tier, {}, 4)
    try {
      expect(tela.rodadas()).toEqual([...nomes])
      expect(tela.cor()).toContain('var(--kz-verde)')
    } finally {
      tela.fechar()
    }
  })
}

test('o caixa do festival refaz o extrato ao marcar e desmarcar recibos', async () => {
  const tela = await abrir('inventor', {}, 4)
  try {
    tela.toque('endDemo')
    const saldo = () => tela.texto('.extrato .saldo strong')
    expect(saldo()).toBe('R$ 0')
    tela.toque('flip:0')
    tela.toque('flip:1')
    expect(saldo()).toBe('R$ 170')
    expect(tela.texto('.listaRecibos [aria-pressed=true]')).toContain('Entradas de março')
    tela.toque('flip:1')
    expect(saldo()).toBe('R$ 350')
    tela.toque('flip:0')
    expect(saldo()).toBe('R$ 0')
  } finally {
    tela.fechar()
  }
})

for (const [tier, total, livre] of [
  ['arquiteto', '150', '120'],
  ['visionario', '750', '600'],
  ['realizador', '1.500', '1.200'],
] as const) {
  test(`${tier} · o movimento mostra o total e só o saldo livre muda ao separar material`, async () => {
    const tela = await abrir(tier, { done: { '4-0': 1 } }, 4, 1)
    try {
      expect(tela.texto('.movimento')).toContain(`Saldo do mês R$ ${total}`)
      expect(tela.texto('.sumline')).toContain(`R$ ${total}`)
      tela.toque('inc:0:1')
      expect(tela.texto('.movimento')).toContain(`Saldo do mês R$ ${total}`)
      expect(tela.texto('.sumline')).toContain(`R$ ${livre}`)
    } finally {
      tela.fechar()
    }
  })
}

for (const [tier, valor] of [
  ['arquiteto', '242'],
  ['visionario', '2.420'],
  ['realizador', '968'],
] as const) {
  test(`${tier} · o gráfico acompanha o mês escolhido e usa a escala da atividade`, async () => {
    const tela = await abrir(
      tier,
      { draft: { '10-0': { play: { values: [1], reason: -1, trials: [], guess: -1 } } } },
      10,
    )
    try {
      expect(tela.texto('.legendaJuros')).toBe(`Meta de R$ ${valor}`)
      expect(tela.texto('.leituraJuros')).toContain('Base do mês 1')
      tela.toque('inc:0:1')
      expect(tela.texto('.leituraJuros')).toContain('Base do mês 2')
      expect(tela.texto('.leituraJuros')).toContain(`Saldo final R$ ${valor}`)
    } finally {
      tela.fechar()
    }
  })
}
