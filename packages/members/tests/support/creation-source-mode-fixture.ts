import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CREATION_SOURCE_DRAIN_GRACE_MS } from '../../src/domain/creations/creation-source-cut'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import type { Database, PgClient } from '../../src/infrastructure/persistence/drizzle/db'
import { schema } from '../../src/infrastructure/persistence/drizzle/schema'
import { creationAnchoringAuthFake } from './creation-anchoring-auth-fake'

/** A conexão do banco descartável: o cliente cru basta (o Drizzle sai dele, como no Members). */
type Connection = { sql: PgClient; db?: Database }

/**
 * Virada, lote V7a (revisão): a fonte das criações num banco DESCARTÁVEL de teste muda só pelos
 * caminhos de verdade, como em produção. Nenhum UPDATE cru na linha de controle: a 0308 recusa
 * sair de `canonical` sem a desativação na mesma transação.
 *
 * - Entrar em `canonical`: freeze (se a fonte estava em `legacy`), abertura e captura do corte (ou
 *   o corte aberto do freeze de agora), selo e ativação. Os sujeitos pulados ativos com histórico
 *   (sem âncora, só nativos, mesmo UUID) são aceitos pela raiz exata da prévia, como o operador
 *   faria na staging. Recusa com uma mensagem clara se o V1 tiver chave de sujeito ativo sem
 *   resolver (o selo recusa): a prova semeia esse V1 depois da virada ou o importa antes.
 * - Sair de `canonical`: a desativação (só sem escrita nativa desde a ativação), o abort do corte
 *   e a volta ao legado. Depois de uma escrita nativa a volta é recusada: a fonte fica em
 *   `canonical` (só para frente), e a prova que precisa do V1 depois disso usa outro banco.
 *
 * A fixture tem um relógio próprio por banco, que só anda para frente: a drenagem (20 min desde o
 * freeze) passa pulando o relógio, nunca desligando a régua.
 */
const states = new WeakMap<object, { now: number; actor: { userId: string; sessionId: string } }>()
const databases = new WeakMap<object, Database>()

function services(connection: Connection) {
  let state = states.get(connection.sql)
  if (!state) {
    state = { now: Date.now(), actor: { userId: randomUUID(), sessionId: randomUUID() } }
    states.set(connection.sql, state)
  }
  const current = state
  const clock = () => {
    current.now = Math.max(current.now + 1, Date.now())
    return new Date(current.now)
  }
  let db = connection.db ?? databases.get(connection.sql)
  if (!db) {
    db = drizzle(connection.sql, { schema, casing: 'snake_case' })
    databases.set(connection.sql, db)
  }
  const auth = creationAnchoringAuthFake({ clock })
  const service = new CreationSourceCutService({
    source: auth.identities,
    controls: new DrizzleCreationSourceRepository(db, clock),
    cuts: new DrizzleCreationSourceCutRepository(db, clock),
    classifier: new DrizzleCreationHistoryClassificationRepository(db, clock),
    imports: new DrizzleCreationHistoryImportRepository(db, clock),
    activation: new DrizzleCreationSourceActivationRepository(db, clock),
    clock,
  })
  return { service, state: current, actor: current.actor }
}

async function control(connection: Connection) {
  const [row] = await connection.sql<
    { mode: 'legacy' | 'frozen' | 'canonical'; operationId: string | null }[]
  >`select mode, operation_id::text as "operationId"
    from members.creation_source_controls where id='creations'`
  if (!row) throw new Error('A linha de controle da fonte das criações não existe.')
  return row
}

/**
 * Põe a fonte em `canonical` pela ativação de verdade (ver acima). Em `canonical` não faz nada.
 * Devolve o id da ativação.
 */
export async function enterCanonicalCreationSource(connection: Connection): Promise<string> {
  const before = await control(connection)
  if (before.mode === 'canonical' && before.operationId) return before.operationId
  const { service, actor } = services(connection)
  const run = randomUUID()
  if (before.mode !== 'legacy') return activateFrozenSource(connection, run)
  await service.freeze(actor, { run })
  try {
    return await activateFrozenSource(connection, run)
  } catch (error) {
    // A pausa que a fixture abriu volta ao legado (o corte abortado e a volta), para uma recusa
    // não deixar o banco pausado para as provas seguintes; a falha original segue.
    await (async () => {
      const selection = await connection.sql<{ id: string }[]>`select k.id::text as id
        from members.creation_source_cuts k
        join members.creation_source_controls c on c.operation_id=k.freeze_operation_id
        where c.id='creations' and c.mode='frozen' and k.state<>'aborted'`
      for (const cut of selection) await service.abort(actor, { run, cutId: cut.id })
      await service.unfreeze(actor, { run })
    })().catch(() => undefined)
    throw error
  }
}

