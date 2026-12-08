import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfileMergeCard } from '../src/components/familia/school/profile-merge-card'
import { ProfileMergeFlow } from '../src/components/familia/school/profile-merge-flow'
import { mergeKeptLines, mergeMoveLines, mergeReasonText } from '../src/lib/profile-merge'

/**
 * Lote M do Sistema Zero Escola no happy-dom: a tela da junção do perfil da escola no da família (a
 * prévia, a escolha item por item, o "entendi", a confirmação com o "entre de novo" ali mesmo, o
 * andamento e o resultado) e o cartão da página do filho. A borda é de mentira; o Auth e os pares de
 * verdade ficam com as provas deles.
 */
const originalFetch = globalThis.fetch
const RUN = '77777777-aaaa-4777-8777-777777777777'
const S = '44444444-aaaa-4444-8444-444444444444'
const F = '55555555-aaaa-4555-8555-555555555555'
type Reply = (body: Record<string, unknown>) => Response
let routes: Record<string, Reply[]> = {}
let sent: { key: string; body: Record<string, unknown> }[] = []

function on(method: string, path: string, ...replies: Reply[]) {
  routes[`${method} ${path}`] = [...(routes[`${method} ${path}`] ?? []), ...replies]
}

beforeEach(() => {
  routes = {}
  sent = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost')
      const key = `${init?.method ?? 'GET'} ${url.pathname}`
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
      sent.push({ key, body })
      const queue = routes[key]
      const reply = queue && queue.length > 1 ? queue.shift() : queue?.[0]
      return reply ? reply(body) : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
})

function preview(over: Partial<ProfileMergeView> = {}): ProfileMergeView {
  return {
    runId: RUN,
    origin: 'taken_provisional',
    state: 'preview',
    source: { profileId: S, name: 'Bruno Costa' },
    target: { profileId: F, name: 'Bruno' },
    institutionName: 'Escola Ipê Amarelo',
    preview: {
      peers: [
        {
          peer: 'members',
          runId: RUN,
          pair: { sourceProfileId: S, targetProfileId: F },
          moves: { lesson_completions: 3, xp_events: 2, lesson_navigation: 4 },
          kept: { xp_events: 1 },
          items: [
            {
              key: 'members:lesson:aula-1',
              kind: 'lesson',
              label: 'A luz do farol',
              school: { at: '2026-12-01T13:00:00.000Z', summary: 'Concluída' },
              family: { at: null, summary: 'Começada' },
            },
          ],
          inventoryHash: 'a'.repeat(64),
          previewedAt: '2026-12-08T12:00:00.000Z',
        },
      ],
      previewHash: 'b'.repeat(64),
      expiresAt: '2026-12-08T12:30:00.000Z',
    },
    steps: [
      { step: 'auth_fence', state: 'pending' },
      { step: 'members', state: 'pending' },
      { step: 'hub', state: 'pending' },
      { step: 'auth_link', state: 'pending' },
      { step: 'institutions', state: 'pending' },
    ],
    reason: null,
    createdAt: '2026-12-08T12:00:00.000Z',
    consentedAt: null,
    finishedAt: null,
    ...over,
  }
}
const now = async () => {}

describe('as frases da junção', () => {
  test('o que vem e o que fica, sem travessão nem jargão', () => {
    const peers = preview().preview?.peers ?? []
    const lines = [...mergeMoveLines(peers), ...mergeKeptLines(peers)]
    expect(lines).toContain('3 aulas concluídas')
    expect(lines).toContain('4 outros registros de progresso')
    for (const line of lines) {
      expect(line.includes('—')).toBe(false)
      expect(/\bIA\b/.test(line)).toBe(false)
    }
    // O Pinta livre e o Estúdio selado vão para F: só a paleta de cores fica, quando F já tem a dele.
    expect(mergeKeptLines([{ kept: { learning_creations_palette: 1 } }])).toEqual([
      'a paleta de cores do Pinta da escola (fica a de casa)',
    ])
    expect(mergeMoveLines([{ moves: { learning_creations: 2 } }])).toEqual([
      '2 criações (jogos, desenhos, cenários e modelos)',
    ])
    expect(mergeReasonText('creation_source_not_canonical', preview())).toContain(
      'ainda não está disponível',
    )
  })
})

