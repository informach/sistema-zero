// A segunda pergunta das finanças do Arquiteto, do Visionário e do Realizador mostra o caso inteiro: o
// enunciado, o que a pessoa decidiu e o resultado. Até 24/12/2026 o cartão trazia só a evidência, e em 13
// rodadas a conta pedia números que já tinham saído da tela. Também confere o imposto do jogo 46 do avançado:
// 20% do ganho em 6 e em 9 meses. Desde 25/12/2026, a pergunta mora no balão do alto, com a parte feita acima
// dela, e o recado vem embaixo.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  advancedCatalogue,
  constructorCatalogue,
  intermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-construtor'
import {
  inventorAdvancedCatalogue,
  inventorCatalogue,
  inventorIntermediateCatalogue,
} from '@sistemazero/core/activity-games/catalog-inventor'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { PARTE_CERTA } from '@sistemazero/core/activity-games/planejamento'
import { escalaDoLaboratorioDoRealizador } from '@sistemazero/core/activity-games/realizador-laboratorios'
import { escalaDoLaboratorio } from '@sistemazero/core/activity-games/visionario-laboratorios'
import arquitetoAvancado from '../../core/src/activity-games/arquiteto-avancado-gabarito.json'
import arquitetoBasico from '../../core/src/activity-games/arquiteto-gabarito.json'
import arquitetoIntermediario from '../../core/src/activity-games/arquiteto-intermediario-gabarito.json'
import realizadorAvancado from '../../core/src/activity-games/realizador-avancado-gabarito.json'
import realizadorBasico from '../../core/src/activity-games/realizador-gabarito.json'
import realizadorIntermediario from '../../core/src/activity-games/realizador-intermediario-gabarito.json'
import visionarioAvancado from '../../core/src/activity-games/visionario-avancado-gabarito.json'
import visionarioBasico from '../../core/src/activity-games/visionario-gabarito.json'
import visionarioIntermediario from '../../core/src/activity-games/visionario-intermediario-gabarito.json'
import { calculateAdvanced } from '../src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  comEscala,
  usarEscalaDoJogo,
} from '../src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import type { FinancePlay } from '../src/components/activity-library/games/construtor-financeira/screen'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
afterAll(async () => {
  // A última tela aberta deixa a escala do dinheiro ligada no módulo, que os outros arquivos também usam.
  usarEscalaDoJogo('arquiteto', '', 1)
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

const FAIXAS = [
  ['arquiteto', arquitetoGames, arquitetoBasico],
  ['arquiteto-intermediario', arquitetoIntermediateGames, arquitetoIntermediario],
  ['arquiteto-avancado', arquitetoAdvancedGames, arquitetoAvancado],
  ['visionario', visionarioGames, visionarioBasico],
  ['visionario-intermediario', visionarioIntermediateGames, visionarioIntermediario],
  ['visionario-avancado', visionarioAdvancedGames, visionarioAvancado],
  ['realizador', realizadorGames, realizadorBasico],
  ['realizador-intermediario', realizadorIntermediateGames, realizadorIntermediario],
  ['realizador-avancado', realizadorAdvancedGames, realizadorAvancado],
] as const
const liso = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim()

for (const [tier, jogos, gabarito] of FAIXAS)
  test(`${tier} · a segunda pergunta mostra o enunciado e as decisões`, async () => {
    const { mountFinance } = await import(
      '../src/components/activity-library/games/construtor-financeira/board.js'
    )
    const respostas = gabarito as unknown as { rounds: { accepted: number[][] }[] }[]
    const falhas: string[] = []
    let rodadas = 0
    for (const [g, jogo] of jogos.entries()) {
      const m = jogo.rounds[1]
      const values = respostas[g]?.rounds[1]?.accepted[0]
      if (!m?.ask || !values) continue
      rodadas++
      const element = document.createElement('div')
      document.body.append(element)
      const board = mountFinance(element, {
        tier,
        screen: 'attempt',
        game: g + 1,
        level: 1,
        progress: {
          done: {},
          draft: {
            [`${g + 1}-1`]: {
              play: { values, reason: -1, proving: true, trials: [] } as unknown as FinancePlay,
            },
          },
          last: g + 1,
          rounds: {},
        },
        speak: () => {},
        stop: () => {},
        onChange: () => {},
      })
      const root = element.shadowRoot
      const mesa = liso(root?.querySelector('#work')?.textContent)
      const balao = liso(root?.querySelector('#speech')?.textContent)
      const grupo = root?.querySelector('.side .choices')
      const id = `${g + 1}.2`
      if (!mesa.includes(liso(m.q))) falhas.push(`${id}: sem o enunciado`)
      if (!balao.startsWith('✓ Você ')) falhas.push(`${id}: sem a parte feita`)
      if (!balao.includes(liso(m.ask))) falhas.push(`${id}: sem a segunda pergunta no balão`)
      if (liso(grupo?.getAttribute('aria-label')) !== liso(m.ask))
        falhas.push(`${id}: as respostas estão sem o nome da pergunta`)
      if (root?.querySelector('.side h2')) falhas.push(`${id}: a pergunta aparece duas vezes`)
      if (m.kind === 'pair') {
        const fichas = m.visual.cards as string[][]
        for (const [i, linha] of (m.visual.rows as string[]).entries()) {
          if (!mesa.includes(liso(linha))) falhas.push(`${id}: sem a linha ${i + 1}`)
          for (const t of fichas[values[i] ?? 0]?.slice(1) ?? [])
            if (!mesa.includes(liso(t))) falhas.push(`${id}: sem a ficha da linha ${i + 1}`)
        }
      }
      board.destroy()
      element.remove()
    }
    expect(falhas).toEqual([])
    expect(rodadas).toBe(48)
  }, 60_000)

test('Avançado 46 · o imposto é de 20% do ganho em 6 e em 9 meses, nas três faixas', () => {
  // Refeito à mão pela tabela da renda fixa: de 181 a 360 dias, 20% do ganho. O dinheiro do Visionário e do
  // Realizador é o do Arquiteto vezes k, e a tarifa também.
  for (const [k, seis, nove] of [
    [1, 'R$ 1.044,22', 'R$ 1.667,07'],
    [escalaDoLaboratorio('avancado', 46), 'R$ 2.088,43', 'R$ 3.334,14'],
    [escalaDoLaboratorioDoRealizador('avancado', 46), 'R$ 8.353,73', 'R$ 13.336,54'],
  ] as const)
    for (const [rodada, capital, taxa, meses, liquido] of [
      [0, 1000, 1, 6, seis],
      [1, 1500, 1.5, 9, nove],
    ] as const) {
      const ganho = capital * k * ((1 + taxa / 100) ** meses - 1)
      const conta = capital * k + 0.8 * ganho - 5 * k
      const escrito = conta.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
      expect(`R$ ${escrito}`).toBe(liquido)
      const tela = liso(
        JSON.stringify(comEscala(k, () => calculateAdvanced(46, rodada, meses, meses))),
      )
      expect(tela).toContain(liquido)
      expect(tela).toContain('20% do ganho')
    }
})

for (const [nome, catalogo, rodada] of [
  ['Construtor básico', constructorCatalogue, 3],
  ['Construtor intermediário', intermediateCatalogue, 3],
  ['Construtor avançado', advancedCatalogue, 3],
  ['Inventor básico', inventorCatalogue, 3],
  ['Inventor intermediário', inventorIntermediateCatalogue, 3],
  ['Inventor avançado', inventorAdvancedCatalogue, 2],
] as const)
  test(`${nome} · acertar só a primeira pergunta não conta como erro da criança`, () => {
    // O members não guarda como resposta entregue o envio com PARTE_CERTA. Errar a segunda pergunta conta.
    const falhas: string[] = []
    let conferidas = 0
    for (const jogo of catalogo) {
      const round = jogo.rounds[rodada - 1]
      if (!round || round.solution.reason < 0) continue
      const { config, solution } = round
      conferidas++
      for (const [i, values] of solution.accepted.entries()) {
        // O jogo 1.3 do básico pede dois pagamentos diferentes: o primeiro já está feito.
        const outro =
          nome === 'Construtor básico' && jogo.number === 1
            ? { first: solution.accepted[i ? 0 : 1] }
            : {}
        const enviar = (reason: number) =>
          evaluateFaiscaGame(config, solution, {
            kind: 'faisca_game',
            play: { mechanic: config.mechanic, values, reason, proving: reason >= 0, ...outro },
          } as never)
        const primeira = enviar(-1)
        const id = `${jogo.number}.${rodada}`
        if (primeira.result !== 'not_yet' || !primeira.marks?.includes(PARTE_CERTA))
          falhas.push(`${id}: a primeira certa ficou sem a marca`)
        const errada = enviar((solution.reason + 1) % 3)
        if (errada.result !== 'not_yet' || errada.marks?.includes(PARTE_CERTA))
          falhas.push(`${id}: a segunda errada levou a marca`)
        if (enviar(solution.reason).result !== 'passed') falhas.push(`${id}: a certa não passou`)
      }
    }
    expect(falhas).toEqual([])
    expect(conferidas).toBe(catalogo.length)
  })
