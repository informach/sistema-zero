import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { guideReferenceCatalog } from '@sistemazero/core/pedagogical-guide/planning'
import { draftGuidePlanning } from '@sistemazero/core/pedagogical-planning'
import { observationFixture } from '../../../core/tests/fixtures/pedagogical-observation'
import { InstitutionSchoolActivitiesService } from '../../src/application/institution-school-activities.service'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  SchoolUnavailableError,
} from '../../src/domain/school'
import {
  SchoolContentUnavailableError,
  SchoolProfileNotInClassError,
} from '../../src/domain/school-activities'
import { silentLogger } from '../fakes/in-memory'
import { FakeActivitiesGateway, InMemoryActivitiesWorld } from '../fakes/in-memory-activities'

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const pessoa = (n: number) => `22222222-2222-4222-8222-${String(n).padStart(12, '0')}`
const PAULA = pessoa(1) // professora do 5º A e do 6º A
const MARCOS = pessoa(2) // professor de A, sem essas turmas
const CARLA = pessoa(3) // coordenação de A
const SERGIO = pessoa(4) // gestão de B
const perfil = (n: number) => `33333333-3333-4333-8333-${String(n).padStart(12, '0')}`
const FAMILIA = '44444444-4444-4444-8444-444444444444'
const AULA = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'
const CURSO = 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2'
const ATIVIDADE = 'd3d3d3d3-d3d3-4d3d-8d3d-d3d3d3d3d3d3'
const BIBLIOTECA = 'd4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4'
const rev = (n: number) => `e0e0e0e0-e0e0-4e0e-8e0e-${String(n).padStart(12, '0')}`

const paula: SchoolActor = { userId: PAULA, name: 'Paula', roles: ['professor'] }
const marcos: SchoolActor = { userId: MARCOS, name: 'Marcos', roles: ['professor'] }
const carla: SchoolActor = { userId: CARLA, name: 'Carla', roles: ['coordenacao'] }
const sergio: SchoolActor = { userId: SERGIO, name: 'Sérgio', roles: ['gestao'] }

async function falha(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
  } catch (error) {
    return error
  }
  throw new Error('deveria ter falhado')
}

function aula(revisionId: string, extra: Record<string, unknown> = {}) {
  return {
    kind: 'jornada_aula',
    id: AULA,
    revisionId,
    title: 'A luz do farol',
    parentId: CURSO,
    parentTitle: 'A Chave do Farol',
    number: 3,
    librarySlug: null,
    available: true,
    ...extra,
  }
}

function atividade(revisionId: string, extra: Record<string, unknown> = {}) {
  return {
    kind: 'biblioteca_atividade',
    id: ATIVIDADE,
    revisionId,
    title: 'Grupos que multiplicam',
    parentId: BIBLIOTECA,
    parentTitle: 'Biblioteca Escolar',
    number: null,
    librarySlug: 'biblioteca-escolar',
    available: true,
    ...extra,
  }
}

function montar() {
  const world = new InMemoryActivitiesWorld()
  const gateway = new FakeActivitiesGateway()
  const clock = { now: new Date('2027-03-09T15:00:00.000Z') }
  world.addSchool(A)
  world.addMember(A, PAULA, ['professor'], 'Paula')
  world.addMember(A, MARCOS, ['professor'], 'Marcos')
  world.addMember(A, CARLA, ['coordenacao'], 'Carla')
  const quinto = world.addClass(A, { name: '5º A', grade: 'ef5' }, [PAULA])
  const sexto = world.addClass(A, { name: '6º A', grade: 'ef6' }, [PAULA])
  // A Biblioteca Escolar cobre só o 5º A.
  world.addContract(A, { allClasses: false, classIds: [quinto] })
  const ana = world.addStudent(A, quinto, 'Ana Clara', { profileId: perfil(1) })
  const bia = world.addStudent(A, quinto, 'Bia Souza')
  const caio = world.addStudent(A, quinto, 'Caio Nunes', { status: 'solicitada' })
  const theo = world.addStudent(A, sexto, 'Theo Costa', { profileId: perfil(4) })
  gateway.contents.set(AULA, aula(rev(1)))
  gateway.contents.set(ATIVIDADE, atividade(rev(10)))
  const service = new InstitutionSchoolActivitiesService({
    tenant: (id) => world.tenant(id),
    system: world.system(),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
    sessionMaxMinutes: 120,
  })
  return { world, gateway, clock, service, quinto, sexto, ana, bia, caio, theo }
}

const jornada = { kind: 'jornada_aula', lessonId: AULA }
const biblioteca = { kind: 'biblioteca_atividade', activityId: ATIVIDADE }

test('indicadores e catálogo pedagógico são restritos à turma autorizada de agora', async () => {
  const { service, quinto } = montar(),
    filters = { from: '2026-12-11', to: '2027-03-09' }
  const report = await service.pedagogicalIndicators(A, quinto, filters, paula)
  expect(report.scope).toBe('class')
  expect(report.stock).toBeNull()
  expect(report.groups.some((g) => g.id === 'usage')).toBe(false)
  expect(
    await falha(() => service.pedagogicalIndicators(A, quinto, filters, marcos)),
  ).toBeInstanceOf(SchoolNotFoundError)
  expect(
    await falha(() => service.pedagogicalIndicatorContents(A, quinto, {}, marcos)),
  ).toBeInstanceOf(SchoolNotFoundError)
  expect(
    await falha(() =>
      service.pedagogicalIndicators(A, quinto, { ...filters, profileId: perfil(1) }, paula),
    ),
  ).toBeInstanceOf(SchoolInvalidError)
  expect(
    await falha(() =>
      service.pedagogicalIndicators(A, quinto, { from: '2026-02-30', to: '2027-03-09' }, paula),
    ),
  ).toBeInstanceOf(SchoolInvalidError)
  expect((await service.pedagogicalIndicatorContents(A, quinto, {}, paula)).items).toEqual([])
})

