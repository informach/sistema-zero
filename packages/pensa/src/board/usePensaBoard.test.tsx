import { afterEach, describe, expect, test } from 'bun:test'
import {
  emptyPensaBoard,
  type PensaBoardSave,
  type PensaBoardView,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { PensaTransport } from '../core/types'
import { usePensaBoard } from './usePensaBoard'

afterEach(cleanup)
function fixture() {
  let head: PensaBoardView | null = null,
    fail = false
  const calls: PensaBoardSave[] = []
  const transport: PensaTransport = {
    async request<T>(path: string, init?: Parameters<PensaTransport['request']>[1]) {
      if (path === '/boards') return [] as T
      if (init?.method === 'PUT') {
        const input = structuredClone(init.body) as PensaBoardSave
        calls.push(input)
        if (fail) throw Error('offline')
        const conflict = head !== null && head.revision !== input.baseRevision
        head ??= {
          id: path.split('/').at(-1)!,
          revision: 0,
          updatedAt: new Date().toISOString(),
          document: emptyPensaBoard(),
        }
        if (!conflict) head = { ...head, revision: head.revision + 1, document: input.document }
        return { board: structuredClone(head), conflict } as T
      }
      return head as T
    },
  }
  return {
    transport,
    calls,
    setFail: (v: boolean) => {
      fail = v
    },
    external() {
      if (head)
        head = {
          ...head,
          revision: head.revision + 1,
          document: { ...head.document, title: 'Outra janela' },
        }
    },
  }
}
describe('gravação serializada do quadro', () => {
  test('a capa do aparelho vai junto do salvar, a MESMA na repetição', async () => {
    const f = fixture()
    let chamadas = 0
    const capa = async () => {
      chamadas++
      return 'data:image/webp;base64,AAAA'
    }
    const { result } = renderHook(() => usePensaBoard(f.transport, false, null, false, capa))
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    f.setFail(true)
    await act(() => result.current.save())
    f.setFail(false)
    await act(() => result.current.save())
    expect(f.calls.map((call) => call.cover)).toEqual([
      'data:image/webp;base64,AAAA',
      'data:image/webp;base64,AAAA',
    ])
    expect(chamadas).toBe(1)
  })
  test('cada edição rearma a gravação e a pausa confirma o documento mais recente', async () => {
    const f = fixture(),
      { result } = renderHook(() => usePensaBoard(f.transport, false))
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    await act(() => result.current.save())
    f.calls.length = 0
    for (let i = 0; i < 3; i++) {
      act(() =>
        result.current.change({
          ...result.current.board!.document,
          title: `Ideia ${i}`,
        }),
      )
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 300)))
    }
    expect(f.calls).toHaveLength(0)
    await waitFor(() => expect(result.current.dirty).toBe(false), { timeout: 2000 })
    expect(f.calls).toHaveLength(1)
    expect(f.calls[0]?.document.title).toBe('Ideia 2')
  })
  test('retém a mesma intenção em falha de rede e confirma só a resposta do servidor', async () => {
    const f = fixture(),
      { result } = renderHook(() => usePensaBoard(f.transport, false))
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    f.setFail(true)
    await act(() => result.current.save())
    expect(result.current.dirty).toBe(true)
    expect(result.current.error).not.toBeNull()
    const first = f.calls[0]
    f.setFail(false)
    await act(() => result.current.save())
    expect(f.calls[1]).toEqual(first)
    expect(result.current.dirty).toBe(false)
  })
  test('concorrência preserva a edição local até uma escolha explícita', async () => {
    const f = fixture(),
      { result } = renderHook(() => usePensaBoard(f.transport, false))
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    await act(() => result.current.save())
    const old = result.current.board!
    act(() => result.current.change({ ...old.document, nodes: [pensaBoardNode('text')] }))
    f.external()
    await act(() => result.current.save())
    expect(result.current.conflict?.document.title).toBe('Outra janela')
    expect(result.current.board?.document.nodes).toHaveLength(1)
    act(() => result.current.resolveConflict(true))
    await act(() => result.current.save())
    expect(result.current.board?.document.nodes).toHaveLength(1)
    expect(result.current.board?.revision).toBe(3)
  })
  test('suporte não cria nem grava; mudança de instância não recebe a resposta antiga', async () => {
    const f = fixture(),
      { result } = renderHook(() => usePensaBoard(f.transport, true))
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    await act(() => result.current.save())
    expect(result.current.board).toBeNull()
    expect(f.calls).toHaveLength(0)
  })
})

test('ao voltar a conexão, o Kids confirma uma vez a mesma edição pendente', async () => {
  const f = fixture()
  const anterior = Object.getOwnPropertyDescriptor(navigator, 'onLine')
  const rede = (value: boolean) =>
    Object.defineProperty(navigator, 'onLine', { configurable: true, value })
  try {
    const { result } = renderHook(() =>
      usePensaBoard(f.transport, false, null, false, undefined, true),
    )
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.create())
    rede(false)
    f.setFail(true)
    await act(() => result.current.save())
    expect(result.current.waitingForNetwork).toBe(true)
    expect(result.current.dirty).toBe(true)
    f.setFail(false)
    rede(true)
    await act(async () => {
      window.dispatchEvent(new Event('online'))
      window.dispatchEvent(new Event('online'))
    })
    await waitFor(() => expect(result.current.dirty).toBe(false))
    expect(result.current.waitingForNetwork).toBe(false)
    expect(f.calls).toHaveLength(2)
    expect(f.calls[1]).toEqual(f.calls[0])
  } finally {
    if (anterior) Object.defineProperty(navigator, 'onLine', anterior)
    else Reflect.deleteProperty(navigator, 'onLine')
  }
})
