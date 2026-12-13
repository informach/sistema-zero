import { expect, test } from 'bun:test'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { ProximoPasso } from '../src/components/familia/learn/proximo-passo'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
const note = (text: string) =>
  Response.json({
    nextStep: {
      text,
      lessonId: '44444444-aaaa-4444-8444-444444444444',
      spoken: false,
      updatedAt: '2026-12-13T03:00:00.000Z',
    },
  })

/** Estado local do formulário; não reutiliza a autoridade de documento de outro teste. */
function unscopedDocument() {
  const metas = [
    ...document.querySelectorAll('meta[name="sz-session"], meta[name="sz-lesson-api"]'),
  ]
  for (const meta of metas) meta.remove()
  resetPageSessionIdForTests()
  return () => {
    document.head.append(...metas)
    resetPageSessionIdForTests()
  }
}

test('editar durante a gravação não reabre um segundo envio nem marca o novo texto como salvo', async () => {
  const original = globalThis.fetch
  const pending = deferred<Response>()
  const writes: string[] = []
  globalThis.fetch = async (_input, init) => {
    if (init?.method !== 'PUT') return Response.json({ nextStep: null })
    const text = JSON.parse(String(init.body)).text
    writes.push(text)
    return writes.length === 1 ? pending.promise : note(text)
  }
  const restoreScope = unscopedDocument()
  try {
    const view = render(
      <ProximoPasso
        courseSlug="curso"
        lessonId="44444444-aaaa-4444-8444-444444444444"
        viewerId={null}
        variant="fim"
      />,
    )
    const field = view.getByRole('textbox')
    const button = view.getByRole('button', { name: 'Guardar o próximo passo' })
    fireEvent.change(field, { target: { value: 'Primeira ideia' } })
    fireEvent.click(button)
    await waitFor(() => expect(writes.length).toBe(1))
    fireEvent.change(field, { target: { value: 'Ideia revisada' } })
    expect(button.hasAttribute('disabled')).toBe(true)
    fireEvent.click(button)
    expect(writes).toEqual(['Primeira ideia'])
    await act(async () => pending.resolve(note('Primeira ideia')))
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
    expect(view.queryByText('Anotado') === null).toBe(true)
    expect((field as HTMLTextAreaElement).value).toBe('Ideia revisada')
    fireEvent.click(button)
    await waitFor(() => expect(view.queryByText('Anotado') !== null).toBe(true))
    expect(writes).toEqual(['Primeira ideia', 'Ideia revisada'])
  } finally {
    pending.resolve(note('Primeira ideia'))
    cleanup()
    globalThis.fetch = original
    restoreScope()
  }
})

test('a leitura atrasada não repõe uma frase que a pessoa já apagou no formulário', async () => {
  const original = globalThis.fetch
  const pending = deferred<Response>()
  globalThis.fetch = async () => pending.promise
  const restoreScope = unscopedDocument()
  try {
    const view = render(
      <ProximoPasso
        courseSlug="curso"
        lessonId="44444444-aaaa-4444-8444-444444444444"
        viewerId={null}
        variant="fim"
      />,
    )
    const field = view.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'Outra ideia' } })
    fireEvent.change(field, { target: { value: '' } })
    await act(async () => pending.resolve(note('Frase antiga')))
    expect((field as HTMLTextAreaElement).value).toBe('')
  } finally {
    pending.resolve(note('Frase antiga'))
    cleanup()
    globalThis.fetch = original
    restoreScope()
  }
})
