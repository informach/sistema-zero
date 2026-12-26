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
    const dialog = screen.getByRole('dialog', { name: 'Autorizar um aparelho para André' })
    // Os três passos, com o de agora marcado.
    expect(
      within(dialog).getByText('Dar um nome').closest('li')?.getAttribute('aria-current'),
    ).toBe('step')
    fireEvent.change(screen.getByLabelText('Nome do aparelho'), {
      target: { value: 'Notebook da sala' },
    })
    fireEvent.click(screen.getByRole('radio', { name: '7 dias' }))
    // A data de término e o resumo aparecem ANTES de confirmar.
    expect(
      screen.getByText(`Se o código for usado hoje, termina ${accessEndPreviewPhrase(7)}.`),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
    expect(((await screen.findByLabelText('Código para copiar')) as HTMLInputElement).value).toBe(
      'ABCDE-FGHJK',
    )
    expect(
      within(dialog).getByText('Digitar o código').closest('li')?.getAttribute('aria-current'),
    ).toBe('step')
    expect(within(dialog).getByText('Notebook da sala')).toBeTruthy()
    expect(within(dialog).getByText('Tenho um código')).toBeTruthy()
    expect(within(dialog).getByText('Entrar')).toBeTruthy()
    expect(within(dialog).getByText('Vale por 10 minutos e só uma vez')).toBeTruthy()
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
    // O prazo escolhido no diálogo de autorizar fica guardado depois de fechar.
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    fireEvent.click(screen.getByRole('radio', { name: '7 dias' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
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
    expect(patches).toEqual([])
    // Reaberto, o diálogo nasce no prazo padrão e confirma só o que foi escolhido nele.
    fireEvent.click(screen.getByRole('button', { name: 'Renovar prazo' }))
    const again = screen.getByRole('dialog', { name: 'Renovar prazo' })
    expect(
      (within(again).getByRole('radio', { name: '90 dias' }) as HTMLInputElement).checked,
    ).toBe(true)
    fireEvent.click(within(again).getByRole('button', { name: 'Confirmar novo prazo' }))
    await waitFor(() => expect(patches).toEqual([{ action: 'renew', durationDays: 90 }]))
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    expect((screen.getByRole('radio', { name: '7 dias' }) as HTMLInputElement).checked).toBe(true)
  })

  test('mudar o nome tem Desfazer; encerrar oferece "Autorizar de novo" (Mesa, lote 7)', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: /^Mais opções de / }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mudar nome' }))
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'PC da sala' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' }))
    expect(await screen.findByText('Nome mudado para PC da sala.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(() => expect(patches.length === 2).toBe(true))
    expect(patches).toEqual([
      { action: 'rename', label: 'PC da sala' },
      { action: 'rename', label: 'Computador de casa' },
    ])
    await waitFor(() =>
      expect(screen.queryByText('Nome mudado para PC da sala.') === null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: /^Mais opções de / }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Encerrar acesso' }))
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Encerrar este acesso?' })).getByRole('button', {
        name: 'Encerrar acesso',
      }),
    )
    expect(await screen.findByText('Acesso encerrado: Computador de casa.')).toBeTruthy()
    expect(patches[2]).toEqual({ action: 'revoke' })
    // Não se desfaz no servidor: o aviso abre o código de novo, com o mesmo nome.
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar de novo' }))
    expect(((await screen.findByLabelText('Nome do aparelho')) as HTMLInputElement).value).toBe(
      'Computador de casa',
    )
    expect(patches.length).toBe(3)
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
      // Ainda não entrou: o diálogo diz e o código fica.
      fireEvent.click(screen.getByRole('button', { name: 'Pronto, já digitei' }))
      expect(await screen.findByText(/Ainda não\./)).toBeTruthy()
      joined = true
      fireEvent.click(screen.getByRole('button', { name: 'Pronto, já digitei' }))
      expect(await screen.findByRole('heading', { name: 'Acesso preparado' })).toBeTruthy()
      expect(screen.getByText(/PC da sala já pode abrir o Kids de André/)).toBeTruthy()
      expect(screen.queryByLabelText('Código para copiar')).toBeNull()
      expect(screen.getByText('Pronto', { selector: 'li' }).getAttribute('aria-current')).toBe(
        'step',
      )
      fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
      expect(screen.queryByRole('dialog') === null).toBe(true)
      expect(screen.getByRole('cell', { name: /PC da sala/ })).toBeTruthy()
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
    expect(screen.getByText(/abra o Sistema Zero Kids\. Se aparecerem perfis/)).toBeTruthy()
  })

  test('a tabela mostra o prazo de cada acesso com palavras, com alvos de 44px', async () => {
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
    for (const header of ['Aparelho', 'Desde', 'Último uso', 'Prazo'])
      expect(screen.getByRole('columnheader', { name: header })).toBeTruthy()
    expect(screen.getByText(/^Vence /)).toBeTruthy()
    expect(screen.getByText('Acesso terminou')).toBeTruthy()
    // O que terminou não renova: autoriza de novo, com o nome já escrito.
    const again = screen.getByRole('button', { name: 'Autorizar de novo: Tablet' })
    expect(again.className).toContain('min-h-11')
    fireEvent.click(again)
    expect((screen.getByLabelText('Nome do aparelho') as HTMLInputElement).value).toBe('Tablet')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    // Alvos de toque de 44px: o Renovar e o menu de cada aparelho.
    for (const renew of screen.getAllByRole('button', { name: 'Renovar prazo' }))
      expect(renew.className).toContain('min-h-11')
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
    expect(await screen.findByText('Não deu para ler agora')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Autorizar aparelho' }).hasAttribute('disabled'),
      ).toBe(false),
    )
    expect(attempts).toBe(2)
    expect(screen.queryByText('Não deu para ler agora') === null).toBe(true)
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
    expect(screen.getByText(/^Até /)).toBeTruthy()
    expect(Boolean(screen.queryByText(/próprio perfil neste aparelho/))).toBe(false)
    expect(screen.queryByText('Este navegador') === null).toBe(true)
    // Com um aparelho valendo, o aviso de "ainda não tem aparelho" sai.
    expect(screen.queryByText(/ainda não tem aparelho de casa autorizado/) === null).toBe(true)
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
    fireEvent.click(screen.getByRole('button', { name: 'Pronto, já digitei' }))
    expect(await screen.findByText(/Computador de casa já pode abrir o Kids de André/)).toBeTruthy()
    expect(screen.queryByLabelText('Código para copiar')).toBeNull()
  })
})

