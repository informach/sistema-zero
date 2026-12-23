import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import type {
  SchoolClassSwitchOffInput,
  SchoolRoomCloseInput,
  SchoolRoomRemoveInput,
  SchoolRoomsQuery,
  SchoolRoomsQueryResult,
} from '@sistemazero/core/multiplayer/school-rooms'
import { InstitutionSchoolGameRoomsService } from '../../src/application/institution-school-game-rooms.service'
import type { GatewayResult } from '../../src/domain/invitation'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
} from '../../src/domain/school'
import {
  SchoolGameRoomsUnavailableError,
  type SchoolRoomsGateway,
} from '../../src/domain/school-game-rooms'
import { silentLogger } from '../fakes/in-memory'
import { FakeActivitiesGateway, InMemoryActivitiesWorld } from '../fakes/in-memory-activities'

/** Multiplayer na escola (23/12/2026): as salas de jogo da turma no serviço das escolas. */

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const CARLA = '22222222-2222-4222-8222-000000000001'
const RAFAEL = '22222222-2222-4222-8222-000000000002'
const MARINA = '22222222-2222-4222-8222-000000000003'
const GINA = '22222222-2222-4222-8222-000000000004'
const OUTRA = '22222222-2222-4222-8222-000000000005'
const JULIA = '33333333-3333-4333-8333-000000000001'
const ROOM = '44444444-4444-4444-8444-000000000001'
const SESSION = '55555555-5555-4555-8555-000000000001'
const carla = { userId: CARLA, name: 'Carla Souza', roles: ['professor' as const] }
const rafael = { userId: RAFAEL, name: 'Rafael Lima', roles: ['professor' as const] }
const marina = { userId: MARINA, name: 'Marina Alves', roles: ['coordenacao' as const] }
const gina = { userId: GINA, name: 'Gina', roles: ['gestao' as const] }
const outraEscola = { userId: OUTRA, name: 'Olga', roles: ['coordenacao' as const] }

/** O serviço de salas de mentira: o que cada pedido levou. */
class FakeRooms implements SchoolRoomsGateway {
  readonly calls: { op: string; input: unknown; roomId?: string }[] = []
  down = false
  answer: SchoolRoomsQueryResult = { classes: [] }
  closedOnSwitchOff = 2
  private check() {
    if (this.down) throw new SchoolGameRoomsUnavailableError()
  }
  async query(input: SchoolRoomsQuery) {
    this.check()
    this.calls.push({ op: 'query', input })
    return this.answer
  }
  async close(roomId: string, input: SchoolRoomCloseInput) {
    this.check()
    this.calls.push({ op: 'close', input, roomId })
  }
  async remove(roomId: string, input: SchoolRoomRemoveInput) {
    this.check()
    this.calls.push({ op: 'remove', input, roomId })
  }
  async switchOff(input: SchoolClassSwitchOffInput) {
    this.check()
    this.calls.push({ op: 'switchOff', input })
    return this.closedOnSwitchOff
  }
}

function montar(opts: { session?: GatewayResult; rooms?: boolean } = {}) {
  const world = new InMemoryActivitiesWorld()
  const links = new FakeActivitiesGateway()
  const rooms = new FakeRooms()
  const sessions: unknown[] = []
  world.addSchool(A)
  world.addSchool(B)
  world.addMember(A, CARLA, ['professor'], 'Carla Souza')
  world.addMember(A, RAFAEL, ['professor'], 'Rafael Lima')
  world.addMember(A, MARINA, ['coordenacao'], 'Marina Alves')
  world.addMember(A, GINA, ['gestao'], 'Gina')
  world.addMember(B, OUTRA, ['coordenacao'], 'Olga')
  const turma = world.addClass(A, { name: '5º A', multiplayerEnabled: true }, [CARLA])
  const outraTurma = world.addClass(A, { name: '4º B', multiplayerEnabled: true }, [RAFAEL])
  const service = new InstitutionSchoolGameRoomsService({
    school: (id) => world.gameRoomsTenant(id),
    activities: (id) => world.tenant(id),
    gateway: {
      checkStaffLink: links.checkStaffLink.bind(links),
      schoolPlaySession: async (input) => {
        sessions.push(input)
        return (
          opts.session ?? { status: 200, body: { open: true, endsAt: '2027-03-01T16:00:00.000Z' } }
        )
      },
    },
    rooms: opts.rooms === false ? null : rooms,
    logger: silentLogger,
    clock: () => new Date('2027-03-01T13:00:00.000Z'),
  })
  return { world, links, rooms, sessions, service, turma, outraTurma }
}

