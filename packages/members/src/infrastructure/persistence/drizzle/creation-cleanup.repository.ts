import type { Logger } from '@sistemazero/core/logging'
import { and, asc, eq, isNull, lt, lte, or, sql } from 'drizzle-orm'
import type {
  CreationCleanupJob,
  CreationCleanupRepository,
  CreationCleanupScope,
} from '../../../domain/ports/creation-cleanup-repository.port'
import { readCreationSourceMode } from './creation-source-control'
import { DrizzleCreationSubjectErasureQueue } from './creation-subject-erasure'
import type { Database } from './db'
import { DrizzleGalleryCopyRepository } from './gallery-copy.repository'
import { DrizzlePintaRetirementRepository } from './pinta-causal-retirement'
import { creationCleanupJobs, pensaDeletionJobs } from './schema'
import { DrizzleStudioSealedRetirementRepository } from './studio-sealed-retirement'

/** As filas de retirada que gravam linhas V1 (gatilho 0219): param fora do `legacy`. */
const LEGACY_RETIREMENT_SCOPES = [
  'pinta',
  'studio-seal',
] as const satisfies readonly CreationCleanupScope[]

export class DrizzleCreationCleanupRepository implements CreationCleanupRepository {
  constructor(
    private readonly db: Database,
    /** Só o aviso da pausa da retirada V1 (lote V2). Sem ele, nada é registrado. */
    private readonly logger: Pick<Logger, 'warn'> = { warn: () => {} },
  ) {}

