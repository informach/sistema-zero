import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MultiplayerClient } = await import(
  '../src/app/admin/conteudo/multiplayer/multiplayer-client'
)
const frases = await import('../src/lib/multiplayer-admin')

// MP-48 (pranchas Admin-Salas, Admin-Denuncias e Admin-Uso): a tela e as frases.

const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
const REPORT = '9c0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
const ANA = '11111111-1111-4111-8111-111111111111'
const LEO = '22222222-2222-4222-8222-222222222222'
const SOUZA = '33333333-3333-4333-8333-333333333333'
const CORUJA = '55555555-5555-4555-8555-555555555555'
const PRADO = '66666666-6666-4666-8666-666666666666'
const MARTA = '77777777-7777-4777-8777-777777777777'

const people = {
  [ANA]: { name: 'Ana', family: 'Família Souza', team: false },
  [LEO]: { name: 'Leo', family: 'Família Souza', team: false },
  [SOUZA]: { name: 'Paula Souza', family: 'Família Souza', team: false },
  [CORUJA]: { name: 'Bia', family: 'Família Prado', team: false },
  [PRADO]: { name: 'Marta Prado', family: 'Família Prado', team: false },
}

const agora = new Date()
const report = {
  id: REPORT,
  reason: 'unexpected-player' as const,
  status: 'open' as const,
  createdAt: new Date(agora.getTime() - 3 * 60_000).toISOString(),
  closedAt: null,
  decision: null,
  reporter: { profileId: LEO, slot: 2 },
  room: {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d' as const,
    projectId: 'coleta',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' as const },
    open: true,
    state: 'playing' as const,
    openedAt: new Date(agora.getTime() - 21 * 60_000).toISOString(),
    closedAt: null,
    participants: [
      {
        slot: 1,
        profileId: ANA,
        accountId: SOUZA,
        audience: 'kids' as const,
        label: null,
        author: true,
        host: true,
        present: true,
        entry: { via: 'host' as const, guardianAccountId: null },
      },
      {
        slot: 2,
        profileId: LEO,
        accountId: SOUZA,
        audience: 'kids' as const,
        label: 'Leo',
        author: false,
        host: false,
        present: true,
        entry: { via: 'same_family' as const, guardianAccountId: null },
      },
      {
        slot: 3,
        profileId: CORUJA,
        accountId: PRADO,
        audience: 'kids' as const,
        label: 'Coruja Verde 7',
        author: false,
        host: false,
        present: true,
        entry: { via: 'guardian' as const, guardianAccountId: PRADO },
      },
    ],
  },
}

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

type Chamada = { url: string; method: string; body: unknown }
function serve() {
  const chamadas: Chamada[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    chamadas.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
    if (method === 'POST')
      return Response.json({
        report: {
          ...report,
          status: 'closed',
          decision: {
            kind: 'resolve',
            reason: 'Convidado com aprovação válida.',
            decidedAt: new Date().toISOString(),
            decidedByAccountId: MARTA,
          },
        },
        alreadyDecided: false,
        people,
      })
    return Response.json({ reports: [report], openCount: 2, nextCursor: null, people })
  }) as typeof fetch
  return chamadas
}

async function montar(role: string) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<MultiplayerClient tab="denuncias" currentRole={role} />)
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return { container, root }
}

describe('frases do Admin de Multiplayer', () => {
  test('quem denunciou, quem estava na sala e o estado', () => {
    expect(frases.quemDenunciou(report, people)).toBe('Leo · Família Souza (jogador 2)')
    expect(frases.quemAbriu(report.room, people)).toBe('Ana · Família Souza')
    expect(
      report.room.participants
        .map((person) => frases.pessoaNaSala(person, SOUZA, people))
        .join(' · '),
    ).toBe(
      '1 Ana (Família Souza) · 2 Leo (Família Souza) · 3 Coruja Verde 7 (Bia, criança da Família Prado, entrada aprovada por Marta Prado, responsável)',
    )
    expect(frases.estadoDaSala(report.room, agora)).toBe('Jogando, aberta há 21 min')
    expect(frases.estadoDaSala({ ...report.room, open: false }, agora)).toBe('Encerrada')
    expect(frases.haQuanto(new Date(agora.getTime() - 90 * 60_000).toISOString(), agora)).toBe(
      'há 1 h',
    )
    expect(frases.horas(4.5)).toBe('4,5 h')
    expect(frases.REPORT_REASON_LABELS['unsafe-content']).toBe(
      'Apareceu algo que me deixou desconfortável',
    )
  })

  test('a busca acha pelo código, pela família e pelo apelido, sem acento', () => {
    expect(frases.denunciaCombina(report, people, '5f1c')).toBe(true)
    expect(frases.denunciaCombina(report, people, 'familia prado')).toBe(true)
    expect(frases.denunciaCombina(report, people, 'coruja')).toBe(true)
    expect(frases.denunciaCombina(report, people, 'lima')).toBe(false)
  })
})

describe('aba Denúncias', () => {
  test('a moderação decide com o motivo; sem motivo, nada é enviado', async () => {
    const chamadas = serve()
    const { container, root } = await montar('admin')
    expect(container.textContent).toContain('Denúncias (2)')
    expect(container.textContent).toContain('Tem alguém aqui que eu não conheço')
    expect(container.textContent).toContain('Leo · Família Souza (jogador 2)')
    const resolver = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Resolver sem encerrar',
    )
    await act(async () => {
      resolver?.click()
    })
    expect(chamadas.some((chamada) => chamada.method === 'POST')).toBe(false)
    const motivo = container.querySelector('textarea') as HTMLTextAreaElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      setter?.call(motivo, 'Convidado com aprovação válida.')
      motivo.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => {
      resolver?.click()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const post = chamadas.find((chamada) => chamada.method === 'POST')
    expect(post).toEqual({
      url: `/api/admin/multiplayer/reports/${REPORT}/decision`,
      method: 'POST',
      body: { decision: 'resolve', reason: 'Convidado com aprovação válida.' },
    })
    await act(async () => root.unmount())
  })

  test('a equipe sem moderação vê a faixa de só leitura e os botões apagados', async () => {
    serve()
    const { container, root } = await montar('staff')
    expect(container.textContent).toContain('Só leitura.')
    const botoes = [...container.querySelectorAll('button')].filter((button) =>
      ['Encerrar a sala', 'Resolver sem encerrar'].includes(button.textContent ?? ''),
    )
    expect(botoes.length).toBe(2)
    expect(botoes.every((button) => button.disabled)).toBe(true)
    await act(async () => root.unmount())
  })
})
