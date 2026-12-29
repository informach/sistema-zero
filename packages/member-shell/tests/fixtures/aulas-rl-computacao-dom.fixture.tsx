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
  test('Realizador · computação · duas cenas da aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/realizador/computacao/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_rl_computacao' || solution?.mechanic !== 'aula_rl_computacao')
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
        // O "Ver exemplo" monta o plano da cena e para antes do teste: nada é avaliado e a
        // montagem do estudante volta como estava.
        const inicio = JSON.stringify(state)
        await toque('.ea-cab button')
        await toque('.ea-ajuda button')
        for (let i = 0; i < 12 && el.querySelector('.ea-play'); i++)
          await toque('.ea-play button', 1)
        expect(el.querySelector('.ea-play') === null).toBe(true)
        expect(results).toHaveLength(0)
        expect(JSON.stringify(state)).toBe(inicio)
        const plano = solution.planos[0]!
        const fila = ['sequencia', 'rede'].includes(config.cena)
        const escolher = (i: number) =>
          toque(
            fila
              ? '[data-peca="' + plano[i] + '"]'
              : '[data-grupo="' + i + '"][data-op="' + plano[i] + '"]',
          )
        for (const i of plano.keys()) await escolher(i)
        if (!fila) {
          // Avanço: com o começo certo e a última escolha recusada, a tela diz que o começo está
          // certo e marca as escolhas anteriores (o retorno do core é o `tente`).
          const k = plano.length - 1
          const recusada = config.grupos[k]!.opcoes.findIndex(
            (_, o) =>
              !solution.planos.some((p) => p.every((v, i) => (i === k ? v === o : v === plano[i]))),
          )
          if (recusada < 0) throw Error('Sem escolha recusada no último grupo')
          await toque('[data-grupo="' + k + '"][data-op="' + recusada + '"]')
          const feitos = results.length
          await toque('.ea-testar')
          await toque('.ea-play button', 0)
          for (let i = 0; i < 20 && results.length === feitos; i++)
            await toque('.ea-play button', 1)
          expect(results.at(-1)).toBe('not_yet')
          expect(el.querySelectorAll('[data-certo="true"]').length).toBe(k)
          expect(el.querySelector('.ea-status')?.textContent ?? '').toStartWith(
            'O começo está certo.',
          )
          await escolher(k)
          expect(el.querySelectorAll('[data-certo="true"]').length).toBe(0)
        }
        const antes = JSON.stringify(state)
        await toque('.ea-acoes button')
        expect(JSON.stringify(state)).not.toBe(antes)
        await escolher(plano.length - 1)
        expect(JSON.stringify(state)).toBe(antes)
        const testes = results.length
        await toque('.ea-testar')
        await toque('.ea-play button', 0)
        for (let i = 0; i < 20 && results.length === testes; i++) await toque('.ea-play button', 1)
        expect(results.at(-1)).toBe('passed')
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  }, 20000)
}
