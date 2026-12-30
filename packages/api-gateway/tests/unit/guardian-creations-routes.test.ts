import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// Criações na área do responsável (16/12/2026): o responsável lista, baixa e manda arquivos pela
// sessão dele; a criança lê os arquivos que esperam e confirma; o crachá da escola não alcança nada.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const DROP = '22222222-2222-4222-8222-222222222222'
const BASE = `/members/parents/children/${ID}/creations`
type Claim = Parameters<typeof kidsMayAccess>[0]
const student = { kind: 'student' } as Claim
const support = { kind: 'support' } as Claim
const school = { kind: 'school' } as Claim
const reference = registry.resolve(
  'GET',
  `/members/parents/children/${ID}/lesson-drawings`,
  'v1',
)?.route

test('as rotas do responsável: JWT ativo, token interno, corpo pequeno só no envio', () => {
  for (const [method, path, id] of [
    ['GET', `${BASE}/pinta`, 'members-guardian-creations'],
    ['GET', `${BASE}/molda/casa-1/download`, 'members-guardian-creation-download'],
    ['GET', `${BASE}/pinta/drops`, 'members-guardian-creation-drops-get'],
    ['POST', `${BASE}/pinta/drops`, 'members-guardian-creation-drops-post'],
    ['DELETE', `${BASE}/pinta/drops/${DROP}`, 'members-guardian-creation-drop-delete'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id]).toEqual([method, path, id])
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.transforms).toEqual(reference?.transforms)
  }
  expect(
    registry.resolve('POST', `${BASE}/pinta/drops`, 'v1')?.route.maxBodyBytes,
  ).toBeLessThanOrEqual(64 * 1024)
  expect(registry.resolve('PUT', `${BASE}/pinta`, 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', `${BASE}/pinta/casa`, 'v1')).toBeUndefined()
})

test('a criança, o suporte e o crachá nunca alcançam as rotas do responsável', () => {
  for (const [path, method] of [
    [`${BASE}/pinta`, 'GET'],
    [`${BASE}/pinta/x/download`, 'GET'],
    [`${BASE}/pinta/drops`, 'POST'],
    [`${BASE}/pinta/drops/${DROP}`, 'DELETE'],
  ] as const)
    for (const claim of [student, support, school])
      expect(kidsMayAccess(claim, path, method, ID)).toBe(false)
})

test('o lado da criança: a criança lê e confirma; o suporte só lê; o crachá nada', () => {
  const list = '/members/creation-drops'
  const ack = `/members/creation-drops/${DROP}/ack`
  expect(registry.resolve('GET', list, 'v1')?.route.id).toBe('members-creation-drops-get')
  expect(registry.resolve('POST', ack, 'v1')?.route.id).toBe('members-creation-drop-ack')
  expect(registry.resolve('GET', list, 'v1')?.route.transforms).toEqual(reference?.transforms)
  expect(kidsMayAccess(student, list, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, ack, 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, ack, 'POST', ID)).toBe(false)
  expect(kidsMayAccess(school, list, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(school, ack, 'POST', ID)).toBe(false)
})

test('os jogos do Estúdio (18/12/2026): o responsável pela sessão dele, a criança só as marcas', () => {
  const games = `/members/parents/children/${ID}/studio-games`
  for (const [method, path, id] of [
    ['GET', games, 'members-guardian-studio-games'],
    ['POST', `${games}/praia/remove`, 'members-guardian-studio-game-remove'],
    ['POST', `${games}/praia/restore`, 'members-guardian-studio-game-restore'],
    ['PUT', `${games}/nave/name`, 'members-guardian-studio-game-name'],
    ['DELETE', `${games}/nave/name`, 'members-guardian-studio-game-name'],
    ['GET', '/members/studio-game-marks', 'members-studio-game-marks-get'],
    ['POST', '/members/studio-game-marks/removed', 'members-studio-game-marks-removed'],
    ['POST', `/members/studio-game-marks/${DROP}/resolve`, 'members-studio-game-mark-resolve'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id]).toEqual([method, path, id])
    expect(route?.transforms).toEqual(reference?.transforms)
    expect(route?.authorize?.roles).toBeUndefined()
  }
  for (const claim of [student, support, school]) {
    expect(kidsMayAccess(claim, games, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${games}/praia/remove`, 'POST', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${games}/praia/restore`, 'POST', ID)).toBe(false)
  }
  expect(kidsMayAccess(student, '/members/studio-game-marks', 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, '/members/studio-game-marks/removed', 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, '/members/studio-game-marks/removed', 'POST', ID)).toBe(false)
  expect(kidsMayAccess(school, '/members/studio-game-marks', 'GET', ID)).toBe(false)
})

test('os desenhos do Pinta (19/12/2026): o responsável pela sessão dele, a criança só as marcas', () => {
  const drawings = `/members/parents/children/${ID}/pinta-drawings`
  for (const [method, path, id] of [
    ['GET', drawings, 'members-guardian-pinta-drawings'],
    ['POST', `${drawings}/d1/remove`, 'members-guardian-pinta-drawing-remove'],
    ['POST', `${drawings}/d1/restore`, 'members-guardian-pinta-drawing-restore'],
    ['PUT', `${drawings}/d1/name`, 'members-guardian-pinta-drawing-name'],
    ['DELETE', `${drawings}/d1/name`, 'members-guardian-pinta-drawing-name'],
    ['GET', '/members/pinta-drawing-marks', 'members-pinta-drawing-marks-get'],
    ['POST', '/members/pinta-drawing-marks/removed', 'members-pinta-drawing-marks-removed'],
    ['POST', `/members/pinta-drawing-marks/${DROP}/resolve`, 'members-pinta-drawing-mark-resolve'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id]).toEqual([method, path, id])
    expect(route?.transforms).toEqual(reference?.transforms)
    expect(route?.authorize?.roles).toBeUndefined()
  }
  for (const claim of [student, support, school]) {
    expect(kidsMayAccess(claim, drawings, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${drawings}/d1/remove`, 'POST', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${drawings}/d1/restore`, 'POST', ID)).toBe(false)
  }
  expect(kidsMayAccess(student, '/members/pinta-drawing-marks', 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, '/members/pinta-drawing-marks/removed', 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, '/members/pinta-drawing-marks/removed', 'POST', ID)).toBe(false)
  expect(kidsMayAccess(school, '/members/pinta-drawing-marks', 'GET', ID)).toBe(false)
})

test('os modelos do Molda e as ideias do Pensa (19/12/2026): o responsável pela sessão dele, a criança só as marcas', () => {
  const models = `/members/parents/children/${ID}/molda-models`
  const songs = `/members/parents/children/${ID}/sonora-songs`
  const ideas = `/members/parents/children/${ID}/pensa-ideas`
  for (const [method, path, id] of [
    ['GET', models, 'members-guardian-molda-models'],
    ['GET', songs, 'members-guardian-sonora-songs'],
    ['POST', `${models}/m1/remove`, 'members-guardian-molda-model-remove'],
    ['POST', `${models}/m1/restore`, 'members-guardian-molda-model-restore'],
    ['POST', `${songs}/m1/remove`, 'members-guardian-sonora-song-remove'],
    ['POST', `${songs}/m1/restore`, 'members-guardian-sonora-song-restore'],
    ['PUT', `${models}/m1/name`, 'members-guardian-molda-model-name'],
    ['PUT', `${songs}/m1/name`, 'members-guardian-sonora-song-name'],
    ['DELETE', `${models}/m1/name`, 'members-guardian-molda-model-name'],
    ['DELETE', `${songs}/m1/name`, 'members-guardian-sonora-song-name'],
    ['GET', ideas, 'members-guardian-pensa-ideas'],
    ['POST', `${ideas}/${DROP}/remove`, 'members-guardian-pensa-idea-remove'],
    ['POST', `${ideas}/${DROP}/restore`, 'members-guardian-pensa-idea-restore'],
    ['PUT', `${ideas}/${DROP}/name`, 'members-guardian-pensa-idea-name'],
    ['DELETE', `${ideas}/${DROP}/name`, 'members-guardian-pensa-idea-name'],
    ['GET', `${ideas}/${DROP}/download`, 'members-guardian-pensa-idea-download'],
    ['GET', '/members/molda-model-marks', 'members-molda-model-marks-get'],
    ['POST', '/members/molda-model-marks/removed', 'members-molda-model-marks-removed'],
    ['POST', `/members/molda-model-marks/${DROP}/resolve`, 'members-molda-model-mark-resolve'],
    ['GET', '/members/sonora-song-marks', 'members-sonora-song-marks-get'],
    ['POST', '/members/sonora-song-marks/removed', 'members-sonora-song-marks-removed'],
    ['POST', `/members/sonora-song-marks/${DROP}/resolve`, 'members-sonora-song-mark-resolve'],
    ['GET', '/members/pensa-idea-marks', 'members-pensa-idea-marks-get'],
    ['POST', '/members/pensa-idea-marks/removed', 'members-pensa-idea-marks-removed'],
    ['POST', `/members/pensa-idea-marks/${DROP}/resolve`, 'members-pensa-idea-mark-resolve'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id]).toEqual([method, path, id])
    expect(route?.transforms).toEqual(reference?.transforms)
    expect(route?.authorize?.roles).toBeUndefined()
  }
  for (const claim of [student, support, school]) {
    expect(kidsMayAccess(claim, models, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(claim, songs, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${ideas}/${DROP}/download`, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${ideas}/${DROP}/remove`, 'POST', ID)).toBe(false)
    expect(kidsMayAccess(claim, `${ideas}/${DROP}/restore`, 'POST', ID)).toBe(false)
  }
  for (const marks of [
    '/members/molda-model-marks',
    '/members/sonora-song-marks',
    '/members/pensa-idea-marks',
  ]) {
    expect(kidsMayAccess(student, marks, 'GET', ID)).toBe(true)
    expect(kidsMayAccess(student, `${marks}/removed`, 'POST', ID)).toBe(true)
    expect(kidsMayAccess(support, `${marks}/removed`, 'POST', ID)).toBe(false)
    expect(kidsMayAccess(school, marks, 'GET', ID)).toBe(false)
  }
})
