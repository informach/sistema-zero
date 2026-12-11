import { expect, test } from 'bun:test'
import {
  HOSTING_EDGE_IDENTITY_HEADERS,
  HostingDecisionRequestSchema,
  HostingDecisionResponseSchema,
} from './hosting-decision'

const author = {
  accountId: '22222222-2222-4222-a222-222222222222',
  profileId: '33333333-3333-4333-a333-333333333333',
  audience: 'kids',
} as const
const edge = { 'x-auth-user-id': author.profileId, 'x-auth-account-id': author.accountId }

test('o pedido leva o autor, a linguagem e só os x-auth-* conhecidos', () => {
  const ok = { purpose: 'host', author, language: 'javascript', edge }
  expect(HostingDecisionRequestSchema.safeParse(ok).success).toBe(true)
  expect(HostingDecisionRequestSchema.safeParse({ ...ok, edge: null }).success).toBe(true)
  // Cabeçalho fora da lista, sem usuário, finalidade ou campo a mais: recusado.
  expect(
    HostingDecisionRequestSchema.safeParse({ ...ok, edge: { ...edge, authorization: 'x' } })
      .success,
  ).toBe(false)
  expect(
    HostingDecisionRequestSchema.safeParse({ ...ok, edge: { 'x-auth-user-role': 'admin' } })
      .success,
  ).toBe(false)
  expect(HostingDecisionRequestSchema.safeParse({ ...ok, purpose: 'spectate' }).success).toBe(false)
  expect(HostingDecisionRequestSchema.safeParse({ ...ok, extra: true }).success).toBe(false)
  expect(
    HostingDecisionRequestSchema.safeParse({ ...ok, author: { ...author, audience: 'school' } })
      .success,
  ).toBe(false)
})

test('participar leva o participante, sem linguagem nem autor', () => {
  const ok = { purpose: 'participate', participant: author, edge }
  expect(HostingDecisionRequestSchema.safeParse(ok).success).toBe(true)
  expect(HostingDecisionRequestSchema.safeParse({ ...ok, edge: null }).success).toBe(true)
  expect(HostingDecisionRequestSchema.safeParse({ ...ok, language: 'javascript' }).success).toBe(
    false,
  )
  expect(
    HostingDecisionRequestSchema.safeParse({ purpose: 'participate', author, edge }).success,
  ).toBe(false)
})

test('a lista de cabeçalhos é só de identidade da borda', () => {
  for (const name of HOSTING_EDGE_IDENTITY_HEADERS) expect(name.startsWith('x-auth-')).toBe(true)
})

test('a resposta é permitida com prazo ou negada com motivo conhecido', () => {
  const allowed = {
    allowed: true,
    accessEnd: '2027-02-01T00:00:00.000Z',
    recheckAt: '2027-01-01T00:00:00.000Z',
    policyVersion: 2,
    rightsEpoch: 0,
  }
  expect(HostingDecisionResponseSchema.safeParse(allowed).success).toBe(true)
  expect(
    HostingDecisionResponseSchema.safeParse({ ...allowed, accessEnd: null, recheckAt: null })
      .success,
  ).toBe(true)
  // O fim e a reconferência são campos distintos e obrigatórios.
  const { accessEnd: _end, ...withoutEnd } = allowed
  expect(HostingDecisionResponseSchema.safeParse(withoutEnd).success).toBe(false)
  expect(HostingDecisionResponseSchema.safeParse({ ...allowed, recheckAt: 'amanhã' }).success).toBe(
    false,
  )
  expect(
    HostingDecisionResponseSchema.safeParse({ allowed: false, reason: 'editor_rights' }).success,
  ).toBe(true)
  expect(HostingDecisionResponseSchema.safeParse({ allowed: false, reason: 'outro' }).success).toBe(
    false,
  )
  // Negado não carrega prazo nem versão: nada para a sala guardar.
  expect(
    HostingDecisionResponseSchema.safeParse({
      allowed: false,
      reason: 'editor_rights',
      recheckAt: null,
    }).success,
  ).toBe(false)
})
