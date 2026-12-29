import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { SimConfig, SimPlay } from '@sistemazero/core/activity-games/simulador'
import MesaVirtual from '../../src/components/simulador'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act, useState } = await import('react')
const { createRoot } = await import('react-dom/client')

async function abrir(n: number) {
  const doc = JSON.parse(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../../docs/aulas-interativas/inventor/simuladores/cursos/computacao/aula-${n}.manifesto.json`,
      ),
      'utf8',
    ),
  )
  const config: SimConfig = doc.blocks[2].content.activity.momentos[2].interaction.config
  const div = document.createElement('div')
  document.body.append(div)
  const root = createRoot(div)
  function App() {
    const [play, setPlay] = useState<SimPlay>({ mechanic: 'simulador', id: config.id, steps: [] })
    return (
      <MesaVirtual
        config={config}
        play={play}
        disabled={false}
        marks={new Set()}
        onPlay={setPlay}
        onSay={() => {}}
      />
    )
  }
  await act(async () => root.render(<App />))
  function clicar(nome: string) {
    const btn = Array.from(div.querySelectorAll('button')).find(
      (x) => x.textContent?.trim() === nome,
    )
    if (!btn) throw Error(`Sem botão ${nome}`)
    act(() => btn.click())
  }
  function selecionar(nome: string, valor: string) {
    const sel = Array.from(div.querySelectorAll('label'))
      .find((x) => x.textContent?.includes(nome))
      ?.querySelector('select')
    if (!sel) throw Error(`Sem controle ${nome}`)
    act(() => {
      sel.value = valor
      sel.dispatchEvent(new Event('change', { bubbles: true }))
    })
  }
  function fechar() {
    act(() => root.unmount())
    div.remove()
  }
  return { div, clicar, selecionar, fechar }
}

test('editar, executar, acompanhar os passos e excluir sem deixar setas perdidas', async () => {
  const { div, clicar, selecionar, fechar } = await abrir(6)
  clicar('Adicionar bloco')
  selecionar('Bloco 1', 'multiplicar')
  const numero = div.querySelector<HTMLInputElement>('input[type=number]')!
  act(() => {
    numero.focus()
    numero.value = '2'
    numero.blur()
  })
  clicar('Adicionar bloco')
  const segundo = div.querySelector<HTMLInputElement>('input[type=number]')!
  act(() => {
    segundo.focus()
    segundo.value = '3'
    segundo.blur()
  })
  clicar('Um passo')
  expect(div.querySelector('output')?.textContent).toContain('1 → 2')
  clicar('Um passo')
  expect(div.querySelector('output')?.textContent).toContain('Resultado 5')
  selecionar('Entrada', '1')
  clicar('Rodar')
  expect(div.querySelector('output')?.textContent).toContain('Resultado 11')
  clicar('Remover 2')
  clicar('Rodar')
  expect(div.querySelector('output')?.textContent).toContain('Resultado 8')
  fechar()
})
test('o gravador fictício registra a hipótese e mostra a permissão em uso', async () => {
  const { div, clicar, selecionar, fechar } = await abrir(10)
  selecionar('Seu palpite', 'Ainda vou descobrir')
  clicar('Aplicar e testar')
  expect(div.textContent).toContain('Gravação simulada bloqueada')
  selecionar('Microfone', '1')
  clicar('Aplicar e testar')
  expect(div.textContent).toContain('Aviso gravado')
  selecionar('Aplicativo', '1')
  clicar('Aplicar e testar')
  expect(div.textContent).toContain('Microfone sem uso')
  expect(div.textContent).toContain('Minha hipótese inicial')
  fechar()
})
