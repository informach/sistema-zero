import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  CHILD_NAME_ISSUE,
  ENROLLMENT_AUTHORIZATION_VERSION,
  type InstitutionKind,
} from '@sistemazero/core/institutions'
import {
  COURTESY_ENDING_TEMPLATE,
  COURTESY_INVITE_TEMPLATE,
} from '../../src/application/institution-courtesy.service'
import {
  CourtesyCountBusyError,
  CourtesyExistsError,
  CourtesyInvalidError,
  CourtesyNoSlotError,
  CourtesyNotFoundError,
  CourtesyStateError,
  CourtesyTakenError,
  CourtesyUnavailableError,
  type InstitutionManager,
} from '../../src/domain/courtesy'
import { EnrollmentRequestError } from '../../src/domain/enrollment'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
} from '../fakes/in-memory'
import { inMemoryCourtesies, RecordingLogger } from '../fakes/in-memory-courtesy'

// O plano de cortesia (lote 16). Contrato em docs/familias-e-escolas/contratos/lote-16-cortesia.md
// (seções 3, 6.5 a 6.7 e 13.2).
const ACTOR = '11111111-1111-4111-8111-111111111111'
const STAFF = { id: ACTOR, name: 'Equipe Zero' }
const GESTORA = '55555555-5555-4555-8555-555555555555'
const FAMILIA = '22222222-2222-4222-8222-222222222222'
const OUTRA = '33333333-3333-4333-8333-333333333333'
const TERCEIRA = '44444444-4444-4444-8444-444444444444'
const LEAD = '66666666-6666-4666-8666-666666666666'
const MAE = 'mae@exemplo.com'

async function erro(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
  } catch (error) {
    return error
  }
  return null
}

function coordenacao(userId = GESTORA): InstitutionManager {
  return { userId, name: 'Coordenadora Ana', role: 'coordenacao' }
}

