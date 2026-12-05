import { describe, expect, test } from 'bun:test'
import { PinnedRevisionActivityRules } from '../../src/application/activity-attempts/studio-objective-rules'

const revisionId = '11111111-1111-4111-8111-111111111111'
const variantId = '22222222-2222-4222-8222-222222222222'
const criterionId = '33333333-3333-4333-8333-333333333333'
const rule = { type: 'usesBlock', blockType: 'sz_frame_start' } as const

function content(input: { ruleRef: string; objectives?: unknown[] }) {
  return {
    criteria: [{ id: criterionId, verification: 'native_check', ruleRef: input.ruleRef }],
    variants: [{ id: variantId, studioObjectives: input.objectives }],
  }
}
function rules(pinned: unknown) {
  const asked: string[] = []
  const source = new PinnedRevisionActivityRules({
    pinnedRevision: async (id: string) => {
      asked.push(id)
      return pinned as never
    },
  })
  return { source, asked }
}

describe('PinnedRevisionActivityRules (P1-11 F3)', () => {
  test('reads the objective from the variant of the pinned revision', async () => {
    const { source, asked } = rules({
      content: content({
        ruleRef: 'studio-objective:inicio',
        objectives: [{ id: 'inicio', label: 'Começa', rule }],
      }),
    })
    const resolved = await source.resolve({
      revisionId,
      variantId,
      criterionId,
      ruleRef: 'studio-objective:inicio',
    })
    expect(asked).toEqual([revisionId])
    expect(resolved).toEqual([{ id: 'inicio', rule }])
  })

  test('an old revision without the objective, a missing revision or another ruleRef resolve null', async () => {
    const input = { revisionId, variantId, criterionId, ruleRef: 'studio-objective:inicio' }
    expect(
      await rules({ content: content({ ruleRef: 'studio-objective:inicio' }) }).source.resolve(
        input,
      ),
    ).toBeNull()
    expect(await rules(null).source.resolve(input)).toBeNull()
    expect(
      await rules({ content: content({ ruleRef: 'p110-rule' }) }).source.resolve({
        ...input,
        ruleRef: 'p110-rule',
      }),
    ).toBeNull()
    const pinned = {
      content: content({
        ruleRef: 'studio-objective:inicio',
        objectives: [{ id: 'inicio', label: 'Começa', rule }],
      }),
    }
    expect(
      await rules(pinned).source.resolve({ ...input, ruleRef: 'studio-objective:outro' }),
    ).toBeNull()
    expect(await rules(pinned).source.resolve({ ...input, variantId: criterionId })).toBeNull()
  })
})
