import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { LiveCatalogView } from '@sistemazero/core/live'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { WorkshopPurchaseClient } from '../src/components/familia/account/subscribe/workshop-purchase-client'
import { formationText, WorkshopOffers } from '../src/components/familia/parents/workshop-offers'
import { ingressoDeOficinaHref } from '../src/lib/familia-routes'
import { EMPTY_PAYER, phaseCopy, readCohortId } from '../src/lib/family-subscribe'
import {
  childId,
  cohortId,
  orderId,
  orderView,
  payer,
  viewerId,
  workshopQuoteView,
} from './fixtures/family-subscribe'

/**
 * O ingresso da oficina oficial pela conta (proposta Família, Etapa 4): a vitrine das turmas à
 * venda em Minha família › Oficinas e a compra em `/conta/oficina`. A vaga é reservada para a
 * criança escolhida; o preço, os encontros e o texto vêm da reserva.
 */
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; viewer: string | null; body: unknown }
let calls: Call[] = []

function install(routes: Record<string, (body: unknown) => Response | Promise<Response>>) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({
        path,
        method: init?.method ?? 'GET',
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
        body,
      })
      const route = Object.entries(routes).find(([prefix]) => path.startsWith(prefix))
      return route
        ? route[1](body)
        : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
  document.head.innerHTML = ''
})

const posts = (prefix: string) =>
  calls.filter((call) => call.method === 'POST' && call.path.startsWith(prefix))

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

function fillPayer() {
  const set = (label: string | RegExp, value: string) =>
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
}

describe('ingresso da oficina: as regras', () => {
  test('a turma na URL, o endereço da compra e a frase do pedido', () => {
    expect(readCohortId(cohortId.toUpperCase())).toBe(cohortId)
    expect(readCohortId('x')).toBeNull()
    expect(ingressoDeOficinaHref(cohortId)).toBe(`/conta/oficina?turma=${cohortId}`)
    expect(phaseCopy('workshop', 'done').title).toBe('Vaga confirmada')
    // O que não é da oficina continua a frase de sempre.
    expect(phaseCopy('workshop', 'pix')).toEqual(phaseCopy('subscription', 'pix'))
  })
})

