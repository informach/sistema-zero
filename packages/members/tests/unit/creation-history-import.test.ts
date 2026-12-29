import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { HistoryIdentityRecord } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  CREATION_HISTORY_RETIREMENT_PLAN_HASH,
  CreationHistoryImportBlockedError,
  CreationHistoryObjectMismatchError,
  classifyCreationHistoryKeyFromFacts,
  creationHistoryAutoAttestation,
  creationHistoryImportNonce,
  creationHistoryReceiptFromMeasurement,
  creationHistoryReceiptMatchesRow,
  creationHistoryReceiptsRoot,
} from '../../src/domain/creations/creation-history-import'
import {
  CREATION_HISTORY_PENSA_ADULT_MISPLACED,
  CREATION_IN_FLIGHT_COLUMNS,
  canonicalImportObjectKey,
  creationHistoryImportSourceTool,
  creationRowImportObjects,
  misplacedPensaAdultGame,
  planCreationHistoryKeyImport,
} from '../../src/infrastructure/persistence/drizzle/creation-history-import-conversion'

const kid = randomUUID(),
  parent = randomUUID(),
  adult = randomUUID(),
  birth = '2026-11-01T12:00:00.123456Z'
const kidTarget = {
  identity: { kind: 'learner_profile' as const, profileId: kid, creatorAccountSnapshotId: parent },
  generationCreatedAt: birth,
}
const adultTarget = {
  identity: { kind: 'adult_account' as const, accountId: adult },
  generationCreatedAt: birth,
}
const hash = (n: number) => n.toString(16).padStart(64, '0')
function blocked(work: () => unknown) {
  try {
    work()
    return null
  } catch (error) {
    return error instanceof CreationHistoryImportBlockedError ? error.reason : error
  }
}
const key = (overrides: Partial<{ userId: string; physicalAudience: 'kids' | 'adult' }> = {}) => ({
  userId: kid,
  physicalAudience: 'kids' as const,
  scope: 'item' as const,
  tool: 'molda' as const,
  scopeRef: 'm',
  ...overrides,
})
const profileFacts = (
  status: 'active' | 'archived' = 'active',
  creator = parent,
): HistoryIdentityRecord => ({
  id: kid,
  account: null,
  profile: {
    id: kid,
    recordCreatorAccountId: creator,
    createdAt: birth,
    status,
    detailsVersion: 1,
  },
  creation: null,
})

describe('virada, lote V4: as chaves V1 viram as canônicas pelas funções fixas', () => {
  test('ferramentas livres, aula (com o nascimento) e adulto', () => {
    const free = `creations/${kid}/molda/m/2.json.gz`
    expect(canonicalImportObjectKey(kidTarget, free)).toBe(
      canonicalCreationObjectKey(kidTarget.identity, free),
    )
    const lesson = `creations/${kid}/lesson-pinta/${randomUUID()}/1.json.gz`
    expect(canonicalImportObjectKey(kidTarget, lesson)).toBe(
      canonicalLessonCreationObjectKey(kidTarget.identity, birth, lesson),
    )
    const grown = `creations/adult/${adult}/studio/p/parts/${hash(1)}.3.gz`
    expect(canonicalImportObjectKey(adultTarget, grown)).toBe(
      `subject-creations/v1/adult_account/${grown}`,
    )
  })

  test('chave de outro sujeito ou fora da régua bloqueia; nunca vira outra pessoa', () => {
    expect(
      blocked(() => canonicalImportObjectKey(kidTarget, `creations/${parent}/molda/m/1.json.gz`)),
    ).toBe('key_unmappable')
    expect(
      blocked(() => canonicalImportObjectKey(kidTarget, `creations/${kid}/molda/m/x.txt`)),
    ).toBe('key_unmappable')
    expect(
      blocked(() => canonicalImportObjectKey(adultTarget, `creations/${adult}/molda/m/1.json.gz`)),
    ).toBe('key_unmappable')
  })
})

