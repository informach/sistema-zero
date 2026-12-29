import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LegacyFamilyBridgeRequest } from '@sistemazero/core/family-identity'
import { legacyFamilyBridgeRoutes } from '../../auth/src/interfaces/http/routes/family-authority.routes'
import { createScholarshipFamilyDirectoryHttpGateway } from '../src/infrastructure/gateways/scholarship-family-directory-http.gateway'

const token = 'ponte-familiar-token'

/** Rota real do Auth (D3); só o repositório da ponte é dublê. Prova o fio entre os dois serviços. */
function directory(read: (request: LegacyFamilyBridgeRequest) => unknown, clientToken = token) {
  const auth = legacyFamilyBridgeRoutes({
    bridge: { read: async (request) => read(request) as never },
    internalToken: token,
  })
  return createScholarshipFamilyDirectoryHttpGateway({
    baseUrl: 'http://auth.test/',
    internalToken: clientToken,
    fetchImpl: (input, init) => auth.handle(new Request(String(input), init)),
  })
}

const record = (profileId: string, familyId = randomUUID()) => ({
  profileId,
  found: true,
  status: 'active',
  custody: 'family_account',
  familyId,
  familyPrincipalUserId: randomUUID(),
  legacyAccountUserId: null,
  backfill: 'already_canonical',
})

describe('P1-09: cliente da ponte perfil → família contra a rota real do Auth', () => {
  test('pede só os perfis indicados e devolve um registro por perfil', async () => {
    const profileIds = [randomUUID(), randomUUID()]
    const asked: LegacyFamilyBridgeRequest[] = []
    const familyId = randomUUID()
    const records = await directory((request) => {
      asked.push(request)
      return { records: request.profileIds.map((id) => record(id, familyId)) }
    }).resolve(profileIds)
    expect(asked).toEqual([{ profileIds }])
    expect(records.map((item) => [item.profileId, item.familyId])).toEqual(
      profileIds.map((id) => [id, familyId]),
    )
  })

  test('token errado, resposta de outro perfil, faltando perfil ou fora do contrato: falha fechada', async () => {
    const profileId = randomUUID()
    const failures = [
      directory(() => ({ records: [record(profileId)] }), 'outro-token'),
      directory(() => ({ records: [record(randomUUID())] })),
      directory(() => ({ records: [record(profileId), record(profileId)] })),
      directory(() => ({ records: [{ ...record(profileId), custody: 'qualquer' }] })),
      directory(() => {
        throw new Error('banco do Auth fora')
      }),
    ]
    for (const client of failures)
      expect(
        await client.resolve([profileId]).then(
          () => 'resolveu',
          () => 'falhou',
        ),
      ).toBe('falhou')
  })
})
