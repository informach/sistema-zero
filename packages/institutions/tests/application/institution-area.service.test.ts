import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  courtesyNoRenewalReason,
  type InstitutionAreaLink,
  type InstitutionLinkClaim,
} from '@sistemazero/core/institutions'
import type { AreaViewer } from '../../src/domain/area'
import {
  AREA_FORBIDDEN_MESSAGES,
  ChildNotFoundError,
  ProfessionalInvalidError,
} from '../../src/domain/area'
import { EnrollmentNotFoundError, EnrollmentUnavailableError } from '../../src/domain/enrollment'
import {
  InstitutionUnavailableError,
  InvitationNotFoundError,
  UpstreamUnavailableError,
} from '../../src/domain/invitation'
import { areaHarness } from '../fakes/in-memory-area'

// Famílias e Escolas, lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`,
// seções 4, 5 e 15.3): a área das instituições sobre os falsos, com o relógio falso numa quarta
// (25/11/2026, a semana começa na segunda 23/11 às 00:00 de São Paulo).

const L1 = 'a1a1a1a1-0000-4000-8000-000000000001'
const L2 = 'a1a1a1a1-0000-4000-8000-000000000002'
const LESSONS = [
  { id: L1, number: 1, title: 'A nave se move' },
  { id: L2, number: 2, title: 'A nave atira' },
]

async function rejects(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise
  } catch (error) {
    return error as Error
  }
  throw new Error('a promessa deveria ter falhado')
}

/** A clínica em uso: Sílvia (coordenação), Camila e Tânia (profissionais) e três crianças. */
async function clinicInUse() {
  const h = areaHarness()
  const { area, world, gateway } = h
  const clinic = await area.addInstitution({
    kind: 'clinica',
    name: 'Clínica Girassol',
    code: 'GIRASSOL',
  })
  const silvia = area.member(clinic, { name: 'Sílvia Ramos', role: 'coordenacao' })
  const camila = area.member(clinic, { name: 'Camila Souza Lima', role: 'profissional' })
  const tania = area.member(clinic, { name: 'Tânia Moura', role: 'profissional' })
  const theo = area.enroll(clinic, {
    childName: 'Theo Martins',
    professionalUserId: camila.userId,
    professionalName: 'Camila L.',
    confirmedAt: '2026-11-20T15:00:00.000Z',
  })
  const bia = area.enroll(clinic, {
    childName: 'Bia Lopes',
    professionalUserId: camila.userId,
    professionalName: 'Camila L.',
    confirmedAt: '2026-11-21T15:00:00.000Z',
  })
  const davi = area.enroll(clinic, {
    childName: 'Davi Pereira',
    professionalUserId: tania.userId,
    professionalName: 'Tânia M.',
    confirmedAt: '2026-11-22T15:00:00.000Z',
  })
  const theoPlan = area.addPlan(clinic, theo.profileId as string, { lessons: LESSONS })
  area.addPlan(clinic, bia.profileId as string, { status: 'rascunho', lessons: LESSONS })
  world.lesson(L1, { title: 'A nave se move' })
  world.lesson(L2, { title: 'A nave atira' })
  world.complete(theo.profileId as string, L1, '2026-11-24T13:00:00.000Z')
  gateway.ages.set(theo.profileId as string, 11)
  gateway.ages.set(davi.profileId as string, 13)
  gateway.levels.set(theo.profileId as string, 'hacker')
  const as = (
    who: { userId: string },
    role: 'coordenacao' | 'profissional',
    name: string,
  ): AreaViewer => ({
    kind: 'member',
    actor: { userId: who.userId, name, role },
  })
  return {
    ...h,
    clinic,
    silvia,
    camila,
    tania,
    theo,
    bia,
    davi,
    theoPlan,
    asSilvia: as(silvia, 'coordenacao', 'Sílvia Ramos'),
    asCamila: as(camila, 'profissional', 'Camila Souza Lima'),
  }
}

