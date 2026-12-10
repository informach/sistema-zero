import { describe, expect, test } from 'bun:test'
import { kidsMayUseBff } from '../src/lib/kids-bff-policy'

// Corte da área dos pais (camada 3, 06/12/2026): o responsável não tem mais sessão no Kids. O
// contexto Kids que chega ao BFF é sempre o da criança (aluno).
const child = {
  kind: 'student',
  sessionId: 'session',
  deviceId: 'device',
  grantId: 'grant',
} as const

describe('permissões Kids na borda local', () => {
  test('aluno estuda e edita o próprio perfil, sem editar irmãos ou abrir compras', () => {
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

describe('a sala online do laboratório (Etapa 6.4) fica fora da sessão da criança', () => {
  test('nenhuma rota do Multiplayer alcança o aluno, como na borda', () => {
    for (const path of [
      '/api/multiplayer/salas',
      '/api/multiplayer/salas/a0000000-0000-4000-8000-0000000000aa/entrada',
      '/api/multiplayer/salas/a0000000-0000-4000-8000-0000000000aa/jogo',
      '/api/multiplayer/salas/a0000000-0000-4000-8000-0000000000aa/fim',
    ])
      for (const method of ['GET', 'POST'])
        expect(kidsMayUseBff(child, path, method, 'child')).toBe(false)
    expect(kidsMayUseBff(child, '/api/multiplayer-extra', 'GET', 'child')).toBe(true)
  })
})

describe('blocos comerciais ficam fora do Kids', () => {
  test.each([
    '/api/commerce',
    '/api/commerce/promotions',
    '/api/commerce/pending',
  ])('%s é recusado para a criança', (path) => {
    for (const method of ['GET', 'POST'])
      expect(kidsMayUseBff(child, path, method, 'child')).toBe(false)
  })
  test('não confunde outro prefixo com uma rota comercial', () => {
    expect(kidsMayUseBff(child, '/api/commerce-extra', 'POST', 'child')).toBe(true)
  })
})

// Lote 17 (Famílias e Escolas, 29/11/2026): a rota dos murais da criança, sem mudar a política.
describe('lote 17: os murais da criança', () => {
  test('GET /api/hub/my-walls: a criança alcança', () => {
    expect(kidsMayUseBff(child, '/api/hub/my-walls', 'GET', 'child')).toBe(true)
  })
})

// C3b (Sistema Zero Escola): os rascunhos da aula em casa do perfil assumido da escola, sem mudar a
// política (o handler ainda exige a sessão do perfil).
describe('C3b: os rascunhos da aula em casa do perfil da escola', () => {
  const base = '/api/aulas/l1/rascunhos/lesson-pinta/b1'
  test('a criança alcança ler, baixar, reservar, confirmar e apagar', () => {
    for (const [path, method] of [
      [base, 'GET'],
      [base, 'DELETE'],
      [`${base}/baixar`, 'GET'],
      [`${base}/reservar`, 'POST'],
      [`${base}/confirmar`, 'POST'],
    ] as const)
      expect(kidsMayUseBff(child, path, method, 'child')).toBe(true)
  })
})

// Revisão do C3b: a entrega do desenho do Pinta em casa do perfil assumido da escola, sem mudar a
// política (o handler ainda exige a sessão do perfil).
describe('revisão do C3b: a entrega do desenho do Pinta em casa do perfil da escola', () => {
  test('a criança alcança o envio', () => {
    expect(kidsMayUseBff(child, '/api/aulas/l1/entregas/pinta/b1', 'POST', 'child')).toBe(true)
  })
})

// D3: a galeria da aula em casa do perfil assumido da escola, sem mudar a política. A criança
// alcança (o responsável não tem mais sessão no Kids desde a camada 3 do corte).
describe('D3: a galeria da aula em casa do perfil da escola', () => {
  const child = {
    kind: 'student',
    sessionId: 'session',
    deviceId: 'device',
    grantId: 'grant',
  } as const
  test('a criança alcança o envio', () => {
    const path = '/api/aulas/l1/entregas/galeria/b1'
    expect(kidsMayUseBff(child, path, 'POST', 'child')).toBe(true)
  })
})
