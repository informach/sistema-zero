import { ADULT_AGE_BAND, type AgeBand, type TrackRewardView } from '@sistemazero/core/age-bands'
import { learnerTrackSections } from '@sistemazero/core/band-tracks'
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm'
import { courseServesSession } from '../../../domain/course/course-distribution'
import {
  completedTrackEvents,
  completedTrackItems,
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
import { coinEvents, xpEvents } from './schema'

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

/** Os prêmios de conteúdo de um curso (o que entra no "rendeu" do item feito como desafio). */
const CONTENT_SOURCE_TYPES = new Set([
  'lesson_complete',
  'quiz_passed',
  'studio_passed',
  'unit_complete',
])

/**
 * Trilhas por faixa (G2): os prêmios de trilha que seguem um award, lidos na MESMA transação (o que
 * acabou de entrar já está no ledger e nas tentativas). A faixa é a do retrato guardado (a mesma do
 * ranking); o adulto é Realizador. As trilhas e os itens são os que a tela mostra
 * (`DrizzleLearnerTrackReader` + a régua da sessão do app); a regra fica no domínio.
 * - A conclusão de um curso ou de uma atividade: trilha completa e item feito como desafio.
 * - O conteúdo pago depois que o curso foi feito como desafio (o baú da última unidade, um quiz):
 *   conta de novo (`challenge_extra`, um por fonte).
 */
export async function trackRewardFollowUps(
  tx: Tx,
  input: {
    userId: string
    audience: 'kids' | 'adult'
    newEvents: readonly { sourceType: string; sourceId: string; amount: number }[]
    beforeSql: () => Promise<void>
  },
): Promise<AwardXpEventInput[]> {
  const content = input.newEvents.filter((event) => CONTENT_SOURCE_TYPES.has(event.sourceType))
  const extras = content.length > 0 ? await challengeExtras(tx, input, content) : []
  const completed = completedTrackItems(input.newEvents)
  if (completed.length === 0) return extras
  const { band, tracks } = await rewardTracks(tx, input)
  const touched = tracks.filter((track) =>
    track.items.some((entry) =>
      completed.some((item) => item.kind === entry.kind && item.id === entry.id),
    ),
  )
  if (touched.length === 0) return extras
  const isDone = await doneItems(tx, input, touched)
  const yields = new Map<string, ItemYield>()
  for (const item of completed) {
    await input.beforeSql()
    yields.set(`${item.kind}:${item.id}`, await yieldOf(tx, input, item))
  }
  return [
    ...extras,
    ...trackRewardEvents({
      band,
      tracks,
      completed,
      isDone,
      yieldOf: (item) => yields.get(`${item.kind}:${item.id}`) ?? { xp: 0, coins: 0 },
    }),
  ]
}

/**
 * Trilhas por faixa (G2): as trilhas que já estão completas e ainda não foram premiadas (a trilha
 * desafio feita inteira que vira a oficial no aniversário, por exemplo). Chamado quando a faixa sobe.
 */
export async function trackCompletionReconcile(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
): Promise<AwardXpEventInput[]> {
  const { band, tracks } = await rewardTracks(tx, input)
  return completedTrackEvents({ band, tracks, isDone: await doneItems(tx, input, tracks) })
}

// Tipo (não interface): `db.execute<T>` exige um registro com índice.
type ExtraRow = { source_type: string; source_id: string; amount: number; coins: number | string }

/** O conteúdo novo dos cursos já feitos como desafio, com as moedas que ele rendeu agora. */
async function challengeExtras(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
  content: readonly { sourceType: string; sourceId: string; amount: number }[],
): Promise<AwardXpEventInput[]> {
  const values = sql.join(
    content.map((e) => sql`(${e.sourceType}::text, ${e.sourceId}::uuid, ${e.amount}::int)`),
    sql`, `,
  )
  await input.beforeSql()
  const rows = await tx.execute<ExtraRow>(sql`
    with ev(source_type, source_id, amount) as (values ${values}),
    of_course as (
      select ev.*, coalesce(l.course_id, bl.course_id, m.course_id) as course_id from ev
      left join members.lessons l on ev.source_type = 'lesson_complete' and l.id = ev.source_id
      left join members.lesson_blocks b
        on ev.source_type in ('quiz_passed', 'studio_passed') and b.id = ev.source_id
      left join members.lessons bl on bl.id = b.lesson_id
      left join members.modules m on ev.source_type = 'unit_complete' and m.id = ev.source_id)
    select c.source_type, c.source_id::text as source_id, c.amount,
      coalesce((select sum(ce.amount) from members.coin_events ce
        where ce.user_id = ${input.userId}::uuid and ce.audience = ${input.audience}
          and ce.source_type::text = c.source_type and ce.source_id = c.source_id::text), 0) as coins
    from of_course c
    where c.course_id is not null and exists (
      select 1 from members.xp_events x
      where x.user_id = ${input.userId}::uuid and x.audience = ${input.audience}
        and x.source_type = 'challenge_bonus' and x.source_id = c.course_id)`)
  return [...rows].flatMap((row): AwardXpEventInput[] => {
    const coins = Number(row.coins)
    return row.amount > 0 || coins > 0
      ? [
          {
            sourceType: 'challenge_extra',
            sourceId: row.source_id,
            amount: Math.max(0, row.amount),
            coins: Math.max(0, coins),
          },
        ]
      : []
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

/**
 * A faixa guardada e as trilhas que contam: as publicadas do público e as trilhas seguintes das da
 * faixa (de onde vêm os desafios; a do Visionário é uma trilha do Realizador), lidas como a tela as
 * lê. Só os itens que a sessão do app abre; o curso para pais fica de fora (não rende XP, nem faz a
 * trilha completa nem a segura).
 */
async function rewardTracks(
  tx: Tx,
  input: { userId: string; audience: 'kids' | 'adult'; beforeSql: () => Promise<void> },
): Promise<{ band: AgeBand | null; tracks: RewardTrack[] }> {
  const band = await bandOf(tx, input)
  const reader = new DrizzleLearnerTrackReader(tx)
  await input.beforeSql()
  const published = await reader.published(input.audience)
  const known = new Set(published.map((track) => track.id))
  const nextIds = learnerTrackSections(band, published).challengeFrom.filter((id) => !known.has(id))
  await input.beforeSql()
  const next = await reader.byIds(nextIds, input.audience)
  const session = {
    app: input.audience === 'kids' ? ('kids' as const) : ('familia' as const),
    subjectKind:
      input.audience === 'kids' ? ('learner_profile' as const) : ('adult_account' as const),
    schoolStaff: false,
  }
  return {
    band,
    tracks: [...published, ...next].map((track) => {
      const seen = new Set<string>()
      return {
        id: track.id,
        ageBand: track.ageBand,
        nextTrackId: track.nextTrackId,
        items: track.items
          .filter(
            (item) =>
              item.distribution === null ||
              (item.distribution.learner !== 'parents' &&
                courseServesSession(item.distribution, session)),
          )
          // A etapa biblioteca inteira (Marco B) conta como as atividades dela: a trilha está
          // completa quando todas estão feitas (a mesma régua da tela) e cada uma rende o seu.
          .flatMap((item): (TrackItemRef & { challenge: boolean })[] =>
            item.kind === 'library'
              ? (item.library?.activities ?? []).map((activity) => ({
                  kind: 'activity',
                  id: activity.id,
                  challenge: item.challenge,
                }))
              : [{ kind: item.kind, id: item.id, challenge: item.challenge }],
          )
          .filter((item) => {
            const key = `${item.kind}:${item.id}`
            if (seen.has(key)) return false
            seen.add(key)
            return true
          }),
      }
    }),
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

/** Trilhas por faixa (G2): os prêmios de trilha dos últimos dias (o ledger), do mais novo. */
export async function recentTrackRewards(
  tx: Tx,
  userId: string,
  audience: 'kids' | 'adult',
  since: Date,
): Promise<TrackRewardView[]> {
  // As moedas do mesmo prêmio (o ledger de moedas guarda o id como texto e o tipo no enum dele; o
  // índice único da fonte garante no máximo uma linha). Sem linha (o teto diário), 0.
  const rows = await tx
    .select({
      sourceType: xpEvents.sourceType,
      sourceId: xpEvents.sourceId,
      amount: xpEvents.amount,
      coins: sql<number>`coalesce(${coinEvents.amount}, 0)`.mapWith(Number),
      createdAt: xpEvents.createdAt,
    })
    .from(xpEvents)
    .leftJoin(
      coinEvents,
      and(
        eq(coinEvents.userId, xpEvents.userId),
        eq(coinEvents.audience, xpEvents.audience),
        // A coluna de moedas comparada como ela é (sem cast), para o índice único da fonte valer
        // inteiro; o lado do XP só tem os dois tipos do filtro, levados ao enum das moedas.
        sql`${coinEvents.sourceType} = case when ${xpEvents.sourceType} = 'track_complete'
          then 'track_complete'::members.coin_source_type
          else 'challenge_bonus'::members.coin_source_type end`,
        sql`${coinEvents.sourceId} = ${xpEvents.sourceId}::text`,
      ),
    )
    .where(
      and(
        eq(xpEvents.userId, userId),
        eq(xpEvents.audience, audience),
        inArray(xpEvents.sourceType, ['track_complete', 'challenge_bonus']),
        gte(xpEvents.createdAt, since),
      ),
    )
    .orderBy(desc(xpEvents.createdAt))
    .limit(20)
  return rows.map((row) => ({
    kind:
      row.sourceType === 'track_complete' ? ('track_complete' as const) : ('challenge' as const),
    id: row.sourceId,
    xp: row.amount,
    coins: row.coins,
    at: row.createdAt.toISOString(),
  }))
}
