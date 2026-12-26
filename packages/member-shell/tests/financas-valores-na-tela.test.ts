// O que a criança lê nas rodadas de finanças do Construtor e do Inventor: o valor em reais inteiro (sem o
// "RR$ nbsp;" que o `$&` do replaceAll criava), o imposto da renda fixa pelo prazo certo e a dica da segunda
// pergunta também no nível que não tem Caderno. Desde 25/12/2026, a pergunta fica no balão do começo ao fim:
// no erro, na dica, na segunda pergunta e no acerto.
import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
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
import {
  advancedGames,
  constructorGames,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import {
  inventorAdvancedGames,
  inventorGames,
  inventorIntermediateGames,
} from '@sistemazero/core/activity-games/inventor-financas'
import type {
  FinanceEdition,
  FinancePlay,
} from '../src/components/activity-library/games/construtor-financeira/screen'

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

const liso = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim()
const dormir = () => new Promise((pronto) => setTimeout(pronto, 1))

for (const [tier, catalogo, jogos] of [
  ['basico', constructorCatalogue, constructorGames],
  ['intermediario', intermediateCatalogue, intermediateGames],
  ['avancado', advancedCatalogue, advancedGames],
  ['inventor', inventorCatalogue, inventorGames],
  ['inventor-intermediario', inventorIntermediateCatalogue, inventorIntermediateGames],
  ['inventor-avancado', inventorAdvancedCatalogue, inventorAdvancedGames],
] as const)
  test(`${tier} · na segunda pergunta, o balão mostra a feita, a de agora e o recado, até o fim`, async () => {
    const { mountFinance } = await import(
      '../src/components/activity-library/games/construtor-financeira/board.js'
    )
    const falhas: string[] = []
    let conferidas = 0
    for (const [g, jogo] of catalogo.entries())
      for (const [r, { config, solution }] of jogo.rounds.entries()) {
        const cena = jogos[g]?.rounds[r] as { ask?: string; proof?: string[] } | undefined
        if (!cena?.ask || !cena.proof) continue
        conferidas++
        const id = `${g + 1}.${r + 1}`
        const [values, outro] = solution.accepted
        const duas = tier === 'basico' && g === 0
        const falas: string[][] = []
        const element = document.createElement('div')
        document.body.append(element)
        const board = mountFinance(element, {
          tier,
          screen: 'attempt',
          game: g + 1,
          level: r,
          progress: {
            done: {},
            draft: {
              [`${g + 1}-${r}`]: {
                play: {
                  values,
                  reason: -1,
                  proving: true,
                  trials: [],
                  ...(duas ? { first: outro } : {}),
                } as unknown as FinancePlay,
              },
            },
            last: g + 1,
            rounds: {},
          },
          speak: (textos: string[]) => falas.push(textos),
          stop: () => {},
          onChange: () => {},
          submit: async (_: number, play: object) => {
            const { result, marks, feedback } = evaluateFaiscaGame(config, solution, {
              kind: 'faisca_game',
              play,
            } as never)
            return { passed: result === 'passed', marks: [...(marks ?? [])], feedback }
          },
        })
        const root = element.shadowRoot as ShadowRoot
        const toque = (acao: string) =>
          (root.querySelector(`[data-do="${acao}"]`) as HTMLElement | null)?.click()
        const recado = () => {
          const linha = root.querySelector('#speech [role="status"]') as HTMLElement | null
          return { tipo: linha?.dataset.resposta ?? '', texto: liso(linha?.textContent) }
        }
        const conferir = async (acao: string, tipo: string) => {
          toque(acao)
          for (let k = 0; k < 200 && recado().tipo !== tipo; k++) await dormir()
          const balao = liso(root.querySelector('#speech')?.textContent)
          if (recado().tipo !== tipo) falhas.push(`${id}: faltou o recado "${tipo}"`)
          if (!balao.startsWith('✓ ')) falhas.push(`${id}: sem a parte feita (${tipo})`)
          if (!balao.includes(liso(cena.ask))) falhas.push(`${id}: sem a pergunta (${tipo})`)
          return recado().texto
        }
        const ordem = [0, 1, 2].filter((i) => i !== solution.reason)
        const certa = liso(cena.proof[solution.reason])
        const falta = await conferir('check', 'quase')
        if (falta !== 'Falta escolher uma resposta.') falhas.push(`${id}: ${falta}`)
        const dica = await conferir('hint', 'dica')
        if (dica.includes(certa) && certa.length > 12) falhas.push(`${id}: a dica entrega`)
        toque(`why:${ordem[0]}`)
        const erros = [await conferir('check', 'quase')]
        // Trocar de resposta apaga o recado; a pergunta e a parte feita ficam.
        toque(`why:${ordem[0]}`)
        if (!liso(root.querySelector('#speech')?.textContent).includes(liso(cena.ask)))
          falhas.push(`${id}: a pergunta sumiu ao tocar na resposta`)
        erros.push(await conferir('check', 'quase'))
        toque(`why:${ordem[1]}`)
        erros.push(await conferir('check', 'quase'))
        if (new Set(erros).size < 3) falhas.push(`${id}: o erro repetiu a frase`)
        falas.length = 0
        toque('listen')
        const lido = falas.flat().map(liso)
        for (const texto of [cena.ask, ...cena.proof, erros[2]])
          if (!lido.includes(liso(texto))) falhas.push(`${id}: "Ouvir" não leu ${texto}`)
        toque('listen')
        toque(`why:${solution.reason}`)
        const fim = await conferir('check', 'certa')
        if (fim !== `✓ ${certa}`) falhas.push(`${id}: ${fim}`)
        if (!liso(root.querySelector('.side')?.textContent).includes(liso(solution.lesson)))
          falhas.push(`${id}: sem a explicação no fim`)
        board.destroy()
        element.remove()
      }
    expect(falhas).toEqual([])
    expect(conferidas).toBeGreaterThanOrEqual(44)
  }, 60_000)

test('Inventor intermediário 42 e 43 · "Mês a mês" abre também na segunda pergunta', async () => {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  for (const jogo of [42, 43]) {
    const values = inventorIntermediateCatalogue[jogo - 1]?.rounds[2]?.solution.accepted[0]
    const element = document.createElement('div')
    document.body.append(element)
    const board = mountFinance(element, {
      tier: 'inventor-intermediario',
      screen: 'attempt',
      game: jogo,
      level: 2,
      progress: {
        done: {},
        draft: {
          [`${jogo}-2`]: {
            play: { values, reason: -1, proving: true, trials: [] } as unknown as FinancePlay,
          },
        },
        last: jogo,
        rounds: {},
      },
      speak: () => {},
      stop: () => {},
      onChange: () => {},
    })
    const botao = element.shadowRoot?.querySelector('#work [data-do="table"]') as HTMLElement | null
    expect(botao === null).toBe(false)
    botao?.click()
    expect(liso(element.shadowRoot?.querySelector('#library')?.textContent).length).toBeGreaterThan(
      40,
    )
    board.destroy()
    element.remove()
  }
})
