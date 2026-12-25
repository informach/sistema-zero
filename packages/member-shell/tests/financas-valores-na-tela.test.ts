// O que a criança lê nas rodadas de finanças do Construtor e do Inventor: o valor em reais inteiro (sem o
// "RR$ nbsp;" que o `$&` do replaceAll criava), o imposto da renda fixa pelo prazo certo e a dica da segunda
// pergunta também no nível que não tem Caderno.
import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  advancedGames,
  constructorGames,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import {
  inventorAdvancedGames,
  inventorGames,
  inventorIntermediateGames,
} from '@sistemazero/core/activity-games/inventor-financas'
import type { FinanceEdition } from '../src/components/activity-library/games/construtor-financeira/screen'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

// Uma tela aberta segura o que é da página inteira: fecha mesmo quando a conferência falha no meio.
const abertas = new Set<() => void>()
afterEach(() => {
  for (const fechar of [...abertas]) fechar()
})

type Resposta = { passed: boolean; marks: string[]; feedback: string }

async function abrir(
  tier: FinanceEdition,
  game: number,
  level: number,
  submit?: () => Promise<Resposta>,
) {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  const element = document.createElement('div')
  document.body.append(element)
  const board = mountFinance(element, {
    tier,
    screen: 'attempt',
    game,
    level,
    progress: { done: {}, draft: {}, last: game, rounds: {} },
    speak: () => {},
    stop: () => {},
    onChange: () => {},
    submit,
  })
  const root = element.shadowRoot as ShadowRoot
  const fechar = () => {
    abertas.delete(fechar)
    board.destroy()
    element.remove()
  }
  abertas.add(fechar)
  return {
    root,
    toque(acao: string, vezes = 1) {
      for (let k = 0; k < vezes; k++)
        (root.querySelector(`[data-do="${acao}"]`) as HTMLElement | null)?.click()
    },
    texto: (seletor: string) => root.querySelector(seletor)?.textContent ?? '',
    fechar,
  }
}

for (const [tier, games] of [
  ['basico', constructorGames],
  ['intermediario', intermediateGames],
  ['avancado', advancedGames],
  ['inventor', inventorGames],
  ['inventor-intermediario', inventorIntermediateGames],
  ['inventor-avancado', inventorAdvancedGames],
] as const)
  test(tier + ' · nenhuma rodada mostra código ou "RR$" no lugar do valor', async () => {
    const falhas: string[] = []
    for (const [gi, game] of games.entries())
      for (const [ri, round] of game.rounds.entries()) {
        const tela = await abrir(tier, gi + 1, ri)
        // Um passo do controle também redesenha a leitura.
        if (round.kind === 'test') tela.toque('inc:0:1')
        const texto = tela.texto('#play')
        for (const errado of ['RR$', 'nbsp', 'undefined', 'NaN', '[object'])
          if (texto.includes(errado)) falhas.push(`${gi + 1}.${ri + 1}: ${errado}`)
        if (!texto.trim()) falhas.push(`${gi + 1}.${ri + 1}: tela vazia`)
        tela.fechar()
      }
    expect(falhas).toEqual([])
  })

test('Inventor · a conta do Ganho constante aparece inteira', async () => {
  const tela = await abrir('inventor', 9, 0)
  tela.toque('inc:0:1', 4)
  expect(tela.texto('.reading')).toBe('4 × R$\u00a010 = R$\u00a040')
  tela.fechar()
})

test('Inventor avançado 44 · o imposto cai de 22,5% para 20% a partir do mês 6', async () => {
  // Refeito à mão: 1000 × 1,01⁶ = 1061,52, com 20% de 61,52 e R$ 5; 1500 × 1,015⁹ = 1715,08, com 20% de 215,08 e R$ 5.
  for (const [level, meses, tarifa, liquido, linhas] of [
    [0, 5, 0, 1039.53, ['Imposto de renda · 22,5% do ganho', 'Ganho bruto em 5 meses']],
    [0, 6, 1, 1044.22, ['Imposto de renda · 20% do ganho', 'Ganho bruto em 6 meses']],
    [1, 9, 1, 1667.07, ['Imposto de renda · 20% do ganho', 'Ganho bruto em 9 meses']],
    [1, 1, 0, 1517.44, ['Imposto de renda · 22,5% do ganho', 'Ganho bruto em 1 mês']],
  ] as const) {
    const [capital, taxa] = level ? [1500, 0.015] : [1000, 0.01]
    const ganho = capital * ((1 + taxa) ** meses - 1)
    const conta = capital + ganho * (meses < 6 ? 0.775 : 0.8) - 5 * tarifa
    expect(Math.abs(conta - liquido)).toBeLessThan(0.006)
    const tela = await abrir('inventor-avancado', 44, level)
    tela.toque('inc:0:1', meses)
    tela.toque('inc:1:1', tarifa)
    const reais = liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
    expect(tela.texto('#play')).toContain('Líquido · R$ ' + reais)
    tela.toque('table')
    const tabela = tela.texto('#library')
    for (const linha of linhas) expect(tabela).toContain(linha)
    expect(tabela).toContain(reais)
    tela.fechar()
  }
})

test('Construtor básico · a dica da segunda pergunta não depende do Caderno', async () => {
  const tela = await abrir('basico', 42, 2, async () => ({
    passed: false,
    marks: ['justificar'],
    feedback: 'Agora escolha a explicação.',
  }))
  tela.toque('set:0:1')
  tela.toque('check')
  for (let k = 0; k < 20 && !tela.root.querySelector('[data-do="why:0"]'); k++)
    await new Promise((pronto) => setTimeout(pronto, 5))
  const dica = 'Compare o dia 4 com o dia em que a conta vence.'
  tela.toque('hint')
  expect(tela.texto('#speech')).toContain(dica)
  tela.toque('hint')
  expect(tela.texto('#speech')).toContain(dica)
  tela.fechar()
})