describe('a tela da junção', () => {
  test('só confirma com a escolha de cada item e o "entendi"; leva a prévia e as escolhas', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({ merge: preview({ state: 'consented' }) }),
    )
    on('GET', `/api/familia/juncoes/${RUN}`, () =>
      Response.json({
        merge: preview({
          state: 'done',
          steps: preview().steps.map((step) => ({ ...step, state: 'done' })),
        }),
      }),
    )
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    expect(screen.getByText('3 aulas concluídas')).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Juntar os perfis' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/A da escola/))
    expect(button.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/Entendi: os dois perfis viram um só/))
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() =>
      expect(screen.queryByText(/Pronto\. Bruno continua tudo/) !== null).toBe(true),
    )
    const consent = sent.find((entry) => entry.key === `POST /api/familia/juncoes/${RUN}/confirmar`)
    expect(consent?.body).toEqual({
      previewHash: 'b'.repeat(64),
      choices: { 'members:lesson:aula-1': 'school' },
      acknowledged: true,
    })
  })

  test('o "entre de novo" abre a confirmação ali mesmo, sem perder a escolha', async () => {
    on('POST', `/api/familia/juncoes/${RUN}/confirmar`, () =>
      Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
    )
    render(<ProfileMergeFlow initial={preview()} confirmNext="/minha-familia" pause={now} />)
    fireEvent.click(screen.getByLabelText(/A de casa/))
    fireEvent.click(screen.getByLabelText(/Entendi/))
    fireEvent.click(screen.getByRole('button', { name: 'Juntar os perfis' }))
    await waitFor(() => expect(screen.queryByText('Confirme que é você') !== null).toBe(true))
  })

  test('indisponível pela fonte das criações: diz que ainda não dá, sem botão de juntar', () => {
    render(
      <ProfileMergeFlow
        initial={preview({
          state: 'unavailable',
          preview: null,
          reason: 'creation_source_not_canonical',
        })}
        confirmNext="/minha-familia"
        pause={now}
      />,
    )
    expect(screen.queryByText(/ainda não está disponível/) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Juntar os perfis' }) === null).toBe(true)
  })

  test('o que mudou desde a prévia oferece ver de novo', () => {
    let restarted = 0
    render(
      <ProfileMergeFlow
        initial={preview({ state: 'reverted', reason: 'changed' })}
        confirmNext="/minha-familia"
        onRestart={() => {
          restarted++
        }}
        pause={now}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(restarted).toBe(1)
  })
})

describe('o cartão da página do filho', () => {
  test('sem par para juntar, não aparece nada', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () => Response.json({ candidates: [] }))
    const { container } = render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() => expect(sent.length).toBe(1))
    expect(container.textContent).toBe('')
  })

  test('com o par, pede a prévia e mostra a tela', async () => {
    on('GET', `/api/familia/children/${F}/juncao`, () =>
      Response.json({
        candidates: [
          {
            origin: 'taken_provisional',
            source: { profileId: S, name: 'Bruno Costa' },
            target: { profileId: F, name: 'Bruno' },
            institutionName: 'Escola Ipê Amarelo',
            runId: null,
            state: null,
          },
        ],
      }),
    )
    on('POST', '/api/familia/juncoes', () => Response.json({ merge: preview() }))
    render(<ProfileMergeCard profileId={F} confirmNext="/minha-familia" />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver o que vem da escola' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver o que vem da escola' }))
    await waitFor(() =>
      expect(screen.queryByText('O que vem do perfil da escola') !== null).toBe(true),
    )
    expect(sent.find((entry) => entry.key === 'POST /api/familia/juncoes')?.body).toEqual({
      sourceProfileId: S,
      targetProfileId: F,
    })
  })
})
