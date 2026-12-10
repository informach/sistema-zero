import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { InstitutionSchoolClassRankingService } from '../../src/application/institution-school-class-ranking.service'
import type { GatewayResult } from '../../src/domain/invitation'
import { SchoolConflictError, SchoolNotFoundError } from '../../src/domain/school'
import { SchoolClassRankingUnavailableError } from '../../src/domain/school-class-ranking'
import { silentLogger } from '../fakes/in-memory'
import { FakeActivitiesGateway, InMemoryActivitiesWorld } from '../fakes/in-memory-activities'

/** Trilhas por faixa (G1b): as regras do ranking da turma no serviço. */

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const PAULA = '22222222-2222-4222-8222-000000000001'
const GESTAO = '22222222-2222-4222-8222-000000000002'
const ANA = '33333333-3333-4333-8333-000000000001'
const paula = { userId: PAULA, name: 'Paula', roles: ['professor' as const] }
const gestao = { userId: GESTAO, name: 'Gina', roles: ['gestao' as const] }

function montar() {
  const world = new InMemoryActivitiesWorld()
  const links = new FakeActivitiesGateway()
  const calls: { profileIds: string[]; viewerProfileId?: string }[] = []
  let answer = (profileIds: readonly string[], viewer?: string): GatewayResult => ({
    status: 200,
    body: {
      monthKey: 'm:2027-03',
      entries: profileIds.map((profileId, index) => ({ profileId, xp: 10, position: index + 1 })),
      hiddenCount: 0,
      viewerShown: viewer === undefined ? null : true,
    },
  })
  world.addSchool(A)
  world.addMember(A, PAULA, ['professor'], 'Paula')
  world.addMember(A, GESTAO, ['gestao'], 'Gina')
  const turma = world.addClass(A, { name: '4º A', grade: 'ef4', rankingEnabled: true }, [PAULA])
  const service = new InstitutionSchoolClassRankingService({
    tenant: (id) => world.tenant(id),
    gateway: {
      checkStaffLink: links.checkStaffLink.bind(links),
      classRanking: async ({ profileIds, viewerProfileId }) => {
        calls.push({
          profileIds: [...profileIds],
          ...(viewerProfileId ? { viewerProfileId } : {}),
        })
        return answer(profileIds, viewerProfileId)
      },
    },
    logger: silentLogger,
    // 23h30 de 31/03 em São Paulo (já 01/04 em UTC): o mês e o dia são os de São Paulo.
    clock: () => new Date('2027-04-01T02:30:00.000Z'),
  })
  return {
    world,
    service,
    calls,
    turma,
    respond: (fn: typeof answer) => {
      answer = fn
    },
  }
}

