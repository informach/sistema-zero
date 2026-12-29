import { describe, expect, test } from 'bun:test'
import {
  ENROLLMENT_AUTHORIZATION_VERSION,
  enrollmentAuthorization,
} from '@sistemazero/core/institutions'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import {
  ChildAlreadyEnrolledError,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  EnrollmentUnavailableError,
} from '../../src/domain/enrollment'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// As inscrições que existem (lote 14). E1 (04/12/2026): a inscrição pelo código, as opções, o
// funil (conferir, confirmar e o preço do código) e a cortesia saíram. Ficam ler, listar, escolher
// a criança, encerrar (a família) e tirar do espaço (a instituição). As inscrições são semeadas
// direto na loja, como o banco as guarda.
const ACTOR = '11111111-1111-4111-8111-111111111111'
const FAMILIA = { userId: '22222222-2222-4222-8222-222222222222' }
const OUTRA = { userId: '33333333-3333-4333-8333-333333333333' }

async function montar() {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const clock = { now: new Date('2026-12-01T15:00:00Z') }
  const syncs: string[] = []
  const service = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(store, gateway, () => clock.now),
    repo: store,
    tenant: (id) => store.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
    syncMural: async (id) => {
      syncs.push(id)
    },
  })
  const criar = async (name: string, slug: string) => {
    const made = await staff.createInstitution({
      kind: 'escola',
      name,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: ACTOR,
    })
    if (!made) throw new Error('seed')
    await staff.updateInstitution(made.id, { status: 'em_uso' })
    return made.id
  }
  const escola = await criar('Escola Aurora', 'escola-aurora')
  const outraEscola = await criar('Escola Ipê', 'escola-ipe')
  /** A inscrição esperando a criança, com o texto da autorização que a família leu. */
  const esperandoCrianca = (childName = 'Theo Lima', institutionId = escola) =>
    store.seed({
      institutionId,
      accountId: FAMILIA.userId,
      status: 'aguardando_crianca',
      childName,
      grade: 'ef5',
      authorizationText: enrollmentAuthorization({
        institutionKind: 'escola',
        institutionName: 'Escola Aurora',
        childName,
        professionalName: null,
      }).text,
    })
  return { staff, gateway, store, service, clock, escola, outraEscola, esperandoCrianca, syncs }
}

async function falha(promise: Promise<unknown>): Promise<Error | null> {
  try {
    await promise
    return null
  } catch (error) {
    return error as Error
  }
}

async function chooseAuthorized(
  service: InstitutionEnrollmentService,
  id: string,
  input: { profileId: string },
  account: { userId: string },
) {
  const current = await service.get(id, account)
  if (current.status !== 'aguardando_crianca')
    return service.chooseChild(
      id,
      {
        ...input,
        responsible: true,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        authorizationContext: '0'.repeat(64),
      },
      account,
    )
  const preview = await service.childAuthorization(id, input.profileId, account)
  return service.chooseChild(
    id,
    {
      ...input,
      responsible: true,
      authorizationVersion: preview.authorization.version,
      authorizationContext: preview.authorization.context,
    },
    account,
  )
}

describe('a vista da inscrição (E1)', () => {
  test('sem o código, o "pagável" e o "vende pelo código"', async () => {
    const { service, esperandoCrianca } = await montar()
    const seeded = esperandoCrianca()
    const view = await service.get(seeded.id, FAMILIA)
    expect(view).toMatchObject({
      id: seeded.id,
      institutionName: 'Escola Aurora',
      institutionKind: 'escola',
      status: 'aguardando_crianca',
      grade: 'ef5',
      mural: null,
      endedBy: null,
    })
    for (const key of ['code', 'payable', 'institutionSellsCodePlan'])
      expect(key in view).toBe(false)
  })
})

