import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'
import { StudyDeviceManager } from '../src/components/familia/parents/study-device-manager'
import { accessEndPreviewPhrase } from '../src/lib/study-access-view'

/**
 * O painel de aparelhos da criança na área dos pais (veio do `study-entry.test.tsx` do Kids). A
 * entrada da criança (escolha do perfil e código) continua no Kids
 * (`packages/community-kids/tests/study-entry.test.tsx`).
 */

const originalFetch = globalThis.fetch
const profileId = '11111111-1111-4111-8111-111111111111'
const grantId = '33333333-3333-4333-8333-333333333333'
const otherGrantId = '66666666-6666-4666-8666-666666666666'
const DAY = 86_400_000
function install(
  handler: (
    path: string,
    body: Record<string, unknown>,
    method: string,
  ) => Response | Promise<Response>,
) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) =>
      handler(
        String(input),
        typeof init?.body === 'string' ? JSON.parse(init.body) : {},
        init?.method ?? 'GET',
      ),
    ),
    { preconnect: originalFetch.preconnect },
  )
}
function grant(over: Partial<StudyGrantView> = {}): StudyGrantView {
  return {
    id: grantId,
    profileId,
    label: 'Computador de casa',
    expiresAt: new Date(Date.now() + 60 * DAY).toISOString(),
    revokedAt: null,
    lastUsedAt: null,
    ...over,
  }
}
afterEach(() => {
  globalThis.fetch = originalFetch
})

async function renderManager(
  onGrants = mock(() => {}),
  kidsOrigin: string | null = 'https://kids.sistemazero.com.br',
) {
  render(
    <KidsOriginProvider origin={kidsOrigin}>
      <StudyDeviceManager
        profileId={profileId}
        name="André"
        accountId="parent"
        onGrants={onGrants}
      />
    </KidsOriginProvider>,
  )
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Autorizar aparelho' }).hasAttribute('disabled'),
    ).toBe(false),
  )
  return onGrants
}

