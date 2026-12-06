import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LoginForm } from '../src/app/(auth)/login/login-form'
import { loginWithNext, safeLoginNext } from '../src/lib/login-next'

/**
 * Revisão do lote F: o login do Família volta ao bilhete da escola (`/login?next=%2Fbilhete`), a
 * única volta aceita; o resto continua indo ao Início. O código do bilhete nunca vai no endereço.
 */
const originalFetch = globalThis.fetch
const originalReplace = window.location.replace

afterEach(() => {
  globalThis.fetch = originalFetch
  window.location.replace = originalReplace
})

describe('a volta do login', () => {
  test('só o bilhete passa; outro site, outro caminho ou query vão ao Início', () => {
    expect(safeLoginNext('/bilhete')).toBe('/bilhete')
    for (const value of [
      undefined,
      null,
      '',
      '/',
      '/conta',
      '/bilhete/',
      '/bilhete?codigo=K7QM4P2X',
      '/bilhete#codigo=K7QM4P2X',
      '//evil.example/bilhete',
      'https://evil.example/bilhete',
      '\\bilhete',
      ['/bilhete'],
    ])
      expect({ value, next: safeLoginNext(value) }).toEqual({ value, next: null })
    expect(loginWithNext('/bilhete')).toBe('/login?next=%2Fbilhete')
  })

  test('entrar com a volta aceita leva ao bilhete; com uma volta torta, ao Início', async () => {
    for (const [next, destination] of [
      ['/bilhete', '/bilhete'],
      ['//evil.example', '/'],
      [null, '/'],
    ] as const) {
      const replaced: string[] = []
      window.location.replace = ((url: string) =>
        replaced.push(url)) as typeof window.location.replace
      globalThis.fetch = Object.assign(
        mock(async () => Response.json({ ok: true })),
        { preconnect: originalFetch.preconnect },
      )
      const view = render(<LoginForm next={next} />)
      fireEvent.change(screen.getByLabelText('E-mail'), {
        target: { value: 'adulto@example.invalid' },
      })
      fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-forte-123' } })
      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
      await waitFor(() => expect(replaced).toEqual([destination]))
      view.unmount()
    }
  })
})
