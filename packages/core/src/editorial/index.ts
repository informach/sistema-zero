import { z } from 'zod'

/**
 * A esteira de publicação (proposta de melhoria do admin, 03/12/2026, a partir do "ciclo de cada
 * publicação" da proposta Família): pauta, autoria e revisão, produção, qualificação e
 * publicado. Cada item é um registro leve que aponta para o conteúdo real (curso, aula,
 * biblioteca, atividade) sem copiar nada; a lista de qualificação do tipo trava a publicação.
 */

export const EDITORIAL_KINDS = [
  'curso',
  'aula',
  'biblioteca',
  'atividade',
  'explicacao',
  'correcao',
] as const
export type EditorialKind = (typeof EDITORIAL_KINDS)[number]

export const EDITORIAL_KIND_LABELS: Record<EditorialKind, string> = {
  curso: 'Curso',
  aula: 'Aula',
  biblioteca: 'Biblioteca',
  atividade: 'Atividade de biblioteca',
  explicacao: 'Explicação coletiva',
  correcao: 'Correção',
}

export const EDITORIAL_STAGES = [
  'pauta',
  'autoria_revisao',
  'producao',
  'qualificacao',
  'publicado',
] as const
export type EditorialStage = (typeof EDITORIAL_STAGES)[number]

export const EDITORIAL_STAGE_LABELS: Record<EditorialStage, string> = {
  pauta: 'Pauta',
  autoria_revisao: 'Autoria e revisão',
  producao: 'Produção',
  qualificacao: 'Qualificação',
  publicado: 'Publicado',
}

/** O que a pauta registra sobre cada etapa (o "ciclo de cada publicação" da proposta). */
export const EDITORIAL_STAGE_HINTS: Record<EditorialStage, string> = {
  pauta: 'Necessidade, objetivo, público e fonte',
  autoria_revisao: 'Conteúdo e linguagem adequados',
  producao: 'Aulas, materiais e metadados',
  qualificacao: 'Uso, acesso, direitos e aparelhos',
  publicado: 'Uma fonte; referências nas trilhas',
}

/** Para onde o item aponta (o conteúdo real). */
export const EDITORIAL_TARGET_KINDS = ['course', 'lesson', 'library', 'activity'] as const
export type EditorialTargetKind = (typeof EDITORIAL_TARGET_KINDS)[number]

/** Para onde cada tipo pode apontar. Explicação e correção nascem das dúvidas de uma aula. */
export const EDITORIAL_TARGETS_BY_KIND: Record<EditorialKind, readonly EditorialTargetKind[]> = {
  curso: ['course'],
  aula: ['lesson'],
  biblioteca: ['library'],
  atividade: ['activity'],
  explicacao: ['lesson', 'course'],
  correcao: ['lesson', 'course', 'activity', 'library'],
}

export interface QualificationCheck {
  key: string
  label: string
  detail: string
}

/** A conferência que exige outra pessoa: quem fez o conteúdo não marca a própria revisão final. */
export const FINAL_REVIEW_CHECK = 'revisao_final'

const finalReview: QualificationCheck = {
  key: FINAL_REVIEW_CHECK,
  label: 'Revisão final por outra pessoa',
  detail: 'Quem revisa não é quem fez.',
}

/**
 * A lista de qualificação de cada tipo. A da atividade de biblioteca é a do canvas (oito itens);
 * as outras seguem a mesma régua (uso, acesso, direitos e aparelhos, proposta Família).
 */
