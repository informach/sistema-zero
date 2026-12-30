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

describe('MP-45: a sala de jogo da criança, só as rotas que ela usa', () => {
  const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
  const REQ = 'b0000000-0000-4000-8000-0000000000bb'
  const allowed: readonly (readonly [string, string])[] = [
    ['POST', '/api/multiplayer/salas'],
    ['POST', `/api/multiplayer/salas/${ROOM}/entrada`],
    ['GET', `/api/multiplayer/salas/${ROOM}/jogo`],
    ['POST', `/api/multiplayer/salas/${ROOM}/fim`],
    ['POST', `/api/multiplayer/salas/${ROOM}/convite`],
    ['GET', `/api/multiplayer/salas/${ROOM}/pedidos`],
    ['POST', `/api/multiplayer/salas/${ROOM}/pedidos/${REQ}/aprovar`],
    ['POST', `/api/multiplayer/salas/${ROOM}/pedidos/${REQ}/recusar`],
    ['GET', `/api/multiplayer/salas/${ROOM}/participantes`],
    ['POST', `/api/multiplayer/salas/${ROOM}/participantes/${REQ}/expulsar`],
    ['GET', `/api/multiplayer/salas/${ROOM}/lugares`],
    // MP-63: como a sala acabou (a tela de fim). Sem ela, a criança ouvia "quem abriu encerrou"
    // quando a equipe, o responsável ou a saída do jogo do Mural fechava a sala (ensaio do Mural).
    ['GET', `/api/multiplayer/salas/${ROOM}/como-acabou`],
    ['POST', `/api/multiplayer/salas/${ROOM}/denuncia`],
    ['POST', `/api/multiplayer/salas/${ROOM}/ambiente-python`],
    ['POST', `/api/multiplayer/salas/${ROOM}/jogo-pro`],
    ['POST', '/api/multiplayer/convites/consulta'],
    ['POST', '/api/multiplayer/convites/pedido'],
    ['GET', `/api/multiplayer/pedidos/${REQ}`],
    ['POST', `/api/multiplayer/pedidos/${REQ}/cancelar`],
  ]
  test('a criança (aluno) alcança cada uma com o método dela', () => {
    for (const [method, path] of allowed)
      expect({ path, method, ok: kidsMayUseBff(child, path, method, 'child') }).toEqual({
        path,
        method,
        ok: true,
      })
  })
  test('as rotas do responsável, o método trocado e o caminho estranho ficam de fora', () => {
    for (const [method, path] of [
      ['GET', '/api/multiplayer/responsavel/convidados'],
      ['POST', '/api/multiplayer/responsavel/convidados'],
      ['GET', `/api/multiplayer/responsavel/criancas/${ROOM}/pedidos`],
      ['POST', `/api/multiplayer/responsavel/pedidos/${REQ}/aprovar`],
      ['GET', '/api/multiplayer/salas'],
      ['POST', `/api/multiplayer/salas/${ROOM}/jogo`],
      ['GET', `/api/multiplayer/salas/${ROOM}/entrada`],
      ['POST', `/api/multiplayer/salas/${ROOM}/lugares`],
      ['POST', `/api/multiplayer/salas/${ROOM}/como-acabou`],
      ['GET', `/api/multiplayer/pedidos/${REQ}/cancelar`],
      ['POST', `/api/multiplayer/salas/${ROOM}/pedidos/${REQ}/aprovar-tudo`],
      ['POST', '/api/multiplayer/salas/nao-e-uuid/entrada'],
      ['POST', `/api/multiplayer/salas/${ROOM}/%2e%2e/fim`],
      ['GET', '/api/multiplayer/outra-coisa'],
    ] as const)
      expect({ path, method, ok: kidsMayUseBff(child, path, method, 'child') }).toEqual({
        path,
        method,
        ok: false,
      })
    expect(kidsMayUseBff(child, '/api/multiplayer-extra', 'GET', 'child')).toBe(true)
  })
  test('MP-46: as rotas do convidado não dependem da sessão da criança (cookie próprio)', () => {
    expect(kidsMayUseBff(child, '/api/convidado/sessao', 'POST', 'child')).toBe(true)
    expect(kidsMayUseBff(child, `/api/convidado/salas/${ROOM}/jogo`, 'GET', 'child')).toBe(true)
  })
  test('o suporte na área da criança não abre nem lê nada da sala', () => {
    const support = { kind: 'support', sessionId: 'session' } as const
    for (const [method, path] of allowed)
      expect(kidsMayUseBff(support, path, method, 'child')).toBe(false)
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
