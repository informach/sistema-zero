import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  faiscaFittingTurns,
  faiscaGameHasCheckButton,
} from '@sistemazero/core/activity-games'
import {
  FAISCA_BASICO_ACTIVITIES,
  type FaiscaCatalogRound,
} from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-financas'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { renderToStaticMarkup } from 'react-dom/server'
import { rodadaAntigaDaFaisca } from '../../../core/tests/fixtures/faisca-rodadas-antigas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import { FaiscaGameStage } from '../../src/components/activity-library/games/faisca-game-stage'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function round(slug: string, index: number): FaiscaCatalogRound {
  const item = FAISCA_BASICO_ACTIVITIES.find((entry) => entry.slug === slug)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${slug} ${index}`)
  return item
}

/** Joga só com toques (cliques em botões), como quem não arrasta. */
async function play(
  item: FaiscaCatalogRound,
  moves: (tap: (label: string, nth?: number) => Promise<void>) => Promise<void>,
) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  // Como o servidor: depois de cada jogada, as marcas da conferência voltam para a tela.
  let marks: ReadonlySet<string> = new Set()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="jogo"
        config={item.config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={(next) => {
          state = next
          const checked = evaluateFaiscaGame(item.config, item.solution, next)
          marks = new Set(checked.result === 'not_yet' ? (checked.marks ?? []) : [])
          render()
        }}
        onSay={() => undefined}
      />,
    )
  await act(async () => render())
  const tap = async (label: string, nth = 0) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  await moves(tap)
  const result = evaluateFaiscaGame(item.config, item.solution, state)
  await act(async () => root.unmount())
  container.remove()
  return result
}

test('as 39 rodadas aparecem sem levar a solução para a tela', () => {
  for (const activity of FAISCA_BASICO_ACTIVITIES)
    for (const item of activity.rounds) {
      const html = renderToStaticMarkup(
        <FaiscaGameStage
          stepId="etapa"
          prompt={item.prompt}
          hints={item.hints}
          config={item.config}
          state={createFaiscaGameState(item.config)}
          disabled={false}
          readOnly={false}
          canCheck={false}
          delayed={false}
          hintCount={0}
          onHint={() => undefined}
          onChange={() => undefined}
          onReset={() => undefined}
          onCheck={() => undefined}
          onDecide={() => undefined}
        />,
      )
      // Como nos canvas: só os jogos de montar e arrumar têm o Conferir; os outros respondem no toque.
      // Rodinhas e saquinho de arrumar trazem o Conferir dentro da própria tela.
      const { config } = item
      const naTela =
        (config.mechanic === 'desenho' && config.rule.kind === 'grupos') ||
        ('arrange' in config && Boolean(config.arrange))
      expect(html.includes('aria-label="Conferir"')).toBe(
        faiscaGameHasCheckButton(config) || naTela,
      )
      expect(html).not.toContain(item.solution.explanation)
    }
})

test('contar: ninhos, barquinho, balança e colar só com toques', async () => {
  expect(
    await play(round('cada-passarinho-no-seu-ninho', 2), async (tap) => {
      for (let bird = 0; bird < 4; bird++) {
        await tap(`Passarinho ${bird + 1}`)
        await tap(`Ninho ${bird + 1}, vazio`)
      }
      await tap('2')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(await play(round('o-barquinho-dos-sapos', 2), (tap) => tap('4'))).toMatchObject({
    result: 'passed',
  })
  expect(
    await play(round('a-balanca-das-macas', 2), async (tap) => {
      await tap('Passar uma maçã para o prato da direita')
      await tap('Passar uma maçã para o prato da direita')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('o-colar-que-se-repete', 1), async (tap) => {
      await tap('Pôr conta amarelo')
      await tap('Pôr conta azul')
      await tap('Pôr conta azul')
      await tap('Cortar depois da conta 3')
    }),
  ).toMatchObject({ result: 'passed' })
})

test('formas: encaixe, caminho, montagem e medir só com toques', async () => {
  const encaixe = round('gira-e-encaixa', 2)
  if (encaixe.config.mechanic !== 'encaixe') throw new Error('mecânica')
  // Duas peças parecidas e um buraco: a roxa é espelhada e nunca cabe; a laranja cabe girando.
  const buraco = encaixe.config.holes[0]
  const laranja = encaixe.config.pieces?.find((piece) => piece.id === 'laranja')
  const turns = faiscaFittingTurns(laranja?.cells ?? [], buraco?.cells ?? [])[0] ?? 0
  expect(
    await play(encaixe, async (tap) => {
      await tap('Peça roxa')
      await tap('Buraco')
    }),
  ).toMatchObject({ result: 'not_yet', feedback: expect.stringContaining('espelhada') })
  expect(
    await play(encaixe, async (tap) => {
      for (let i = 0; i < turns; i++) await tap('Girar a peça escolhida')
      await tap('Buraco')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('zappy-volta-pra-casa', 2), async (tap) => {
      await tap('Para cima')
      for (let i = 0; i < 4; i++) await tap('Para a direita')
      await tap('Para baixo')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('duas-pecas-um-quadrado', 2), async (tap) => {
      await tap('Peça verde')
      await tap('Casa 2, 2')
      await tap('Peça roxa')
      await tap('Girar a peça escolhida')
      await tap('Casa 3, 3')
    }),
  ).toMatchObject({ result: 'passed' })
  // A rodada de antes, com três peças.
  expect(
    await play(rodadaAntigaDaFaisca('b7.3'), async (tap) => {
      await tap('Peça verde')
      await tap('Casa 2, 2')
      await tap('Peça roxa')
      await tap('Girar a peça escolhida')
      await tap('Casa 4, 2')
      await tap('Peça amarela')
      await tap('Casa 3, 3')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('qual-cobrinha-e-maior', 2), async (tap) => {
      await tap('A cobrinha laranja é maior')
      for (let i = 0; i < 5; i++) await tap('Levar a cobrinha verde para a parede')
      await tap('2')
    }),
  ).toMatchObject({ result: 'passed' })
})

test('histórias: sequência, pistas e sorteio só com toques', async () => {
  expect(
    await play(round('o-que-vem-primeiro', 0), async (tap) => {
      for (const [slot, name] of ['manhã', 'meio-dia', 'tarde', 'noite'].entries()) {
        await tap(name)
        await tap(`Casinha ${slot + 1}, vazia`)
      }
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('o-que-vem-primeiro', 1), async (tap) => {
      for (const [slot, name] of ['ovinhos', 'lagarta', 'casulo', 'borboleta'].entries()) {
        await tap(name)
        await tap(`Casinha ${slot + 1}, vazia`)
      }
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('quem-e-o-monstrinho', 2), async (tap) => {
      for (const monster of [1, 2, 3, 4, 6]) await tap(`Monstrinho ${monster}:`)
      await tap('Ele tem boca.')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('o-que-vai-sair-do-saquinho', 2), async (tap) => {
      for (let i = 0; i < 3; i++) await tap('Lua no saquinho')
      for (let i = 0; i < 3; i++) await tap('Sortear')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('o-que-vai-sair-do-saquinho', 0), async (tap) => {
      await tap('Com certeza')
      await tap('Não tem como')
      for (let i = 0; i < 3; i++) await tap('Sortear')
    }),
  ).toMatchObject({ result: 'passed' })
})

test('desenho e cubos: rodinhas e pares por toque, e contar os cubinhos', async () => {
  expect(
    await play(rodadaAntigaDaFaisca('b12.2'), async (tap) => {
      for (const group of [
        [0, 1, 2],
        [3, 4, 5],
      ]) {
        for (const star of group) await tap('estrela', star)
        await tap('Fazer uma rodinha')
      }
      await tap('Conferir')
      await tap('1')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round('mostre-do-seu-jeito', 2), async (tap) => {
      for (let pair = 0; pair < 4; pair++) {
        await tap('gatinho', pair)
        await tap('peixinho', pair)
      }
      await tap('Tem mais gatinhos')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(await play(round('quantos-cubinhos', 2), (tap) => tap('7'))).toMatchObject({
    result: 'passed',
  })
})

test('pergunta com três cartas: as erradas ensinam e a certa passa, só com toques', async () => {
  const daVez = [
    ...FAISCA_BASICO_ACTIVITIES,
    ...FAISCA_INTERMEDIARIO_ACTIVITIES,
    ...FAISCA_AVANCADO_ACTIVITIES,
    ...FAISCA_FINANCAS_BASICO_ACTIVITIES,
  ].flatMap(({ slug, rounds }) =>
    rounds.flatMap((item, i) =>
      item.config.mechanic === 'pergunta' && item.solution.mechanic === 'pergunta'
        ? [
            {
              nome: `${slug} ${i + 1}`,
              item,
              cartas: item.config.cartas,
              solution: item.solution,
            },
          ]
        : [],
    ),
  )
  expect(daVez).toHaveLength(10)
  for (const { nome, item, cartas, solution } of daVez)
    for (const [i, { fala }] of cartas.entries()) {
      const resultado = await play(item, (tap) => tap(fala))
      expect(resultado.result, `${nome}: ${fala}`).toBe(i === solution.certa ? 'passed' : 'not_yet')
      expect(resultado.feedback, nome).toBe(solution.porques[i] || solution.explanation)
    }
})

test('exemplo do Mercadinho mexe no tabuleiro sem alterar a cesta da criança', async () => {
  const { PLANOS_FINANCEIROS } = await import(
    '@sistemazero/core/activity-games/catalog-planejamento'
  )
  const round = PLANOS_FINANCEIROS[0]?.rounds[0]
  if (!round) throw Error('Mercadinho')
  const { config } = round
  let state = createFaiscaGameState(config)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  function render() {
    root.render(
      <FaiscaGameFields
        id="feira"
        config={config}
        state={state}
        disabled={false}
        marks={new Set()}
        onChange={(next) => {
          state = next
          render()
        }}
        onSay={() => undefined}
      />,
    )
  }
  async function tap(text: string) {
    const button = [...container.querySelectorAll('button')].find(
      (b) => b.getAttribute('aria-label') === text || b.textContent?.includes(text),
    )
    if (!button) throw Error(`Botão ausente ${text}`)
    await act(async () => button.click())
  }
  await act(async () => render())
  try {
    await tap('Banana')
    const original = JSON.stringify(state)
    await tap('Ver como')
    const balance = () => container.querySelector('[data-saldo]')?.getAttribute('data-saldo')
    expect(balance()).toBe('4')
    await tap('Passo seguinte')
    expect(balance()).toBe('3')
    expect(container.querySelector('[aria-label="Devolver Maçã"]')).toBeTruthy()
    await tap('Passo seguinte')
    expect(balance()).toBe('4')
    expect(container.querySelector('[aria-label="Devolver Maçã"]')).toBeNull()
    await tap('Voltar ao jogo')
    expect(JSON.stringify(state)).toBe(original)
    await tap('Sorvete')
    expect(evaluateFaiscaGame(config, round.solution, state).result).toBe('passed')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

test('a demonstração do Avançado tira e devolve a maçã com as fichas', async () => {
  const { DemoDecisao } = await import('../../src/components/activity-library/games/decisao-stage')
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(<DemoDecisao config={{ mechanic: 'decisoes', game: 1, round: 1 }} />),
  )
  async function next() {
    const button = container.querySelector<HTMLButtonElement>('[aria-label="Passo seguinte"]')
    if (!button) throw Error('Passo seguinte')
    await act(async () => button.click())
  }
  const check = (value: number, items: number) => {
    expect(container.querySelector('.cash .amt')?.textContent?.trim()).toBe(String(value))
    expect(container.querySelectorAll('.bucket [data-art="apple"]')).toHaveLength(items)
    expect(container.querySelectorAll('.food [data-art="apple"]')).toHaveLength(1 - items)
  }
  try {
    check(5, 0)
    await next()
    check(2, 1)
    await next()
    check(5, 0)
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
