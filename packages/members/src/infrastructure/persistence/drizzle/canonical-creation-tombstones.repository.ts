import { and, asc, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import type { CanonicalCreationTombstonesRepository } from '../../../domain/ports/canonical-creation-tombstones.port'
import { canonicalRowIsLive } from './canonical-provenance'
import { assertCanonicalCreationSource } from './creation-source-gate'
import type { Database } from './db'
import { learningCreations } from './schema'

/**
 * Virada, lote V8: a compactação das lápides canônicas, o gêmeo da compactação V1
 * (`CreationSqlStore.compactTombstones`), que fica quieta fora do `legacy`.
 *
 * - **A fonte.** Só com a fonte em `canonical`, pela régua dos transportes canônicos
 *   (`assertCanonicalCreationSource` em `share`: a trava compartilhada do 0219, a linha de controle
 *   `FOR SHARE` e o registro da ativação conferido). Fora dela, a recusa tipada (409 de reabrir em
 *   `legacy`, 503 da pausa em `frozen`), e o serviço para quieto. O freeze e a desativação esperam
 *   esta transação curta.
 * - **A folga da ativação.** Nada sai enquanto a ativação for mais nova que `activatedBefore`: a
 *   desativação (a volta da V7b) só passa sem nenhuma escrita nativa desde a ativação, e apagar uma
 *   lápide importada ou nativa conta como escrita. A compactação sozinha não fecha a volta.
 * - **A mesma retenção do V1.** A lápide apagada antes de `cutoff`, sem unidade do Pinta em voo e sem
 *   reserva da paleta ou do Estúdio selado ainda válida. A mais: sem nenhuma reserva em voo
 *   (`pending_revision`), sem endereço e sem partes (`storage_ref` nulo e `parts` vazio) e sem o
 *   recibo do selo. São as condições em que as cercas de permanência da 0220/0290 deixam apagar uma
 *   linha invisível, e uma linha nessas condições não aponta para objeto nenhum.
 * - **O mesmo arrendamento.** `FOR UPDATE SKIP LOCKED` num lote de `limit`, em uma transação: o
 *   gravador que segura a linha não espera e não é esperado; a lápide dele fica para a próxima
 *   passada.
 * - **A retirada dos objetos.** Nenhum objeto sai daqui. O apagar canônico já mandou o endereço e as
 *   partes da última revisão para a fila de retirada canônica (`retireCanonicalCreationReferences`,
 *   `retireLessonCreationReferences`, a paleta e o Estúdio selado), e a reserva em voo tem a fila
 *   dela. A fila confere as referências vivas antes de apagar no R2 (`eligible`, em
 *   `canonical-creation-retirement.repository.ts`): sem a lápide, nada mais aponta para eles.
 * - **Todo sujeito.** A família, o adulto e o perfil da escola: depois da virada há um armazenamento
 *   por sujeito. A linha importada só vale com a fonte virada (`canonicalRowIsLive`).
 */
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Virada, lote V8: a manutenção canônica (as lápides e os órfãos da pré-cópia) só com a fonte em
 * `canonical`, pela régua dos transportes (`assertCanonicalCreationSource` em `share`: a trava
 * compartilhada do 0219, a linha de controle `FOR SHARE` e o registro da ativação conferido; fora
 * dela, a recusa tipada). Depois, `true` só se a ativação é anterior a `activatedBefore` (a folga:
 * a manutenção sozinha não fecha a volta da V7b).
 */
export async function settledCanonicalCreationSource(tx: Tx, activatedBefore: Date) {
  await assertCanonicalCreationSource(tx, async () => {}, 'share')
  const [activation] = await tx.execute<{ settled: boolean }>(sql`select (o.created_at <=
      ${activatedBefore.toISOString()}::timestamptz) as settled
    from members.creation_source_controls c
    join members.creation_source_operations o on o.id = c.operation_id
    where c.id = 'creations' and c.mode = 'canonical'`)
  return activation?.settled === true
}

export class DrizzleCanonicalCreationTombstonesRepository
  implements CanonicalCreationTombstonesRepository
{
  constructor(private readonly db: Database) {}

  compact(input: { cutoff: Date; limit: number; activatedBefore: Date }): Promise<number> {
    const cutoff = new Date(input.cutoff.getTime()),
      activatedBefore = new Date(input.activatedBefore.getTime()),
      limit = input.limit
    if (
      !Number.isFinite(cutoff.getTime()) ||
      !Number.isFinite(activatedBefore.getTime()) ||
      !Number.isInteger(limit) ||
      limit < 1
    )
      return Promise.resolve(0)
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
      )
      if (!(await settledCanonicalCreationSource(tx, activatedBefore))) return 0
      const c = learningCreations
      const doomed = await tx
        .select({ id: c.id })
        .from(c)
        .where(
          and(
            isNotNull(c.deletedAt),
            lt(c.deletedAt, cutoff),
            isNull(c.storageRef),
            sql`${c.parts} = '[]'::jsonb`,
            isNull(c.pendingRevision),
            isNull(c.pendingUnit),
            isNull(c.studioSealReceipt),
            or(
              isNull(c.pendingPaletteWrite),
              sql`(${c.pendingPaletteWrite}->>'expiresAt')::timestamptz <= clock_timestamp()`,
            ),
            or(
              isNull(c.pendingStudioSeal),
              sql`(${c.pendingStudioSeal}->>'expiresAt')::timestamptz <= clock_timestamp()`,
            ),
            canonicalRowIsLive(c.provenance),
          ),
        )
        .orderBy(asc(c.deletedAt), asc(c.id))
        .limit(limit)
        .for('update', { skipLocked: true })
      if (doomed.length === 0) return 0
      const removed = await tx
        .delete(c)
        .where(
          and(
            inArray(
              c.id,
              doomed.map((row) => row.id),
            ),
            isNotNull(c.deletedAt),
          ),
        )
        .returning({ id: c.id })
      return removed.length
    })
  }
}
