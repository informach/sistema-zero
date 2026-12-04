import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { COMMUNITY_AGREEMENT } from '@sistemazero/core/community-agreements'
import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { eq, sql } from 'drizzle-orm'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleCommunityAgreementsRepository } from '../../src/infrastructure/persistence/drizzle/community-agreements.repository'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import { DrizzleReactionRepository } from '../../src/infrastructure/persistence/drizzle/reaction.repository'
import {
  channels,
  comments,
  communityAgreementReceipts,
  generalContentSubjects,
  reactions,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { familyShowcaseHubFixture } from '../support/family-showcase-v2-fixture'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

const base =
  process.env.COMMUNITY_AGREEMENTS_TEST_DATABASE_URL ??
  process.env.HUB_GENERAL_TEST_DATABASE_URL ??
  process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
/** SQL real; a identidade deste arquivo é um frame sintético explicitamente capturado. */
describe.skipIf(!base)('aceite da comunidade: efeito SQL atômico', () => {
  let fixture: Awaited<ReturnType<typeof familyShowcaseHubFixture>>
  let channelId: string
  beforeAll(async () => {
    if (!base) throw new Error('Banco local obrigatório.')
    fixture = await familyShowcaseHubFixture(base)
    const spaceId = randomUUID(),
      now = new Date()
    channelId = randomUUID()
    await fixture.connection.db.insert(spaces).values({
      id: spaceId,
      slug: CREATOR_CLUB_SLUGS.adult,
      name: 'Comunidade',
      audience: 'adult',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await fixture.connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: 'familias',
      name: 'Famílias',
      createdAt: now,
      updatedAt: now,
    })
  }, 60000)
  afterAll(async () => {
    await fixture?.close()
  })
  const rejected = (work: Promise<unknown>) =>
    work.then(
      () => ({ code: 'unexpected_success' }),
      (error: unknown) => error,
    )
  const command = () => ({
    operationId: randomUUID(),
    version: COMMUNITY_AGREEMENT.version,
    documentHash: COMMUNITY_AGREEMENT.documentHash,
  })
  const store = () => new DrizzleCommunityAgreementsRepository(fixture.connection.db)
  const current = () => hubGeneralIdentityFixture()
  async function post(ids: ReturnType<typeof current>, target = channelId) {
    const id = randomUUID()
    return new DrizzleGeneralThreadRepository(fixture.connection.db).createThread({
      context: ids.adult(),
      id,
      channelId: target,
      authorId: ids.same,
      authorAccountId: ids.same,
      authorDisplayName: 'Apelido',
      authorPublic: true,
      title: 'Título',
      slug: id,
      body: 'Texto',
      status: 'visible',
      attachmentIds: [],
      now: new Date(),
    })
  }
  async function seededThread() {
    const id = randomUUID(),
      now = new Date()
    await fixture.connection.db.insert(threads).values({
      id,
      channelId,
      authorId: randomUUID(),
      title: 'Outro tópico',
      slug: id,
      body: 'Texto',
      status: 'visible',
      createdAt: now,
      lastActivityAt: now,
    })
    return id
  }
  test('chamada direta não grava tópico sem aceite, inclusive equipe', async () => {
    const ids = hubGeneralIdentityFixture(),
      repo = new DrizzleGeneralThreadRepository(fixture.connection.db)
    for (const role of ['customer', 'admin'] as const) {
      const id = randomUUID()
      expect(
        await rejected(
          repo.createThread({
            context: ids.adult(role),
            id,
            channelId,
            authorId: ids.same,
            authorAccountId: ids.same,
            authorDisplayName: 'Apelido',
            authorPublic: true,
            title: 'Título',
            slug: id,
            body: 'Texto',
            status: 'visible',
            attachmentIds: [],
            now: new Date(),
          }),
        ),
      ).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    }
  })
  test('recibo libera tópico/comentário/reação e replay exato não altera aceite', async () => {
    const ids = current(),
      cmd = command(),
      repo = store(),
      first = await repo.accept(ids.adult(), cmd)
    expect(await repo.accept(ids.adult(), cmd)).toEqual(first)
    expect(await repo.read(ids.adult())).toEqual(first)
    const topic = await post(ids)
    const comment = await new DrizzleGeneralThreadRepository(fixture.connection.db).createComment({
      context: ids.adult(),
      id: randomUUID(),
      threadId: topic.id,
      expectedChannelId: channelId,
      allowLocked: false,
      authorId: ids.same,
      authorAccountId: ids.same,
      authorDisplayName: 'Apelido',
      authorPublic: true,
      body: 'Resposta',
      status: 'visible',
      replyToId: null,
      attachmentIds: [],
      now: new Date(),
    })
    expect(comment.threadId).toBe(topic.id)
    await new DrizzleReactionRepository(fixture.connection.db).add(
      'thread',
      topic.id,
      ids.same,
      '👍',
      new Date(),
      { kind: 'channel', channelId },
      ids.adult(),
    )
    expect(
      (await fixture.connection.db.select().from(reactions).where(eq(reactions.userId, ids.same)))
        .length,
    ).toBe(1)
    expect(
      (
        await fixture.connection.db
          .select()
          .from(communityAgreementReceipts)
          .where(eq(communityAgreementReceipts.accountId, ids.same))
      ).length,
    ).toBe(1)
    expect(Object.keys(first).sort()).toEqual([
      'acceptedAt',
      'documentHash',
      'operationId',
      'version',
    ])
  })
  test('sem recibo comentário e reação são recusados antes de efeitos', async () => {
    const ids = current(),
      threadId = await seededThread(),
      repo = new DrizzleGeneralThreadRepository(fixture.connection.db)
    const outcome = await repo
      .createComment({
        context: ids.adult(),
        id: randomUUID(),
        threadId,
        expectedChannelId: channelId,
        allowLocked: false,
        authorId: ids.same,
        authorAccountId: ids.same,
        authorDisplayName: 'Apelido',
        authorPublic: true,
        body: 'Resposta',
        status: 'visible',
        replyToId: null,
        attachmentIds: [],
        now: new Date(),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(outcome).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    expect(
      await rejected(
        new DrizzleReactionRepository(fixture.connection.db).add(
          'thread',
          threadId,
          ids.same,
          '👍',
          new Date(),
          { kind: 'channel', channelId },
          ids.adult(),
        ),
      ),
    ).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    expect(
      await fixture.connection.db.select().from(comments).where(eq(comments.authorId, ids.same)),
    ).toHaveLength(0)
    expect(
      await fixture.connection.db.select().from(reactions).where(eq(reactions.userId, ids.same)),
    ).toHaveLength(0)
  })
  test('hash/versão/operação de outro sujeito e geração não transferem o aceite', async () => {
    const ids = current(),
      cmd = command(),
      repo = store()
    expect(
      await rejected(repo.accept(ids.adult(), { ...cmd, documentHash: 'a'.repeat(64) })),
    ).toMatchObject({ code: 'COMMUNITY_AGREEMENT_CONFLICT' })
    expect(await rejected(repo.accept(ids.adult(), { ...cmd, version: 'antiga' }))).toMatchObject({
      code: 'COMMUNITY_AGREEMENT_CONFLICT',
    })
    await repo.accept(ids.adult(), cmd)
    expect(await rejected(repo.accept(current().adult(), cmd))).toMatchObject({
      code: 'COMMUNITY_AGREEMENT_CONFLICT',
    })
    const reused = hubGeneralIdentityFixture(ids.same, '2026-01-01T00:00:00.123457Z')
    expect(await repo.read(reused.adult())).toBeNull()
    expect(await rejected(post(reused))).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    expect(await rejected(repo.read(ids.child()))).toMatchObject({
      code: 'HUB_ACTOR_IDENTITY_DENIED',
    })
    expect(await rejected(repo.accept(ids.child(), command()))).toMatchObject({
      code: 'HUB_ACTOR_IDENTITY_DENIED',
    })
  })
  test('outro espaço e Mural não exigem aceite; remover reação também independe', async () => {
    const ids = current(),
      spaceId = randomUUID(),
      channel = randomUUID(),
      now = new Date()
    await fixture.connection.db.insert(spaces).values({
      id: spaceId,
      slug: `mural-${spaceId}`,
      name: 'Mural',
      audience: 'adult',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await fixture.connection.db.insert(channels).values({
      id: channel,
      spaceId,
      slug: channel,
      name: 'Parede',
      createdAt: now,
      updatedAt: now,
    })
    expect((await post(ids, channel)).authorId).toBe(ids.same)
    const threadId = await seededThread(),
      reaction = new DrizzleReactionRepository(fixture.connection.db)
    await fixture.connection.db.insert(reactions).values({
      id: randomUUID(),
      userId: ids.same,
      targetType: 'thread',
      targetId: threadId,
      emoji: '👍',
      subjectKind: 'adult_account',
      creatorAccountSnapshotId: ids.same,
      subjectCreatedAt: null,
      createdAt: now,
    })
    expect(
      await reaction.remove(
        'thread',
        threadId,
        ids.same,
        '👍',
        { kind: 'channel', channelId },
        ids.adult(),
      ),
    ).toBe(true)
  })
  test('corrupção de recibo falha fechada e não cria tópico/binding', async () => {
    const ids = current(),
      cmd = command()
    await store().accept(ids.adult(), cmd)
    await fixture.connection.db
      .update(communityAgreementReceipts)
      .set({ receiptHash: '0'.repeat(64) })
      .where(eq(communityAgreementReceipts.operationId, cmd.operationId))
    expect(await rejected(post(ids))).toMatchObject({ code: 'COMMUNITY_AGREEMENT_CONFLICT' })
    expect(
      await fixture.connection.db.select().from(threads).where(eq(threads.authorId, ids.same)),
    ).toHaveLength(0)
    expect(
      await fixture.connection.db
        .select()
        .from(generalContentSubjects)
        .where(eq(generalContentSubjects.subjectId, ids.same)),
    ).toHaveLength(0)
  })
  test('exclusão privada apaga recibo e cerca impede ressuscitar com JWT ainda vivo', async () => {
    const ids = current(),
      repo = store()
    await repo.accept(ids.adult(), command())
    const result = await new DrizzleAdultRemovalPeerRepository(
      fixture.connection.db,
      () => new Date(),
    ).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'hub',
        operationId: randomUUID(),
        target: { kind: 'adult_account', accountId: ids.same },
        expectedPurposeHash: 'a'.repeat(64),
      },
      () => Date.now(),
    )
    expect(result.deleted.community_agreement_receipts).toBe(1)
    expect(
      await fixture.connection.db
        .select()
        .from(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.accountId, ids.same)),
    ).toHaveLength(0)
    expect(await rejected(repo.accept(ids.adult(), command()))).toMatchObject({
      code: 'POSTING_NOT_ALLOWED',
    })
    const other = current()
    await repo.accept(other.adult(), command())
    await new DrizzleUserDataPurgeRepository(fixture.connection.db).purgeForUser(
      [other.same],
      other.same,
    )
    expect(
      await fixture.connection.db
        .select()
        .from(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.accountId, other.same)),
    ).toHaveLength(0)
  })
  test('aceites concorrentes e publicação usam a mesma trava de sujeito; sem recibo parcial', async () => {
    const ids = current(),
      cmd = command(),
      repo = store()
    const [one, two] = await Promise.all([
      repo.accept(ids.adult(), cmd),
      repo.accept(ids.adult(), cmd),
    ])
    expect(one).toEqual(two)
    expect(
      await fixture.connection.db
        .select()
        .from(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.accountId, ids.same)),
    ).toHaveLength(1)
    const result = await Promise.all([repo.accept(ids.adult(), command()), post(ids)])
    expect(result[1].authorId).toBe(ids.same)
  })
  test('editar autoria anterior exige versão atual; moderação alheia não vira autoria nova', async () => {
    const ids = current(),
      cmd = command(),
      repo = store(),
      content = new DrizzleGeneralThreadRepository(fixture.connection.db)
    await repo.accept(ids.adult(), cmd)
    const topic = await post(ids),
      comment = await content.createComment({
        context: ids.adult(),
        id: randomUUID(),
        threadId: topic.id,
        expectedChannelId: channelId,
        allowLocked: false,
        authorId: ids.same,
        authorAccountId: ids.same,
        authorDisplayName: 'Apelido',
        authorPublic: true,
        body: 'Resposta',
        status: 'visible',
        replyToId: null,
        attachmentIds: [],
        now: new Date(),
      })
    // Simula recibo histórico de outra versão; não fabrica aceite atual.
    await fixture.connection.db
      .update(communityAgreementReceipts)
      .set({ version: 'historical-v0' })
      .where(eq(communityAgreementReceipts.operationId, cmd.operationId))
    expect(
      await rejected(content.updateThread({ ...topic, body: 'Texto novo' }, ids.adult())),
    ).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    expect(
      await rejected(
        content.updateComment({ ...comment, body: 'Resposta nova' }, channelId, ids.adult()),
      ),
    ).toMatchObject({ code: 'COMMUNITY_AGREEMENT_REQUIRED' })
    expect((await content.findThreadById(topic.id, ids.adult()))?.body).toBe('Texto')
    const moderator = current()
    expect(
      await content.updateThread(
        { ...topic, body: 'Intervenção administrativa' },
        moderator.adult('admin'),
      ),
    ).toBe(true)
    await repo.accept(ids.adult(), command())
    expect(
      await content.updateComment({ ...comment, body: 'Resposta aceita' }, channelId, ids.adult()),
    ).toBe(true)
  })
  test('schema recusa namespace infantil/NULL/hash inválido e data não finita', async () => {
    const ids = current(),
      cmd = command()
    await store().accept(ids.adult(), cmd)
    for (const patch of [
      sql`subject_kind='learner_profile'`,
      sql`account_id=null`,
      sql`receipt_hash='invalid'`,
      sql`accepted_at='infinity'::timestamptz`,
      sql`auth_created_at_utc6='infinity'`,
    ]) {
      const result = await fixture.connection.db
        .execute(
          sql`update hub.community_agreement_receipts set ${patch} where operation_id=${cmd.operationId}::uuid`,
        )
        .then(
          () => false,
          () => true,
        )
      expect(result).toBe(true)
    }
    expect((await store().read(ids.adult()))?.operationId).toBe(cmd.operationId)
  })
  test('expiração após INSERT reverte recibo inteiro sem renovar janela', async () => {
    const ids = current(),
      cmd = command(),
      key = 260026
    const release = await fixture.connection.sql.reserve()
    await release`begin`
    await release`select pg_advisory_xact_lock(${key})`
    await fixture.connection.sql.unsafe(
      `create function hub.expire_agreement_test() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(${key}); return new; end $$; create trigger expire_agreement_test before insert on hub.community_agreement_receipts for each row execute function hub.expire_agreement_test()`,
    )
    const work = rejected(store().accept(ids.adult(), cmd))
    try {
      let waiting = false
      const until = Date.now() + 1500
      while (Date.now() < until) {
        const rows = await fixture.connection
          .sql`select count(*)::int n from pg_locks where locktype='advisory' and not granted and objid=${key}::oid and database=(select oid from pg_database where datname=current_database())`
        if (rows[0]?.n) {
          waiting = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waiting).toBe(true)
      ids.setTime(ids.started + 2001)
      await release`commit`
      expect(await work).toMatchObject({ code: 'HUB_ACTOR_IDENTITY_UNAVAILABLE' })
      expect(
        await fixture.connection.db
          .select()
          .from(communityAgreementReceipts)
          .where(eq(communityAgreementReceipts.operationId, cmd.operationId)),
      ).toHaveLength(0)
    } finally {
      await release`rollback`
      release.release()
      await fixture.connection.sql.unsafe(
        'drop trigger expire_agreement_test on hub.community_agreement_receipts;drop function hub.expire_agreement_test()',
      )
    }
  })
})