describe('review-008: autorização da criança escolhida', () => {
  test('Ana para Bia não confirma acompanhamento com a autorização nominal de Ana', async () => {
    const { service, gateway, clock, esperandoCrianca } = await montar()
    const bia = gateway.addProfile(FAMILIA.userId, 'Bia Lima')
    const seeded = esperandoCrianca('Ana Lima')
    const before = await service.get(seeded.id, FAMILIA)
    expect(before.authorization.text).toContain('o posto de Ana Lima')
    clock.now = new Date('2026-12-02T15:00:00Z')

    const preview = await service.childAuthorization(seeded.id, bia, FAMILIA)
    expect(preview.authorization.text).toContain('Bia Lima')
    expect(
      await falha(service.chooseChild(seeded.id, { profileId: bia } as never, FAMILIA)),
    ).toBeInstanceOf(EnrollmentInvalidError)
    const chosen = await service.chooseChild(
      seeded.id,
      {
        profileId: bia,
        responsible: true,
        authorizationVersion: preview.authorization.version,
        authorizationContext: preview.authorization.context,
      },
      FAMILIA,
    )

    expect(chosen.child).toEqual({ profileId: bia, name: 'Bia Lima' })
    // A prova não pode continuar identificando outra criança e outra decisão familiar.
    expect(chosen.authorization.text).toContain('o posto de Bia Lima')
    expect(chosen.authorization.text).not.toContain('Ana Lima')
    expect(chosen.authorization.at).toBe(clock.now.toISOString())
  })
})

describe('ler e listar', () => {
  test('a inscrição de outra conta não existe', async () => {
    const { service, esperandoCrianca } = await montar()
    const seeded = esperandoCrianca()
    expect((await service.get(seeded.id, FAMILIA)).id).toBe(seeded.id)
    expect(await falha(service.get(seeded.id, OUTRA))).toBeInstanceOf(EnrollmentNotFoundError)
    expect(await falha(service.get('nao-e-uuid', FAMILIA))).toBeInstanceOf(EnrollmentNotFoundError)
    expect(await service.list(OUTRA)).toEqual([])
  })

  test('a lista da conta vem das mais novas para as mais antigas', async () => {
    const { service, esperandoCrianca, outraEscola } = await montar()
    const a = esperandoCrianca('Theo Lima')
    const b = esperandoCrianca('Maya Lima', outraEscola)
    expect((await service.list(FAMILIA)).map((e) => e.id)).toEqual([b.id, a.id])
  })
})

