import { afterEach, expect, test } from 'bun:test'
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { useVizinhas } from '../../src/components/kids/bibliotecas/vizinhas'

const original = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = original
})

test('a espera do quadro pode remontar sem pedir atalhos e a saída cancela a leitura', async () => {
  const pedidos: { url: string; signal?: AbortSignal | null }[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(input), signal: init?.signal })
      return Response.json({ niveis: [], final: null })
    },
    { preconnect: original.preconnect },
  )
  const abrir = () =>
    renderHook<ReturnType<typeof useVizinhas>, string | null>(useVizinhas, { initialProps: null })
  abrir().unmount()
  const mapa = abrir()
  expect(pedidos).toHaveLength(0)
  const id = '11111111-1111-4111-8111-111111111111'
  mapa.rerender('22222222-2222-4222-8222-222222222222')
  mapa.rerender(id)
  mapa.rerender(id)
  expect(pedidos).toHaveLength(0)
  await waitFor(() => expect(pedidos).toHaveLength(1))
  expect(pedidos.map((p) => p.url)).toEqual([`/api/bibliotecas/vizinhas/${id}`])
  mapa.unmount()
  expect(pedidos[0]?.signal?.aborted).toBe(true)
})

test('aba oculta só consulta os níveis ao voltar, uma vez e apenas no mapa atual', async () => {
  const pedidos: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      pedidos.push(String(input))
      return Response.json({ niveis: [], final: null })
    },
    { preconnect: original.preconnect },
  )
  let oculta = true
  const anterior = Object.getOwnPropertyDescriptor(document, 'hidden')
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
  try {
    const id = '11111111-1111-4111-8111-111111111111'
    const fechado = renderHook(() => useVizinhas('22222222-2222-4222-8222-222222222222'))
    renderHook(() => useVizinhas(id))
    await new Promise((resolve) => setTimeout(resolve, 410))
    fechado.unmount()
    expect(pedidos).toHaveLength(0)
    oculta = false
    document.dispatchEvent(new Event('visibilitychange'))
    document.dispatchEvent(new Event('visibilitychange'))
    await waitFor(() => expect(pedidos).toEqual([`/api/bibliotecas/vizinhas/${id}`]))
  } finally {
    if (anterior) Object.defineProperty(document, 'hidden', anterior)
    else Reflect.deleteProperty(document, 'hidden')
  }
})
