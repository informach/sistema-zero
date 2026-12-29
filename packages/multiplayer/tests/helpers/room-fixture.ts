import { randomUUID } from 'node:crypto'
import { parseMultiplayerManifest } from '@sistemazero/core/multiplayer'
import type { rooms } from '../../src/infrastructure/persistence/drizzle/schema'
import publication from '../fixtures/publication.json'

/** Structural database fixture, not a fake authorization or paid entitlement. */
export function roomFixture(
  overrides: Partial<typeof rooms.$inferInsert> = {},
): typeof rooms.$inferInsert {
  const manifest = parseMultiplayerManifest({
    formatVersion: 1,
    mode: 'cooperative',
    enabledModes: ['cooperative'],
    minimumPlayers: 2,
    engine: {
      engineId: 'game-2d',
      language: 'javascript',
      engineVersion: '1.0.0',
      adapterVersion: '1.0.0',
      engineHash: 'c'.repeat(64),
      protocolVersion: 1,
    },
    rulesHash: 'a'.repeat(64),
    kernelHash: 'b'.repeat(64),
    protocolVersion: 1,
    limitsVersion: 1,
  })
  if (!manifest.ok) throw new Error('Manifesto de fixture inválido.')
  const now = new Date()
  return {
    id: randomUUID(),
    originKind: 'publication',
    publicationId: publication.publicationId,
    revision: publication.revision,
    authorAccountId: randomUUID(),
    authorProfileId: randomUUID(),
    authorSlot: 1,
    audience: 'kids',
    ownershipVersion: 1,
    ownershipReceiptHash: 'd'.repeat(64),
    spaceKind: 'public',
    hostProfileId: randomUUID(),
    status: 'reserved',
    generation: 1,
    processId: randomUUID(),
    leaseUntil: new Date(now.getTime() + 60_000),
    accessEnd: new Date(now.getTime() + 3_600_000),
    rightsEpoch: 1,
    policyVersion: 1,
    rulesHash: manifest.value.rulesHash,
    kernelHash: manifest.value.kernelHash,
    manifest: manifest.value,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}