describe('escolher a criança e encerrar', () => {
  test('escolher só em aguardando_crianca; criança de outra conta ou já inscrita é recusada', async () => {
    const { service, gateway, store, escola, esperandoCrianca } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const daOutra = gateway.addProfile(OUTRA.userId, 'Rui')
    const pendente = store.seed({
      institutionId: escola,
      accountId: FAMILIA.userId,
      status: 'aguardando_pagamento',
    })
    expect(
      await falha(chooseAuthorized(service, pendente.id, { profileId: maya }, FAMILIA)),
    ).toBeInstanceOf(EnrollmentUnavailableError)
    // Maya já tem inscrição aberta aqui pelo perfil.
    store.seed({
      institutionId: escola,
      accountId: FAMILIA.userId,
      status: 'confirmada',
      profileId: maya,
      childName: 'Maya Lima',
    })
    const esperando = esperandoCrianca()
    const ja = await falha(chooseAuthorized(service, esperando.id, { profileId: maya }, FAMILIA))
    expect(ja).toBeInstanceOf(ChildAlreadyEnrolledError)
    const outra = await falha(
      chooseAuthorized(service, esperando.id, { profileId: daOutra }, FAMILIA),
    )
    expect(outra?.message).toBe('Escolha uma das crianças da sua conta.')
    expect(
      await falha(chooseAuthorized(service, esperando.id, { profileId: maya }, OUTRA)),
    ).toBeInstanceOf(EnrollmentNotFoundError)
  })

  test('pendente → cancelada (o nascimento sai); repetir é idempotente', async () => {
    const { service, store, gateway, escola } = await montar()
    const pendente = store.seed({
      institutionId: escola,
      accountId: FAMILIA.userId,
      status: 'aguardando_pagamento',
    })
    const cancelada = await service.end(pendente.id, FAMILIA)
    expect(cancelada).toMatchObject({ status: 'cancelada', endedAt: '2026-12-01T15:00:00.000Z' })
    expect(store.rows[0]).toMatchObject({ childBirthDate: null, endedBy: 'familia' })
    expect((await service.end(pendente.id, FAMILIA)).status).toBe('cancelada')
    expect(gateway.ends).toEqual([])
  })

  test('confirmada pela escolha → retirada persistida e entrega retomável', async () => {
    const { service, gateway, store, esperandoCrianca } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const seeded = esperandoCrianca('Maya Lima')
    expect((await chooseAuthorized(service, seeded.id, { profileId: maya }, FAMILIA)).status).toBe(
      'confirmada',
    )
    const linkId = store.rows[0]?.authLinkId
    gateway.down = true
    expect(await falha(service.end(seeded.id, FAMILIA))).toBeInstanceOf(UpstreamUnavailableError)
    expect(store.rows[0]?.status).toBe('encerrada')
    gateway.down = false
    const encerrada = await service.end(seeded.id, FAMILIA)
    expect(encerrada.status).toBe('encerrada')
    expect(gateway.ends.at(-1)).toBe(linkId ?? '')
    expect((await service.end(seeded.id, FAMILIA)).status).toBe('encerrada')
    expect(await falha(service.end(seeded.id, OUTRA))).toBeInstanceOf(EnrollmentNotFoundError)
  })

  test('escolher a criança: vínculo recusado pela borda (sem código do auth) → 502; com o código → 400', async () => {
    const { service, gateway, store, esperandoCrianca } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const seeded = esperandoCrianca()
    for (const [status, code] of [
      [404, null],
      [403, 'CONSUMER_NOT_ALLOWED'],
    ] as const) {
      gateway.studentLinkStatus = status
      gateway.studentLinkCode = code
      expect(
        await falha(chooseAuthorized(service, seeded.id, { profileId: maya }, FAMILIA)),
      ).toBeInstanceOf(UpstreamUnavailableError)
      expect(store.rows[0]?.status).toBe('aguardando_crianca')
    }
    gateway.studentLinkStatus = 404
    gateway.studentLinkCode = 'PROFILE_NOT_FOUND'
    const recusa = await falha(chooseAuthorized(service, seeded.id, { profileId: maya }, FAMILIA))
    expect(recusa).toBeInstanceOf(EnrollmentInvalidError)
    gateway.studentLinkStatus = null
    expect((await chooseAuthorized(service, seeded.id, { profileId: maya }, FAMILIA)).status).toBe(
      'confirmada',
    )
  })
})

describe('tirar do espaço (a instituição)', () => {
  test('a confirmada vira encerrada pela instituição; repetir devolve igual; a pendente não existe', async () => {
    const { service, gateway, store, escola, outraEscola, esperandoCrianca, syncs } = await montar()
    const maya = gateway.addProfile(FAMILIA.userId, 'Maya Lima')
    const seeded = esperandoCrianca('Maya Lima')
    await chooseAuthorized(service, seeded.id, { profileId: maya }, FAMILIA)
    // Pelo espaço de outra escola, a inscrição não existe (a política de linha).
    expect(
      await falha(
        service.endByInstitution(outraEscola, seeded.id, { actorId: ACTOR, clinic: false }),
      ),
    ).toBeInstanceOf(EnrollmentNotFoundError)
    const ended = await service.endByInstitution(escola, seeded.id, {
      actorId: ACTOR,
      clinic: false,
    })
    expect(ended).toEqual({ enrollmentId: seeded.id, endedAt: '2026-12-01T15:00:00.000Z' })
    expect(store.rows[0]).toMatchObject({ status: 'encerrada', endedBy: 'instituicao' })
    expect((await service.get(seeded.id, FAMILIA)).endedBy).toBe('instituicao')
    expect(
      await service.endByInstitution(escola, seeded.id, { actorId: ACTOR, clinic: false }),
    ).toEqual(ended)
    // Na escola o mural não depende da autorização da família: nada a empurrar.
    expect(syncs).toEqual([])

    const pendente = store.seed({
      institutionId: escola,
      accountId: OUTRA.userId,
      status: 'aguardando_pagamento',
    })
    expect(
      await falha(service.endByInstitution(escola, pendente.id, { actorId: ACTOR, clinic: false })),
    ).toBeInstanceOf(EnrollmentNotFoundError)
  })
})
