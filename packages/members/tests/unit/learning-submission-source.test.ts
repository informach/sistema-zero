/**
 * Revisão do C2b: the source of a Pinta lesson delivery is chosen by WHO delivers (the badge
 * session or the account), never by the profile's origin. The fake transaction records the table
 * each branch locks; the SQL rules themselves are proven in `tests/db/school-lesson-c2b.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import {
  AccountSessionLearningStorageContextSchema,
  type LearnerStorageIdentity,
  type LearningStorageContext,
  SchoolLearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { isSchoolLearningStorageContext } from '../../src/domain/learning/school-learning-storage-context'
import { isSchoolOriginLearningStorageContext } from '../../src/domain/learning/school-origin-learning-storage-context'
import type { LearningSubmissionDeliveryCommand } from '../../src/domain/ports/learning-submission-delivery-repository.port'
import { assertLearningSubmissionSource } from '../../src/infrastructure/persistence/drizzle/learning-submission-source'
import {
  creationSourceControls,
  creations,
  learningCreations,
  lessonBlocks,
} from '../../src/infrastructure/persistence/drizzle/schema'

const profileId = randomUUID(),
  creator = randomUUID(),
  institutionId = randomUUID(),
  registrationId = randomUUID(),
  blockId = randomUUID(),
  birth = '2026-12-05T12:00:00.123456Z',
  now = Date.parse('2026-12-05T13:00:00Z'),
  window = {
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
const familyProfile: LearnerStorageIdentity = {
  kind: 'learner_profile',
  profileId,
  creatorAccountSnapshotId: creator,
}
const institutionalProfile: LearnerStorageIdentity = {
  kind: 'learner_profile',
  profileId,
  creatorAccountSnapshotId: null,
  provenance: { kind: 'institution', institutionId, registrationId },
}

function badge(identity: LearnerStorageIdentity): LearningStorageContext {
  return SchoolLearningStorageContextSchema.parse({
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      request: {
        purpose: 'school_learning_scope_v1',
        profileId,
        sessionId: randomUUID(),
        institutionId,
      },
      identity,
      authorizationVersion: 1,
      principal: { kind: 'learner_profile', profileId },
      generationCreatedAt: birth,
      registrationId,
      deviceId: randomUUID(),
      badgeId: randomUUID(),
      ...window,
    },
  })
}
function family(identity: LearnerStorageIdentity): LearningStorageContext {
  const userId = randomUUID(),
    sessionId = randomUUID()
  return AccountSessionLearningStorageContextSchema.parse({
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId, profileId, sessionId },
      verifiedActor: {
        kind: 'learner',
        actorId: userId,
        sessionId,
        effectiveProfileId: profileId,
        familyId: randomUUID(),
        supportCaseId: null,
        authorizationVersion: 1,
      },
      identity,
      ...(identity.creatorAccountSnapshotId === null ? { authCreatedAtUTC6: birth } : {}),
      authorizationVersion: 1,
      ...window,
    },
  })
}

/**
 * Records the table each branch locks and finds nothing: every branch then refuses (409). Lote V6:
 * the source control row answers `mode` (absent = no row, the old reader's legacy V1).
 */
function recordingTransaction(mode?: 'legacy' | 'frozen' | 'canonical') {
  const tables: unknown[] = []
  let current: unknown = null
  const chain = {
    from(table: unknown) {
      tables.push(table)
      current = table
      return chain
    },
    where: () => chain,
    for: async () => [],
    limit: async () =>
      current === creationSourceControls && mode
        ? [
            {
              mode,
              version: mode === 'legacy' ? 0 : mode === 'frozen' ? 1 : 2,
              operationId: mode === 'legacy' ? null : randomUUID(),
            },
          ]
        : [],
  }
  return { tx: { select: () => chain } as never, tables }
}

function pintaDelivery() {
  const requestId = randomUUID(),
    generation = randomUUID()
  return {
    id: requestId,
    lessonId: randomUUID(),
    blockId,
    kind: 'pinta' as const,
    revision: 'a'.repeat(32),
    message: null,
    messageSpoken: false,
    contentFingerprint: `v1:${'a'.repeat(64)}`,
    project: {
      kind: 'pinta-lesson-delivery',
      version: 1,
      requestId,
      copyGeneration: generation,
      blockRevision: 'a'.repeat(32),
      source: {
        itemId: blockId,
        revision: 1,
        formatVersion: 8,
        storageKey: pintaLessonDeliveryKey(profileId, blockId, requestId, generation),
      },
    },
  }
}

async function lockedTables(
  context: LearningStorageContext,
  command: LearningSubmissionDeliveryCommand = pintaDelivery(),
  mode?: 'legacy' | 'frozen' | 'canonical',
) {
  const { tx, tables } = recordingTransaction(mode)
  let error: unknown = null
  try {
    await assertLearningSubmissionSource(tx, context, command)
  } catch (caught) {
    error = caught
  }
  return { tables, conflict: error instanceof LearningConflictError }
}