describe('virada, lote V4: o plano de uma chave', () => {
  const row = (overrides: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    user_id: kid,
    account_id: parent,
    audience: 'kids',
    tool: 'molda',
    item_id: 'm',
    revision: 2,
    last_reserved_revision: 3,
    storage_ref: `creations/${kid}/molda/m/2.json.gz`,
    parts: [{ hash: hash(9), bytes: 10, rev: 1 }],
    bytes: 60,
    pending_revision: 3,
    pending_bytes: 44,
    palette_write_receipt: null,
    studio_seal_receipt: null,
    causal_manifest: null,
    ...overrides,
  })

  test('objetos imutáveis com codec, fecho e hash por objeto; a reserva em voo não entra', () => {
    const plan = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: row(), digest: 'a'.repeat(64) }],
    })
    expect(plan.objects.map((entry) => [entry.role, entry.codec, entry.sourceKey])).toEqual([
      ['main', 'molda', `creations/${kid}/molda/m/2.json.gz`],
      ['part', 'molda', `creations/${kid}/molda/m/parts/${hash(9)}.1.gz`],
    ])
    expect(new Set(plan.objects.map((entry) => entry.closureHash)).size).toBe(1)
    // Os fatos da linha: o principal tem os bytes da linha menos os da parte.
    expect(plan.objects.map((entry) => [entry.expectedBytes, entry.revision])).toEqual([
      [50, 2],
      [10, 2],
    ])
    const conversion = plan.rows[0]
    expect(conversion?.table).toBe('learning_creations')
    for (const column of CREATION_IN_FLIGHT_COLUMNS) expect(conversion?.set[column]).toBeNull()
    expect(conversion?.set.storage_ref).toBe(
      canonicalCreationObjectKey(kidTarget.identity, `creations/${kid}/molda/m/2.json.gz`),
    )
    expect(conversion?.set).not.toHaveProperty('last_reserved_revision')
    expect(conversion?.inFlight).toMatchObject({ pendingRevision: 3, pendingBytes: 44 })
    // O JSON é copiado como está: nenhuma coluna JSON entra nas trocas (só a reserva em voo).
    expect(Object.keys(conversion?.set ?? {}).sort()).toEqual(
      ['storage_ref', ...CREATION_IN_FLIGHT_COLUMNS].sort(),
    )
    expect(conversion?.rewrites).toEqual([])
  })

  test('a chave reaproveitada por outra linha (outro id) tem outro plano por objeto', () => {
    const first = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: row(), digest: 'a'.repeat(64) }],
    })
    const reused = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: row(), digest: 'a'.repeat(64) }],
    })
    expect(reused.objects.map((entry) => entry.targetKey)).toEqual(
      first.objects.map((entry) => entry.targetKey),
    )
    for (const [index, entry] of reused.objects.entries())
      expect(entry.planHash).not.toBe(first.objects[index]?.planHash)
  })

  test('o recibo do Estúdio selado e as partes seladas dão o hash do gzip esperado', () => {
    const nonce = randomUUID()
    const [main, sealedPart] = creationRowImportObjects(
      kidTarget,
      row({
        tool: 'studio',
        storage_ref: `creations/${kid}/studio/m/seals/${nonce}/sealed/project.gz`,
        parts: [{ protocol: 'p', hash: hash(7), bytes: 30, nonce, gzipSha256: hash(8) }],
        studio_seal_receipt: { gzipSha256: hash(6), manifestBytes: 21 },
      }),
    )
    expect([main?.expectedBytes, main?.expectedGzipSha256]).toEqual([21, hash(6)])
    expect([sealedPart?.expectedBytes, sealedPart?.expectedGzipSha256]).toEqual([30, hash(8)])
  })

  test('mesmo V1, mesmo plano; outra linha V1, outros hashes', () => {
    const fixed = row()
    const a = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: fixed, digest: 'a'.repeat(64) }],
    })
    const b = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: fixed, digest: 'a'.repeat(64) }],
    })
    expect([b.conversionPlanHash, b.objectPlanHash, b.targetRecordHash]).toEqual([
      a.conversionPlanHash,
      a.objectPlanHash,
      a.targetRecordHash,
    ])
    const c = planCreationHistoryKeyImport({
      key: key(),
      target: kidTarget,
      rows: [{ source: 'creations', row: fixed, digest: 'b'.repeat(64) }],
    })
    expect(c.conversionPlanHash).not.toBe(a.conversionPlanHash)
  })

  test('lápide sem objeto; unidade em voo vira expirada; objetos das filas só trocam a chave', () => {
    const tombstone = row({
      storage_ref: null,
      parts: [],
      pending_revision: null,
      pending_bytes: null,
    })
    expect(creationRowImportObjects(kidTarget, tombstone)).toEqual([])
    const unit = randomUUID()
    const plan = planCreationHistoryKeyImport({
      key: { ...key(), scope: 'causal_unit', tool: 'pinta', scopeRef: unit },
      target: kidTarget,
      rows: [
        {
          source: 'pintaUnits',
          row: { op_id: unit, state: 'reserved', intent: { op: 1 }, pages: [1], result: null },
          digest: 'c'.repeat(64),
        },
      ],
    })
    expect(plan.rows[0]?.set).toEqual({ state: 'expired', intent: null, pages: null })
    expect(plan.rows[0]?.inFlight).toEqual({ state: 'reserved' })
    const objectKey = `creations/${kid}/pinta/d/units/${randomUUID()}/1.upload.gz`
    const queue = planCreationHistoryKeyImport({
      key: { ...key(), tool: 'pinta', scopeRef: 'd' },
      target: kidTarget,
      rows: [
        {
          source: 'pintaObjects',
          row: { id: randomUUID(), object_key: objectKey },
          digest: 'd'.repeat(64),
        },
      ],
    })
    expect(queue.rows[0]?.set).toEqual({
      object_key: canonicalCreationObjectKey(kidTarget.identity, objectKey),
    })
    expect(queue.objects).toEqual([])
  })

  test('envio ainda preparado (`.upload.gz`) como objeto vivo bloqueia a chave', () => {
    expect(
      blocked(() =>
        creationRowImportObjects(
          kidTarget,
          row({
            tool: 'lesson-pinta',
            storage_ref: `creations/${kid}/lesson-pinta/${randomUUID()}/1.upload.gz`,
            parts: [],
          }),
        ),
      ),
    ).toBe('key_unmappable')
  })
})