describe('painel de aparelhos na área dos pais', () => {
  test('PIN opcional exige confirmação e é removido em separado das autorizações', async () => {
    const writes: unknown[] = []
    install((path, body, method) => {
      if (path.includes('/grants?')) return Response.json({ grants: [], pinRequired: false })
      if (method === 'PATCH') writes.push(body)
      return Response.json({ ok: true })
    })
    await renderManager()
    fireEvent.click(screen.getByRole('button', { name: 'Criar PIN' }))
    fireEvent.change(screen.getByLabelText(/Novo PIN/), { target: { value: '0182' } })
    expect(screen.getByRole('button', { name: 'Salvar PIN' }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(screen.getByLabelText('Repita o PIN'), { target: { value: '0182' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar PIN' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Remover PIN' }))
    expect(writes).toEqual([{ profileId, pin: '0182' }])
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar remoção' }))
    expect(await screen.findByText('PIN removido.')).toBeTruthy()
    expect(writes).toEqual([
      { profileId, pin: '0182' },
      { profileId, pin: null },
    ])
  })
  test('gerar o código mostra a data antes, o resumo e só oferece o código', async () => {
    // No Família só existe o código: este navegador é o do responsável, e a criança entra no Kids
    // (a opção "Neste aparelho" e a troca segura saíram com a mudança; a entrega é do 1.7).
    let submitted: Record<string, unknown> | undefined
    install((path, body) => {
      if (path.includes('/grants?')) return Response.json({ grants: [] })
      if (path.endsWith('/grants')) {
        submitted = body
        return Response.json({
          code: 'ABCDE-FGHJK',
          codeExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      }
      return Response.json({ ok: true })
    })
    await renderManager()
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    expect(screen.queryByRole('radio', { name: /^Neste aparelho/ }) === null).toBe(true)
    expect(screen.getByText(/André digita no Sistema Zero Kids/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nome do aparelho'), {
      target: { value: 'Notebook da sala' },
    })
    fireEvent.click(screen.getByRole('radio', { name: '7 dias' }))
    // A data de término e o resumo aparecem ANTES de confirmar.
    expect(
      screen.getByText(`Se o código for usado hoje, termina ${accessEndPreviewPhrase(7)}.`),
    ).toBeTruthy()
    const summary = screen.getByText('Resumo').parentElement as HTMLElement
    expect(within(summary).getByText('André')).toBeTruthy()
    expect(within(summary).getByText('Notebook da sala')).toBeTruthy()
    expect(within(summary).getByText(/^7 dias, termina/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
    expect(((await screen.findByLabelText('Código para copiar')) as HTMLInputElement).value).toBe(
      'ABCDE-FGHJK',
    )
    expect(submitted).toEqual({
      profileId,
      label: 'Notebook da sala',
      durationDays: 7,
      mode: 'code',
    })
  })

  test('Cancelar descarta o rascunho: o formulário não volta sozinho', async () => {
    const draftKey = `sz:access-draft:parent:${profileId}`
    sessionStorage.setItem(
      draftKey,
      JSON.stringify({ mode: 'code', label: 'Notebook', duration: 7 }),
    )
    install((path) =>
      path.includes('/grants?') ? Response.json({ grants: [] }) : Response.json({ ok: true }),
    )
    const view = render(
      <StudyDeviceManager
        profileId={profileId}
        name="André"
        accountId="parent"
        onGrants={() => {}}
      />,
    )
    expect(await screen.findByLabelText('Nome do aparelho')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(sessionStorage.getItem(draftKey)).toBeNull()
    view.unmount()
    await renderManager()
    expect(screen.queryByLabelText('Nome do aparelho')).toBeNull()
  })

  test('um rascunho antigo do "Neste aparelho" não reabre o formulário', async () => {
    sessionStorage.setItem(
      `sz:access-draft:parent:${profileId}`,
      JSON.stringify({ mode: 'current', label: 'Notebook', duration: 7 }),
    )
    install((path) =>
      path.includes('/grants?') ? Response.json({ grants: [] }) : Response.json({ ok: true }),
    )
    await renderManager()
    expect(screen.queryByLabelText('Nome do aparelho') === null).toBe(true)
  })

  test('renovar mostra o que muda, tem Cancelar e não mexe no prazo do formulário', async () => {
    const patches: Array<Record<string, unknown>> = []
    install((path, body, method) => {
      if (path.includes('/grants?')) return Response.json({ grants: [grant()] })
      if (method === 'PATCH') {
        patches.push(body)
        return Response.json({ ok: true })
      }
      return Response.json({ ok: true })
    })
    await renderManager()
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    fireEvent.click(screen.getByRole('radio', { name: '7 dias' }))
    fireEvent.click(screen.getByRole('button', { name: 'Renovar prazo' }))
    const dialog = screen.getByRole('dialog', { name: 'Renovar prazo' })
    expect(within(dialog).getByText('André')).toBeTruthy()
    expect(within(dialog).getByText('Computador de casa')).toBeTruthy()
    expect(within(dialog).getByText(/^Até /, { selector: 'dd' })).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('radio', { name: '30 dias' }))
    expect(
      within(dialog).getByText(`Nova data: termina ${accessEndPreviewPhrase(30)}.`),
    ).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog', { name: 'Renovar prazo' })).toBeNull()
    expect((screen.getByRole('radio', { name: '7 dias' }) as HTMLInputElement).checked).toBe(true)
    expect(patches).toEqual([])
    // Reaberto, o diálogo nasce no prazo padrão e confirma só o que foi escolhido nele.
    fireEvent.click(screen.getByRole('button', { name: 'Renovar prazo' }))
    const again = screen.getByRole('dialog', { name: 'Renovar prazo' })
    expect(
      (within(again).getByRole('radio', { name: '90 dias' }) as HTMLInputElement).checked,
    ).toBe(true)
    fireEvent.click(within(again).getByRole('button', { name: 'Confirmar novo prazo' }))
    await waitFor(() => expect(patches).toEqual([{ action: 'renew', durationDays: 90 }]))
    expect((screen.getByRole('radio', { name: '7 dias' }) as HTMLInputElement).checked).toBe(true)
  })

  test('o código vem com o endereço do Kids e sai da tela quando a criança entra', async () => {
    // A página é do Família: o endereço mostrado é o do Kids (onde a criança digita), nunca o dela.
    const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
    const previousUrl = window.location.href
    happy?.setURL('https://familia.sistemazero.com.br/minha-familia')
    let joined = false
    install((path) => {
      if (path.includes('/grants?'))
        return Response.json({
          grants: joined ? [grant({ id: otherGrantId, label: 'PC da sala' })] : [],
        })
      if (path.endsWith('/grants'))
        return Response.json({
          code: 'ABCDE-FGHJK',
          codeExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      return Response.json({ ok: true })
    })
    try {
      await renderManager()
      fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
      fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
      expect(((await screen.findByLabelText('Código para copiar')) as HTMLInputElement).value).toBe(
        'ABCDE-FGHJK',
      )
      expect(
        ((await screen.findByLabelText('Endereço da plataforma')) as HTMLInputElement).value,
      ).toBe('kids.sistemazero.com.br')
      expect(screen.getByText(/abra o Sistema Zero Kids neste endereço/)).toBeTruthy()
      expect(screen.getByText(/Depois de usar o código, o acesso dura pelo prazo/)).toBeTruthy()
      // Ainda não entrou: o painel diz e o código fica.
      fireEvent.click(screen.getByRole('button', { name: 'Conferir se a criança já entrou' }))
      expect(await screen.findByText(/Ainda não\./)).toBeTruthy()
      joined = true
      fireEvent.click(screen.getByRole('button', { name: 'Conferir se a criança já entrou' }))
      expect(await screen.findByText(/Pronto! André já entrou em PC da sala/)).toBeTruthy()
      expect(screen.queryByLabelText('Código para copiar')).toBeNull()
    } finally {
      happy?.setURL(previousUrl)
    }
  })

  test('sem o endereço do Kids configurado, o código vem sem endereço e sem link quebrado', async () => {
    install((path) => {
      if (path.includes('/grants?')) return Response.json({ grants: [] })
      if (path.endsWith('/grants'))
        return Response.json({
          code: 'ABCDE-FGHJK',
          codeExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      return Response.json({ ok: true })
    })
    await renderManager(undefined, null)
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
    await screen.findByLabelText('Código para copiar')
    expect(screen.queryByLabelText('Endereço da plataforma') === null).toBe(true)
    expect(screen.queryByText(/neste endereço/) === null).toBe(true)
    expect(screen.getByText(/abra o Sistema Zero Kids,/)).toBeTruthy()
  })

  test('cada acesso mostra Vence em breve e Vencido, com alvos de 44px', async () => {
    install((path) =>
      path.includes('/grants?')
        ? Response.json({
            grants: [
              grant({
                label: 'Notebook da avó',
                expiresAt: new Date(Date.now() + 2 * DAY).toISOString(),
              }),
              grant({
                id: otherGrantId,
                label: 'Tablet',
                expiresAt: new Date(Date.now() - DAY).toISOString(),
              }),
            ],
          })
        : Response.json({ ok: true }),
    )
    await renderManager()
    expect(screen.getByText('Vence em breve')).toBeTruthy()
    expect(screen.getByText('Vencido')).toBeTruthy()
    // Alvos de toque de 44px: o Renovar e o menu de cada aparelho.
    for (const renew of screen.getAllByRole('button', { name: 'Renovar prazo' }))
      expect(renew.className).toContain('h-11')
    for (const more of screen.getAllByRole('button', { name: /^Mais opções de / }))
      expect(more.className).toContain('min-h-11')
  })

  test('oferece nova tentativa quando a lista de aparelhos não carrega', async () => {
    // Sem a preparação do navegador (o aparelho da criança é preparado no Kids), quem pode falhar é
    // a leitura da lista.
    let attempts = 0
    install((path) => {
      if (!path.includes('/grants?')) return Response.json({ ok: true })
      attempts++
      return attempts === 1 ? Response.json({}, { status: 503 }) : Response.json({ grants: [] })
    })
    render(
      <StudyDeviceManager
        profileId={profileId}
        name="André"
        accountId="parent"
        onGrants={() => {}}
      />,
    )
    expect(await screen.findByRole('alert')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Autorizar aparelho' }).hasAttribute('disabled'),
      ).toBe(false),
    )
    expect(attempts).toBe(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('uma autorização remota não afirma que o navegador atual está liberado', async () => {
    install((path) =>
      path.includes('/grants?')
        ? Response.json({
            grants: [grant({ label: 'Notebook da criança', isCurrentDevice: false })],
          })
        : Response.json({ ok: true }),
    )
    await renderManager()
    expect(screen.getByText('Liberado')).toBeTruthy()
    expect(Boolean(screen.queryByText(/próprio perfil neste aparelho/))).toBe(false)
    expect(screen.getByText(/No aparelho autorizado/)).toBeTruthy()
  })
})

describe('o painel percebe a criança que voltou a um navegador já conhecido', () => {
  test('reautorizar o mesmo perfil no mesmo navegador conserva o id e ainda tira o código', async () => {
    const expired = grant({ expiresAt: new Date(Date.now() - DAY).toISOString() })
    let renewed = false
    install((path) => {
      if (path.includes('/grants?'))
        return Response.json({
          grants: [renewed ? { ...expired, expiresAt: grant().expiresAt } : expired],
        })
      if (path.endsWith('/grants'))
        return Response.json({
          code: 'ABCDE-FGHJK',
          codeExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      return Response.json({ ok: true })
    })
    await renderManager()
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
    expect(await screen.findByLabelText('Código para copiar')).toBeTruthy()
    renewed = true
    fireEvent.click(screen.getByRole('button', { name: 'Conferir se a criança já entrou' }))
    expect(await screen.findByText(/Pronto! André já entrou em Computador de casa/)).toBeTruthy()
    expect(screen.queryByLabelText('Código para copiar')).toBeNull()
  })
})