async function montar(
  opts: {
    kind?: InstitutionKind
    payingFamilies?: number
    countedOn?: string
    now?: string
    kidsCommunityUrl?: string | null
    grantsPerCycle?: number
  } = {},
) {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const logger = new RecordingLogger()
  const gateway = new FakeInstitutionsGateway()
  const now = { value: new Date(opts.now ?? '2026-12-10T15:00:00Z') }
  const ctx = inMemoryCourtesies({
    staff,
    invitations,
    gateway,
    logger,
    now,
    kidsCommunityUrl: opts.kidsCommunityUrl,
    grantsPerCycle: opts.grantsPerCycle,
  })
  const criar = async (kind: InstitutionKind, name: string, code: string) => {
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
  const kind = opts.kind ?? 'clinica'
  const inst = await criar(
    kind,
    kind === 'escola' ? 'Escola Aurora' : 'Clínica Girassol',
    kind === 'escola' ? 'AURORA-2026' : 'GIRASSOL-CRIAR',
  )
  if (opts.payingFamilies !== undefined)
    ctx.store.setCount(inst, opts.payingFamilies, opts.countedOn ?? '2099-12-31')
  const code = kind === 'escola' ? 'AURORA-2026' : 'GIRASSOL-CRIAR'

  /** A família cria a inscrição pelo código (criança nova). */
  const inscrever = async (account: string, name = 'Theo Lima', codigo = code) => {
    const codeRow = staff.codes.get(codigo)
    const escola = codeRow
      ? staff.institutions.get(codeRow.institutionId)?.kind === 'escola'
      : false
    const { enrollment } = await ctx.enrollments.create(
      {
        code: codigo,
        child: { name, birthDate: '2017-04-10' },
        ...(escola ? { grade: 'ef4' } : { professionalRef: null }),
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        responsible: true,
      },
      { userId: account },
    )
    return enrollment.id
  }

  /** Indica (pela equipe), a família se inscreve e aceita: a cortesia fica `ativa`. */
  const ativar = async (email = MAE, account = FAMILIA, name = 'Theo Lima') => {
    const { courtesy } = await ctx.service.staffIndicate(
      inst,
      { email, childName: name, reason: 'A clínica pediu esta indicação por e-mail.' },
      STAFF,
    )
    const enrollmentId = await inscrever(account, name)
    await ctx.service.accept(enrollmentId, { userId: account, email })
    return { courtesyId: courtesy.id, enrollmentId }
  }

  const row = (id: string) => {
    const found = ctx.store.rows.find((r) => r.id === id)
    if (!found) throw new Error('cortesia sumiu')
    return found
  }

  return { ...ctx, staff, invitations, logger, inst, code, criar, inscrever, ativar, row }
}

describe('indicar pelo espaço da instituição', () => {
  test('a coordenação indica: grava a indicada e manda o e-mail com o código mais antigo', async () => {
    const t = await montar({ payingFamilies: 20 })
    await t.staff.createCode(t.inst, 'GIRASSOL-NOVO', ACTOR)
    const result = await t.service.indicate(
      t.inst,
      { email: ' Mae@Exemplo.com ', childName: '  Theo   Lima ' },
      coordenacao(),
    )
    expect(result.emailSent).toBe(true)
    expect(result.courtesy).toMatchObject({
      status: 'indicada',
      email: MAE,
      childName: 'Theo Lima',
      indicatedVia: 'instituicao',
      renews: false,
      rank: null,
    })
    expect(t.gateway.linkChecks).toEqual([
      { userId: GESTORA, institutionId: t.inst, role: 'coordenacao' },
    ])
    const [enviado] = t.gateway.emails
    expect(enviado?.input).toEqual({
      templateKey: COURTESY_INVITE_TEMPLATE,
      recipient: { name: MAE, email: MAE },
      variables: {
        instituicao: 'A Clínica Girassol',
        crianca: 'Theo Lima',
        email: MAE,
        link: 'https://kids.exemplo.com.br/codigo/GIRASSOL-CRIAR',
      },
    })
    expect(enviado?.idempotencyKey).toBe(`institutions-courtesy-invite:${result.courtesy.id}`)
    expect(t.row(result.courtesy.id)).toMatchObject({
      slot: 1,
      indicatedBy: GESTORA,
      indicatedByName: 'Coordenadora Ana',
      inviteExpiresAt: '2027-01-09T15:00:00.000Z',
    })
  })

  test('a gestão indica na escola', async () => {
    const t = await montar({ kind: 'escola', payingFamilies: 25 })
    const result = await t.service.indicate(
      t.inst,
      { email: MAE, childName: 'Lia Souza' },
      { userId: GESTORA, name: null, role: 'gestao' },
    )
    expect(result.courtesy.status).toBe('indicada')
    expect(t.gateway.linkChecks[0]?.role).toBe('gestao')
    expect(t.gateway.emails[0]?.input.variables.instituicao).toBe('A Escola Aurora')
  })

  test('vínculo encerrado na checagem dá 403; auth fora dá 502; nada é gravado', async () => {
    const t = await montar({ payingFamilies: 20 })
    t.gateway.linkActive = false
    expect(
      await erro(() =>
        t.service.indicate(t.inst, { email: MAE, childName: 'Theo' }, coordenacao()),
      ),
    ).toBeInstanceOf(ForbiddenError)
    t.gateway.linkActive = true
    t.gateway.down = true
    expect(
      await erro(() =>
        t.service.indicate(t.inst, { email: MAE, childName: 'Theo' }, coordenacao()),
      ),
    ).toBeInstanceOf(UpstreamUnavailableError)
    expect(t.store.rows).toHaveLength(0)
    expect(t.gateway.emails).toHaveLength(0)
  })

  test('vagas: 19 pagantes não dão vaga; 20 dão uma; a segunda é recusada', async () => {
    const t = await montar({ payingFamilies: 19 })
    const indicar = (email: string) =>
      t.service.indicate(t.inst, { email, childName: 'Theo Lima' }, coordenacao())
    const semVaga = await erro(() => indicar(MAE))
    expect(semVaga).toBeInstanceOf(CourtesyNoSlotError)
    expect((semVaga as Error).message).toBe(
      'Ainda não há plano de cortesia livre. Um plano chega a cada 20 famílias pagantes pelo código.',
    )
    t.store.setCount(t.inst, 20, '2099-12-31')
    expect((await indicar(MAE)).courtesy.status).toBe('indicada')
    expect(await erro(() => indicar('pai@exemplo.com'))).toBeInstanceOf(CourtesyNoSlotError)
  })

  test('duas indicações ao mesmo tempo: uma passa e a outra recebe COURTESY_NO_SLOT', async () => {
    const t = await montar({ payingFamilies: 20 })
    const results = await Promise.allSettled([
      t.service.indicate(t.inst, { email: MAE, childName: 'Theo Lima' }, coordenacao()),
      t.service.indicate(
        t.inst,
        { email: 'pai@exemplo.com', childName: 'Lia Lima' },
        coordenacao(),
      ),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const recusa = results.find((r) => r.status === 'rejected')
    expect(recusa?.status === 'rejected' ? recusa.reason : null).toBeInstanceOf(CourtesyNoSlotError)
    expect(t.store.rows).toHaveLength(1)
  })

  test('o mesmo e-mail duas vezes dá COURTESY_EXISTS', async () => {
    const t = await montar({ payingFamilies: 40 })
    await t.service.indicate(t.inst, { email: MAE, childName: 'Theo Lima' }, coordenacao())
    const repetido = await erro(() =>
      t.service.indicate(t.inst, { email: 'MAE@exemplo.com', childName: 'Lia' }, coordenacao()),
    )
    expect(repetido).toBeInstanceOf(CourtesyExistsError)
    expect((repetido as Error).message).toBe('Já existe uma indicação aberta para este e-mail.')
  })

  test('instituição pausada ou sem código ativo dá COURTESY_UNAVAILABLE', async () => {
    const t = await montar({ payingFamilies: 20 })
    const indicar = () =>
      t.service.indicate(t.inst, { email: MAE, childName: 'Theo Lima' }, coordenacao())
    await t.staff.updateInstitution(t.inst, { status: 'pausada' })
    const pausada = await erro(indicar)
    expect(pausada).toBeInstanceOf(CourtesyUnavailableError)
    expect((pausada as Error).message).toBe(
      'A Clínica Girassol não está oferecendo o plano pelo código agora.',
    )
    await t.staff.updateInstitution(t.inst, { status: 'em_uso' })
    const codigo = t.staff.codes.get('GIRASSOL-CRIAR')
    if (codigo) codigo.status = 'disabled'
    const semCodigo = await erro(indicar)
    expect((semCodigo as Error).message).toBe(
      'A Clínica Girassol ainda não tem um código ativo para as famílias.',
    )
  })

  test('a falha do e-mail mantém a indicação com emailSent false (e sem a base do Kids)', async () => {
    const t = await montar({ payingFamilies: 40 })
    t.gateway.emailDown = true
    const caiu = await t.service.indicate(t.inst, { email: MAE, childName: 'Theo' }, coordenacao())
    expect(caiu.emailSent).toBe(false)
    expect(t.store.rows).toHaveLength(1)
    const semBase = await montar({ payingFamilies: 20, kidsCommunityUrl: null })
    const r = await semBase.service.indicate(
      semBase.inst,
      { email: MAE, childName: 'Theo' },
      coordenacao(),
    )
    expect(r.emailSent).toBe(false)
    expect(semBase.gateway.emails).toHaveLength(0)
  })

  test('as réguas do e-mail e do nome dão COURTESY_INVALID com a frase', async () => {
    const t = await montar({ payingFamilies: 20 })
    const email = await erro(() =>
      t.service.indicate(t.inst, { email: 'sem-arroba', childName: 'Theo' }, coordenacao()),
    )
    expect(email).toBeInstanceOf(CourtesyInvalidError)
    expect((email as Error).message).toBe('Confira o e-mail do responsável.')
    const nome = await erro(() =>
      t.service.indicate(t.inst, { email: MAE, childName: 'T' }, coordenacao()),
    )
    expect((nome as Error).message).toBe(CHILD_NAME_ISSUE)
  })
})

describe('indicar pela equipe', () => {
  test('com motivo: a entrada da equipe é gravada e indicated_via fica equipe', async () => {
    const t = await montar({ payingFamilies: 20 })
    const result = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo Lima', reason: '  A clínica pediu por telefone hoje.  ' },
      STAFF,
    )
    expect(result.courtesy.indicatedVia).toBe('equipe')
    expect(t.gateway.linkChecks).toHaveLength(0)
    expect(t.staff.entries.map((e) => e.reason)).toEqual(['A clínica pediu por telefone hoje.'])
    expect(t.row(result.courtesy.id)).toMatchObject({
      indicatedBy: ACTOR,
      indicatedByName: 'Equipe Zero',
    })
  })

  test('sem motivo de 10 a 500 caracteres: COURTESY_INVALID e nenhuma entrada', async () => {
    const t = await montar({ payingFamilies: 20 })
    const curto = await erro(() =>
      t.service.staffIndicate(t.inst, { email: MAE, childName: 'Theo', reason: 'curto' }, STAFF),
    )
    expect(curto).toBeInstanceOf(CourtesyInvalidError)
    expect((curto as Error).message).toBe('Escreva o motivo, de 10 a 500 caracteres.')
    expect(t.staff.entries).toHaveLength(0)
    expect(t.store.rows).toHaveLength(0)
  })
})

describe('o aceite da família', () => {
  test('criança nova: concessão, perfil, vínculo e ativa; a linha do plano fica cortesia', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const enrollmentId = await t.inscrever(FAMILIA)
    // No vínculo do aluno, a cortesia ainda não está ativa (a ativa é o último passo).
    let statusNoVinculo = ''
    t.gateway.beforeStudentSave = async () => {
      statusNoVinculo = t.row(courtesy.id).status
    }
    const { enrollment } = await t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE })
    expect(t.gateway.calls).toEqual(['grant', 'profile', 'studentLink'])
    expect(statusNoVinculo).toBe('indicada')
    expect(enrollment.status).toBe('confirmada')
    expect(t.gateway.grants).toEqual([
      {
        accountId: FAMILIA,
        sourceId: `institution:${t.inst}:cortesia:${courtesy.id}:2026-12`,
        expiresAt: '2027-01-03T03:00:00.000Z',
        deliveryId: `institution-courtesy:${courtesy.id}:2026-12`,
      },
    ])
    expect(t.row(courtesy.id)).toMatchObject({
      status: 'ativa',
      accountId: FAMILIA,
      enrollmentId,
      grantedMonth: '2026-12',
      accessUntil: '2027-01-03T03:00:00.000Z',
      acceptedAt: '2026-12-10T15:00:00.000Z',
    })
    expect(t.enrollmentStore.plans).toEqual([
      expect.objectContaining({
        enrollmentId,
        source: 'cortesia',
        sku: 'plano-familia-codigo',
        offerSlug: 'plano-familia-codigo-mensal',
        leadId: null,
      }),
    ])
    expect(t.store.grants[0]).toMatchObject({ status: 'liberada', attempts: 1 })
    const aceito = t.logger.entries.find((e) => e.event === 'institutions.courtesy.accepted')
    expect(JSON.stringify(aceito)).not.toContain(MAE)
  })

  test('criança já inscrita (a família que já paga): não confirma de novo e nada é cancelado', async () => {
    const t = await montar({ payingFamilies: 20 })
    const enrollmentId = await t.inscrever(FAMILIA)
    await t.enrollments.confirm({
      enrollmentId,
      accountId: FAMILIA,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: LEAD,
    })
    t.gateway.calls.length = 0
    await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const { enrollment } = await t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE })
    expect(enrollment.status).toBe('confirmada')
    expect(t.gateway.calls).toEqual(['grant'])
    expect(t.enrollmentStore.plans.map((p) => p.source)).toEqual(['pagamento'])
  })

  test('repetir é idempotente; e-mail diferente dá COURTESY_NOT_FOUND com a frase da família', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { enrollmentId } = await t.ativar()
    const repetido = await t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE })
    expect(repetido.enrollment.status).toBe('confirmada')
    expect(t.gateway.grants).toHaveLength(1)
    const outro = await t.inscrever(OUTRA, 'Lia Lima')
    const perdido = await erro(() =>
      t.service.accept(outro, { userId: OUTRA, email: 'outro@exemplo.com' }),
    )
    expect(perdido).toBeInstanceOf(CourtesyNotFoundError)
    expect((perdido as Error).message).toBe(
      'Não encontramos um plano de cortesia para o seu e-mail na Clínica Girassol. Confira se você entrou com o e-mail que a Clínica Girassol usou na indicação.',
    )
    expect(
      await erro(() => t.service.accept(outro, { userId: OUTRA, email: null })),
    ).toBeInstanceOf(CourtesyNotFoundError)
  })

  test('a inscrição de outra instituição não acha a cortesia', async () => {
    const t = await montar({ payingFamilies: 20 })
    await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    await t.criar('parceira', 'Projeto Farol', 'FAROL-2026')
    const deOutra = await t.inscrever(FAMILIA, 'Theo Lima', 'FAROL-2026')
    expect(
      await erro(() => t.service.accept(deOutra, { userId: FAMILIA, email: MAE })),
    ).toBeInstanceOf(CourtesyNotFoundError)
    expect(t.gateway.grants).toHaveLength(0)
  })

  test('a concessão com 502 deixa a cortesia presa, e o ciclo termina o aceite', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const enrollmentId = await t.inscrever(FAMILIA)
    t.gateway.membersDown = true
    const caiu = await erro(() => t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE }))
    expect(caiu).toBeInstanceOf(UpstreamUnavailableError)
    expect((caiu as Error).message).toBe(
      'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
    )
    expect(t.row(courtesy.id)).toMatchObject({
      status: 'indicada',
      accountId: FAMILIA,
      enrollmentId,
    })
    t.gateway.membersDown = false
    expect(await t.service.runCycle()).toBe('ran')
    expect(t.row(courtesy.id).status).toBe('ativa')
    expect(t.enrollmentStore.rows.find((r) => r.id === enrollmentId)?.status).toBe('confirmada')
  })

  test('a cortesia presa à inscrição de outra criança dá COURTESY_TAKEN', async () => {
    const t = await montar({ payingFamilies: 20 })
    await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const primeira = await t.inscrever(FAMILIA, 'Theo Lima')
    const segunda = await t.inscrever(FAMILIA, 'Lia Lima')
    t.gateway.membersDown = true
    await erro(() => t.service.accept(primeira, { userId: FAMILIA, email: MAE }))
    t.gateway.membersDown = false
    const presa = await erro(() => t.service.accept(segunda, { userId: FAMILIA, email: MAE }))
    expect(presa).toBeInstanceOf(CourtesyTakenError)
    expect((presa as Error).message).toBe(
      'Esta cortesia já está na inscrição de outra criança da sua família.',
    )
  })

  test('o funil não confirma com cortesia; o pagamento vence a cortesia na linha do plano', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { enrollmentId } = await t.ativar()
    const confirmar = (planSource: string, leadId: string | null) =>
      t.enrollments.confirm({
        enrollmentId,
        accountId: FAMILIA,
        planSource,
        planSku: 'plano-familia-codigo',
        offerSlug: 'plano-familia-codigo-mensal',
        leadId,
      })
    expect(await erro(() => confirmar('cortesia', null))).toBeInstanceOf(EnrollmentRequestError)
    expect((await confirmar('pagamento', LEAD)).outcome).toBe('ja_confirmada')
    expect(t.enrollmentStore.plans.find((p) => p.enrollmentId === enrollmentId)).toMatchObject({
      source: 'pagamento',
      leadId: LEAD,
    })
  })

  test('as opções da inscrição trazem a indicação só para o e-mail certo', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const certa = await t.enrollments.options(t.code, { userId: FAMILIA, email: MAE })
    expect(certa.courtesy).toEqual({ id: courtesy.id, childName: 'Theo' })
    const outra = await t.enrollments.options(t.code, { userId: FAMILIA, email: 'x@exemplo.com' })
    expect(outra.courtesy).toBeNull()
    const semEmail = await t.enrollments.options(t.code, { userId: FAMILIA })
    expect(semEmail.courtesy).toBeNull()
  })
})