describe('fonte da entrega do desenho da aula (revisão do C2b)', () => {
  test('o contexto do crachá é reconhecido pela sessão da escola, qualquer que seja a origem do perfil', () => {
    expect(isSchoolLearningStorageContext(badge(familyProfile))).toBe(true)
    expect(isSchoolLearningStorageContext(badge(institutionalProfile))).toBe(true)
    expect(isSchoolLearningStorageContext(family(familyProfile))).toBe(false)
    expect(isSchoolLearningStorageContext(family(institutionalProfile))).toBe(false)
  })

  test('o crachá lê só o objeto canônico do C1, também no perfil criado pela família', async () => {
    for (const identity of [familyProfile, institutionalProfile]) {
      const result = await lockedTables(badge(identity))
      expect(result.conflict).toBe(true)
      expect(result.tables.length).toBe(1)
      expect(result.tables[0] === learningCreations).toBe(true)
    }
  })

  test('o perfil criado pela família segue na fonte V1 em casa (em legacy e na pausa)', async () => {
    for (const mode of [undefined, 'legacy', 'frozen'] as const) {
      const result = await lockedTables(family(familyProfile), pintaDelivery(), mode)
      expect(result.conflict).toBe(true)
      // Lote V6: a linha de controle da fonte, lida na mesma fotografia, e depois o V1.
      expect(result.tables.length).toBe(2)
      expect(result.tables[0] === creationSourceControls).toBe(true)
      expect(result.tables[1] === creations).toBe(true)
    }
  })

  test('virada, lote V6: com a fonte em canonical, a família entrega do gêmeo canônico', async () => {
    const result = await lockedTables(family(familyProfile), pintaDelivery(), 'canonical')
    expect(result.conflict).toBe(true)
    expect(result.tables).toEqual([creationSourceControls, learningCreations])
  })

  test('revisão do C3b: em casa, a sessão do perfil de origem institucional lê só o objeto canônico da aula', async () => {
    // A premissa do C2b ("a família segue na V1 qualquer que seja a origem") mudou no C3b: o V1
    // recusa esse perfil, e o rascunho dele em casa vive no escritor canônico (o mesmo do tablet).
    expect(isSchoolOriginLearningStorageContext(family(institutionalProfile))).toBe(true)
    expect(isSchoolOriginLearningStorageContext(family(familyProfile))).toBe(false)
    expect(isSchoolOriginLearningStorageContext(badge(institutionalProfile))).toBe(false)
    const result = await lockedTables(family(institutionalProfile))
    expect(result.conflict).toBe(true)
    expect(result.tables.length).toBe(1)
    expect(result.tables[0] === learningCreations).toBe(true)
  })

  test('D3: a galeria do crachá e a de casa do perfil da escola só leem os editores desta aula e os objetos canônicos, nunca a V1', async () => {
    const gallery = {
      ...pintaDelivery(),
      project: {
        kind: 'gallery-delivery',
        version: 1,
        requestId: randomUUID(),
        tool: 'pinta',
        items: [
          {
            itemId: randomUUID(),
            name: 'Desenho',
            kind: 'pixel-sprite',
            revision: 1,
            storageKey: `creations/${profileId}/pinta/x/1.json.gz`,
            parts: [],
            // A galeria da aula do D3 leva a impressão de cada trabalho (o plano do Members sempre
            // põe). Lote V8: a galeria de sempre (sem a impressão) do perfil da escola em casa vai à
            // conferência de todo perfil (`tests/unit/virada-v8.test.ts`).
            contentFingerprint: `v1:${'a'.repeat(64)}`,
          },
        ],
      },
    }
    for (const context of [
      badge(familyProfile),
      badge(institutionalProfile),
      family(institutionalProfile),
    ]) {
      const result = await lockedTables(context, gallery)
      // Nada achado: recusa já nos blocos da aula, sem chegar a nenhuma fonte de criação.
      expect(result.conflict).toBe(true)
      expect(result.tables).toEqual([lessonBlocks])
    }
    // O perfil criado pela família em casa segue na galeria V1 de sempre.
    const v1 = await lockedTables(family(familyProfile), gallery)
    expect(v1.conflict).toBe(true)
    expect(v1.tables).toEqual([creationSourceControls, creations])
    // Lote V6: com a fonte em canonical, a galeria da família trava as linhas canônicas.
    const canonical = await lockedTables(family(familyProfile), gallery, 'canonical')
    expect(canonical.conflict).toBe(true)
    expect(canonical.tables).toEqual([creationSourceControls, learningCreations])
  })
})