export const QUALIFICATION_CHECKS: Record<EditorialKind, readonly QualificationCheck[]> = {
  atividade: [
    {
      key: 'objetivo_publico',
      label: 'Objetivo, público e faixa sugerida',
      detail: 'Idade é sugestão, não trava.',
    },
    {
      key: 'prerequisitos',
      label: 'Pré-requisitos e apoios',
      detail: 'O que precisa ter feito antes e os apoios prontos.',
    },
    {
      key: 'regra_principal',
      label: 'A criança decide uma regra principal',
      detail: 'Ela cria parte da regra antes de jogar.',
    },
    {
      key: 'guia_mediacao',
      label: 'Guia de mediação revisado',
      detail: 'Para quem acompanha a criança.',
    },
    {
      key: 'acessibilidade',
      label: 'Acessibilidade',
      detail: 'Teclado, contraste, instruções por etapas e movimento reduzido.',
    },
    {
      key: 'testado_computador',
      label: 'Testado no computador',
      detail: 'Do começo ao fim, num computador de verdade.',
    },
    {
      key: 'testado_tablet',
      label: 'Testado no tablet',
      detail: 'Obrigatório quando a atividade é anunciada para tablet.',
    },
    finalReview,
  ],
  biblioteca: [
    {
      key: 'objetivo_publico',
      label: 'Objetivo, público e faixa sugerida',
      detail: 'Idade é sugestão, não trava.',
    },
    {
      key: 'niveis',
      label: 'Níveis e variantes conferidos',
      detail: 'Cada nível com começo, meio e fim.',
    },
    {
      key: 'guia_mediacao',
      label: 'Guia de mediação revisado',
      detail: 'Para quem acompanha a criança.',
    },
    {
      key: 'acessibilidade',
      label: 'Acessibilidade',
      detail: 'Teclado, contraste, instruções por etapas e movimento reduzido.',
    },
    {
      key: 'testado_aparelhos',
      label: 'Testado nos aparelhos anunciados',
      detail: 'Computador e, quando anunciado, tablet.',
    },
    finalReview,
  ],
  curso: [
    {
      key: 'objetivo_publico',
      label: 'Objetivo, público e duração',
      detail: 'Para quem é, o que a pessoa leva e quanto tempo pede.',
    },
    {
      key: 'roteiro_revisado',
      label: 'Roteiro revisado pela área',
      detail: 'Conteúdo e linguagem conferidos por quem entende do assunto.',
    },
    {
      key: 'transcricao',
      label: 'Transcrição e legendas',
      detail: 'Toda aula com vídeo tem as duas.',
    },
    {
      key: 'materiais',
      label: 'Materiais e exercícios conferidos',
      detail: 'Abrem, baixam e batem com a aula.',
    },
    {
      key: 'testado_celular',
      label: 'Testado no celular',
      detail: 'O Família prioriza o celular.',
    },
    {
      key: 'testado_computador',
      label: 'Testado no computador',
      detail: 'Do começo ao fim.',
    },
    {
      key: 'direitos_imagem',
      label: 'Direitos de imagem e de uso',
      detail: 'Autorizações de quem aparece e das obras usadas.',
    },
    finalReview,
  ],
  aula: [
    {
      key: 'objetivo',
      label: 'Objetivo da aula',
      detail: 'O que a pessoa consegue fazer depois.',
    },
    {
      key: 'transcricao',
      label: 'Transcrição e legendas',
      detail: 'Quando a aula tem vídeo.',
    },
    {
      key: 'materiais',
      label: 'Materiais conferidos',
      detail: 'Abrem, baixam e batem com a aula.',
    },
    {
      key: 'testado_celular',
      label: 'Testado no celular',
      detail: 'O Família prioriza o celular.',
    },
    finalReview,
  ],
  explicacao: [
    {
      key: 'responde_grupo',
      label: 'Responde as dúvidas do grupo',
      detail: 'Cobre o que as perguntas do grupo pediam.',
    },
    {
      key: 'linguagem',
      label: 'Linguagem simples',
      detail: 'Sem jargão, com exemplo do dia a dia.',
    },
    {
      key: 'lugar_na_aula',
      label: 'Entra no ponto certo da aula',
      detail: 'Aparece perto do minuto em que as dúvidas surgiram.',
    },
    finalReview,
  ],
  correcao: [
    {
      key: 'erro_descrito',
      label: 'O erro está descrito',
      detail: 'O que estava errado e onde.',
    },
    {
      key: 'correcao_conferida',
      label: 'Correção conferida na aula',
      detail: 'Visto na aula publicada, no celular e no computador.',
    },
    {
      key: 'progresso_preservado',
      label: 'Quem já fez não perde nada',
      detail: 'Progresso, certificado e direitos continuam.',
    },
    finalReview,
  ],
}

/**
 * Qualificação por ferramenta e aparelho (proposta Família, Etapa 4; decisão preservada 6): cada
 * ferramenta usada pelo curso testada no tablet. Fica fora da lista obrigatória da publicação (um
 * curso de computador não precisa dela) e pode ser marcada depois de publicado: a oficina
 * presencial, tablet primeiro, só nasce com as ferramentas do curso qualificadas.
 */
export const DEVICE_QUALIFICATION_CHECKS: Partial<
  Record<EditorialKind, readonly QualificationCheck[]>
> = {
  curso: [
    {
      key: 'tablet_estudio',
      label: 'Estúdio testado no tablet',
      detail: 'Toque, teclado virtual, retrato e paisagem, salvar e retomar.',
    },
    {
      key: 'tablet_pinta',
      label: 'Pinta testado no tablet',
      detail: 'Desenhar com o dedo, salvar e voltar ao projeto.',
    },
    {
      key: 'tablet_molda',
      label: 'Molda testado no tablet',
      detail: 'Girar e montar a peça com toque, sem mouse.',
    },
  ],
}

