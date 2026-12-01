import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import {
  captureFinancialSourceSnapshot,
  FINANCIAL_SOURCE_CAPTURE_LIMIT,
  FinancialSourceFactsSchema,
  FinancialSourceLookupRequestSchema,
  FinancialSourceSnapshotSchema,
  verifyCurrentFinancialSourceObservation,
  verifyFinancialSourceObservation,
} from './financial-source-snapshot'

const sourceId = '11111111-1111-4111-8111-111111111111',
  paymentId = '22222222-2222-4222-8222-222222222222'
function facts() {
  return {
    source: { kind: 'subscription', id: sourceId },
    consumerId: 'funnel',
    status: 'CANCELED',
    billingIntervalMonths: 1,
    renewalStoppedAt: '2026-11-30T10:00:00.000Z',
    purchaseContract: { version: 1, id: sourceId, hash: 'a'.repeat(64) },
    captures: [
      {
        paymentId,
        providerPaymentId: 'controlled-charge' as string | null,
        state: 'PAID',
        amountInCents: '9700',
        currency: 'BRL',
        paidAt: '2026-10-24T12:00:00.000Z',
        refundedAt: null,
        billingPeriod: { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' },
        ledgerConfirmed: true,
      },
    ],
  }
}

test('fatos financeiros são completos e separados da conta ainda não resolvida', () => {
  const value = FinancialSourceFactsSchema.parse(facts())
  expect(value.source).toEqual({ kind: 'subscription', id: sourceId })
  expect(value).not.toHaveProperty('accountId')
  expect(FinancialSourceFactsSchema.safeParse({ ...facts(), accountId: paymentId }).success).toBe(
    false,
  )
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...facts(),
      metadata: { email: 'private@example.invalid' },
    }).success,
  ).toBe(false)
  expect(FinancialSourceFactsSchema.safeParse({ ...facts(), purchaseContract: null }).success).toBe(
    true,
  )
})

test('initial identity is optional for old hashes, exact and restricted to recurring sources', async () => {
  const original = facts(),
    historical = await captureFinancialSourceSnapshot(original, {
      sourceVersion: 1,
      capturedAt: '2026-11-30T12:00:00.000Z',
    })
  expect(historical.snapshot.facts).not.toHaveProperty('initialPaymentId')
  expect(historical.contentHash).toBe(await sha256Hex(canonicalJson(original)))
  expect(
    FinancialSourceFactsSchema.parse({ ...original, initialPaymentId: paymentId }).initialPaymentId,
  ).toBe(paymentId)
  expect(
    FinancialSourceFactsSchema.safeParse({ ...original, captures: [], initialPaymentId: paymentId })
      .success,
  ).toBe(true)
  for (const initialPaymentId of [null, '', 'not-an-id'])
    expect(FinancialSourceFactsSchema.safeParse({ ...original, initialPaymentId }).success).toBe(
      false,
    )
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...original,
      source: { kind: 'payment', id: paymentId },
      status: 'PAID',
      billingIntervalMonths: null,
      renewalStoppedAt: null,
      captures: [{ ...original.captures[0], billingPeriod: null }],
      initialPaymentId: paymentId,
    }).success,
  ).toBe(false)
})

