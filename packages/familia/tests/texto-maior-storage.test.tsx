import { expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { aplicarPreferenciasDeUso } from '../src/components/familia/account/como-prefiro-usar'
import { TextoMaiorButton } from '../src/components/familia/learn/proximo-passo'

/** Componente real; somente a política de armazenamento do navegador é substituída. */
test('a aula conserva o texto maior e permite alterná-lo quando o navegador bloqueia o armazenamento', () => {
  const original = Object.getOwnPropertyDescriptor(window, 'localStorage')
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('Storage is blocked', 'SecurityError')
    },
  })
  document.documentElement.dataset.szTextoMaior = 'true'
  try {
    const view = render(<TextoMaiorButton />)
    const button = view.getByRole('button', { name: 'Texto maior' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.szTextoMaior).toBe('true')
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(document.documentElement.dataset.szTextoMaior).toBeUndefined()
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.szTextoMaior).toBe('true')
  } finally {
    cleanup()
    if (original) Object.defineProperty(window, 'localStorage', original)
    else Reflect.deleteProperty(window, 'localStorage')
    delete document.documentElement.dataset.szTextoMaior
  }
})

test('o botão acompanha a preferência da conta recebida depois da montagem da aula', async () => {
  const storage = window.localStorage
  const before = storage.getItem('sz:familia:texto-maior')
  storage.removeItem('sz:familia:texto-maior')
  delete document.documentElement.dataset.szTextoMaior
  try {
    const view = render(<TextoMaiorButton />)
    const button = view.getByRole('button', { name: 'Texto maior' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    await act(async () => aplicarPreferenciasDeUso({ largeText: true }))
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'))
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(document.documentElement.dataset.szTextoMaior).toBeUndefined()
  } finally {
    cleanup()
    if (before === null) storage.removeItem('sz:familia:texto-maior')
    else storage.setItem('sz:familia:texto-maior', before)
    delete document.documentElement.dataset.szTextoMaior
  }
})
