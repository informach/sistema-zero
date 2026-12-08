import { randomUUID } from 'node:crypto'
import { inspectCreationHistoryAuthority } from '../../src/application/creations/creation-history-authority'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { creationAnchoringAuthFake } from './creation-anchoring-auth-fake'

type Connection = Pick<DbConnection, 'sql' | 'db'>

/**
 * Virada, lote V7a: uma ativação DE VERDADE num banco descartável de teste, pelo código da virada
 * (freeze, abertura e captura do corte, selo com os pulados e ativação), com um Auth sintético
 * declarado. Antes do lote V7a a fixture simulava um registro vazio; o leitor do registro da
 * ativação (V2) agora recusa a simulação, então as provas em `canonical` usam esta.
 *
 * Precisa da fonte em `legacy` e de um V1 sem chave de sujeito ativo (o caso comum: chamar logo
 * depois de abrir o banco, em `beforeAll`). Devolve a linha de controle ao que era antes; trocar
 * de modo depois (`useCreationSourceMode`) aponta a linha de controle para esta ativação (o
 * corte dela segue ativado, e o leitor V2 e a guarda da 0308 aceitam). Nunca use num banco
 * compartilhado.
 */
export async function prepareCreationSourceActivation(connection: Connection) {
  const existing = await existingActivation(connection)
  if (existing) return existing
  const sql = connection.sql
  const [before] = await sql<{ mode: string; version: number; operationId: string | null }[]>`
    select mode, version, operation_id::text as "operationId"
    from members.creation_source_controls where id='creations'`
  if (before?.mode !== 'legacy')
    throw new Error(
      'A ativação da fixture precisa da fonte em legacy: chame prepareCreationSourceActivation logo depois de abrir o banco.',
    )
  // O freeze fica 30 minutos no passado: a ativação exige a folga da drenagem (20 min).
  let now = Date.now() - 30 * 60_000
  const clock = () => new Date(now)
  const actor = { userId: randomUUID(), sessionId: randomUUID() }
  const auth = creationAnchoringAuthFake({ clock })
  const authority = async (): Promise<CreationHistoryAuthorityInput> =>
    (
      await inspectCreationHistoryAuthority({ source: auth.identities, clock }, actor, [
        actor.userId,
      ])
    ).authority
  const controls = new DrizzleCreationSourceRepository(connection.db, clock)
  const cuts = new DrizzleCreationSourceCutRepository(connection.db, clock)
  const activation = new DrizzleCreationSourceActivationRepository(connection.db, clock)
  const freeze = randomUUID()
  await controls.freeze(await authority(), { id: freeze, action: 'freeze', expectedVersion: 0 })
  now += 1000
  const cutId = randomUUID()
  let view = (
    await cuts.execute(await authority(), {
      purpose: 'creation_source_cut_v1',
      action: 'begin',
      id: cutId,
      freeze: { operationId: freeze, version: 1 },
    })
  ).operation.result.view
  while (view.state === 'capturing') {
    now += 1000
    const current = view
    view = (
      await cuts.execute(await authority(), {
        purpose: 'creation_source_cut_v1',
        action: 'capture',
        id: randomUUID(),
        cutId,
        expectedRevision: current.revision,
        after: current.lastCursor,
        limit: 200,
      })
    ).operation.result.view
  }
  now += 1000
  const seal = await cuts.previewSeal(await authority(), cutId)
  if (seal.activeUnresolved > 0)
    throw new Error(
      'O V1 deste banco já tem chave de sujeito ativo sem importação: chame a fixture antes de semear o V1.',
    )
  await cuts.execute(await authority(), {
    purpose: 'creation_source_cut_v1',
    action: 'seal_manifest',
    id: randomUUID(),
    cutId,
    expectedRevision: seal.manifest.revision,
    expectedChainHash: seal.manifest.chainHash,
    expectedSkips: seal.summary,
  })
  now = Date.now()
  const preview = await activation.preview(await authority(), cutId)
  const id = randomUUID()
  // Banco descartável: os sujeitos pulados ativos com histórico (perfis sem âncora da semente)
  // são aceitos pela raiz exata da prévia, como o operador faria na staging.
  await activation.activate(await authority(), {
    purpose: 'creation_source_cut_v1',
    action: 'activate',
    id,
    ...preview.command,
    ...(preview.activeSkipped.subjects > 0
      ? { acceptedSkipsRoot: preview.activeSkipped.root }
      : {}),
  })
  // A linha de controle volta ao que era (atalho só do banco descartável, sem gatilho: risco aceito).
  await sql`update members.creation_source_controls
    set mode=${before.mode}, version=${before.version}, operation_id=${before.operationId}
    where id='creations'`
  return id
}

/** A ativação já feita neste banco (o corte dela segue ativado), ou nada. */
async function existingActivation(connection: Connection) {
  const [row] = await connection.sql<{ id: string }[]>`select s.id::text as id
    from members.creation_source_operations s
    join members.creation_source_cut_operations o on o.id=s.id and o.kind='activate'
    join members.creation_source_cuts k on k.id=o.cut_id and k.state='activated'
    where s.mode='canonical' and s.version=2 limit 1`
  return row?.id ?? null
}

/**
 * Põe a fonte global das criações em `canonical` num banco DESCARTÁVEL de teste, apontando a linha
 * de controle para a ativação de verdade deste banco (feita agora, se faltar). Devolve o id da
 * ativação.
 */
export async function simulateCanonicalCreationSource(connection: Connection) {
  const activation =
    (await existingActivation(connection)) ?? (await prepareCreationSourceActivation(connection))
  await connection.sql`update members.creation_source_controls
    set mode='canonical', version=2, operation_id=${activation} where id='creations'`
  return activation
}

/**
 * Troca a fonte entre `legacy` e `canonical` no banco descartável, para as provas que gravam a
 * semente no V1 (só em `legacy`, pelo gatilho 0219) e depois leem ou gravam no canônico.
 */
export async function useCreationSourceMode(connection: Connection, mode: 'legacy' | 'canonical') {
  if (mode === 'legacy') {
    await connection.sql`update members.creation_source_controls
      set mode='legacy', version=0, operation_id=null where id='creations'`
    return
  }
  await simulateCanonicalCreationSource(connection)
}

/**
 * Roda `work` com a fonte no modo pedido e devolve a linha de controle EXATA de antes (modo, versão e
 * operação: também uma pausa `frozen` de um corte em andamento), mesmo se `work` falhar.
 */
export async function withCreationSourceMode<T>(
  connection: Connection,
  mode: 'legacy' | 'canonical',
  work: () => Promise<T>,
): Promise<T> {
  const sql = connection.sql
  const [previous] = await sql<{ mode: string; version: number; operationId: string | null }[]>`
    select mode, version, operation_id::text as "operationId"
    from members.creation_source_controls where id='creations'`
  if (!previous) throw new Error('A linha de controle da fonte das criações não existe.')
  await useCreationSourceMode(connection, mode)
  try {
    return await work()
  } finally {
    await sql`update members.creation_source_controls
      set mode=${previous.mode}, version=${previous.version}, operation_id=${previous.operationId}
      where id='creations'`
  }
}
