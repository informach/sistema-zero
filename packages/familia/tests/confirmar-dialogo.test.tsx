import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '../src/components/familia/confirmar/confirmar-dialogo'

/**
 * "Confirme que é você" como diálogo no lugar (Mesa da família, lote 7, prancha `Confirmar`):
 * abre sobre a tela, "Agora não" fecha sem chamar nada, a senha ou o código confirmam a MESMA
 * sessão e só então `onConfirmado` roda, com o foco de volta no botão que pediu.
 */
const sessionId = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch
let calls: { path: string; body: unknown }[]
let reply: (path: string) => Response
let meta: HTMLMetaElement
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href

beforeEach(() => {
  happy?.setURL('https://familia.example.invalid/minha-familia/responsaveis')
  resetPageSessionIdForTests()
  meta = document.createElement('meta')
  meta.name = 'sz-session'
  meta.content = sessionId
  document.head.append(meta)
  calls = []
  reply = (path) =>
    Response.json(path.endsWith('/codigo') ? { ok: true, sent: true } : { ok: true })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null })
      return reply(path)
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  meta.remove()
  resetPageSessionIdForTests()
  happy?.setURL(previousHref)
})

function Tela({ onConfirmado }: { onConfirmado?: () => void }) {
  const confirmar = useConfirmarQueEVoce()
  const [aviso, setAviso] = useState(true)
  return (
    <section>
      <h2>Adultos da casa</h2>
      {aviso ? (
        <div role="alert">
          <p>Por segurança, confirme que é você para continuar.</p>
          <ConfirmarLink
            href="/minha-familia/confirmar?next=%2Fminha-familia%2Fresponsaveis&acao=convidar-adulto"
            onAbrir={() =>
              confirmar.pedir({ tipo: 'convidar-adulto', crianca: 'Theo' }, () => {
                onConfirmado?.()
              })
            }
          />
        </div>
      ) : null}
      <button type="button" onClick={() => setAviso(false)}>
        Tirar o aviso
      </button>
      {confirmar.dialogo}
    </section>
  )
}

function abrir() {
  const gatilho = screen.getByRole('link', { name: 'Confirmar que é você' })
  gatilho.focus()
  fireEvent.click(gatilho)
  return { gatilho, dialogo: screen.getByRole('dialog', { name: 'Confirme que é você' }) }
}

describe('ConfirmarDialogo', () => {
  test('abre sobre a tela com o que foi pedido e a validade, e o link fica como reserva', () => {
    render(<Tela />)
    const link = screen.getByRole('link', { name: 'Confirmar que é você' })
    expect(link.getAttribute('href')).toBe(
      '/minha-familia/confirmar?next=%2Fminha-familia%2Fresponsaveis&acao=convidar-adulto',
    )
    const { dialogo } = abrir()
    expect(dialogo.getAttribute('aria-modal')).toBe('true')
    expect(
      within(dialogo).queryByText(
        'Para excluir um perfil, mudar a assinatura ou convidar um adulto, a gente confirma que é você.',
      ) !== null,
    ).toBe(true)
    expect(
      dialogo.textContent?.includes('Você pediu: convidar um adulto para acompanhar Theo.'),
    ).toBe(true)
    expect(
      within(dialogo).queryByText('A confirmação vale por 15 minutos neste aparelho.') !== null,
    ).toBe(true)
    expect(
      within(dialogo).getByRole('button', { name: 'Com a senha' }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(within(dialogo).queryByRole('button', { name: 'Com código por e-mail' }) !== null).toBe(
      true,
    )
  })

  test('"Agora não" fecha sem chamar nada e devolve o foco ao botão que pediu', async () => {
    let confirmado = 0
    render(<Tela onConfirmado={() => confirmado++} />)
    const { gatilho, dialogo } = abrir()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Agora não' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(confirmado).toBe(0)
    expect(calls).toHaveLength(0)
    await waitFor(() => expect(document.activeElement === gatilho).toBe(true))
  })

  test('o X também fecha sem chamar nada', async () => {
    let confirmado = 0
    render(<Tela onConfirmado={() => confirmado++} />)
    const { dialogo } = abrir()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(confirmado).toBe(0)
    expect(calls).toHaveLength(0)
  })

  test('com a senha: confirma a sessão, fecha, chama onConfirmado e o foco volta', async () => {
    let confirmado = 0
    render(<Tela onConfirmado={() => confirmado++} />)
    const { gatilho, dialogo } = abrir()
    fireEvent.change(within(dialogo).getByLabelText('Sua senha'), {
      target: { value: 'senha-sintetica' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e continuar' }))
    await waitFor(() => expect(confirmado).toBe(1))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(calls).toEqual([
      { path: '/api/familia/confirmar', body: { password: 'senha-sintetica' } },
    ])
    await waitFor(() => expect(document.activeElement === gatilho).toBe(true))
  })

  test('com código por e-mail: pede o código, confirma e chama onConfirmado', async () => {
    let confirmado = 0
    render(<Tela onConfirmado={() => confirmado++} />)
    const { dialogo } = abrir()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Com código por e-mail' }))
    // Antes do código, "Agora não" continua à mão.
    expect(within(dialogo).queryByRole('button', { name: 'Agora não' }) !== null).toBe(true)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Enviar o código' }))
    await waitFor(() =>
      expect(within(dialogo).queryByLabelText('Código enviado ao seu e-mail') !== null).toBe(true),
    )
    fireEvent.change(within(dialogo).getByLabelText('Código enviado ao seu e-mail'), {
      target: { value: '012345' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e continuar' }))
    await waitFor(() => expect(confirmado).toBe(1))
    expect(calls.map((call) => call.path)).toEqual([
      '/api/familia/confirmar/codigo',
      '/api/familia/confirmar',
    ])
    expect(calls[1]?.body).toEqual({ code: '012345' })
  })

  test('a senha recusada fica no diálogo e não chama onConfirmado', async () => {
    reply = () => Response.json({ error: { code: 'INVALID_CREDENTIALS' } }, { status: 400 })
    let confirmado = 0
    render(<Tela onConfirmado={() => confirmado++} />)
    const { dialogo } = abrir()
    fireEvent.change(within(dialogo).getByLabelText('Sua senha'), { target: { value: 'errada' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e continuar' }))
    await waitFor(() =>
      expect(within(dialogo).queryByText(/A senha não confere/) !== null).toBe(true),
    )
    expect(confirmado).toBe(0)
    expect(screen.queryByRole('dialog') !== null).toBe(true)
  })

  test('o botão que pediu saiu da tela: o foco fica no pedaço da tela que continua', async () => {
    function TelaQueTiraOAviso() {
      const confirmar = useConfirmarQueEVoce()
      const [aviso, setAviso] = useState(true)
      return (
        <section>
          <button type="button">Enviar o convite</button>
          {aviso ? (
            <div>
              <ConfirmarLink
                href="/minha-familia/confirmar"
                onAbrir={() => confirmar.pedir({ tipo: null }, () => setAviso(false))}
              />
            </div>
          ) : null}
          {confirmar.dialogo}
        </section>
      )
    }
    render(<TelaQueTiraOAviso />)
    const { dialogo } = abrir()
    expect(
      dialogo.textContent?.includes('Você pediu uma mudança que precisa desta confirmação.'),
    ).toBe(true)
    fireEvent.change(within(dialogo).getByLabelText('Sua senha'), { target: { value: 'x' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar e continuar' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    await waitFor(() =>
      expect(
        document.activeElement === screen.getByRole('button', { name: 'Enviar o convite' }),
      ).toBe(true),
    )
  })
})
