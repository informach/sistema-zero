import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { AgeBand } from '@sistemazero/core/age-bands'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { DiarioDoComputador } = await import('../../src/components/simulador/diario')

const abertos: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const fechar of abertos.splice(0)) await fechar()
  localStorage.clear()
})

async function abrirDiario(guardado: string, faixa: AgeBand = 'inventor') {
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  await act(async () => root.render(<DiarioDoComputador guardado={guardado} faixa={faixa} />))
  const fechar = async () => {
    await act(async () => root.unmount())
    el.remove()
  }
  abertos.push(fechar)
  await act(async () => el.querySelector('button')?.click())
  return fechar
}
const campos = () => [...document.querySelectorAll('textarea')]
const escrever = (campo: HTMLTextAreaElement | undefined, texto: string) =>
  act(async () => {
    const valor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')
    valor?.set?.call(campo, texto)
    campo?.dispatchEvent(new Event('input', { bubbles: true }))
  })

test('o que a pessoa escreve volta quando ela abre a missão de novo', async () => {
  const fechar = await abrirDiario('tentativa:etapa-1')
  expect(campos()).toHaveLength(2)
  await escrever(campos()[0], 'O mais quadrado ganha.')
  await escrever(campos()[1], 'Ganhou: 42 contra 40.')
  await fechar()
  await abrirDiario('tentativa:etapa-1')
  expect(campos().map((c) => c.value)).toEqual(['O mais quadrado ganha.', 'Ganhou: 42 contra 40.'])
})

test('cada etapa tem o seu Diário', async () => {
  const fechar = await abrirDiario('tentativa:etapa-1')
  await escrever(campos()[0], 'Só desta etapa.')
  await fechar()
  await abrirDiario('tentativa:etapa-2')
  expect(campos().map((c) => c.value)).toEqual(['', ''])
})

test('um Diário estragado no aparelho abre vazio, sem derrubar a missão', async () => {
  localStorage.setItem('sz-diario-do-computador:torto', '{"acho": 3')
  const fechar = await abrirDiario('torto')
  expect(campos().map((c) => c.value)).toEqual(['', ''])
  await fechar()
  localStorage.setItem('sz-diario-do-computador:nulo', 'null')
  await abrirDiario('nulo')
  expect(campos().map((c) => c.value)).toEqual(['', ''])
})

test('do Arquiteto em diante, o Diário fala em hipótese', async () => {
  await abrirDiario('a', 'arquiteto')
  expect(document.body.textContent).toContain('Qual é a sua hipótese?')
})
