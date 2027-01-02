import { expect, test } from 'bun:test'
import { configSchema, tools } from '../src/course-tools'
import {
  type Answer,
  applyActivity,
  type CrisisCommand,
  crisisCommand,
  emptyCrisis,
  reminderAt,
  updateCrisis,
} from '../src/course-tools/crises'

const at = Date.parse('2027-01-02T22:01:00Z')
const child = crypto.randomUUID()
const base = { action: 'crisis', child, revision: null } as const
test('o catálogo aceita uma, três ou seis ferramentas, sem mudar uma configuração vazia', () => {
  for (const count of [0, 1, 3, 6]) {
    const enabled = tools
      .slice(-count)
      .map((t) => t.id)
      .slice(0, count)
    expect(
      configSchema().parse({
        title: 'Curso',
        enabled,
        release: Object.fromEntries(enabled.map((k) => [k, null])),
      }).enabled,
    ).toHaveLength(count)
  }
})
test('não aceita gravar o diário com acesso só ao Agora', () => {
  const cmd = { ...base, tool: 'agora', edit: { op: 'delete', id: crypto.randomUUID() } }
  expect(crisisCommand.safeParse(cmd).success).toBe(false)
  expect(crisisCommand.safeParse({ ...cmd, tool: 'diario' }).success).toBe(true)
})
test('a edição comum do diário protege o registro importado contra novas respostas', () => {
  const activity: Answer = {
    kind: 'firstEntry',
    date: '2027-01-01',
    time: '12:00',
    before: ['dor'],
    action: ['chao'],
    after: ['nada'],
  } as const
  const state = applyActivity(emptyCrisis(at), 'lesson', activity)
  const entry = state.entries[0]!
  const edit: CrisisCommand = {
    ...base,
    tool: 'diario',
    edit: { op: 'save', entry: { ...entry, note: 'Na escola' } },
  }
  const changed = updateCrisis(state, crisisCommand.parse(edit), at)
  expect(changed.firstEntry?.protected).toBe(true)
  expect(() => updateCrisis(changed, edit, at)).toThrow()
  const deleted = updateCrisis(
    changed,
    { ...edit, revision: changed.revision, edit: { op: 'delete', id: entry.id } },
    at,
  )
  expect(deleted.entries).toHaveLength(0)
  expect(deleted.firstEntry?.protected).toBe(true)
})
test('a confirmação encerra o relógio e mantém a montagem recente', () => {
  const assembly = { mode: 'stop', now: 'blocos', next: 'banho', minutes: 5, stop: 0 }
  const cmd = { ...base, tool: 'agora' }
  const start = updateCrisis(
    emptyCrisis(at),
    crisisCommand.parse({ ...cmd, edit: { op: 'start', assembly } }),
    at,
  )
  const closed = updateCrisis(
    start,
    crisisCommand.parse({ ...cmd, revision: start.revision, edit: { op: 'close' } }),
    at + 301000,
  )
  expect(closed.routine?.deadline).toBeUndefined()
  expect(closed.routine?.current).toBeUndefined()
  expect(closed.routine?.recent).toEqual(start.routine?.recent)
})
test('lembretes no horário de Brasília', () => {
  expect(reminderAt('evening', at).toISOString()).toBe('2027-01-03T23:00:00.000Z')
  expect(reminderAt('evening', at - 60000).toISOString()).toBe('2027-01-02T23:00:00.000Z')
  expect(reminderAt('trial', at).toISOString()).toBe('2027-01-16T12:00:00.000Z')
  expect(reminderAt('appointment', at).toISOString()).toBe('2027-01-03T12:00:00.000Z')
})