test('observações assinadas: repetição, correção e outro aluno não misturam registros', async () => {
  const { service, quinto, ana, bia } = montar()
  const created = await service.create(A, { classId: quinto, content: jornada, open: true }, paula)
  const id = created.activity.id,
    command = {
      id: crypto.randomUUID(),
      expectedRevision: 0,
      observation: observationFixture(),
      correctionReason: '',
    }
  const first = await service.savePedagogicalObservation(A, id, ana, command, paula)
  expect(first.history[0]).toMatchObject({ createdBy: PAULA, revision: 1, planningRevision: 0 })
  expect(
    (await service.savePedagogicalObservation(A, id, ana, command, paula)).history,
  ).toHaveLength(1)
  expect((await service.pedagogicalObservations(A, id, bia, paula)).history).toHaveLength(0)
  await expect(service.pedagogicalObservations(A, id, ana, marcos)).rejects.toBeInstanceOf(
    SchoolNotFoundError,
  )
  const correction = {
    ...command,
    expectedRevision: 1,
    correctionReason: 'Ajustei o apoio registrado durante a tarefa.',
    observation: {
      ...command.observation,
      supports: 'Leitura compartilhada; o aluno decidiu sozinho.',
    },
  }
  const revised = await service.savePedagogicalObservation(A, id, ana, correction, paula)
  expect(revised.history.map((r) => r.revision)).toEqual([2, 1])
  expect(revised.history[1]?.observation.supports).toBe(command.observation.supports)
  await expect(
    service.savePedagogicalObservation(
      A,
      id,
      ana,
      {
        ...correction,
        observation: {
          ...correction.observation,
          action: 'Outra correção sem reler a versão atual.',
        },
      },
      paula,
    ),
  ).rejects.toBeInstanceOf(SchoolConflictError)
  expect(JSON.stringify(await service.get(A, id, paula))).not.toContain('Próximo passo')
})

test('planejamento privado: autoria, histórico, conflito e escopo da turma', async () => {
  const { service, quinto } = montar()
  const plan = draftGuidePlanning(guideReferenceCatalog('construtor'))
  const created = await service.create(
    A,
    { classId: quinto, content: jornada, pedagogicalPlan: plan },
    paula,
  )
  expect(JSON.stringify(created)).not.toContain('sourceSha256')
  const id = created.activity.id
  const first = await service.pedagogicalPlan(A, id, paula)
  expect(first.history[0]).toMatchObject({ revision: 1, createdBy: PAULA, instructionVersion: 0 })
  await expect(service.pedagogicalPlan(A, id, marcos)).rejects.toBeInstanceOf(SchoolNotFoundError)
  await expect(
    service.savePedagogicalPlan(A, id, { plan, expectedRevision: 0 }, paula),
  ).rejects.toBeInstanceOf(SchoolConflictError)
  const second = await service.savePedagogicalPlan(
    A,
    id,
    {
      plan: { ...plan, observableAction: 'Decide e explica seu próximo passo.' },
      expectedRevision: 1,
    },
    paula,
  )
  expect(second.history.map((r) => r.revision)).toEqual([2, 1])
  expect(second.history[1]?.plan.observableAction).toBe('')
  await expect(
    service.savePedagogicalPlan(
      A,
      id,
      { plan: { ...plan, objectiveRefs: ['2026-12-06:p1'] }, expectedRevision: 2 },
      paula,
    ),
  ).rejects.toBeInstanceOf(SchoolInvalidError)
  const publicView = await service.get(A, id, paula)
  expect(publicView.instructions).toHaveLength(0)
  expect(JSON.stringify(publicView)).not.toContain('sourceSha256')
})

