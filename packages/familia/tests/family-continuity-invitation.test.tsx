import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContinuityDirectory } from '../src/components/familia/continuity/continuity-directory'
import { ContinuityInvitation } from '../src/components/familia/continuity/continuity-invitation'

const originalFetch = globalThis.fetch
const profileId = randomUUID()
let sent: Record<string, unknown>[]
let reply: (body: Record<string, unknown>) => Response
let loseFirst: boolean
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
beforeEach(() => {
  happy?.setURL('https://familia.example.invalid/minha-familia/continuidade')
  resetPageSessionIdForTests()
  window.history.replaceState(null, '', '/minha-familia/continuidade')
  sent = []
  loseFirst = false
  reply = (body) =>
    Response.json({
      requestId: body.requestId,
      profileId,
      state: 'pending',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      token: 'a'.repeat(64),
    })
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body =
        typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {}
      sent.push(body)
      if (loseFirst && sent.length === 1) throw new TypeError('offline')
      return reply(body)
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  resetPageSessionIdForTests()
  happy?.setURL(previousHref)
})
function ready() {
  fireEvent.change(screen.getByLabelText('E-mail próprio do titular'), {
    target: { value: 'Titular@example.invalid' },
  })
  fireEvent.click(screen.getByRole('checkbox'))
}

test('a confirmação pede reconhecimento explícito; retomar resposta perdida conserva id e destinatário', async () => {
  loseFirst = true
  render(
    <ContinuityInvitation
      item={{ profileId, label: 'Apelido', invitation: null }}
      onChanged={() => {}}
    />,
  )
  const button = screen.getByRole('button', { name: 'Confirmar vínculo e gerar link' })
  expect((button as HTMLButtonElement).disabled).toBe(true)
  ready()
  fireEvent.click(button)
  await screen.findByText('Não foi possível concluir agora. Confira a conexão e tente de novo.')
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar vínculo e gerar link' }))
  const field = (await screen.findByLabelText('Link para o titular')) as HTMLInputElement
  expect(sent).toHaveLength(2)
  expect(sent[1]).toEqual(sent[0])
  expect(sent[0]?.recipientEmail).toBe('titular@example.invalid')
  expect(field.value).toContain('/continuidade#convite=')
  expect(field.value).not.toContain('?')
})

test('replay sem segredo explica a retirada; encerrar o convite permite gerar outro', async () => {
  reply = (body) =>
    Response.json({
      requestId: body.requestId ?? body.invitationId,
      profileId,
      state: body.invitationId ? 'withdrawn' : 'pending',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      token: null,
    })
  let changed = 0
  render(
    <ContinuityInvitation
      item={{ profileId, label: 'Apelido', invitation: null }}
      onChanged={() => {
        changed++
      }}
    />,
  )
  ready()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar vínculo e gerar link' }))
  await screen.findByText(
    'O link é mostrado uma vez. Se ele não foi guardado, retire esta confirmação e gere outro.',
  )
  expect(screen.queryByLabelText('Link para o titular') === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Retirar confirmação e invalidar o link' }))
  await screen.findByRole('button', { name: 'Confirmar vínculo e gerar link' })
  expect(changed).toBe(1)
})

test('copiar o link confirma a ação na região anunciada', async () => {
  const clipboard = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
  try {
    render(
      <ContinuityInvitation
        item={{ profileId, label: 'Apelido', invitation: null }}
        onChanged={() => {}}
      />,
    )
    ready()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar vínculo e gerar link' }))
    await screen.findByLabelText('Link para o titular')
    fireEvent.click(screen.getByRole('button', { name: 'Copiar link' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Link copiado.'))
    expect(clipboard).toHaveBeenCalledTimes(1)
  } finally {
    clipboard.mockRestore()
  }
})

test('retirada concorrente com claim concluído não promete desfazer a titularidade', async () => {
  const requestId = randomUUID()
  reply = () =>
    Response.json({
      requestId,
      profileId,
      state: 'completed',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      token: null,
    })
  render(
    <ContinuityInvitation
      item={{
        profileId,
        label: 'Apelido',
        invitation: {
          requestId,
          expiresAt: new Date(Date.now() + 60000).toISOString(),
          canWithdraw: true,
        },
      }}
      onChanged={() => {}}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Retirar confirmação e invalidar o link' }))
  await waitFor(() =>
    expect(screen.queryByText(/O titular já confirmou a continuidade/) !== null).toBe(true),
  )
  expect(screen.queryByRole('button', { name: 'Confirmar vínculo e gerar link' }) === null).toBe(
    true,
  )
  expect(
    screen.queryByRole('button', { name: 'Retirar confirmação e invalidar o link' }) === null,
  ).toBe(true)
})

test('falha ao atualizar o diretório fica visível e não transforma os perfis anteriores em lista vazia', async () => {
  reply = () => Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
  render(
    <ContinuityDirectory
      initial={{
        items: [{ profileId, label: 'Apelido preservado', invitation: null }],
        nextCursor: null,
        checkedAt: new Date().toISOString(),
        validUntil: new Date(Date.now() + 1000).toISOString(),
      }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Atualizar perfis' }))
  await screen.findByText('Não foi possível concluir agora. Confira a conexão e tente de novo.')
  expect(screen.queryByRole('heading', { name: 'Apelido preservado' }) !== null).toBe(true)
  expect(
    screen.queryByText('Não há perfis aguardando confirmação do vínculo nesta conta.') === null,
  ).toBe(true)
})
