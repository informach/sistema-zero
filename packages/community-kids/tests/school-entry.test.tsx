import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SchoolEntry } from '../src/components/escola/school-entry'
import { schoolWorkSnapshot, trackSchoolWork } from '../src/lib/school-tablet-work'

/**
 * Lote K (K1): entrar com o crachá no tablet da escola (`/escola/entrar`). Preparar o tablet com o
 * código de 10 minutos, o crachá pelo código (a câmera sem leitor diz em texto), o "É você?", entrar
 * e os recados de erro. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 */
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

type Call = { path: string; method: string; body: unknown }
function install(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      calls.push(call)
      return handler(call)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

const device = { label: 'Tablet 07', location: null, institutionName: 'Escola Ipê Amarelo' }
const badge = {
  nickname: 'Raio Azul',
  className: '5º ano B',
  institutionName: 'Escola Ipê Amarelo',
}
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0

describe('o tablet sem preparo (K1)', () => {
  test('o adulto digita o código de 10 minutos e o tablet passa a pedir o crachá', async () => {
    const calls = install(() => Response.json({ device }, { status: 201 }))
    render(<SchoolEntry device={null} navigate={() => {}} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Este tablet ainda não está pronto',
    )
    fireEvent.change(screen.getByLabelText('Código do tablet'), { target: { value: 'es4-8273' } })
    fireEvent.click(screen.getByRole('button', { name: 'Preparar o tablet' }))
    await waitFor(() => expect(has('Oi! Mostre o seu crachá')).toBe(true))
    expect(calls).toEqual([
      { path: '/api/escola/tablet', method: 'POST', body: { code: 'es4-8273' } },
    ])
    expect(has('Tablet da escola · Escola Ipê Amarelo · Tablet 07')).toBe(true)
  })

  test('o código vencido diz em texto e o tablet continua sem preparo', async () => {
    install(() => Response.json({ error: { code: 'SCHOOL_DEVICE_CODE_INVALID' } }, { status: 403 }))
    render(<SchoolEntry device={null} navigate={() => {}} />)
    fireEvent.change(screen.getByLabelText('Código do tablet'), { target: { value: 'XX' } })
    fireEvent.click(screen.getByRole('button', { name: 'Preparar o tablet' }))
    await waitFor(() =>
      expect(screen.queryByRole('alert')?.textContent).toBe(
        'Esse código não vale mais. Peça um código novo para a escola.',
      ),
    )
    expect(has('Este tablet ainda não está pronto')).toBe(true)
  })
})

describe('o crachá e o "É você?" (K1)', () => {
  test('o código do crachá, o "É você?" com o apelido e a turma, e o entrar leva ao Início', async () => {
    trackSchoolWork('aula:antiga', 'Aula do colega anterior', 'failed')
    const calls = install(({ path }) =>
      path === '/api/escola/cracha'
        ? Response.json({ badge })
        : Response.json({ profile: { nickname: 'Raio Azul' }, session: { sessionId: 'x' } }),
    )
    const went: string[] = []
    render(<SchoolEntry device={device} navigate={(href) => went.push(href)} />)
    expect(has('Este tablet é da escola. Só entra quem tem crachá da Escola Ipê Amarelo.')).toBe(
      true,
    )
    // A câmera sem o leitor do navegador (o happy-dom não tem) diz em texto; o código continua.
    fireEvent.click(screen.getByRole('button', { name: 'Usar a câmera' }))
    await waitFor(() =>
      expect(has('Este tablet não lê o código pela câmera. Digite o código do crachá.')).toBe(true),
    )
    fireEvent.change(screen.getByLabelText('Ou digite o código'), { target: { value: 'qm7 4p2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o código' }))
    await waitFor(() => expect(has('É você?')).toBe(true))
    expect(screen.getByRole('heading', { level: 2, name: 'Raio Azul' }).textContent).toBe(
      'Raio Azul',
    )
    expect(has('5º ano B · Escola Ipê Amarelo')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Sou eu, entrar' }))
    await waitFor(() => expect(went).toEqual(['/escola']))
    expect(calls.map((c) => [c.path, c.body])).toEqual([
      ['/api/escola/cracha', { code: 'qm7 4p2' }],
      ['/api/escola/entrar', { code: 'qm7 4p2' }],
    ])
    // O que ficou na memória da página de antes não passa para quem entra.
    expect(schoolWorkSnapshot()).toEqual([])
  })

  test('"Não sou eu" volta para o crachá sem entrar', async () => {
    const calls = install(() => Response.json({ badge }))
    render(<SchoolEntry device={device} navigate={() => {}} />)
    fireEvent.change(screen.getByLabelText('Ou digite o código'), { target: { value: 'QM74P2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o código' }))
    await waitFor(() => expect(has('É você?')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Não sou eu' }))
    expect(has('É você?')).toBe(false)
    expect((screen.getByLabelText('Ou digite o código') as HTMLInputElement).value).toBe('')
    expect(calls.map((c) => c.path)).toEqual(['/api/escola/cracha'])
  })

  test('crachá errado, muitas tentativas e o tablet desligado dizem em texto', async () => {
    let reply = Response.json({ error: { code: 'SCHOOL_BADGE_INVALID' } }, { status: 403 })
    install(() => reply.clone())
    render(<SchoolEntry device={device} navigate={() => {}} />)
    const conferir = async (expected: string) => {
      fireEvent.change(screen.getByLabelText('Ou digite o código'), { target: { value: 'AAAAAA' } })
      fireEvent.click(screen.getByRole('button', { name: 'Conferir o código' }))
      await waitFor(() => expect(screen.queryByRole('alert')?.textContent).toBe(expected))
    }
    await conferir('Não achamos esse crachá neste tablet. Confira o código ou chame a professora.')
    reply = Response.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 })
    await conferir('Muitas tentativas neste tablet. Espere alguns minutos e tente de novo.')
    reply = Response.json({ error: { code: 'SCHOOL_DEVICE_REQUIRED' } }, { status: 401 })
    await conferir('Este tablet precisa ser preparado de novo por um adulto da escola.')
    // O tablet desligado volta para o preparo.
    expect(has('Este tablet ainda não está pronto')).toBe(true)
  })

  test('a saída sozinha (10 minutos parado) avisa quem chega', () => {
    install(() => Response.json({}))
    render(<SchoolEntry device={device} left="parado" navigate={() => {}} />)
    expect(screen.queryByRole('status')?.textContent).toBe(
      'O tablet saiu sozinho depois de 10 minutos parado.',
    )
  })
})
