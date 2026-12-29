import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { canonicalJson } from '../creations/content-fingerprint'
import {
  assembleStudioHomeProject,
  LIVE_HOME_COPY_TERMS_VERSION,
  LiveHomeCopyCommandSchema,
  LiveHomeCopyUnreadableError,
  liveHomeCopyObjectKey,
  liveHomeCopyPrefix,
} from './home-copy'

const sha = async (text: string) => createHash('sha256').update(text).digest('hex')
const ID = '11111111-1111-4111-8111-111111111111'
const BLOCK = '22222222-2222-4222-8222-222222222222'

describe('projeto de casa na oficina', () => {
  test('o pedido exige o aceite do texto vigente', () => {
    const base = { itemId: 'jogo_1', termsVersion: LIVE_HOME_COPY_TERMS_VERSION }
    expect(LiveHomeCopyCommandSchema.safeParse({ ...base, accepted: true }).success).toBe(true)
    expect(LiveHomeCopyCommandSchema.safeParse({ ...base, accepted: false }).success).toBe(false)
    expect(
      LiveHomeCopyCommandSchema.safeParse({ ...base, accepted: true, termsVersion: 'velha' })
        .success,
    ).toBe(false)
    expect(
      LiveHomeCopyCommandSchema.safeParse({ ...base, accepted: true, itemId: '../x' }).success,
    ).toBe(false)
  })

  test('a cópia mora por vaga, bloco e conteúdo no prefixo próprio', () => {
    const hash = 'a'.repeat(64)
    expect(liveHomeCopyObjectKey(ID, BLOCK, hash)).toBe(
      `live-home-copies/v1/${ID}/${BLOCK}/${hash}.json`,
    )
    expect(liveHomeCopyObjectKey(ID, BLOCK, hash).startsWith(liveHomeCopyPrefix(ID))).toBe(true)
    expect(() => liveHomeCopyObjectKey('x', BLOCK, hash)).toThrow()
  })

  test('remonta o manifesto em partes, conferindo cada hash, e aceita o documento inteiro', async () => {
    const asset = { id: 'a1', kind: 'image', data: 'data:image/png;base64,AA' }
    const text = canonicalJson(asset),
      hash = await sha(text)
    const manifest = JSON.stringify({
      format: 'sz-studio-parts',
      version: 1,
      program: { id: 'p', name: 'Jogo', assets: [] },
      assets: [hash, hash],
    })
    const read: string[] = []
    const project = await assembleStudioHomeProject(
      manifest,
      async (h) => {
        read.push(h)
        return text
      },
      sha,
    )
    expect(project).toEqual({ id: 'p', name: 'Jogo', assets: [asset, asset] })
    expect(read).toEqual([hash])
    const whole = { id: 'p', name: 'Inteiro', assets: [] }
    expect(await assembleStudioHomeProject(JSON.stringify(whole), async () => '', sha)).toEqual(
      whole,
    )
  })

  test('parte adulterada, selado e texto ilegível são recusados', async () => {
    const manifest = (version: number) =>
      JSON.stringify({
        format: 'sz-studio-parts',
        version,
        program: { id: 'p', assets: [] },
        assets: ['b'.repeat(64)],
      })
    await expect(assembleStudioHomeProject(manifest(1), async () => '{}', sha)).rejects.toThrow(
      LiveHomeCopyUnreadableError,
    )
    await expect(assembleStudioHomeProject(manifest(2), async () => '{}', sha)).rejects.toThrow(
      'cenário',
    )
    await expect(assembleStudioHomeProject('{', async () => '', sha)).rejects.toThrow(
      LiveHomeCopyUnreadableError,
    )
  })
})