describe('virada, lote V4: classificação automática só por fatos exatos do Auth', () => {
  test('perfil ativo ou arquivado com o mesmo criador em todas as origens', () => {
    for (const status of ['active', 'archived'] as const)
      expect(
        classifyCreationHistoryKeyFromFacts({
          key: key(),
          origins: [parent],
          originCount: 1,
          facts: profileFacts(status),
        }),
      ).toEqual({ kind: 'assign', subject: kidTarget.identity })
  })

  test('adulto ativo só no público adulto e com a própria conta como origem', () => {
    const account = {
      id: adult,
      createdAt: birth,
      status: 'active' as const,
      version: 1,
      removalMarked: false,
    }
    const facts: HistoryIdentityRecord = { id: adult, account, profile: null, creation: null }
    const adultKey = key({ userId: adult, physicalAudience: 'adult' })
    expect(
      classifyCreationHistoryKeyFromFacts({
        key: adultKey,
        origins: [adult],
        originCount: 1,
        facts,
      }),
    ).toEqual({ kind: 'assign', subject: adultTarget.identity })
    // A audiência só confere: a mesma conta no público kids fica em revisão.
    expect(
      classifyCreationHistoryKeyFromFacts({
        key: key({ userId: adult }),
        origins: [adult],
        originCount: 1,
        facts,
      }),
    ).toEqual({ kind: 'retain_review', reason: 'conflicting_namespace' })
    expect(
      classifyCreationHistoryKeyFromFacts({
        key: adultKey,
        origins: [adult],
        originCount: 1,
        facts: { ...facts, account: { ...account, removalMarked: true } },
      }),
    ).toEqual({ kind: 'retain_review', reason: 'missing_current_identity' })
  })

  test('cada dúvida fica em revisão, com o motivo; nada é inferido', () => {
    const decide = (facts: HistoryIdentityRecord, origins = [parent], originCount = 1) =>
      classifyCreationHistoryKeyFromFacts({ key: key(), origins, originCount, facts })
    expect(decide({ id: kid, account: null, profile: null, creation: null })).toEqual({
      kind: 'retain_review',
      reason: 'orphan',
    })
    expect(decide(profileFacts('active', randomUUID()))).toEqual({
      kind: 'retain_review',
      reason: 'conflicting_namespace',
    })
    expect(decide(profileFacts(), [parent, randomUUID()], 2)).toEqual({
      kind: 'retain_review',
      reason: 'conflicting_namespace',
    })
    expect(decide(profileFacts(), [parent], 65)).toEqual({
      kind: 'retain_review',
      reason: 'conflicting_namespace',
    })
    expect(
      decide({
        ...profileFacts(),
        account: { id: kid, createdAt: birth, status: 'active', version: 1, removalMarked: false },
      }),
    ).toEqual({ kind: 'retain_review', reason: 'conflicting_namespace' })
  })

  test('o atestado leva a regra, a chave, os fatos e a decisão', () => {
    const decision = { kind: 'assign' as const, subject: kidTarget.identity }
    const one = creationHistoryAutoAttestation({ key: key(), facts: profileFacts(), decision })
    expect(one.reference).toBe('creation-history-auto-classifier-v1')
    expect(
      creationHistoryAutoAttestation({ key: key(), facts: profileFacts('archived'), decision })
        .sha256,
    ).not.toBe(one.sha256)
  })

  test('nonces determinísticos por rodada e passo', () => {
    const run = randomUUID()
    expect(creationHistoryImportNonce(run, 'admission', 'a')).toBe(
      creationHistoryImportNonce(run, 'admission', 'a'),
    )
    expect(creationHistoryImportNonce(run, 'admission', 'a')).not.toBe(
      creationHistoryImportNonce(run, 'commit', 'a'),
    )
  })
})