describe('⭐ a profissional vê só as crianças dela (o "pronto quando" do lote 19)', () => {
  test('Camila vê as duas dela, com o plano e o andamento; a de Tânia dá 404; sair vale na hora', async () => {
    const c = await clinicInUse()
    // 1. A lista de Camila: só Theo e Bia, mais recentes primeiro, com o plano e o andamento.
    const mine = await c.service.children(c.clinic, c.asCamila)
    if (mine.role !== 'profissional') throw new Error('forma do profissional')
    expect(mine.children.map((child) => child.name)).toEqual(['Bia L.', 'Theo M.'])
    expect(mine.progressUnavailable).toBe(false)
    const theo = mine.children.find((child) => child.profileId === c.theo.profileId)
    expect(theo?.age).toBe(11)
    expect(theo?.plan).toMatchObject({
      id: c.theoPlan.id,
      status: 'ativa',
      objective: 'Terminar o que começa',
      weeklyLessons: 2,
      lessonsTotal: 2,
      lessonsDone: 1,
      lessonsThisWeek: 1,
    })
    const bia = mine.children.find((child) => child.profileId === c.bia.profileId)
    expect(bia?.plan).toMatchObject({ status: 'rascunho', lessonsTotal: null, lessonsDone: null })
    // Uma chamada às evidências: só o plano em andamento, com o perfil de Theo.
    expect(c.gateway.evidenceCalls.map((call) => call.profileIds)).toEqual([[c.theo.profileId]])
    expect(JSON.stringify(mine).includes(c.davi.profileId as string)).toBe(false)

    // 2. A ficha da criança de Tânia, pedida por Camila: 404 sem revelar nada.
    const other = await rejects(
      c.service.childFile(c.clinic, c.davi.profileId as string, c.asCamila),
    )
    expect(other).toBeInstanceOf(ChildNotFoundError)

    // 3. A coordenação vê as três, sem objetivo nem conjunto; a ficha pela coordenação é 403.
    const all = await c.service.children(c.clinic, c.asSilvia)
    if (all.role !== 'coordenacao') throw new Error('forma da coordenação')
    expect(all.children.map((child) => child.name)).toEqual(['Davi P.', 'Bia L.', 'Theo M.'])
    for (const row of all.children)
      expect(Object.keys(row).sort()).toEqual([
        'age',
        'confirmedAt',
        'enrollmentId',
        'name',
        'planPhase',
        'professional',
        'profileId',
      ])
    expect(all.children.map((row) => row.planPhase)).toEqual([null, 'rascunho', 'em_andamento'])
    expect(all.professionals.map((p) => p.shortName)).toEqual(['Camila L.', 'Tânia M.'])
    const text = JSON.stringify(all)
    for (const secret of ['Terminar o que começa', 'A Chave do Farol', 'hacker'])
      expect(text.includes(secret)).toBe(false)
    const facts = await rejects(
      c.service.childFile(c.clinic, c.theo.profileId as string, c.asSilvia),
    )
    expect(facts).toBeInstanceOf(ForbiddenError)
    expect(facts.message).toBe(AREA_FORBIDDEN_MESSAGES.facts)

    // 4. Camila sai da equipe (o convite vira `ended`); o token ainda traz o vínculo: 403 na hora.
    c.area.removeMember(c.camila.invitationId)
    const gone = await rejects(c.service.children(c.clinic, c.asCamila))
    expect(gone).toBeInstanceOf(ForbiddenError)
    expect(gone.message).toBe(AREA_FORBIDDEN_MESSAGES.notMember)
    const goneFile = await rejects(
      c.service.childFile(c.clinic, c.theo.profileId as string, c.asCamila),
    )
    expect(goneFile.message).toBe(AREA_FORBIDDEN_MESSAGES.notMember)
  })

  test('a ficha: idade, posto, plano, os fatos da semana e as habilidades do mês', async () => {
    const c = await clinicInUse()
    const theoId = c.theo.profileId as string
    c.gateway.timelines.set(theoId, [
      { at: '2026-11-20T13:00:00.000Z', lessonId: L1, kind: 'verificou', passed: false },
      { at: '2026-11-24T12:00:00.000Z', lessonId: L1, kind: 'verificou', passed: true },
      { at: '2026-11-24T13:00:00.000Z', lessonId: L1, kind: 'concluiu', passed: true },
    ])
    c.gateway.skillTimes.set(theoId, [{ skill: 'passos', times: 6 }])
    const file = await c.service.childFile(c.clinic, theoId, c.asCamila)
    expect(file.child).toMatchObject({ name: 'Theo M.', age: 11, level: 'hacker' })
    expect(file.plan?.assignment.id).toBe(c.theoPlan.id)
    expect(file.plan?.facts).toMatchObject({ lessonsDone: 1, lessonsTotal: 2, lessonsThisWeek: 1 })
    expect(file.plan?.lessons.map((lesson) => lesson.completedAt)).toEqual([
      '2026-11-24T13:00:00.000Z',
      null,
    ])
    // A semana desde segunda 00:00 de São Paulo (03:00 UTC): o registro do dia 20 fica de fora.
    expect(file.week?.since).toBe('2026-11-23T03:00:00.000Z')
    expect(file.week?.events).toHaveLength(2)
    expect(file.skills).toEqual({ month: '2026-11', counts: [{ skill: 'passos', times: 6 }] })
    expect(file.progressUnavailable).toBe(false)
    // O pedido das evidências leva os dois começos, só com um perfil.
    const call = c.gateway.evidenceCalls.at(-1)
    expect(call).toMatchObject({
      profileIds: [theoId],
      timelineSince: '2026-11-23T03:00:00.000Z',
      skillsSince: '2026-11-01T03:00:00.000Z',
    })
    // Nunca a conta, a origem do plano, o lead nem o texto da autorização.
    const text = JSON.stringify(file)
    for (const key of ['accountId', 'planSource', 'leadId', 'authorizationText'])
      expect(text.includes(key)).toBe(false)
  })

  test('o members antigo (sem os campos novos) e o members fora: a ficha sai sem os dados, sem erro', async () => {
    const c = await clinicInUse()
    const theoId = c.theo.profileId as string
    c.gateway.oldMembers = true
    const old = await c.service.childFile(c.clinic, theoId, c.asCamila)
    expect(old.week).toBeNull()
    expect(old.skills).toBeNull()
    expect(old.progressUnavailable).toBe(false)
    expect(old.plan?.facts?.lessonsDone).toBe(1)
    c.gateway.membersDown = true
    c.gateway.down = true
    const down = await c.service.childFile(c.clinic, theoId, c.asCamila)
    expect(down.progressUnavailable).toBe(true)
    expect(down.week).toBeNull()
    expect(down.plan?.facts).toBeNull()
    expect(down.child.age).toBeNull()
    expect(down.child.level).toBeNull()
  })
})