export function isDeviceQualificationKey(kind: EditorialKind, key: string): boolean {
  return DEVICE_QUALIFICATION_CHECKS[kind]?.some((check) => check.key === key) ?? false
}

const uuid = z.string().uuid()
const person = z.object({ userId: uuid, name: z.string().trim().min(1).max(120) }).strict()
const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/**
 * O conteúdo real. Aula e atividade levam também o pai (curso e biblioteca) só para o Admin
 * montar o link do editor; a trava da publicação usa apenas tipo e id.
 */
export const editorialTargetSchema = z
  .object({
    kind: z.enum(EDITORIAL_TARGET_KINDS),
    id: uuid,
    parentId: uuid.nullable().default(null),
  })
  .strict()
  .refine(
    (target) =>
      (target.kind === 'lesson' || target.kind === 'activity') === (target.parentId !== null),
    { message: 'Aula e atividade levam o curso ou a biblioteca; curso e biblioteca não levam.' },
  )
export type EditorialTarget = z.infer<typeof editorialTargetSchema>

export const editorialCheckViewSchema = z
  .object({
    key: z.string(),
    doneBy: person,
    doneAt: z.string().datetime(),
    note: z.string().nullable(),
  })
  .strict()
export type EditorialCheckView = z.infer<typeof editorialCheckViewSchema>

export const editorialItemViewSchema = z
  .object({
    id: uuid,
    kind: z.enum(EDITORIAL_KINDS),
    title: z.string(),
    stage: z.enum(EDITORIAL_STAGES),
    audience: z.enum(['kids', 'adult']).nullable(),
    target: editorialTargetSchema.nullable(),
    author: person.nullable(),
    reviewer: person.nullable(),
    dueOn: dayKey.nullable(),
    origin: z.string().nullable(),
    notes: z.string().nullable(),
    checks: z.array(editorialCheckViewSchema),
    version: z.number().int().positive(),
    createdBy: person,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    publishedAt: z.string().datetime().nullable(),
  })
  .strict()
export type EditorialItemView = z.infer<typeof editorialItemViewSchema>

export const editorialItemInputSchema = z
  .object({
    kind: z.enum(EDITORIAL_KINDS),
    title: z.string().trim().min(3, 'Dê um título com pelo menos 3 letras.').max(200),
    audience: z.enum(['kids', 'adult']).nullable().default(null),
    target: editorialTargetSchema.nullable().default(null),
    author: person.nullable().default(null),
    reviewer: person.nullable().default(null),
    dueOn: dayKey.nullable().default(null),
    origin: z.string().trim().max(200).nullable().default(null),
    notes: z.string().trim().max(2000).nullable().default(null),
  })
  .strict()
export type EditorialItemInput = z.infer<typeof editorialItemInputSchema>

