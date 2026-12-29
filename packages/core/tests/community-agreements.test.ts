import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import {
  COMMUNITY_AGREEMENT,
  CommunityAgreementCommandSchema,
  CommunityAgreementStateSchema,
} from '../src/community-agreements'

test('documento canônico puro corresponde exatamente ao SHA e ao requisito do espaço', () => {
  expect(createHash('sha256').update(COMMUNITY_AGREEMENT.text).digest('hex')).toBe(
    COMMUNITY_AGREEMENT.documentHash,
  )
  expect(COMMUNITY_AGREEMENT.text).toContain('dados de terceiros')
  expect(COMMUNITY_AGREEMENT.text).toContain('prescrição profissional')
  expect(COMMUNITY_AGREEMENT.text).toContain('diagnóstico')
})
test('browser não fornece sujeito/recibo e versão divergente não vira estado aceito', () => {
  const command = {
    operationId: randomUUID(),
    version: COMMUNITY_AGREEMENT.version,
    documentHash: COMMUNITY_AGREEMENT.documentHash,
  }
  expect(
    CommunityAgreementCommandSchema.safeParse({ ...command, accountId: randomUUID() }).success,
  ).toBe(false)
  expect(
    CommunityAgreementStateSchema.safeParse({
      document: COMMUNITY_AGREEMENT,
      receipt: { ...command, version: 'antiga', acceptedAt: new Date().toISOString() },
    }).success,
  ).toBe(false)
})
