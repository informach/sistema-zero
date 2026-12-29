import { CREATION_OBJECT_RELEASE_GRACE_MS } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { ProductCreationTool } from '../../../domain/creations/creation'
import type { CanonicalPrecopyOrphansRepository } from '../../../domain/ports/canonical-precopy-orphans.port'
import { settledCanonicalCreationSource } from './canonical-creation-tombstones.repository'
import { registerCanonicalObjectRetirement } from './canonical-numbered-objects'
import { lockCanonicalSubject } from './canonical-subject-lock'
import { subjectClosedSql } from './creation-history-import-skips'
import type { Database } from './db'

type SubjectKind = 'adult_account' | 'learner_profile'
type Subject = { kind: SubjectKind; subject: string; creator: string }
const isFreeTool = (tool: string): tool is ProductCreationTool =>
  tool === 'studio' || tool === 'pinta' || tool === 'molda' || tool === 'sonora'

/**
 * Virada, lote V8: o item de um destino da pré-cópia das ferramentas livres, pela mesma régua do
 * endereço canônico da fila (`canonicalCreationObjectKey`, o prefixo do sujeito e da ferramenta).
 * `null` para tudo que não for um endereço canônico desse sujeito e dessa ferramenta: nunca um
 * objeto V1 (`creations/...`), nunca o rascunho da aula (`subject-lesson-creations/...`).
 */
export function precopyOrphanItem(
  identity: LearningStorageIdentity,
  tool: string,
  key: string,
): string | null {
  if (!isFreeTool(tool)) return null
  const prefix = `subject-creations/v1/${identity.kind}/`
  if (!key.startsWith(prefix)) return null
  const physical = key.slice(prefix.length)
  try {
    if (canonicalCreationObjectKey(identity, physical) !== key) return null
  } catch {
    return null
  }
  const owner = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    head = `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${owner}/${tool}/`
  if (!physical.startsWith(head)) return null
  const itemId = physical.slice(head.length).split('/')[0]
  return itemId ? itemId : null
}

function subjectIdentity(row: Subject): LearningStorageIdentity | null {
  if (row.kind === 'adult_account')
    return row.creator === row.subject ? { kind: 'adult_account', accountId: row.subject } : null
  if (row.kind !== 'learner_profile') return null
  return { kind: 'learner_profile', profileId: row.subject, creatorAccountSnapshotId: row.creator }
}

/**
 * Virada, lote V8: a limpeza dos objetos órfãos da pré-cópia da V4 ("objetos pré-copiados de uma
 * revisão que mudou antes do freeze ficam como cópia órfã no R2 canônico").
 *
 * - **Quando.** Só com a fonte em `canonical` e a ativação mais velha que `activatedBefore` (a
 *   régua e a folga da compactação: `settledCanonicalCreationSource`), e sem nenhum corte que ainda
 *   possa admitir (`capturing`, `captured` ou `manifest_sealed`). Depois da ativação a pré-cópia não
 *   planeja nem copia mais, e a primeira escrita nativa (esta limpeza é uma) fecha a desativação: o
 *   recibo de uma pré-cópia nunca mais serve a um corte.
 * - **O órfão.** O destino de uma pré-cópia (planejada ou medida) das ferramentas livres que não
 *   entrou no corte ativado (nenhum objeto da importação dele tem esse destino: a chave mudou antes
 *   do freeze, o sujeito foi pulado ou a chave nunca foi admitida, ou o corte que a admitiu foi
 *   abortado), que nenhuma linha canônica aponta (`storage_ref`), que não está em fila nenhuma e que
 *   não tem recibo de retirada. O sujeito cercado ou apagado fica de fora: o apagamento leva as
 *   pastas dele.
 * - **Para onde.** A fila de retirada canônica da ferramenta (`registerCanonicalObjectRetirement`),
 *   com a folga de sempre (`CREATION_OBJECT_RELEASE_GRACE_MS`). O trabalhador confere de novo as
 *   referências vivas (o endereço e as partes) antes de apagar no R2 e grava o recibo; a escrita
 *   nativa que ainda reservar a mesma chave tem a cerca da promoção. Nada é apagado aqui.
 * - **Idempotente.** O destino que já está na fila ou tem recibo não entra de novo; repetir não muda
 *   nada. Os recibos são os da fila (`canonical_creation_retirement_receipts`).
 * - **As travas.** Uma transação curta por sujeito: as travas dele na ordem única
 *   (`lockCanonicalSubject`: conta, perfil e cota, as mesmas da escrita, do apagamento e da fila),
 *   depois a régua da fonte e do corte de novo e o sujeito conferido sob elas. Um apagamento que
 *   comete antes vence; um que vem depois apaga a fila do sujeito junto. Nunca dois sujeitos na
 *   mesma transação (sem ciclo com a purga da conta).
 * - **Fora.** O rascunho da aula (`subject-lesson-creations/...`): a fila da aula ainda não tem
 *   trabalhador (limite do C1). Os objetos V1 nunca: a pré-cópia só guarda destinos canônicos (o
 *   CHECK da tabela) e cada destino é conferido de novo pela régua do endereço.
 */
export class DrizzleCanonicalPrecopyOrphansRepository implements CanonicalPrecopyOrphansRepository {
  constructor(private readonly db: Database) {}

