import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { AccessVerdict } from '@sistemazero/member-shell/server/session'
import {
  type EscolaSessionReader,
  escolaAccessOf,
  escolaLinkOf,
  readEscolaAccessFrom,
  sectionGate,
} from '../src/lib/escola-session'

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

/**
 * O portão lê a sessão pela verificação ESTRITA (assinatura e validade). O `getSession` do
 * member-shell aceitava o token vencido e o portão decidia pelas claims velhas quando o proxy não
 * conseguia renovar.
 */
describe('o portão confere o access de verdade', () => {
  function reader(verdict: AccessVerdict, cookies = { access: 'access', refresh: 'refresh' }) {
    const verified: string[] = []
    const session: EscolaSessionReader = {
      getAccessToken: async () => cookies.access || null,
      getRefreshToken: async () => cookies.refresh || null,
      verifyAccessTokenLocally: async (token) => {
        verified.push(token)
        return verdict
      },
    }
    return { session, verified }
  }

  test('access vencido (renovação fora do ar) não entra nem vai ao login: acesso não confirmado', async () => {
    const { session, verified } = reader({ ok: false, expired: true })
    const access = await readEscolaAccessFrom(session)
    expect(access).toEqual({ state: 'unavailable' })
    expect(verified).toEqual(['access'])
    expect(sectionGate(access, 'turmas')).toEqual({ kind: 'blocked' })
  })

  test('access que não confere é como não ter sessão; sem cookies nem confere', async () => {
    expect(await readEscolaAccessFrom(reader({ ok: false, expired: false }).session)).toEqual({
      state: 'anonymous',
    })
    for (const cookies of [
      { access: '', refresh: 'refresh' },
      { access: 'access', refresh: '' },
    ]) {
      const { session, verified } = reader({ ok: true, user: user() }, cookies)
      expect(await readEscolaAccessFrom(session)).toEqual({ state: 'anonymous' })
      expect(verified).toEqual([])
    }
  })

  test('access válido decide pela régua do Escola', async () => {
    const ok = await readEscolaAccessFrom(reader({ ok: true, user: user() }).session)
    expect(ok.state).toBe('ok')
    const other = await readEscolaAccessFrom(
      reader({ ok: true, user: user({ app: 'familia' }) }).session,
    )
    expect(other).toEqual({ state: 'denied', reason: 'outro-app' })
  })

  test('o servidor do Escola lê a sessão pela régua estrita, nunca pelo getSession', () => {
    const server = readFileSync(new URL('../src/server/escola.ts', import.meta.url), 'utf8')
    expect(server).toContain('readEscolaAccessFrom(shell.session)')
    expect(server.includes('getSession')).toBe(false)
  })
})