describe('a visita da equipe (regra adotada 109)', () => {
  const visitor = { userId: '22222222-2222-4222-8222-222222222222', name: 'Equipe SZ' }
  const asVisitor: AreaViewer = { kind: 'visitor', visitor }

  test('sem entrada → 403; com entrada de 1 h, a leitura da coordenação; de 3 h → 403', async () => {
    const c = await clinicInUse()
    const missing = await rejects(c.service.space(c.clinic, asVisitor))
    expect(missing.message).toBe(AREA_FORBIDDEN_MESSAGES.visitMissing)
    c.area.staffEntry(c.clinic, visitor.userId, '2026-11-25T14:00:00.000Z')
    const space = await c.service.space(c.clinic, asVisitor)
    expect(space).toMatchObject({
      id: c.clinic,
      role: null,
      visit: { at: '2026-11-25T14:00:00.000Z', until: '2026-11-25T16:00:00.000Z' },
      viewerName: 'Equipe SZ',
    })
    const overview = await c.service.overview(c.clinic, asVisitor)
    expect(overview.counts.children).toBe(3)
    // A visita não vê as famílias pagantes nem a cortesia livre (vê no Admin).
    expect(overview.payingFamilies).toBeNull()
    const children = await c.service.children(c.clinic, asVisitor)
    if (children.role !== 'coordenacao') throw new Error('forma da coordenação')
    expect(children.visit).toBe(true)
    expect(children.professionals).toEqual([])
    const people = await c.service.professionals(c.clinic, asVisitor)
    expect(people.canInvite).toBe(false)
    const file = await rejects(c.service.childFile(c.clinic, c.theo.profileId as string, asVisitor))
    expect(file.message).toBe(AREA_FORBIDDEN_MESSAGES.professionalOnly)
    // A entrada de outra instituição não abre esta.
    const other = await c.area.addInstitution({ kind: 'clinica', name: 'Clínica Sol' })
    expect((await rejects(c.service.space(other, asVisitor))).message).toBe(
      AREA_FORBIDDEN_MESSAGES.visitMissing,
    )
    // Três horas depois, a entrada venceu.
    c.clock.advance(2 * 60 * 60_000)
    expect((await rejects(c.service.space(c.clinic, asVisitor))).message).toBe(
      AREA_FORBIDDEN_MESSAGES.visitMissing,
    )
  })
})