  retire(input: { limit: number; activatedBefore: Date; at: Date }): Promise<number> {
    const activatedBefore = new Date(input.activatedBefore.getTime()),
      at = new Date(input.at.getTime()),
      limit = input.limit
    if (
      !Number.isFinite(activatedBefore.getTime()) ||
      !Number.isFinite(at.getTime()) ||
      !Number.isInteger(limit) ||
      limit < 1
    )
      return Promise.resolve(0)
    return this.run(limit, activatedBefore, at)
  }

  private async run(limit: number, activatedBefore: Date, at: Date) {
    // Os sujeitos com órfãos, numa leitura curta com a régua da fonte e do corte.
    const subjects = await this.db.transaction(async (tx): Promise<Subject[]> => {
      await bounded(tx)
      if (!(await maintenanceOpen(tx, activatedBefore))) return []
      return Array.from(
        await tx.execute<Subject>(sql`select distinct p.subject_kind as kind,
            p.subject_id::text as subject, p.creator_account_snapshot_id::text as creator
          from members.creation_history_precopies p
          where ${orphanPrecopy()}
          order by 1, 2
          limit ${limit}`),
      )
    })
    let queued = 0
    for (const subject of subjects) {
      if (queued >= limit) break
      const identity = subjectIdentity(subject)
      if (identity)
        queued += await this.retireSubject(identity, limit - queued, activatedBefore, at)
    }
    return queued
  }

  /** Um sujeito por transação: a cota dele, a régua de novo e os órfãos dele para a fila. */
  private retireSubject(
    identity: LearningStorageIdentity,
    limit: number,
    activatedBefore: Date,
    at: Date,
  ) {
    const id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
      creator =
        identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
    return this.db.transaction(async (tx) => {
      await bounded(tx)
      // A ordem única das travas (conta, perfil e cota), antes da trava compartilhada da fonte.
      await lockCanonicalSubject(tx, identity)
      if (!(await maintenanceOpen(tx, activatedBefore))) return 0
      const [closed] = await tx.execute<{ closed: boolean }>(
        sql`select ${subjectClosedSql(sql`${identity.kind}::text`, sql`${id}::uuid`, sql`${creator}::uuid`)} as closed`,
      )
      if (closed?.closed !== false) return 0
      const rows = await tx.execute<{ target: string; tool: string }>(sql`select
          distinct on (p.target_storage_key) p.target_storage_key as target, p.tool::text as tool
        from members.creation_history_precopies p
        where p.subject_kind = ${identity.kind} and p.subject_id = ${id}::uuid
          and p.creator_account_snapshot_id = ${creator}::uuid
          and ${orphanPrecopy()}
        order by p.target_storage_key
        limit ${limit}`)
      type Item = { tool: ProductCreationTool; itemId: string; keys: string[] }
      const items = new Map<string, Item>()
      for (const row of rows) {
        const tool = row.tool
        if (!isFreeTool(tool)) continue
        const itemId = precopyOrphanItem(identity, tool, row.target)
        if (!itemId) continue
        const item = items.get(`${tool}/${itemId}`) ?? { tool, itemId, keys: [] }
        item.keys.push(row.target)
        items.set(`${tool}/${itemId}`, item)
      }
      const notBefore = new Date(at.getTime() + CREATION_OBJECT_RELEASE_GRACE_MS)
      let queued = 0
      for (const { tool, itemId, keys } of items.values()) {
        await registerCanonicalObjectRetirement(
          tx,
          identity,
          { tool, itemId, objectKeys: keys, notBefore },
          async () => {},
        )
        queued += keys.length
      }
      return queued
    })
  }
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Os mesmos prazos curtos da fila de retirada canônica. */
async function bounded(tx: Tx) {
  await tx.execute(
    sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
  )
}

/**
 * A fonte em `canonical` com a folga da ativação (`settledCanonicalCreationSource`; fora de
 * `canonical`, a recusa tipada) e nenhum corte que ainda possa admitir.
 */
async function maintenanceOpen(tx: Tx, activatedBefore: Date) {
  if (!(await settledCanonicalCreationSource(tx, activatedBefore))) return false
  const [open] = await tx.execute<{ open: boolean }>(sql`select exists(
      select 1 from members.creation_source_cuts k
      where k.state in ('capturing','captured','manifest_sealed')) as open`)
  return open?.open === false
}

/**
 * A pré-cópia `p` é órfã: um destino canônico das ferramentas livres, de um sujeito aberto, fora
 * do corte ativado, sem linha canônica que aponte para ele, fora das filas e sem recibo.
 */
function orphanPrecopy() {
  return sql`p.tool::text in ('studio','pinta','molda','sonora')
    and p.target_storage_key like 'subject-creations/v1/%'
    and not ${subjectClosedSql(sql.raw('p.subject_kind'), sql.raw('p.subject_id'), sql.raw('p.creator_account_snapshot_id'))}
    and not exists(select 1 from members.creation_source_import_objects i
      join members.creation_source_cuts k on k.id = i.cut_id
      where k.state = 'activated' and i.target_storage_key = p.target_storage_key)
    and not exists(select 1 from members.learning_creations c
      where c.storage_ref = p.target_storage_key)
    and not exists(select 1 from members.learning_pinta_causal_objects o
      where o.object_key = p.target_storage_key)
    and not exists(select 1 from members.learning_studio_sealed_objects o
      where o.object_key = p.target_storage_key)
    and not exists(select 1 from members.learning_sonora_objects o
      where o.object_key = p.target_storage_key)
    and not exists(select 1 from members.learning_molda_objects o
      where o.object_key = p.target_storage_key)
    and not exists(select 1 from members.canonical_creation_retirement_receipts r
      where r.object_key_sha256 = p.target_key_hash)`
}