describe('virada, lote V4: recibos dos bytes', () => {
  const entry = {
    sourceKey: `creations/${kid}/molda/m/2.json.gz`,
    targetKey: canonicalCreationObjectKey(kidTarget.identity, `creations/${kid}/molda/m/2.json.gz`),
    role: 'main' as const,
    codec: 'molda' as const,
    rowId: randomUUID(),
    revision: 2,
    expectedBytes: 10,
    expectedGzipSha256: hash(3),
    planHash: hash(1),
    closureHash: hash(2),
  }
  const measurement = {
    sourceGzipSha256: hash(3),
    targetGzipSha256: hash(3),
    sourceJsonSha256: hash(4),
    targetJsonSha256: hash(4),
    sourceBytes: 10,
    targetBytes: 10,
  }
  test('só bytes idênticos viram recibo, com as chaves e o plano', () => {
    const receipt = creationHistoryReceiptFromMeasurement(
      entry,
      measurement,
      '2026-12-07T10:00:00.000Z',
    )
    expect(receipt).toMatchObject({
      sourceKeyHash: sha256Hex(entry.sourceKey),
      targetKeyHash: sha256Hex(entry.targetKey),
      codec: 'molda',
      conversionPlanHash: hash(1),
      closureHash: hash(2),
    })
    for (const broken of [
      { targetGzipSha256: hash(5) },
      { targetJsonSha256: hash(5) },
      { targetBytes: 11 },
    ])
      expect(
        (() => {
          try {
            creationHistoryReceiptFromMeasurement(
              entry,
              { ...measurement, ...broken },
              '2026-12-07T10:00:00.000Z',
            )
            return null
          } catch (error) {
            return error
          }
        })(),
      ).toBeInstanceOf(CreationHistoryObjectMismatchError)
    const other = creationHistoryReceiptFromMeasurement(
      { ...entry, targetKey: `${entry.targetKey}x`, sourceKey: `${entry.sourceKey}x` },
      measurement,
      '2026-12-07T10:00:00.000Z',
    )
    expect(creationHistoryReceiptsRoot([receipt, other])).toBe(
      creationHistoryReceiptsRoot([other, receipt]),
    )
    expect(CREATION_HISTORY_RETIREMENT_PLAN_HASH).toMatch(/^[0-9a-f]{64}$/)
    // O recibo confere com os fatos da linha V1: tamanho e hash do gzip.
    expect(creationHistoryReceiptMatchesRow(entry, receipt)).toBe(true)
    expect(creationHistoryReceiptMatchesRow({ ...entry, expectedBytes: 11 }, receipt)).toBe(false)
    expect(
      creationHistoryReceiptMatchesRow({ ...entry, expectedGzipSha256: hash(9) }, receipt),
    ).toBe(false)
    expect(
      creationHistoryReceiptMatchesRow(
        { ...entry, expectedBytes: null, expectedGzipSha256: null },
        receipt,
      ),
    ).toBe(true)
  })
})

