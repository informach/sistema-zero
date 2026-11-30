import { describe, expect, test } from 'bun:test'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import {
  type CreateEnrollmentRequest,
  InstitutionEnrollmentService,
} from '../../src/application/institution-enrollment.service'
import { EnrollmentRequestError } from '../../src/domain/enrollment'
import {
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// O preço do código na tela Planos (lote 15, regra adotada 30). Contrato em
// docs/familias-e-escolas/contratos/lote-15-planos.md (seções 7 e 8.5).
const ACTOR = '11111111-1111-4111-8111-111111111111'
const FAMILIA = { userId: '22222222-2222-4222-8222-222222222222' }
const OUTRA = { userId: '33333333-3333-4333-8333-333333333333' }
const LEAD = '44444444-4444-4444-8444-444444444444'

async function montar() {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const service = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(store, gateway, () => new Date('2026-12-01T15:00:00Z')),
    repo: store,
    tenant: (id) => store.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => new Date('2026-12-01T15:00:00Z'),
  })
  const criar = async (kind: 'clinica' | 'escola' | 'parceira', name: string, code: string) => {
    const made = await staff.createInstitution({
      kind,
      name,
      slug: code.toLowerCase(),
      contractModes: kind === 'escola' ? ['grade', 'codigo'] : ['codigo'],
      document: null,
      createdBy: ACTOR,
    })
    if (!made) throw new Error('seed')
    await staff.updateInstitution(made.id, { status: 'em_uso' })
    await staff.createCode(made.id, code, ACTOR)
    return made.id
  }
  const clinica = await criar('clinica', 'Clínica Girassol', 'GIRASSOL-CRIAR')
  const escola = await criar('escola', 'Colégio Araucária', 'ARAUCARIA-2026')
  return { staff, gateway, store, service, clinica, escola }
}

type Montado = Awaited<ReturnType<typeof montar>>

function novo(over: Partial<CreateEnrollmentRequest> = {}): CreateEnrollmentRequest {
  return {
    code: 'GIRASSOL-CRIAR',
    child: { name: 'Theo Lima', birthDate: '2017-04-10' },
    professionalRef: null,
    authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
    responsible: true,
    ...over,
  }
}

function pagamento(enrollmentId: string, accountId = FAMILIA.userId) {
  return {
    enrollmentId,
    accountId,
    planSource: 'pagamento',
    planSku: 'plano-familia-codigo',
    offerSlug: 'plano-familia-codigo-mensal',
    leadId: LEAD,
  }
}

/** Cria e confirma a inscrição (o perfil da criança nova nasce na confirmação). */
async function confirmada(
  m: Montado,
  over: Partial<CreateEnrollmentRequest> = {},
  account = FAMILIA,
): Promise<string> {
  const { enrollment } = await m.service.create(novo(over), account)
  const out = await m.service.confirm(pagamento(enrollment.id, account.userId))
  expect(out.outcome).toBe('confirmada')
  return enrollment.id
}

async function falha(promise: Promise<unknown>): Promise<Error | null> {
  try {
    await promise
    return null
  } catch (error) {
    return error as Error
  }
}

