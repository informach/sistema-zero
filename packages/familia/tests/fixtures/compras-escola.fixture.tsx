import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import {
  type ActiveFamilyPlan,
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
} from '@sistemazero/core/family-tier'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { isValidElement, type ReactElement, type ReactNode, Suspense } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ChildrenSchoolAccessView } from '../../src/lib/child-school-seat'

/**
 * Lote D1, revisão: a fonte Escola em Conta › Compras composta com um shell FALSO (processo próprio,
 * `compras-escola.test.ts`, para o dublê do shell não vazar para o resto da suíte). Prova a
 * composição de verdade do servidor (`readChildrenSchoolAccessReadonly` em `school-routes.ts`, com
 * o leitor do diretório dos pais do member-shell): a régua da sessão, uma leitura das chaves dos pais
 * por filho que a guarda deixa ler, o acompanhado com o rótulo e o plano pago pela família. E prova
 * que a página não espera essas leituras: a assinatura e as compras saem antes, as seções da escola
 * vêm dentro do `<Suspense>`.
 */
const PARENT = '22222222-2222-4222-8222-222222222222'
const SID = '33333333-3333-4333-8333-333333333333'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '66666666-aaaa-4666-8666-666666666666'
const RUI = '77777777-aaaa-4777-8777-777777777777'
const LEARNERS = '/auth/parents/learners'
const controlsPath = (id: string) => `/members/parents/children/${id}/controls`

const parent: SessionUser = {
  id: PARENT,
  email: 'bia@familia.test',
  firstName: 'Bia',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  regularSessionId: SID,
}

function guarded(
  profileId: string,
  label: string,
  permissions: GuardedProfileSummary['guardian']['permissions'],
): ParentLearnerDirectoryEntry {
  return {
    kind: 'guarded_profile',
    profile: {
      profileId,
      label,
      avatarUrl: null,
      admission: 'ready',
      custodyKind: 'family_account',
      guardian: { role: 'companion', permissions, authorizationVersion: 1 },
    },
  }
}