describe('virada, lote V7a2: o jogo do Pensa do adulto fora do lugar (portão 7)', () => {
  const game = `pensa-${randomUUID().replaceAll('-', '')}`
  const misplacedMain = `creations/${adult}/studio/${game}/3.json.gz`
  const misplacedPart = `creations/${adult}/studio/${game}/parts/${hash(7)}.3.gz`
  const row = (overrides: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    user_id: adult,
    account_id: adult,
    audience: 'adult',
    tool: 'studio',
    item_id: game,
    revision: 3,
    last_reserved_revision: 3,
    storage_ref: misplacedMain,
    parts: [{ hash: hash(7), bytes: 12, rev: 3 }],
    bytes: 52,
    pending_revision: null,
    pending_bytes: null,
    palette_write_receipt: null,
    studio_seal_receipt: null,
    causal_manifest: null,
    ...overrides,
  })
  const adultKey = (tail: string) =>
    canonicalCreationObjectKey(
      adultTarget.identity,
      `creations/adult/${adult}/studio/${game}/${tail}`,
    )
  const plan = (
    value: Record<string, unknown>,
    target: typeof adultTarget | typeof kidTarget = adultTarget,
  ) =>
    planCreationHistoryKeyImport({
      key: key({ userId: adult, physicalAudience: 'adult' }),
      target,
      rows: [{ source: 'creations', row: value, digest: 'a'.repeat(64) }],
    })

  test('a forma exata: os bytes saem da chave fora do lugar e vão para a chave canônica de sempre do adulto', () => {
    expect(misplacedPensaAdultGame(adultTarget, row())).toEqual({
      accountId: adult,
      itemId: game,
      revision: 3,
      parts: [{ hash: hash(7), bytes: 12, rev: 3 }],
    })
    const imported = plan(row())
    expect(imported.objects.map((entry) => [entry.role, entry.sourceKey, entry.targetKey])).toEqual(
      [
        ['main', misplacedMain, adultKey('3.json.gz')],
        ['part', misplacedPart, adultKey(`parts/${hash(7)}.3.gz`)],
      ],
    )
    expect(imported.rows[0]?.set.storage_ref).toBe(adultKey('3.json.gz'))
    // O destino é o mesmo da linha bem guardada; a origem e o fecho (com o nome do mapeamento) não.
    const placed = plan(row({ storage_ref: `creations/adult/${adult}/studio/${game}/3.json.gz` }))
    expect(placed.objects.map((entry) => entry.targetKey)).toEqual(
      imported.objects.map((entry) => entry.targetKey),
    )
    expect(placed.objects.map((entry) => entry.sourceKey)).toEqual([
      `creations/adult/${adult}/studio/${game}/3.json.gz`,
      `creations/adult/${adult}/studio/${game}/parts/${hash(7)}.3.gz`,
    ])
    expect(
      misplacedPensaAdultGame(adultTarget, row({ storage_ref: placed.objects[0]?.sourceKey })),
    ).toBeNull()
    expect(imported.objects[0]?.closureHash).not.toBe(placed.objects[0]?.closureHash)
    expect(CREATION_HISTORY_PENSA_ADULT_MISPLACED).toBe('pensa-adult-misplaced-v1')
    // Determinístico: a mesma linha dá o mesmo plano.
    expect(
      plan(row({ id: imported.objects[0]?.rowId })).objects.map((entry) => entry.planHash),
    ).toEqual(imported.objects.map((entry) => entry.planHash))
    // Sem partes também vale.
    expect(plan(row({ parts: [], bytes: 40 })).objects.map((entry) => entry.sourceKey)).toEqual([
      misplacedMain,
    ])
  })

  test('a pré-cópia lê a ferramenta pela forma da chave (a fora do lugar é do Estúdio, não do jogo)', () => {
    expect(creationHistoryImportSourceTool(misplacedMain)).toBe('studio')
    expect(creationHistoryImportSourceTool(misplacedPart)).toBe('studio')
    expect(
      creationHistoryImportSourceTool(`creations/adult/${adult}/studio/${game}/3.json.gz`),
    ).toBe('studio')
    expect(creationHistoryImportSourceTool(`creations/${kid}/molda/m/2.json.gz`)).toBe('molda')
    expect(
      creationHistoryImportSourceTool(
        `creations/adult/${adult}/lesson-pinta/${randomUUID()}/1.json.gz`,
      ),
    ).toBe('lesson-pinta')
    // Cada objeto do plano tem a ferramenta da linha (a coluna da pré-cópia é um enum).
    expect(
      plan(row()).objects.map((entry) => creationHistoryImportSourceTool(entry.sourceKey)),
    ).toEqual(['studio', 'studio'])
  })

  test('qualquer outra forma segue key_unmappable', () => {
    const other = randomUUID()
    const refused: Record<string, unknown>[] = [
      // Outro item que não é o jogo do Pensa, ou o id do jogo fora do formato.
      { item_id: 'meu-jogo', storage_ref: `creations/${adult}/studio/meu-jogo/3.json.gz` },
      {
        item_id: `pensa-${randomUUID()}`,
        storage_ref: `creations/${adult}/studio/pensa-${randomUUID()}/3.json.gz`,
      },
      // Outra ferramenta, outra conta, outra revisão na chave.
      { tool: 'molda', storage_ref: `creations/${adult}/molda/${game}/3.json.gz` },
      { storage_ref: `creations/${other}/studio/${game}/3.json.gz` },
      { storage_ref: `creations/${adult}/studio/${game}/2.json.gz` },
      // A chave enviada (em voo) ou do Estúdio selado.
      { storage_ref: `creations/${adult}/studio/${game}/3.upload.gz` },
      { studio_seal_receipt: { gzipSha256: hash(1), manifestBytes: 40 } },
      // Uma parte de outra revisão, uma parte selada ou uma parte com campo a mais.
      { parts: [{ hash: hash(7), bytes: 12, rev: 2 }] },
      { parts: [{ hash: hash(7), bytes: 12, nonce: randomUUID(), gzipSha256: hash(2) }] },
      { parts: [{ hash: hash(7), bytes: 12, rev: 3, key: misplacedPart }] },
    ]
    for (const overrides of refused) {
      expect(misplacedPensaAdultGame(adultTarget, row(overrides))).toBeNull()
      expect(blocked(() => plan(row(overrides)))).toBe('key_unmappable')
    }
    // A linha Kids com a mesma chave é de outro sujeito: nunca o mapeamento do adulto.
    const kidsRow = row({ audience: 'kids', user_id: kid, account_id: parent })
    expect(misplacedPensaAdultGame(kidTarget, kidsRow)).toBeNull()
    expect(misplacedPensaAdultGame(adultTarget, row({ audience: 'kids' }))).toBeNull()
    // O alvo de outro adulto também não.
    const otherTarget = {
      ...adultTarget,
      identity: { kind: 'adult_account' as const, accountId: other },
    }
    expect(misplacedPensaAdultGame(otherTarget, row())).toBeNull()
    expect(blocked(() => plan(row(), otherTarget))).toBe('key_unmappable')
  })
})
