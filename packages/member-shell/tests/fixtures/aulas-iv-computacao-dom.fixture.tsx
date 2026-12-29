import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

for (let aula = 1; aula <= 15; aula++) {
  test('Inventor · computação · duas cenas da aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/inventor/computacao/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_iv_computacao' || solution?.mechanic !== 'aula_iv_computacao')
        throw Error(file)
      const el = document.createElement('div')
      document.body.append(el)
      let root = createRoot(el)
      let state = createFaiscaGameState(config)
      let marks = new Set<string>()
      const results: string[] = []
      function render() {
        root.render(
          <FaiscaGameFields
            id="aula"
            config={config}
            state={state}
            disabled={false}
            marks={marks}
            onChange={(v) => {
              state = v
              marks.clear()
              render()
            }}
            onSay={() => {}}
            onDecide={(v) => {
              state = v
              const r = evaluateFaiscaGame(config, solution!, v)
              results.push(r.result)
              marks = new Set(r.result === 'passed' ? ['concluida'] : (r.marks ?? []))
              render()
            }}
          />,
        )
      }
      async function toque(selector: string, i = 0) {
        const b = el.querySelectorAll<HTMLButtonElement>(selector)[i]
        if (!b || b.disabled) throw Error(selector)
        await act(async () => b.click())
      }
      await act(async () => render())

      // O Ver exemplo mostra o plano da cena (config.exemplo), não o plano aceito.
      if (config.exemplo && !['trilha', 'pacotes', 'modulos'].includes(config.cena)) {
        await toque('.au-topo button')
        await toque('.au-ajuda button')
        for (const [i, v] of config.exemplo.slice(0, 1).entries())
          expect(
            el
              .querySelector('[data-grupo="' + i + '"][data-op="' + v + '"]')
              ?.getAttribute('aria-pressed'),
          ).toBe('true')
        await act(async () => root.unmount())
        root = createRoot(el)
        await act(async () => render())
      }

      try {
        const plano = solution.planos[0]!
        const fila = ['trilha', 'pacotes', 'modulos'].includes(config.cena)
        const escolher = (i: number) =>
          toque(
            fila
              ? '[data-peca="' + plano[i] + '"]'
              : '[data-grupo="' + i + '"][data-op="' + plano[i] + '"]',
          )
        for (const i of plano.keys()) await escolher(i)
        const antes = JSON.stringify(state)
        await toque('.au-acoes button')
        expect(JSON.stringify(state)).not.toBe(antes)
        await escolher(config.cena === 'depurar' ? 0 : plano.length - 1)
        expect(JSON.stringify(state)).toBe(antes)
        await toque('.au-testar')
        for (let i = 0; i < 8 && !results.length; i++)
          await act(async () => {
            await Bun.sleep(470)
          })
        expect(results.at(-1)).toBe('passed')
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  }, 20000)
}