describe('as áreas da conta e o Início da coordenação', () => {
  test('`spaces`: só clínica e projeto, só com convite aceito, na ordem do cabeçalho', async () => {
    const c = await clinicInUse()
    const project = await c.area.addInstitution({ kind: 'parceira', name: 'Projeto Sol' })
    const pending = await c.area.addInstitution({ kind: 'clinica', name: 'Clínica Lua' })
    c.area.member(project, { name: 'Sílvia Ramos', role: 'profissional', userId: c.silvia.userId })
    const links: InstitutionAreaLink[] = [
      { institutionId: project, kind: 'parceira', role: 'profissional' },
      { institutionId: pending, kind: 'clinica', role: 'coordenacao' },
      { institutionId: c.clinic, kind: 'clinica', role: 'coordenacao' },
    ]
    const { spaces } = await c.service.spaces({
      userId: c.silvia.userId,
      name: 'Sílvia Ramos',
      links,
    })
    expect(spaces.map((space) => [space.name, space.role])).toEqual([
      ['Projeto Sol', 'profissional'],
      ['Clínica Girassol', 'coordenacao'],
    ])
  })

  test('o Início: os números, as prévias, os avisos, o código e as famílias pagantes', async () => {
    const c = await clinicInUse()
    // Uma criança sem profissional, outra de quem saiu, um convite vencido e a contagem do dia.
    c.area.enroll(c.clinic, { childName: 'Lia Costa', confirmedAt: '2026-11-24T15:00:00.000Z' })
    const left = c.area.member(c.clinic, { name: 'Rui Alves', role: 'profissional' })
    c.area.enroll(c.clinic, {
      childName: 'Caio Dias',
      professionalUserId: left.userId,
      professionalName: 'Rui A.',
      confirmedAt: '2026-11-23T15:00:00.000Z',
    })
    c.area.removeMember(left.invitationId)
    c.area.pending(c.clinic, {
      email: 'nova@exemplo.com',
      role: 'profissional',
      expiresAt: '2026-11-24T00:00:00.000Z',
    })
    c.area.counts.set(c.clinic, { count: 41, countedOn: '2026-11-25' })
    c.area.openCourtesies.set(c.clinic, 1)
    const view = await c.service.overview(c.clinic, c.asSilvia)
    expect(view.institution).toEqual({
      id: c.clinic,
      name: 'Clínica Girassol',
      kind: 'clinica',
      status: 'em_uso',
      since: '2026-03',
    })
    expect(view.counts).toEqual({ children: 5, plansActive: 1, waitingPlan: 4, professionals: 2 })
    expect(view.children.map((row) => row.name)).toEqual(['Lia C.', 'Caio D.', 'Davi P.'])
    expect(view.children[1]?.professional).toEqual({
      ref: null,
      shortName: 'Rui A.',
      active: false,
    })
    expect(view.children[2]?.age).toBe(13)
    expect(view.professionals.map((row) => [row.status, row.name, row.email])).toEqual([
      ['active', 'Camila L.', null],
      ['active', 'Tânia M.', null],
      ['expired', null, 'nova@exemplo.com'],
    ])
    expect(view.professionals[0]).toMatchObject({ children: 2, plansActive: 1 })
    expect(view.attention).toEqual([
      // A clínica nasce com o mural desligado.
      { kind: 'mural-desligado', count: 1 },
      { kind: 'sem-profissional', count: 1 },
      { kind: 'profissional-saiu', count: 1 },
      { kind: 'convite-vencido', count: 1 },
      // 41 pagantes dão 2 vagas; 1 já aberta.
      { kind: 'cortesia-livre', count: 1 },
    ])
    expect(view.code).toBe('GIRASSOL')
    expect(view.payingFamilies).toEqual({ count: 41, countedOn: '2026-11-25' })
    // Sem contagem ainda: o número zero e sem dia.
    c.area.counts.delete(c.clinic)
    expect((await c.service.overview(c.clinic, c.asSilvia)).payingFamilies).toEqual({
      count: 0,
      countedOn: null,
    })
    // O profissional não abre o Início da coordenação.
    const denied = await rejects(c.service.overview(c.clinic, c.asCamila))
    expect(denied.message).toBe(AREA_FORBIDDEN_MESSAGES.coordinationOnly)
  })
})

