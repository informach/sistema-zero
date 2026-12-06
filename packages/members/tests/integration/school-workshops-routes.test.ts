import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LiveSchoolWorkshopCommand } from '@sistemazero/core/live'
import { buildApp } from '../helpers'

// Oficinas da escola E-5: a turma materializada da agenda, só para o consumidor `institutions`.
const TOKEN = 'internal-token-18-chars!!'
const command = (): LiveSchoolWorkshopCommand => ({
  institutionId: randomUUID(),
  classId: randomUUID(),
  offeringId: randomUUID(),
  rootScheduleId: randomUUID(),
  scheduleId: randomUUID(),
  scheduleVersion: 1,
  courseId: randomUUID(),
  title: 'Oficina',
  format: 'onsite',
  conductors: [{ userId: randomUUID(), name: 'Paula', role: 'professor', actions: ['conduct'] }],
  encounters: [
    {
      lessonId: randomUUID(),
      startsAt: '2027-03-10T16:00:00.000Z',
      endsAt: '2027-03-10T17:00:00.000Z',
    },
  ],
  participants: [],
})

function montar() {
  const recebidos: unknown[] = []
  const { app } = buildApp({
    internalToken: TOKEN,
    schoolWorkshopsLive: {
      async materializeSchoolWorkshop(input) {
        recebidos.push(input)
        return { kind: 'materialized', cohortId: randomUUID(), excluded: [], sessions: [] }
      },
      async cancelSchoolWorkshop() {
        return { cohortId: randomUUID() }
      },
    },
  })
  const post = (path: string, body: unknown, consumer = 'institutions') =>
    app.handle(
      new Request(`http://local/members/internal/school-workshops/${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-consumer-id': consumer,
        },
        body: JSON.stringify(body),
      }),
    )
  return { post, recebidos }
}

describe('E-5: as rotas internas da turma da escola', () => {
  test('o institutions materializa e cancela; outro consumidor e corpo fora da forma, não', async () => {
    const f = montar()
    const ok = await f.post('materialize', command())
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(((await ok.json()) as { kind: string }).kind).toBe('materialized')
    expect((await f.post('materialize', command(), 'community')).status).toBe(403)
    expect((await f.post('materialize', { ...command(), staff: true })).status).toBe(400)
    expect((await f.post('materialize', { ...command(), format: 'auditorio' })).status).toBe(400)
    expect(f.recebidos).toHaveLength(1)
    const cancel = await f.post('cancel', {
      institutionId: randomUUID(),
      rootScheduleId: randomUUID(),
      scheduleId: randomUUID(),
    })
    expect(cancel.status).toBe(200)
  })
})