describe('a atividade da escola (E4)', () => {
  test('a professora cria o rascunho e atribui: cada aluno ativo recebe a revisão de agora e a versão da instrução', async () => {
    const { service, gateway, quinto, ana, bia } = montar()
    const { activity: rascunho, created } = await service.create(
      A,
      {
        classId: quinto,
        content: jornada,
        instruction: '  Teste o farol com e sem a chave.\r\n\r\n\r\nCapricha na cor!  ',
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
      },
      paula,
    )
    expect(created).toBe(true)
    expect(rascunho.status).toBe('rascunho')
    expect(rascunho.students).toBe(0)
    expect(rascunho.instruction?.text).toBe('Teste o farol com e sem a chave.\n\nCapricha na cor!')
    expect(rascunho.instruction?.version).toBe(1)
    expect(rascunho.dueOn).toBe('2027-03-16')
    expect(rascunho.content).toMatchObject({
      kind: 'jornada_aula',
      title: 'A luz do farol',
      number: 3,
    })
    expect(rascunho.createdBy).toEqual({ userId: PAULA, name: 'Paula', role: 'professor' })
    // Uma revisão nova publicada antes de atribuir: vale a de agora.
    gateway.contents.set(AULA, aula(rev(2)))
    const aberta = await service.open(A, rascunho.id, paula)
    expect(aberta.status).toBe('ativa')
    expect(aberta.content.revisionId).toBe(rev(2))
    // Só os alunos com a matrícula ativa recebem (o Caio espera o acesso).
    expect(aberta.recipients.map((r) => r.enrollmentId)).toEqual([ana, bia])
    for (const r of aberta.recipients) {
      expect(r.contentRevisionId).toBe(rev(2))
      expect(r.instructionVersion).toBe(1)
      expect(r.lateJoin).toBe(false)
      expect(r.seenInstructionVersion).toBeNull()
    }
    expect(aberta.recipients.map((r) => r.hasProfile)).toEqual([true, false])
    expect(aberta.joiners).toEqual([])
    // Atribuir de novo devolve a mesma.
    expect((await service.open(A, rascunho.id, paula)).recipients).toHaveLength(2)
    // A professora vê na lista das abertas.
    const lista = await service.list(A, paula)
    expect(lista.items.map((i) => [i.id, i.students])).toEqual([[rascunho.id, 2]])
  })

  test('quem não dá aula na turma não cria (403) nem vê (404); a coordenação cria em qualquer turma', async () => {
    const { service, quinto } = montar()
    expect(
      await falha(() => service.create(A, { classId: quinto, content: jornada }, marcos)),
    ).toBeInstanceOf(ForbiddenError)
    const { activity } = await service.create(A, { classId: quinto, content: jornada }, carla)
    expect(activity.createdBy.role).toBe('coordenacao')
    expect(await falha(() => service.get(A, activity.id, marcos))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect((await service.list(A, marcos, { state: 'rascunhos' })).items).toEqual([])
    expect((await service.list(A, paula, { state: 'rascunhos' })).items).toHaveLength(1)
  })

  test('A3: os alunos da turma para quem dá aula nela; a turma de outra pessoa é invisível', async () => {
    const { world, service, quinto, ana, bia, caio } = montar()
    world.addStudent(A, quinto, 'Davi Lima', { status: 'encerrada' })
    const { students } = await service.classStudents(A, quinto, paula)
    // Só as matrículas abertas, em ordem de nome, com a situação e se o perfil existe.
    expect(students.map((s) => [s.enrollmentId, s.name, s.status, s.hasProfile])).toEqual([
      [ana, 'Ana Clara', 'ativa', true],
      [bia, 'Bia Souza', 'ativa', false],
      [caio, 'Caio Nunes', 'solicitada', false],
    ])
    // A coordenação lê qualquer turma; o professor de outra turma recebe 404; B não lê nada de A.
    expect((await service.classStudents(A, quinto, carla)).students).toHaveLength(3)
    expect(await falha(() => service.classStudents(A, quinto, marcos))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect(await falha(() => service.classStudents(B, quinto, sergio))).toBeInstanceOf(Error)
    expect(await falha(() => service.classStudents(A, 'turma', paula))).toBeInstanceOf(
      SchoolInvalidError,
    )
  })

  test('a biblioteca só nas turmas do contrato; fora do ar e de outra biblioteca, 409; sem a aula, 404; Members fora, 502', async () => {
    const { service, gateway, quinto, sexto } = montar()
    const { activity } = await service.create(A, { classId: quinto, content: biblioteca }, paula)
    expect(activity.content).toMatchObject({
      kind: 'biblioteca_atividade',
      revisionId: rev(10),
      number: null,
    })
    const semBiblioteca = await falha(() =>
      service.create(A, { classId: sexto, content: biblioteca }, paula),
    )
    expect(semBiblioteca).toBeInstanceOf(SchoolContentUnavailableError)
    expect((semBiblioteca as Error).message).toContain('Turma sem biblioteca atribui só as aulas')
    gateway.contents.set(AULA, aula(rev(1), { available: false }))
    expect(
      await falha(() => service.create(A, { classId: quinto, content: jornada }, paula)),
    ).toBeInstanceOf(SchoolContentUnavailableError)
    gateway.contents.set(ATIVIDADE, atividade(rev(10), { librarySlug: 'outra-biblioteca' }))
    expect(
      await falha(() => service.create(A, { classId: quinto, content: biblioteca }, paula)),
    ).toBeInstanceOf(SchoolContentUnavailableError)
    expect(
      await falha(() =>
        service.create(
          A,
          { classId: quinto, content: { kind: 'jornada_aula', lessonId: CURSO } },
          paula,
        ),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    // Revisão: a aula de curso que não é das crianças, gravado (sem evidência da aula): o Members
    // recusa com 409 e a escola também (409 `SCHOOL_CONTENT_UNAVAILABLE`), nunca 502.
    gateway.contents.set(AULA, aula(rev(1)))
    gateway.refused.add(AULA)
    const naoKids = await falha(() =>
      service.create(A, { classId: quinto, content: jornada }, paula),
    )
    expect(naoKids).toBeInstanceOf(SchoolContentUnavailableError)
    expect((naoKids as Error).message).toContain('trilhas das crianças')
    gateway.refused.delete(AULA)
    // A resposta torta do Members (outro id) também é 502, nunca grava.
    gateway.contents.set(AULA, aula(rev(1), { id: CURSO }))
    expect(
      await falha(() => service.create(A, { classId: quinto, content: jornada }, paula)),
    ).toBeInstanceOf(UpstreamUnavailableError)
    gateway.down = true
    expect(
      await falha(() => service.create(A, { classId: quinto, content: jornada }, paula)),
    ).toBeInstanceOf(UpstreamUnavailableError)
    expect(
      await falha(() => service.create(A, { classId: quinto, content: { kind: 'x' } }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
  })

  test('a instrução muda com versão nova; a mesma não cria; o aluno vê a de agora e a versão vista fica', async () => {
    const { service, quinto, ana } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, instruction: 'Primeira versão.', open: true },
      paula,
    )
    const mudou = await service.update(A, activity.id, { instruction: 'Segunda versão.' }, paula)
    expect(mudou.instruction).toMatchObject({ version: 2, text: 'Segunda versão.' })
    expect(mudou.instructions.map((i) => i.version)).toEqual([2, 1])
    // Quem recebeu guarda a versão de quando recebeu.
    expect(mudou.recipients.map((r) => r.instructionVersion)).toEqual([1, 1])
    const igual = await service.update(A, activity.id, { instruction: ' Segunda versão. ' }, paula)
    expect(igual.instruction?.version).toBe(2)
    // O aluno abre: vê a de agora, e a versão vista fica guardada.
    const aberta = await service.studentOpen(A, perfil(1), activity.id)
    expect(aberta.instruction).toMatchObject({ version: 2, text: 'Segunda versão.' })
    expect(aberta.teacherName).toBe('Paula')
    const depois = await service.get(A, activity.id, paula)
    const daAna = depois.recipients.find((r) => r.enrollmentId === ana)
    expect(daAna?.seenInstructionVersion).toBe(2)
    expect(daAna?.firstOpenedAt).not.toBeNull()
    expect(
      await falha(() => service.update(A, activity.id, { instruction: 'x'.repeat(2001) }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
  })

  test('depois de atribuir, só instrução, prazo e em casa; trocar o conteúdo dá 409; encerrar e descartar', async () => {
    const { service, quinto, clock } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, open: true },
      paula,
    )
    const troca = await falha(() => service.update(A, activity.id, { content: biblioteca }, paula))
    expect(troca).toBeInstanceOf(SchoolConflictError)
    expect((troca as Error).message).toContain('crie uma nova')
    const prazo = await service.update(
      A,
      activity.id,
      { dueOn: '2027-03-20', mayContinueAtHome: true },
      paula,
    )
    expect(prazo.dueOn).toBe('2027-03-20')
    expect(prazo.mayContinueAtHome).toBe(true)
    expect(
      await falha(() => service.update(A, activity.id, { dueOn: '2027-03-08' }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(await falha(() => service.update(A, activity.id, {}, paula))).toBeInstanceOf(
      SchoolInvalidError,
    )
    const encerrada = await service.close(A, activity.id, paula)
    expect(encerrada.status).toBe('encerrada')
    expect((await service.close(A, activity.id, paula)).endedAt).toBe(encerrada.endedAt)
    expect(
      await falha(() => service.update(A, activity.id, { instruction: 'Outra' }, paula)),
    ).toBeInstanceOf(SchoolConflictError)
    expect((await service.list(A, paula, { state: 'encerradas' })).items).toHaveLength(1)
    // O rascunho se descarta e some das listas.
    const { activity: rascunho } = await service.create(
      A,
      { classId: quinto, content: jornada },
      paula,
    )
    expect((await service.close(A, rascunho.id, paula)).status).toBe('encerrada')
    expect((await service.list(A, paula, { state: 'encerradas' })).items).toHaveLength(1)
    // O prazo que passou antes de atribuir: 400 com a frase.
    const { activity: velho } = await service.create(
      A,
      { classId: quinto, content: jornada, dueOn: '2027-03-10' },
      paula,
    )
    clock.now = new Date('2027-03-11T12:00:00.000Z')
    expect(await falha(() => service.open(A, velho.id, paula))).toBeInstanceOf(SchoolInvalidError)
  })

  test('quem entra depois só recebe com a confirmação, com a revisão presa e a versão de agora', async () => {
    const { service, world, gateway, quinto, caio, theo } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, instruction: 'Versão um.', open: true },
      paula,
    )
    await service.update(A, activity.id, { instruction: 'Versão dois.' }, paula)
    // O Caio ganhou o acesso e a Dani entrou na turma depois de a atividade abrir.
    world.setEnrollment(caio, { status: 'ativa', activatedAt: new Date().toISOString() })
    const dani = world.addStudent(A, quinto, 'Dani Lima')
    const antes = await service.get(A, activity.id, paula)
    expect(antes.joiners.map((j) => j.name)).toEqual(['Caio Nunes', 'Dani Lima'])
    // Uma revisão nova do curso não muda o que a turma recebeu.
    gateway.contents.set(AULA, aula(rev(3)))
    const { added, activity: depois } = await service.addStudents(
      A,
      activity.id,
      { enrollmentIds: [dani] },
      paula,
    )
    expect(added).toBe(1)
    const daDani = depois.recipients.find((r) => r.enrollmentId === dani)
    expect(daDani).toMatchObject({
      lateJoin: true,
      contentRevisionId: rev(1),
      instructionVersion: 2,
    })
    expect(depois.joiners.map((j) => j.name)).toEqual(['Caio Nunes'])
    // Repetir não duplica; a matrícula de outra turma não entra.
    expect(
      (await service.addStudents(A, activity.id, { enrollmentIds: [dani] }, paula)).added,
    ).toBe(0)
    expect(
      await falha(() => service.addStudents(A, activity.id, { enrollmentIds: [theo] }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    const { activity: rascunho } = await service.create(
      A,
      { classId: quinto, content: jornada },
      paula,
    )
    expect(
      await falha(() => service.addStudents(A, rascunho.id, { enrollmentIds: [dani] }, paula)),
    ).toBeInstanceOf(SchoolConflictError)
  })

  test('alguns alunos: só os escolhidos com a matrícula ativa na turma recebem', async () => {
    const { service, quinto, bia, caio } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, audience: 'alunos', enrollmentIds: [bia] },
      paula,
    )
    expect(activity.picked.map((p) => p.name)).toEqual(['Bia Souza'])
    expect(activity.students).toBe(1)
    const aberta = await service.open(A, activity.id, paula)
    expect(aberta.recipients.map((r) => r.enrollmentId)).toEqual([bia])
    // A turma toda não tem quem entrou depois para confirmar quando é para alguns alunos.
    expect(aberta.joiners).toEqual([])
    expect(
      await falha(() =>
        service.create(
          A,
          { classId: quinto, content: jornada, audience: 'alunos', enrollmentIds: [caio] },
          paula,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() =>
        service.create(A, { classId: quinto, content: jornada, enrollmentIds: [bia] }, paula),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
  })

  test('o mesmo requestId devolve a mesma atividade', async () => {
    const { service, quinto } = montar()
    const requestId = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0'
    const primeira = await service.create(
      A,
      { requestId, classId: quinto, content: jornada },
      paula,
    )
    const segunda = await service.create(A, { requestId, classId: quinto, content: jornada }, paula)
    expect(segunda.created).toBe(false)
    expect(segunda.activity.id).toBe(primeira.activity.id)
  })

  test('revisão: duas criações com o mesmo requestId ao mesmo tempo devolvem a mesma; o pedido da tarefa antiga dá 409 com a frase', async () => {
    const { service, world, quinto } = montar()
    const requestId = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1'
    const primeira = await service.create(
      A,
      { requestId, classId: quinto, content: jornada },
      paula,
    )
    // A outra criação gravou entre a busca e o INSERT desta: o único do pedido derruba a transação,
    // e a releitura numa transação nova devolve a que venceu.
    world.racingRequests.add(requestId)
    const corrida = await service.create(A, { requestId, classId: quinto, content: jornada }, paula)
    expect(corrida.created).toBe(false)
    expect(corrida.activity.id).toBe(primeira.activity.id)
    expect(world.state.activities.filter((a) => a.requestId === requestId)).toHaveLength(1)
    // Quem não alcança a turma da que venceu também não a abre pela corrida (404).
    const setimo = world.addClass(A, { name: '7º A', grade: 'ef7' }, [MARCOS])
    world.racingRequests.add(requestId)
    expect(
      await falha(() =>
        service.create(A, { requestId, classId: setimo, content: jornada }, marcos),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    // O pedido de uma tarefa antiga (lote 18): 409 com a frase, nunca a tarefa no lugar.
    const antigo = 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2'
    world.legacyRequests.add(`${A}:${antigo}`)
    const recusa = await falha(() =>
      service.create(A, { requestId: antigo, classId: quinto, content: jornada }, paula),
    )
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('tarefa antiga')
  })

  test('escola pausada lê e não muda; quem saiu da equipe ou perdeu o vínculo no auth recebe 403', async () => {
    const { service, world, gateway, quinto } = montar()
    const { activity } = await service.create(A, { classId: quinto, content: jornada }, paula)
    world.addSchool(A, 'pausada')
    expect((await service.get(A, activity.id, paula)).id).toBe(activity.id)
    expect(
      await falha(() => service.create(A, { classId: quinto, content: jornada }, paula)),
    ).toBeInstanceOf(SchoolUnavailableError)
    world.addSchool(A)
    gateway.inactive.add(PAULA)
    expect(await falha(() => service.close(A, activity.id, paula))).toBeInstanceOf(ForbiddenError)
    gateway.inactive.clear()
    world.removeMember(A, PAULA)
    expect(await falha(() => service.get(A, activity.id, paula))).toBeInstanceOf(ForbiddenError)
    // A escola B não alcança a atividade de A, nem pelo id.
    world.addSchool(B)
    world.addMember(B, SERGIO, ['gestao'])
    expect(await falha(() => service.get(B, activity.id, sergio))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })

  test('as travas: a turma antes da atividade, e a aula em sala depois da turma', async () => {
    const { service, world, quinto, sexto } = montar()
    const { activity } = await service.create(A, { classId: quinto, content: jornada }, paula)
    world.locks.length = 0
    await service.update(A, activity.id, { dueOn: '2027-03-20' }, paula)
    expect(world.locks).toEqual([`class:share:${quinto}`, `activity:update:${activity.id}`])
    const session = await service.openSession(A, sexto, {}, paula)
    world.locks.length = 0
    await service.closeSession(A, session.id, paula)
    expect(world.locks).toEqual([`class:share:${sexto}`, `session:update:${session.id}`])
  })
})

describe('o resultado (E4, P7)', () => {
  test('a Jornada pelas evidências da aula; sem perfil, ainda sem acesso; Members fora, sem a situação', async () => {
    const { service, gateway, quinto, ana, bia } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, open: true },
      paula,
    )
    gateway.evidence = (body) => ({
      until: '2027-03-09T15:00:00.000Z',
      lessons: [
        {
          lessonId: AULA,
          title: 'A luz do farol',
          available: true,
          objectives: [
            { sectionId: 's1', checkId: 'c1', label: 'Se e senão', optional: false },
            { sectionId: 's1', checkId: 'c2', label: 'Do seu jeito', optional: true },
          ],
          quizzes: 0,
        },
      ],
      profiles: body.profileIds.map((profileId) => ({
        profileId,
        lessons: [
          {
            lessonId: AULA,
            opened: true,
            completedAt: '2027-03-09T14:00:00.000Z',
            verifications: 2,
            lastVerificationAt: '2027-03-09T13:59:00.000Z',
            objectives: [
              { sectionId: 's1', checkId: 'c1', passedAt: '2027-03-09T13:59:00.000Z', tries: 2 },
            ],
            quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
          },
        ],
      })),
    })
    const resultado = await service.results(A, activity.id, paula)
    expect(resultado.total).toBe(2)
    expect(resultado.progressUnavailable).toBe(false)
    expect(resultado.rows.map((r) => [r.enrollmentId, r.progress])).toEqual([
      [ana, 'concluiu'],
      [bia, 'sem_acesso'],
    ])
    expect(resultado.rows[0]?.objectives).toEqual({ passed: 1, total: 1 })
    expect(resultado.rows[0]?.label).toBe('Concluiu')
    expect(resultado.counts.concluiu).toBe(1)
    expect(resultado.counts.sem_acesso).toBe(1)
    // Em páginas: uma por vez, com o cursor.
    const primeira = await service.results(A, activity.id, paula, { limit: '1' })
    expect(primeira.rows.map((r) => r.enrollmentId)).toEqual([ana])
    expect(primeira.nextCursor).not.toBeNull()
    const segunda = await service.results(A, activity.id, paula, {
      limit: '1',
      cursor: primeira.nextCursor ?? undefined,
    })
    expect(segunda.rows.map((r) => r.enrollmentId)).toEqual([bia])
    expect(segunda.nextCursor).toBeNull()
    expect(
      await falha(() => service.results(A, activity.id, paula, { cursor: 'torto' })),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() => service.results(A, activity.id, paula, { limit: '61' })),
    ).toBeInstanceOf(SchoolInvalidError)
    gateway.down = true
    const fora = await service.results(A, activity.id, paula)
    expect(fora.progressUnavailable).toBe(true)
    // Revisão: sem a leitura do Members, a linha não diz "Não começou" e não entra nas contagens;
    // quem não tem perfil continua "Ainda sem acesso".
    expect(fora.rows.map((r) => [r.progress, r.label, r.objectives])).toEqual([
      ['sem_leitura', 'Sem informação agora', null],
      ['sem_acesso', 'Ainda sem acesso', null],
    ])
    expect(fora.counts.nao_comecou).toBe(0)
    expect(Object.values(fora.counts).reduce((a, b) => a + b, 0)).toBe(1)
    expect(fora.counts.sem_acesso).toBe(1)
  })

  test('revisão da E6: o assignedSince nunca passa do corte (o relógio do banco à frente do processo)', async () => {
    const { service, gateway, clock, quinto } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, open: true },
      paula,
    )
    // O `created_at` vem do relógio do banco; o corte, do relógio do processo, um pouco atrás.
    const recebidos = (await service.get(A, activity.id, paula)).recipients
    expect(recebidos.length).toBeGreaterThan(0)
    clock.now = new Date(Math.min(...recebidos.map((r) => Date.parse(r.addedAt))) - 500)
    const calls: { until: string; assignedSince?: Record<string, string> }[] = []
    gateway.evidence = (body) => {
      calls.push(body)
      return { until: body.until, lessons: [], profiles: [] }
    }
    await service.results(A, activity.id, paula)
    // O Members recusa (400) o pedido inteiro com um instante depois do corte: fica no corte.
    const call = calls.at(-1)
    expect(call?.until).toBe(clock.now.toISOString())
    expect(Object.values(call?.assignedSince ?? {})).toEqual([clock.now.toISOString()])
  })

  test('a biblioteca pela tentativa mais nova com a origem desta atividade', async () => {
    const { service, gateway, world, quinto } = montar()
    const dani = world.addStudent(A, quinto, 'Dani Lima', { profileId: perfil(2) })
    const { activity } = await service.create(
      A,
      { classId: quinto, content: biblioteca, open: true },
      paula,
    )
    gateway.attempts = [
      {
        profileId: perfil(1),
        attemptId: rev(20),
        revisionId: rev(10),
        state: 'ready_for_review',
        completionMode: null,
        startedAt: '2027-03-09T13:00:00.000Z',
        updatedAt: '2027-03-09T14:00:00.000Z',
        completedAt: null,
      },
      {
        profileId: perfil(2),
        attemptId: rev(21),
        revisionId: rev(10),
        state: 'completed',
        completionMode: 'with_support',
        startedAt: '2027-03-09T13:00:00.000Z',
        updatedAt: '2027-03-09T14:30:00.000Z',
        completedAt: '2027-03-09T14:30:00.000Z',
      },
    ]
    const resultado = await service.results(A, activity.id, paula)
    expect(resultado.rows.map((r) => [r.name, r.progress, r.label, r.objectives])).toEqual([
      ['Ana Clara', 'para_olhar', 'Para você olhar', null],
      ['Bia Souza', 'sem_acesso', 'Ainda sem acesso', null],
      ['Dani Lima', 'concluiu_com_apoio', 'Concluiu com apoio', null],
    ])
    expect(resultado.rows.find((r) => r.enrollmentId === dani)?.completedAt).toBe(
      '2027-03-09T14:30:00.000Z',
    )
    // O fio torto do Members não vira situação inventada: sem leitura e fora das contagens.
    gateway.attempts = [{ profileId: perfil(1), state: 'inventado' }]
    const torto = await service.results(A, activity.id, paula)
    expect(torto.progressUnavailable).toBe(true)
    expect(torto.rows.map((r) => [r.name, r.progress])).toEqual([
      ['Ana Clara', 'sem_leitura'],
      ['Bia Souza', 'sem_acesso'],
      ['Dani Lima', 'sem_leitura'],
    ])
    expect(Object.values(torto.counts).reduce((a, b) => a + b, 0)).toBe(1)
    expect(torto.counts.nao_comecou).toBe(0)
  })
})

describe('o que pede a atenção de quem dá aula (revisão da A3, P1)', () => {
  test('todas as abertas e as encerradas com recado sem ler, só nas turmas da pessoa', async () => {
    const { world, service, gateway, quinto, sexto, ana } = montar()
    const abrir = async (classId: string, content: Record<string, unknown>) =>
      (await service.create(A, { classId, content, open: true }, paula)).activity
    // A mais velha do 5º A tem o recado da Ana sem ler; uma mais nova vem depois (a P1 antiga só lia
    // a mais nova de cada turma).
    const velha = await abrir(quinto, jornada)
    await service.studentSend(A, perfil(1), velha.id, { body: 'Professora, travei.' })
    // A encerrada com o recado sem ler entra; a aberta com o recado já lido não.
    const encerrada = await abrir(quinto, jornada)
    await service.studentSend(A, perfil(1), encerrada.id, { body: 'Terminei!' })
    await service.close(A, encerrada.id, paula)
    const lida = await abrir(quinto, jornada)
    await service.studentSend(A, perfil(1), lida.id, { body: 'Oi' })
    await service.markThreadRead(A, lida.id, ana, paula)
    // A biblioteca: a tentativa da Ana em revisão é um trabalho para olhar.
    const livro = await abrir(quinto, biblioteca)
    gateway.attempts = [
      {
        assignmentId: livro.id,
        profileId: perfil(1),
        attemptId: rev(30),
        revisionId: rev(10),
        state: 'ready_for_review',
        completionMode: null,
        startedAt: '2027-03-09T13:00:00.000Z',
        updatedAt: '2027-03-09T14:00:00.000Z',
        completedAt: null,
      },
    ]
    const nova = await abrir(quinto, jornada)
    // O 6º A também é da Paula: o recado do Theo entra.
    const doSexto = await abrir(sexto, jornada)
    await service.studentSend(A, perfil(4), doSexto.id, { body: 'Pronto.' })
    // A turma do Marcos, com recado sem ler, não aparece para a Paula.
    const setimo = world.addClass(A, { name: '7º A', grade: 'ef7' }, [MARCOS])
    world.addStudent(A, setimo, 'Lia Prado', { profileId: perfil(7) })
    const doMarcos = (
      await service.create(A, { classId: setimo, content: jornada, open: true }, marcos)
    ).activity
    await service.studentSend(A, perfil(7), doMarcos.id, { body: 'Professor?' })

    const atencao = await service.attention(A, paula)
    expect(atencao.progressUnavailable).toBe(false)
    expect(
      atencao.items.map((i) => [i.activity.id, i.activity.status, i.unreadMessages, i.toLook]),
    ).toEqual([
      [doSexto.id, 'ativa', 1, 0],
      [livro.id, 'ativa', 0, 1],
      [encerrada.id, 'encerrada', 1, 0],
      [velha.id, 'ativa', 1, 0],
    ])
    expect(atencao.items.map((i) => i.activity.id)).not.toContain(nova.id)
    expect(atencao.items.map((i) => i.activity.id)).not.toContain(lida.id)
    expect(atencao.items[0]?.activity.students).toBe(1)
    // Cada pessoa vê só as turmas em que dá aula: o Marcos, a dele; a coordenação sem turma, nada.
    expect((await service.attention(A, marcos)).items.map((i) => i.activity.id)).toEqual([
      doMarcos.id,
    ])
    expect(await service.attention(A, carla)).toEqual({ items: [], progressUnavailable: false })
    // Outra escola: a Paula não é da equipe de B.
    expect(await falha(() => service.attention(B, paula))).toBeInstanceOf(ForbiddenError)
    // O Members fora: o trabalho para olhar fica sem leitura, e os recados continuam.
    gateway.down = true
    const semMembers = await service.attention(A, paula)
    expect(semMembers.progressUnavailable).toBe(true)
    expect(semMembers.items.map((i) => [i.activity.id, i.unreadMessages, i.toLook])).toEqual([
      [doSexto.id, 1, 0],
      [livro.id, 0, null],
      [encerrada.id, 1, 0],
      [velha.id, 1, 0],
    ])
  })
})

describe('os recados por atividade (E4, P8 e K4)', () => {
  test('a professora escreve, o aluno lê e responde, e cada lado marca o que leu', async () => {
    const { service, quinto, ana, bia } = montar()
    const { activity } = await service.create(
      A,
      { classId: quinto, content: jornada, open: true },
      paula,
    )
    const recado = await service.sendMessage(
      A,
      activity.id,
      ana,
      { body: 'Falta testar sem a chave.' },
      paula,
    )
    expect(recado).toMatchObject({ author: 'professor', authorName: 'Paula', readAt: null })
    // O aluno (a sessão do crachá, E5) abre a conversa: o recado da professora vira lido.
    const doAluno = await service.studentThread(A, perfil(1), activity.id)
    expect(doAluno.messages.map((m) => m.body)).toEqual(['Falta testar sem a chave.'])
    const resposta = await service.studentSend(A, perfil(1), activity.id, {
      body: 'Testei e o farol ficou apagado!',
    })
    expect(resposta).toMatchObject({ author: 'aluno', authorName: 'Ana Clara' })
    const conversa = await service.thread(A, activity.id, ana, paula)
    expect(conversa.messages.map((m) => [m.author, m.readAt === null])).toEqual([
      ['aluno', true],
      ['professor', false],
    ])
    expect((await service.get(A, activity.id, paula)).recipients[0]?.unreadMessages).toBe(1)
    expect((await service.markThreadRead(A, activity.id, ana, paula)).read).toBe(1)
    expect((await service.get(A, activity.id, paula)).recipients[0]?.unreadMessages).toBe(0)
    // Quem não recebeu não tem conversa; o recado longo demais tem a frase.
    expect(await falha(() => service.studentThread(A, perfil(4), activity.id))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect(
      await falha(() =>
        service.sendMessage(A, activity.id, bia, { body: 'x'.repeat(2001) }, paula),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() => service.sendMessage(A, activity.id, bia, { body: 'Oi' }, marcos)),
    ).toBeInstanceOf(SchoolNotFoundError)
    // Encerrada: a professora ainda escreve; o aluno só lê.
    await service.close(A, activity.id, paula)
    expect(
      (await service.sendMessage(A, activity.id, ana, { body: 'Parabéns!' }, paula)).author,
    ).toBe('professor')
    expect(
      await falha(() => service.studentSend(A, perfil(1), activity.id, { body: 'Oi' })),
    ).toBeInstanceOf(SchoolConflictError)
    // No rascunho não há recado.
    const { activity: rascunho } = await service.create(
      A,
      { classId: quinto, content: jornada },
      paula,
    )
    expect(
      await falha(() => service.sendMessage(A, rascunho.id, ana, { body: 'Oi' }, paula)),
    ).toBeInstanceOf(SchoolConflictError)
  })

  test('o aluno vê as atividades abertas que recebeu; a família só lê, conferida no auth', async () => {
    const { service, gateway, quinto, ana } = montar()
    const { activity } = await service.create(
      A,
      {
        classId: quinto,
        content: jornada,
        instruction: 'Teste o farol.',
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        open: true,
      },
      paula,
    )
    await service.sendMessage(A, activity.id, ana, { body: 'Bom trabalho até aqui.' }, paula)
    const paraFazer = await service.studentActivities(A, perfil(1))
    expect(paraFazer).toEqual([
      {
        id: activity.id,
        className: '5º A',
        content: expect.objectContaining({ title: 'A luz do farol', number: 3 }),
        instruction: expect.objectContaining({ version: 1, text: 'Teste o farol.' }),
        dueAt: activity.dueAt,
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        teacherName: 'Paula',
        unreadMessages: 1,
      },
    ])
    // O perfil sem matrícula ativa nesta escola: 404 (a rota corrige pelo Auth e devolve a lista).
    expect(await falha(() => service.studentActivities(A, perfil(9)))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.owners.set(perfil(1), FAMILIA)
    const familia = await service.familyThreads(FAMILIA, perfil(1))
    expect(familia).toHaveLength(1)
    expect(familia[0]).toMatchObject({ className: '5º A', activityTitle: 'A luz do farol' })
    expect(familia[0]?.messages.map((m) => [m.author, m.authorName, m.body])).toEqual([
      ['professor', 'Paula', 'Bom trabalho até aqui.'],
    ])
    expect(await falha(() => service.familyThreads(FAMILIA, perfil(4)))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.down = true
    expect(await falha(() => service.familyThreads(FAMILIA, perfil(1)))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
  })

  test('lote F: a escola do filho para a família, conferida no auth, sem o rascunho nem os colegas', async () => {
    const { service, gateway, world, quinto } = montar()
    const { activity: aberta } = await service.create(
      A,
      {
        classId: quinto,
        content: jornada,
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        open: true,
      },
      paula,
    )
    const { activity: encerrada } = await service.create(
      A,
      { classId: quinto, content: biblioteca, open: true },
      paula,
    )
    await service.close(A, encerrada.id, paula)
    // O rascunho e a atividade de outra turma não aparecem para a família.
    await service.create(A, { classId: quinto, content: jornada }, paula)
    const sexto = world.state.classes.find((c) => c.name === '6º A')?.id ?? ''
    await service.create(A, { classId: sexto, content: jornada, open: true }, paula)
    // A escola B, com outro perfil: nunca aparece na leitura do perfil 1.
    world.addSchool(B)
    const turmaB = world.addClass(B, { name: '5º B' }, [SERGIO])
    world.addStudent(B, turmaB, 'Outro aluno', { profileId: perfil(7) })

    gateway.owners.set(perfil(1), FAMILIA)
    const escola = await service.familySchool(FAMILIA, perfil(1))
    expect(escola.enrollments).toHaveLength(1)
    expect(escola.enrollments[0]).toMatchObject({
      institutionName: world.state.institutions.get(A)?.name,
      className: '5º A',
      grade: 'ef5',
      teacherNames: ['Paula'],
    })
    expect(escola.enrollments[0]?.activities).toEqual([
      expect.objectContaining({
        activityId: aberta.id,
        title: 'A luz do farol',
        parentTitle: 'A Chave do Farol',
        kind: 'jornada_aula',
        number: 3,
        status: 'ativa',
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        endedAt: null,
      }),
      expect.objectContaining({ activityId: encerrada.id, status: 'encerrada' }),
    ])
    // Perfil de outra família, matrícula encerrada ou o auth fora: nada da escola.
    expect(await falha(() => service.familySchool(FAMILIA, perfil(7)))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.owners.set(perfil(4), FAMILIA)
    const theo = world.state.enrollments.find((e) => e.profileId === perfil(4))
    if (theo) world.setEnrollment(theo.enrollmentId, { status: 'encerrada' })
    expect((await service.familySchool(FAMILIA, perfil(4))).enrollments).toEqual([])
    gateway.down = true
    expect(await falha(() => service.familySchool(FAMILIA, perfil(1)))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
  })

  test('Marco B: em casa, a criança lê todas as abertas (também as só de sala), com prazo, professora e recado não lido', async () => {
    const { service, gateway, quinto, ana } = montar()
    const { activity: casa } = await service.create(
      A,
      {
        classId: quinto,
        content: jornada,
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        open: true,
      },
      paula,
    )
    const { activity: sala } = await service.create(
      A,
      { classId: quinto, content: biblioteca, open: true },
      paula,
    )
    const { activity: fechada } = await service.create(
      A,
      { classId: quinto, content: biblioteca, open: true },
      paula,
    )
    await service.close(A, fechada.id, paula)
    // O rascunho não aparece.
    await service.create(A, { classId: quinto, content: jornada }, paula)
    await service.sendMessage(A, casa.id, ana, { body: 'Não esqueça do placar.' }, paula)

    gateway.owners.set(perfil(1), FAMILIA)
    const lidas = await service.learnerHomeActivities(FAMILIA, perfil(1))
    expect(lidas.map((item) => item.activityId)).toEqual([casa.id, sala.id])
    expect(lidas[0]).toMatchObject({
      className: '5º A',
      kind: 'jornada_aula',
      title: 'A luz do farol',
      dueOn: '2027-03-16',
      mayContinueAtHome: true,
      teacherName: 'Paula',
      unreadMessages: 1,
    })
    expect(lidas[1]).toMatchObject({ mayContinueAtHome: false, dueOn: null, unreadMessages: 0 })
    // Ler em casa não marca o recado como lido.
    expect((await service.learnerHomeActivities(FAMILIA, perfil(1)))[0]?.unreadMessages).toBe(1)
    // O perfil de outra conta: 404 sem dizer se existe; o auth fora: 502.
    expect(await falha(() => service.learnerHomeActivities(MARCOS, perfil(1)))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.down = true
    expect(await falha(() => service.learnerHomeActivities(FAMILIA, perfil(1)))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
  })

  test('revisão: o teto das atividades do aluno vale depois do filtro de quem recebeu', async () => {
    const { service, quinto, bia } = montar()
    // A mais velha vai para a turma toda (a Ana recebe); as 50 mais novas, só para a Bia.
    const { activity: daAna } = await service.create(
      A,
      { classId: quinto, content: jornada, open: true },
      paula,
    )
    for (let i = 0; i < 50; i++)
      await service.create(
        A,
        { classId: quinto, content: jornada, audience: 'alunos', enrollmentIds: [bia], open: true },
        paula,
      )
    expect((await service.studentActivities(A, perfil(1))).map((a) => a.id)).toEqual([daAna.id])
  })

  test('revisão do lote F: quem acompanha o perfil lê com read_progress e corrige com organize_activities, pela guarda de agora no Auth', async () => {
    const { service, gateway, clock, quinto } = montar()
    gateway.guardianNow = () => clock.now
    await service.create(A, { classId: quinto, content: jornada, open: true }, paula)
    const AVO = pessoa(9)
    const SESSAO = '55555555-5555-4555-8555-555555555555'
    const guarda = `${AVO}:${SESSAO}:${perfil(1)}`
    const perguntas = () => gateway.calls.filter((c) => c.startsWith('guardian:'))
    // A dona continua como antes: o Auth confirma a dona e a guarda nem é perguntada.
    gateway.owners.set(perfil(1), FAMILIA)
    expect((await service.familySchool(FAMILIA, perfil(1), SESSAO)).enrollments).toHaveLength(1)
    expect(perguntas()).toEqual([])
    // Quem acompanha, com read_progress na guarda de agora: lê a escola e os recados.
    gateway.guardians.set(guarda, ['read_progress'])
    expect((await service.familySchool(AVO, perfil(1), SESSAO)).enrollments).toHaveLength(1)
    expect(Array.isArray(await service.familyThreads(AVO, perfil(1), SESSAO))).toBe(true)
    expect(perguntas()).toEqual(['guardian:read_progress', 'guardian:read_progress'])
    // A correção pede organize_activities (a mesma permissão que o Auth confere no resgate).
    expect(
      await falha(() =>
        service.assertFamilyChild(AVO, perfil(1), {
          permission: 'organize_activities',
          guardianSessionId: SESSAO,
        }),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    gateway.guardians.set(guarda, ['organize_activities'])
    await service.assertFamilyChild(AVO, perfil(1), {
      permission: 'organize_activities',
      guardianSessionId: SESSAO,
    })
    // Sem read_progress, sem a sessão de responsável (suporte, por exemplo) ou ex-responsável: 404.
    expect(await falha(() => service.familySchool(AVO, perfil(1), SESSAO))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.guardians.set(guarda, ['read_progress'])
    expect(await falha(() => service.familySchool(AVO, perfil(1)))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    gateway.guardians.delete(guarda)
    expect(await falha(() => service.familyThreads(AVO, perfil(1), SESSAO))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // A resposta do Auth de outra sessão, vencida ou fora da forma: indisponível, nunca liberada.
    gateway.guardians.set(guarda, ['read_progress'])
    for (const answer of [
      (body: Record<string, unknown>) => ({ ...body, actor: { userId: AVO, sessionId: FAMILIA } }),
      (body: Record<string, unknown>) => ({ ...body, validUntil: clock.now.toISOString() }),
      () => ({ allowed: true }),
    ]) {
      gateway.guardianAnswer = answer
      expect(await falha(() => service.familySchool(AVO, perfil(1), SESSAO))).toBeInstanceOf(
        UpstreamUnavailableError,
      )
    }
  })
})

describe('a aula em sala e a janela do Zappy (E4, P6)', () => {
  test('uma aula por turma; a janela pela faixa da turma; desliga no fim marcado e ao encerrar', async () => {
    const { service, clock, world, sexto } = montar()
    // A turma do 3º ano é da faixa Explorador: sem conversa com o Zappy, nem na aula (pelo guia).
    const terceiro = world.addClass(A, { name: '3º A', grade: 'ef3' }, [PAULA])
    expect(
      await falha(() => service.openSession(A, terceiro, { zappyWindow: true }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() => service.openSession(A, sexto, { durationMinutes: 121 }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() => service.openSession(A, sexto, { durationMinutes: 9 }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(await falha(() => service.openSession(A, sexto, {}, marcos))).toBeInstanceOf(
      ForbiddenError,
    )
    const aula1 = await service.openSession(A, sexto, { zappyWindow: true }, paula)
    expect(aula1).toMatchObject({
      open: true,
      zappy: 'em_aula',
      zappyWindowAllowed: true,
      zappyWindow: true,
      zappyOn: true,
      closesAt: '2027-03-09T15:50:00.000Z',
    })
    expect(await falha(() => service.openSession(A, sexto, {}, carla))).toBeInstanceOf(
      SchoolConflictError,
    )
    // O Members pergunta (E6): pela turma e pelo perfil do aluno.
    expect(await service.classSessionStatus({ institutionId: A, classId: sexto })).toMatchObject({
      open: true,
      zappy: 'em_aula',
      zappyWindow: true,
      zappyOn: true,
      sessionId: aula1.id,
    })
    expect(
      await service.classSessionStatus({ institutionId: A, profileId: perfil(4) }),
    ).toMatchObject({ classId: sexto, open: true, zappyOn: true })
    expect(await service.classSessionStatus({ institutionId: A, classId: terceiro })).toMatchObject(
      {
        zappy: 'desligado',
        open: false,
        zappyOn: false,
      },
    )
    expect(
      await falha(() => service.classSessionStatus({ institutionId: B, classId: sexto })),
    ).toBeInstanceOf(SchoolNotFoundError)
    // Revisão da E6: o perfil fora de uma turma da escola tem o erro próprio (o Members só lê esse
    // 404 como "sem regra"; qualquer outro é regra indisponível).
    const fora = await falha(() =>
      service.classSessionStatus({ institutionId: A, profileId: perfil(9) }),
    )
    expect(fora).toBeInstanceOf(SchoolProfileNotInClassError)
    expect(
      await falha(() =>
        service.classSessionStatus({ institutionId: A, classId: sexto, profileId: perfil(4) }),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    // Desligar e ligar durante a aula.
    expect((await service.updateSession(A, aula1.id, { zappyWindow: false }, paula)).zappyOn).toBe(
      false,
    )
    expect((await service.updateSession(A, aula1.id, { zappyWindow: true }, paula)).zappyOn).toBe(
      true,
    )
    // O fim marcado chegou: a aula e a janela acabam sozinhas.
    clock.now = new Date('2027-03-09T15:50:00.000Z')
    expect(await service.classSessionStatus({ institutionId: A, classId: sexto })).toMatchObject({
      open: false,
      zappyWindow: false,
      zappyOn: false,
      sessionId: null,
    })
    expect((await service.currentSession(A, sexto, paula)).session).toBeNull()
    expect(
      await falha(() => service.updateSession(A, aula1.id, { zappyWindow: true }, paula)),
    ).toBeInstanceOf(SchoolConflictError)
    // A próxima aula fecha a anterior no fim marcado.
    const aula2 = await service.openSession(A, sexto, { durationMinutes: 30 }, paula)
    expect(aula2.zappyWindow).toBe(false)
    expect((await service.currentSession(A, sexto, paula)).session?.id).toBe(aula2.id)
    const encerrada = await service.closeSession(A, aula2.id, paula)
    expect(encerrada).toMatchObject({ open: false, zappyOn: false })
    expect(encerrada.closedAt).toBe('2027-03-09T15:50:00.000Z')
    expect((await service.closeSession(A, aula2.id, paula)).closedAt).toBe(encerrada.closedAt)
  })

  test('a aula em sala pode apontar uma atividade aberta da turma', async () => {
    const { service, quinto, sexto } = montar()
    const { activity } = await service.create(
      A,
      { classId: sexto, content: jornada, open: true },
      paula,
    )
    const aula1 = await service.openSession(A, sexto, { assignmentId: activity.id }, paula)
    expect(aula1.assignmentId).toBe(activity.id)
    await service.closeSession(A, aula1.id, paula)
    expect(
      await falha(() => service.openSession(A, quinto, { assignmentId: activity.id }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
  })
})