describe('G1b: o ranking da turma no serviço', () => {
  test('a turma ligada sem nenhum aluno com perfil: o mês de São Paulo e a lista vazia, sem Members', async () => {
    const { world, service, calls, turma } = montar()
    world.addStudent(A, turma, 'Davi Lima')
    expect(await service.staffRanking(A, turma, paula)).toEqual({
      enabled: true,
      className: '4º A',
      monthKey: 'm:2027-03',
      hiddenCount: 0,
      entries: [],
    })
    expect(calls).toEqual([])
  })

  test('o último dia do ano letivo ainda vale; o dia seguinte, o ano planejado e a turma encerrada não', async () => {
    const { world, service, turma } = montar()
    world.addStudent(A, turma, 'Ana Clara', { profileId: ANA })
    world.setYearOf(turma, { endsOn: '2027-03-31' })
    expect((await service.staffRanking(A, turma, gestao)).enabled).toBe(true)
    world.setYearOf(turma, { endsOn: '2027-03-30' })
    await expect(service.staffRanking(A, turma, gestao)).rejects.toBeInstanceOf(SchoolConflictError)
    world.setYearOf(turma, { endsOn: '2027-12-15', status: 'planejado' })
    await expect(service.staffRanking(A, turma, gestao)).rejects.toBeInstanceOf(SchoolConflictError)
    expect(await service.studentRanking(A, ANA)).toEqual({ enabled: false })
    world.setYearOf(turma, { status: 'ativo' })
    world.closeClass(turma)
    await expect(service.staffRanking(A, turma, gestao)).rejects.toBeInstanceOf(SchoolConflictError)
  })

  test('a escola encerrada não mostra ranking', async () => {
    const { world, service, turma } = montar()
    world.addStudent(A, turma, 'Ana Clara', { profileId: ANA })
    world.addSchool(A, 'encerrada')
    await expect(service.staffRanking(A, turma, gestao)).rejects.toBeInstanceOf(SchoolConflictError)
    expect(await service.studentRanking(A, ANA)).toEqual({ enabled: false })
  })

  test('quem saiu da equipe não lê; a turma inexistente é 404', async () => {
    const { world, service, turma } = montar()
    world.removeMember(A, PAULA)
    await expect(service.staffRanking(A, turma, paula)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      service.staffRanking(A, '99999999-9999-4999-8999-999999999999', gestao),
    ).rejects.toBeInstanceOf(SchoolNotFoundError)
    await expect(service.staffRanking(A, 'nao-e-uuid', gestao)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
  })

  test('o aluno sem matrícula ativa (só pedida) é 404', async () => {
    const { world, service, turma } = montar()
    world.addStudent(A, turma, 'Ana Clara', { profileId: ANA, status: 'solicitada' })
    await expect(service.studentRanking(A, ANA)).rejects.toBeInstanceOf(SchoolNotFoundError)
  })

  test('mais de 60 alunos com perfil: indisponível, sem cortar ninguém e sem chamar o Members', async () => {
    const { world, service, calls, turma } = montar()
    for (let i = 1; i <= 61; i += 1)
      world.addStudent(A, turma, `Aluno ${String(i).padStart(2, '0')}`, {
        profileId: `44444444-4444-4444-8444-${String(i).padStart(12, '0')}`,
      })
    const erro = await service.staffRanking(A, turma, gestao).catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(SchoolClassRankingUnavailableError)
    expect((erro as Error).message).toBe(
      'Esta turma passou de 60 alunos, e o ranking mostra até 60. Fale com a escola.',
    )
    expect(calls).toEqual([])
  })

  test('o Members pode devolver menos alunos (a chave dos pais): quem ficou de fora não aparece nem vê', async () => {
    const { world, service, turma, respond, calls } = montar()
    const BIA = '33333333-3333-4333-8333-000000000002'
    world.addStudent(A, turma, 'Ana Clara', { profileId: ANA })
    world.addStudent(A, turma, 'Bia Reis', { profileId: BIA })
    respond((_ids, viewer) => ({
      status: 200,
      body: {
        monthKey: 'm:2027-03',
        entries: [{ profileId: ANA, xp: 0, position: 1 }],
        hiddenCount: 1,
        viewerShown: viewer === undefined ? null : viewer === ANA,
      },
    }))
    expect(await service.studentRanking(A, ANA)).toEqual({
      enabled: true,
      className: '4º A',
      monthKey: 'm:2027-03',
      entries: [{ position: 1, xp: 0, firstName: 'Ana C.', isMe: true }],
    })
    // A Bia está fora do ranking (a família ou o padrão da faixa): não vê a posição de ninguém.
    expect(await service.studentRanking(A, BIA)).toEqual({ enabled: false })
    // A equipe sabe quantos ficaram de fora, sem saber quem.
    const staff = await service.staffRanking(A, turma, gestao)
    expect(staff.enabled && staff.hiddenCount).toBe(1)
    expect(calls.map((call) => call.viewerProfileId ?? null)).toEqual([ANA, BIA, null])
  })

  test('a resposta do Members sem dizer se quem vê está no ranking, ou com a contagem torta, não vale', async () => {
    const { world, service, turma, respond } = montar()
    world.addStudent(A, turma, 'Ana Clara', { profileId: ANA })
    respond((profileIds) => ({
      status: 200,
      body: {
        monthKey: 'm:2027-03',
        entries: profileIds.map((profileId) => ({ profileId, xp: 1, position: 1 })),
        hiddenCount: 0,
        viewerShown: null,
      },
    }))
    expect(await service.studentRanking(A, ANA).catch((e: unknown) => e)).toBeInstanceOf(
      SchoolClassRankingUnavailableError,
    )
    respond(() => ({
      status: 200,
      body: { monthKey: 'm:2027-03', entries: [], hiddenCount: 0, viewerShown: null },
    }))
    expect(await service.staffRanking(A, turma, gestao).catch((e: unknown) => e)).toBeInstanceOf(
      SchoolClassRankingUnavailableError,
    )
  })
})
