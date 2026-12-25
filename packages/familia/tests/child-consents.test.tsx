import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { ConsentPurpose } from '@sistemazero/core/consents'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/(app)/minha-familia/_components/child-limits'
import { ParentConsentCard } from '../src/app/(app)/minha-familia/_components/consent-card'
import { EscolhasIniciais } from '../src/components/familia/crianca/escolhas-iniciais'
import { PilotoDaFamilia } from '../src/components/familia/crianca/piloto-da-familia'
import { RetirarDoMural } from '../src/components/familia/crianca/retirar-do-mural'

// O cartão de uma autorização (P1-02 A7), que a aba Autorizações abre num diálogo (Mesa da família,
// lote 3): lê o texto pelo BFF de consentimentos, grava a decisão e não mostra botão numa sessão
// recusada (suporte). A lista da aba está em `crianca-autorizacoes-aba.test.tsx`.

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'
const POLICY = '22222222-2222-4222-8222-222222222222'
const USER = '33333333-3333-4333-8333-333333333333'
const SHA = 'a'.repeat(64)

afterEach(() => {
  globalThis.fetch = originalFetch
})

function serve(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      return handler(url, init)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

function review(overrides: Record<string, unknown> = {}) {
  return {
    selection: { profileId: PERFIL, purpose: 'conversational_ai', context: { kind: 'platform' } },
    policy: {
      id: POLICY,
      purpose: 'conversational_ai',
      contextKind: 'platform',
      policyVersion: '2026-12-01',
      textVersion: '2026-12-01',
      textSha256: SHA,
      textBody: 'O Zappy conversa sobre a aula.',
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
    ...overrides,
  }
}

const PLATFORM = { kind: 'platform' } as const
function card(purpose: ConsentPurpose) {
  return render(<ParentConsentCard profileId={PERFIL} purpose={purpose} context={PLATFORM} />)
}

describe('autorizações da criança', () => {
  test.each([
    'document',
    'storage',
  ] as const)('troca de sessão retira texto, escolhas e comandos do cartão: %s', async (eventKind) => {
    const calls = serve(() => Response.json(review()))
    card('conversational_ai')
    await screen.findByText('O Zappy conversa sobre a aula.')
    fireEvent.click(screen.getByRole('checkbox'))
    await act(async () => {
      window.dispatchEvent(
        eventKind === 'document'
          ? new Event('sz:session-changed')
          : new StorageEvent('storage', {
              key: 'sz:kids:session-change',
              newValue: 'outra-sessao',
            }),
      )
    })
    expect(screen.queryByText('O Zappy conversa sobre a aula.') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Autorizar esta versão' }) === null).toBe(true)
    expect(calls).toHaveLength(1)
  })

  test('troca de sessão cancela a leitura e descarta o texto que chega depois', async () => {
    const deferred = Promise.withResolvers<Response>()
    const calls = serve(() => deferred.promise)
    card('conversational_ai')
    await waitFor(() => expect(calls).toHaveLength(1))
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
    })
    expect(calls[0]?.init?.signal?.aborted).toBe(true)
    await act(async () => {
      deferred.resolve(Response.json(review()))
    })
    expect(screen.queryByText('O Zappy conversa sobre a aula.') === null).toBe(true)
  })

  test('Auth abre enquanto Members está pendente e a decisão permanece aberta quando os limites chegam', async () => {
    const controls = Promise.withResolvers<Response>()
    const calls = serve((url) => {
      if (url.endsWith('/controls')) return controls.promise
      if (url.endsWith('/usage')) return Response.json({}, { status: 503 })
      return Response.json(review())
    })
    // Redesenho do Realizador (12/12/2026): Limites e Autorizações são abas vizinhas; as duas
    // leituras seguem independentes.
    render(
      <>
        <ChildLimits profileId={PERFIL} name="Gabriel" />
        <ParentConsentCard profileId={PERFIL} purpose="conversational_ai" context={PLATFORM} />
      </>,
    )
    expect(screen.getByText('Abrindo os limites…')).toBeTruthy()
    await screen.findByText('O Zappy conversa sobre a aula.')
    expect(calls.filter((call) => call.url.includes('/consents?'))).toHaveLength(1)
    controls.resolve(Response.json({ controls: DEFAULT_PARENT_CONTROLS }))
    await screen.findByRole('switch', { name: /Deixar Gabriel conversar com o Zappy/ })
    await waitFor(() => expect(screen.queryByText('Abrindo os limites…') === null).toBe(true))
    expect(screen.getByText('O Zappy conversa sobre a aula.')).toBeTruthy()
    expect(calls.filter((call) => call.url.includes('/consents?'))).toHaveLength(1)
  })

  test('abre a finalidade, lê o texto e registra o aceite', async () => {
    let decided = false
    const calls = serve((url, init) => {
      if (init?.method === 'POST') {
        decided = true
        const body = JSON.parse(String(init.body))
        return Response.json(
          {
            id: '44444444-4444-4444-8444-444444444444',
            profileId: PERFIL,
            userId: USER,
            purpose: body.purpose,
            context: body.context,
            decision: body.decision,
            sequence: body.expectedSequence + 1,
            guardianAuthorizationVersion: 3,
            authorityDecisionRef: '55555555-5555-4555-8555-555555555555',
            replacesDecisionId: body.replacesDecisionId,
            policyId: POLICY,
            policyVersion: '2026-12-01',
            textVersion: '2026-12-01',
            textSha256: SHA,
            createdAt: '2026-12-02T12:00:00.000Z',
            expiresAt: null,
          },
          { status: 201 },
        )
      }
      expect(url).toContain(`/api/familia/children/${PERFIL}/consents?`)
      return Response.json(
        decided
          ? review({
              ownDecision: {
                id: '44444444-4444-4444-8444-444444444444',
                decision: 'allow',
                sequence: 1,
                policyId: POLICY,
                policyVersion: '2026-12-01',
                textVersion: '2026-12-01',
                createdAt: '2026-12-02T12:00:00.000Z',
                expiresAt: null,
              },
              effective: { state: 'allowed', reason: 'current_consent' },
            })
          : review(),
      )
    })
    card('conversational_ai')
    await screen.findByText('O Zappy conversa sobre a aula.')
    const get = new URL(calls[0]?.url ?? '', 'https://kids.test')
    expect(get.searchParams.get('purpose')).toBe('conversational_ai')
    expect(get.searchParams.get('contextKind')).toBe('platform')
    expect(get.searchParams.has('contextId')).toBe(false)
    const authorize = screen.getByRole('button', { name: 'Autorizar esta versão' })
    expect((authorize as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(authorize)
    await screen.findByText('Autorizado: Conversa com o Zappy.')
    const post = calls.find((call) => call.init?.method === 'POST')
    expect(post?.url).toBe(`/api/familia/children/${PERFIL}/consents`)
    const body = JSON.parse(String(post?.init?.body))
    expect(body).toMatchObject({
      profileId: PERFIL,
      purpose: 'conversational_ai',
      context: { kind: 'platform' },
      decision: 'allow',
      expectedSequence: 0,
      replacesDecisionId: null,
      policyId: POLICY,
    })
    await screen.findByRole('button', { name: 'Retirar meu aceite' })
    // O Desfazer de 8 s registra a retirada do aceite (outra decisão; o registro fica).
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(() =>
      expect(calls.filter((call) => call.init?.method === 'POST').length === 2).toBe(true),
    )
    const desfeito = JSON.parse(
      String(calls.filter((call) => call.init?.method === 'POST')[1]?.init?.body),
    )
    expect(desfeito).toMatchObject({
      decision: 'withdraw',
      expectedSequence: 1,
      replacesDecisionId: '44444444-4444-4444-8444-444444444444',
      policyId: POLICY,
    })
  })

  test('sem texto publicado não há botão de decidir', async () => {
    serve(() =>
      Response.json(
        review({
          selection: {
            profileId: PERFIL,
            purpose: 'voice_messages',
            context: { kind: 'platform' },
          },
          policy: null,
          canAllow: false,
          effective: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
        }),
      ),
    )
    card('voice_messages')
    await screen.findByText(/Não há um texto publicado/)
    expect(screen.queryByRole('button', { name: /Autorizar|Não autorizar/ }) === null).toBe(true)
  })

  test('a sessão de suporte recebe a recusa e não vê botões', async () => {
    serve(() =>
      Response.json({ error: { code: 'PARENT_SESSION_REQUIRED', message: 'x' } }, { status: 403 }),
    )
    card('live_camera')
    await screen.findByText(/Use a própria sessão do responsável/)
    expect(screen.queryByRole('button', { name: /Autorizar|Não autorizar|Retirar/ }) === null).toBe(
      true,
    )
  })

  test('login antigo pede para entrar de novo antes de aceitar', async () => {
    serve(() => Response.json(review({ reauthenticationRequired: true, canAllow: false })))
    card('conversational_ai')
    const link = await screen.findByRole('link', { name: 'Confirmar que é você para decidir' })
    expect(link.getAttribute('href')?.startsWith('/minha-familia/confirmar?next=')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Autorizar esta versão' }) === null).toBe(true)
  })
})

test('cadastro inicia privado, salva só escolhas explícitas e exige recibos', async () => {
  const concluir = mock(() => {})
  const calls = serve((url, init) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body))
      return Response.json(
        {
          id: '44444444-4444-4444-8444-444444444444',
          profileId: PERFIL,
          userId: USER,
          purpose: body.purpose,
          context: body.context,
          decision: body.decision,
          sequence: body.expectedSequence + 1,
          guardianAuthorizationVersion: 3,
          authorityDecisionRef: '55555555-5555-4555-8555-555555555555',
          replacesDecisionId: body.replacesDecisionId,
          policyId: POLICY,
          policyVersion: '2026-12-01',
          textVersion: '2026-12-01',
          textSha256: SHA,
          createdAt: '2026-12-02T12:00:00.000Z',
          expiresAt: null,
        },
        { status: 201 },
      )
    }
    if (!url.includes('consents?'))
      return Response.json({
        controls: {
          ...DEFAULT_PARENT_CONTROLS,
          aiChat: false,
          recordedVoices: init?.method === 'PUT',
        },
      })
    const purpose = new URL(url, 'https://familia.test').searchParams.get('purpose')
    return Response.json(
      review({
        selection: { ...review().selection, purpose },
        policy: { ...review().policy, purpose },
      }),
    )
  })
  render(
    <EscolhasIniciais perfil={PERFIL} nome="Teste" concluir={concluir} permissoes={() => {}} />,
  )
  const botoes = screen.getAllByRole('switch')
  expect(botoes).toHaveLength(4)
  await waitFor(() => expect(botoes.every((el) => !(el as HTMLButtonElement).disabled)).toBe(true))
  expect(botoes.every((el) => el.getAttribute('aria-checked') === 'false')).toBe(true)
  fireEvent.click(botoes[0]!)
  fireEvent.click(botoes[3]!)
  fireEvent.click(screen.getByText('Salvar e continuar'))
  await waitFor(() => expect(concluir).toHaveBeenCalledTimes(1))
  expect(calls.filter((c) => c.init?.body).map((c) => JSON.parse(String(c.init?.body)))).toEqual([
    expect.objectContaining({
      purpose: 'social_publication',
      decision: 'allow',
      profileId: PERFIL,
    }),
    { recordedVoices: true },
  ])
})
test('chave antiga não indica autorização do Zappy sem termo vigente no cadastro', async () => {
  const concluir = mock(() => {})
  const calls = serve((url) => {
    if (!url.includes('consents?'))
      return Response.json({
        controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: true, recordedVoices: false },
        zappyInTools: true,
      })
    const purpose = new URL(url, 'https://familia.test').searchParams.get('purpose')
    if (purpose === 'conversational_ai')
      return Response.json(
        review({
          policy: null,
          effective: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
          canAllow: false,
        }),
      )
    return Response.json(
      review({
        selection: { ...review().selection, purpose },
        policy: { ...review().policy, purpose },
      }),
    )
  })
  render(
    <EscolhasIniciais perfil={PERFIL} nome="Teste" concluir={concluir} permissoes={() => {}} />,
  )
  const salvar = screen.getByText('Salvar e continuar') as HTMLButtonElement
  await waitFor(() => expect(salvar.disabled).toBe(false))
  const conversa = screen.getByRole('switch', { name: 'Conversar com o Zappy' })
  expect(conversa.getAttribute('aria-checked')).toBe('false')
  expect((conversa as HTMLButtonElement).disabled).toBe(true)
  expect(screen.queryByText(/Já autorizado/)).toBeNull()
  fireEvent.click(salvar)
  await waitFor(() => expect(concluir).toHaveBeenCalledTimes(1))
  expect(calls.filter((chamada) => chamada.init?.body)).toHaveLength(0)
})

test('retirada exige confirmação, confere o jogo e fecha o diálogo', async () => {
  const calls = serve(() => Response.json({ playId: USER, retirado: true }))
  render(
    <PilotoDaFamilia value>
      <RetirarDoMural perfil={PERFIL} titulo="Pong" playId={USER} />
    </PilotoDaFamilia>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Retirar do Mural/ }))
  expect(calls).toHaveLength(0)
  fireEvent.click(screen.getByText('Confirmar retirada'))
  await screen.findByText(/Fora do Mural/)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(calls[0]?.url).toBe(`/api/familia/children/${PERFIL}/mural-pedidos/${USER}/decisao`)
  expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ decisao: 'retirar' })
})
