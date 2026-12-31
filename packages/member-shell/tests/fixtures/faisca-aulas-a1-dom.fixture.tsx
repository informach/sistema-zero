import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { A1_AULAS } from '@sistemazero/core/activity-games/explorador/a1-aulas'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { type InteractiveBlock, publicInteractiveBlock } from '@sistemazero/core/learning'
import { evaluateLearningNoServidor } from '@sistemazero/core/learning/servidor'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import { InteractiveLessonBlock } from '../../src/components/learning-activity'
import {
  type LearningAttemptCommand,
  type LearningExecutionAdapter,
  LearningExecutionProvider,
} from '../../src/components/learning-execution-context'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = A1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let decided = 0
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={(next) => {
          state = next
          marks = new Set()
          render()
        }}
        onDecide={(next) => {
          decided++
          state = next
          marks = new Set()
          render()
        }}
        onSay={(text) => said.push(text)}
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
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, tap, said, check, close, state: () => state, decided: () => decided }
}

test('A01 M1: uma peça em cada lugar (tocar e tocar) e o toque no lugar vazio', async () => {
  const game = await mount(momento(1, 1))
  await game.tap('Peça 1')
  await game.tap('Lugar 1')
  expect(game.state().play).toMatchObject({ onde: [0, null, null] })
  await game.tap('Peça 2')
  await game.tap('Lugar 1')
  expect(game.said.at(-1)).toBe('Esse lugar já tem peça. Cada lugar recebe uma.')
  await game.tap('Peça 2')
  await game.tap('Lugar 2')
  await game.tap('Peça 3')
  await game.tap('Lugar 4')
  expect(game.said.at(-1)).toBe('Toque no lugar que ficou sem peça.')
  await game.tap('Lugar 2')
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['lugar-1'] })
  // O lugar tocado treme (o porquê no material).
  expect(game.container.querySelector('[aria-label^="Lugar 2"]')?.classList).toContain('fg-wrong')
  await game.tap('Lugar 3')
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A01 M2: contar tocando (de novo é recusado); as cartas têm bolinhas', async () => {
  const game = await mount(momento(1, 2))
  await game.tap('Peça', 0)
  await game.tap('Peça', 0)
  expect(game.said.at(-1)).toContain('Essa já foi contada!')
  for (const i of [1, 2, 3, 4]) await game.tap('Peça', i)
  expect(game.state().play).toMatchObject({ contadas: [0, 1, 2, 3, 4] })
  expect(game.said.at(-1)).toContain('Cinco! O último número diz quantas peças há.')
  await game.close()
})

