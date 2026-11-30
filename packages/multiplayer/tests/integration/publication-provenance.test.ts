import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { StudioPublicationProvenanceReplySchema } from '@sistemazero/core/multiplayer'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { createHubProvenanceRig } from '../../../hub/tests/helpers/studio-provenance'

test('a origem vem do SQL confirmado e a espécie de conta não vira perfil', async () => {
  const rig = await createHubProvenanceRig()
  try {
    const publication = await rig.publishFixture(),
      account = await rig.publishFixture({ identityKind: 'account', audience: 'adult' })
    const proof = await rig.proofs.readProvenance(publication.publicationId, 'kids')
    expect(proof).toMatchObject({
      status: 'available',
      proof: {
        publicationId: publication.publicationId,
        authorId: publication.input.authorId,
        accountId: publication.input.accountId,
        authorIdentity: 'profile',
        space: { kind: 'public', id: null },
      },
    })
    expect(await rig.proofs.readProvenance(account.publicationId, 'adult')).toMatchObject({
      status: 'available',
      proof: { authorIdentity: 'account' },
    })
    expect(await rig.proofs.readProvenance(publication.publicationId, 'adult')).toEqual({
      status: 'not-found',
    })
  } finally {
    await rig.dispose()
  }
}, 30_000)

test('origem legada e duas postagens com o mesmo identificador ficam sem resolução automática', async () => {
  const rig = await createHubProvenanceRig()
  try {
    const legacy = await rig.publishFixture({ identityKind: null }),
      current = await rig.publishFixture()
    expect(await rig.proofs.readProvenance(legacy.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'legacy-identity',
    })
    await rig.sql`insert into hub.threads(id,channel_id,author_id,author_account_id,title,slug,body,is_showcase,play_id,created_at,last_activity_at) values (${randomUUID()},${current.channelId},${current.input.authorId},${current.input.accountId},'Duplicado sintético',${randomUUID()},'',true,${current.publicationId},now(),now())`
    expect(await rig.proofs.readProvenance(current.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'ambiguous',
    })
  } finally {
    await rig.dispose()
  }
}, 30_000)

test('conteúdo oculto e escopo desconhecido não geram prova de hospedagem', async () => {
  const rig = await createHubProvenanceRig()
  try {
    const publication = await rig.publishFixture()
    await rig.sql`update hub.threads set status='hidden' where id=${publication.thread.id}`
    expect(await rig.proofs.readProvenance(publication.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'not-visible',
    })
    await rig.sql`update hub.threads set status='visible' where id=${publication.thread.id}`
    const slug = `private-scope-${randomUUID()}`
    await rig.sql`update hub.spaces set slug=${slug} where id=${publication.spaceId}`
    try {
      expect(await rig.proofs.readProvenance(publication.publicationId, 'kids')).toEqual({
        status: 'unresolved',
        reason: 'scope-unavailable',
      })
    } finally {
      await rig.sql`update hub.spaces set slug='mural-dos-criadores' where id=${publication.spaceId}`
    }
  } finally {
    await rig.dispose()
  }
}, 30_000)

test('uma postagem antiga no outro público também torna a origem ambígua', async () => {
  const rig = await createHubProvenanceRig()
  try {
    const current = await rig.publishFixture(),
      other = await rig.publishFixture({ audience: 'adult' })
    await rig.sql`insert into hub.threads(id,channel_id,author_id,author_account_id,title,slug,body,is_showcase,play_id,created_at,last_activity_at) values (${randomUUID()},${other.channelId},${other.input.authorId},${other.input.accountId},'Duplicado sintético',${randomUUID()},'',true,${current.publicationId},now(),now())`
    expect(await rig.proofs.readProvenance(current.publicationId, 'kids')).toEqual({
      status: 'unresolved',
      reason: 'ambiguous',
    })
  } finally {
    await rig.dispose()
  }
}, 30_000)

test('o endpoint real exige HMAC do corpo e não expõe nomes nem cache público', async () => {
  const rig = await createHubProvenanceRig()
  try {
    const publication = await rig.publishFixture(),
      node = await rig.listen(),
      path = '/hub/internal/studio-publication-provenance'
    const body = JSON.stringify({ publicationId: publication.publicationId, audience: 'kids' }),
      ts = Math.floor(Date.now() / 1000)
    const signature = signHmac(
      node.secret,
      canonicalHmacMessage({ method: 'POST', path, body }),
      ts,
    )
    const request = (payload: string, signed = true) =>
      fetch(node.url + path, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(signed ? { 'x-signature': `t=${ts},v1=${signature}` } : {}),
        },
        body: payload,
      })
    const response = await request(body)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const value = await response.json()
    expect(StudioPublicationProvenanceReplySchema.safeParse(value).success).toBe(true)
    expect(JSON.stringify(value)).not.toContain('Participante sintético')
    expect((await request(body, false)).status).toBe(401)
    expect((await request(body.replace(publication.publicationId, randomUUID()))).status).toBe(401)
  } finally {
    await rig.dispose()
  }
}, 30_000)
