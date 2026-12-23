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

for (let aula = 1; aula <= 14; aula++) {
  test('Construtor · computação · duas cenas da aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/construtor/computacao/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_ct_computacao' || solution?.mechanic !== 'aula_ct_computacao')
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
      if (config.exemplo && !['grade', 'lista', 'bits', 'som'].includes(config.cena)) {
        await toque('.mt-topo button')
        await toque('.mt-ajuda button')
        for (const [i, v] of config.exemplo.entries())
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
        switch (config.cena) {
          case 'grade':
            await toque('[data-casa="5"]')
            await toque('[data-casa="6"]')
            break
          case 'lista':
            await toque('[aria-label="Retirar Lanterna"]')
            expect(el.querySelectorAll('.mt-lista li')).toHaveLength(2)
            await toque('.mt-fita button', 1)
            await toque('[aria-label="Subir Rádio"]')
            await toque('[aria-label="Subir Rádio"]')
            break
          case 'bits':
            for (const i of [1, 3, 4, 5]) await toque('.mt-pixels button', i)
            break
          case 'som':
            for (const i of [1, 2, 3, 4]) await toque('[data-peca]', i)
            break
          default:
            for (const [grupo, i] of plano.entries())
              await toque('[data-grupo="' + grupo + '"][data-op="' + i + '"]')
        }
        const antes = JSON.stringify(state)
        await toque('.mt-comandos button')
        expect(JSON.stringify(state)).not.toBe(antes)
        switch (config.cena) {
          case 'grade':
            await toque('[data-casa="6"]')
            break
          case 'lista':
            await toque('[aria-label="Subir Rádio"]')
            break
          case 'bits':
            await toque('.mt-pixels button', 5)
            break
          case 'som':
            await toque('[data-peca]', 4)
            break
          default: {
            const ultimo = config.cena === 'reparo' ? 2 : plano.length - 1
            await toque('[data-grupo="' + ultimo + '"][data-op="' + plano[ultimo] + '"]')
          }
        }
        expect(JSON.stringify(state)).toBe(antes)
        await toque('.mt-testar')
        for (let i = 0; i < 15 && !results.length; i++) {
          const ms = config.cena === 'telas' ? 1220 : 555
          await act(async () => {
            await Bun.sleep(ms)
          })
        }
        expect(results.at(-1)).toBe('passed')
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  }, 20000)
}
