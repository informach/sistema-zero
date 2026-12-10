import { randomUUID } from 'node:crypto'
import { insertCreationSubjectGenerationOn } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation-sql'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { insertCreationSubjectGenerationFixture } from './creation-subject-generation-fixture'

/**
 * Virada, lote V0: um conjunto descartável e rotulado de linhas SQL para o inventário (não é
 * autoridade do Auth nem de bytes). Só roda em banco novo do harness `openAccessRightsDatabase`.
 *
 * - adulto A: Estúdio vivo (100 bytes), Molda em lápide, uma cópia de galeria retirada e histórico
 *   adulto sem âncora (`adult_journey_reached`);
 * - perfil K1 (criador P): com âncora e linha canônica da família; Estúdio vivo (200 bytes) com
 *   reserva em voo, piso, cabeça e objeto selados, vínculo de reserva e uma cópia de galeria aberta;
 * - perfil K2 (P): sem âncora, com histórico (`usage_time_days`); Molda (300 bytes), unidade do Pinta
 *   em coleta (em voo) e um objeto do Pinta;
 * - perfil K3: da escola (linha canônica institucional, marcador e âncora institucional) com uma
 *   criação canônica (o canário), sem V1;
 * - perfil K4 (P): cercado pela exclusão depois de gravar;
 * - perfil K5 (P): com apagamento registrado (as linhas V1 ficaram, como na pausa);
 * - perfil K6: duas contas de origem diferentes (conflito);
 * - perfil K7: o mesmo UUID do adulto A (perfil-padrão antigo);
 * - histórico solto do usuário O (sem V1): plano, dois itens, uma decisão atribuída com vínculo
 *   revisado e uma em revisão (`orphan`) com a cabeça.
 */
export const INVENTORY_BIRTH = '2026-11-01T12:00:00.123456Z'

