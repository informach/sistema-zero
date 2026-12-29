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
for (const faixa of [
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]) {
  for (
    let aula = 1;
    aula <=
    (faixa === 'explorador'
      ? 19
      : ['arquiteto', 'visionario', 'realizador'].includes(faixa)
        ? 14
        : 13);
    aula++
  ) {
    test(`${faixa} · dois quadros financeiros por toque na aula ${aula}`, async () => {
      const file =
        import.meta.dir +
        '/../../../../docs/aulas-interativas/' +
        faixa +
        '/educacao-financeira/nativo/aula-' +
        aula +
        '.manifesto.json'
      const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
      if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
      for (const momento of bloco.activity.momentos) {
        const { config, solution } = momento.interaction
        if (
          !solution ||
          config.mechanic !== (faixa === 'explorador' ? 'aula_exp_financas' : 'aula_ct_financas')
        )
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
          if (config.mechanic === 'aula_ct_financas' && solution.mechanic === 'aula_ct_financas') {
            if (config.previsao) {
              expect(el.querySelector('.ct-confirmar')).toBeNull()
              // A pergunta fica junto das opções; o exemplo resolvido só abre depois da previsão.
              expect(el.querySelector('.ct-hipotese strong')?.textContent).toBe(
                config.previsao.pergunta,
              )
              expect(el.querySelector('.ct-exemplo') === null).toBe(true)
              await toque('.ct-hipotese button', Number(!solution.previsao))
              expect(el.querySelector('.ct-registro strong')?.textContent).toBe(
                config.previsao?.opcoes[Number(!solution.previsao)],
              )
            }
            if (faixa === 'realizador') {
              expect(el.querySelector('.ct-exemplo p')?.textContent).toBe(config.apoio!)
              expect(el.querySelector('.ct-recursos details')?.hasAttribute('open')).toBe(false)
            }
            expect(el.querySelector('.ct-escolhas')).toBeNull()
            expect(el.querySelector<HTMLButtonElement>('.ct-confirmar')?.disabled).toBe(true)
            const escolha = solution.inicio[0]!
            if (config.painel.tipo === 'extrato') {
              await toque('.ct-recibos button')
              await toque('.ct-recibos button')
              for (const i of escolha) await toque('.ct-recibos button', i)
            } else {
              await toque('.ct-itens button')
              await toque('.ct-alvos button')
              await toque('.ct-alvos button')
              for (const [destino, i] of escolha.entries()) {
                await toque('.ct-itens button', i)
                await toque('.ct-alvos button', destino)
              }
            }
            expect(results).toEqual([])
            await toque('.ct-confirmar')
            if (config.previsao) {
              expect([...marks]).toContain('previsao-diferente')
              expect(el.querySelector('.ct-registro b')?.textContent).toContain(
                config.previsao!.opcoes[solution.previsao!]!,
              )
            } else expect([...marks]).toEqual(['etapa-2'])
            if (config.revisao && 'opcoes' in config.revisao) {
              expect(el.querySelector('.ct-escolhas')).toBeNull()
              await toque('.ct-alternativas button', Number(!solution.revisao))
              expect([...marks]).toContain('ajustar')
              await toque('.ct-alternativas button', solution.revisao!)
              expect([...marks]).toContain('revisada')
              expect(el.querySelector('.ct-revisao b')?.textContent).toContain(
                config.revisao.opcoes[solution.revisao!]!,
              )
            } else if (config.revisao && 'unidade' in config.revisao) {
              expect(el.querySelector('.ct-escolhas')).toBeNull()
              expect(el.querySelector<HTMLButtonElement>('.ct-resultado button')?.disabled).toBe(
                true,
              )
              const teclas = [...el.querySelectorAll('[data-calculadora] button')].map(
                (b) => b.textContent,
              )
              const digitar = async (valor: string) => {
                await act(async () => {
                  el.querySelector<HTMLDetailsElement>('.ct-calculo details')!.open = true
                })
                for (const tecla of 'C' + valor + '=')
                  await toque('[data-calculadora] button', teclas.indexOf(tecla))
                await toque('.ct-calculo details > button')
                expect(el.querySelector<HTMLInputElement>('.ct-resultado input')?.value).toBe(valor)
                await toque('.ct-resultado button')
              }
              if (config.revisao.unidade === 'sessões') {
                for (const tecla of '9,999=')
                  await toque('[data-calculadora] button', teclas.indexOf(tecla))
                expect(
                  el.querySelector<HTMLButtonElement>('.ct-calculo details > button')?.disabled,
                ).toBe(true)
              }
              await digitar('0')
              expect([...marks]).toContain('ajustar')
              await digitar(String(solution.revisao! / 100).replace('.', ','))
              expect([...marks]).toContain('revisada')
              expect(el.querySelector('.ct-resultado')).toBeNull()
            }
            await toque('.ct-escolhas button', Number(!solution.fim))
            expect([...marks]).toContain('ajustar')
            await toque('.ct-escolhas button', solution.fim)
          } else if (
            config.mechanic === 'aula_exp_financas' &&
            solution.mechanic === 'aula_exp_financas'
          ) {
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
          } else throw Error(file)
          expect(results).toEqual([
            ...Array(['arquiteto', 'visionario', 'realizador'].includes(faixa) ? 4 : 2).fill(
              'not_yet',
            ),
            'passed',
          ])
        } finally {
          await act(async () => root.unmount())
          el.remove()
        }
      }
    })
  }
}
