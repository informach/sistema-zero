import { afterEach, expect, test } from 'bun:test'
import { cleanup, renderHook } from '@testing-library/react'
import { useVizinhas } from '../../src/components/kids/bibliotecas/vizinhas'

const original = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = original
})

test('a espera do quadro pode remontar sem pedir atalhos e a saída cancela a leitura', () => {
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
  mapa.rerender(id)
  mapa.rerender(id)
  expect(pedidos.map((p) => p.url)).toEqual([`/api/bibliotecas/vizinhas/${id}`])
  mapa.unmount()
  expect(pedidos[0]?.signal?.aborted).toBe(true)
})