export async function seedCreationCutInventoryFixture(connection: DbConnection) {
  const q = connection.sql
  const at = '2026-12-06T12:00:00.000Z'
  const later = '2027-12-06T12:00:00.000Z'
  const ids = {
    adult: randomUUID(),
    parent: randomUUID(),
    otherParent: randomUUID(),
    k1: randomUUID(),
    k2: randomUUID(),
    k3: randomUUID(),
    k4: randomUUID(),
    k5: randomUUID(),
    k6: randomUUID(),
    orphan: randomUUID(),
    institution: randomUUID(),
    registration: randomUUID(),
  }
  const v1 = (input: {
    audience: 'kids' | 'adult'
    user: string
    account: string
    tool: string
    item: string
    bytes: number
    deleted?: boolean
    pending?: boolean
  }) =>
    q`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes,deleted_at,pending_revision,last_reserved_revision,pending_bytes)
    values (${randomUUID()},${input.audience},${input.user},${input.account},${input.tool},${input.item},'Obra','pro',${at},${at},${at},1,
      ${input.deleted ? null : `creations/${input.user}/${input.tool}/${input.item}/1.json.gz`},1,${input.deleted ? 0 : input.bytes},
      ${input.deleted ? at : null},${input.pending ? 2 : null},${input.pending ? 2 : 0},${input.pending ? 10 : null})`

  // Adulto A.
  await v1({
    audience: 'adult',
    user: ids.adult,
    account: ids.adult,
    tool: 'studio',
    item: 'a-estudio',
    bytes: 100,
  })
  await v1({
    audience: 'adult',
    user: ids.adult,
    account: ids.adult,
    tool: 'molda',
    item: 'a-molda',
    bytes: 0,
    deleted: true,
  })
  await q`insert into members.adult_journey_reached (user_id,position,policy_version,reached_at,updated_at)
    values (${ids.adult},1,1,${at},${at})`
  await q`insert into members.gallery_copy_attempts (generation,account_id,user_id,subject_kind,block_id,snapshot,created_at,expires_at,not_before,retired_at)
    values (${randomUUID()},${ids.adult},${ids.adult},'adult_account',${randomUUID()},${JSON.stringify({ kind: 'gallery-delivery', version: 1, requestId: randomUUID(), tool: 'studio', items: [] })}::jsonb,${at},${at},${at},${at})`

  // K1: com âncora, linha canônica da família e uma reserva em voo.
  await v1({
    audience: 'kids',
    user: ids.k1,
    account: ids.parent,
    tool: 'studio',
    item: 'k1-estudio',
    bytes: 200,
    pending: true,
  })
  await q`insert into members.creation_inventory_floors (user_id,account_id,audience,tool,required_version)
    values (${ids.k1},${ids.parent},'kids','studio',1)`
  await q.begin(async (tx) => {
    await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
    await tx`insert into members.studio_sealed_heads (user_id,account_id,audience,item_id,generation)
      values (${ids.k1},${ids.parent},'kids','k1-estudio',${randomUUID()})`
  })
  await q`insert into members.studio_sealed_objects (id,user_id,account_id,audience,item_id,object_key,not_before)
    values (${randomUUID()},${ids.k1},${ids.parent},'kids','k1-estudio',${`creations/${ids.k1}/studio/k1-estudio/seals/${randomUUID()}/upload/project.gz`},${at})`
  await q`insert into members.creation_subject_bindings (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,bound_at,binding_hash)
    values (${ids.k1},'kids','item','studio','k1-estudio','learner_profile',${ids.parent},'native_reservation',${at},${'a'.repeat(64)})`
  await q`insert into members.gallery_copy_attempts (generation,account_id,user_id,subject_kind,block_id,snapshot,created_at,expires_at,not_before)
    values (${randomUUID()},${ids.parent},${ids.k1},'learner_profile',${randomUUID()},${JSON.stringify({ kind: 'gallery-delivery', version: 1, requestId: randomUUID(), tool: 'studio', items: [] })}::jsonb,${at},${later},${later})`
  await q`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,created_at)
    values (${ids.k1},${ids.parent},${at})`
  await insertCreationSubjectGenerationFixture(connection.db, {
    identity: { kind: 'learner_profile', profileId: ids.k1, creatorAccountSnapshotId: ids.parent },
    authCreatedAtUTC6: INVENTORY_BIRTH,
    acceptedAt: new Date(at),
  })

  // K2: sem âncora e com histórico; unidade do Pinta em voo.
  await v1({
    audience: 'kids',
    user: ids.k2,
    account: ids.parent,
    tool: 'molda',
    item: 'k2-molda',
    bytes: 300,
  })
  await q`insert into members.usage_time_days (user_id,account_id,day,updated_at)
    values (${ids.k2},${ids.parent},'2026-12-01',${at})`
  await q`insert into members.pinta_causal_units (user_id,account_id,audience,op_id,intent_hash,state,expires_at)
    values (${ids.k2},${ids.parent},'kids',${randomUUID()},${'c'.repeat(64)},'collecting',${later})`
  await q`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
    values (${randomUUID()},${ids.k2},${ids.parent},'kids','k2-pinta',${`creations/${ids.k2}/pinta/k2-pinta/units/${randomUUID()}/1.sealed.gz`},false,${at})`

  // K3: perfil da escola com uma criação canônica (o canário).
  const k3 = {
    kind: 'learner_profile' as const,
    profileId: ids.k3,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution' as const,
      institutionId: ids.institution,
      registrationId: ids.registration,
    },
  }
  const origin = institutionalProfileProvenance(k3, INVENTORY_BIRTH)
  await q`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,origin_institution_id,origin_registration_id,origin_auth_created_at,institution_origin_sha256,created_at)
    values (${ids.k3},null,${origin.originInstitutionId},${origin.originRegistrationId},${origin.originAuthCreatedAt},${origin.institutionOriginSha256},${at})`
  await insertCreationSubjectGenerationOn(
    connection.db,
    {
      identity: k3,
      authCreatedAtUTC6: INVENTORY_BIRTH,
      sourceFrameSha256: 'f'.repeat(64),
      acceptedAt: new Date(at),
    },
    async () => {},
  )
  await q`insert into members.learning_creations (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
    values (${randomUUID()},'learner_profile',${ids.k3},null,'kids','molda','escola-molda','Obra','molda',${at},${at},${at},1,'r',1,5)`

  // K4: cercado depois de gravar (a 0291 recusaria gravar depois da cerca).
  await v1({
    audience: 'kids',
    user: ids.k4,
    account: ids.parent,
    tool: 'molda',
    item: 'k4-molda',
    bytes: 10,
  })
  await q`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
    values (${ids.k4},${randomUUID()},${at})`

  // K5: apagamento registrado com as linhas V1 ainda presentes (como na fonte pausada).
  await v1({
    audience: 'kids',
    user: ids.k5,
    account: ids.parent,
    tool: 'molda',
    item: 'k5-molda',
    bytes: 10,
  })
  await q`insert into members.creation_subject_erasures (id,subject_kind,subject_id,creator_account_snapshot_id,prefixes,receipt,not_before,created_at,updated_at)
    values (${randomUUID()},'learner_profile',${ids.k5},${ids.parent},${JSON.stringify([`creations/${ids.k5}/`])}::jsonb,'{}'::jsonb,${at},${at},${at})`

  // K6: duas contas de origem.
  for (const [item, account] of [
    ['k6-a', ids.parent],
    ['k6-b', ids.otherParent],
  ] as const)
    await v1({ audience: 'kids', user: ids.k6, account, tool: 'molda', item, bytes: 10 })

  // K7: perfil com o UUID do adulto A.
  await v1({
    audience: 'kids',
    user: ids.adult,
    account: ids.adult,
    tool: 'molda',
    item: 'k7-molda',
    bytes: 10,
  })

  // Histórico solto (O, sem V1): plano, itens, decisões, cabeça e vínculo revisado.
  const plan = randomUUID(),
    source = 'd'.repeat(64),
    actor = randomUUID(),
    session = randomUUID(),
    assigned = randomUUID(),
    retained = randomUUID()
  await q`insert into members.creation_history_plans (id,actor_id,actor_session_id,request_hash,record,record_hash,created_at)
    values (${plan},${actor},${session},${'1'.repeat(64)},'{"fixture":true}'::jsonb,${'2'.repeat(64)},${at})`
  for (const [tool, ref, key] of [
    ['studio', 'o-estudio', '3'],
    ['molda', 'o-molda', '4'],
  ] as const)
    await q`insert into members.creation_history_items (plan_id,user_id,physical_audience,scope,tool,scope_ref,key_hash,source_hash,summary,summary_hash)
      values (${plan},${ids.orphan},'kids','item',${tool},${ref},${key.repeat(64)},${source},'{"fixture":true}'::jsonb,${'5'.repeat(64)})`
  await q`insert into members.creation_history_decisions (id,plan_id,user_id,physical_audience,scope,tool,scope_ref,source_hash,identity_hash,actor_id,actor_session_id,state,target_kind,target_creator_account_snapshot_id,request_hash,record,record_hash,created_at)
    values (${assigned},${plan},${ids.orphan},'kids','item','studio','o-estudio',${source},${'6'.repeat(64)},${actor},${session},'assigned','learner_profile',${ids.parent},${'7'.repeat(64)},${JSON.stringify({ command: { decision: { kind: 'assign' } } })}::jsonb,${'8'.repeat(64)},${at})`
  await q`insert into members.creation_history_decisions (id,plan_id,user_id,physical_audience,scope,tool,scope_ref,source_hash,identity_hash,actor_id,actor_session_id,state,target_kind,target_creator_account_snapshot_id,request_hash,record,record_hash,created_at)
    values (${retained},${plan},${ids.orphan},'kids','item','molda','o-molda',${source},${'6'.repeat(64)},${actor},${session},'retained_review',null,null,${'9'.repeat(64)},${JSON.stringify({ command: { decision: { kind: 'retain_review', reason: 'orphan' } } })}::jsonb,${'a'.repeat(64)},${at})`
  await q`insert into members.creation_history_heads (user_id,physical_audience,scope,tool,scope_ref,decision_id,updated_at)
    values (${ids.orphan},'kids','item','molda','o-molda',${retained},${at})`
  await q`insert into members.creation_subject_bindings (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,decision_id,source_hash,bound_at,binding_hash)
    values (${ids.orphan},'kids','item','studio','o-estudio','learner_profile',${ids.parent},'reviewed_history',${assigned},${source},${at},${'b'.repeat(64)})`
  return ids
}
