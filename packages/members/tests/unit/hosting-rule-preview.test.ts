import { describe, expect, test } from 'bun:test'
import {
  hostingRulePreviewMarkdown,
  previewHostingRule,
} from '../../src/application/studio/hosting-rule-preview'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'

const NOW = new Date('2027-06-01T00:00:00.000Z')
const family = '33333333-3333-4333-8333-333333333333'
const covered = '11111111-1111-4111-8111-000000000001'
const tail = '11111111-1111-4111-8111-000000000002'
const asleep = '11111111-1111-4111-8111-000000000003'
const hidden = '11111111-1111-4111-8111-000000000004'
const orphan = '11111111-1111-4111-8111-000000000005'
const childA = '22222222-2222-4222-8222-00000000000a'
const childC = '22222222-2222-4222-8222-00000000000c'
const adultCovered = '44444444-4444-4444-8444-000000000001'
const adultAsleep = '44444444-4444-4444-8444-000000000002'

function entitlement(userId: string, expiresAt: string | null, audience: 'kids' | 'adult') {
  const state = {
    // MP-11 (Passo 2): só a matrícula do Estúdio Completo deste público entra no T.
    accessType: 'course',
    courseRef: audience === 'adult' ? 'adult-estudio-completo' : 'estudio-completo',
    // Id estável: a mesma entrada precisa dar o mesmo hash.
    id: `${userId}:${expiresAt ?? 'sem-fim'}`,
    version: 1,
    userId,
    status: 'active',
    snapshot: {},
    grantedAt: new Date('2025-01-01T00:00:00.000Z'),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    revokedAt: null,
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
  } as unknown as EntitlementState
  return { toSnapshot: () => ({ ...state }) }
}

async function preview() {
  const reads: string[] = []
  const result = await previewHostingRule({
    now: NOW,
    publications: [
      {
        playId: covered,
        audience: 'kids',
        status: 'visible',
        authorId: childA,
        authorAccountId: null,
      },
      {
        playId: hidden,
        audience: 'kids',
        status: 'hidden',
        authorId: childA,
        authorAccountId: null,
      },
      {
        playId: orphan,
        audience: 'kids',
        status: 'visible',
        authorId: childC,
        authorAccountId: null,
      },
      {
        playId: tail,
        audience: 'adult',
        status: 'visible',
        authorId: adultCovered,
        authorAccountId: null,
      },
      {
        playId: asleep,
        audience: 'adult',
        status: 'visible',
        authorId: adultAsleep,
        authorAccountId: adultAsleep,
      },
    ],
    kidsRegistry: {
      async owners(ids) {
        return ids.includes(childA) ? [{ userId: childA, accountId: family }] : []
      },
    },
    entitlements: {
      async listByUserId(userId) {
        reads.push(userId)
        if (userId === family) return [entitlement(family, null, 'kids')]
        if (userId === adultCovered)
          return [entitlement(adultCovered, '2027-01-01T00:00:00.000Z', 'adult')]
        if (userId === adultAsleep)
          return [entitlement(adultAsleep, '2026-01-01T00:00:00.000Z', 'adult')]
        return []
      },
    },
    profileEvidence: async () => [],
  })
  return { result, reads }
}

describe('prévia da regra de hospedagem (MP-28)', () => {
  test('lista por conta e por jogo o que fica, o que adormeceria e por quê', async () => {
    const { result } = await preview()
    expect(result.readOnly).toBe(true)
    expect(result.totals).toEqual({
      'no-ar': 1,
      'no-ar-na-cauda': 1,
      adormeceria: 1,
      ambiguo: 1,
      'fora-do-mural': 1,
    })
    const all = result.accounts.flatMap((account) => account.entries)
    const of = (playId: string) => all.find((entry) => entry.playId === playId)
    expect(of(covered)).toMatchObject({ state: 'no-ar', accountId: family, rightsEnd: null })
    expect(of(tail)).toMatchObject({
      state: 'no-ar-na-cauda',
      rightsEnd: '2027-01-01T00:00:00.000Z',
      singlePlayerEnd: '2028-01-01T00:00:00.000Z',
    })
    expect(of(asleep)).toMatchObject({
      state: 'adormeceria',
      rightsEnd: '2026-01-01T00:00:00.000Z',
      singlePlayerEnd: '2027-01-01T00:00:00.000Z',
    })
    expect(of(asleep)?.sources).toHaveLength(1)
    // Perfil fora do registro: ambíguo, sem prazo inventado.
    expect(of(orphan)).toMatchObject({ state: 'ambiguo', rightsEnd: null, singlePlayerEnd: null })
    expect(of(hidden)?.state).toBe('fora-do-mural')
    // Sem dono, a conta fica marcada como tal no agrupamento.
    expect(result.accounts.map((account) => account.accountId)).toContain(`sem-conta:${childC}`)
  })

  test('a mesma entrada dá o mesmo hash; o Markdown mostra os prazos', async () => {
    const a = await preview()
    const b = await preview()
    expect(a.result.sha256).toBe(b.result.sha256)
    expect(a.result.sha256).toMatch(/^[a-f0-9]{64}$/)
    const markdown = hostingRulePreviewMarkdown(a.result)
    expect(markdown).toContain('Adormeceria | 1')
    expect(markdown).toContain('| 2026-01-01 | 2027-01-01 |')
    expect(markdown).toContain('Nada foi escrito nem apagado.')
  })
})