describe('os convites pelo espaço (regra adotada 95)', () => {
  test('o papel é sempre `profissional`; reenviar e cancelar um convite de coordenação → 404', async () => {
    const c = await clinicInUse()
    const actor = c.asSilvia.kind === 'member' ? c.asSilvia.actor : null
    if (!actor) throw new Error('membro')
    const { person, emailSent } = await c.service.invite(
      c.clinic,
      { email: ' Nova@Exemplo.com ' },
      actor,
    )
    expect(person).toMatchObject({
      email: 'nova@exemplo.com',
      role: 'profissional',
      status: 'pending',
    })
    expect(emailSent).toBe(true)
    const resent = await c.service.resend(c.clinic, person.invitationId, actor)
    expect(resent.person.status).toBe('pending')
    const revoked = await c.service.revoke(c.clinic, person.invitationId, actor)
    expect(revoked.person.status).toBe('revoked')
    const coordination = c.area.pending(c.clinic, {
      email: 'outra-coord@exemplo.com',
      role: 'coordenacao',
      expiresAt: '2026-12-10T00:00:00.000Z',
    })
    expect(await rejects(c.service.resend(c.clinic, coordination, actor))).toBeInstanceOf(
      InvitationNotFoundError,
    )
    expect(await rejects(c.service.revoke(c.clinic, coordination, actor))).toBeInstanceOf(
      InvitationNotFoundError,
    )
    // Tirar da equipe quem aceitou (o revoke do lote 11 encerra o vínculo no auth antes).
    const out = await c.service.revoke(c.clinic, c.tania.invitationId, actor)
    expect(out.person.status).toBe('ended')
  })

  test('o vínculo na hora: encerrado → 403; auth fora → 502; instituição pausada → 409', async () => {
    const c = await clinicInUse()
    const actor = c.asSilvia.kind === 'member' ? c.asSilvia.actor : null
    if (!actor) throw new Error('membro')
    c.gateway.linkActive = false
    const ended = await rejects(c.service.invite(c.clinic, { email: 'a@exemplo.com' }, actor))
    expect(ended.message).toBe(AREA_FORBIDDEN_MESSAGES.notMember)
    c.gateway.linkActive = true
    c.gateway.down = true
    expect(
      await rejects(c.service.invite(c.clinic, { email: 'a@exemplo.com' }, actor)),
    ).toBeInstanceOf(UpstreamUnavailableError)
    c.gateway.down = false
    const inst = c.area.staff.institutions.get(c.clinic)
    if (!inst) throw new Error('instituição')
    c.area.staff.institutions.set(c.clinic, { ...inst, status: 'pausada' })
    expect(
      await rejects(c.service.invite(c.clinic, { email: 'a@exemplo.com' }, actor)),
    ).toBeInstanceOf(InstitutionUnavailableError)
    // O profissional não convida.
    const camila = c.asCamila.kind === 'member' ? c.asCamila.actor : null
    if (!camila) throw new Error('membro')
    expect(
      (await rejects(c.service.invite(c.clinic, { email: 'a@exemplo.com' }, camila))).message,
    ).toBe(AREA_FORBIDDEN_MESSAGES.coordinationOnly)
  })
})

