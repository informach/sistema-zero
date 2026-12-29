import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { WorkshopGroupPurchaseClient } from '../src/components/familia/account/subscribe/workshop-group-purchase-client'
import {
  GroupInvitationClient,
  invitationTokenOf,
} from '../src/components/familia/parents/group-invitation-client'
import { WorkshopGroups } from '../src/components/familia/parents/workshop-groups'
import { conviteDeOficinaHref, turmaInteiraHref } from '../src/lib/familia-routes'
import { EMPTY_PAYER, phaseCopy } from '../src/lib/family-subscribe'
import {
  childId,
  cohortId,
  orderId,
  orderView,
  payer,
  viewerId,
  workshopGroupQuoteView,
  workshopQuoteView,
} from './fixtures/family-subscribe'

/**
 * A turma exclusiva no Família (proposta Família, Etapa 4, decisão preservada 9): comprar a turma
 * inteira, convidar as famílias pelos lugares e a família convidada aceitar com a própria criança.
 */
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown }
let calls: Call[] = []

function install(routes: Record<string, (body: unknown) => Response | Promise<Response>>) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({ path, method: init?.method ?? 'GET', body })
      const route = Object.entries(routes).find(([prefix]) => path.startsWith(prefix))
      return route
        ? route[1](body)
        : Response.json({ error: { code: 'NOT_FOUND', message: 'Não achado.' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

// O endereço da página (com o fragmento do convite) só nos testes do convite; volta ao original.
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const originalHref = window.location.href
const openInvitation = (href: string) => happy?.setURL(`https://familia.test${href}`)

afterEach(() => {
  globalThis.fetch = originalFetch
  happy?.setURL(originalHref)
})

const posts = (prefix: string) =>
  calls.filter((call) => call.method === 'POST' && call.path.startsWith(prefix))
const TOKEN = `${cohortId}.${'11111111-cccc-4111-8111-111111111111'}.${'s'.repeat(43)}`
const slot = (id: string, state: 'empty' | 'invited' | 'accepted') =>
  state === 'invited'
    ? { slotId: id, state, expiresAt: '2099-12-12T17:00:00.000Z' }
    : { slotId: id, state }
const SLOT_A = 'aaaaaaaa-1111-4aaa-8aaa-aaaaaaaaaaaa'
const SLOT_B = 'bbbbbbbb-1111-4bbb-8bbb-bbbbbbbbbbbb'

describe('turma exclusiva: as regras', () => {
  test('os endereços, o convite no fragmento e a frase do pedido', () => {
    expect(turmaInteiraHref(cohortId)).toBe(`/conta/oficina?turma=${cohortId}&inteira=1`)
    expect(conviteDeOficinaHref(TOKEN)).toBe(`/convite/oficina#${encodeURIComponent(TOKEN)}`)
    expect(invitationTokenOf(`#${encodeURIComponent(TOKEN)}`)).toBe(TOKEN)
    expect(invitationTokenOf('#curto')).toBeNull()
    expect(phaseCopy('workshop-group', 'done').title).toBe('Turma confirmada')
  })
})

describe('turma exclusiva: a compra', () => {
  test('reserva a turma inteira, sem criança, e paga com o texto aceito', async () => {
    install({
      '/api/familia/conta/oficinas/turma/cotacao': (body) =>
        Response.json(
          workshopGroupQuoteView({ operationId: (body as { operationId: string }).operationId }),
        ),
      '/api/familia/conta/oficinas/turma/pedido': () => Response.json(orderView()),
      '/api/familia/conta/assinatura/estado': () => Response.json(orderView()),
    })
    render(
      <WorkshopGroupPurchaseClient
        viewerId={viewerId}
        cohortId={cohortId}
        initialOrderId={null}
        initialPayer={EMPTY_PAYER}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reservar a turma inteira' }))
    expect(await screen.findByText('Para até 6 crianças convidadas por você.')).toBeTruthy()
    const [quoted] = posts('/api/familia/conta/oficinas/turma/cotacao')
    expect(quoted?.body).toEqual({
      operationId: (quoted?.body as { operationId: string }).operationId,
      cohortId,
    })
    const set = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    set('Nome completo', payer.name)
    set('CPF', '529.982.247-25')
    set('Data de nascimento', payer.birth)
    set('Telefone com DDD', '(11) 99999-8888')
    set('CEP', '01001-000')
    set('Rua', payer.address.street)
    set('Número', payer.address.number)
    set('Bairro', payer.address.neighborhood)
    set('Cidade', payer.address.city)
    set('Estado', payer.address.state)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Li e aceito a compra da turma.' }))
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar R\$ 798,00/ }))
    await waitFor(() => expect(posts('/api/familia/conta/oficinas/turma/pedido')).toHaveLength(1))
    const [ordered] = posts('/api/familia/conta/oficinas/turma/pedido')
    expect(ordered?.body).toMatchObject({
      cohortId,
      termsSha256: workshopGroupQuoteView().terms.sha256,
      payment: { kind: 'pix' },
    })
    expect('profileId' in (ordered?.body as object)).toBe(false)
    await waitFor(() => expect(window.location.search).toContain(`pedido=${orderId}`))
  })
})

describe('turma exclusiva: os lugares de quem comprou', () => {
  const groups = (
    slots: ReturnType<typeof slot>[],
    started = false,
    extra: Record<string, unknown> = {},
  ) => ({
    groups: [
      {
        groupBookingId: workshopGroupQuoteView().groupBookingId,
        cohortId,
        status: 'confirmed',
        current: true,
        expiresAt: '2099-12-05T13:00:00.000Z',
        title: 'Jogos de sábado',
        timeZone: 'America/Sao_Paulo',
        deliveryMode: 'online_live',
        capacity: slots.length,
        groupOccurrencePriceCents: 39900,
        occurrences: workshopQuoteView().occurrences.map((item) => ({
          ...item,
          sessionId: item.occurrenceId,
        })),
        started,
        slots,
        ...extra,
      },
    ],
  })

  test('cada lugar com o estado mínimo; o convite aparece uma vez para copiar', async () => {
    let current = [slot(SLOT_A, 'empty'), slot(SLOT_B, 'accepted')]
    install({
      [`/api/familia/live/groups/${cohortId}/slots/${SLOT_A}/invite`]: () => {
        current = [slot(SLOT_A, 'invited'), slot(SLOT_B, 'accepted')]
        return Response.json({
          slotId: SLOT_A,
          token: TOKEN,
          expiresAt: '2099-12-12T17:00:00.000Z',
        })
      },
      '/api/familia/live/groups': () => Response.json(groups(current)),
    })
    render(<WorkshopGroups viewerId={viewerId} />)
    expect(await screen.findByText('Lugar 1: Lugar livre')).toBeTruthy()
    expect(screen.getByText('Lugar 2: Criança confirmada')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Gerar convite' }))
    const link = (await screen.findByLabelText(/Link do convite/)) as HTMLInputElement
    expect(link.value).toBe(`${window.location.origin}${conviteDeOficinaHref(TOKEN)}`)
    expect(await screen.findByText(/Lugar 1: Convite enviado/)).toBeTruthy()
  })

  test('liberar pede confirmação; depois do início não há ações', async () => {
    install({
      [`/api/familia/live/groups/${cohortId}/slots/${SLOT_B}/release`]: () =>
        Response.json(slot(SLOT_B, 'empty')),
      '/api/familia/live/groups': () =>
        Response.json(groups([slot(SLOT_A, 'empty'), slot(SLOT_B, 'accepted')])),
    })
    const view = render(<WorkshopGroups viewerId={viewerId} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Liberar o lugar' }))
    expect(screen.getByText(/o valor não é devolvido/)).toBeTruthy()
    expect(posts('/api/familia/live/groups')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar: liberar o lugar' }))
    await waitFor(() =>
      expect(posts(`/api/familia/live/groups/${cohortId}/slots/${SLOT_B}/release`)).toHaveLength(1),
    )
    view.unmount()
    install({
      '/api/familia/live/groups': () =>
        Response.json(groups([slot(SLOT_A, 'empty'), slot(SLOT_B, 'accepted')], true)),
    })
    render(<WorkshopGroups viewerId={viewerId} />)
    expect(await screen.findByText(/Os encontros começaram/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Gerar convite' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Liberar o lugar' }) === null).toBe(true)
  })

  test('a desistência em até 7 dias: pede confirmação, cancela a turma e mostra a devolução', async () => {
    let desistiu = false
    install({
      '/api/familia/conta/oficinas/turma/desistir': () => {
        desistiu = true
        return Response.json({
          cohortId,
          state: 'refunded',
          withdrawnAt: '2026-11-10T09:00:00.000Z',
          totalCents: 79_800,
          refundedCents: 79_800,
          note: null,
        })
      },
      '/api/familia/live/groups': () =>
        Response.json(
          desistiu
            ? groups([slot(SLOT_A, 'empty')], false, {
                status: 'withdrawn',
                withdrawUntil: null,
                withdrawnAt: '2026-11-10T09:00:00.000Z',
              })
            : groups([slot(SLOT_A, 'accepted')], false, {
                withdrawUntil: '2099-12-12T12:00:00.000Z',
              }),
        ),
    })
    render(<WorkshopGroups viewerId={viewerId} />)
    expect(await screen.findByText(/receber o valor de volta até/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Desistir da turma' }))
    expect(screen.getByText(/as crianças convidadas saem/)).toBeTruthy()
    expect(posts('/api/familia/conta/oficinas/turma/desistir')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar a desistência' }))
    expect(
      await screen.findByText(/o valor foi devolvido pela mesma forma de pagamento/),
    ).toBeTruthy()
    expect(posts('/api/familia/conta/oficinas/turma/desistir')[0]?.body).toEqual({ cohortId })
    expect(await screen.findByText(/Você desistiu desta turma/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Desistir da turma' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Gerar convite' }) === null).toBe(true)
  })

  test('sem prazo (passou dos 7 dias ou começou), não há botão de desistir', async () => {
    install({
      '/api/familia/live/groups': () =>
        Response.json(groups([slot(SLOT_A, 'empty')], false, { withdrawUntil: null })),
    })
    render(<WorkshopGroups viewerId={viewerId} />)
    expect(await screen.findByText('Lugar 1: Lugar livre')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Desistir da turma' }) === null).toBe(true)
  })
})

describe('turma exclusiva: o convite', () => {
  const preview = {
    cohortId,
    title: 'Jogos de sábado',
    courseTitle: 'Meu primeiro jogo',
    audience: 'kids',
    timeZone: 'America/Sao_Paulo',
    deliveryMode: 'online_live',
    occurrences: workshopQuoteView().occurrences.map(({ startsAt, endsAt }) => ({
      startsAt,
      endsAt,
    })),
  }
  const directory = () =>
    Response.json({
      profiles: [
        {
          kind: 'legacy_profile',
          profile: {
            id: childId,
            admissionState: 'ready',
            name: 'Bia',
            publicNickname: null,
            identityConfirmed: true,
            avatarUrl: null,
            whatsapp: null,
            birthDate: null,
            publicProfileEnabled: false,
            voiceInputEnabled: false,
            sortOrder: 0,
          },
        },
      ],
      nextCursor: null,
    })

  test('a família vê a oficina, escolhe a própria criança e aceita; o link sai da barra', async () => {
    openInvitation(conviteDeOficinaHref(TOKEN))
    install({
      '/api/familia/live/invitations/preview': () => Response.json(preview),
      '/api/familia/live/invitations/accept': () =>
        Response.json({ enrollmentId: orderId, cohortId, grantIds: [] }),
      '/api/familia/learners': directory,
    })
    render(<GroupInvitationClient viewerId={viewerId} />)
    expect(await screen.findByText('Jogos de sábado')).toBeTruthy()
    expect(window.location.hash).toBe('')
    expect(posts('/api/familia/live/invitations/preview')[0]?.body).toEqual({ token: TOKEN })
    fireEvent.click(await screen.findByRole('radio', { name: 'Bia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aceitar o convite' }))
    expect(await screen.findByText('Pronto, a vaga está confirmada.')).toBeTruthy()
    expect(posts('/api/familia/live/invitations/accept')[0]?.body).toEqual({
      token: TOKEN,
      learnerId: childId,
    })
  })

  test('convite usado, vencido ou trocado mostra a frase e não pede criança', async () => {
    openInvitation(conviteDeOficinaHref(TOKEN))
    install({
      '/api/familia/live/invitations/preview': () =>
        Response.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }),
    })
    render(<GroupInvitationClient viewerId={viewerId} />)
    expect(await screen.findByText(/Este convite não vale mais/)).toBeTruthy()
    expect(calls.some((call) => call.path.startsWith('/api/familia/learners'))).toBe(false)
  })
})
