import type { AdultJourneyPolicy } from '@sistemazero/core/journey'
import { AdultJourneyPolicySchema } from '@sistemazero/core/journey'
import { and, eq, sql } from 'drizzle-orm'
import { KidsJourneyCatalogBusyError } from '../../../domain/kids-journey/kids-journey.errors'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { adultJourneyPolicy } from './schema'

/**
 * Lote FC2 (07/12/2026): sobra daqui só a troca do currículo da política adulta, que a conversão J5
 * (`journey-history-conversion.repository.ts`, script `jornada-unica-historico.ts`) ainda usa. O
 * repositório da Jornada adulta (política, congelamento, piso, captura) saiu: nada de produção o
 * chamava desde o lote FA, e as tabelas ficam como histórico.
 */

/** O `NOWAIT` do Postgres recusou a trava (55P03), inclusive embrulhado em `cause`. */
function lockUnavailable(error: unknown): boolean {
  let current = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    if ((current as { code?: unknown }).code === '55P03') return true
    current = (current as { cause?: unknown }).cause
  }
  return false
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Resultado de levar o currículo da fonte única à Jornada adulta. */
export type AdultCurriculumSync =
  | { state: 'changed' | 'unchanged'; version: number }
  | { state: 'no_policy' }

/**
 * Jornada única (J5c): troca o currículo da política adulta (a conversão do histórico das cópias
 * `-adulto` e a reversão dela). Sem espera: a falta de trava vira "catálogo ocupado". Sem política
 * adulta, não cria uma. As regras do adulto não mudam; só o currículo.
 *
 * Lote FK (07/12/2026): sem a captura do que o adulto tinha conquistado. As ferramentas do adulto
 * são a faixa Realizador ∪ o que já está em `adult_journey_grants` (lote FA), e nada mais grava ali;
 * a publicação da Jornada Kids (que também chamava esta troca) saiu.
 */
export async function syncAdultJourneyCurriculum(
  tx: Transaction,
  /** `null` tira o currículo (a reversão de uma política que só tinha etapas, J5c). */
  curriculum: NonNullable<AdultJourneyPolicy['curriculum']> | null,
  now: Date,
): Promise<AdultCurriculumSync> {
  const [seed] = await tx.execute<{ locked: boolean }>(
    sql`select pg_try_advisory_xact_lock(hashtextextended('members-adult-journey-seed', 0)) as locked`,
  )
  if (!seed?.locked) throw new KidsJourneyCatalogBusyError()
  const same = (policy: AdultJourneyPolicy) =>
    curriculum === null
      ? policy.curriculum === undefined
      : policy.curriculum !== undefined &&
        canonicalJson(policy.curriculum) === canonicalJson(curriculum)
  const [seen] = await tx
    .select()
    .from(adultJourneyPolicy)
    .where(eq(adultJourneyPolicy.id, 'adult'))
  if (!seen) return { state: 'no_policy' }
  if (same(AdultJourneyPolicySchema.parse(seen.policy)))
    return { state: 'unchanged', version: seen.version }
  let source: typeof seen | undefined
  try {
    ;[source] = await tx
      .select()
      .from(adultJourneyPolicy)
      .where(eq(adultJourneyPolicy.id, 'adult'))
      .for('update', { noWait: true })
  } catch (error) {
    if (lockUnavailable(error)) throw new KidsJourneyCatalogBusyError()
    throw error
  }
  if (!source) return { state: 'no_policy' }
  const current = AdultJourneyPolicySchema.parse(source.policy)
  if (same(current)) return { state: 'unchanged', version: source.version }
  const { curriculum: _previous, ...rules } = current
  const policy = AdultJourneyPolicySchema.parse(
    curriculum === null ? rules : { ...rules, curriculum },
  )
  const [row] = await tx
    .update(adultJourneyPolicy)
    .set({ version: source.version + 1, policy, updatedAt: now })
    .where(and(eq(adultJourneyPolicy.id, 'adult'), eq(adultJourneyPolicy.version, source.version)))
    .returning({ version: adultJourneyPolicy.version })
  if (!row) throw new Error('A política adulta mudou durante a publicação da Jornada.')
  return { state: 'changed', version: row.version }
}
