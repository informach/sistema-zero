import { expect, test } from 'bun:test'
import { sha256Hex } from '../creations/content-fingerprint'
import { type PublicationBinding, studioPublicationOwnerMaterial } from './publication-binding'
import {
  PublicationBindingEvidenceV2Schema,
  PublicationBindingReadSchema,
  PublicationBindingV2Schema,
  type PublicationBoundEvent,
  PublicationBoundEventSchema,
  publicationBindingEvidenceV2Material,
  readStoredPublicationBindingV2,
  StoredPublicationBindingV2Schema,
} from './publication-binding-v2'

const publicationId = '11111111-1111-4111-a111-111111111111'
const creatorAccount = '22222222-2222-4222-a222-222222222222'
const profileId = '33333333-3333-4333-a333-333333333333'
const receiptId = '44444444-4444-4444-a444-444444444444'
const revision = 'a'.repeat(64)

function evidence() {
  return PublicationBindingEvidenceV2Schema.parse({
    version: 2,
    author: { kind: 'learner_profile', profileId },
    proof: {
      version: 1,
      publicationId,
      reservationId: '55555555-5555-4555-a555-555555555555',
      threadId: '66666666-6666-4666-a666-666666666666',
      authorId: profileId,
      accountId: creatorAccount,
      authorIdentity: 'profile',
      audience: 'kids',
      snapshotHash: 'b'.repeat(64),
      context: { kind: 'free', audience: 'kids' },
      space: { kind: 'public', id: null },
    },
    artifact: {
      publicationId,
      revision,
      ownerHash: 'c'.repeat(64),
      sourceHash: 'd'.repeat(64),
      artifactHash: 'e'.repeat(64),
    },
  })
}

function binding() {
  return PublicationBindingV2Schema.parse({
    version: 2,
    publicationId,
    revision,
    author: { kind: 'learner_profile', profileId },
    ownershipVersion: 1,
    artifactOwnerHash: 'c'.repeat(64),
    audience: 'kids',
    space: { kind: 'public', id: null },
  })
}

async function receipt() {
  const body = evidence()
  return StoredPublicationBindingV2Schema.parse({
    version: 2,
    receiptId,
    receiptHash: await sha256Hex(publicationBindingEvidenceV2Material(body)),
    binding: binding(),
    evidence: body,
  })
}

test('o leitor preserva o vínculo antigo e seu material de owner, sem promoção implícita', () => {
  const legacy = {
    publicationId,
    revision,
    accountId: creatorAccount,
    profileId,
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'institution', id: creatorAccount },
  } satisfies PublicationBinding
  expect(PublicationBindingReadSchema.parse(legacy)).toEqual(legacy)
  expect(studioPublicationOwnerMaterial(profileId, creatorAccount)).toBe(
    `["studio-publication-v1","${creatorAccount}","${profileId}"]`,
  )
  expect(PublicationBindingReadSchema.safeParse({ ...legacy, version: 2 }).success).toBe(false)
  expect(PublicationBindingReadSchema.parse(binding())).toEqual(binding())
})

test('autor adulto usa conta e não recebe perfil fictício ou autoridade de responsável', () => {
  const child = binding()
  const adult = PublicationBindingV2Schema.parse({
    ...child,
    author: { kind: 'adult_account', accountId: profileId },
    audience: 'adult',
  })
  expect(adult.author).toEqual({ kind: 'adult_account', accountId: profileId })
  expect(adult.author).not.toEqual(child.author)
  for (const author of [
    { kind: 'adult_account', profileId },
    { kind: 'learner_profile', accountId: profileId },
    { kind: 'adult_account', accountId: profileId, profileId },
  ])
    expect(PublicationBindingV2Schema.safeParse({ ...child, author }).success).toBe(false)
})

test('a prova usa o namespace declarado, mesmo quando perfil e conta têm o mesmo UUID', () => {
  const body = evidence()
  const sameId = { ...body, proof: { ...body.proof, accountId: profileId } }
  expect(PublicationBindingEvidenceV2Schema.safeParse(sameId).success).toBe(true)
  expect(
    PublicationBindingEvidenceV2Schema.safeParse({
      ...sameId,
      author: { kind: 'adult_account', accountId: profileId },
    }).success,
  ).toBe(false)
  expect(
    PublicationBindingEvidenceV2Schema.safeParse({
      ...sameId,
      author: { kind: 'adult_account', accountId: profileId },
      proof: { ...sameId.proof, authorIdentity: 'account' },
    }).success,
  ).toBe(true)
})