/** Mudança de um item: só os campos enviados mudam; `version` é a trava contra edição velha. */
export const editorialItemPatchSchema = z
  .object({
    version: z.number().int().positive(),
    title: z.string().trim().min(3).max(200).optional(),
    stage: z.enum(EDITORIAL_STAGES).optional(),
    audience: z.enum(['kids', 'adult']).nullable().optional(),
    target: editorialTargetSchema.nullable().optional(),
    author: person.nullable().optional(),
    reviewer: person.nullable().optional(),
    dueOn: dayKey.nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()
export type EditorialItemPatch = z.infer<typeof editorialItemPatchSchema>

export const editorialCheckInputSchema = z
  .object({ done: z.boolean(), note: z.string().trim().max(500).nullable().default(null) })
  .strict()
export type EditorialCheckInput = z.infer<typeof editorialCheckInputSchema>

export const editorialItemListSchema = z
  .object({ items: z.array(editorialItemViewSchema), capped: z.boolean() })
  .strict()

/** Mais que isso numa lista é sinal de esteira sem limpeza: a leitura corta e avisa. */
export const EDITORIAL_LIST_MAX = 500
/** Publicados continuam no quadro por este tempo, para a equipe ver o que saiu. */
export const EDITORIAL_PUBLISHED_VISIBLE_DAYS = 30

export const EDITORIAL_ERROR_STATUS = {
  EDITORIAL_ITEM_NOT_FOUND: 404,
  EDITORIAL_TRACK_NOT_FOUND: 404,
  EDITORIAL_VERSION_CONFLICT: 409,
  EDITORIAL_NOT_QUALIFIED: 409,
  EDITORIAL_LOCKED: 409,
  EDITORIAL_SAME_REVIEWER: 403,
  EDITORIAL_INPUT_INVALID: 400,
} as const
export type EditorialErrorCode = keyof typeof EDITORIAL_ERROR_STATUS

export const CONTENT_ROLE_TARGETS = ['course', 'track', 'library'] as const
export type ContentRoleTarget = (typeof CONTENT_ROLE_TARGETS)[number]
export const CONTENT_ROLES = ['autor', 'revisor'] as const
export type ContentRole = (typeof CONTENT_ROLES)[number]
export const CONTENT_ROLE_LABELS: Record<ContentRole, string> = {
  autor: 'Autoria',
  revisor: 'Revisão',
}
export const CONTENT_ROLES_MAX = 20

const contentRoleEntry = z.object({ person, role: z.enum(CONTENT_ROLES) }).strict()

/**
 * Quem faz e quem revisa um curso, uma trilha ou uma biblioteca. É a base do papel Professor:
 * a professora só alcança o conteúdo em que aparece aqui.
 */
export const contentRolesViewSchema = z
  .object({
    targetKind: z.enum(CONTENT_ROLE_TARGETS),
    targetId: uuid,
    roles: z.array(contentRoleEntry),
  })
  .strict()
export type ContentRolesView = z.infer<typeof contentRolesViewSchema>

export const contentRolesInputSchema = z
  .object({
    targetKind: z.enum(CONTENT_ROLE_TARGETS),
    targetId: uuid,
    roles: z.array(contentRoleEntry).max(CONTENT_ROLES_MAX),
  })
  .strict()
  .refine(
    (input) =>
      new Set(input.roles.map((entry) => `${entry.person.userId}:${entry.role}`)).size ===
      input.roles.length,
    { message: 'A mesma pessoa aparece duas vezes no mesmo papel.' },
  )
export type ContentRolesInput = z.infer<typeof contentRolesInputSchema>

export interface QualificationState {
  total: number
  done: number
  missing: QualificationCheck[]
  complete: boolean
}

/** O que falta para publicar: a lista do tipo menos o que foi marcado. */
export function qualificationState(
  kind: EditorialKind,
  checks: readonly Pick<EditorialCheckView, 'key'>[],
): QualificationState {
  const list = QUALIFICATION_CHECKS[kind]
  const marked = new Set(checks.map((check) => check.key))
  const missing = list.filter((check) => !marked.has(check.key))
  return {
    total: list.length,
    done: list.length - missing.length,
    missing,
    complete: missing.length === 0,
  }
}

/** O link do editor do conteúdo real no Admin. */
export function editorialTargetHref(target: EditorialTarget): string {
  switch (target.kind) {
    case 'course':
      return `/admin/membros/cursos/${target.id}`
    case 'lesson':
      return `/admin/membros/cursos/${target.parentId}/aulas/${target.id}`
    case 'library':
    case 'activity':
      return '/admin/bibliotecas'
  }
}

// ── Trilhas editoriais (melhoria do admin, Lote 9) ──────────────────────────────────────────

/**
 * Uma trilha é uma lista ordenada de cursos que já existem: ela guarda só a referência (o ID do
 * curso), nunca uma cópia. A família vê só os cursos publicados da trilha.
 */
export const EDITORIAL_TRACK_MAX_COURSES = 30
/** Grupos com menos gente que isto não aparecem nos números da trilha. */
export const EDITORIAL_TRACK_PRIVACY_FLOOR = 10

const trackName = z.string().trim().min(3, 'Dê um nome com pelo menos 3 letras.').max(120)
const trackObjective = z.string().trim().min(10, 'Escreva o objetivo em uma frase.').max(500)
const trackCourseIds = z
  .array(uuid)
  .max(
    EDITORIAL_TRACK_MAX_COURSES,
    `Uma trilha tem no máximo ${EDITORIAL_TRACK_MAX_COURSES} cursos.`,
  )
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'O mesmo curso aparece duas vezes na trilha.',
  })

/** Cursos parentais legados estão no cadastro Kids, mas a trilha deles pertence aos adultos. */
export function editorialTrackAudience(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): 'kids' | 'adult' {
  return course.learner === 'parents' ? 'adult' : course.audience
}

export const editorialTrackCourseViewSchema = z
  .object({
    courseId: uuid,
    title: z.string(),
    status: z.enum(['draft', 'published', 'archived']),
    position: z.number().int().min(0),
  })
  .strict()