describe('cancelar e parar', () => {
  test('cancelar a indicada é idempotente; a ativa recusa; de outra instituição não existe', async () => {
    const t = await montar({ payingFamilies: 40 })
    const equipe = { via: 'equipe' as const, userId: ACTOR, name: null }
    const { courtesy } = await t.service.indicate(
      t.inst,
      { email: 'pai@exemplo.com', childName: 'Lia' },
      coordenacao(),
    )
    const cancelada = await t.service.cancel(t.inst, courtesy.id, equipe)
    expect(cancelada.courtesy).toMatchObject({ status: 'cancelada', endedReason: 'cancelada' })
    expect((await t.service.cancel(t.inst, courtesy.id, equipe)).courtesy.status).toBe('cancelada')
    const { courtesyId } = await t.ativar()
    const ativa = await erro(() => t.service.cancel(t.inst, courtesyId, equipe))
    expect(ativa).toBeInstanceOf(CourtesyStateError)
    expect((ativa as Error).message).toBe('Esta indicação já foi aceita ou encerrada.')
    const outra = await t.criar('escola', 'Escola Aurora', 'AURORA-2026')
    const perdida = await erro(() => t.service.cancel(outra, courtesyId, equipe))
    expect(perdida).toBeInstanceOf(CourtesyNotFoundError)
    expect((perdida as Error).message).toBe('Não encontramos esta cortesia.')
  })

  test('parar a renovação só na ativa; ela continua valendo e não renova', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.indicate(
      t.inst,
      { email: 'pai@exemplo.com', childName: 'Lia' },
      coordenacao(),
    )
    const indicada = await erro(() =>
      t.service.stop(t.inst, courtesy.id, { via: 'instituicao', ...coordenacao() }),
    )
    expect((indicada as Error).message).toBe('Este plano de cortesia não está em uso.')
    await t.service.cancel(t.inst, courtesy.id, { via: 'instituicao', ...coordenacao() })
    const { courtesyId } = await t.ativar()
    const parada = await t.service.stop(t.inst, courtesyId, {
      via: 'instituicao',
      ...coordenacao(),
    })
    expect(parada.courtesy).toMatchObject({
      status: 'ativa',
      renews: false,
      renewalStopped: true,
      rank: 1,
      childName: 'Theo L.',
      lastDay: '2026-12-31',
    })
    expect(t.row(courtesyId).renewalStoppedBy).toBe(GESTORA)
  })
})