test('autor e publicação da evidência precisam corresponder às fontes explícitas', () => {
  const body = evidence()
  for (const altered of [
    { ...body, author: { kind: 'learner_profile', profileId: creatorAccount } },
    { ...body, artifact: { ...body.artifact, publicationId: creatorAccount } },
    { ...body, proof: { ...body.proof, authorIdentity: 'account' } },
  ])
    expect(PublicationBindingEvidenceV2Schema.safeParse(altered).success).toBe(false)
})

test('v2 não transforma espaço institucional em Escola ou habilita novo público', () => {
  for (const space of [
    { kind: 'institution', id: creatorAccount },
    { kind: 'school', id: creatorAccount },
    { kind: 'public', id: creatorAccount },
    { kind: 'family', id: null },
  ]) {
    expect(PublicationBindingV2Schema.safeParse({ ...binding(), space }).success).toBe(false)
    const body = evidence()
    expect(
      PublicationBindingEvidenceV2Schema.safeParse({
        ...body,
        proof: { ...body.proof, space },
      }).success,
    ).toBe(false)
  }
})

test('recibo correlaciona revisão, autor, audiência, espaço e owner do artefato', async () => {
  const stored = await receipt()
  const original = stored.binding
  for (const changed of [
    { ...original, publicationId: creatorAccount },
    { ...original, revision: 'f'.repeat(64) },
    { ...original, author: { kind: 'adult_account', accountId: profileId } },
    { ...original, audience: 'adult' },
    { ...original, space: { kind: 'family', id: creatorAccount } },
    { ...original, artifactOwnerHash: 'f'.repeat(64) },
  ])
    expect(
      StoredPublicationBindingV2Schema.safeParse({ ...stored, binding: changed }).success,
    ).toBe(false)
})

test('recibo adulto e contexto de aula familiar conservam a mesma correlação', async () => {
  const original = evidence()
  const author = { kind: 'adult_account', accountId: creatorAccount } as const
  const familySpace = { kind: 'family', id: creatorAccount } as const
  const body = PublicationBindingEvidenceV2Schema.parse({
    ...original,
    author,
    proof: {
      ...original.proof,
      authorIdentity: 'account',
      authorId: creatorAccount,
      audience: 'adult',
      context: { kind: 'lesson', lessonId: publicationId, blockId: receiptId },
      space: familySpace,
    },
  })
  const stored = {
    version: 2,
    receiptId,
    receiptHash: await sha256Hex(publicationBindingEvidenceV2Material(body)),
    binding: { ...binding(), author, audience: 'adult', space: familySpace },
    evidence: body,
  }
  const read = await readStoredPublicationBindingV2(stored)
  expect(read?.binding.author).toEqual(author)
  expect(read?.evidence.proof.context).toEqual(body.proof.context)
  expect(read?.binding.space).toEqual(familySpace)
})

test('SHA-256 cobre a evidência integral com domínio e versão próprios', async () => {
  const stored = await receipt()
  expect(await readStoredPublicationBindingV2(stored)).toEqual(stored)
  expect(publicationBindingEvidenceV2Material(stored.evidence)).toStartWith(
    '["studio-publication-binding-evidence",2,',
  )
  for (const changed of [
    { ...stored, receiptHash: '0'.repeat(64) },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        artifact: { ...stored.evidence.artifact, sourceHash: 'f'.repeat(64) },
      },
    },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        artifact: { ...stored.evidence.artifact, artifactHash: 'f'.repeat(64) },
      },
    },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        proof: { ...stored.evidence.proof, snapshotHash: 'f'.repeat(64) },
      },
    },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        proof: { ...stored.evidence.proof, reservationId: creatorAccount },
      },
    },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        proof: { ...stored.evidence.proof, accountId: receiptId },
      },
    },
    {
      ...stored,
      evidence: {
        ...stored.evidence,
        proof: {
          ...stored.evidence.proof,
          context: { kind: 'lesson', lessonId: publicationId, blockId: receiptId },
        },
      },
    },
  ])
    expect(await readStoredPublicationBindingV2(changed)).toBeNull()
})