describe('escolher quem atende (regra adotada 96)', () => {
  test('o convite aceito; o de outra instituição → 400; encerrada → 409; o plano aberto fica', async () => {
    const c = await clinicInUse()
    const actor = c.asSilvia.kind === 'member' ? c.asSilvia.actor : null
    if (!actor) throw new Error('membro')
    const plansBefore = JSON.stringify(c.area.plans)
    const { child } = await c.service.assignProfessional(
      c.clinic,
      c.theo.id,
      { professionalRef: c.tania.invitationId },
      actor,
    )
    expect(child).toMatchObject({
      enrollmentId: c.theo.id,
      name: 'Theo M.',
      age: 11,
      professional: { ref: c.tania.invitationId, shortName: 'Tânia M.', active: true },
      planPhase: 'em_andamento',
    })
    const stored = c.area.enrollments.rows.find((row) => row.id === c.theo.id)
    expect(stored?.professionalUserId).toBe(c.tania.userId)
    expect(stored?.professionalName).toBe('Tânia M.')
    expect(JSON.stringify(c.area.plans)).toBe(plansBefore)
    // "Ainda não sei".
    const cleared = await c.service.assignProfessional(
      c.clinic,
      c.theo.id,
      { professionalRef: null },
      actor,
    )
    expect(cleared.child.professional).toBeNull()
    // O convite aceito de outra instituição não serve.
    const other = await c.area.addInstitution({ kind: 'clinica', name: 'Clínica Sol' })
    const foreign = c.area.member(other, { name: 'Ana Prado', role: 'profissional' })
    expect(
      await rejects(
        c.service.assignProfessional(
          c.clinic,
          c.theo.id,
          { professionalRef: foreign.invitationId },
          actor,
        ),
      ),
    ).toBeInstanceOf(ProfessionalInvalidError)
    // A coordenação também não é profissional.
    expect(
      await rejects(
        c.service.assignProfessional(
          c.clinic,
          c.theo.id,
          { professionalRef: c.silvia.invitationId },
          actor,
        ),
      ),
    ).toBeInstanceOf(ProfessionalInvalidError)
    // A inscrição encerrada → 409; a de outra instituição → 404.
    await c.service.endEnrollment(c.clinic, c.davi.id, actor)
    expect(
      await rejects(
        c.service.assignProfessional(c.clinic, c.davi.id, { professionalRef: null }, actor),
      ),
    ).toBeInstanceOf(EnrollmentUnavailableError)
    const elsewhere = c.area.enroll(other, { childName: 'Zé Nunes' })
    expect(
      await rejects(
        c.service.assignProfessional(c.clinic, elsewhere.id, { professionalRef: null }, actor),
      ),
    ).toBeInstanceOf(EnrollmentNotFoundError)
    // O log leva quem fez, nunca o perfil.
    const line = c.log.lines.find((l) => l.event === 'institutions.enrollment.professional_set')
    expect(line?.fields).toMatchObject({ actorId: c.silvia.userId })
    expect(JSON.stringify(c.log.lines).includes(c.theo.profileId as string)).toBe(false)
  })
})

