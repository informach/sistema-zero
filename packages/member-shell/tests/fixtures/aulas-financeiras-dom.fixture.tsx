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

// Verifica o contrato entre o quadro desenhado e o motor. Os resultados pedagógicos
// independentes da autoria ficam nos testes de aulas financeiras do core.
for (let aula = 1; aula <= 13; aula++) {
  test('Explorador · dois quadros financeiros por toque na aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/explorador/educacao-financeira/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_exp_financas' || solution?.mechanic !== 'aula_exp_financas')
        throw Error(file)
      const el = document.createElement('div')
      document.body.append(el)
      const root = createRoot(el)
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
              marks = new Set(r.marks ?? [])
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
      try {
        const t = config.painel
        const a = solution.inicio
        if (t.tipo === 'moedas') {
          await toque('[data-ficha="0"]')
          await toque('[data-fg-drop="1"] [data-ficha="0"]')
          expect(el.querySelectorAll('[data-fg-drop="0"] [data-ficha]').length).toBe(t.total)
          for (let i = 0; i < a[0]!; i++) await toque('[data-fg-drop="0"] [data-ficha]')
        } else if (t.tipo === 'pares') {
          for (const [i, d] of a.entries()) {
            await toque('.ex-cartoes button', i)
            await toque('.ex-lados button', d)
          }
        } else {
          expect(el.querySelector('.ex-opcoes')).toBeNull()
          for (let i = 1; i < t.colunas.length; i++) await toque('.ex-acao')
        }
        expect(results).toEqual([])
        if (t.tipo === 'quadro') await toque('.ex-opcoes button', a[0])
        else await toque('.ex-acao')
        expect([...marks]).toEqual(['etapa-2'])
        await toque('.ex-opcoes button', Number(!solution.fim))
        expect([...marks]).toContain('ajustar')
        await toque('.ex-opcoes button', solution.fim)
        expect(results).toEqual(['not_yet', 'not_yet', 'passed'])
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  })
}