test('a ordem de chaves não altera o material e os hashes não são intercambiáveis', () => {
  const body = evidence()
  const reordered = {
    artifact: { ...body.artifact },
    proof: { ...body.proof },
    author: { ...body.author },
    version: body.version,
  }
  expect(publicationBindingEvidenceV2Material(reordered)).toBe(
    publicationBindingEvidenceV2Material(body),
  )
  expect(body.proof.snapshotHash).not.toBe(body.artifact.sourceHash)
  expect(body.artifact.sourceHash).not.toBe(body.artifact.artifactHash)
})

test('r1 conserva sua prova e seu owner depois de publicar r2', async () => {
  const r1 = await receipt()
  const body = evidence()
  const second = PublicationBindingEvidenceV2Schema.parse({
    ...body,
    artifact: { ...body.artifact, revision: 'f'.repeat(64), sourceHash: '1'.repeat(64) },
    proof: { ...body.proof, snapshotHash: '2'.repeat(64) },
  })
  const r2 = StoredPublicationBindingV2Schema.parse({
    ...r1,
    receiptId: creatorAccount,
    receiptHash: await sha256Hex(publicationBindingEvidenceV2Material(second)),
    binding: { ...r1.binding, revision: 'f'.repeat(64), ownershipVersion: 2 },
    evidence: second,
  })
  expect(await readStoredPublicationBindingV2(r2)).toEqual(r2)
  expect(await readStoredPublicationBindingV2(r1)).toEqual(r1)
  expect(r1.evidence.proof.snapshotHash).toBe('b'.repeat(64))
  expect(r1.binding.artifactOwnerHash).toBe('c'.repeat(64))
})

test('troca de responsável ou pagador não é campo de autoria ou recibo', async () => {
  const stored = await receipt()
  for (const extra of [
    { currentGuardianAccountId: creatorAccount },
    { payerAccountId: creatorAccount },
    { profileId },
    { accountId: creatorAccount },
    { allowed: true },
    { canHost: true },
    { accessToken: 'segredo' },
    { email: 'pessoa@example.test' },
  ]) {
    expect(PublicationBindingV2Schema.safeParse({ ...stored.binding, ...extra }).success).toBe(
      false,
    )
    expect(StoredPublicationBindingV2Schema.safeParse({ ...stored, ...extra }).success).toBe(false)
  }
})

test('a leitura captura o corpo antes do cálculo assíncrono, sem usar mutação posterior', async () => {
  const stored = structuredClone(await receipt())
  const original = structuredClone(stored)
  const reading = readStoredPublicationBindingV2(stored)
  stored.evidence.proof.snapshotHash = 'f'.repeat(64)
  expect(await reading).toEqual(original)
})

test('recusa revisão arbitrária, versão futura, hash inválido e versões inseguras', async () => {
  const original = binding()
  for (const changed of [
    { ...original, version: 3 },
    { ...original, revision: 'revisao-livre' },
    { ...original, artifactOwnerHash: 'a'.repeat(63) },
    { ...original, ownershipVersion: 0 },
    { ...original, ownershipVersion: 1.5 },
    { ...original, ownershipVersion: Number.MAX_SAFE_INTEGER + 1 },
  ])
    expect(PublicationBindingReadSchema.safeParse(changed).success).toBe(false)
  expect(await readStoredPublicationBindingV2(null)).toBeNull()
})

test('os eventos distinguem legado e sujeito nativo sem mudar o payload v1', async () => {
  const legacy = {
    version: 1,
    publicationId,
    revision,
    accountId: creatorAccount,
    profileId,
    audience: 'kids',
    receiptHash: 'b'.repeat(64),
    ownershipVersion: 1,
  } satisfies PublicationBoundEvent
  expect(PublicationBoundEventSchema.parse(legacy)).toEqual(legacy)
  const stored = await receipt()
  const native = {
    version: 2,
    binding: stored.binding,
    receiptId,
    receiptHash: stored.receiptHash,
  } satisfies PublicationBoundEvent
  expect(PublicationBoundEventSchema.parse(native)).toEqual(native)
  for (const changed of [
    { ...legacy, version: 2 },
    { ...native, version: 3 },
    { ...native, profileId },
    { ...native, receiptHash: '' },
  ])
    expect(PublicationBoundEventSchema.safeParse(changed).success).toBe(false)
})