describe('as vistas', () => {
  test('o espaço vê o número, as vagas e a ativa com a posição; o Admin vê os meses', async () => {
    const t = await montar({ payingFamilies: 27 })
    const { courtesyId } = await t.ativar()
    const view = await t.service.spaceView(t.inst)
    expect(view).toMatchObject({
      payingFamilies: 27,
      slots: 1,
      open: 1,
      canIndicate: false,
      indicateBlocked: 'sem-vaga',
    })
    expect(view.courtesies[0]).toMatchObject({
      id: courtesyId,
      status: 'ativa',
      childName: 'Theo L.',
      renews: true,
      rank: 1,
    })
    const admin = await t.service.adminView(t.inst)
    expect(admin.courtesies[0]).toMatchObject({
      indicatedByName: 'Equipe Zero',
      grants: [{ month: '2026-12', status: 'liberada', attempts: 1 }],
    })
  })
})

describe('o ciclo', () => {
  /** Uma inscrição elegível gravada direto na loja (com a linha do plano). */
  function semear(
    t: Awaited<ReturnType<typeof montar>>,
    input: {
      institutionId: string
      code: string
      accountId: string
      confirmedAt: string
      planSource: 'pagamento' | 'plano-existente'
      seq: number
    },
  ) {
    const codeRow = t.staff.codes.get(input.code)
    if (!codeRow) throw new Error('código')
    const id = `ffffffff-0000-4000-8000-${String(input.seq).padStart(12, '0')}`
    const profileId = `dddddddd-0000-4000-8000-${String(input.seq).padStart(12, '0')}`
    t.enrollmentStore.rows.push({
      id,
      institutionId: input.institutionId,
      codeId: codeRow.id,
      accountId: input.accountId,
      profileId,
      childName: 'Criança',
      childBirthDate: null,
      childRef: `profile:${profileId}`,
      grade: null,
      professionalUserId: null,
      professionalName: null,
      status: 'confirmada',
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      authorizationText: 'Texto.',
      authorizedAt: input.confirmedAt,
      authLinkId: profileId,
      confirmedAt: input.confirmedAt,
      endedAt: null,
      endedBy: null,
      createdAt: input.confirmedAt,
      updatedAt: input.confirmedAt,
      muralConsentAt: null,
    })
    t.enrollmentStore.plans.push({
      enrollmentId: id,
      institutionId: input.institutionId,
      accountId: input.accountId,
      source: input.planSource,
      sku: 'plano-familia-codigo',
      offerSlug: null,
      leadId:
        input.planSource === 'pagamento'
          ? `eeeeeeee-0000-4000-8000-${String(input.seq).padStart(12, '0')}`
          : null,
    })
  }

  test('a contagem conta uma vez por dia, grava só números e não registra contas no log', async () => {
    const t = await montar()
    const escola = await t.criar('escola', 'Escola Aurora', 'AURORA-2026')
    // A família 1 pagou na clínica e também tem inscrição na escola: conta só na clínica.
    semear(t, {
      institutionId: t.inst,
      code: 'GIRASSOL-CRIAR',
      accountId: FAMILIA,
      confirmedAt: '2026-10-01T10:00:00.000Z',
      planSource: 'pagamento',
      seq: 1,
    })
    semear(t, {
      institutionId: escola,
      code: 'AURORA-2026',
      accountId: FAMILIA,
      confirmedAt: '2026-09-01T10:00:00.000Z',
      planSource: 'plano-existente',
      seq: 2,
    })
    // A família 2 paga, sem pagar por inscrição: conta na mais antiga (a escola).
    semear(t, {
      institutionId: escola,
      code: 'AURORA-2026',
      accountId: OUTRA,
      confirmedAt: '2026-11-01T10:00:00.000Z',
      planSource: 'plano-existente',
      seq: 3,
    })
    // A família 3 não paga.
    semear(t, {
      institutionId: t.inst,
      code: 'GIRASSOL-CRIAR',
      accountId: TERCEIRA,
      confirmedAt: '2026-11-02T10:00:00.000Z',
      planSource: 'plano-existente',
      seq: 4,
    })
    t.gateway.payingAccounts.add(FAMILIA)
    t.gateway.payingAccounts.add(OUTRA)
    expect(await t.service.runCycle()).toBe('ran')
    expect(t.store.counts.get(t.inst)).toMatchObject({ payingFamilies: 1, countedOn: '2026-12-10' })
    expect(t.store.counts.get(escola)?.payingFamilies).toBe(1)
    expect(t.gateway.payerQueries).toEqual([[FAMILIA, OUTRA, TERCEIRA].sort()])
    // A mesma data: não conta de novo.
    await t.service.runCycle()
    expect(t.gateway.payerQueries).toHaveLength(1)
    const contado = t.logger.entries.find((e) => e.event === 'institutions.courtesy.counted')
    expect(contado?.data).toEqual({ institutions: 2, payingFamilies: 2 })
    const log = JSON.stringify(t.logger.entries)
    for (const account of [FAMILIA, OUTRA, TERCEIRA]) expect(log).not.toContain(account)
    // O dia seguinte conta de novo; o members fora deixa a contagem de ontem.
    t.now.value = new Date('2026-12-11T15:00:00Z')
    t.gateway.membersDown = true
    await t.service.runCycle()
    expect(t.store.counts.get(t.inst)?.countedOn).toBe('2026-12-10')
    expect(t.logger.entries.some((e) => e.event === 'institutions.courtesy.count_failed')).toBe(
      true,
    )
  })

  test('a renovação nos últimos 5 dias libera o mês seguinte uma vez só', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesyId } = await t.ativar()
    t.now.value = new Date('2026-12-26T15:00:00Z')
    await t.service.runCycle()
    expect(t.gateway.grants).toHaveLength(1)
    t.now.value = new Date('2026-12-28T15:00:00Z')
    await t.service.runCycle()
    await t.service.runCycle()
    expect(t.gateway.grants.map((g) => g.sourceId.slice(-7))).toEqual(['2026-12', '2027-01'])
    expect(t.row(courtesyId)).toMatchObject({
      status: 'ativa',
      grantedMonth: '2027-01',
      accessUntil: '2027-02-03T03:00:00.000Z',
    })
  })

  test('abaixo das vagas: o aviso sai uma vez e depois da validade fica encerrada (contagem)', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesyId } = await t.ativar()
    t.store.setCount(t.inst, 19, '2099-12-31')
    t.now.value = new Date('2026-12-28T15:00:00Z')
    await t.service.runCycle()
    expect(
      t.gateway.emails.filter((e) => e.input.templateKey === COURTESY_ENDING_TEMPLATE),
    ).toHaveLength(0)
    t.now.value = new Date('2026-12-31T15:00:00Z')
    await t.service.runCycle()
    await t.service.runCycle()
    const avisos = t.gateway.emails.filter((e) => e.input.templateKey === COURTESY_ENDING_TEMPLATE)
    expect(avisos).toHaveLength(1)
    expect(avisos[0]?.input).toEqual({
      templateKey: COURTESY_ENDING_TEMPLATE,
      recipient: { name: MAE, email: MAE },
      variables: {
        de_instituicao: 'da Clínica Girassol',
        crianca: 'Theo Lima',
        data: '31 de dezembro',
        link: 'https://kids.exemplo.com.br/login/responsavel?next=%2Fpais%2Fconta%2Fplanos',
      },
    })
    expect(avisos[0]?.idempotencyKey).toBe(`institutions-courtesy-ending:${courtesyId}:2026-12`)
    expect(t.row(courtesyId).status).toBe('ativa')
    t.now.value = new Date('2027-01-03T03:00:01Z')
    await t.service.runCycle()
    expect(t.row(courtesyId)).toMatchObject({ status: 'encerrada', endedReason: 'contagem' })
    // Nada foi revogado nem liberado a mais.
    expect(t.gateway.grants).toHaveLength(1)
    expect(t.gateway.ends).toHaveLength(0)
  })

  test('parar a renovação, a inscrição encerrada e a instituição encerrada; pausada renova', async () => {
    const casos = [
      { name: 'parada', reason: 'parada' },
      { name: 'inscricao', reason: 'inscricao' },
      { name: 'instituicao', reason: 'instituicao' },
    ] as const
    for (const caso of casos) {
      const t = await montar({ payingFamilies: 20 })
      const { courtesyId, enrollmentId } = await t.ativar()
      if (caso.name === 'parada')
        await t.service.stop(t.inst, courtesyId, { via: 'equipe', userId: ACTOR, name: null })
      if (caso.name === 'inscricao') await t.enrollments.end(enrollmentId, { userId: FAMILIA })
      if (caso.name === 'instituicao')
        await t.staff.updateInstitution(t.inst, { status: 'encerrada' })
      t.now.value = new Date('2027-01-03T03:00:01Z')
      await t.service.runCycle()
      expect({ caso: caso.name, ...t.row(courtesyId) }).toMatchObject({
        caso: caso.name,
        status: 'encerrada',
        endedReason: caso.reason,
      })
      expect(t.gateway.grants).toHaveLength(1)
    }
    const pausada = await montar({ payingFamilies: 20 })
    const { courtesyId } = await pausada.ativar()
    await pausada.staff.updateInstitution(pausada.inst, { status: 'pausada' })
    pausada.now.value = new Date('2026-12-29T15:00:00Z')
    await pausada.service.runCycle()
    expect(pausada.row(courtesyId).grantedMonth).toBe('2027-01')
  })

  test('a indicação vencida vira cancelada (prazo)', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.indicate(
      t.inst,
      { email: MAE, childName: 'Theo' },
      coordenacao(),
    )
    t.now.value = new Date('2027-01-09T15:00:01Z')
    await t.service.runCycle()
    expect(t.row(courtesy.id)).toMatchObject({ status: 'cancelada', endedReason: 'prazo' })
  })

  test('a liberação pendente repete a cada volta, com alerta da 3ª tentativa em diante', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesyId } = await t.ativar()
    t.gateway.membersDown = true
    t.now.value = new Date('2026-12-29T15:00:00Z')
    await t.service.runCycle()
    await t.service.runCycle()
    expect(t.logger.entries.some((e) => e.event === 'institutions.courtesy.grant_failing')).toBe(
      false,
    )
    await t.service.runCycle()
    expect(t.store.grants.find((g) => g.month === '2027-01')).toMatchObject({
      status: 'pendente',
      attempts: 3,
      lastStatus: 502,
    })
    expect(
      t.logger.entries.some(
        (e) => e.level === 'error' && e.event === 'institutions.courtesy.grant_failing',
      ),
    ).toBe(true)
    t.gateway.membersDown = false
    await t.service.runCycle()
    expect(t.row(courtesyId).grantedMonth).toBe('2027-01')
    expect(t.store.grants.find((g) => g.month === '2027-01')?.status).toBe('liberada')
  })

  test('o lock ocupado faz a volta não rodar; o "Contar de novo agora" responde ocupado', async () => {
    const t = await montar()
    t.lock.held = true
    expect(await t.service.runCycle()).toBe('busy')
    expect(t.gateway.payerQueries).toHaveLength(0)
    expect(await erro(() => t.service.recount(t.inst))).toBeInstanceOf(CourtesyCountBusyError)
    t.lock.held = false
    const view = await t.service.recount(t.inst)
    expect(view).toMatchObject({ payingFamilies: 0, countedOn: '2026-12-10' })
    // Com uma inscrição elegível, a contagem pergunta ao members; fora do ar, 502.
    semear(t, {
      institutionId: t.inst,
      code: 'GIRASSOL-CRIAR',
      accountId: FAMILIA,
      confirmedAt: '2026-10-01T10:00:00.000Z',
      planSource: 'pagamento',
      seq: 9,
    })
    t.gateway.membersDown = true
    expect(await erro(() => t.service.recount(t.inst))).toBeInstanceOf(UpstreamUnavailableError)
  })
})

