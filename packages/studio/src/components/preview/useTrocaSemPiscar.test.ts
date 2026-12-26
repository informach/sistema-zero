import { expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { TROCA_FOTO } from '../../preview/trocaSemPiscar'
import { useTrocaSemPiscar } from './useTrocaSemPiscar'

test('uma resposta atrasada do projeto anterior não libera a troca do atual', () => {
  const pedidos: number[] = []
  const iframe = {
    current: {
      contentWindow: { postMessage: ({ id }: { id: number }) => pedidos.push(id) },
    } as unknown as HTMLIFrameElement,
  }
  const { result, rerender, unmount } = renderHook(
    (id: string) => {
      const troca = useTrocaSemPiscar(iframe, id)
      return { esperando: troca.segurar(id, true), receber: troca.receber }
    },
    { initialProps: 'primeiro' },
  )
  try {
    expect(pedidos).toEqual([1])
    rerender('segundo')
    expect(pedidos).toEqual([1, 2])
    act(() => {
      result.current.receber({ type: TROCA_FOTO, id: 1, svg: '' })
    })
    expect(result.current.esperando).toBe(true)
    act(() => {
      result.current.receber({ type: TROCA_FOTO, id: 2, svg: '' })
    })
    expect(result.current.esperando).toBe(false)
  } finally {
    unmount()
  }
})

test('com o jogo parado a foto não vence: a troca do Rodar sai na hora', async () => {
  const pedidos: number[] = []
  const iframe = {
    current: {
      contentWindow: { postMessage: ({ id }: { id: number }) => pedidos.push(id) },
    } as unknown as HTMLIFrameElement,
  }
  const decode = HTMLImageElement.prototype.decode
  const agora = Date.now
  HTMLImageElement.prototype.decode = () => Promise.resolve()
  const { result, rerender, unmount } = renderHook(
    (documento: string | null) => {
      const troca = useTrocaSemPiscar(iframe, 'projeto')
      return { ...troca, esperando: documento !== null && troca.segurar(documento, true) }
    },
    { initialProps: null as string | null },
  )
  try {
    for (const [semPrazo, documento] of [
      [true, 'um'],
      [false, 'dois'],
    ] as const) {
      act(() => result.current.adiantar(semPrazo))
      const id = pedidos.at(-1)
      await act(async () => {
        result.current.receber({ type: TROCA_FOTO, id, svg: '<svg/>' })
      })
      const antes = pedidos.length
      Date.now = () => agora() + 60_000
      rerender(documento)
      expect(result.current.esperando).toBe(!semPrazo)
      expect(pedidos.length - antes).toBe(semPrazo ? 0 : 1)
      Date.now = agora
      rerender(null)
    }
  } finally {
    Date.now = agora
    HTMLImageElement.prototype.decode = decode
    unmount()
  }
})
