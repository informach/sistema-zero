import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  AdminHistoryQuerySchema,
  AdminRatingHistorySchema,
  adminHistoryPagePath,
  completeAdminHistoryQuery,
} from '../src/lib/admin-learning-history'
import {
  type LearnerSelection,
  learnerSubjectKind,
  resolveMemberLearner,
} from '../src/lib/learner-selection'
import { memberHistoryQuery, memberLearners } from '../src/lib/member-learners'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act, useState } = await import('react')
const { createRoot } = await import('react-dom/client')
const { useAdminLearningHistory } = await import(
  '../src/components/members/use-admin-learning-history'
)
const { LearnerSwitcher } = await import('../src/components/members/learner-switcher')
const id = '11111111-1111-4111-8111-111111111111'
const courseId = '22222222-2222-4222-8222-222222222222'
const cursor = { at: '2026-12-02T12:00:00.123456Z', id: courseId }
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

function page(kind: 'adult_account' | 'learner_profile', title: string, more = false) {
  return {
    subject: kind === 'adult_account' ? { kind, accountId: id } : { kind, profileId: id },
    ratings: [
      {
        courseId,
        courseRef: 'jogo',
        courseTitle: title,
        rating: 4.5,
        comment: null,
        updatedAt: '2026-12-02T12:00:00.123Z',
      },
    ],
    nextCursor: more ? cursor : null,
    legacyState: 'classification_pending',
  }
}
function View({ kind }: { kind: 'adult_account' | 'learner_profile' }) {
  const history = useAdminLearningHistory(
    `/api/members/${id}/ratings?subjectKind=${kind}`,
    id,
    AdminRatingHistorySchema,
  )
  return (
    <div>
      <span data-records>{history.records.map((row) => row.courseTitle).join('|')}</span>
      <span data-error>{history.error}</span>
      <span data-legacy>{history.legacyState}</span>
      <button type="button" disabled={history.loading} onClick={history.loadMore}>
        Mais
      </button>
    </div>
  )
}
async function open(kind: 'adult_account' | 'learner_profile') {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<View kind={kind} />))
  return {
    container,
    render: (next: typeof kind) => act(async () => root.render(<View kind={next} />)),
    close: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}
function defer() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function SelectedHistory() {
  const learners = memberLearners(id, 'kids', [{ id, name: 'Ana' }])
  const [selection, setSelection] = useState<LearnerSelection>({
    platform: 'kids',
    learnerId: id,
    subjectKind: 'adult_account',
  })
  const selected = resolveMemberLearner({ learners, platform: 'kids', selection })
  return (
    <>
      <LearnerSwitcher
        learners={learners}
        selected={selected}
        onSelect={(learner) =>
          setSelection({
            platform: 'kids',
            learnerId: learner.id,
            subjectKind: learnerSubjectKind(learner),
          })
        }
      />
      {selected ? <View kind={learnerSubjectKind(selected)} /> : null}
    </>
  )
}

test('clicar criança e responsável de UUID igual consulta o namespace exato e mantém uma única seleção', async () => {
  const requests: string[] = []
  const adult = defer(),
    child = defer()
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request) => {
      requests.push(String(input))
      return String(input).includes('subjectKind=adult_account') ? adult.promise : child.promise
    },
    { preconnect: () => {} },
  ) as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () => root.render(<SelectedHistory />))
    const childButton = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Criança'),
    )
    expect(Boolean(childButton)).toBe(true)
    await act(async () => childButton!.click())
    expect(requests).toEqual([
      `/api/members/${id}/ratings?subjectKind=adult_account`,
      `/api/members/${id}/ratings?subjectKind=learner_profile`,
    ])
    expect(container.querySelectorAll('[aria-pressed="true"]').length).toBe(1)
    expect(container.querySelector('[aria-pressed="true"]')?.textContent).toContain('Criança')
    await act(async () => child.resolve(Response.json(page('learner_profile', 'Da criança'))))
    await act(async () => adult.resolve(Response.json(page('adult_account', 'Do responsável'))))
    expect(container.querySelector('[data-records]')?.textContent).toBe('Da criança')
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