  async claimDue(
    now: Date,
    leaseExpiredBefore: Date,
    scopes: readonly CreationCleanupScope[],
  ): Promise<CreationCleanupJob | null> {
    const accountJob = await this.db.transaction(async (tx) => {
      const [job] = await tx
        .select()
        .from(creationCleanupJobs)
        .where(
          and(
            isNull(creationCleanupJobs.completedAt),
            lte(creationCleanupJobs.notBefore, now),
            or(
              isNull(creationCleanupJobs.lockedAt),
              lt(creationCleanupJobs.lockedAt, leaseExpiredBefore),
            ),
          ),
        )
        .orderBy(asc(creationCleanupJobs.notBefore))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!job) return null
      const [claimed] = await tx
        .update(creationCleanupJobs)
        .set({
          lockedAt: now,
          attempts: sql`${creationCleanupJobs.attempts} + 1`,
          updatedAt: now,
        })
        .where(eq(creationCleanupJobs.id, job.id))
        .returning({ attempts: creationCleanupJobs.attempts })
      return {
        id: job.id,
        accountId: job.accountId,
        userIds:
          job.userIds.length > 0 ? job.userIds : userIdsFromPrefixes(job.accountId, job.prefixes),
        prefixes: job.prefixes,
        attempts: claimed?.attempts ?? job.attempts + 1,
      }
    })
    if (accountJob) return accountJob
    // Limpeza de PLANO só para o worker que declarou `pensa`: o worker antigo (rollback do
    // Kids) ignora `scope` e finalizaria a exclusão da CONTA da família com o perfil do plano.
    const planJob = scopes.includes('pensa')
      ? await this.db.transaction(async (tx) => {
          const [job] = await tx
            .select()
            .from(pensaDeletionJobs)
            .where(
              and(
                isNull(pensaDeletionJobs.completedAt),
                lte(pensaDeletionJobs.notBefore, now),
                or(
                  isNull(pensaDeletionJobs.lockedAt),
                  lt(pensaDeletionJobs.lockedAt, leaseExpiredBefore),
                ),
              ),
            )
            .orderBy(asc(pensaDeletionJobs.notBefore))
            .limit(1)
            .for('update', { skipLocked: true })
          if (!job) return null
          await tx
            .update(pensaDeletionJobs)
            .set({ lockedAt: now, attempts: job.attempts + 1, updatedAt: now })
            .where(eq(pensaDeletionJobs.id, job.id))
          return {
            id: job.id,
            accountId: job.accountId,
            userIds: [job.profileId],
            prefixes: job.prefixes,
            attempts: job.attempts + 1,
            scope: 'pensa' as const,
          }
        })
      : null
    if (planJob) return planJob
    if (scopes.includes('gallery')) {
      const gallery = await new DrizzleGalleryCopyRepository(this.db).claimDue(
        now,
        leaseExpiredBefore,
      )
      if (gallery) return gallery
    }
    // Virada, lote V2: a retirada do Pinta causal e do Estúdio selado grava linhas V1. Fora do
    // `legacy` ela para quieta: um aviso estruturado por passada, nada arrendado, e a fila segue
    // para o apagamento dos sujeitos. Os repositórios também param sozinhos se o modo mudar no meio.
    const retirements = LEGACY_RETIREMENT_SCOPES.filter((scope) => scopes.includes(scope))
    const mode = retirements.length ? await readCreationSourceMode(this.db) : 'legacy'
    if (mode !== null && mode !== 'legacy')
      this.logger.warn('creation_retirement.paused', { mode, scopes: retirements })
    else {
      if (scopes.includes('pinta')) {
        const pinta = await new DrizzlePintaRetirementRepository(this.db).claim(
          now,
          leaseExpiredBefore,
        )
        if (pinta) return pinta
      }
      if (scopes.includes('studio-seal')) {
        const studio = await new DrizzleStudioSealedRetirementRepository(this.db).claim(
          now,
          leaseExpiredBefore,
        )
        if (studio) return studio
      }
    }
    // Apagamento das criações de UM sujeito: só os prefixos, nunca a finalização da conta.
    return scopes.includes('subject-erasure')
      ? new DrizzleCreationSubjectErasureQueue(this.db).claim(now, leaseExpiredBefore)
      : null
  }

  async complete(id: string, now: Date, revision?: number): Promise<boolean> {
    // Só o apagamento de um sujeito tem versão; sem ela, essa fila nunca confirma.
    if (revision !== undefined)
      return new DrizzleCreationSubjectErasureQueue(this.db).complete(id, now, revision)
    const rows = await this.db
      .update(creationCleanupJobs)
      .set({ completedAt: now, lockedAt: null, lastError: null, updatedAt: now })
      .where(and(eq(creationCleanupJobs.id, id), isNull(creationCleanupJobs.completedAt)))
      .returning({ id: creationCleanupJobs.id })
    if (rows.length) return true
    const plans = await this.db
      .update(pensaDeletionJobs)
      .set({ completedAt: now, lockedAt: null, lastError: null, updatedAt: now })
      .where(and(eq(pensaDeletionJobs.id, id), isNull(pensaDeletionJobs.completedAt)))
      .returning({ id: pensaDeletionJobs.id })
    return (
      plans.length === 1 ||
      (await new DrizzleGalleryCopyRepository(this.db).complete(id, now)) ||
      (await new DrizzlePintaRetirementRepository(this.db).complete(id)) ||
      new DrizzleStudioSealedRetirementRepository(this.db).complete(id)
    )
  }

  async fail(
    id: string,
    error: string,
    now: Date,
    retryAt: Date,
    revision?: number,
  ): Promise<boolean> {
    if (revision !== undefined)
      return new DrizzleCreationSubjectErasureQueue(this.db).fail(id, error, now, retryAt, revision)
    const rows = await this.db
      .update(creationCleanupJobs)
      .set({ lockedAt: null, lastError: error, notBefore: retryAt, updatedAt: now })
      .where(and(eq(creationCleanupJobs.id, id), isNull(creationCleanupJobs.completedAt)))
      .returning({ id: creationCleanupJobs.id })
    if (rows.length) return true
    const plans = await this.db
      .update(pensaDeletionJobs)
      .set({ lockedAt: null, lastError: error, notBefore: retryAt, updatedAt: now })
      .where(and(eq(pensaDeletionJobs.id, id), isNull(pensaDeletionJobs.completedAt)))
      .returning({ id: pensaDeletionJobs.id })
    return (
      plans.length === 1 ||
      (await new DrizzleGalleryCopyRepository(this.db).fail(id, error, now, retryAt)) ||
      (await new DrizzlePintaRetirementRepository(this.db).fail(id, retryAt)) ||
      (await new DrizzleStudioSealedRetirementRepository(this.db).fail(id, retryAt)) ||
      // Um job de apagamento que voltou sem a versão (malformado) ainda solta o arrendamento e
      // grava o erro: falhar nunca confirma, então não precisa de cerca.
      new DrizzleCreationSubjectErasureQueue(this.db).fail(id, error, now, retryAt)
    )
  }
}

function userIdsFromPrefixes(accountId: string, prefixes: readonly string[]): string[] {
  const ids = new Set<string>([accountId])
  for (const prefix of prefixes) {
    const match = /^creations\/(?:adult\/)?([^/]+)\/$/.exec(prefix)
    if (match?.[1]) ids.add(match[1])
  }
  return [...ids]
}
