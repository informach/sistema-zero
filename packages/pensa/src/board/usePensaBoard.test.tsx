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
test('páginas são solicitadas por ação, serializadas e repetição de cursor não apaga o acervo', async () => {
  const first = {
    id: crypto.randomUUID(),
    title: 'Primeiro',
    revision: 1,
    updatedAt: '2027-01-01T00:00:00.000Z',
  }
  const second = { ...first, id: crypto.randomUUID(), title: 'Segundo' }
  const cursor = { id: first.id, updatedAt: '2027-01-01T00:00:00.000123Z' }
  const calls: string[] = []
  let complete: ((value: unknown) => void) | undefined
  const transport: PensaTransport = {
    async request<T>(path: string) {
      calls.push(path)
      if (calls.length === 1) return { items: [first], nextCursor: cursor } as T
      return (await new Promise<unknown>((resolve) => {
        complete = resolve
      })) as T
    },
  }
  const { result } = renderHook(() => usePensaBoard(transport, true, null, false, true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(calls).toEqual(['/boards?page=1&limit=24'])
  let pending: Promise<void> | undefined
  act(() => {
    pending = result.current.loadMore()
  })
  await act(async () => {
    await result.current.loadMore()
  })
  expect(calls).toHaveLength(2)
  await act(async () => {
    complete!({ items: [second], nextCursor: cursor })
    await pending
  })
  expect(result.current.items).toEqual([first])
  expect(result.current.error).not.toBeNull()
  act(() => {
    pending = result.current.loadMore()
  })
  await act(async () => {
    complete!({ items: [second], nextCursor: null })
    await pending
  })
  expect(result.current.items.map((item) => item.id)).toEqual([first.id, second.id])
  expect(result.current.nextCursor).toBeNull()
  expect(result.current.error).toBeNull()
  expect(calls[2]).toBe(calls[1])
})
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