test('o histórico completo conserva o namespace mesmo com UUIDs iguais e remove só filtros de catálogo', () => {
  const [parents, child] = memberLearners(id, 'kids', [{ id, name: 'Ana' }])
  expect(completeAdminHistoryQuery(memberHistoryQuery(parents!))).toBe('?subjectKind=adult_account')
  expect(completeAdminHistoryQuery(memberHistoryQuery(child!))).toBe('?subjectKind=learner_profile')
  expect(AdminHistoryQuerySchema.safeParse({ audience: 'kids' }).success).toBe(false)
  expect(
    AdminHistoryQuerySchema.safeParse({ subjectKind: 'learner_profile', afterId: id }).success,
  ).toBe(false)
  const path = adminHistoryPagePath(
    `/api/members/${id}/ratings?subjectKind=learner_profile`,
    cursor,
  )
  expect(new URL(path, 'https://admin.invalid').searchParams.get('afterAt')).toBe(cursor.at)
  expect(new URL(path, 'https://admin.invalid').searchParams.get('subjectKind')).toBe(
    'learner_profile',
  )
})

test('a resposta tardia do adulto não aparece no perfil infantil de UUID igual', async () => {
  const adult = defer(),
    child = defer()
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request) =>
      String(input).includes('subjectKind=adult_account') ? adult.promise : child.promise,
    { preconnect: () => {} },
  ) as typeof fetch
  const view = await open('adult_account')
  try {
    await view.render('learner_profile')
    await act(async () => child.resolve(Response.json(page('learner_profile', 'Criança'))))
    await act(async () => adult.resolve(Response.json(page('adult_account', 'Adulto'))))
    expect(view.container.querySelector('[data-records]')?.textContent).toBe('Criança')
    expect(view.container.querySelector('[data-legacy]')?.textContent).toBe(
      'classification_pending',
    )
  } finally {
    await view.close()
  }
})

test('a paginação mantém a primeira página na falha e repete o mesmo cursor sem duplicar pedido concorrente', async () => {
  const requests: string[] = []
  const second = defer()
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request) => {
      requests.push(String(input))
      if (requests.length === 1) return Response.json(page('learner_profile', 'Primeiro', true))
      if (requests.length === 2) return second.promise
      return Response.json(page('learner_profile', 'Segundo'))
    },
    { preconnect: () => {} },
  ) as typeof fetch
  const view = await open('learner_profile')
  try {
    await act(async () => {
      view.container.querySelector('button')!.click()
      view.container.querySelector('button')!.click()
    })
    expect(requests.length).toBe(2)
    await act(async () =>
      second.resolve(Response.json({ error: { message: 'Indisponível' } }, { status: 503 })),
    )
    expect(view.container.querySelector('[data-records]')?.textContent).toBe('Primeiro')
    expect(view.container.querySelector('[data-error]')?.textContent).toBe('Indisponível')
    await act(async () => view.container.querySelector('button')!.click())
    expect(requests[1]).toBe(requests[2])
    expect(view.container.querySelector('[data-records]')?.textContent).toBe('Primeiro|Segundo')
  } finally {
    await view.close()
  }
})

test('recusa uma página de outra identidade em vez de anexá-la ao histórico atual', async () => {
  globalThis.fetch = Object.assign(async () => Response.json(page('adult_account', 'Intruso')), {
    preconnect: () => {},
  }) as typeof fetch
  const view = await open('learner_profile')
  try {
    expect(view.container.querySelector('[data-records]')?.textContent).toBe('')
    expect(view.container.querySelector('[data-error]')?.textContent).toContain('não corresponde')
  } finally {
    await view.close()
  }
})

test('recusa um cursor que não avança sem perder as linhas já conferidas', async () => {
  let calls = 0
  globalThis.fetch = Object.assign(
    async () =>
      Response.json(page('learner_profile', ++calls === 1 ? 'Primeiro' : 'Duplicado', true)),
    { preconnect: () => {} },
  ) as typeof fetch
  const view = await open('learner_profile')
  try {
    await act(async () => view.container.querySelector('button')!.click())
    expect(view.container.querySelector('[data-records]')?.textContent).toBe('Primeiro')
    expect(view.container.querySelector('[data-error]')?.textContent).toContain('avançar')
  } finally {
    await view.close()
  }
})
