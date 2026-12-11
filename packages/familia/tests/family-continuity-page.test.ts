import { expect, test } from 'bun:test'
import { readFamilyContinuityPage } from '../src/server/family-continuity-page'

test('página de continuidade distingue ausência de titularidade de indisponibilidade e nunca adota outro titular', async () => {
  const id = crypto.randomUUID(),
    profileId = crypto.randomUUID(),
    now = Date.now()
  const directory = {
    items: [],
    nextCursor: null,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1000).toISOString(),
  }
  const calls: string[] = []
  const read =
    (own: unknown, status = 200) =>
    async (path: string) => {
      calls.push(path)
      return path.includes('/directory') ? { status: 200, body: directory } : { status, body: own }
    }
  const missing = await readFamilyContinuityPage(id, read({ ownership: null }), () => now)
  expect(missing.ownershipUnavailable).toBe(false)
  expect(missing.ownership).toBeNull()
  expect(missing.directory).toEqual(directory)
  for (const reply of [
    {
      ownership: {
        userId: crypto.randomUUID(),
        profileId,
        version: 1,
        confirmedAt: new Date(now).toISOString(),
      },
    },
    {
      ownership: {
        userId: id,
        profileId,
        version: 1,
        confirmedAt: new Date(now + 1).toISOString(),
      },
    },
    { ownership: null, actorId: id },
  ]) {
    const result = await readFamilyContinuityPage(id, read(reply), () => now)
    expect(result.ownershipUnavailable).toBe(true)
    expect(result.ownership).toBeNull()
    expect(result.preferences).toBeNull()
  }
  expect(calls.some((path) => path.includes('/profiles/'))).toBe(false)
  const unavailable = await readFamilyContinuityPage(id, read({ ownership: null }, 503), () => now)
  expect(unavailable.ownershipUnavailable).toBe(true)
})
test('página correlaciona o mesmo perfil e não renova o diretório enquanto espera preferências', async () => {
  const userId = crypto.randomUUID(),
    profileId = crypto.randomUUID(),
    start = Date.now()
  let now = start,
    delay = false,
    wrongProfile = false
  const ownership = {
    userId,
    profileId,
    version: 1,
    confirmedAt: new Date(start - 1000).toISOString(),
  }
  const directory = {
    items: [],
    nextCursor: null,
    checkedAt: new Date(start).toISOString(),
    validUntil: new Date(start + 1000).toISOString(),
  }
  const read = async (path: string) => {
    if (path.endsWith('/own')) return { status: 200, body: { ownership } }
    if (path.includes('/directory')) return { status: 200, body: directory }
    if (delay) now += 1500
    return {
      status: 200,
      body: {
        ownership: { ...ownership, profileId: wrongProfile ? crypto.randomUUID() : profileId },
        label: 'Meu perfil',
        stage: 'adult_dependent',
        dependentUntil: new Date(start + 86400000).toISOString(),
        guardians: [],
        nextCursor: null,
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 1000).toISOString(),
      },
    }
  }
  const current = await readFamilyContinuityPage(userId, read, () => now)
  expect(current.preferences?.ownership).toEqual(ownership)
  expect(current.directory).toEqual(directory)
  delay = true
  const delayed = await readFamilyContinuityPage(userId, read, () => now)
  expect(delayed.preferences?.ownership).toEqual(ownership)
  expect(delayed.directory).toBeNull()
  wrongProfile = true
  expect((await readFamilyContinuityPage(userId, read, () => now)).preferences).toBeNull()
})