describe('tirar do espaço (regra adotada 97)', () => {
  test('retirada durável, falha da RPC versionada visível, retomada e mural sem duplicar', async () => {
    const c = await clinicInUse()
    const actor = c.asSilvia.kind === 'member' ? c.asSilvia.actor : null
    if (!actor) throw new Error('membro')
    const kid = c.area.enroll(c.clinic, { childName: 'Lia Costa', muralConsent: true })
    // O auth fora: 502 e a inscrição continua confirmada.
    c.gateway.down = true
    const failed = await rejects(c.service.endEnrollment(c.clinic, kid.id, actor))
    expect(failed).toBeInstanceOf(UpstreamUnavailableError)
    expect(c.area.enrollments.rows.find((row) => row.id === kid.id)?.status).toBe('confirmada')
    c.gateway.down = false
    // A coordenação confere, mas a entrega do tombstone do aluno falha de verdade.
    const applyIdentitySource = c.gateway.applyIdentitySource.bind(c.gateway)
    let failedDeliveries = 0
    c.gateway.applyIdentitySource = async (command) => {
      if (command.state === 'ended' && command.scope.subjectId === kid.profileId) {
        failedDeliveries++
        return { status: 503, body: { error: { code: 'AUTH_UNAVAILABLE' } } }
      }
      return applyIdentitySource(command)
    }
    expect(await rejects(c.service.endEnrollment(c.clinic, kid.id, actor))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(failedDeliveries).toBe(1)
    const pending = c.area.enrollments.rows.find((row) => row.id === kid.id)
    expect(pending).toMatchObject({
      status: 'encerrada',
      endedBy: 'instituicao',
      muralConsentAt: null,
    })
    const source = [...(c.area.enrollments.identity?.rows.values() ?? [])].find(
      (row) => row.entityId === kid.id,
    )
    expect(source?.state).toBe('ended')
    expect(source!.acknowledgedVersion).toBeLessThan(source!.version)
    expect(c.area.enrollments.identity?.failures.at(-1)?.status).toBe(503)
    expect(c.syncs).toEqual([])
    // O ramo já encerrada também precisa propagar a pendência, em vez de fingir sucesso.
    expect(await rejects(c.service.endEnrollment(c.clinic, kid.id, actor))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(failedDeliveries).toBe(2)
    c.gateway.applyIdentitySource = applyIdentitySource
    const ended = await c.service.endEnrollment(c.clinic, kid.id, actor)
    const stored = c.area.enrollments.rows.find((row) => row.id === kid.id)
    expect(stored).toMatchObject({
      status: 'encerrada',
      endedBy: 'instituicao',
      muralConsentAt: null,
    })
    expect(ended).toEqual({ enrollmentId: kid.id, endedAt: stored?.endedAt as string })
    // O recibo confirma o tombstone da fonte já retirada no banco.
    expect(c.gateway.links.get(kid.authLinkId as string)?.ended).toBe(true)
    // A criança autorizada sai do mural da clínica: o pedido e o empurrão depois do commit.
    expect(c.syncs).toEqual([c.clinic])
    expect(source!.acknowledgedVersion).toBe(source!.version)
    // Repetir devolve igual, sem chamar o auth de novo.
    const ends = c.gateway.ends.length
    expect(await c.service.endEnrollment(c.clinic, kid.id, actor)).toEqual(ended)
    expect(c.gateway.ends.length).toBe(ends)
    expect(c.syncs).toEqual([c.clinic])
    // A cortesia daquela inscrição deixa de renovar (a régua do lote 16 lê a situação).
    expect(
      courtesyNoRenewalReason({
        renewalStopped: false,
        rank: 1,
        payingFamilies: 40,
        institution: { status: 'em_uso', contractModes: ['codigo'] },
        enrollmentStatus: stored?.status ?? 'confirmada',
      }),
    ).toBe('inscricao')
    // A família vê quem encerrou.
    const view = await c.enrollments.get(kid.id, { userId: kid.accountId })
    expect(view.endedBy).toBe('instituicao')
    // E quem atendia não vê mais: a criança saiu da área.
    const line = c.log.lines.find((l) => l.event === 'institutions.enrollment.ended_by_institution')
    expect(line?.fields).toMatchObject({ actorId: c.silvia.userId, institutionId: c.clinic })
  })
})

describe('o cartão do plano da criança (regra adotada 106)', () => {
  test('só a sessão de perfil, só clínica e projeto, só o plano do próprio perfil; o cache de 60 s', async () => {
    const c = await clinicInUse()
    const theoId = c.theo.profileId as string
    const school = await c.area.addInstitution({ kind: 'escola', name: 'Escola Azul' })
    c.area.enroll(school, { childName: 'Theo Martins', profileId: theoId })
    const links: InstitutionLinkClaim[] = [
      { i: school, k: 'escola', r: 'aluno' },
      { i: c.clinic, k: 'clinica', r: 'aluno' },
    ]
    const first = await c.service.childPlans({
      profileId: theoId,
      accountId: c.theo.accountId,
      links,
    })
    expect(first.plans).toHaveLength(1)
    expect(first.plans[0]).toMatchObject({
      planId: c.theoPlan.id,
      institution: { name: 'Clínica Girassol', kind: 'clinica' },
      professionalShortName: 'Camila L.',
      objective: 'Terminar o que começa',
      weeklyLessons: 2,
      nextLessonId: L2,
      lessonsThisWeek: 1,
      progressUnavailable: false,
    })
    expect(first.plans[0]?.lessons.map((lesson) => lesson.state)).toEqual([
      'feita_na_semana',
      'sua_vez',
    ])
    // O cache: a segunda leitura não chama o members.
    const calls = c.gateway.evidenceCalls.length
    await c.service.childPlans({ profileId: theoId, accountId: c.theo.accountId, links })
    expect(c.gateway.evidenceCalls.length).toBe(calls)
    // Depois de 60 s, lê de novo; com o members fora, sem o estado de feito.
    c.clock.advance(61_000)
    c.gateway.membersDown = true
    const down = await c.service.childPlans({
      profileId: theoId,
      accountId: c.theo.accountId,
      links,
    })
    expect(down.plans[0]?.progressUnavailable).toBe(true)
    expect(down.plans[0]?.lessons.map((lesson) => lesson.state)).toEqual([null, null])
    // O perfil de Bia (rascunho) não tem cartão; o de Davi (sem plano) também não.
    const bia = await c.service.childPlans({
      profileId: c.bia.profileId as string,
      accountId: c.bia.accountId,
      links,
    })
    expect(bia.plans).toEqual([])
  })
})

describe('o acompanhamento da família (regra adotada 107)', () => {
  test('de outra conta → 404; escola → 409; a coordenação, quem atende, o plano e o andamento', async () => {
    const c = await clinicInUse()
    const view = await c.service.followUp(c.theo.id, { userId: c.theo.accountId })
    expect(view).toMatchObject({
      enrollmentId: c.theo.id,
      institution: { name: 'Clínica Girassol', kind: 'clinica' },
      child: { profileId: c.theo.profileId, name: 'Theo Martins' },
      professional: { shortName: 'Camila L.' },
      coordination: [{ shortName: 'Sílvia R.' }],
      plan: {
        id: c.theoPlan.id,
        objective: 'Terminar o que começa',
        lessonsTotal: 2,
        lessonsDone: 1,
        lessonsThisWeek: 1,
        progressUnavailable: false,
      },
    })
    expect(
      await rejects(c.service.followUp(c.theo.id, { userId: c.bia.accountId })),
    ).toBeInstanceOf(EnrollmentNotFoundError)
    const school = await c.area.addInstitution({ kind: 'escola', name: 'Escola Azul' })
    const pupil = c.area.enroll(school, { childName: 'Lia Costa' })
    const refused = await rejects(c.service.followUp(pupil.id, { userId: pupil.accountId }))
    expect(refused).toBeInstanceOf(EnrollmentUnavailableError)
    expect(refused.message).toBe('Esta inscrição não tem acompanhamento de profissional.')
    // Quem saiu da equipe não aparece como quem tem acesso.
    c.area.removeMember(c.camila.invitationId)
    const after = await c.service.followUp(c.theo.id, { userId: c.theo.accountId })
    expect(after.professional).toBeNull()
  })

  test('as falhas de idade, posto e evidências viram dado ausente, nunca erro', async () => {
    const c = await clinicInUse()
    c.gateway.agesStatus = 500
    c.gateway.levelsStatus = 404
    c.gateway.evidenceStatus = 502
    const children = await c.service.children(c.clinic, c.asCamila)
    if (children.role !== 'profissional') throw new Error('forma do profissional')
    expect(children.progressUnavailable).toBe(true)
    expect(children.children.every((child) => child.age === null)).toBe(true)
    const file = await c.service.childFile(c.clinic, c.theo.profileId as string, c.asCamila)
    expect(file.child.level).toBeNull()
    expect(file.progressUnavailable).toBe(true)
    const follow = await c.service.followUp(c.theo.id, { userId: c.theo.accountId })
    expect(follow.plan?.progressUnavailable).toBe(true)
  })
})