describe('a elegibilidade ao preço do código', () => {
  test('sem inscrição, ou só com a pendente do pagamento: não elegível', async () => {
    const m = await montar()
    expect(await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).toEqual({
      eligible: false,
      institutions: [],
      enrollments: [],
    })
    await m.service.create(novo(), FAMILIA)
    expect(
      (await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).eligible,
    ).toBeFalse()
  })

  test('confirmada numa instituição em uso que vende pelo código: elegível, com o perfil', async () => {
    const m = await montar()
    const id = await confirmada(m)
    const view = await m.service.codePlanEligibility({ accountId: FAMILIA.userId })
    const profileId = m.store.rows.find((r) => r.id === id)?.profileId ?? null
    expect(profileId).not.toBeNull()
    expect(view).toEqual({
      eligible: true,
      institutions: [{ id: m.clinica, name: 'Clínica Girassol', kind: 'clinica' }],
      enrollments: [{ id, institutionId: m.clinica, status: 'confirmada', profileId }],
    })
  })

  test('esperando a criança também dá o preço (sem perfil ainda)', async () => {
    const m = await montar()
    const { enrollment } = await m.service.create(novo(), FAMILIA)
    m.gateway.createProfileStatus = 409
    m.gateway.createProfileCode = 'PROFILE_LIMIT_REACHED'
    expect((await m.service.confirm(pagamento(enrollment.id))).outcome).toBe('aguardando_crianca')
    const view = await m.service.codePlanEligibility({ accountId: FAMILIA.userId })
    expect(view.eligible).toBeTrue()
    expect(view.enrollments).toEqual([
      {
        id: enrollment.id,
        institutionId: m.clinica,
        status: 'aguardando_crianca',
        profileId: null,
      },
    ])
  })

  test('a instituição fora de uso, ou sem o modo do código, não dá o preço', async () => {
    const m = await montar()
    await confirmada(m)
    for (const status of ['preparando', 'pausada', 'encerrada'] as const) {
      await m.staff.updateInstitution(m.clinica, { status })
      const view = await m.service.codePlanEligibility({ accountId: FAMILIA.userId })
      expect([status, view.eligible, view.institutions.length]).toEqual([status, false, 0])
    }
    await m.staff.updateInstitution(m.clinica, { status: 'em_uso', contractModes: ['vagas'] })
    expect(
      (await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).eligible,
    ).toBeFalse()
    await m.staff.updateInstitution(m.clinica, { contractModes: ['codigo'] })
    expect((await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).eligible).toBeTrue()
  })

  test('o código desativado depois NÃO tira o preço de quem já entrou', async () => {
    const m = await montar()
    await confirmada(m)
    const code = m.staff.codes.get('GIRASSOL-CRIAR')
    if (!code) throw new Error('seed')
    m.staff.codes.set('GIRASSOL-CRIAR', { ...code, status: 'disabled' })
    expect((await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).eligible).toBeTrue()
  })

  test('a inscrição encerrada não conta', async () => {
    const m = await montar()
    const id = await confirmada(m)
    await m.service.end(id, FAMILIA)
    expect(
      (await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).eligible,
    ).toBeFalse()
  })

  test('só a conta pedida: as inscrições de outra conta nunca aparecem', async () => {
    const m = await montar()
    await confirmada(m, { child: { name: 'Lia Souza', birthDate: '2016-02-01' } }, OUTRA)
    expect(await m.service.codePlanEligibility({ accountId: FAMILIA.userId })).toEqual({
      eligible: false,
      institutions: [],
      enrollments: [],
    })
    const daOutra = await m.service.codePlanEligibility({ accountId: OUTRA.userId })
    expect(daOutra.enrollments).toHaveLength(1)
  })

  test('em ordem de confirmação, a instituição uma vez só', async () => {
    const m = await montar()
    const theo = await confirmada(m)
    const lia = await confirmada(m, {
      code: 'ARAUCARIA-2026',
      grade: 'ef6',
      child: { name: 'Lia Lima', birthDate: '2015-03-01' },
    })
    const maya = await confirmada(m, { child: { name: 'Maya Lima', birthDate: '2019-05-01' } })
    // A escola confirmou primeiro, depois as duas da clínica.
    const at: Record<string, string> = {
      [lia]: '2026-11-01T10:00:00.000Z',
      [theo]: '2026-11-02T10:00:00.000Z',
      [maya]: '2026-11-03T10:00:00.000Z',
    }
    for (const row of m.store.rows) row.confirmedAt = at[row.id] ?? row.confirmedAt
    const view = await m.service.codePlanEligibility({ accountId: FAMILIA.userId.toUpperCase() })
    expect(view.institutions.map((i) => i.name)).toEqual(['Colégio Araucária', 'Clínica Girassol'])
    expect(view.institutions[0]?.kind).toBe('escola')
    expect(view.enrollments.map((e) => e.id)).toEqual([lia, theo, maya])
  })

  test('conta fora do formato: pedido inválido, sem ler o banco', async () => {
    const m = await montar()
    expect(await falha(m.service.codePlanEligibility({ accountId: 'nao-e-uuid' }))).toBeInstanceOf(
      EnrollmentRequestError,
    )
  })
})

describe('a view da inscrição diz se a instituição vende pelo código', () => {
  test('institutionSellsCodePlan acompanha a situação e o modo, não o código', async () => {
    const m = await montar()
    const id = await confirmada(m)
    expect((await m.service.get(id, FAMILIA)).institutionSellsCodePlan).toBeTrue()
    const code = m.staff.codes.get('GIRASSOL-CRIAR')
    if (!code) throw new Error('seed')
    m.staff.codes.set('GIRASSOL-CRIAR', { ...code, status: 'disabled' })
    expect((await m.service.get(id, FAMILIA)).institutionSellsCodePlan).toBeTrue()
    await m.staff.updateInstitution(m.clinica, { status: 'pausada' })
    const [lida] = await m.service.list(FAMILIA)
    expect(lida?.institutionSellsCodePlan).toBeFalse()
  })
})
