import { describe, expect, test } from 'bun:test'
import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { escolaAccessOf, escolaLinkOf } from '../src/lib/escola-session'

const ESCOLA_A = '11111111-1111-4111-8111-111111111111'
const ESCOLA_B = '22222222-2222-4222-8222-222222222222'
const CLINICA = '33333333-3333-4333-8333-333333333333'

function user(extra: Partial<SessionUser> = {}): SessionUser {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    email: 'renata@escola.test',
    firstName: 'Renata',
    lastName: 'Lima',
    role: 'customer',
    status: 'active',
    app: 'escola',
    institutions: [{ i: ESCOLA_A, k: 'escola', r: 'gestao' }],
    ...extra,
  }
}

describe('o vínculo que o Escola usa', () => {
  test('só os vínculos de equipe com escola contam', () => {
    const links: InstitutionLinkClaim[] = [
      { i: CLINICA, k: 'clinica', r: 'coordenacao' },
      { i: ESCOLA_A, k: 'escola', r: 'aluno', g: 'ef5' },
      { i: ESCOLA_A, k: 'escola', r: 'profissional' },
    ]
    expect(escolaLinkOf(links)).toBeNull()
    expect(escolaLinkOf(undefined)).toBeNull()
    expect(escolaLinkOf([...links, { i: ESCOLA_B, k: 'escola', r: 'professor' }])).toEqual({
      institutionId: ESCOLA_B,
      role: 'professor',
    })
  })

  test('vale o de maior alcance: gestão, depois coordenação, depois professor', () => {
    expect(
      escolaLinkOf([
        { i: ESCOLA_A, k: 'escola', r: 'professor' },
        { i: ESCOLA_B, k: 'escola', r: 'gestao' },
        { i: ESCOLA_A, k: 'escola', r: 'coordenacao' },
      ]),
    ).toEqual({ institutionId: ESCOLA_B, role: 'gestao' })
    // No empate, o primeiro da claim.
    expect(
      escolaLinkOf([
        { i: ESCOLA_A, k: 'escola', r: 'professor' },
        { i: ESCOLA_B, k: 'escola', r: 'professor' },
      ]),
    ).toEqual({ institutionId: ESCOLA_A, role: 'professor' })
  })
})

describe('quem entra no Escola', () => {
  test('sem sessão, o login', () => {
    expect(escolaAccessOf(null)).toEqual({ state: 'anonymous' })
  })

  test('sessão do Escola com vínculo de equipe entra, com a função do vínculo', () => {
    const access = escolaAccessOf(user())
    expect(access.state).toBe('ok')
    if (access.state === 'ok')
      expect(access.link).toEqual({ institutionId: ESCOLA_A, role: 'gestao' })
  })

  test('sessão de outro app é recusada, mesmo com vínculo (Família, Kids, suporte, perfil)', () => {
    const others: Partial<SessionUser>[] = [
      { app: 'familia' },
      { app: 'kids' },
      { app: undefined },
      { act: { sub: 'admin', email: 'suporte@sistemazero.test', mode: 'readonly' } },
      { activeProfile: { accountId: ESCOLA_A, name: 'Theo' } },
    ]
    for (const extra of others) {
      expect(escolaAccessOf(user(extra))).toEqual({
        state: 'denied',
        reason: 'outro-app',
      })
    }
  })

  test('sessão do Escola sem vínculo de equipe com escola é recusada com o motivo', () => {
    const withoutSchool: InstitutionLinkClaim[][] = [
      [],
      [{ i: CLINICA, k: 'clinica', r: 'coordenacao' }],
    ]
    for (const institutions of withoutSchool) {
      expect(escolaAccessOf(user({ institutions }))).toEqual({
        state: 'denied',
        reason: 'sem-vinculo',
      })
    }
  })
})
