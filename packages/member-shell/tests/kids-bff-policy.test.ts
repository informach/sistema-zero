import { describe, expect, test } from 'bun:test'
import { kidsMayUseBff } from '../src/lib/kids-bff-policy'

describe('permissões Kids na borda local', () => {
  test('responsável gerencia a família, mas não estuda nem usa a IA de um aluno', () => {
    const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
    for (const path of [
      '/api/parents/children-stats',
      '/api/profiles',
      '/api/payments/my',
      '/api/helpdesk/portal/tickets',
    ])
      expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(true)
    for (const path of [
      '/api/pensa/ai/chat',
      '/api/studio/zappy/ask',
      '/api/members/room',
      '/api/creations/pinta/id/upload',
    ])
      expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(false)
  })
  test('responsável faz os cursos para pais pelos endereços da aula', () => {
    const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
    for (const path of [
      '/api/members/courses',
      '/api/members/lessons/l1/complete',
      '/api/members/lessons/l1/section-help',
      '/api/members/teacher-threads/t1/read',
      '/api/cursos/curso/aulas/l1/anexos/a1',
    ])
      expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(true)
    expect(kidsMayUseBff(parent, '/api/members/gamification/me', 'GET', 'parent')).toBe(false)
  })
  test('aluno estuda e edita o próprio perfil, sem editar irmãos ou abrir compras', () => {
    const child = {
      kind: 'student',
      sessionId: 'session',
      deviceId: 'device',
      grantId: 'grant',
    } as const
    expect(kidsMayUseBff(child, '/api/profiles/child', 'PATCH', 'child')).toBe(true)
    expect(kidsMayUseBff(child, '/api/profiles/sibling', 'PATCH', 'child')).toBe(false)
    expect(kidsMayUseBff(child, '/api/profiles', 'POST', 'child')).toBe(false)
    for (const path of [
      '/api/parents/children-stats',
      '/api/payments/my',
      '/api/helpdesk/portal/tickets',
    ])
      expect(kidsMayUseBff(child, path, 'GET', 'child')).toBe(false)
    expect(kidsMayUseBff(child, '/api/creations/pinta/id/upload', 'POST', 'child')).toBe(true)
  })
})

describe('blocos comerciais na área dos pais', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test.each([
    '/api/commerce',
    '/api/commerce/promotions',
    '/api/commerce/pending',
  ])('%s exige sessão do responsável', (path) => {
    for (const method of ['GET', 'POST']) {
      expect(kidsMayUseBff(parent, path, method, 'parent')).toBe(true)
      expect(kidsMayUseBff(child, path, method, 'child')).toBe(false)
    }
  })
  test('não confunde outro prefixo com uma rota comercial', () => {
    expect(kidsMayUseBff(parent, '/api/commerce-extra', 'POST', 'parent')).toBe(false)
  })
})

// Lote 17 (Famílias e Escolas, 29/11/2026): a rota dos murais da criança, sem mudar a política.
describe('lote 17: os murais da criança', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test('GET /api/hub/my-walls: a criança alcança, o responsável não', () => {
    expect(kidsMayUseBff(child, '/api/hub/my-walls', 'GET', 'child')).toBe(true)
    expect(kidsMayUseBff(parent, '/api/hub/my-walls', 'GET', 'parent')).toBe(false)
  })
})

// C3b (Sistema Zero Escola): os rascunhos da aula em casa do perfil assumido da escola, sem mudar a
// política. A criança alcança; o responsável não (o handler ainda exige a sessão do perfil).
describe('C3b: os rascunhos da aula em casa do perfil da escola', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  const base = '/api/aulas/l1/rascunhos/lesson-pinta/b1'
  test('a criança alcança ler, baixar, reservar, confirmar e apagar; o responsável não', () => {
    for (const [path, method] of [
      [base, 'GET'],
      [base, 'DELETE'],
      [`${base}/baixar`, 'GET'],
      [`${base}/reservar`, 'POST'],
      [`${base}/confirmar`, 'POST'],
    ] as const) {
      expect(kidsMayUseBff(child, path, method, 'child')).toBe(true)
      expect(kidsMayUseBff(parent, path, method, 'parent')).toBe(false)
    }
  })
})

// Revisão do C3b: a entrega do desenho do Pinta em casa do perfil assumido da escola, sem mudar a
// política. A criança alcança; o responsável não (o handler ainda exige a sessão do perfil).
describe('revisão do C3b: a entrega do desenho do Pinta em casa do perfil da escola', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test('a criança alcança o envio; o responsável não', () => {
    const path = '/api/aulas/l1/entregas/pinta/b1'
    expect(kidsMayUseBff(child, path, 'POST', 'child')).toBe(true)
    expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(false)
  })
})

// D3: a galeria da aula em casa do perfil assumido da escola, sem mudar a política. A criança
// alcança; o responsável não (o handler ainda exige a sessão do perfil).
describe('D3: a galeria da aula em casa do perfil da escola', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test('a criança alcança o envio; o responsável não', () => {
    const path = '/api/aulas/l1/entregas/galeria/b1'
    expect(kidsMayUseBff(child, path, 'POST', 'child')).toBe(true)
    expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(false)
  })
})
