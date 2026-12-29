/** Produtor Auth, transporte autenticado e efeitos Members reais em bancos descartáveis. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { LearnerMaterializationV2CommandSchema } from '@sistemazero/core/profile-admission/materialization-v2'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { DrizzleFamilyAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/family-admission.repository'
import { profileAdmissions } from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('materialização V2 com Auth e Members reais', () => {
  let s: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco ausente.')
    s = await startP102Stack(configured)
  }, 240000)
  afterAll(async () => {
    await s?.stop()
  }, 60000)
  test('criação original UTC6 chega à âncora antes de ready e permite persona sem primeira escrita', async () => {
    if (!s) throw new Error('Stack ausente.')
    const home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    // Variação factual da fixture: ambos os fatos da mesma criação recebem microssegundos reais no SQL.
    await s.sql`update auth.profiles set created_at=date_trunc('second',created_at)+interval '0.123456 seconds' where id=${profileId}::uuid`
    await s.sql`update auth.profile_creation_intents i set created_at=p.created_at from auth.profiles p where p.id=i.profile_id and p.id=${profileId}::uuid`
    const repo = new DrizzleFamilyAdmissionRepository(s.db, () => new Date()),
      at = new Date(),
      job = await repo.claim(at, new Date(at.getTime() + 30000), profileId)
    if (!job) throw new Error('Comando aceito ausente.')
    expect(
      LearnerMaterializationV2CommandSchema.parse(job.materialization).authProfileCreatedAtUTC6,
    ).toEndWith('.123456Z')
    // A lease abandonada simula queda do primeiro worker antes do efeito; o comando persistido não muda.
    await s.db
      .update(profileAdmissions)
      .set({ leaseUntil: new Date(0) })
      .where(eq(profileAdmissions.profileId, profileId))
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const [actual] =
      await s.membersSql`select to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth,creator_account_snapshot_id as origin,source_frame_sha256 as source from members.creation_subject_generations where subject_kind='learner_profile' and subject_id=${profileId}::uuid`
    expect(actual).toEqual({
      birth: job.materialization.authProfileCreatedAtUTC6,
      origin: home.principalId,
      source: job.materialization.sourceHash,
    })
    const [operation] =
      await s.membersSql`select count(*)::int as count,min(first_policy_version)::int as version from members.learner_materialization_operations where profile_id=${profileId}::uuid`
    expect(operation).toEqual({ count: 1, version: 1 })
    const study = await s.studySession(home.principalId, profileId),
      headers = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': home.principalId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        'x-auth-kids-session-id': study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    const before =
      await s.membersSql`select count(*)::int as count from members.avatar_configs where user_id=${profileId}::uuid`
    expect(before[0]?.count).toBe(0)
    const response = await s.membersRequest('/members/avatar', { headers })
    expect({ status: response.status, body: await response.json() }).toMatchObject({ status: 200 })
    expect(
      (
        await s.membersSql`select count(*)::int as count from members.avatar_configs where user_id=${profileId}::uuid`
      )[0]?.count,
    ).toBe(0)
  }, 60000)
})