test('A02 M1: as duas chegam, a carta 6 abre a etapa 2, duas saem e passa', async () => {
  const game = await mount(momento(2, 1))
  const conferirPedras = (noCarrinho: number, comDica = false) => {
    const pedras = game.container.querySelectorAll('button[aria-label^="Pedra "]')
    expect(pedras).toHaveLength(6)
    expect(game.container.querySelectorAll('[aria-label="Pedra no carrinho"]')).toHaveLength(
      noCarrinho,
    )
    for (const pedra of pedras) {
      const corpo = pedra.querySelector('svg path')
      expect(corpo?.getAttribute('fill')).toBe('#a9b4c8')
      if (!comDica) expect(corpo?.getAttribute('stroke')).toBe('#6b7891')
    }
  }
  conferirPedras(2)
  await game.tap('Pedra no lago')
  expect(game.said.at(-1)).toBe('Essa já estava no lago. Leve as do carrinho.')
  await game.tap('Pedra no carrinho')
  conferirPedras(1)
  await game.tap('Pedra no carrinho')
  conferirPedras(0)
  expect(game.said.at(-1)).toBe('Quantas pedras agora?')
  // As cartas mostram bolinhas (a Faísca não lê algarismos).
  expect(game.container.querySelectorAll('[aria-label="6"] .rounded-full')).toHaveLength(6)
  await game.tap('4')
  expect(await game.check()).toMatchObject({ marks: ['carta-4', 'novas'] })
  conferirPedras(0, true)
  await game.tap('6')
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['etapa-2'] })
  await game.tap('Pedra no lago', 0)
  expect(game.said.at(-1)).toBe('Saiu uma. Leve mais uma.')
  await game.tap('Pedra no lago', 0)
  conferirPedras(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A03 M2: marcar dois e passar é passar demais; devolver um iguala', async () => {
  const game = await mount(momento(3, 2))
  await game.tap('Morango, no prato da esquerda', 0)
  await game.tap('Morango, no prato da esquerda', 1)
  await game.tap('Prato da direita')
  expect(await game.check()).toMatchObject({
    feedback: 'Passou demais: um perde e o outro ganha. Devolva uma.',
  })
  await game.tap('Morango, no prato da direita', 0)
  await game.tap('Prato da esquerda')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A04 M1: toque é errado (os cartões piscam); palma e a parte que recomeça', async () => {
  const game = await mount(momento(4, 1))
  // A bandeja vem depois da fila: palma e toque da fila são os dois primeiros de cada nome.
  await game.tap('toque na mesa', 2)
  expect(await game.check()).toMatchObject({ marks: ['vazio', 'pisca'] })
  await game.tap('palma', 2)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('palma', 0)
  expect(game.said.at(-1)).toBe('E qual vem junto?')
  await game.tap('toque na mesa', 0)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

function aulaGravada() {
  const content: InteractiveBlock = {
    kind: 'interactive',
    title: 'Faça você',
    instructions: 'Primeiro como no vídeo, depois outro caso.',
    hints: [],
    required: true,
    activity: {
      type: 'faisca-game',
      momentos: [momento(1, 1), momento(1, 2)].map((m, i) => ({
        key: i ? 'outro-caso' : 'como-no-video',
        title: i ? 'Agora outro caso' : 'Como no vídeo',
        rever: m.rever,
        interaction: {
          version: 1,
          kind: 'faisca_game',
          prompt: m.prompt,
          hints: [...m.hints],
          config: m.config,
          solution: m.solution,
        },
      })),
    },
  }
  const block = {
    id: 'faca',
    kind: 'interactive',
    sortOrder: 0,
    blockRevision: 'r1',
    content: publicInteractiveBlock(content),
  }
  return { content, block }
}

function criarTela() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const tap = async (label: string) => {
    const button = [...container.querySelectorAll('button')].find((b) =>
      (b.getAttribute('aria-label') ?? b.textContent)?.startsWith(label),
    )
    if (!button) throw new Error(`Faltou ${label}: ${container.textContent?.slice(-295)}`)
    await act(async () => button.click())
  }
  return { container, root, tap }
}

