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

for (let aula = 1; aula <= 9; aula++) {
  test('Faísca · computação · duas cenas da aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/faisca/computacao/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_computacao' || solution?.mechanic !== 'aula_computacao')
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
      try {
        const passo = async (ms = 710) => {
          await act(async () => {
            await Bun.sleep(ms)
          })
        }
        const plano = solution.planos[0]!
        if (config.depois) {
          await toque('.pc-opcoes button', plano[0])
          expect(marks.has('etapa-2')).toBe(true)
          expect(el.querySelectorAll('.pc-contagem [data-ok=true]')).toHaveLength(1)
          if (config.cena === 'selo')
            expect(el.querySelectorAll('.pc-caixa[data-trocou=true]')).toHaveLength(2)
          await toque('.pc-opcoes button', plano[1])
          expect(el.querySelectorAll('.pc-contagem [data-ok=true]')).toHaveLength(2)
        } else {
          if (config.cena === 'jardim') {
            const vazio = JSON.stringify(state)
            await toque('.pc-acoes button')
            await passo(920)
            expect(el.querySelector('.pc-casa')?.getAttribute('aria-label')).toContain('Flor')
            await passo(1500)
            expect(el.querySelector('.pc-casa span')).toBeNull()
            expect(JSON.stringify(state)).toBe(vazio)
            expect(results).toHaveLength(0)
            await toque('.pc-acoes button')
          }
          if (config.cena === 'pedra' || config.cena === 'desvio') {
            await toque('.pc-testar')
            await passo()
            expect(el.querySelector('[data-parou=true]')).not.toBeNull()
            expect(el.querySelectorAll('[data-erro=true]')).toHaveLength(1)
            for (let i = 0; i < plano.length; i++) await toque('.pc-casa', i)
          }
          for (const v of plano) await toque('.pc-peca', v)
          if (config.cena === 'jardim') {
            const completo = JSON.stringify(state)
            await toque('.pc-casa', 0)
            await toque('.pc-acoes button')
            expect(JSON.stringify(state)).toBe(completo)
          }
          await toque('.pc-testar')
          for (let i = 0; i < plano.length; i++) await passo()
        }
        expect(results.at(-1)).toBe('passed')
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  }, 20000)
}