const motivo = { reason: 'room-behavior' }

describe('a aba Salas de jogo: quem vê', () => {
  test('o professor da turma e a coordenação leem as salas e o registro de hoje', async () => {
    const { service, rooms, turma } = montar()
    expect(await service.classRooms(A, turma, carla)).toEqual({
      enabled: true,
      rooms: [],
      today: [],
    })
    await service.classRooms(A, turma, marina)
    expect(rooms.calls.map((call) => call.input)).toEqual([
      { institutionId: A, classIds: [turma], since: '2027-03-01T03:00:00.000Z' },
      { institutionId: A, classIds: [turma], since: '2027-03-01T03:00:00.000Z' },
    ])
  })

  test('professor de OUTRA turma não vê (é como não existir), nem encerra, nem tira', async () => {
    const { service, rooms, turma } = montar()
    await expect(service.classRooms(A, turma, rafael)).rejects.toBeInstanceOf(SchoolNotFoundError)
    await expect(service.close(A, turma, ROOM, motivo, rafael)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
    await expect(service.remove(A, turma, ROOM, JULIA, motivo, rafael)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
    await expect(service.setSwitch(A, turma, { enabled: false }, rafael)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect(rooms.calls).toEqual([])
  })

  test('a gestão não age: não lê a aba, não encerra, não tira, não liga', async () => {
    const { service, rooms, turma } = montar()
    await expect(service.classRooms(A, turma, gina)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(service.close(A, turma, ROOM, motivo, gina)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(service.remove(A, turma, ROOM, JULIA, motivo, gina)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    await expect(service.setSwitch(A, turma, { enabled: false }, gina)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    expect(rooms.calls).toEqual([])
  })

  test('coordenação de OUTRA escola é recusada', async () => {
    const { service, rooms, turma } = montar()
    // O vínculo dela é com a escola B: na escola A não há convite aceito.
    await expect(service.classRooms(A, turma, outraEscola)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(service.close(A, turma, ROOM, motivo, outraEscola)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    // A turma da escola A pedida pelo espaço da escola B: não existe lá.
    await expect(service.classRooms(B, turma, outraEscola)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
    await expect(service.close(B, turma, ROOM, motivo, outraEscola)).rejects.toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect(rooms.calls).toEqual([])
  })

  test('quem saiu da equipe não age; o vínculo é conferido no Auth na hora', async () => {
    const { service, links, rooms, turma } = montar()
    links.inactive.add(MARINA)
    await expect(service.close(A, turma, ROOM, motivo, marina)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    expect(rooms.calls).toEqual([])
  })
})

describe('encerrar e tirar', () => {
  test('sem motivo é recusado antes de qualquer coisa', async () => {
    const { service, rooms, turma } = montar()
    for (const body of [
      {},
      { reason: 'castigo' },
      { reason: 'other' },
      { reason: 'other', text: '   ' },
      { reason: 'other', text: 'x'.repeat(201) },
      { reason: 'room-behavior', text: 'xingou' },
      null,
    ]) {
      await expect(service.close(A, turma, ROOM, body, marina)).rejects.toBeInstanceOf(
        SchoolInvalidError,
      )
      await expect(service.remove(A, turma, ROOM, JULIA, body, marina)).rejects.toBeInstanceOf(
        SchoolInvalidError,
      )
    }
    expect(rooms.calls).toEqual([])
  })

  test('o registro leva quem fez, o papel conferido e o motivo', async () => {
    const { service, rooms, turma } = montar()
    expect(
      await service.close(A, turma, ROOM, { reason: 'other', text: ' Briga no recreio ' }, carla),
    ).toEqual({ closed: true })
    expect(await service.remove(A, turma, ROOM, JULIA, motivo, marina)).toEqual({ removed: true })
    expect(rooms.calls).toEqual([
      {
        op: 'close',
        roomId: ROOM,
        input: {
          institutionId: A,
          classId: turma,
          actor: { accountId: CARLA, role: 'professor', label: 'Carla' },
          reason: 'other',
          text: 'Briga no recreio',
        },
      },
      {
        op: 'remove',
        roomId: ROOM,
        input: {
          institutionId: A,
          classId: turma,
          actor: { accountId: MARINA, role: 'coordenacao', label: 'Marina' },
          profileId: JULIA,
          reason: 'room-behavior',
          text: null,
        },
      },
    ])
  })

  test('o serviço de salas fora: indisponível', async () => {
    const { service, rooms, turma } = montar()
    rooms.down = true
    await expect(service.close(A, turma, ROOM, motivo, marina)).rejects.toBeInstanceOf(
      SchoolGameRoomsUnavailableError,
    )
    const semSalas = montar({ rooms: false })
    await expect(
      semSalas.service.close(A, semSalas.turma, ROOM, motivo, marina),
    ).rejects.toBeInstanceOf(SchoolGameRoomsUnavailableError)
  })
})

describe('o combinado "Os alunos jogam juntos online"', () => {
  test('desligar encerra as salas abertas da turma; ligar de novo não encerra nada', async () => {
    const { world, service, rooms, turma } = montar()
    expect(await service.setSwitch(A, turma, { enabled: false }, carla)).toEqual({
      enabled: false,
      closedRooms: 2,
    })
    expect(rooms.calls).toEqual([
      {
        op: 'switchOff',
        input: {
          institutionId: A,
          classId: turma,
          actor: { accountId: CARLA, role: 'professor', label: 'Carla' },
        },
      },
    ])
    expect((await world.tenant(A).run(null, (tx) => tx.findClass(turma))).ok).toBe(true)
    const off = await world.tenant(A).run(null, (tx) => tx.findClass(turma))
    expect(off.ok && off.value?.multiplayerEnabled).toBe(false)
    expect(await service.setSwitch(A, turma, { enabled: true }, marina)).toEqual({
      enabled: true,
      closedRooms: 0,
    })
    expect(rooms.calls.length).toBe(1)
  })

  test('com o serviço de salas fora, desligar grava e a reconferência fecha depois', async () => {
    const { world, service, rooms, turma } = montar()
    rooms.down = true
    expect(await service.setSwitch(A, turma, { enabled: false }, marina)).toEqual({
      enabled: false,
      closedRooms: null,
    })
    const off = await world.tenant(A).run(null, (tx) => tx.findClass(turma))
    expect(off.ok && off.value?.multiplayerEnabled).toBe(false)
  })

  test('desligada, a aba não lista salas; ligar só na turma do ano em curso', async () => {
    const { world, service, turma } = montar()
    await service.setSwitch(A, turma, { enabled: false }, marina)
    expect((await service.classRooms(A, turma, carla)).enabled).toBe(false)
    world.setYearOf(turma, { endsOn: '2027-02-28' })
    await expect(service.setSwitch(A, turma, { enabled: true }, marina)).rejects.toBeInstanceOf(
      SchoolConflictError,
    )
    await expect(service.setSwitch(A, turma, { enabled: 'sim' }, marina)).rejects.toBeInstanceOf(
      SchoolInvalidError,
    )
  })
})

describe('a Visão da unidade', () => {
  test('gestão e coordenação veem só turmas ligadas com sala aberta; o professor não', async () => {
    const { service, rooms, turma, outraTurma } = montar()
    rooms.answer = {
      classes: [
        {
          classId: turma,
          rooms: [
            {
              roomId: ROOM,
              hostLabel: 'Bruno T.',
              title: 'Corrida no espaço',
              openedAt: '2027-03-01T12:12:00.000Z',
              playing: true,
              players: [
                { profileId: JULIA, label: 'Júlia M.', author: false },
                { profileId: SESSION, label: 'Bruno T.', author: true },
              ],
            },
          ],
          log: [
            {
              id: ROOM,
              kind: 'close',
              at: '2027-03-01T12:40:00.000Z',
              roomLabel: 'Davi R.',
              title: null,
              targetLabel: null,
              actor: { label: 'Carla', role: 'professor' },
              reason: 'other-activity',
              text: null,
            },
          ],
        },
        { classId: outraTurma, rooms: [], log: [] },
      ],
    }
    expect(await service.unit(A, gina)).toEqual({
      classes: [{ classId: turma, className: '5º A', rooms: 1, players: 2 }],
      today: { closed: 1, removed: 0 },
    })
    expect((await service.unit(A, marina)).classes.length).toBe(1)
    await expect(service.unit(A, carla)).rejects.toBeInstanceOf(ForbiddenError)
  })
})

describe('o registro completo em Relatórios', () => {
  test('gestão e coordenação leem o período (dias de São Paulo); o professor não', async () => {
    const { service, rooms, turma } = montar()
    expect(await service.log(A, turma, { from: '2027-02-01', to: '2027-02-28' }, gina)).toEqual({
      entries: [],
      truncated: false,
    })
    expect(rooms.calls.map((call) => call.input)).toEqual([
      {
        institutionId: A,
        classIds: [turma],
        since: '2027-02-01T03:00:00.000Z',
        until: '2027-03-01T03:00:00.000Z',
      },
    ])
    await service.log(A, turma, { from: '2027-02-01', to: '2027-02-28' }, marina)
    await expect(
      service.log(A, turma, { from: '2027-02-01', to: '2027-02-28' }, carla),
    ).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      service.log(A, turma, { from: '2027-03-01', to: '2027-02-01' }, gina),
    ).rejects.toBeInstanceOf(SchoolInvalidError)
  })
})

describe('o aluno (a pergunta do serviço de salas)', () => {
  test('matriculado na turma ligada, com a sessão aberta: a turma, o apelido e o tempo do tablet', async () => {
    const { world, service, sessions, turma } = montar()
    world.addStudent(A, turma, 'Júlia Martins', { profileId: JULIA })
    const request = { institutionId: A, profileId: JULIA, sessionId: SESSION }
    expect(await service.standing(request)).toEqual({
      allowed: true,
      classId: turma,
      className: '5º A',
      label: 'Júlia M.',
      sessionEndsAt: '2027-03-01T16:00:00.000Z',
    })
    expect(sessions).toEqual([request])
  })

  test('combinado desligado, fora da turma, outra escola e sessão encerrada', async () => {
    const { world, service, turma } = montar()
    world.addStudent(A, turma, 'Júlia Martins', { profileId: JULIA })
    const request = { institutionId: A, profileId: JULIA, sessionId: SESSION }
    expect(await service.standing({ ...request, institutionId: B })).toEqual({
      allowed: false,
      reason: 'not_enrolled',
    })
    const encerrada = montar({ session: { status: 200, body: { open: false } } })
    encerrada.world.addStudent(A, encerrada.turma, 'Júlia Martins', { profileId: JULIA })
    expect(await encerrada.service.standing(request)).toEqual({
      allowed: false,
      reason: 'session_ended',
    })
    await service.setSwitch(A, turma, { enabled: false }, marina)
    expect(await service.standing(request)).toEqual({ allowed: false, reason: 'switched_off' })
  })

  test('a matrícula só pedida não joga; o Auth fora é erro, nunca liberado', async () => {
    const { world, service, turma } = montar()
    world.addStudent(A, turma, 'Júlia Martins', { profileId: JULIA, status: 'solicitada' })
    const request = { institutionId: A, profileId: JULIA, sessionId: SESSION }
    expect(await service.standing(request)).toEqual({ allowed: false, reason: 'not_enrolled' })
    const fora = montar({ session: { status: 502, body: null } })
    fora.world.addStudent(A, fora.turma, 'Júlia Martins', { profileId: JULIA })
    await expect(fora.service.standing(request)).rejects.toBeInstanceOf(UpstreamUnavailableError)
    await expect(service.standing({ ...request, sessionId: 'x' })).rejects.toBeInstanceOf(
      SchoolInvalidError,
    )
  })
})