describe('ingresso da oficina: a vitrine', () => {
  test('a turma com mínimo mostra quantas crianças, o prazo e a devolução; a confirmada, só isso', () => {
    const forming = {
      timeZone: 'America/Sao_Paulo',
      formation: {
        state: 'forming' as const,
        minimumPaidSeats: 4,
        decisionAt: '2026-11-11T17:00:00.000Z',
        paidSeats: 1,
      },
    }
    expect(formationText(forming)).toBe(
      'A turma acontece com pelo menos 4 crianças. Se não completar até 11 de novembro, às 14:00, ela é cancelada e o valor volta inteiro para quem pagou.',
    )
    expect(
      formationText({ ...forming, formation: { ...forming.formation, state: 'confirmed' } }),
    ).toBe('Turma confirmada.')
    expect(formationText({ timeZone: 'America/Sao_Paulo' })).toBeNull()
  })

  const catalog = (over: Partial<LiveCatalogView> = {}): LiveCatalogView => ({
    programs: [],
    cohorts: [],
    sessions: [],
    enrollments: [],
    offers: [
      {
        cohortId,
        title: 'Jogos de sábado',
        courseTitle: 'Meu primeiro jogo',
        timeZone: 'America/Sao_Paulo',
        deliveryMode: 'online_live',
        occurrencePriceCents: 8990,
        groupOccurrencePriceCents: null,
        capacity: 6,
        empty: true,
        occurrences: workshopQuoteView().occurrences.map(({ startsAt, endsAt }) => ({
          startsAt,
          endsAt,
        })),
        full: false,
      },
    ],
    ...over,
  })

  test('cada turma à venda mostra os encontros, o preço e o link da compra', async () => {
    install({ '/api/familia/live/enrollments': () => Response.json(catalog()) })
    render(<WorkshopOffers />)
    expect(await screen.findByText('Jogos de sábado')).toBeTruthy()
    expect(screen.getByText(/R\$ 89,90 por encontro/)).toBeTruthy()
    expect(screen.getByText(/R\$ 179,80 no total/)).toBeTruthy()
    expect(screen.getByText('Online ao vivo')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Comprar o ingresso' }).getAttribute('href')).toBe(
      ingressoDeOficinaHref(cohortId),
    )
  })

  test('turma completa fica sem o botão; sem turma à venda, nada aparece', async () => {
    install({
      '/api/familia/live/enrollments': () =>
        Response.json(catalog({ offers: [{ ...catalog().offers![0]!, full: true }] })),
    })
    const { unmount } = render(<WorkshopOffers />)
    expect(await screen.findByText(/Turma completa agora/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Comprar o ingresso' }) === null).toBe(true)
    unmount()
    install({ '/api/familia/live/enrollments': () => Response.json(catalog({ offers: [] })) })
    const empty = render(<WorkshopOffers />)
    await waitFor(() => expect(calls.length).toBe(1))
    expect(empty.container.textContent).toBe('')
  })
})

describe('ingresso da oficina: a compra', () => {
  test('escolhe a criança, reserva a vaga e paga no Pix com o texto aceito', async () => {
    install({
      '/api/familia/learners': directory,
      // O funil devolve a operação da reserva que recebeu.
      '/api/familia/conta/oficinas/cotacao': (body) =>
        Response.json(
          workshopQuoteView({ operationId: (body as { operationId: string }).operationId }),
        ),
      '/api/familia/conta/oficinas/pedido': () => Response.json(orderView()),
      '/api/familia/conta/assinatura/estado': () => Response.json(orderView()),
    })
    render(
      <WorkshopPurchaseClient
        viewerId={viewerId}
        cohortId={cohortId}
        initialOrderId={null}
        initialPayer={EMPTY_PAYER}
      />,
    )
    fireEvent.click(await screen.findByRole('radio', { name: 'Bia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reservar a vaga' }))
    expect(await screen.findByText('Total hoje')).toBeTruthy()
    const [quoted] = posts('/api/familia/conta/oficinas/cotacao')
    expect(quoted?.viewer).toBe(viewerId)
    expect(quoted?.body).toMatchObject({ cohortId, profileId: childId })
    expect(screen.getByText(workshopQuoteView().terms.text)).toBeTruthy()
    expect(screen.getByText('7 dias para desistir da compra.')).toBeTruthy()

    fillPayer()
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar R\$ 179,80/ }))
    expect(
      await screen.findByText('Para comprar, marque que leu e aceita o ingresso.'),
    ).toBeTruthy()
    expect(posts('/api/familia/conta/oficinas/pedido')).toHaveLength(0)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Li e aceito o ingresso.' }))
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar R\$ 179,80/ }))
    await waitFor(() => expect(posts('/api/familia/conta/oficinas/pedido')).toHaveLength(1))
    const [ordered] = posts('/api/familia/conta/oficinas/pedido')
    expect(ordered?.viewer).toBe(viewerId)
    expect(ordered?.body).toMatchObject({
      operationId: (quoted?.body as { operationId: string }).operationId,
      cohortId,
      profileId: childId,
      termsVersion: workshopQuoteView().terms.version,
      termsSha256: workshopQuoteView().terms.sha256,
      payment: { kind: 'pix' },
    })
    await waitFor(() => expect(window.location.search).toContain(`pedido=${orderId}`))
  })

  test('a recusa da reserva aparece com a frase do funil e a volta às oficinas', async () => {
    install({
      '/api/familia/learners': directory,
      '/api/familia/conta/oficinas/cotacao': () =>
        Response.json(
          {
            error: { code: 'FAMILY_ORDER_CONFLICT', message: 'Esta turma já está completa.' },
          },
          { status: 409 },
        ),
    })
    render(
      <WorkshopPurchaseClient
        viewerId={viewerId}
        cohortId={cohortId}
        initialOrderId={null}
        initialPayer={EMPTY_PAYER}
      />,
    )
    fireEvent.click(await screen.findByRole('radio', { name: 'Bia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reservar a vaga' }))
    expect(await screen.findByText('Esta turma já está completa.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voltar às oficinas' }).getAttribute('href')).toBe(
      '/minha-familia/fazer-junto',
    )
    expect(posts('/api/familia/conta/oficinas/pedido')).toHaveLength(0)
  })
})
