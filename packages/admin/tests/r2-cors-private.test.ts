import { expect, test } from 'bun:test'
import {
  DOWNLOAD_RULE,
  mergePrivateCorsRules,
  privateCorsRulesMatch,
} from '../scripts/r2-cors-private-lib'

test('atualização privada mantém a origem já usada pelo Admin para ler e acrescenta o checksum ao envio', () => {
  const upload = {
    ID: 'admin-direct-upload',
    AllowedOrigins: ['https://admin.example'],
    AllowedMethods: ['PUT', 'GET'],
    AllowedHeaders: ['content-type'],
  }
  const download = {
    ...DOWNLOAD_RULE,
    AllowedOrigins: [...(DOWNLOAD_RULE.AllowedOrigins ?? []), 'https://admin.example'],
    ExposeHeaders: ['x-existing'],
  }
  const foreign = {
    ID: 'outro',
    AllowedMethods: ['POST'],
    AllowedOrigins: ['https://outro.example'],
  }
  const merged = mergePrivateCorsRules([upload, download, foreign])
  expect(merged.find((r) => r.ID === 'community-direct-download')?.AllowedOrigins).toContain(
    'https://admin.example',
  )
  expect(merged.find((r) => r.ID === 'community-direct-download')?.ExposeHeaders).toContain(
    'x-existing',
  )
  expect(merged.find((r) => r.ID === 'admin-direct-upload')?.AllowedHeaders).toContain(
    'x-amz-checksum-sha256',
  )
  expect(merged.find((r) => r.ID === 'admin-direct-upload')?.AllowedMethods).toEqual(['PUT', 'GET'])
  expect(merged.find((r) => r.ID === 'outro')).toEqual(foreign)
  expect(mergePrivateCorsRules(merged)).toEqual(merged)
})

test('a confirmação verifica o checksum e as origens completas mesmo com a resposta reordenada', () => {
  const expected = mergePrivateCorsRules([
    {
      ID: 'admin-direct-upload',
      AllowedOrigins: ['https://admin.example'],
      AllowedMethods: ['PUT'],
      AllowedHeaders: ['content-type'],
    },
  ])
  const reordered = expected
    .map((rule) => ({ ...rule, AllowedOrigins: [...(rule.AllowedOrigins ?? [])].reverse() }))
    .reverse()
  expect(privateCorsRulesMatch(reordered, expected)).toBe(true)
  const missing = expected.map((rule) =>
    rule.ID === 'admin-direct-upload' ? { ...rule, AllowedHeaders: ['content-type'] } : rule,
  )
  expect(privateCorsRulesMatch(missing, expected)).toBe(false)
})
