import { expect, test } from 'bun:test'
import type { CORSRule } from '@aws-sdk/client-s3'
import { mergeUgcUploadRules } from '../scripts/r2-cors-ugc-lib'

const familia = 'https://community-staging-66f2.up.railway.app'
const escola = 'https://escola-staging.up.railway.app'

test('o envio numerado aceita o checksum assinado e conserva a configuração anterior', () => {
  const upload: CORSRule = {
    ID: 'dev-and-staging',
    AllowedOrigins: [familia],
    AllowedMethods: ['GET', 'PUT', 'HEAD'],
    AllowedHeaders: ['Content-Type', 'if-none-match', 'x-existing'],
    ExposeHeaders: ['ETag'],
    MaxAgeSeconds: 120,
  }
  const admin: CORSRule = {
    ID: 'admin-read',
    AllowedOrigins: ['https://admin.example'],
    AllowedMethods: ['GET', 'HEAD'],
  }
  const foreign: CORSRule = {
    ID: 'foreign-upload',
    AllowedOrigins: ['https://other.example'],
    AllowedMethods: ['PUT'],
    AllowedHeaders: ['x-private'],
  }
  const current = [upload, admin, foreign]
  const updated = mergeUgcUploadRules(current, [familia, escola])
  expect(updated[0]).toEqual({
    ...upload,
    AllowedHeaders: ['Content-Type', 'if-none-match', 'x-existing', 'x-amz-checksum-sha256'],
  })
  expect(updated[1]).toEqual(admin)
  expect(updated[2]).toEqual(foreign)
  expect(updated[3]?.AllowedOrigins).toEqual([escola])
  expect(updated[3]?.AllowedMethods).toEqual(['GET', 'PUT', 'HEAD'])
  expect(updated[3]?.AllowedHeaders).toContain('x-amz-checksum-sha256')
  expect(upload.AllowedHeaders).toEqual(['Content-Type', 'if-none-match', 'x-existing'])
  expect(mergeUgcUploadRules(updated, [familia, escola])).toEqual(updated)
})

test('não duplica cabeçalhos equivalentes ou curinga nem recria a regra gerenciada', () => {
  for (const header of ['X-Amz-Checksum-Sha256', '*']) {
    const current: CORSRule[] = [
      {
        ID: 'learner-creations-upload',
        AllowedOrigins: [familia],
        AllowedMethods: ['GET', 'PUT', 'HEAD'],
        AllowedHeaders: ['content-type', 'if-none-match', header],
      },
    ]
    expect(mergeUgcUploadRules(current, [familia])).toEqual(current)
    const updated = mergeUgcUploadRules(current, [familia, escola, escola])
    expect(updated).toHaveLength(1)
    expect(updated[0]?.AllowedOrigins).toEqual([familia, escola])
    const headers = updated[0]?.AllowedHeaders ?? []
    expect(new Set(headers.map((value) => value.toLowerCase())).size).toBe(headers.length)
    expect(mergeUgcUploadRules(updated, [familia, escola])).toEqual(updated)
  }
})
