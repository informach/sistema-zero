import { afterEach, expect, test } from 'bun:test'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useLayoutEffect, useRef } from 'react'
import { useTextoDaCrianca } from '../src/components/kids/texto-da-crianca'

afterEach(cleanup)
const campo = {
  viewerId: 'v',
  destino: { lessonId: 'aula-3', sectionId: null, kind: 'aprendi_suponho' as const },
  inicial: '',
  reserva: 'sz:aprendi:v:aula-3:suponho',
}

test('a primeira edição do campo não é apagada pela leitura do aparelho ou da conta', () => {
  const { result, rerender } = renderHook(
    ({ inicial }) => {
      const nota = useTextoDaCrianca({ ...campo, inicial })
      const primeiro = useRef(true)
      // A primeira entrada logo que o campo fica acessível, antes dos efeitos passivos.
      useLayoutEffect(() => {
        if (!primeiro.current) return
        primeiro.current = false
        nota.mudar('Primeira ideia')
      }, [nota])
      return nota
    },
    { initialProps: { inicial: '' } },
  )
  expect(result.current.texto).toBe('Primeira ideia')
  rerender({ inicial: 'Versão anterior' })
  expect(result.current.texto).toBe('Primeira ideia')
})

test('a resposta de Guardar não substitui o que a criança digitou depois do clique', async () => {
  const original = globalThis.fetch
  const pending = Promise.withResolvers<Response>()
  globalThis.fetch = (() => pending.promise) as unknown as typeof fetch
  try {
    const { result } = renderHook(() => useTextoDaCrianca(campo))
    act(() => result.current.mudar('Primeira ideia'))
    let tarefa: Promise<void> | undefined
    act(() => {
      tarefa = result.current.guardar()
    })
    act(() => result.current.mudar('Primeira ideia com mais detalhes'))
    await act(async () => {
      pending.resolve(
        Response.json({
          note: {
            kind: 'aprendi_suponho',
            sectionId: null,
            text: 'Primeira ideia',
            spoken: false,
            updatedAt: '2026-12-11T12:00:00.000Z',
          },
        }),
      )
      await tarefa
    })
    expect(result.current.texto).toBe('Primeira ideia com mais detalhes')
    expect(result.current.estado).toBe('livre')
  } finally {
    globalThis.fetch = original
  }
})

test('uma falha tardia mantém a reserva na aula original sem alterar a outra aula', async () => {
  const original = globalThis.fetch
  const pending = Promise.withResolvers<Response>()
  globalThis.fetch = (() => pending.promise) as unknown as typeof fetch
  try {
    const { result, rerender } = renderHook(
      ({ reserva }) => useTextoDaCrianca({ ...campo, reserva }),
      { initialProps: { reserva: campo.reserva } },
    )
    act(() => result.current.mudar('Texto da primeira aula'))
    let tarefa: Promise<void> | undefined
    act(() => {
      tarefa = result.current.guardar()
    })
    rerender({ reserva: 'sz:aprendi:v:aula-4:suponho' })
    act(() => result.current.mudar('Segunda aula'))
    await act(async () => {
      pending.reject(new Error('Sem rede'))
      await tarefa
    })
    expect(result.current.texto).toBe('Segunda aula')
    expect(result.current.estado).toBe('livre')
    expect(window.localStorage.getItem(campo.reserva)).toBe('Texto da primeira aula')
  } finally {
    globalThis.fetch = original
    window.localStorage.removeItem(campo.reserva)
  }
})
