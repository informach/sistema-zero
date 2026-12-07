import { expect, test } from 'bun:test'
import type {
  KidsCreatorCapability,
  KidsJourneyStaffPreview,
  KidsJourneyView,
} from '@sistemazero/core/journey'
import { initialKidsJourneyPolicy } from '@sistemazero/core/journey'
import { hasKidsCapability, kidsJourneyAccess } from '../src/lib/kids-journey-access'

// The Studio modes moved to the band tools (Trilhas por faixa, T8): `studioTierFromTools` is tested
// in `studio-unlocks.test.ts`. This file keeps the reader of the Journey that older screens still use.

function child(level: 'noob' | 'god', capabilities: KidsCreatorCapability[]): KidsJourneyView {
  return {
    audience: 'kids',
    policyVersion: 2,
    mode: 'active',
    tierAccess: initialKidsJourneyPolicy().tierAccess,
    earned: { level, capabilities, courseAccess: { entry: [], expanded: [], reward: [] } },
    nextLevel: null,
    missing: [],
    advances: [],
    readiness: { status: 'incomplete', horizon: 'noob', issues: [] },
  }
}

const preview: KidsJourneyStaffPreview = {
  audience: 'kids',
  kind: 'staff-preview',
  policyVersion: 2,
  mode: 'active',
  tierAccess: initialKidsJourneyPolicy().tierAccess,
  capabilities: ['studio', 'bridge', 'pro', 'ai', 'pensa', 'pinta', 'molda'],
  readiness: { status: 'incomplete', horizon: 'noob', issues: [] },
}

test('the canonical tier mapping must be present and complete before any Kids consumer reads it', () => {
  const view = child('noob', [])
  for (const tierAccess of [
    undefined,
    [],
    view.tierAccess.map(() => view.tierAccess[0]),
    view.tierAccess.map((rule, i) => (i === 0 ? { ...rule, opensAt: 'unknown' } : rule)),
  ]) {
    const invalid = { ...view, tierAccess } as unknown as KidsJourneyView
    expect(kidsJourneyAccess({ kidsJourney: invalid }) === null).toBe(true)
  }
})

test('actual empty capabilities remain a valid child; absence and unavailable policy are explicit', () => {
  const noob = child('noob', [])
  expect(kidsJourneyAccess({ kidsJourney: noob })).toBe(noob)
  expect(kidsJourneyAccess(undefined)).toBeNull()
  expect(kidsJourneyAccess({})).toBeNull()
  expect(kidsJourneyAccess({ kidsJourney: { ...noob, policyVersion: 0 } })).toBeNull()
  expect(
    kidsJourneyAccess({
      kidsJourney: { ...noob, readiness: { status: 'unavailable', horizon: null, issues: [] } },
    }),
  ).toBeNull()
  expect(kidsJourneyAccess({ kidsJourney: noob, kidsPreview: preview })).toBeNull()
  expect(
    kidsJourneyAccess({ kidsJourney: { ...noob, readiness: null } as unknown as KidsJourneyView }),
  ).toBeNull()
  expect(
    kidsJourneyAccess({ kidsJourney: { ...noob, earned: null } as unknown as KidsJourneyView }),
  ).toBeNull()
  expect(hasKidsCapability(child('noob', ['studio', 'bridge', 'pro']), 'ai')).toBe(false)
  expect(hasKidsCapability(child('noob', ['ai']), 'ai')).toBe(true)
})

test('an explicit persisted staff preview is read as is, without a virtual rank', () => {
  expect(kidsJourneyAccess({ kidsPreview: preview })).toBe(preview)
  expect(hasKidsCapability(preview, 'pro')).toBe(true)
  expect(preview).not.toHaveProperty('earned')
})