// O diretório em ordem de id (a régua da página do Auth): o Theo é da conta; a Lia é acompanhada com
// limites e vagas; o Rui é acompanhado só com o progresso.
const directory: ParentLearnerDirectoryEntry[] = [
  {
    kind: 'legacy_profile',
    profile: {
      id: THEO,
      admissionState: 'ready',
      name: 'Theo',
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
  guarded(LIA, 'Lia', ['read_progress', 'organize_activities', 'manage_consents']),
  guarded(RUI, 'Rui', ['read_progress']),
]
const seat = { controls: { aiChat: true }, school: { aiChat: true, reason: null } }

let session: SessionUser | null = parent
let plan: ActiveFamilyPlan = { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
let planReads = 0
const calls: string[] = []
let release: () => void = () => {}
let gate: Promise<void> = Promise.resolve()
function holdSeats() {
  gate = new Promise<void>((done) => {
    release = done
  })
}

const fakeShell = {
  session: { getSession: async () => session },
  // Mesa da família, lote 6: a página lê quem paga (`readOwnCheckout`); sem o Auth, segue sem.
  auth: {},
  gateway: {
    gatewayFetchReadonly: async (path: string) => {
      calls.push(path)
      if (path === LEARNERS) return { status: 200, body: { profiles: directory, nextCursor: null } }
      await gate
      if (path === controlsPath(THEO) || path === controlsPath(LIA))
        return { status: 200, body: seat }
      return { status: 403, body: { error: { code: 'FORBIDDEN' } } }
    },
  },
  familyPlans: {
    readFamilyPlan: async () => {
      planReads += 1
      return plan
    },
  },
}

mock.module('server-only', () => ({}))
const realShell = { ...(await import('../../src/server/shell-context')) }
mock.module('../../src/server/shell-context', () => ({ ...realShell, shell: fakeShell }))
mock.module('@/server/shell-context', () => ({ ...realShell, shell: fakeShell }))
afterAll(() => {
  mock.module('../../src/server/shell-context', () => realShell)
  mock.module('@/server/shell-context', () => realShell)
})

const { readChildrenSchoolAccessReadonly } = await import('../../src/server/school-routes')
const { default: PurchasesPage } = await import('../../src/app/(app)/conta/compras/page')
const { ChildrenSchoolAccessAfterRead, SchoolIfSomethingChangesAfterRead } = await import(
  '../../src/components/familia/school/children-school-access'
)

afterEach(() => {
  release()
  gate = Promise.resolve()
  session = parent
  plan = { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
  planReads = 0
  calls.length = 0
})

describe('a composição do servidor com o shell', () => {
  test('sem a sessão própria do responsável, nada é lido', async () => {
    for (const asking of [
      null,
      { ...parent, act: { sub: PARENT, mode: 'readonly' as const } },
      { ...parent, activeProfile: { accountId: PARENT, name: 'Theo' } },
    ])
      expect({ asking, view: await readChildrenSchoolAccessReadonly(asking) }).toEqual({
        asking,
        view: null,
      })
    expect(calls).toEqual([])
    expect(planReads).toBe(0)
  })

  test('o filho da conta e os acompanhados; uma leitura por filho que a guarda deixa ler', async () => {
    const view = await readChildrenSchoolAccessReadonly(parent)
    expect(calls[0]).toBe(LEARNERS)
    expect(calls.slice(1).sort()).toEqual([controlsPath(THEO), controlsPath(LIA)].sort())
    expect(planReads).toBe(1)
    expect(view).toEqual({
      children: [
        { id: THEO, name: 'Theo', school: true, seesFamilySeats: true },
        { id: LIA, name: 'Lia', school: true, seesFamilySeats: true },
        { id: RUI, name: 'Rui', seesFamilySeats: false },
      ],
      selfPaidPlan: true,
    })
  })

  test('o plano pelo código não é o plano pago pela família', async () => {
    plan = { state: 'active', sku: CODE_PLAN_PRODUCT_SKU }
    expect((await readChildrenSchoolAccessReadonly(parent))?.selfPaidPlan).toBe(false)
  })
})

type BoundaryProps = { children?: ReactNode; fallback?: ReactNode }
type SectionProps = { read: Promise<ChildrenSchoolAccessView | null> }

function boundaries(node: ReactNode): ReactElement<BoundaryProps>[] {
  if (Array.isArray(node)) return node.flatMap((item: ReactNode) => boundaries(item))
  if (!isValidElement<BoundaryProps>(node)) return []
  if (Object.is(node.type, Suspense)) return [node]
  // Mesa da família, lote 6: as seções da escola chegam ao `ComprasView` como props (`escola`,
  // `escolaDepois`), não só como filhos.
  return Object.values(node.props as Record<string, unknown>).flatMap((value) =>
    boundaries(value as ReactNode),
  )
}

const wait = (ms: number) => new Promise<'esperou'>((done) => setTimeout(() => done('esperou'), ms))

describe('Conta › Compras não espera a escola', () => {
  test('a página sai com as vagas ainda lendo; as seções da escola vêm no Suspense', async () => {
    holdSeats()
    const tree = await Promise.race([
      PurchasesPage({ searchParams: Promise.resolve({}) }),
      wait(1500),
    ])
    if (tree === 'esperou') throw new Error('A página esperou as vagas da escola.')
    const found = boundaries(tree)
    expect(found.length).toBe(3)
    expect(found.every((boundary) => boundary.props.fallback === null)).toBe(true)
    const [packageSeats, access, changes] = found.map((boundary) => boundary.props.children)
    if (!isValidElement<SectionProps>(packageSeats))
      throw new Error('Faltou a leitura independente do pacote.')
    expect(packageSeats.props.read).not.toBe((access as ReactElement<SectionProps>).props.read)
    if (!isValidElement<SectionProps>(access) || !isValidElement<SectionProps>(changes))
      throw new Error('As seções da escola não estão no Suspense.')
    expect(Object.is(access.type, ChildrenSchoolAccessAfterRead)).toBe(true)
    expect(Object.is(changes.type, SchoolIfSomethingChangesAfterRead)).toBe(true)
    // As duas seções esperam a MESMA leitura, que ainda não terminou.
    expect(access.props.read).toBe(changes.props.read)
    expect(await Promise.race([access.props.read.then(() => 'lida' as const), wait(50)])).toBe(
      'esperou',
    )
    release()
    const html = renderToStaticMarkup(
      <>
        {await ChildrenSchoolAccessAfterRead(access.props)}
        {await SchoolIfSomethingChangesAfterRead(changes.props)}
      </>,
    )
    expect(html).toContain('A escola paga a vaga de Lia nas atividades da escola.')
    expect(html).toContain('Theo e Lia continuam com as atividades da escola na escola.')
  })
})