export const editorialTrackViewSchema = z
  .object({
    id: uuid,
    name: z.string(),
    objective: z.string(),
    audience: z.enum(['kids', 'adult']),
    featured: z.boolean(),
    sortOrder: z.number().int().min(0),
    archived: z.boolean(),
    courses: z.array(editorialTrackCourseViewSchema),
    version: z.number().int().positive(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type EditorialTrackView = z.infer<typeof editorialTrackViewSchema>

export const editorialTrackListSchema = z
  .object({ tracks: z.array(editorialTrackViewSchema) })
  .strict()

export const editorialTrackInputSchema = z
  .object({
    name: trackName,
    objective: trackObjective,
    audience: z.enum(['kids', 'adult']),
    featured: z.boolean().default(false),
    courseIds: trackCourseIds.default([]),
  })
  .strict()
export type EditorialTrackInput = z.infer<typeof editorialTrackInputSchema>

/**
 * Só os campos enviados mudam; o público não muda (os cursos são do público da trilha). A ordem
 * entre as trilhas muda só pela troca da ordem inteira (`editorialTrackOrderSchema`).
 */
export const editorialTrackPatchSchema = z
  .object({
    version: z.number().int().positive(),
    name: trackName.optional(),
    objective: trackObjective.optional(),
    featured: z.boolean().optional(),
    archived: z.boolean().optional(),
    courseIds: trackCourseIds.optional(),
  })
  .strict()
export type EditorialTrackPatch = z.infer<typeof editorialTrackPatchSchema>

/**
 * A ordem das trilhas de um público, inteira: o servidor confere que a lista é exatamente a atual
 * e grava as posições numa transação (nada de troca pela metade).
 */
export const editorialTrackOrderSchema = z
  .object({
    audience: z.enum(['kids', 'adult']),
    trackIds: z
      .array(uuid)
      .max(200)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'A mesma trilha aparece duas vezes.',
      }),
  })
  .strict()
export type EditorialTrackOrder = z.infer<typeof editorialTrackOrderSchema>

/**
 * Quem começou os cursos da trilha e quem seguiu para outro curso dela. Conta cada aluno (uma
 * conta adulta ou uma criança); abaixo do piso, o número vem `null` ("menos de 10"). Quando o
 * número de algum curso some, o total e "seguiram" somem junto, para ninguém deduzir o grupo
 * pequeno pela diferença.
 */
export const editorialTrackStatsSchema = z
  .object({
    trackId: uuid,
    started: z.number().int().min(0).nullable(),
    continued: z.number().int().min(0).nullable(),
    courses: z.array(
      z.object({ courseId: uuid, started: z.number().int().min(0).nullable() }).strict(),
    ),
  })
  .strict()
export type EditorialTrackStats = z.infer<typeof editorialTrackStatsSchema>

/** O que a vitrine da família lê: trilhas ativas, só com os cursos publicados. */
export const publishedTrackSchema = z
  .object({
    id: uuid,
    name: z.string(),
    objective: z.string(),
    featured: z.boolean(),
    courses: z.array(
      z
        .object({
          courseId: uuid,
          slug: z.string(),
          title: z.string(),
          subtitle: z.string().nullable(),
          coverImageUrl: z.string().nullable(),
        })
        .strict(),
    ),
  })
  .strict()
export type PublishedTrack = z.infer<typeof publishedTrackSchema>
export const publishedTrackListSchema = z.object({ tracks: z.array(publishedTrackSchema) }).strict()

/** O número da trilha com o piso de privacidade aplicado. */
export function trackCount(value: number): number | null {
  return value >= EDITORIAL_TRACK_PRIVACY_FLOOR ? value : null
}

// ── Papel Professor (melhoria do admin, Lote 16) ─────────────────────────────

/** Só os nomes de quem trabalha no conteúdo (a equipe e os professores), sem dados da conta. */
export const teachingPeopleSchema = z
  .object({
    people: z.array(
      z
        .object({
          userId: z.string().uuid(),
          name: z.string(),
          role: z.enum(['superadmin', 'admin', 'staff', 'professor']),
        })
        .strict(),
    ),
  })
  .strict()
export type TeachingPeople = z.infer<typeof teachingPeopleSchema>

/** Os cursos em que a pessoa é autora ou revisora ("Meus cursos"). */
export const teachingCoursesSchema = z
  .object({
    courses: z.array(
      z
        .object({
          courseId: z.string().uuid(),
          title: z.string(),
          audience: z.enum(['kids', 'adult']),
          status: z.string(),
          roles: z.array(z.enum(CONTENT_ROLES)),
        })
        .strict(),
    ),
  })
  .strict()
export type TeachingCourses = z.infer<typeof teachingCoursesSchema>