test.each([
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const)('unavailable %s is explicit missing evidence, retains its real header and never carries a partial capture set', async (reason) => {
  const original = facts()
  const unavailable = { ...original, unavailable: reason, captures: [] }
  expect(FinancialSourceFactsSchema.safeParse(unavailable).success).toBe(true)
  expect(FinancialSourceFactsSchema.safeParse({ ...original, unavailable: reason }).success).toBe(
    false,
  )
  const purchase = {
    ...unavailable,
    source: { kind: 'payment', id: paymentId },
    status: 'PAID',
    billingIntervalMonths: null,
    renewalStoppedAt: null,
  }
  const captured = await captureFinancialSourceSnapshot(purchase, {
    sourceVersion: 9,
    capturedAt: '2026-11-30T12:00:00.000Z',
  })
  expect(captured.snapshot.facts.status).toBe('PAID')
  expect(captured.snapshot.facts.captures).toEqual([])
  expect(captured.snapshot.facts.unavailable).toBe(reason)
  const noEvidence: Record<string, unknown> = { ...purchase }
  delete noEvidence.unavailable
  expect(FinancialSourceFactsSchema.safeParse(noEvidence).success).toBe(false)
})

test('availability absence keeps the exact historical facts/hash while null and unknown reasons fail closed', async () => {
  const original = facts(),
    captured = await captureFinancialSourceSnapshot(original, {
      sourceVersion: 1,
      capturedAt: '2026-11-30T12:00:00.000Z',
    })
  expect(captured.snapshot.facts).not.toHaveProperty('unavailable')
  expect(captured.contentHash).toBe(await sha256Hex(canonicalJson(original)))
  for (const unavailable of [null, false, '', 'UNKNOWN'])
    expect(
      FinancialSourceFactsSchema.safeParse({ ...original, captures: [], unavailable }).success,
    ).toBe(false)
})

test('current lookup binds actual source, configured owner, body hash and original lease without inventing a notice', async () => {
  const captured = await captureFinancialSourceSnapshot(facts(), {
    sourceVersion: 7,
    capturedAt: '2026-11-30T10:00:00.000Z',
  })
  const observation = {
    version: 1,
    reference: {
      version: 1,
      eventId: crypto.randomUUID(),
      source: captured.snapshot.facts.source,
      consumerId: 'funnel',
      sourceVersion: 7,
      snapshotHash: captured.snapshotHash,
    },
    snapshot: captured.snapshot,
    observedAt: '2026-11-30T10:00:01.000Z',
  }
  const input = {
    source: captured.snapshot.facts.source,
    expectedConsumerId: 'funnel',
    clock: () => new Date('2026-11-30T10:00:15.999Z'),
  }
  expect(
    (await verifyCurrentFinancialSourceObservation(observation, input)).reference.sourceVersion,
  ).toBe(7)
  expect(
    FinancialSourceLookupRequestSchema.safeParse({ source: input.source, consumerId: 'forged' })
      .success,
  ).toBe(false)
  await expect(
    verifyCurrentFinancialSourceObservation(observation, { ...input, expectedConsumerId: 'other' }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyCurrentFinancialSourceObservation(observation, {
      ...input,
      source: { kind: 'payment', id: sourceId },
    }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyCurrentFinancialSourceObservation(observation, {
      ...input,
      source: { ...input.source, id: paymentId },
    }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyCurrentFinancialSourceObservation(
      {
        ...observation,
        snapshot: {
          ...observation.snapshot,
          facts: { ...observation.snapshot.facts, status: 'EXPIRED' },
        },
      },
      input,
    ),
  ).rejects.toThrow('fonte')
  await expect(
    verifyCurrentFinancialSourceObservation(observation, {
      ...input,
      clock: () => new Date('2026-11-30T10:00:16.000Z'),
    }),
  ).rejects.toThrow('vencida')
  await expect(
    verifyCurrentFinancialSourceObservation(observation, {
      ...input,
      clock: () => new Date('2026-11-30T10:00:00.999Z'),
    }),
  ).rejects.toThrow('relógio')
})

test('hash de fatos não avança por horário da leitura; hash de snapshot vincula versão e captura', async () => {
  const input = facts(),
    one = await captureFinancialSourceSnapshot(input, {
      sourceVersion: 1,
      capturedAt: '2026-11-30T10:00:00.000Z',
    }),
    two = await captureFinancialSourceSnapshot(input, {
      sourceVersion: 2,
      capturedAt: '2026-11-30T11:00:00.000Z',
    })
  expect(one.contentHash).toBe(two.contentHash)
  expect(one.snapshotHash).not.toBe(two.snapshotHash)
  input.captures[0]!.ledgerConfirmed = false
  expect(one.snapshot.facts.captures[0]?.ledgerConfirmed).toBe(true)
  expect(
    (
      await captureFinancialSourceSnapshot(input, {
        sourceVersion: 3,
        capturedAt: '2026-11-30T11:00:00.000Z',
      })
    ).contentHash,
  ).not.toBe(one.contentHash)
})

test('fonte avulsa não usa assinatura fictícia nem aceita captura de outra compra', () => {
  const input = {
    ...facts(),
    source: { kind: 'payment', id: paymentId },
    status: 'PAID',
    billingIntervalMonths: null,
    renewalStoppedAt: null,
    captures: facts().captures.map((capture) => ({ ...capture, billingPeriod: null })),
  }
  expect(FinancialSourceFactsSchema.safeParse(input).success).toBe(true)
  expect(
    FinancialSourceFactsSchema.safeParse({ ...input, source: { kind: 'payment', id: sourceId } })
      .success,
  ).toBe(false)
  expect(FinancialSourceFactsSchema.safeParse({ ...input, billingIntervalMonths: 1 }).success).toBe(
    false,
  )
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...facts(),
      captures: [...facts().captures, ...facts().captures],
    }).success,
  ).toBe(false)
})

test('uma cobrança recorrente só comprova uma captura e confirmações exigem a identidade da origem', () => {
  const input = facts()
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...input,
      captures: [input.captures[0], { ...input.captures[0], paymentId: sourceId }],
    }).success,
  ).toBe(false)
  input.captures[0]!.providerPaymentId = null
  expect(FinancialSourceFactsSchema.safeParse(input).success).toBe(false)
  input.captures[0]!.ledgerConfirmed = false
  expect(FinancialSourceFactsSchema.safeParse(input).success).toBe(true)
})

