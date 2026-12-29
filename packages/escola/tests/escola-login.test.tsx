import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LoginForm } from '../src/app/(auth)/login/login-form'
import { PasswordForm } from '../src/app/(auth)/senha/password-form'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

type Call = { path: string; body: Record<string, unknown> }

/** Responde cada rota do BFF com o status e o corpo dados; guarda o que foi pedido. */
function bff(replies: Record<string, { status: number; body?: unknown }>) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      calls.push({ path, body: JSON.parse(String(init?.body ?? '{}')) })
      const reply = replies[path] ?? { status: 500 }
      return Response.json(reply.body ?? {}, { status: reply.status })
    }),
    { preconnect: realFetch.preconnect },
  )
  return calls
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function submit(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

describe('entrar no Escola', () => {
  test('a senha tem o caminho para criar ou recuperar, nas rotas do member-shell', () => {
    render(<LoginForm />)
    fireEvent.click(screen.getByRole('button', { name: 'Com senha' }))
    const link = screen.getByRole('link', { name: 'Criar ou recuperar senha' })
    expect(link.getAttribute('href')).toBe('/senha')
    const route = readFileSync(
      new URL('../src/app/api/auth/password/reset-otp/route.ts', import.meta.url),
      'utf8',
    )
    expect(route).toContain('shell.routes.authPasswordResetOtp')
  })

  test('conta sem senha: o aviso fala com a equipe da escola e leva a criar a senha', async () => {
    bff({
      '/api/auth/otp/request': { status: 200 },
      '/api/auth/otp/verify': { status: 403, body: { error: { code: 'PASSWORD_NOT_SET' } } },
    })
    render(<LoginForm />)
    type('E-mail', 'renata@escola.test')
    await submit('Enviar código')
    type('Código de acesso', '123456')
    await submit('Entrar')
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    const alert = screen.getByRole('alert')
    expect(alert.textContent?.includes('ainda não foi criada')).toBe(true)
    expect(alert.textContent?.includes('Sistema Zero')).toBe(false)
    expect(alert.textContent?.includes('—')).toBe(false)
    const link = screen.getAllByRole('link', { name: 'Criar ou recuperar senha' })
    expect(link.some((item) => item.getAttribute('href') === '/senha')).toBe(true)
  })

  test('depois de entrar, volta para a página pedida; destino de fora vai para a raiz', async () => {
    const replace = spyOn(window.location, 'replace').mockImplementation(() => {})
    try {
      for (const [next, destination] of [
        ['/turmas?aba=alunos', '/turmas?aba=alunos'],
        ['//exemplo.com/turmas', '/'],
        [null, '/'],
      ] as const) {
        replace.mockClear()
        bff({ '/api/auth/login': { status: 200, body: { ok: true } } })
        const view = render(<LoginForm next={next} />)
        fireEvent.click(screen.getByRole('button', { name: 'Com senha' }))
        type('E-mail', 'renata@escola.test')
        type('Senha', 'senha-forte-123')
        await submit('Entrar')
        await waitFor(() => expect(replace.mock.calls.length).toBe(1))
        expect(replace.mock.calls[0]?.[0]).toBe(destination)
        view.unmount()
      }
    } finally {
      replace.mockRestore()
    }
  })
})

describe('criar ou recuperar senha', () => {
  test('pede o código de troca de senha e grava a senha nova com ele', async () => {
    const calls = bff({
      '/api/auth/otp/request': { status: 200 },
      '/api/auth/password/reset-otp': { status: 200, body: { ok: true } },
    })
    render(<PasswordForm />)
    type('E-mail', 'renata@escola.test')
    await submit('Enviar código')
    type('Código do e-mail', '654321')
    type('Senha nova', 'uma frase longa')
    type('Repita a senha nova', 'uma frase longa')
    await submit('Salvar a senha')
    await waitFor(() => expect(screen.queryByRole('status') !== null).toBe(true))
    expect(screen.getByRole('status').textContent?.startsWith('Senha salva.')).toBe(true)
    expect(screen.getByRole('link', { name: 'Ir para entrar' }).getAttribute('href')).toBe('/login')
    expect(calls).toEqual([
      {
        path: '/api/auth/otp/request',
        body: { email: 'renata@escola.test', purpose: 'password_reset' },
      },
      {
        path: '/api/auth/password/reset-otp',
        body: { email: 'renata@escola.test', code: '654321', newPassword: 'uma frase longa' },
      },
    ])
  })

  test('senha curta, senhas diferentes e código errado ficam escritos, sem salvar', async () => {
    const calls = bff({
      '/api/auth/otp/request': { status: 200 },
      '/api/auth/password/reset-otp': { status: 400, body: { error: { code: 'INVALID_OTP' } } },
    })
    render(<PasswordForm />)
    type('E-mail', 'renata@escola.test')
    await submit('Enviar código')
    type('Código do e-mail', '654321')
    type('Senha nova', 'curta')
    type('Repita a senha nova', 'outra')
    await submit('Salvar a senha')
    expect(screen.queryByText('A senha precisa de pelo menos 10 caracteres.') !== null).toBe(true)
    expect(screen.queryByText('As duas senhas estão diferentes.') !== null).toBe(true)
    expect(calls.map((call) => call.path)).toEqual(['/api/auth/otp/request'])
    type('Senha nova', 'uma frase longa')
    type('Repita a senha nova', 'uma frase longa')
    await submit('Salvar a senha')
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    expect(screen.getByRole('alert').textContent?.startsWith('Código errado ou vencido.')).toBe(
      true,
    )
  })
})