describe('consertos da revisão (lote 16)', () => {
  const equipe = { via: 'equipe' as const, userId: ACTOR, name: null }
  const doMes = (t: Awaited<ReturnType<typeof montar>>, month: string) =>
    t.gateway.grants.filter((g) => g.sourceId.endsWith(month))

  test('1. o mês pendente não é liberado quando a régua deixou de valer (parada, contagem)', async () => {
    for (const caso of ['parada', 'contagem'] as const) {
      const t = await montar({ payingFamilies: 20 })
      const { courtesyId } = await t.ativar()
      // Dia 27: a renovação falha na borda (5xx) e o mês de janeiro fica pendente.
      t.gateway.membersDown = true
      t.now.value = new Date('2026-12-27T15:00:00Z')
      await t.service.runCycle()
      expect(t.store.grants.find((g) => g.month === '2027-01')).toMatchObject({
        status: 'pendente',
        attempts: 1,
      })
      // Dia 28: a renovação é parada (ou a contagem cai abaixo de 20) e o members volta.
      if (caso === 'parada') await t.service.stop(t.inst, courtesyId, equipe)
      else t.store.setCount(t.inst, 19, '2099-12-31')
      t.gateway.membersDown = false
      t.now.value = new Date('2026-12-28T15:00:00Z')
      await t.service.runCycle()
      expect({ caso, janeiro: doMes(t, '2027-01').length }).toEqual({ caso, janeiro: 1 })
      expect(t.store.grants.some((g) => g.month === '2027-01')).toBe(false)
      expect(t.row(courtesyId).grantedMonth).toBe('2026-12')
      t.now.value = new Date('2027-01-03T03:00:01Z')
      await t.service.runCycle()
      expect(t.row(courtesyId)).toMatchObject({ status: 'encerrada', endedReason: caso })
      expect(doMes(t, '2027-01')).toHaveLength(1)
    }
  })

  test('2. o mês recusado pelo members (409): aviso, encerrada (parada) e o erro uma vez só', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesyId } = await t.ativar()
    t.gateway.grantStatus = 409
    t.now.value = new Date('2026-12-28T15:00:00Z')
    await t.service.runCycle()
    await t.service.runCycle()
    await t.service.runCycle()
    expect(doMes(t, '2027-01')).toHaveLength(1)
    expect(t.row(courtesyId)).toMatchObject({ status: 'ativa', renewalStoppedBy: null })
    expect(t.row(courtesyId).renewalStoppedAt).not.toBeNull()
    expect((await t.service.spaceView(t.inst)).courtesies[0]).toMatchObject({
      renews: false,
      renewalStopped: true,
    })
    t.now.value = new Date('2026-12-31T15:00:00Z')
    await t.service.runCycle()
    await t.service.runCycle()
    expect(
      t.gateway.emails.filter((e) => e.input.templateKey === COURTESY_ENDING_TEMPLATE),
    ).toHaveLength(1)
    t.now.value = new Date('2027-01-03T03:00:01Z')
    await t.service.runCycle()
    expect(t.row(courtesyId)).toMatchObject({ status: 'encerrada', endedReason: 'parada' })
    const recusas = t.logger.entries.filter(
      (e) => e.event === 'institutions.courtesy.grant_refused',
    )
    expect(recusas).toHaveLength(1)
    expect(recusas[0]?.level).toBe('error')
    expect(doMes(t, '2027-01')).toHaveLength(1)
  })

  test('2. no aceite, a recusa do members é definitiva: 409 com a frase e a cortesia fechada', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const enrollmentId = await t.inscrever(FAMILIA)
    t.gateway.grantStatus = 409
    const recusa = await erro(() => t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE }))
    expect(recusa).toBeInstanceOf(CourtesyUnavailableError)
    expect((recusa as Error).message).toBe(
      'Não foi possível liberar a cortesia. Fale com a instituição.',
    )
    expect(t.row(courtesy.id)).toMatchObject({ status: 'cancelada', endedReason: 'cancelada' })
    expect(t.enrollmentStore.rows.find((r) => r.id === enrollmentId)?.status).toBe(
      'aguardando_pagamento',
    )
    // A vaga volta: a instituição indica de novo (outra cortesia, outro sourceId).
    t.gateway.grantStatus = null
    const nova = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu de novo a indicação.' },
      STAFF,
    )
    expect(nova.courtesy.id).not.toBe(courtesy.id)
    // No ciclo (o aceite preso que o members passou a recusar), a cortesia também fecha.
    const t2 = await montar({ payingFamilies: 20 })
    const indicada = await t2.service.staffIndicate(
      t2.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const inscricao = await t2.inscrever(FAMILIA)
    t2.gateway.membersDown = true
    await erro(() => t2.service.accept(inscricao, { userId: FAMILIA, email: MAE }))
    t2.gateway.membersDown = false
    t2.gateway.grantStatus = 409
    await t2.service.runCycle()
    expect(t2.row(indicada.courtesy.id)).toMatchObject({
      status: 'cancelada',
      endedReason: 'cancelada',
    })
  })

  test('3. a indicação presa sem nenhum mês liberado vence; a com um mês liberado espera', async () => {
    const t = await montar({ payingFamilies: 20 })
    const { courtesy } = await t.service.staffIndicate(
      t.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const enrollmentId = await t.inscrever(FAMILIA)
    // O aceite prende a cortesia e nunca libera (o members fora, ou o seed da oferta ausente).
    t.gateway.membersDown = true
    await erro(() => t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE }))
    expect(t.row(courtesy.id)).toMatchObject({ accountId: FAMILIA, grantedMonth: null })
    // Passou o prazo de 30 dias: as opções não trazem mais a indicação e o aceite recusa.
    t.now.value = new Date('2027-01-09T15:00:01Z')
    expect(
      (await t.enrollments.options(t.code, { userId: FAMILIA, email: MAE })).courtesy,
    ).toBeNull()
    t.gateway.membersDown = false
    const vencida = await erro(() =>
      t.service.accept(enrollmentId, { userId: FAMILIA, email: MAE }),
    )
    expect(vencida).toBeInstanceOf(CourtesyUnavailableError)
    expect((vencida as Error).message).toBe(
      'Esta indicação do plano de cortesia venceu. Fale com a Clínica Girassol para receber uma nova.',
    )
    await t.service.runCycle()
    expect(t.row(courtesy.id)).toMatchObject({ status: 'cancelada', endedReason: 'prazo' })
    expect(t.gateway.grants.filter((g) => !g.sourceId.endsWith('2026-12'))).toHaveLength(0)

    // Com um mês liberado (o perfil falhou depois da liberação), a indicação não vence: o ciclo
    // termina o aceite.
    const t2 = await montar({ payingFamilies: 20 })
    const outra = await t2.service.staffIndicate(
      t2.inst,
      { email: MAE, childName: 'Theo', reason: 'A clínica pediu esta indicação.' },
      STAFF,
    )
    const inscricao = await t2.inscrever(FAMILIA)
    t2.gateway.createProfileStatus = 503
    await erro(() => t2.service.accept(inscricao, { userId: FAMILIA, email: MAE }))
    expect(t2.row(outra.courtesy.id)).toMatchObject({ status: 'indicada', grantedMonth: '2026-12' })
    t2.now.value = new Date('2027-01-09T15:00:01Z')
    t2.gateway.createProfileStatus = null
    await t2.service.runCycle()
    expect(t2.row(outra.courtesy.id).status).toBe('ativa')
  })

  test('4. a contagem zera quem perdeu o modo codigo e o dia avança mesmo sem nenhuma com codigo', async () => {
    const t = await montar()
    const parceira = await t.criar('parceira', 'Projeto Farol', 'FAROL-2026')
    await t.staff.updateInstitution(parceira, { contractModes: ['vagas'] })
    t.store.setCount(parceira, 25, '2026-12-09')
    await t.service.runCycle()
    expect(t.store.counts.get(parceira)).toMatchObject({
      payingFamilies: 0,
      countedOn: '2026-12-10',
    })
    // Nenhuma instituição com codigo: a contagem do dia fica registrada e não reconta a cada volta.
    await t.staff.updateInstitution(t.inst, { contractModes: ['vagas'] })
    t.now.value = new Date('2026-12-11T15:00:00Z')
    await t.service.runCycle()
    expect(await t.store.latestCountedOn()).toBe('2026-12-11')
    const leituras = t.store.payerCandidateReads
    await t.service.runCycle()
    expect(t.store.payerCandidateReads).toBe(leituras)
  })

  test('5. duas indicações da equipe ao mesmo tempo: só a que entrou deixa a entrada da equipe', async () => {
    const t = await montar({ payingFamilies: 20 })
    const results = await Promise.allSettled([
      t.service.staffIndicate(
        t.inst,
        { email: MAE, childName: 'Theo Lima', reason: 'A clínica pediu a primeira indicação.' },
        STAFF,
      ),
      t.service.staffIndicate(
        t.inst,
        {
          email: 'pai@exemplo.com',
          childName: 'Lia Lima',
          reason: 'A clínica pediu a segunda indicação.',
        },
        STAFF,
      ),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const recusa = results.find((r) => r.status === 'rejected')
    expect(recusa?.status === 'rejected' ? recusa.reason : null).toBeInstanceOf(CourtesyNoSlotError)
    expect(t.staff.entries).toHaveLength(1)
    // A indicação recusada antes (sem vaga) também não deixa entrada.
    expect(
      await erro(() =>
        t.service.staffIndicate(
          t.inst,
          {
            email: 'tio@exemplo.com',
            childName: 'Davi Lima',
            reason: 'Mais uma indicação pedida.',
          },
          STAFF,
        ),
      ),
    ).toBeInstanceOf(CourtesyNoSlotError)
    expect(t.staff.entries).toHaveLength(1)
  })

  test('6. o teto de liberações por volta e o 429 da borda (não conta tentativa nem alerta)', async () => {
    const t = await montar({ payingFamilies: 40, grantsPerCycle: 1 })
    await t.ativar(MAE, FAMILIA, 'Theo Lima')
    await t.ativar('pai@exemplo.com', OUTRA, 'Lia Lima')
    t.now.value = new Date('2026-12-28T15:00:00Z')
    await t.service.runCycle()
    expect(doMes(t, '2027-01')).toHaveLength(1)
    expect(
      t.logger.entries.find((e) => e.event === 'institutions.courtesy.grants_deferred')?.data,
    ).toEqual({ deferred: 1 })
    await t.service.runCycle()
    expect(doMes(t, '2027-01')).toHaveLength(2)
    expect(t.store.rows.every((r) => r.grantedMonth === '2027-01')).toBe(true)

    // O 429: a volta para de pedir, a tentativa não conta e não há alerta de erro.
    const r = await montar({ payingFamilies: 40 })
    await r.ativar(MAE, FAMILIA, 'Theo Lima')
    await r.ativar('pai@exemplo.com', OUTRA, 'Lia Lima')
    r.gateway.grantStatus = 429
    r.now.value = new Date('2026-12-28T15:00:00Z')
    await r.service.runCycle()
    expect(doMes(r, '2027-01')).toHaveLength(1)
    await r.service.runCycle()
    await r.service.runCycle()
    await r.service.runCycle()
    expect(r.logger.entries.some((e) => e.event === 'institutions.courtesy.grant_failing')).toBe(
      false,
    )
    expect(r.store.grants.find((g) => g.month === '2027-01')).toMatchObject({
      status: 'pendente',
      attempts: 0,
      lastStatus: 429,
    })
    r.gateway.grantStatus = null
    await r.service.runCycle()
    expect(r.store.rows.every((row) => row.grantedMonth === '2027-01')).toBe(true)
  })
})