test('Aula gravada: repete a conferência indisponível uma vez e permite tentar de novo sem refazer a jogada', async () => {
  const { content, block } = aulaGravada()
  const attempts: LearningAttemptCommand[] = []
  let saves = 0
  const adapter: LearningExecutionAdapter = {
    context: 'recorded',
    viewerId: 'qa',
    scopeId: 'qa-lesson',
    progress: [],
    saveProgress: async () => {
      saves++
      throw new Error('Rascunho duplicado')
    },
    attempt: async (blockId, input) => {
      attempts.push(input)
      if (attempts.length <= 2) throw { status: 503, code: 'LEARNING_IDENTITY_UNAVAILABLE' }
      if (attempts.length === 3) throw { status: 403, code: 'ACCESS_DENIED' }
      const result = evaluateLearningNoServidor(content, input.answers)
      const createdAt = new Date().toISOString()
      return {
        attempt: { ...input, blockId, result, createdAt },
        progress: {
          ...input,
          blockId,
          result,
          updatedAt: createdAt,
          attemptsCount: 1,
          positionSeconds: null,
        },
      }
    },
  }
  const { container, root, tap } = criarTela()
  const aguardar = async () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 440))
    })
  try {
    await act(async () =>
      root.render(
        <LearningExecutionProvider value={adapter}>
          <InteractiveLessonBlock block={block} />
        </LearningExecutionProvider>,
      ),
    )
    for (const i of [1, 2, 3]) {
      await tap(`Peça ${i}`)
      await tap(`Lugar ${i}`)
    }
    await tap('Lugar 4')
    await aguardar()
    expect(attempts).toHaveLength(2)
    await tap('Tentar salvar novamente')
    await aguardar()
    expect(attempts).toHaveLength(3)
    await act(async () => root.render(null))
    await act(async () =>
      root.render(
        <LearningExecutionProvider value={adapter}>
          <InteractiveLessonBlock block={block} />
        </LearningExecutionProvider>,
      ),
    )
    expect(attempts).toHaveLength(3)
    await tap('Tentar salvar novamente')
    expect(attempts).toHaveLength(4)
    expect(
      attempts.every(
        (a) =>
          a.id === attempts[0]?.id &&
          JSON.stringify(a.answers) === JSON.stringify(attempts[0]?.answers),
      ),
    ).toBe(true)
    expect(saves).toBe(0)
    expect(container.textContent).not.toContain('Tentar salvar novamente')
    expect(container.textContent).toContain('Agora outro caso')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

test('Rascunho lento só envia a última edição na fila e a falha antiga não suja a atual', async () => {
  const { block } = aulaGravada()
  const { container, root, tap } = criarTela()
  const liberar = Promise.withResolvers<void>()
  const enviadas: unknown[] = []
  const adapter: LearningExecutionAdapter = {
    context: 'recorded',
    viewerId: 'qa',
    scopeId: 'qa-fila',
    progress: [],
    saveProgress: async (blockId, input) => {
      enviadas.push(input.answers)
      if (enviadas.length === 1) {
        await liberar.promise
        throw { status: 503, code: 'LEARNING_IDENTITY_UNAVAILABLE' }
      }
      return {
        ...input,
        blockId,
        positionSeconds: null,
        attemptsCount: 0,
        updatedAt: new Date().toISOString(),
        result: null,
      }
    },
    attempt: async () => {
      throw new Error('Sem tentativa')
    },
  }
  const flush = () =>
    act(async () => {
      window.dispatchEvent(new Event('pagehide'))
    })
  try {
    await act(async () =>
      root.render(
        <LearningExecutionProvider value={adapter}>
          <InteractiveLessonBlock block={block} />
        </LearningExecutionProvider>,
      ),
    )
    for (const i of [1, 2, 3]) {
      await tap(`Peça ${i}`)
      await tap(`Lugar ${i}`)
      await flush()
    }
    expect(enviadas).toHaveLength(1)
    const ultima = JSON.parse(
      localStorage.getItem('sz:learning:qa:qa-fila:faca:r1') ?? '{}',
    ).answers
    expect(ultima).toBeDefined()
    expect(ultima).not.toEqual(enviadas[0])
    await act(async () => liberar.resolve())
    await flush()
    expect(enviadas).toHaveLength(2)
    expect(enviadas[1]).toEqual(ultima)
    expect(container.textContent).toContain('Respostas salvas.')
  } finally {
    liberar.resolve()
    await act(async () => root.unmount())
    container.remove()
    localStorage.removeItem('sz:learning:qa:qa-fila:faca:r1')
  }
})

test('Rascunho atual da aula repete uma indisponibilidade de identidade sem duplicar a tentativa', async () => {
  const { block } = aulaGravada()
  const { container, root, tap } = criarTela()
  const envios: unknown[] = []
  const adapter: LearningExecutionAdapter = {
    context: 'recorded',
    viewerId: 'qa',
    scopeId: 'qa-retomada',
    progress: [],
    saveProgress: async (blockId, input) => {
      envios.push(input)
      if (envios.length === 1) throw { status: 503, code: 'LEARNING_IDENTITY_UNAVAILABLE' }
      return {
        ...input,
        blockId,
        positionSeconds: null,
        attemptsCount: 0,
        updatedAt: new Date().toISOString(),
        result: null,
      }
    },
    attempt: async () => {
      throw new Error('Não houve entrega')
    },
  }
  try {
    await act(async () =>
      root.render(
        <LearningExecutionProvider value={adapter}>
          <InteractiveLessonBlock block={block} />
        </LearningExecutionProvider>,
      ),
    )
    await tap('Peça 1')
    await tap('Lugar 1')
    await act(async () => {
      window.dispatchEvent(new Event('pagehide'))
      await new Promise((resolve) => setTimeout(resolve, 450))
    })
    expect(envios).toHaveLength(2)
    expect(envios[1]).toEqual(envios[0])
    expect(container.textContent).toContain('Respostas salvas.')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    localStorage.removeItem('sz:learning:qa:qa-retomada:faca:r1')
  }
})
