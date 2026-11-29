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

// Lote 14 (Famílias e Escolas, 29/11/2026): a inscrição pelo código é só do responsável.
describe('lote 14: a inscrição pelo código na área dos pais', () => {
  const parent = { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } as const
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test.each([
    '/api/codigo/conta',
    '/api/codigo/inscricoes',
    '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001',
    '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001/crianca',
    '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001/encerrar',
    '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001/plano-existente',
    // Lote 16: o aceite do plano de cortesia.
    '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001/cortesia',
  ])('%s: o responsável alcança, a criança não', (path) => {
    for (const method of ['GET', 'POST']) {
      expect(kidsMayUseBff(parent, path, method, 'parent')).toBe(true)
      expect(kidsMayUseBff(child, path, method, 'child')).toBe(false)
    }
  })
})

// Lote 17 (Famílias e Escolas, 29/11/2026): as duas rotas novas do BFF, sem mudar a política.
describe('lote 17: os murais da criança e a autorização do mural na área dos pais', () => {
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
  test('POST /api/codigo/inscricoes/:id/mural: o responsável alcança, a criança não', () => {
    const path = '/api/codigo/inscricoes/50000000-0000-4000-8000-000000000001/mural'
    expect(kidsMayUseBff(parent, path, 'POST', 'parent')).toBe(true)
    expect(kidsMayUseBff(child, path, 'POST', 'child')).toBe(false)
  })
})
