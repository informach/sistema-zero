import { z } from 'zod'
import { AgeBandSchema, LearnerAgeBandViewSchema } from '../age-bands'
import { IdentityUuidSchema } from '../identity'
import { SKILL_IDS } from '../skills'

const Count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const Skills = z
  .array(z.strictObject({ skill: z.enum(SKILL_IDS), count: Count.positive() }))
  .max(SKILL_IDS.length)
  .refine(
    (items) => new Set(items.map((item) => item.skill)).size === items.length,
    'Habilidade repetida.',
  )
  .readonly()
/** Local read_progress projection. Absence/limits are explicit; no source IDs, account or authority. */
export const ParentDashboardSchema = z
  .strictObject({
    // Trilhas por faixa (U2): a faixa e as trilhas da criança no lugar da Jornada (versão 2).
    schemaVersion: z.literal(2),
    profileId: IdentityUuidSchema,
    /**
     * A faixa efetiva da criança (a da idade, a da turma ou o piso depois da turma). Sem faixa:
     * `stale: false` = falta a data de nascimento; `stale: true` = não deu para ler agora.
     */
    band: LearnerAgeBandViewSchema,
    /**
     * As trilhas da faixa dela, lidas em melhor esforço: `unavailable` = não deu para ler a tempo
     * (as fontes da faixa ou as trilhas), e o resto do resumo vale do mesmo jeito.
     */
    tracks: z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('read'),
        /** Quantos itens feitos e o próximo, na ordem da autoria. */
        items: z
          .array(
            z.strictObject({
              id: IdentityUuidSchema,
              name: z.string(),
              areaSlug: z.string().nullable(),
              ageBand: AgeBandSchema.nullable(),
              done: Count,
              total: Count,
              /** O título do próximo item a fazer; `null` com a trilha completa. */
              next: z.string().nullable(),
            }),
          )
          .max(50)
          .readonly(),
        /** A trilha desafio (os itens da faixa seguinte); `null` sem desafio. */
        challenges: z.strictObject({ band: AgeBandSchema, done: Count, total: Count }).nullable(),
      }),
      z.strictObject({ state: z.literal('unavailable') }),
    ]),
    gamification: z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('recorded'),
        xp: Count,
        streak: z.strictObject({ current: Count, best: Count }),
      }),
      z.strictObject({ state: z.literal('not_recorded') }),
    ]),
    counts: z.strictObject({
      badges: Count,
      coursesInProgress: Count,
      coursesCompleted: Count,
      submissions: Count,
    }),
    /**
     * Mesa da família (15/12/2026): os cursos começados e não concluídos, os mais recentes primeiro
     * (até 20). Opcional: o members de antes não manda, e a tela só não mostra o curso atual.
     * `currentLesson` é a próxima aula (as concluídas + 1, no máximo o total).
     */
    courses: z
      .array(
        z.strictObject({
          courseId: IdentityUuidSchema,
          title: z.string(),
          currentLesson: Count.positive(),
          totalLessons: Count.positive(),
          completedLessons: Count,
        }),
      )
      .max(20)
      .readonly()
      .optional(),
    week: z.strictObject({
      xpEarned: Count,
      lessonsCompleted: Count,
      quizzesPassed: Count,
      badgesUnlocked: Count,
      submissionsSubmitted: Count,
    }),
    skills: z.strictObject({
      week: Skills,
      month: Skills,
      highlight: z
        .discriminatedUnion('kind', [
          z.strictObject({
            kind: z.literal('objective'),
            skill: z.enum(SKILL_IDS),
            label: z.string(),
            attempts: Count.positive(),
            lessonTitle: z.string(),
          }),
          z.strictObject({
            kind: z.literal('sections'),
            skill: z.enum(SKILL_IDS),
            count: Count.positive(),
            lessonTitle: z.string(),
          }),
        ])
        .nullable(),
    }),
    learningTopics: z
      .array(
        z.strictObject({
          lessonId: IdentityUuidSchema,
          lessonTitle: z.string(),
          topics: z.array(z.string()).readonly(),
        }),
      )
      .max(500)
      .readonly(),
    limits: z.strictObject({ skills: z.boolean(), topics: z.boolean() }),
  })
  .superRefine((view, ctx) => {
    if (
      view.tracks.state === 'read' &&
      (view.tracks.items.some((track) => track.done > track.total) ||
        (view.tracks.challenges && view.tracks.challenges.done > view.tracks.challenges.total))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['tracks'],
        message: 'Trilha com mais feitos que itens.',
      })
    if (
      view.courses?.some(
        (course) =>
          course.completedLessons >= course.totalLessons ||
          course.currentLesson > course.totalLessons,
      )
    )
      ctx.addIssue({
        code: 'custom',
        path: ['courses'],
        message: 'Curso em andamento com mais aulas feitas que o total.',
      })
    if (
      new Set(view.learningTopics.map((topic) => topic.lessonId)).size !==
      view.learningTopics.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['learningTopics'],
        message: 'Aula repetida no resumo.',
      })
  })
  .readonly()
export type ParentDashboard = z.infer<typeof ParentDashboardSchema>

/**
 * A faixa de cada criança para a moldura do Família (Mesa da família, 15/12/2026): a bolinha do
 * menu e dos cartões na cor da faixa. Só os perfis com `read_progress` atual voltam; a faixa é a
 * mesma que o resumo da semana já mostra (a efetiva), e `null` quando não há faixa conhecida.
 */
export const ParentChildBandsSchema = z
  .strictObject({
    bands: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          band: AgeBandSchema.nullable(),
        }),
      )
      .max(100)
      .readonly(),
  })
  .readonly()
export type ParentChildBands = z.infer<typeof ParentChildBandsSchema>