test('snapshots recusam versões futuras, datas inválidas e fontes acima do limite sem truncamento', () => {
  const input = {
    version: 1,
    sourceVersion: 1,
    capturedAt: '2026-11-30T10:00:00.000Z',
    facts: facts(),
  }
  expect(FinancialSourceSnapshotSchema.safeParse({ ...input, version: 2 }).success).toBe(false)
  expect(
    FinancialSourceSnapshotSchema.safeParse({
      ...input,
      sourceVersion: Number.MAX_SAFE_INTEGER + 1,
    }).success,
  ).toBe(false)
  expect(
    FinancialSourceSnapshotSchema.safeParse({ ...input, capturedAt: 'not-a-date' }).success,
  ).toBe(false)
  const captures = Array.from({ length: FINANCIAL_SOURCE_CAPTURE_LIMIT + 1 }, (_, index) => ({
    ...facts().captures[0],
    paymentId: crypto.randomUUID(),
    providerPaymentId: `controlled-charge-${index}`,
  }))
  expect(FinancialSourceFactsSchema.safeParse({ ...facts(), captures }).success).toBe(false)
  expect(captures).toHaveLength(FINANCIAL_SOURCE_CAPTURE_LIMIT + 1)
  // Maximum count alone is insufficient: the complete wire must also fit 2 MiB.
  expect(
    FinancialSourceSnapshotSchema.safeParse({
      ...input,
      facts: {
        ...facts(),
        captures: captures.slice(0, FINANCIAL_SOURCE_CAPTURE_LIMIT).map((capture) => ({
          ...capture,
          providerPaymentId: `${capture.providerPaymentId}${'é'.repeat(200)}`.slice(0, 200),
        })),
      },
    }).success,
  ).toBe(false)
})

test('observação amarra fonte, versão, hash e relógio fresco após esperas; história paga não vence a cabeça atual', async () => {
  const value = await captureFinancialSourceSnapshot(facts(), {
    sourceVersion: 2,
    capturedAt: '2026-11-30T10:00:00.000Z',
  })
  const reference = {
    version: 1 as const,
    eventId: crypto.randomUUID(),
    source: value.snapshot.facts.source,
    consumerId: 'funnel',
    sourceVersion: 2,
    snapshotHash: value.snapshotHash,
  }
  const observation = {
    version: 1,
    reference,
    snapshot: value.snapshot,
    observedAt: '2026-11-30T10:00:01.000Z',
  }
  const historical = {
    ...reference,
    eventId: crypto.randomUUID(),
    sourceVersion: 1,
    snapshotHash: 'b'.repeat(64),
  }
  const input = {
    requested: historical,
    expectedConsumerId: 'funnel',
    clock: () => new Date('2026-11-30T10:00:15.999Z'),
  }
  expect((await verifyFinancialSourceObservation(observation, input)).reference.sourceVersion).toBe(
    2,
  )
  await expect(
    verifyFinancialSourceObservation(observation, {
      ...input,
      clock: () => new Date('2026-11-30T10:00:16.000Z'),
    }),
  ).rejects.toThrow('vencida')
  await expect(
    verifyFinancialSourceObservation(observation, {
      ...input,
      clock: () => new Date('2026-11-30T10:00:00.999Z'),
    }),
  ).rejects.toThrow('relógio')
  await expect(
    verifyFinancialSourceObservation(observation, { ...input, expectedConsumerId: 'other' }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyFinancialSourceObservation(observation, {
      ...input,
      requested: { ...reference, sourceVersion: 3 },
    }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyFinancialSourceObservation(observation, {
      ...input,
      requested: { ...reference, eventId: crypto.randomUUID() },
    }),
  ).rejects.toThrow('fonte')
  await expect(
    verifyFinancialSourceObservation(
      {
        ...observation,
        snapshot: { ...value.snapshot, facts: { ...value.snapshot.facts, status: 'EXPIRED' } },
      },
      input,
    ),
  ).rejects.toThrow('fonte')
})