/** O corte aberto da pausa de agora (ou um novo): captura, selo e ativação. */
async function activateFrozenSource(connection: Connection, run: string): Promise<string> {
  const { service, state, actor } = services(connection)
  const captured = await service.capture(actor, { run })
  const cutId = captured.cut.id
  if (captured.cut.state !== 'manifest_sealed') {
    const seal = await service.seal(actor, { run, cutId, apply: false })
    if (seal.activeUnresolved > 0)
      throw new Error(
        'O V1 deste banco tem chave de sujeito ativo sem resolver: o selo recusa. Semeie esse V1 depois da virada, ou importe-o antes.',
      )
    await service.seal(actor, { run, cutId, apply: true })
  }
  const [freeze] = await connection.sql<{ at: string }[]>`
    select to_char(o.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at
    from members.creation_source_operations o
    join members.creation_source_controls c on c.operation_id=o.id and c.id='creations'`
  if (!freeze) throw new Error('A pausa da fonte das criações sumiu.')
  state.now = Math.max(state.now, Date.parse(freeze.at) + CREATION_SOURCE_DRAIN_GRACE_MS + 60_000)
  const preview = await service.activate(actor, { run, cutId, apply: false })
  const skipped = preview.preview.activeSkipped
  await service.activate(actor, {
    run,
    cutId,
    apply: true,
    ...(skipped.subjects > 0 ? { acceptedSkipsRoot: skipped.root } : {}),
  })
  const after = await control(connection)
  if (after.mode !== 'canonical' || !after.operationId)
    throw new Error('A ativação da fixture não virou a fonte.')
  return after.operationId
}

/**
 * Tira a fonte de `canonical` pelo caminho legal: a desativação (de volta à pausa do mesmo
 * freeze) e, para `legacy`, o abort do corte e a volta. Depois de uma escrita nativa, a
 * desativação recusa e nada muda: devolve `native_writes` (a fonte segue em `canonical`).
 */
export async function leaveCanonicalCreationSource(
  connection: Connection,
  to: 'legacy' | 'frozen' = 'legacy',
): Promise<'left' | 'native_writes'> {
  const before = await control(connection)
  if (before.mode !== 'canonical') throw new Error('A fonte das criações não está em canonical.')
  const { service, actor } = services(connection)
  const run = randomUUID()
  const preview = await service.deactivate(actor, { run, apply: false })
  if (!preview.preview.proof.zeroNativeWrites) return 'native_writes'
  await service.deactivate(actor, { run, apply: true })
  if (to === 'legacy') {
    await service.abort(actor, { run, cutId: preview.preview.cut.id })
    await service.unfreeze(actor, { run })
  }
  return 'left'
}

/**
 * Troca a fonte entre `legacy` e `canonical` pelos caminhos de verdade. `legacy` a partir de
 * `canonical` só sem escrita nativa desde a ativação (recusa com uma mensagem clara).
 */
export async function useCreationSourceMode(connection: Connection, mode: 'legacy' | 'canonical') {
  const before = await control(connection)
  if (before.mode === mode) return
  if (mode === 'canonical') {
    await enterCanonicalCreationSource(connection)
    return
  }
  if (before.mode !== 'canonical')
    throw new Error('A fixture só volta ao legacy a partir de canonical.')
  if ((await leaveCanonicalCreationSource(connection, 'legacy')) !== 'left')
    throw new Error(
      'Houve escrita nativa desde a ativação: a fonte não sai de canonical (só para frente). Semeie o V1 antes da virada, ou use outro banco.',
    )
}

/**
 * Roda `work` com a fonte no modo pedido e volta ao modo de antes pelo caminho legal, mesmo se
 * `work` falhar. Depois de uma escrita nativa em `canonical`, a volta é recusada pela desativação e
 * a fonte fica em `canonical` (só para frente, como em produção).
 */
export async function withCreationSourceMode<T>(
  connection: Connection,
  mode: 'legacy' | 'canonical',
  work: () => Promise<T>,
): Promise<T> {
  const before = await control(connection)
  if (before.mode === mode) return work()
  let enter: () => Promise<unknown>, leave: () => Promise<unknown>
  if (mode === 'canonical') {
    enter = () => enterCanonicalCreationSource(connection)
    leave = () =>
      leaveCanonicalCreationSource(connection, before.mode === 'frozen' ? 'frozen' : 'legacy')
  } else {
    if (before.mode !== 'canonical')
      throw new Error('A fixture só volta ao legacy a partir de canonical.')
    enter = () => useCreationSourceMode(connection, 'legacy')
    leave = () => enterCanonicalCreationSource(connection)
  }
  await enter()
  let result: T
  try {
    result = await work()
  } catch (error) {
    await leave().catch(() => undefined)
    throw error
  }
  await leave()
  return result
}