describe('aparelhos com a leitura do servidor (Mesa da família, lote 3)', () => {
  test('não lê de novo, mostra o aviso sem aparelho e a linha dos tablets da escola', async () => {
    install(() => Response.json({ ok: true }))
    const fetchMock = globalThis.fetch as unknown as { mock: { calls: unknown[] } }
    render(
      <StudyDeviceManager
        profileId={profileId}
        name="André"
        accountId="parent"
        escola
        inicial={{ state: 'ok', value: { grants: [], pinRequired: null } }}
      />,
    )
    expect(screen.getByText(/André ainda não tem aparelho de casa autorizado/)).toBeTruthy()
    expect(screen.getByRole('cell', { name: /Tablets da escola/ })).toBeTruthy()
    expect(screen.getByText('A escola decide')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Autorizar aparelho' }).hasAttribute('disabled'),
    ).toBe(false)
    expect(fetchMock.mock.calls).toHaveLength(0)
  })

  test('a leitura que falhou no servidor diz que não deu para ler, sem fingir lista vazia', () => {
    install(() => Response.json({ ok: true }))
    render(
      <StudyDeviceManager
        profileId={profileId}
        name="André"
        accountId="parent"
        inicial={{ state: 'falhou' }}
      />,
    )
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.queryByText(/ainda não tem aparelho/) === null).toBe(true)
  })

  test('o login antigo leva a entrar de novo e volta à aba Limites e aparelhos', async () => {
    install((path) =>
      path.includes('/grants?')
        ? Response.json({ grants: [] })
        : Response.json(
            { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'x' } },
            { status: 403 },
          ),
    )
    await renderManager()
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar aparelho' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gerar código' }))
    // Mesa da família, lote 7: o link é a reserva sem JS; o clique abre o diálogo no lugar.
    const link = await screen.findByRole('link', { name: 'Confirmar que é você' })
    expect(link.getAttribute('href')).toBe(
      `/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/crianca/${profileId}?aba=limites`)}&acao=autorizar-aparelho`,
    )
    fireEvent.click(link)
    const confirmar = await screen.findByRole('dialog', { name: 'Confirme que é você' })
    expect(confirmar.textContent?.includes('Você pediu: autorizar um aparelho para')).toBe(true)
  })
})
