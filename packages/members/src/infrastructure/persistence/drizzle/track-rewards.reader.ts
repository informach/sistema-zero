import { ADULT_AGE_BAND, type AgeBand } from '@sistemazero/core/age-bands'
import { eq, sql } from 'drizzle-orm'
import { courseServesSession } from '../../../domain/course/course-distribution'
import {
  type ItemYield,
  type RewardTrack,
  type TrackItemRef,
  trackMissionOpportunities,
  trackRewardEvents,
} from '../../../domain/gamification/track-rewards'
import type { AwardXpEventInput } from '../../../domain/ports/gamification-repository.port'
import type { Database } from './db'
import { learnerBandSnapshots } from './learner-band.schema'
import { DrizzleLearnerTrackReader } from './learner-track.reader'

/** A transação do award ou a conexão da leitura das missões (a transação serve onde a conexão serve). */
type Tx = Database

// Tipo (não interface): `db.execute<T>` exige um registro com índice.
type YieldRow = { xp: number | string | null; coins: number | string | null }

/**
 * As fontes de XP e moeda do conteúdo de um curso: aulas, quizzes, projetos e baús. Comparadas como
 * texto: no ledger de XP o `source_id` é uuid, no de moedas é texto.
 */
const COURSE_CONTENT_SOURCES = sql`
  (x.source_type = 'lesson_complete' and x.source_id::text in (
      select l.id::text from members.lessons l where l.course_id = c.id))
  or (x.source_type in ('quiz_passed', 'studio_passed') and x.source_id::text in (
      select b.id::text from members.lesson_blocks b join members.lessons l on l.id = b.lesson_id
      where l.course_id = c.id))
  or (x.source_type = 'unit_complete' and x.source_id::text in (
      select m.id::text from members.modules m where m.course_id = c.id))`

/**
 * Trilhas por faixa (G2): os prêmios de trilha que seguem a conclusão de cursos e atividades, lidos
 * na MESMA transação do award (o curso ou a atividade concluídos agora já estão no ledger e nas
 * tentativas). A faixa é a do retrato guardado (a mesma do ranking); o adulto é Realizador. As
 * trilhas e os itens são os que a tela mostra (`DrizzleLearnerTrackReader` + a régua da sessão do
 * app); a regra fica no domínio (`trackRewardEvents`).
 */
export async function trackRewardFollowUps(
  tx: Tx,
  input: {
    userId: string
    audience: 'kids' | 'adult'
    completed: readonly TrackItemRef[]
    beforeSql: () => Promise<void>
  },
): Promise<AwardXpEventInput[]> {
  if (input.completed.length === 0) return []
  const { band, tracks } = await rewardTracks(tx, input)
  const touched = tracks.filter((track) =>
    track.items.some((entry) =>
      input.completed.some((item) => item.kind === entry.kind && item.id === entry.id),
    ),
  )
  if (touched.length === 0) return []
  const isDone = await doneItems(tx, input, touched)
  const yields = new Map<string, ItemYield>()
  for (const item of input.completed) {
    await input.beforeSql()
    yields.set(`${item.kind}:${item.id}`, await yieldOf(tx, input, item))
  }
  return trackRewardEvents({
    band,
    tracks,
    completed: input.completed,
    isDone,
    yieldOf: (item) => yields.get(`${item.kind}:${item.id}`) ?? { xp: 0, coins: 0 },
  })
}

/**
 * Trilhas por faixa (G2): o que ainda dá para fazer nas trilhas, para as missões de trilha (as que
 * não dão para cumprir somem, como as de aula). Mesma faixa, trilhas e régua dos prêmios.
 */
export async function trackMissionOpportunitiesOn(
  db: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
): Promise<{ trackItems: number; challenges: number; tracks: number }> {
  const { band, tracks } = await rewardTracks(db, input)
  return trackMissionOpportunities({ band, tracks, isDone: await doneItems(db, input, tracks) })
}

/** A faixa guardada e as trilhas publicadas do público, só com os itens que a sessão do app abre. */
async function rewardTracks(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
): Promise<{ band: AgeBand | null; tracks: RewardTrack[] }> {
  const band = await bandOf(tx, input)
  await input.beforeSql()
  const published = await new DrizzleLearnerTrackReader(tx).published(input.audience)
  const session = {
    app: input.audience === 'kids' ? ('kids' as const) : ('familia' as const),
    subjectKind:
      input.audience === 'kids' ? ('learner_profile' as const) : ('adult_account' as const),
    schoolStaff: false,
  }
  return {
    band,
    tracks: published.map((track) => ({
      id: track.id,
      ageBand: track.ageBand,
      nextTrackId: track.nextTrackId,
      items: track.items
        .filter(
          (item) => item.distribution === null || courseServesSession(item.distribution, session),
        )
        .map((item) => ({ kind: item.kind, id: item.id, challenge: item.challenge })),
    })),
  }
}

/** Dos itens das trilhas dadas, os que a pessoa concluiu (o mesmo leitor da tela de trilhas). */
async function doneItems(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
  tracks: readonly RewardTrack[],
): Promise<(item: TrackItemRef) => boolean> {
  const items = tracks.flatMap((track) => track.items)
  const courseIds = [...new Set(items.filter((i) => i.kind === 'course').map((i) => i.id))]
  const activityIds = [...new Set(items.filter((i) => i.kind === 'activity').map((i) => i.id))]
  const reader = new DrizzleLearnerTrackReader(tx)
  await input.beforeSql()
  const courses = await reader.completedCourses(input.userId, input.audience, courseIds)
  await input.beforeSql()
  const activities =
    input.audience === 'kids'
      ? await reader.completedActivities(input.userId, activityIds)
      : new Set<string>()
  return (item) => (item.kind === 'course' ? courses.has(item.id) : activities.has(item.id))
}

async function bandOf(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
): Promise<AgeBand | null> {
  if (input.audience === 'adult') return ADULT_AGE_BAND
  await input.beforeSql()
  const [row] = await tx
    .select({ band: learnerBandSnapshots.band })
    .from(learnerBandSnapshots)
    .where(eq(learnerBandSnapshots.profileId, input.userId))
    .limit(1)
  return row?.band ?? null
}

/** O que o item rendeu no ledger (as moedas já com o teto diário aplicado). */
async function yieldOf(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult' },
  item: TrackItemRef,
): Promise<ItemYield> {
  const owner = sql`x.user_id = ${input.userId}::uuid and x.audience = ${input.audience}`
  const sources =
    item.kind === 'activity'
      ? sql`x.source_type = 'activity_complete' and x.source_id::text = ${item.id.toLowerCase()}`
      : sql`exists (select 1 from members.courses c where c.id = ${item.id}::uuid and (${COURSE_CONTENT_SOURCES}))`
  const [row] = await tx.execute<YieldRow>(sql`
    select
      (select coalesce(sum(x.amount), 0) from members.xp_events x where ${owner} and ${sources}) as xp,
      (select coalesce(sum(x.amount), 0) from members.coin_events x where ${owner} and ${sources}) as coins`)
  return { xp: Number(row?.xp ?? 0), coins: Number(row?.coins ?? 0) }
}
