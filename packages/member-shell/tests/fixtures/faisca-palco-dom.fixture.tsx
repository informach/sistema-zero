import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I2_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i2'
import { EXPLORADOR_V1_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v1'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { publicInteractiveBlock } from '@sistemazero/core/learning'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { FaiscaGameStage } from '../../src/components/activity-library/games/faisca-game-stage'
import { InteractiveLessonBlock } from '../../src/components/learning-activity'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function rodada(
  lista: readonly { number: number; rounds: readonly FaiscaCatalogRound[] }[],
  jogo: number,
  numero: number,
): FaiscaCatalogRound {
  const item = lista.find(({ number }) => number === jogo)?.rounds[numero - 1]
  if (!item) throw new Error(`Rodada ausente: ${jogo}.${numero}`)
  return item
}

/** O palco inteiro, conferindo como o servidor: mudar o jogo ou pedir a dica apaga o resultado. */
async function palco(item: FaiscaCatalogRound) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let result: ActivityInteractionView | undefined
  let dicas = 0
  let conferidas = 0
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const conferir = (next: ActivityFaiscaGameState) => {
    state = next
    conferidas += 1
    result = {
      ...evaluateFaiscaGame(item.config, item.solution, next),
      recordedAt: `2026-12-25T10:00:${String(conferidas).padStart(2, '0')}.000Z`,
    } as ActivityInteractionView
    render()
  }
  function render() {
    root.render(
      <FaiscaGameStage
        stepId="etapa"
        prompt={item.prompt}
        hints={item.hints}
        config={item.config}
        state={state}
        result={result}
        disabled={false}
        readOnly={false}
        canCheck
        delayed={false}
        hintCount={dicas}
        onHint={() => {
          dicas += 1
          result = undefined
          render()
        }}
        onChange={(next) => {
          state = next
          result = undefined
          render()
        }}
        onReset={() => undefined}
        onCheck={() => conferir(state)}
        onDecide={conferir}
      />,
    )
  }
  await act(async () => render())
  const recado = () => container.querySelector<HTMLElement>('.fg-balloon [role="status"]')
  return {
    tocar: async (nome: string) => {
      const botao = [...container.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
        (b.getAttribute('aria-label') ?? b.textContent?.trim() ?? '').startsWith(nome),
      )
      if (!botao) throw new Error(`Botão ausente: ${nome}`)
      await act(async () => botao.click())
    },
    esperar: (ms: number) =>
      act(async () => {
        await new Promise((pronto) => setTimeout(pronto, ms))
      }),
    pergunta: () => container.querySelector('.fg-balloon p')?.textContent ?? '',
    feita: () => container.querySelector('.fg-balloon small')?.textContent ?? null,
    recado: () => recado()?.textContent ?? '',
    resposta: () => recado()?.getAttribute('data-resposta') ?? null,
    conferidas: () => conferidas,
    fechar: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('cartão: a pergunta nunca sai, e a mesma resposta errada de novo traz outro recado', async () => {
  const item = rodada(EXPLORADOR_V1_ACTIVITIES, 1, 3)
  const card = item.solution.card
  if (!card) throw new Error('A rodada 1.3 é um cartão.')
  const errada = 'ABCDE'[card.answer === 0 ? 1 : 0] ?? ''
  const jogo = await palco(item)
  const pergunta = jogo.pergunta()
  expect(jogo.resposta()).toBeNull()
  await jogo.tocar(`${errada}: `)
  const primeiro = jogo.recado()
  expect(jogo.resposta()).toBe('quase')
  expect(jogo.pergunta()).toBe(pergunta)
  // O toque duplo não confere de novo: o recado fica até dar tempo de ler.
  await jogo.tocar(`${errada}: `)
  expect(jogo.conferidas()).toBe(1)
  expect(jogo.recado()).toBe(primeiro)
  await jogo.tocar('Dica')
  expect(jogo.resposta()).toBe('dica')
  expect(jogo.pergunta()).toBe(pergunta)
  // Depois da dica, a mesma carta confere outra vez e não repete a frase.
  await jogo.tocar(`${errada}: `)
  expect(jogo.conferidas()).toBe(2)
  expect(jogo.resposta()).toBe('quase')
  expect(jogo.recado()).not.toBe('')
  expect(jogo.recado()).not.toBe(primeiro)
  await jogo.esperar(1250)
  await jogo.tocar(`${errada}: `)
  expect(jogo.conferidas()).toBe(3)
  await jogo.tocar(`${'ABCDE'[card.answer]}: `)
  expect(jogo.resposta()).toBe('certa')
  expect(jogo.pergunta()).toBe(pergunta)
  await jogo.fechar()
})

test('a fala verdadeira: “Está certo” é avanço, e a dica não fecha a segunda parte', async () => {
  const jogo = await palco(rodada(EXPLORADOR_I2_ACTIVITIES, 5, 2))
  const pergunta = jogo.pergunta()
  expect(jogo.feita()).toBeNull()
  await jogo.tocar('Está certo')
  expect(jogo.resposta()).toBe('certa')
  expect(jogo.recado()).toBe('Isso! Agora mostre: conte do 37 até o 50 com as moedas.')
  expect(jogo.feita()).toContain('está certo')
  const segunda = jogo.pergunta()
  expect(segunda).not.toBe(pergunta)
  await jogo.tocar('Dica')
  expect(jogo.resposta()).toBe('dica')
  expect(jogo.pergunta()).toBe(segunda)
  await jogo.fechar()
})

test('o porquê: a pergunta dele vai para o balão, com a parte feita marcada', async () => {
  const jogo = await palco(rodada(EXPLORADOR_V1_ACTIVITIES, 1, 2))
  await jogo.tocar('Não vale')
  expect(jogo.feita()).toContain('✓')
  expect(jogo.pergunta()).not.toContain('Vale sempre?')
  await jogo.fechar()
})

test('a Digitação retoma o teclado após Rever e Dica, e a dica mora no cartão, fora do pé da aula', async () => {
  const aula = JSON.parse(
    readFileSync(
      new URL(
        '../../../../docs/aulas-interativas/construtor/digitacao/nativo/aula-1.manifesto.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  const conteudo = aula.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  try {
    await act(async () =>
      root.render(
        <PecasDoKids>
          <div className="sz-lesson-sections">
            <InteractiveLessonBlock
              previewContent={conteudo}
              block={{
                id: 'digitar',
                blockRevision: 'r1',
                kind: 'interactive',
                sortOrder: 0,
                content: publicInteractiveBlock(conteudo),
              }}
            />
            <div className="sz-lesson-nav-inner" />
          </div>
        </PecasDoKids>,
      ),
    )
    await act(async () => {
      await import('../../src/components/simulador')
    })
    const treino = el.querySelector('[data-treino-da-aula]')
    expect(treino).not.toBeNull()
    for (const nome of ['Rever', 'Dica']) {
      const botao = [...el.querySelectorAll('button')].find(
        (b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === nome,
      )
      if (!botao) throw new Error(`Faltou o botão ${nome}`)
      if (nome === 'Dica') expect(botao.closest('.sz-lesson-nav-inner') === null).toBe(true)
      for (let vez = 0; vez < 2; vez++) {
        botao.focus()
        await act(async () => botao.click())
        expect(document.activeElement).toBe(treino)
      }
    }
  } finally {
    await act(async () => root.unmount())
    el.remove()
  }
})
