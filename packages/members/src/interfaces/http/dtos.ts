import {
  CERTIFICATE_SIGNATURE_ROLES,
  MAX_SIGNATURE_CREDENTIALS_CHARS,
  MAX_WORKLOAD_HOURS,
  MIN_WORKLOAD_HOURS,
} from '@sistemazero/core/course/certificate'
import { COURSE_LEARNERS } from '@sistemazero/core/course/learner'
import { COURSE_MODALITIES } from '@sistemazero/core/course/modality'
import { MAX_COURSE_PRESENTER_NAME_LENGTH } from '@sistemazero/core/course/presenter'
import { CONTENT_FINGERPRINT_PATTERN } from '@sistemazero/core/creations'
import {
  HELP_COLLECTION_ICONS,
  HELP_COLLECTION_TONES,
  HELP_SLUG_MAX,
  HELP_TOOL_REFS,
  HELP_TUTORIAL_KINDS,
  HELP_TUTORIAL_STATUSES,
  HELP_VIDEO_PROVIDERS,
} from '@sistemazero/core/help'
import { MAX_INSTITUTION_LINK_CLAIMS } from '@sistemazero/core/institutions'
import {
  ART_SLOT_NAME_MAX_CHARS,
  ART_SLOT_NAME_PATTERN,
  CENA_VIVA_PREDICTION_SCENE,
  CENA_VIVA_PREVISAO_CENARIOS,
  CENA_VIVA_PREVISAO_COLUNAS,
  CENA_VIVA_PREVISAO_LINHAS,
  CENA_VIVA_PREVISAO_MAX_ELENCO,
  CENA_VIVA_PREVISAO_MAX_ESTRELAS,
  CENA_VIVA_PREVISAO_PERSONAGENS,
  CONHECA_TEMAS,
  JEITO_PREDICTION_SCENE_IDS,
  LESSON_BRIEF_LIMITS,
  MATERIALS_TEXT_MAX_CHARS,
  MAX_STUDIO_ART_SLOTS,
  MOLDA_LESSON_MAX_TRIANGLES,
  MOLDA_LESSON_TEMPLATE_IDS,
  MOLDA_LESSON_TOOL_TIERS,
} from '@sistemazero/core/learning'
import { LESSON_SET_STATUSES } from '@sistemazero/core/lesson-sets'
import { SESSION_APPS } from '@sistemazero/core/security'
import { SKILL_IDS } from '@sistemazero/core/skills'
import { STUDIO_READABLE_PROJECT_ID_PATTERN } from '@sistemazero/core/studio/project-format'
import { TRAIL_BADGE_PATTERN } from '@sistemazero/core/trail-badge'
import { t } from 'elysia'
import { MAX_SUBMISSION_MESSAGE_CHARS, PINTA_ASSET_KINDS } from '../../domain/course/lesson-block'
import { InteractiveBlockSchema } from './learning.dtos'
import { moduleAnimationInputSchema } from './module-animation.schema'

// Ids que vão a colunas `uuid` validam o FORMATO na borda — um id lixo chegaria
// ao Postgres como 22P02 e viraria 500 INTERNAL_ERROR (padrão do catalog).
const UUID_PATTERN = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
const UUID = t.String({ pattern: UUID_PATTERN })

// Slug de curso/aula nos PARAMS de rota (MESMO formato da autoria): valida tamanho e
// caracteres na borda — um `:slug` cru era `t.String()` sem teto indo direto ao DB.
const SLUG = t.String({ minLength: 1, maxLength: 200, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' })

// ── Params de rota com ids uuid (Elysia valida ANTES do handler → 400) ──────
export const IdParams = t.Object({ id: UUID })
/**
 * Corpo OPCIONAL do claim: os tipos de job que o worker entende além da conta. Sem corpo
 * (worker antigo) = só exclusão de conta. Strings livres e curtas: escopo desconhecido é
 * ignorado no serviço, para um worker mais novo não virar 422 num members mais velho.
 */
export const CreationCleanupClaimBody = t.Optional(
  t.Object({
    scopes: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 32 }), { maxItems: 8 })),
  }),
)

const CLEANUP_REVISION = t.Integer({ minimum: 1, maximum: 2147483647 })
export const CreationCleanupFailureBody = t.Object({
  error: t.String({ minLength: 1, maxLength: 1000 }),
  attempts: t.Integer({ minimum: 1, maximum: 1000 }),
  /** A versão da lista de prefixos do apagamento de um sujeito (`subject-erasure`). */
  revision: t.Optional(CLEANUP_REVISION),
})
/** Corpo OPCIONAL da confirmação: só o job `subject-erasure` manda a versão da lista. */
export const CreationCleanupCompleteBody = t.Optional(
  t.Object({ revision: t.Optional(CLEANUP_REVISION) }),
)

export const AccountDeletionFinalizeBody = t.Object({
  accountId: UUID,
  userIds: t.Array(UUID, { minItems: 1, maxItems: 51 }),
})
export const UserIdParams = t.Object({ userId: UUID })
export const CourseIdParams = t.Object({ courseId: UUID })
export const ModuleIdParams = t.Object({ moduleId: UUID })
export const LessonIdParams = t.Object({ lessonId: UUID })
export const SlugParams = t.Object({ slug: SLUG })
export const SlugLessonParams = t.Object({ slug: SLUG, lessonId: UUID })
export const AttachmentResolveParams = t.Object({
  slug: SLUG,
  lessonId: UUID,
  attachmentId: UUID,
})
export const MaterialDownloadBody = t.Object({
  actor: t.Unknown(),
  requesterAccountId: UUID,
  readReceipt: t.Unknown(),
  courseSlug: SLUG,
  lessonId: UUID,
  attachmentId: UUID,
  blockId: UUID,
  itemId: UUID,
  expectedRevision: t.String({ pattern: '^[0-9a-f]{32}$' }),
  expectedStorageRefHash: t.String({ pattern: '^[0-9a-f]{64}$' }),
  /**
   * Revisão da A4: a sessão que o member-shell verificou (o app e os vínculos da claim `inst`),
   * para a mesma régua de acesso dos caminhos com os cabeçalhos da sessão. Opcional: o BFF anterior
   * não manda, e vale a régua de antes.
   */
  session: t.Optional(
    t.Object({
      app: t.Union(SESSION_APPS.map((app) => t.Literal(app))),
      institutions: t.Array(
        t.Object({
          i: UUID,
          k: t.String({ minLength: 1, maxLength: 32 }),
          r: t.String({ minLength: 1, maxLength: 32 }),
          g: t.Optional(t.String({ minLength: 1, maxLength: 8 })),
        }),
        { maxItems: MAX_INSTITUTION_LINK_CLAIMS },
      ),
    }),
  ),
})
export const EbookResolveParams = t.Object({ slug: SLUG, lessonId: UUID, blockId: UUID })
export const QuizAttemptParams = t.Object({ lessonId: UUID, blockId: UUID })
export const CertificateParams = t.Object({ lessonId: UUID, blockId: UUID })

// Audiência da vitrine (plataforma): `adult` (community) | `kids` (community-kids).
const AUDIENCE = t.Union([t.Literal('adult'), t.Literal('kids')])

/**
 * Query das LISTAGENS do aluno (`GET /members/courses` e `/catalog`): qual vitrine
 * o BFF chamador quer. Ausente → `adult` (zero regressão no community atual);
 * valor inválido → 400 na borda.
 */
export const AudienceQuery = t.Object({ audience: t.Optional(AUDIENCE) })

/**
 * Query de `GET /members/courses` e `/members/catalog`: a vitrine (`audience`) e para quem
 * (`learner`, 14/11/2026). Ausente → `child`; `parents` lista os cursos para pais da conta.
 */
export const CourseListQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  learner: t.Optional(t.Union([t.Literal('child'), t.Literal('parents')])),
})

/**
 * Query de `GET /members/gamification/me`: a gamificação é SEGREGADA por
 * vitrine — `?audience=adult|kids` escolhe o perfil (ausente → `adult`, como
 * nas listagens); `?ranking=true` pede TAMBÉM a colocação no ranking de XP da
 * MESMA vitrine (cálculo extra — os widgets omitem).
 */
export const GamificationQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  ranking: t.Optional(t.Literal('true')),
})

/** Página pública do ranking geral. Números de query são coagidos pelo TypeBox/Elysia. */
export const RankingQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  cursor: t.Optional(t.String({ minLength: 1, maxLength: 512 })),
})

// ── Uso de IA (quota por conta) ──────────────────────────────────────────────
/**
 * `feature` identifica o RECURSO que consome IA (`pensa-chat`/`pensa-synthesis`/
 * `studio-describe`/futuros) — string kebab validada na borda; recurso novo é só
 * uma string nova (zero migration). O consumo é sempre de 1 crédito.
 */
export const AiUsageConsumeBody = t.Object({
  feature: t.String({ minLength: 2, maxLength: 40, pattern: '^[a-z0-9][a-z0-9-]{1,39}$' }),
})

/** `?month=YYYY-MM` (ausente → mês civil SP corrente). Validação semântica no service. */
export const AiUsageStatsQuery = t.Object({
  month: t.Optional(t.String({ minLength: 7, maxLength: 7 })),
  excludeAccountIds: t.Optional(t.String({ maxLength: 7400 })),
})

/** `?days=` do funil do Pensa (ausente → 30). */
export const PensaFunnelQuery = t.Object({
  audience: t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')])),
  days: t.Optional(t.Numeric({ minimum: 1, maximum: 365 })),
})

// ── Zappy do Studio ─────────────────────────────────────────────────────────
const STUDIO_LOCAL_PROJECT_ID = t.String({
  minLength: 1,
  maxLength: 128,
  pattern: STUDIO_READABLE_PROJECT_ID_PATTERN.source,
})
export const ZappyHistoryQuery = t.Object({
  audience: t.Optional(t.Union([t.Literal('adult'), t.Literal('kids')])),
  projectId: STUDIO_LOCAL_PROJECT_ID,
  before: t.Optional(UUID),
})
const ZappyActor = t.Object({
  audience: t.Optional(t.Union([t.Literal('adult'), t.Literal('kids')])),
  userId: UUID,
  accountId: UUID,
  privileged: t.Boolean(),
})
export const ZappyInternalQuestionBody = t.Object({
  programmingLanguage: t.Optional(t.Union([t.Literal('javascript'), t.Literal('python')])),
  actor: ZappyActor,
  projectId: STUDIO_LOCAL_PROJECT_ID,
  clientMessageId: UUID,
  question: t.String({ minLength: 1, maxLength: 1000 }),
})
export const ZappyQuestionParams = t.Object({ id: UUID })
export const ZappyInternalResponseBody = t.Object({
  actor: ZappyActor,
  projectId: STUDIO_LOCAL_PROJECT_ID,
  latencyMs: t.Integer({ minimum: 0, maximum: 600000 }),
  outcome: t.Optional(
    t.Union([
      t.Literal('normal'),
      t.Literal('refusal'),
      t.Literal('needs-context'),
      t.Literal('quota'),
      t.Literal('error'),
      t.Literal('rejected'),
    ]),
  ),
  /** Motivo da reprova da validação (auditoria; nunca volta à criança). */
  rejection: t.Optional(t.String({ minLength: 1, maxLength: 40 })),
  response: t.Object({
    programmingLanguage: t.Optional(t.Union([t.Literal('javascript'), t.Literal('python')])),
    id: UUID,
    intent: t.Optional(t.Union([t.Literal('explain'), t.Literal('investigate')])),
    kind: t.Optional(t.Union([t.Literal('classic'), t.Literal('pro')])),
    fileReferences: t.Optional(
      t.Array(
        t.Object({
          path: t.String({ minLength: 1, maxLength: 240 }),
          startLine: t.Optional(t.Integer({ minimum: 1, maximum: 10_000_000 })),
          endLine: t.Optional(t.Integer({ minimum: 1, maximum: 10_000_000 })),
          sourceHash: t.Optional(t.String({ pattern: '^sha256-[A-Za-z0-9+/]{43}=$' })),
          contextDigest: t.Optional(t.String({ pattern: '^sha256-[A-Za-z0-9+/]{43}=$' })),
          excerptId: t.Optional(t.String({ pattern: '^[A-Za-z0-9_-]{1,64}$' })),
        }),
        { maxItems: 5 },
      ),
    ),
    sourceRevision: t.Optional(t.Integer({ minimum: 0 })),
    text: t.String({ minLength: 1, maxLength: 8000 }),
    scope: t.Union([
      t.Literal('block'),
      t.Literal('mechanic'),
      t.Literal('error'),
      t.Literal('concept'),
      t.Literal('lesson'),
      t.Literal('needs-context'),
      t.Literal('redirect-pensa'),
      t.Literal('redirect-pinta'),
      t.Literal('unsupported'),
      t.Literal('project-review'),
      // Acabou a ajuda de IA da família. Persistido de propósito: sem ele, a
      // recusa volta do histórico com cara de aula (e com "isso ajudou?").
      t.Literal('quota'),
    ]),
    blockReferences: t.Array(
      t.Object({
        blockId: t.Optional(t.String({ minLength: 1, maxLength: 128 })),
        blockType: t.String({ minLength: 1, maxLength: 128 }),
        name: t.String({ minLength: 1, maxLength: 240 }),
        category: t.String({ minLength: 1, maxLength: 160 }),
        subcategory: t.Optional(t.String({ maxLength: 160 })),
        // ⚠️ Campo NÃO declarado aqui é REMOVIDO pelo `normalize` default do
        // Elysia — sem barulho, sem 422. Foi assim que o `palettePath` sumiu
        // entre o BFF e o banco desde que nasceu: o chip nunca mostrou a trilha
        // real, só o fallback categoria › subcategoria.
        palettePath: t.Optional(
          t.Array(t.String({ minLength: 1, maxLength: 80 }), { maxItems: 4 }),
        ),
        area: t.String({ minLength: 1, maxLength: 80 }),
      }),
      { maxItems: 12 },
    ),
    lessonReferences: t.Optional(
      t.Array(
        t.Object({
          courseId: UUID,
          courseSlug: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
          lessonId: UUID,
          title: t.String({ minLength: 1, maxLength: 240 }),
        }),
        { maxItems: 6 },
      ),
    ),
    // Tutoriais do "Como fazer" que a resposta cita (o chip "Passo a passo: …" no painel).
    helpReferences: t.Optional(
      t.Array(
        t.Object({
          slug: t.String({ minLength: 1, maxLength: 80, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' }),
          title: t.String({ minLength: 1, maxLength: 240 }),
        }),
        { maxItems: 3 },
      ),
    ),
    suggestions: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 60 }), { maxItems: 3 })),
    createdAt: t.String({ minLength: 20, maxLength: 40 }),
  }),
})
export const ZappyFeedbackBody = t.Object({
  projectId: STUDIO_LOCAL_PROJECT_ID,
  responseId: UUID,
  useful: t.Boolean(),
})

// ── Avatar (guarda-roupa por camadas) ───────────────────────────────────────
// Ids do catálogo em código (não uuid). Os do avatar do pack têm sublinhado
// (`cabelo_arco_iris_pacote`), os do quarto, hífen: a régua aceita os dois.
const AVATAR_SLUG = t.String({ minLength: 1, maxLength: 64, pattern: '^[a-z0-9_-]+$' })

export const AvatarPartParams = t.Object({ partId: AVATAR_SLUG })

/** Corpo de `PUT /members/avatar/photo` — URL do snapshot (só http(s); o BFF sobe o R2). */
export const AvatarPhotoBody = t.Object({
  photoUrl: t.String({ minLength: 1, maxLength: 2000, pattern: '^https?://' }),
})

/** Params de `GET /members/profiles/:profileId/public` (uuid na borda). */
export const PublicProfileParams = t.Object({ profileId: UUID })

/**
 * Query de `GET /members/avatars` (aluno, via gateway): avatar+nível em LOTE por
 * profileId, para o BFF do fórum kids pintar rosto+aura de cada autor de tópico/
 * comentário numa ida (sem N+1). `ids` = CSV de uuids de perfil (uuid validado + teto
 * 50 via `parseProfileIds`); `audience` ausente → `kids` (único consumidor é a vitrine kids).
 */
export const AvatarsBatchQuery = t.Object({
  ids: t.String({ minLength: 1, maxLength: 2000 }),
  audience: t.Optional(AUDIENCE),
})

// ── Missões + proteção de sequência ──────────────────────────────────────────
export const MissionSlugParams = t.Object({ slug: AVATAR_SLUG })
/** Baú de fim de unidade: o curso pelo slug, a unidade pelo id do módulo. */
export const UnitChestParams = t.Object({ slug: SLUG, moduleId: UUID })
/** Marco B (B5): o baú no fim de uma unidade da trilha. */
export const TrackUnitChestParams = t.Object({ id: UUID, unitId: UUID })

const ISO_DATE = t.String({ minLength: 10, maxLength: 10, pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
/** Corpo de `PUT /members/gamification/vacation` — janela (ou null/null p/ limpar). */
export const VacationBody = t.Object({
  from: t.Union([ISO_DATE, t.Null()]),
  to: t.Union([ISO_DATE, t.Null()]),
})

// ── Quarto virtual ──────────────────────────────────────────────────────────
export const RoomItemParams = t.Object({ itemId: AVATAR_SLUG })

// Cor de parede: hex de 6 dígitos na BORDA; a PALETA curada é checada no domínio
// (`canonicalizeRoomState` descarta cor fora dela — borda valida formato, domínio semântica).
const HEX_COLOR = t.String({ pattern: '^#[0-9a-fA-F]{6}$' })

/** Corpo de `PUT /members/room` — estado montado (o serviço valida posse/grade/paleta). */
export const RoomStateBody = t.Object({
  theme: AVATAR_SLUG,
  placedItems: t.Array(
    t.Object({
      itemId: AVATAR_SLUG,
      x: t.Integer({ minimum: 0, maximum: 64 }),
      y: t.Integer({ minimum: 0, maximum: 64 }),
      // Rotação em quartos de volta (0–3). Ausente = 0; o domínio re-normaliza.
      rot: t.Optional(t.Integer({ minimum: 0, maximum: 3 })),
      // Item de PAREDE: em qual parede (x=horizontal, y=altura). Ausente = item de chão.
      wall: t.Optional(t.Union([t.Literal('left'), t.Literal('right')])),
      // EM CIMA de uma superfície (24/07): itemId do pai + nicho. ⚠️ o normalize do
      // Elysia REMOVE campo não declarado — sem estes dois aqui o filho chegava ao
      // domínio como item de chão em (0,0) e a colocação se perdia em silêncio.
      on: t.Optional(AVATAR_SLUG),
      slot: t.Optional(t.Integer({ minimum: 0, maximum: 32 })),
    }),
    { maxItems: 60 },
  ),
  pet: t.Union([AVATAR_SLUG, t.Null()]),
  // Pintar paredes (cada lado opcional). Piso/luz como slug do catálogo (posse no domínio).
  wallColors: t.Optional(t.Object({ left: t.Optional(HEX_COLOR), right: t.Optional(HEX_COLOR) })),
  floor: t.Optional(AVATAR_SLUG),
  lighting: t.Optional(AVATAR_SLUG),
})

/**
 * Corpo de `PUT /members/avatar`: encaixe → peça do pack, e o filtro (menina, menino ou todos).
 * A borda confere só a forma; quem confere as regras do pack e a posse é o domínio
 * (`assertEquippableConfig`: peça desconhecida ou que não combina → 400; paga sem ter → 403).
 * `maxProperties` segura um Record gigante (o pack tem 17 encaixes).
 */
export const AvatarConfigBody = t.Object({
  slots: t.Record(t.String({ maxLength: 40 }), AVATAR_SLUG, { maxProperties: 32 }),
  filter: t.Optional(t.Union([t.Literal('girl'), t.Literal('boy'), t.Literal('all')])),
  /** O enquadramento escolhido na Cabine de fotos (26/11/2026). */
  framing: t.Optional(t.Union([t.Literal('face'), t.Literal('body')])),
})

/**
 * Corpo de `POST /members/webhooks/grant` — concessão de acesso (funil → gateway →
 * members). `subscription` presente = acesso por assinatura; `accessPeriodMonths`
 * presente = compatibilidade com compra única POR PERÍODO em meses; nenhum dos
 * dois = compra única vitalícia. `accessPolicy` é o contrato novo e tem precedência.
 * `userId` vem do auth (ensure-buyer) e é sempre uuid — formato validado na borda.
 */
const PurchasedAccessPolicyBody = t.Union([
  t.Object({
    mode: t.Literal('lifetime'),
    durationValue: t.Null(),
    durationUnit: t.Null(),
  }),
  t.Object({
    mode: t.Literal('fixed'),
    durationValue: t.Integer({ minimum: 1, maximum: 2_000_000_000 }),
    durationUnit: t.Union([t.Literal('days'), t.Literal('months')]),
  }),
  t.Object({
    mode: t.Literal('billing_cycle'),
    durationValue: t.Null(),
    durationUnit: t.Null(),
  }),
])

export const GrantWebhookBody = t.Object({
  userId: UUID,
  offerRef: t.String({ minLength: 1, maxLength: 200 }),
  paymentId: t.String({ minLength: 1, maxLength: 100 }),
  paidAt: t.Optional(t.String({ maxLength: 40 })),
  subscription: t.Optional(
    t.Object({
      subscriptionId: t.String({ minLength: 1, maxLength: 100 }),
      intervalMonths: t.Union([t.Integer({ minimum: 1, maximum: 120 }), t.Null()]),
      billingPeriod: t.Optional(
        t.Object({
          startsAt: t.String({ format: 'date-time', maxLength: 40 }),
          endsAt: t.String({ format: 'date-time', maxLength: 40 }),
        }),
      ),
    }),
  ),
  accessPeriodMonths: t.Optional(t.Integer({ minimum: 1, maximum: 120 })),
  accessPolicy: t.Optional(PurchasedAccessPolicyBody),
  // Lote 15: a renovação antecipada dos 6 meses (o período novo começa no fim do atual). Sem
  // declarar aqui, o Elysia descarta o campo.
  stackOnActiveSameOffer: t.Optional(t.Boolean()),
})

/**
 * Corpo de `POST /members/webhooks/grant-manual` — concessão manual S2S (referrals
 * → gateway → members). O fluxo legado aceita `mode:'offer'`; indicações novas
 * usam `mode:'course'` e `mode:'mural_trial'` (prazo igual ao curso da mesma origem).
 * `mural_visitor` preserva o contrato histórico. As chaves-mestra seguem só no admin JWT.
 * `sourceId` = procedência auditável (ex.: `scholarship:<redemptionId>`); o
 * `sourceKind` fica `'manual'` (enum intocado). `expiresAt` ausente/null = vitalícia.
 * `audience` (20/10/2026, só em `course` e `mural_trial`): público do presente; ausente = `kids`.
 * `adult` exige curso adulto publicado e concede o Mural adulto.
 */
const GiftAudienceField = t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')]))

/** Query de `GET /members/webhooks/gift-course/:slug`: `audience` ausente = `kids`. */
export const GiftCourseQuery = t.Object({ audience: GiftAudienceField })

/**
 * MP-47 (29/12/2026): quem convidou, no presente do link de convite (`scholarship:`). Só o primeiro
 * nome (a régua do Core é aplicada de novo aqui) e a conta, quando a pessoa tem uma; a conta nunca
 * sai do Members (serve para o nome sair na exclusão dela). Ausente: nada é guardado.
 */
const InviterField = t.Optional(
  t.Object({
    firstName: t.String({ maxLength: 200 }),
    accountId: t.Optional(UUID),
  }),
)

const ManualGrantBase = {
  userId: UUID,
  expiresAt: t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()])),
  sourceId: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  inviter: InviterField,
}

export const GrantManualWebhookBody = t.Union([
  t.Object({
    ...ManualGrantBase,
    mode: t.Literal('offer'),
    offerRef: t.String({ minLength: 1, maxLength: 200 }),
    // Presente da campanha (15/11/2026): o prazo vem da oferta, a partir de `anchorAt`.
    useOfferAccessPolicy: t.Optional(t.Boolean()),
    accessPolicy: t.Optional(PurchasedAccessPolicyBody),
    anchorAt: t.Optional(t.String({ format: 'date-time', maxLength: 40 })),
    audience: GiftAudienceField,
  }),
  t.Object({
    ...ManualGrantBase,
    mode: t.Literal('course'),
    courseRef: t.String({ minLength: 1, maxLength: 200 }),
    audience: GiftAudienceField,
  }),
  t.Object({
    ...ManualGrantBase,
    mode: t.Literal('mural_visitor'),
    sourceId: t.String({ pattern: '^scholarship:', minLength: 13, maxLength: 120 }),
    expiresAt: t.Optional(t.Null()),
  }),
  t.Object({
    ...ManualGrantBase,
    mode: t.Literal('mural_trial'),
    courseRef: t.String({ minLength: 1, maxLength: 200 }),
    sourceId: t.String({ pattern: '^scholarship:', minLength: 13, maxLength: 120 }),
    expiresAt: t.String({ format: 'date-time', maxLength: 40 }),
    audience: GiftAudienceField,
  }),
])

/**
 * Corpo de `POST /members/internal/access-check` (S2S — consumido pela comunidade):
 * resolve, num passo, quais `courseRefs` o usuário acessa + se tem chave-mestra.
 */
export const AccessCheckBody = t.Object({
  userId: UUID,
  courseRefs: t.Array(t.String({ minLength: 1, maxLength: 200 }), { maxItems: 200 }),
  /**
   * Lote 17: o perfil da criança em sessão Kids. Com ele, a resposta traz `clube` (a chave dos
   * pais do Clube dos Criadores daquele perfil).
   */
  profileId: t.Optional(UUID),
})

/**
 * Query de `GET /members/internal/profile-allowance` (S2S — consumido pelo `auth`
 * ao criar um perfil): quantos perfis de criança a CONTA (`accountId`) pode criar.
 */
export const ProfileAllowanceQuery = t.Object({ accountId: UUID })

/**
 * Query de `GET /members/access` (aluno, via gateway): "esta CONTA tem acesso a
 * estes produtos/refs?". `refs` = CSV de refs de curso/comunidade (slugs do
 * catálogo, ex.: `estudio-completo`); `audience` decide qual chave-mestra cobre
 * (ausente → `kids` — o único consumidor hoje é a vitrine kids).
 */
export const AccessQuery = t.Object({
  refs: t.String({ minLength: 1, maxLength: 2000 }),
  audience: t.Optional(AUDIENCE),
})

const ACCESS_REF_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** Uma ref tem formato de slug de catálogo válido? (só estas vão ao motor de acesso/DB). */
function isValidAccessRef(ref: string): boolean {
  return ref.length <= 200 && ACCESS_REF_RE.test(ref)
}
/**
 * Refs PEDIDAS no CSV (split/trim/não-vazias, teto de 50). Mantém TODAS as pedidas —
 * inclusive as de formato inválido — para a rota poder devolver `false` EXPLÍCITO a cada
 * uma, em vez de a ref sumir do mapa (deixando o chamador sem distinguir negado de descartado).
 */
export function splitRequestedRefs(csv: string): string[] {
  return csv
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 50)
}
/** Slugs VÁLIDOS do CSV (subconjunto de `splitRequestedRefs` — só estes vão à query). */
export function parseAccessRefs(csv: string): string[] {
  return splitRequestedRefs(csv).filter(isValidAccessRef)
}

/** Resumo parental atual: IDs selecionam alvos, read_progress é conferido por perfil e SID. */
export const ChildrenStatsQuery = t.Object({
  profileIds: t.Optional(t.String({ maxLength: 3700 })),
  audience: t.Optional(AUDIENCE),
})

/** `/members/parents/children/:profileId/controls`: o perfil da criança. */
export const ParentChildParams = t.Object({ profileId: UUID })

/**
 * Corpo de `PUT /members/parents/children/:profileId/controls` (chaves dos pais). Só as chaves
 * conhecidas e pelo menos uma; o serviço confere de novo pela régua do core.
 */
export const ParentControlsBody = t.Object(
  {
    aiChat: t.Optional(t.Boolean()),
    streak: t.Optional(t.Boolean()),
    clube: t.Optional(t.Boolean()),
    /** `null` devolve o ranking ao padrão da faixa (trilhas por faixa, G1). */
    ranking: t.Optional(t.Union([t.Null(), t.Boolean()])),
    dailyLimitMinutes: t.Optional(
      t.Union([t.Null(), t.Integer({ minimum: 15, maximum: 720, multipleOf: 15 })]),
    ),
    limitWarning: t.Optional(t.Boolean()),
    /** E6 (Sistema Zero Escola): "Feita antes", desligado por padrão. */
    shareJourneyCompletionsWithSchool: t.Optional(t.Boolean()),
    liveVoice: t.Optional(t.Boolean()),
    liveChat: t.Optional(t.Boolean()),
    /** Trilhas por faixa (U2): falas gravadas (Cena Viva), desligada por padrão. */
    recordedVoices: t.Optional(t.Boolean()),
    /** Multiplayer (Etapa 5.2): entrar em salas de outras pessoas e abrir salas dos próprios jogos. */
    multiplayerParticipate: t.Optional(t.Boolean()),
    multiplayerHost: t.Optional(t.Boolean()),
    /** Criações na área do responsável (16/12/2026): o tamanho da folha nova do Pinta. */
    pintaPaperSize: t.Optional(
      t.Union([t.Literal('pequena'), t.Literal('media'), t.Literal('grande')]),
    ),
  },
  { additionalProperties: false, minProperties: 1 },
)

/**
 * Corpo de `POST /members/usage/heartbeat` (tempo de uso da área da criança, lote 4 de Famílias e
 * Escolas): `beat` a cada 15 s com a área visível, `pause` quando ela some.
 */
export const UsageHeartbeatBody = t.Object(
  {
    action: t.Union([t.Literal('beat'), t.Literal('pause')]),
    /** Uma por página aberta: só a pausa da aba que bateu por último para o relógio. */
    tabId: t.String({ pattern: '^[A-Za-z0-9-]{1,64}$' }),
  },
  { additionalProperties: false },
)

/** Corpo de `PUT /members/parents/report-prefs` — opt-out do resumo semanal. */
export const ParentReportPrefsBody = t.Object({
  disabled: t.Boolean(),
})

/**
 * Query da rota S2S `GET /members/internal/showcase-eligibility` (consumida pelo
 * `@sistemazero/hub` ao auto-publicar no Mural): elegibilidade + conteúdo AUTORITATIVO
 * do projeto. `accountId` resolve o ACESSO (conta), `userId` a ENTREGA (perfil).
 * `privileged` = `'true'` quando o HUB derivou que o ator é EQUIPE (chave-mestra
 * virtual) — o hub o repassa e o members honra (equipe publica no Mural p/ TESTAR o
 * fluxo, como já faz na rota de aluno `showcase-payload`). Ausente/≠'true' → `false`.
 */
export const ShowcaseEligibilityQuery = t.Object({
  accountId: UUID,
  userId: UUID,
  lessonId: UUID,
  blockId: UUID,
  privileged: t.Optional(t.Literal('true')),
})

/**
 * Query de `GET /members/admin/members/:userId` — CSV opcional dos ids dos perfis
 * (estilo Netflix) da conta, p/ o progresso POR PERFIL. O handler valida o formato
 * uuid e limita a quantidade (perfis lixo/exagerados são descartados na borda).
 */
/** Body do CLONE de curso p/ a outra plataforma (slug/título opcionais = derivados). */
export const CloneCourseBody = t.Object({
  audience: AUDIENCE,
  slug: t.Optional(SLUG),
  title: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  // Cursos ao vivo (14/10/2026): ausente = a modalidade da origem.
  modality: t.Optional(t.Union(COURSE_MODALITIES.map((modality) => t.Literal(modality)))),
})

export const MemberDetailQuery = t.Object({
  profileIds: t.Optional(t.String({ maxLength: 2000 })),
})

/** Query da listagem de crianças do painel (batch): perfis da página + vitrine. */
export const ProfilesOverviewQuery = t.Object({
  profileIds: t.Optional(t.String({ maxLength: 2000 })),
  audience: t.Optional(AUDIENCE),
})

const UUID_RE = new RegExp(UUID_PATTERN)
/** Quebra o CSV de `profileIds` em uuids válidos (descarta lixo; teto de 50). */
export function parseProfileIds(csv: string | undefined): string[] {
  if (!csv) return []
  return csv
    .split(',')
    .map((s) => s.trim())
    .filter((s) => UUID_RE.test(s))
    .slice(0, 50)
}

/** Corpo de `POST /members/webhooks/subscription` — ciclo de vida da assinatura. */
export const SubscriptionWebhookBody = t.Object({
  event: t.Union([t.Literal('canceled'), t.Literal('expired')]),
  subscriptionId: t.String({ minLength: 1, maxLength: 100 }),
})

/**
 * Corpo de `POST /members/webhooks/refund` (decisão 5): estorno TOTAL de um pagamento do fluxo
 * antigo. `subscriptionId` + `period`: o ciclo da assinatura estornado (o período conferido pelo
 * Payments; sem ele, a assinatura vai para conferência).
 */
export const RefundWebhookBody = t.Object(
  {
    paymentId: t.String({ minLength: 1, maxLength: 100 }),
    subscriptionId: t.Optional(t.Union([t.String({ minLength: 1, maxLength: 100 }), t.Null()])),
    period: t.Optional(
      t.Union([
        t.Object(
          {
            startsAt: t.String({ format: 'date-time', maxLength: 40 }),
            endsAt: t.String({ format: 'date-time', maxLength: 40 }),
          },
          { additionalProperties: false },
        ),
        t.Null(),
      ]),
    ),
  },
  { additionalProperties: false },
)

/**
 * Corpo de `POST /members/webhooks/showcase` — o HUB avisa que o aluno PUBLICOU o
 * projeto de um curso no Mural dos Criadores. Grava o marco `course_showcased`
 * (sourceId = courseId) no ledger — combinado com `course_complete` define o curso
 * "qualificado" p/ o NÍVEL DO ALUNO. `accountId` vem do hub (a conta dona do perfil,
 * usada só se o perfil de gamificação ainda não existir — o marco é amount 0).
 */
export const ShowcaseWebhookBody = t.Union([
  t.Object({ userId: UUID, accountId: UUID, courseId: UUID, audience: AUDIENCE }),
  t.Object({
    userId: UUID,
    accountId: t.Union([UUID, t.Null()]),
    courseId: UUID,
    audience: AUDIENCE,
    publication: t.Unknown(),
  }),
])

/**
 * Corpo de `POST /members/webhooks/challenge` — o HUB avisa que o aluno publicou no
 * Mural com a tag do DESAFIO do mês (posse Clube+Estúdio já validada lá). O members
 * revalida o MÊS e degrada com 200 sem award em mismatch (nunca 5xx — retry martelaria).
 */
export const ChallengeWebhookBody = t.Object({
  publishedAt: t.Optional(t.String({ format: 'date-time' })),
  userId: UUID,
  accountId: UUID,
  audience: AUDIENCE,
  challengeKey: t.String({ pattern: '^m:\\d{4}-\\d{2}$' }),
})

/**
 * Corpo de `POST /members/webhooks/clube` — o HUB avisa que a equipe APROVOU um
 * tópico/comentário do Clube. Grava XP (thread 5, comment 3) + badge na 1ª thread.
 * `contentId` = id do conteúdo (chave de idempotência do ledger; re-aprovar é inerte).
 */
export const ClubeWebhookBody = t.Object({
  userId: UUID,
  accountId: UUID,
  audience: AUDIENCE,
  kind: t.Union([t.Literal('thread'), t.Literal('comment')]),
  contentId: UUID,
})

/**
 * Corpo de `POST /members/webhooks/mural-comment` — o HUB avisa que a equipe APROVOU
 * um comentário no Mural dos Criadores. Grava o MARCO `mural_comment` (amount 0, só
 * conta p/ a missão "comentar no Mural"). `commentId` = id do comentário (idempotência
 * do ledger; re-aprovar é inerte). Premiar só na aprovação bloqueia farm/rejeitado.
 */
export const MuralCommentWebhookBody = t.Object({
  userId: UUID,
  accountId: UUID,
  audience: AUDIENCE,
  commentId: UUID,
})

/**
 * Corpo de `POST /members/webhooks/mural-message` — o HUB avisa que a equipe MODEROU
 * um jogo publicado (escondeu/recusou) COM um motivo p/ a criança. Vira uma mensagem
 * `teacher` numa conversa de contexto `mural_publication` (canal de retorno). O
 * `contextRef` é o id do TÓPICO no hub (texto, NÃO uuid — snapshot de outro serviço);
 * `accountId` é a conta responsável (snapshot, pode faltar em posts legados).
 */
export const MuralMessageWebhookBody = t.Object({
  userId: UUID,
  accountId: t.Optional(UUID),
  audience: AUDIENCE,
  contextRef: t.String({ minLength: 1, maxLength: 200 }),
  reason: t.String({ minLength: 1, maxLength: 1000 }),
  /** Nome de EXIBIÇÃO do moderador (snapshot); ausente → a UI kids mostra "Professor(a)". */
  moderatorName: t.Optional(t.String({ maxLength: 200 })),
  /** Título do jogo/curso p/ a caixa renderizar (snapshot). */
  title: t.Optional(t.String({ maxLength: 200 })),
})

/**
 * Corpo de `POST /members/webhooks/showcase-standalone` — o HUB avisa que a criança
 * publicou um jogo STANDALONE (do /estudio, fora de curso) no Mural. Grava o MARCO
 * `studio_published` (amount 0, sourceId = playId — missões gated por estudio-completo)
 * + o XP DIÁRIO `studio_publish_day` (1×/dia — a âncora de streak de quem só cria).
 */
export const StandaloneShowcaseWebhookBody = t.Object({
  publishedAt: t.Optional(t.String({ format: 'date-time' })),
  userId: UUID,
  accountId: UUID,
  audience: AUDIENCE,
  playId: UUID,
})

/**
 * Corpo de `POST /members/webhooks/plays-milestone` — o HUB avisa que um jogo do
 * AUTOR cruzou 10/100 jogadas no /jogar público (crossing exato no UPDATE atômico do
 * plays_count). Marco amount 0 (sourceId = playId) → badges plays-10/plays-100 (+ troféu).
 */
export const PlaysMilestoneWebhookBody = t.Object({
  userId: UUID,
  accountId: UUID,
  audience: AUDIENCE,
  playId: UUID,
  milestone: t.Union([t.Literal(10), t.Literal(100)]),
})

/**
 * Corpo de `POST /members/gamification/remix` — a criança remixou um jogo do Mural
 * ("Fazer a minha versão"). O service valida posse do Estúdio + o playId no hub.
 */
export const StudioRemixBody = t.Object({
  playId: UUID,
})

/** Corpo de `PUT /members/courses/:slug/lessons/:lessonId/position` (throttled no client). */
export const VideoPositionBody = t.Object({
  positionSeconds: t.Integer({ minimum: 0, maximum: 100_000 }),
})

/** Nota do curso: 1–5 em passos de 0.5 (a rota converte ×2 → `ratingHalf`). */
const RATING_VALUE = t.Union([
  t.Literal(1),
  t.Literal(1.5),
  t.Literal(2),
  t.Literal(2.5),
  t.Literal(3),
  t.Literal(3.5),
  t.Literal(4),
  t.Literal(4.5),
  t.Literal(5),
])

const FEEDBACK_ANSWER = t.Union([t.Literal('yes'), t.Literal('no'), t.Literal('unsure')])

/**
 * Corpo de `PUT /members/courses/:slug/rating` — cada passo do fluxo manda o
 * estado ACUMULADO (a nota está sempre presente; comment/feedback são opcionais).
 * Chaves de feedback espelham `COURSE_FEEDBACK_QUESTION_KEYS` (domain/rating).
 * Chave desconhecida é REMOVIDA pelo `normalize` default do Elysia (exact
 * mirror, não rejeita); VALOR inválido continua dando 400.
 */
export const CourseRatingBody = t.Object({
  rating: RATING_VALUE,
  comment: t.Optional(t.Union([t.String({ maxLength: 5000 }), t.Null()])),
  feedbackAnswers: t.Optional(
    t.Union([
      t.Object(
        {
          importantInfo: t.Optional(FEEDBACK_ANSWER),
          clearExplanations: t.Optional(FEEDBACK_ANSWER),
          engagingInstructor: t.Optional(FEEDBACK_ANSWER),
          enoughPractice: t.Optional(FEEDBACK_ANSWER),
          meetsExpectations: t.Optional(FEEDBACK_ANSWER),
          knowledgeable: t.Optional(FEEDBACK_ANSWER),
        },
        { additionalProperties: false },
      ),
      t.Null(),
    ]),
  ),
})

/**
 * Corpo de `POST /members/lessons/:lessonId/blocks/:blockId/quiz-attempts`:
 * questionId → choiceIds marcados. Score é calculado NO SERVIDOR.
 */
export const QuizAttemptBody = t.Object({
  operationId: t.String({ format: 'uuid' }),
  revision: t.String({ minLength: 1, maxLength: 256 }),
  questionId: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
  answers: t.Record(
    t.String({ minLength: 1, maxLength: 64 }),
    t.Array(t.String({ minLength: 1, maxLength: 64 }), { maxItems: 20 }),
    { maxProperties: 100 },
  ),
  // "Explique em uma frase" (Arquiteto): guardada com a tentativa, fora da nota.
  explanation: t.Optional(t.String({ maxLength: 600 })),
})

// ── Pensa (planejamento guiado — rotas /members/pensa/*) ────────────────────
const ENTITLEMENT_STATUS = t.Union([
  t.Literal('active'),
  t.Literal('revoked'),
  t.Literal('expired'),
  t.Literal('pending'),
])

/** Query de `GET /members/admin/members`. `t.Numeric` coage a string da query. */
export const ListMembersQuery = t.Object({
  learner: t.Optional(t.Literal('parents')),
  status: t.Optional(ENTITLEMENT_STATUS),
  courseRef: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})

/**
 * Query de `GET /members/admin/members/:userId/gamification` — a gamificação é
 * SEGREGADA por vitrine. O BFF passa `adult` para a conta e `kids` para cada perfil.
 * Ausente → `adult` (paridade com a rota do aluno).
 */
export const AdminGamificationQuery = t.Object({ audience: t.Optional(AUDIENCE) })

/** Ranking geral administrativo; ids filtram a coorte depois do cálculo da posição global. */
export const AdminRankingQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  userIds: t.Optional(t.String({ maxLength: 4000 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})

/** Query de `GET /members/admin/members/:userId/activity` — paginação da linha do tempo. */
export const AdminActivityQuery = t.Object({
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})

export const AdminCourseHistoryQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  learner: t.Optional(t.Union([t.Literal('child'), t.Literal('parents')])),
})

// `userId` do grant manual vai à coluna uuid `entitlements.user_id`.
const USER_ID = UUID
const EXPIRES_AT = t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()]))

/**
 * Corpo de `POST /members/admin/entitlements` — concessão manual. União discriminada
 * por `mode`: `offer` (resolve a oferta no catálogo), `course` (direto por curso),
 * `all_courses` (chave-mestra ADULTA) ou `all_kids_courses` (chave-mestra KIDS).
 */
export const GrantEntitlementBody = t.Union([
  t.Object({
    mode: t.Literal('offer'),
    userId: USER_ID,
    offerRef: t.String({ minLength: 1, maxLength: 200 }),
    expiresAt: EXPIRES_AT,
  }),
  t.Object({
    mode: t.Literal('course'),
    userId: USER_ID,
    courseRef: t.String({ minLength: 1, maxLength: 200 }),
    expiresAt: EXPIRES_AT,
  }),
  t.Object({
    mode: t.Literal('all_courses'),
    userId: USER_ID,
    expiresAt: EXPIRES_AT,
  }),
  t.Object({
    mode: t.Literal('all_kids_courses'),
    userId: USER_ID,
    expiresAt: EXPIRES_AT,
  }),
])

/** Corpo de `PATCH /members/admin/entitlements/:id` — revogar/expirar/estender. */
export const ManageEntitlementBody = t.Object({
  action: t.Union([t.Literal('revoke'), t.Literal('expire'), t.Literal('extend')]),
  expiresAt: t.Optional(t.String({ maxLength: 40 })),
})

// ── Autoria de conteúdo (cursos/módulos/aulas/blocos/anexos) ─────────────────

const COURSE_STATUS = t.Union([t.Literal('draft'), t.Literal('published'), t.Literal('archived')])
// Nível (dificuldade) do curso — espelha o enum `course_level` do schema.
// `lenda` = categoria à parte (bônus da formatura).
const COURSE_LEVEL = t.Union([
  t.Literal('primeiros-passos'),
  t.Literal('iniciante'),
  t.Literal('intermediario'),
  t.Literal('avancado'),
  t.Literal('lenda'),
])
// Eixo 2D/3D do curso — espelha o enum `course_track` do schema.
const COURSE_TRACK = t.Union([t.Literal('2d'), t.Literal('3d')])
// Modalidade (14/10/2026) — deriva de `COURSE_MODALITIES` do core (fonte única).
const COURSE_MODALITY = t.Union(COURSE_MODALITIES.map((modality) => t.Literal(modality)))
const COURSE_LEARNER = t.Union(COURSE_LEARNERS.map((learner) => t.Literal(learner)))
const TITLE = t.String({ minLength: 1, maxLength: 300 })
const NULLABLE_TEXT = t.Optional(t.Union([t.String({ maxLength: 20_000 }), t.Null()]))
// URLs escritas pelo admin exigem esquema http(s) — sem isto um `javascript:`
// chegaria intacto ao browser do aluno via views member-facing (o painel já
// valida; aqui é defesa em profundidade na borda do serviço).
const HTTP_URL_PATTERN = '^https?://'
// O item `link` do bloco de materiais aceita também o caminho interno de um tutorial do
// "Como fazer" (`/como-fazer/<slug>`): a aula aponta para a ajuda sem depender do host.
const LESSON_LINK_URL_PATTERN = '^(?:https?://|/como-fazer/[a-z0-9]+(?:-[a-z0-9]+)*(?:[?#].*)?$)'
// Mídia que pode viver no bucket R2 PRIVADO: URL http(s) OU `r2priv:<key>`.
const MEDIA_REF_PATTERN = '^(?:https?://|r2priv:).'
const NULLABLE_URL = t.Optional(
  t.Union([t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN }), t.Null()]),
)

/** Corpo de `POST/PATCH /members/admin/courses[/:id]`. */
const CourseBodyProperties = {
  slug: SLUG,
  title: TITLE,
  subtitle: NULLABLE_TEXT,
  description: NULLABLE_TEXT,
  coverImageUrl: NULLABLE_URL,
  trailBadge: t.Optional(
    t.Union([t.String({ maxLength: 200, pattern: TRAIL_BADGE_PATTERN }), t.Null()]),
  ),
  // Quem apresenta o curso (Mesa da família, lote 4): o nome (até 80, aparado e com os espaços
  // juntos na rota; vazio limpa) e a foto (a régua da capa). AUSENTE PRESERVA no PATCH (build
  // antigo do Admin não apaga), `null` limpa. ⚠️ Declarados aqui: o `normalize` do Elysia descarta
  // campo que o schema não conhece.
  presenterName: t.Optional(
    t.Union([t.String({ maxLength: MAX_COURSE_PRESENTER_NAME_LENGTH }), t.Null()]),
  ),
  presenterPhotoUrl: NULLABLE_URL,
  // Página de vendas (funil): vira `metadata.salesPageUrl` — é para onde o
  // cadeado do catálogo "Todos os cursos" leva quem não tem acesso.
  salesPageUrl: NULLABLE_URL,
  // A oferta de venda do curso no catálogo (25/11/2026): a página do curso fechado na área dos
  // pais vende ESTA oferta pelo mini checkout. Vira `metadata.salesOfferRef`. AUSENTE PRESERVA
  // (build antigo do Admin não apaga), `null`/vazio limpa.
  salesOfferRef: t.Optional(
    t.Union([
      t.String({ maxLength: 140, pattern: '^$|^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$' }),
      t.Null(),
    ]),
  ),
  // "Você vai entregar" (proposta visual do Arquiteto): vira `metadata.deliverable`. AUSENTE
  // PRESERVA, `null`/vazio limpa.
  deliverable: t.Optional(t.Union([t.String({ maxLength: 400 }), t.Null()])),
  // "Situações e mudanças" (o curso usado como desafio): vira `metadata.situations`.
  situations: t.Optional(
    t.Union([t.Array(t.String({ maxLength: 200 }), { maxItems: 12 }), t.Null()]),
  ),
  status: COURSE_STATUS,
  // Plataforma do curso. AUSENTE: create → `adult`; update → PRESERVA a atual
  // (build antigo do admin sem o campo não rebaixa curso kids em silêncio).
  audience: t.Optional(t.Union([AUDIENCE, t.Null()])),
  // Trava sequencial (estilo Duolingo). AUSENTE: create → `true` (padrão LIGADO);
  // update → PRESERVA a atual (mesma régua do audience).
  sequentialLock: t.Optional(t.Union([t.Boolean(), t.Null()])),
  // Vídeo antes da atividade. AUSENTE: create → `false` (padrão DESLIGADO); update →
  // PRESERVA a atual (mesma régua do sequentialLock).
  courseTools: t.Optional(
    t.Union([
      t.Null(),
      t.Object({
        title: t.String({ minLength: 1, maxLength: 100 }),
        enabled: t.Array(t.String({ maxLength: 50 }), { maxItems: 30 }),
        release: t.Record(t.String(), t.Union([t.String({ format: 'uuid' }), t.Null()])),
      }),
    ]),
  ),
  videoBeforeActivity: t.Optional(t.Union([t.Boolean(), t.Null()])),
  // Carga horária do certificado, em horas inteiras (1 a 200). AUSENTE: create → 1;
  // update → PRESERVA a atual (mesma régua do videoBeforeActivity).
  workloadHours: t.Optional(
    t.Union([t.Integer({ minimum: MIN_WORKLOAD_HOURS, maximum: MAX_WORKLOAD_HOURS }), t.Null()]),
  ),
  // Dificuldade. AUSENTE: create → `iniciante`; update → PRESERVA a atual
  // (mesma régua do audience/sequentialLock).
  level: t.Optional(t.Union([COURSE_LEVEL, t.Null()])),
  // Eixo 2D/3D. AUSENTE: create → `2d`; update → PRESERVA o atual (mesma régua).
  track: t.Optional(t.Union([COURSE_TRACK, t.Null()])),
  // Lote FC1 (07/12/2026): `careerSlot`/`journeyRole` (a posição na Jornada) saíram. O Admin
  // anterior que ainda os mande tem os dois descartados pelo `normalize` do Elysia.
  // Gravado ou ao vivo. AUSENTE: create → `recorded`; update → PRESERVA a atual (régua do
  // audience). ⚠️ Declarado aqui de propósito: o `normalize` do Elysia descarta campo que o
  // schema não conhece, e a modalidade nunca chegaria ao serviço.
  modality: t.Optional(t.Union([COURSE_MODALITY, t.Null()])),
  // Para quem (14/11/2026): criança ou pais. AUSENTE: create → `child`; update → PRESERVA.
  // ⚠️ Declarado aqui pelo mesmo motivo da modalidade (o `normalize` do Elysia).
  learner: t.Optional(t.Union([COURSE_LEARNER, t.Null()])),
  // Jornada única (J6): curso da Jornada compartilhada ou específico de um app. AUSENTE: create →
  // regra do público; update → PRESERVA. ⚠️ Declarado pelo mesmo motivo da modalidade.
  distribution: t.Optional(
    t.Union([
      t.Literal('shared_journey'),
      t.Literal('kids'),
      t.Literal('familia'),
      t.Literal('escola'),
    ]),
  ),
  // Blocos que este curso LIBERA no Estúdio livre ao satisfazer o critério atual:
  // bônus Kids e Adult exigem conclusão; curso Kids com posição exige também Mural.
  // Mesmo formato do `allowBlocks` da aula, só que no CURSO. Vira
  // `metadata.studioUnlockBlocks`. AUSENTE **PRESERVA** a lista atual (régua do
  // audience/level, não a do salesPageUrl): build antigo do admin não apaga currículo.
  // `null`/`[]` limpa. A lista é a dos blocos que o curso USA, então repetir fundamentos de
  // cursos anteriores é esperado: quem acumula é o ALUNO (a paleta é a união deduplicada dos
  // cursos conquistados) e ele recebe só o que ainda não tinha. O teto é folgado de propósito
  // (o catálogo do studio tem ~1467 blocos): um teto justo viraria erro de validação num
  // curso grande. JavaScript mantém a validação existente no Admin. O Members também
  // confere os IDs Python e suas dependências explícitas contra o catálogo compartilhado.
  studioUnlockBlocks: t.Optional(
    t.Union([
      t.Array(t.String({ minLength: 1, maxLength: 80, pattern: '^[A-Za-z0-9_]+$' }), {
        maxItems: 3000,
      }),
      t.Null(),
    ]),
  ),
  // Curso GRAVADO que pode ser usado em turma ao vivo (`metadata.liveCohortEligible`). Ausente
  // preserva; num curso ao vivo é ignorado (ele já é de turma).
  liveCohortEligible: t.Optional(t.Boolean()),
}
export const CourseBody = t.Object(CourseBodyProperties)
/** PATCH exige a versão lida para impedir que uma aba antiga sobrescreva outra edição. */
export const CourseUpdateBody = t.Object({
  ...CourseBodyProperties,
  version: t.Integer({ minimum: 0 }),
})

/** Query de `GET /members/admin/courses`. */
export const ListCoursesQuery = t.Object({
  catalog: t.Optional(
    t.Union([
      t.Literal('kids'),
      t.Literal('familia'),
      t.Literal('escola'),
      t.Literal('shared_journey'),
      t.Literal('legacy'),
      t.Literal('all'),
    ]),
  ),
  q: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  status: t.Optional(COURSE_STATUS),
  audience: t.Optional(AUDIENCE),
  modality: t.Optional(COURSE_MODALITY),
  learner: t.Optional(COURSE_LEARNER),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})

export const ModuleBody = t.Object({
  title: TITLE,
  summary: NULLABLE_TEXT,
  animation: t.Optional(moduleAnimationInputSchema()),
})

export const LessonBody = t.Object({
  slug: SLUG,
  title: TITLE,
  estimatedMinutes: t.Optional(t.Union([t.Integer({ minimum: 0, maximum: 100_000 }), t.Null()])),
  /** Ausente → `false` (aula nova nasce RASCUNHO; o admin publica quando pronta). */
  isPublished: t.Optional(t.Boolean()),
})

export const AttachmentBody = t.Object({
  label: t.String({ minLength: 1, maxLength: 200 }),
  // `r2priv:<key>` (bucket privado, caminho padrão) ou URL http(s) externa/legada.
  url: t.String({ minLength: 1, maxLength: 2000, pattern: MEDIA_REF_PATTERN }),
  fileType: t.Optional(t.Union([t.String({ maxLength: 100 }), t.Null()])),
  sizeBytes: t.Optional(t.Union([t.Integer({ minimum: 0 }), t.Null()])),
  zappyStudentNotebook: t.Optional(t.Boolean()),
})

/** Reordenação: ids na nova ordem (devem ser exatamente os filhos atuais). */
export const ReorderBody = t.Object({
  orderedIds: t.Array(t.String({ minLength: 1, maxLength: 64 }), { maxItems: 1000 }),
})

// Conteúdo do bloco: união discriminada por `kind` (espelha domain/course/lesson-block.ts).
const RichTextBlockSchema = t.Object({
  kind: t.Literal('rich_text'),
  html: t.Optional(t.String({ maxLength: 200_000 })),
  markdown: t.Optional(t.String({ maxLength: 200_000 })),
  codeLanguageHints: t.Optional(t.Array(t.String({ maxLength: 40 }))),
})
const ZappySpeechOverrideSchema = t.Object({
  sourceText: t.String({ minLength: 1, maxLength: 6000 }),
  speechText: t.String({ minLength: 1, maxLength: 6000 }),
})
const DialogueBlockSchema = t.Object({
  kind: t.Literal('dialogue'),
  pose: t.Optional(
    t.Union([
      t.Literal('speaking'),
      t.Literal('happy'),
      t.Literal('thinking'),
      t.Literal('celebrating'),
    ]),
  ),
  // Texto SIMPLES (sem markdown) e curto de propósito: o balão existe para não ser
  // parede de texto. Ver DIALOGUE_MAX_LENGTH no domínio.
  text: t.String({ minLength: 1, maxLength: 400 }),
  // A voz do Zappy. ⚠⚠ Campo fora do DTO some no `normalize` do Elysia: sem esta linha a
  // publicação gravaria o balão mudo, sem erro nenhum.
  vozes: t.Optional(t.Record(t.String(), t.String({ maxLength: 4000 }))),
  // A grafia fica em `text`; este roteiro só corrige a pronúncia. Sem declará-lo, o normalize
  // apagaria a chave do MP3 que o player deve procurar.
  zappySpeech: t.Optional(ZappySpeechOverrideSchema),
})
const VideoBlockSchema = t.Object({
  kind: t.Literal('video'),
  provider: t.Union([
    t.Literal('mux'),
    t.Literal('youtube'),
    t.Literal('vimeo'),
    t.Literal('file'),
  ]),
  src: t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN }),
  posterUrl: t.Optional(t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN })),
  durationSeconds: t.Optional(t.Number({ minimum: 0 })),
  captions: t.Optional(
    t.Array(
      t.Object({
        lang: t.String({ maxLength: 20 }),
        url: t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN }),
      }),
    ),
  ),
})
const ImageBlockSchema = t.Object({
  kind: t.Literal('image'),
  url: t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN }),
  alt: t.Optional(t.String({ maxLength: 500 })),
  caption: t.Optional(t.String({ maxLength: 500 })),
})
const AudioBlockSchema = t.Object({
  kind: t.Literal('audio'),
  url: t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN }),
  durationSeconds: t.Optional(t.Number({ minimum: 0 })),
})
const QuizBlockSchema = t.Object({
  kind: t.Literal('quiz'),
  questions: t.Array(
    t.Object({
      id: t.String({ minLength: 1, maxLength: 64 }),
      // prompt/label/explanation são MARKDOWN (formatação rica + imagens `![](url)`
      // do editor TipTap do admin) — limites folgados p/ caber URLs de imagem do R2.
      predictionScene: t.Optional(
        t.Union([
          t.Literal('garden-touch'),
          t.Literal('garden-count'),
          t.Literal('garden-repeat'),
          t.Literal('lighthouse-order'),
          t.Literal('lighthouse-memory'),
          t.Literal('lighthouse-door'),
          t.Literal('lighthouse-retest'),
          t.Literal('island-view'),
          t.Literal('island-position'),
          t.Literal('island-height'),
          t.Literal('island-retest'),
          t.Literal('moedas-poucas'),
          t.Literal('moedas-igual'),
          t.Literal('moedas-volta'),
          t.Literal('cabana-so-chave'),
          t.Literal('cabana-ou'),
          t.Literal('cabana-ordem'),
          t.Literal('ponte-a-tempo'),
          t.Literal('ponte-atrasado'),
          t.Literal('ponte-de-novo'),
          t.Literal('simbolos-ordem'),
          t.Literal('simbolos-fora'),
          t.Literal('simbolos-recomeca'),
          t.Literal('escudo-protege'),
          t.Literal('escudo-acabou'),
          t.Literal('escudo-renova'),
          t.Literal('escudo-sem-guarda'),
          t.Literal('triplo-juntos'),
          t.Literal('triplo-leque'),
          t.Literal('triplo-um'),
          t.Literal('triplo-grupos'),
          t.Literal('inimigo-meio'),
          t.Literal('inimigo-segue'),
          t.Literal('inimigo-acerta'),
          t.Literal('inimigo-limpeza'),
          t.Literal('chefao-um-tiro'),
          t.Literal('chefao-sem-retirada'),
          t.Literal('chefao-sem-guarda'),
          t.Literal('chefao-guarda'),
          t.Literal('arma-trancada'),
          t.Literal('arma-plasma'),
          t.Literal('arma-reinicio'),
          t.Literal('arma-placar'),
          // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista única do core.
          ...JEITO_PREDICTION_SCENE_IDS.map((scene) => t.Literal(scene)),
          // ⭐ A Cena Viva (Explorador, 11/12/2026): o palco vem do `predictionStage`.
          t.Literal(CENA_VIVA_PREDICTION_SCENE),
        ]),
      ),
      // O palco parado da Cena Viva antes da previsão (core `scene/cena-viva-previsao.ts`). Sem
      // declará-lo, o normalize do Elysia o apagaria. A régua inteira (um de cada personagem, uma
      // figura por casa, só com a cena `cena-viva`) é a do core, no `validateQuizAuthoring`.
      predictionStage: t.Optional(
        t.Object({
          cenario: t.UnionEnum(CENA_VIVA_PREVISAO_CENARIOS),
          elenco: t.Array(
            t.Object({
              quem: t.UnionEnum(CENA_VIVA_PREVISAO_PERSONAGENS),
              coluna: t.Integer({ minimum: 0, maximum: CENA_VIVA_PREVISAO_COLUNAS - 1 }),
              linha: t.Integer({ minimum: 0, maximum: CENA_VIVA_PREVISAO_LINHAS - 1 }),
            }),
            { minItems: 1, maxItems: CENA_VIVA_PREVISAO_MAX_ELENCO },
          ),
          estrelas: t.Optional(t.Integer({ minimum: 0, maximum: CENA_VIVA_PREVISAO_MAX_ESTRELAS })),
          escuro: t.Optional(t.Literal(true)),
        }),
      ),
      prompt: t.String({ minLength: 1, maxLength: 5000 }),
      choices: t.Array(
        t.Object({
          id: t.String({ minLength: 1, maxLength: 64 }),
          label: t.String({ minLength: 1, maxLength: 2000 }),
        }),
      ),
      correctChoiceIds: t.Array(t.String({ maxLength: 64 })),
      explanation: t.Optional(t.String({ maxLength: 5000 })),
      // A pronúncia da voz do Zappy. Sem declará-la, o normalize do Elysia a apagaria e o
      // player procuraria o MP3 pela chave padrão.
      zappySpeech: t.Optional(
        t.Object({
          question: t.Optional(ZappySpeechOverrideSchema),
          explanation: t.Optional(ZappySpeechOverrideSchema),
        }),
      ),
      // As habilidades da questão (Mapa de habilidades, lote 5); a criança nunca recebe.
      skills: t.Optional(
        t.Array(t.UnionEnum(SKILL_IDS), {
          minItems: 1,
          maxItems: SKILL_IDS.length,
          uniqueItems: true,
        }),
      ),
    }),
  ),
  // A voz do Zappy do quiz (régua completa em `isQuizVozes`, no serviço). ⚠⚠ Fora do DTO, o
  // `normalize` do Elysia apagaria o dicionário e o quiz publicaria mudo, sem erro nenhum.
  vozes: t.Optional(t.Record(t.String(), t.String({ maxLength: 4000 }))),
  // Nota de corte é % inteira (o score do aluno é inteiro 0–100; 99.5 só "passaria"
  // com 100 e confundiria a autoria).
  passingScore: t.Optional(t.Integer({ minimum: 0, maximum: 100 })),
})
// Autoria v3: interativo é SEMPRE iframe sandbox com HTML (embedType/src/height
// viraram legado — só existem em blocos antigos, nunca em escrita nova).
// `sandbox` aceita SÓ tokens seguros: `allow-same-origin` faria o srcDoc rodar na
// ORIGIN do community (HTML do bloco vira XSS no app do aluno); top-navigation e
// popups-to-escape-sandbox furam o isolamento. Allowlist > blocklist.
const SAFE_SANDBOX_TOKEN =
  'allow-(?:scripts|forms|modals|popups|pointer-lock|downloads|presentation|orientation-lock)'
const EmbedBlockSchema = t.Object({
  kind: t.Literal('embed'),
  html: t.String({ minLength: 1, maxLength: 200_000 }),
  sandbox: t.Optional(
    t.String({
      maxLength: 200,
      pattern: `^${SAFE_SANDBOX_TOKEN}(?: ${SAFE_SANDBOX_TOKEN})*$`,
    }),
  ),
})
/** PDF da biblioteca de arquivos da aula — vira livro 3D no front do aluno. */
const EbookBlockSchema = t.Object({
  kind: t.Literal('ebook'),
  attachmentId: UUID,
  title: t.Optional(t.String({ maxLength: 300 })),
})

// 6 degraus novos (eixo 2D/3D) + 3 legados tolerados: aulas antigas seguem
// parseando e um build antigo do admin segue salvando. O members NÃO interpreta
// o valor (passthrough opaco ao @sistemazero/studio, que normaliza o legado).
const StudioLevelSchema = t.Union([
  t.Literal('iniciante-2d'),
  t.Literal('iniciante-3d'),
  t.Literal('intermediario-2d'),
  t.Literal('intermediario-3d'),
  t.Literal('avancado-2d'),
  t.Literal('avancado-3d'),
  t.Literal('iniciante'),
  t.Literal('intermediario'),
  t.Literal('avancado'),
])
const StudioModeSchema = t.Union([t.Literal('blocks'), t.Literal('bridge'), t.Literal('code')])
/**
 * Snapshot `Project` do Estúdio (autoria do admin = `initialProject`; entrega do
 * aluno = corpo do submit). JS/Classic usam files; Python Pro usa somente tree.
 * A borda preserva os campos do documento; a validação estrutural inteira é do service.
 * O service também valida `kind:pro`, árvore e template contra o catálogo fechado. O
 * @sistemazero/studio sanitiza o shape inteiro na autoria e de novo no aluno. O teto de
 * tamanho do agregado é aplicado no service.
 */
const StudioProjectSchema = t.Union([
  t.Object(
    {
      name: t.String({ maxLength: 200 }),
      files: t.Record(t.String({ maxLength: 200 }), t.String({ maxLength: 2_000_000 })),
    },
    { additionalProperties: true },
  ),
  t.Object(
    {
      formatVersion: t.Literal(3),
      programmingLanguage: t.Literal('python'),
      kind: t.Literal('pro'),
      name: t.String({ maxLength: 200 }),
      tree: t.Record(t.String({ maxLength: 240 }), t.Unknown()),
    },
    { additionalProperties: true },
  ),
])
/**
 * Vaga de arte (29/10/2026): o nome que liga um desenho do bloco de Pinta ao jogo do bloco de
 * Estúdio. A régua de forma é a do core (`ART_SLOT_NAME_PATTERN`), a mesma de um nome de imagem
 * do Estúdio; a coerência (repetidos, modo) fica no `assertBlockCoherent`.
 */
const ArtSlotNameSchema = t.String({
  maxLength: ART_SLOT_NAME_MAX_CHARS,
  pattern: ART_SLOT_NAME_PATTERN.source,
})
/**
 * A Proposta da parte (Visionário, 18/12/2026; `LessonBrief` em `core/src/learning/lesson-brief.ts`)
 * nos blocos do Pinta e do Molda. Estrita aqui; a régua inteira (aparado, sem repetir, `pedirTeste`
 * só `true`) é o `lessonBriefIssue` do core, no `assertBlockCoherent`. ⚠️ Sem declarar, o `normalize`
 * do Elysia APAGARIA o campo em silêncio. O members com este esquema sobe antes de o Admin gravar.
 */
const LessonBriefSchema = t.Object(
  {
    publico: t.Optional(t.String({ minLength: 1, maxLength: LESSON_BRIEF_LIMITS.publico })),
    criterios: t.Optional(
      t.Array(t.String({ minLength: 1, maxLength: LESSON_BRIEF_LIMITS.criterio }), {
        minItems: 1,
        maxItems: LESSON_BRIEF_LIMITS.criterios,
      }),
    ),
    pedirTeste: t.Optional(t.Literal(true)),
  },
  { additionalProperties: false },
)

/** Bloco Estúdio: editor pré-configurado embutido na aula (ver domain/course/lesson-block.ts). */
const StudioBlockSchema = t.Object({
  // Retain only so legacy writers reject explicitly instead of silently stripping the field.
  projectExamples: t.Optional(t.Unknown()),
  pythonLevel: t.Optional(t.Union([t.Literal(1), t.Literal(2), t.Literal(3)])),
  kind: t.Literal('studio'),
  gallery: t.Optional(t.Object({ minItems: t.Literal(1), maxItems: t.Literal(1) })),
  purpose: t.Optional(t.Union([t.Literal('experiment'), t.Literal('submission')])),
  initialProject: StudioProjectSchema,
  level: t.Optional(StudioLevelSchema),
  allowBlocks: t.Optional(t.Array(t.String({ maxLength: 80 }), { maxItems: 500 })),
  allowCategories: t.Optional(t.Array(t.String({ maxLength: 80 }), { maxItems: 100 })),
  allowedModes: t.Optional(t.Array(StudioModeSchema, { maxItems: 3 })),
  allowLevelReveal: t.Optional(t.Boolean()),
  /**
   * Gabarito da professora (18/10/2026): o projeto que cumpre os objetivos da parte. Só a
   * autoria o lê ("Testar agora" e a revisão para publicar); a view do aluno NUNCA o leva.
   */
  solutionProject: t.Optional(t.Unknown()),
  /** Nome do projeto contínuo (cadeia) — ver StudioBlock em domain/course/lesson-block.ts. */
  chain: t.Optional(t.String({ maxLength: 80 })),
  /** Vagas de arte que o jogo importa — ver StudioBlock. */
  artSlots: t.Optional(
    t.Array(
      t.Object({
        name: ArtSlotNameSchema,
        mode: t.Union([t.Literal('add'), t.Literal('replace')]),
      }),
      { minItems: 1, maxItems: MAX_STUDIO_ART_SLOTS },
    ),
  ),
  /** Vitrine (Mural dos Criadores) — config da auto-publicação; ver StudioBlock. */
  showcase: t.Optional(
    t.Object({
      enabled: t.Boolean(),
      title: t.Optional(t.String({ maxLength: 300 })),
      summary: t.Optional(t.String({ maxLength: 2000 })),
      // Capa padrão: SÓ http(s) (renderizada como `src` na vitrine).
      defaultCoverUrl: t.Optional(t.String({ maxLength: 2000, pattern: '^https?://' })),
    }),
  ),
})

/**
 * Snapshot `PintaAsset` (autoria do admin = `initialAsset`; entrega do aluno = corpo do submit).
 * A borda exige só a IDENTIDADE do desenho — `id`, `name` e um `kind` conhecido — e tolera o
 * resto: o formato interno (bitmaps RLE, formas vetoriais, camadas) é do Pinta, que sanea nas
 * duas pontas, e replicá-lo aqui viraria dois esquemas para manter em dia.
 *
 * ⚠️ O `kind` é validado porque o resto do sistema o LÊ (`pintaAssetKindOf`): um valor
 * desconhecido aqui viraria bloco sem tipo lá na frente.
 */
const PintaAssetSchema = t.Object(
  {
    id: t.String({ minLength: 1, maxLength: 100 }),
    name: t.String({ maxLength: 100 }),
    kind: t.Union(PINTA_ASSET_KINDS.map((kind) => t.Literal(kind))),
  },
  { additionalProperties: true },
)

/** Bloco Pinta: ateliê de desenho embarcado na aula (ver domain/course/lesson-block.ts). */
const PintaBlockSchema = t.Object({
  kind: t.Literal('pinta'),
  gallery: t.Optional(
    t.Object({
      minItems: t.Integer({ minimum: 1, maximum: 12 }),
      maxItems: t.Integer({ minimum: 1, maximum: 12 }),
    }),
  ),
  purpose: t.Optional(t.Union([t.Literal('experiment'), t.Literal('submission')])),
  initialAsset: t.Union([PintaAssetSchema, t.Null()]),
  /** Curadoria da caixa de ferramentas (restritiva; vazia = a caixa inteira). */
  allowTools: t.Optional(t.Array(t.String({ maxLength: 40 }), { maxItems: 60 })),
  /** Nome do desenho contínuo (cadeia) — ver PintaBlock em domain/course/lesson-block.ts. */
  chain: t.Optional(t.String({ maxLength: 80 })),
  /** A vaga de arte que o desenho preenche — ver PintaBlock. */
  artSlot: t.Optional(
    t.Object({ name: ArtSlotNameSchema, replaces: t.Optional(ArtSlotNameSchema) }),
  ),
  /** A Proposta da parte (Visionário): ver `LessonBriefSchema`. */
  brief: t.Optional(LessonBriefSchema),
})

/**
 * Bloco Molda: a oficina 3D na aula (ver `MoldaBlock` em domain/course/lesson-block.ts). Sem
 * documento autorado: só como começa, o nome do modelo e a curadoria. A régua inteira (chaves
 * desconhecidas, vaga com exploração) é o `moldaLessonBlockIssue` do core, no `assertBlockCoherent`.
 */
const PensaBlockSchema = t.Object({
  kind: t.Literal('pensa'),
  initialBoard: t.Union([t.Object({}, { additionalProperties: true }), t.Null()]),
  purpose: t.Optional(t.Union([t.Literal('experiment'), t.Literal('submission')])),
})

const MoldaBlockSchema = t.Object({
  kind: t.Literal('molda'),
  start: t.Union([
    t.Object({ kind: t.Literal('empty') }),
    t.Object({
      kind: t.Literal('template'),
      templateId: t.Union(MOLDA_LESSON_TEMPLATE_IDS.map((id) => t.Literal(id))),
    }),
  ]),
  modelName: ArtSlotNameSchema,
  purpose: t.Optional(t.Union([t.Literal('experiment'), t.Literal('submission')])),
  /** Faixa de ferramentas do Molda, cumulativa (`basic` ⊂ `intermediate` ⊂ `professional`). */
  allowTools: t.Optional(t.Union(MOLDA_LESSON_TOOL_TIERS.map((tier) => t.Literal(tier)))),
  maxTriangles: t.Optional(t.Integer({ minimum: 1, maximum: MOLDA_LESSON_MAX_TRIANGLES })),
  /** A vaga de arte que o modelo 3D preenche (só o nome: entra nos materiais do jogo). */
  artSlot: t.Optional(t.Object({ name: ArtSlotNameSchema })),
  /** A Proposta da parte (Visionário): ver `LessonBriefSchema`. */
  brief: t.Optional(LessonBriefSchema),
})

/**
 * Bloco certificado (ver domain/course/lesson-block.ts): só metadado de autoria do PDF
 * (não-secreto). Imagens (assinatura/logo) SÓ http(s); cor de destaque hex.
 */
const CertificateSignatureSchema = t.Object({
  imageUrl: t.Optional(t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN })),
  name: t.Optional(t.String({ maxLength: 120 })),
  // Assina como (30/11/2026): pela empresa ou como ministrante. Ausente = só o nome.
  role: t.Optional(t.Union(CERTIFICATE_SIGNATURE_ROLES.map((role) => t.Literal(role)))),
  // Formação e registro do ministrante (até 2 linhas, conferidas no `assertBlockCoherent`).
  credentials: t.Optional(t.String({ maxLength: MAX_SIGNATURE_CREDENTIALS_CHARS })),
})
const CertificateBlockSchema = t.Object({
  kind: t.Literal('certificate'),
  baseImageUrl: t.Optional(t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN })),
  introLine: t.Optional(t.String({ maxLength: 200 })),
  coursePhrase: t.Optional(t.String({ maxLength: 300 })),
  bodyText: t.Optional(t.String({ maxLength: 2000 })),
  signatures: t.Optional(t.Array(CertificateSignatureSchema, { maxItems: 2 })),
  accentColor: t.Optional(HEX_COLOR),
  // Deprecados (layout antigo sem imagem base) — tolerados p/ blocos legados.
  title: t.Optional(t.String({ maxLength: 200 })),
  issuerName: t.Optional(t.String({ maxLength: 200 })),
  signatureImageUrl: t.Optional(t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN })),
  logoUrl: t.Optional(t.String({ maxLength: 2000, pattern: HTTP_URL_PATTERN })),
  message: t.Optional(t.String({ maxLength: 2000 })),
})

/**
 * "Em breve" (aula em produção): só o recado opcional. Enquanto o bloco existir, o
 * aluno não vê os demais blocos/anexos e não conclui a aula — ver `toLessonDetailView`
 * e o gate do `mark-lesson-complete`.
 */
/**
 * Conheça a aula (11/12/2026): só o tema. A régua (e o aviso de parte sem o controle) é a do
 * core (`conheca.ts`); o jeito vem da faixa de quem joga.
 */
const ConhecaBlockSchema = t.Object(
  {
    kind: t.Literal('conheca'),
    tema: t.Union(CONHECA_TEMAS.map((tema) => t.Literal(tema))),
  },
  { additionalProperties: false },
)

const ComingSoonBlockSchema = t.Object({
  kind: t.Literal('coming_soon'),
  message: t.Optional(t.String({ maxLength: 500 })),
})

/**
 * Materiais complementares: uma lista ordenada de itens dentro de UM bloco.
 *
 * ⚠⚠ O item de arquivo só aceita `attachmentId` — nunca uma URL. `fileType`/`sizeBytes`
 * também estão FORA deste schema de propósito: quem os preenche é o servidor, na projeção do
 * aluno, lendo o anexo. Declará-los aqui deixaria o admin gravar um tamanho que envelhece na
 * primeira troca de arquivo. O `normalize` do Elysia descarta o que não está declarado.
 */
/** O teto do texto de um item de materiais: o MESMO do manifesto, vindo do core. */
export { MATERIALS_TEXT_MAX_CHARS }

const MaterialsBlockSchema = t.Object({
  kind: t.Literal('materials'),
  title: t.Optional(t.String({ maxLength: 120 })),
  bookPreview: t.Optional(t.Boolean()),
  items: t.Array(
    t.Union([
      t.Object({
        id: t.String({ minLength: 1, maxLength: 64 }),
        kind: t.Literal('file'),
        attachmentId: t.String({ minLength: 1, maxLength: 64 }),
        label: t.Optional(t.String({ maxLength: 200 })),
        note: t.Optional(t.String({ maxLength: 280 })),
      }),
      t.Object({
        id: t.String({ minLength: 1, maxLength: 64 }),
        kind: t.Literal('image'),
        url: t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN }),
        alt: t.Optional(t.String({ maxLength: 500 })),
        caption: t.Optional(t.String({ maxLength: 500 })),
      }),
      t.Object({
        id: t.String({ minLength: 1, maxLength: 64 }),
        kind: t.Literal('text'),
        // O mesmo teto do core (`isLearningManifest`): o Passo a passo do projeto vai inteiro
        // num item de texto com a prévia em livro, e tem de 3 a 15 mil caracteres. Com os 2000
        // de antes, a importação aceitava e a PUBLICAÇÃO recusava (29/10/2026).
        markdown: t.String({ minLength: 1, maxLength: MATERIALS_TEXT_MAX_CHARS }),
      }),
      t.Object({
        id: t.String({ minLength: 1, maxLength: 64 }),
        kind: t.Literal('link'),
        url: t.String({ minLength: 1, maxLength: 2000, pattern: LESSON_LINK_URL_PATTERN }),
        label: t.String({ minLength: 1, maxLength: 200 }),
        note: t.Optional(t.String({ maxLength: 280 })),
      }),
      t.Object({
        id: t.String({ minLength: 1, maxLength: 64 }),
        kind: t.Literal('video'),
        url: t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN }),
        label: t.Optional(t.String({ maxLength: 200 })),
      }),
    ]),
    { minItems: 1, maxItems: 20 },
  ),
})

const CommercePresentation = {
  title: t.Optional(t.String({ minLength: 1, maxLength: 160 })),
  description: t.Optional(t.String({ maxLength: 600 })),
  buttonLabel: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
}
const GiftBlockSchema = t.Object({
  kind: t.Literal('gift'),
  campaignCode: t.String({ pattern: '^[a-z0-9-]{4,32}$' }),
  benefitCode: t.Optional(t.Never()),
  ...CommercePresentation,
})
const CourseBenefitBlockSchema = t.Object({
  kind: t.Literal('gift'),
  benefitCode: t.String({ pattern: '^[a-z0-9-]{4,32}$' }),
  campaignCode: t.Optional(t.Never()),
  ...CommercePresentation,
})
const PurchaseBlockSchema = t.Object({
  kind: t.Literal('purchase'),
  offerRef: t.String({ pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$' }),
  ...CommercePresentation,
})

export const LessonBlockContentSchema = t.Union([
  GiftBlockSchema,
  CourseBenefitBlockSchema,
  PurchaseBlockSchema,
  InteractiveBlockSchema,
  RichTextBlockSchema,
  DialogueBlockSchema,
  VideoBlockSchema,
  ImageBlockSchema,
  AudioBlockSchema,
  QuizBlockSchema,
  EmbedBlockSchema,
  EbookBlockSchema,
  StudioBlockSchema,
  PintaBlockSchema,
  MoldaBlockSchema,
  PensaBlockSchema,
  ConhecaBlockSchema,
  CertificateBlockSchema,
  ComingSoonBlockSchema,
  MaterialsBlockSchema,
])

/** Params da rota de entrega do Estúdio (aluno) — espelha o quiz-attempts. */
export const StudioSubmissionParams = t.Object({ lessonId: UUID, blockId: UUID })
/** Params da rota de carryover do Estúdio (carregar o projeto da aula contínua anterior). */
export const StudioCarryoverParams = t.Object({ lessonId: UUID, blockId: UUID })
export const StudioLessonContextBody = t.Optional(
  t.Object({
    confirm: t.Optional(
      t.Object({
        baselineId: t.String({ pattern: '^[a-f0-9]{64}$' }),
        environment: t.Unknown(),
      }),
    ),
  }),
)
/** Params da rota de payload da vitrine (Mural) — elegibilidade + conteúdo do post. */
export const ShowcasePayloadParams = t.Object({ lessonId: UUID, blockId: UUID })
/** Params da rota admin de UMA entrega (por bloco + aluno). `id` = blockId. */
export const AdminStudioSubmissionParams = t.Object({ id: UUID, userId: UUID })

/** `POST /members/admin/studio-submissions/:blockId/:userId/review` (o "já conferi"). */
export const ReviewSubmissionParams = t.Object({ blockId: UUID, userId: UUID })
export const ReviewSubmissionBody = t.Object({ reviewed: t.Boolean() })

/** Corpo de `POST /members/lessons/:lessonId/blocks/:blockId/studio-submission` (aluno). */
export const StudioSubmissionBody = t.Object({
  operationId: UUID,
  revision: t.String({ minLength: 1, maxLength: 256 }),
  project: StudioProjectSchema,
  /** Recado OPCIONAL do aluno ao professor (modal de envio). Vazio → sem recado. */
  message: t.Optional(t.String({ maxLength: MAX_SUBMISSION_MESSAGE_CHARS })),
  /**
   * O recado foi FALADO e transcrito pelo servidor (voz para texto, 14/10/2026). Opcional: app
   * antigo não manda e vale `false`. Sem recado, é ignorado.
   */
  messageSpoken: t.Optional(t.Boolean()),
  /**
   * Impressão digital versionada do conteúdo enviado (do navegador): é o que o "envio em
   * dia" compara com o rascunho guardado na conta. Opcional (cliente antigo = sem conferência).
   */
  fingerprint: t.Optional(t.String({ pattern: CONTENT_FINGERPRINT_PATTERN.source })),
})

/**
 * Corpo de `POST /members/lessons/:lessonId/blocks/:blockId/pinta-submission` (aluno).
 * Sem `results`: não há auto-correção de desenho.
 */
export const PintaSubmissionBody = t.Object({
  operationId: UUID,
  revision: t.String({ minLength: 1, maxLength: 256 }),
  asset: PintaAssetSchema,
  /** Recado OPCIONAL da criança ao professor. Vazio → sem recado. */
  message: t.Optional(t.String({ maxLength: MAX_SUBMISSION_MESSAGE_CHARS })),
  /** O recado foi falado e transcrito (voz para texto). Ausente = digitado. */
  messageSpoken: t.Optional(t.Boolean()),
  /**
   * Impressão digital do conteúdo enviado (`v1:<sha256>`, do navegador): é o que o "envio em
   * dia" compara com o rascunho guardado na conta. Opcional (cliente antigo = sem conferência).
   */
  fingerprint: t.Optional(t.String({ pattern: '^v1:[a-f0-9]{64}$' })),
})

/**
 * Corpo de `POST /members/lessons/:lessonId/blocks/:blockId/molda-submission` (aluno). `scene` é o
 * modelo 3D da geração 2 (`sceneToJson` de `@sistemazero/molda/scene-document`): forma OPACA aqui,
 * validada inteira pelo leitor do Molda no service (o TypeBox só confere o envelope).
 */
export const PensaSubmissionBody = t.Object({
  operationId: UUID,
  revision: t.String({ minLength: 1, maxLength: 256 }),
  board: t.Object({}, { additionalProperties: true }),
  message: t.Optional(t.String({ maxLength: MAX_SUBMISSION_MESSAGE_CHARS })),
  messageSpoken: t.Optional(t.Boolean()),
  fingerprint: t.Optional(t.String({ pattern: '^v1:[a-f0-9]{64}$' })),
})

export const MoldaSubmissionBody = t.Object({
  operationId: UUID,
  revision: t.String({ minLength: 1, maxLength: 256 }),
  // `formatVersion` só INTEIRO aqui: a geração é decidida pelo leitor no service, para que um
  // modelo de outra geração (uma futura, aba velha) receba a frase "Atualize a página…" e não um
  // 400 de transporte sem mensagem.
  scene: t.Object({ formatVersion: t.Integer() }, { additionalProperties: true }),
  /** Recado OPCIONAL da criança ao professor. Vazio → sem recado. */
  message: t.Optional(t.String({ maxLength: MAX_SUBMISSION_MESSAGE_CHARS })),
  /** O recado foi falado e transcrito (voz para texto). Ausente = digitado. */
  messageSpoken: t.Optional(t.Boolean()),
  /** `moldaContentFingerprint` do conteúdo enviado ("envio em dia"). Opcional. */
  fingerprint: t.Optional(t.String({ pattern: '^v1:[a-f0-9]{64}$' })),
})

// ── Conversas professor↔aluno (canal de retorno) ────────────────────────────
const TEACHER_CONTEXT = t.Union([
  t.Literal('studio_submission'),
  t.Literal('mural_publication'),
  t.Literal('general'),
  t.Literal('lesson_section'),
  t.Literal('pinta_recovery'),
])
/**
 * Corpo de uma mensagem (aluno responde / professor responde a uma conversa por id).
 * Teto folgado (8000): o professor escreve markdown com print + código; o aluno responde
 * texto simples (o front kids limita bem abaixo). Espelha a coluna `teacher_messages.body`.
 */
export const TeacherThreadReplyBody = t.Object({
  body: t.String({ minLength: 1, maxLength: 8000 }),
  /**
   * Resposta FALADA pela criança e transcrita pelo servidor (voz para texto, 14/10/2026).
   * Opcional (app antigo = digitado). Só a rota do ALUNO a usa; a do professor a ignora.
   */
  spoken: t.Optional(t.Boolean()),
})
/** Query da caixa de entrada do ALUNO (`GET /members/teacher-threads`). */
export const TeacherThreadsQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})
/** Cursor opaco da página anterior do histórico de uma conversa. */
export const TeacherThreadPageQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  before: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
})
/** Query de `GET /members/admin/teacher-threads/by-context` — abrir a conversa da Entrega. */
export const AdminTeacherThreadByContextQuery = t.Object({
  userId: UUID,
  contextType: t.Union([t.Literal('studio_submission'), t.Literal('mural_publication')]),
  contextRef: t.String({ minLength: 1, maxLength: 200 }),
  before: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
})
export const AdminTeacherThreadPageQuery = t.Object({
  before: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
})
/** Query da caixa de entrada do PROFESSOR (`GET /members/admin/teacher-threads`). */
export const AdminTeacherThreadsQuery = t.Object({
  workflowStatus: t.Optional(
    t.Union([t.Literal('waiting_teacher'), t.Literal('waiting_student'), t.Literal('resolved')]),
  ),
  audience: t.Optional(AUDIENCE),
  context: t.Optional(TEACHER_CONTEXT),
  courseId: t.Optional(UUID),
  unread: t.Optional(t.Literal('true')),
  // CSV de userIds/accountIds (filtro por aluno, 24/07) — uuids válidos, teto 20.
  userIds: t.Optional(t.String({ maxLength: 800 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})
/** Corpo de `POST /members/admin/teacher-threads/read-all` (escopo opcional da caixa). */
export const AdminTeacherThreadsReadAllBody = t.Object({
  workflowStatus: t.Optional(
    t.Union([t.Literal('waiting_teacher'), t.Literal('waiting_student'), t.Literal('resolved')]),
  ),
  audience: t.Optional(AUDIENCE),
  context: t.Optional(TEACHER_CONTEXT),
  courseId: t.Optional(UUID),
  userIds: t.Optional(t.Array(UUID, { minItems: 1, maxItems: 20 })),
})
/** CSV de userIds (filtro por aluno) → uuids válidos; descarta lixo, teto 20. */
export function parseUserIds(csv: string | undefined): string[] | undefined {
  if (!csv) return undefined
  const ids = csv
    .split(',')
    .map((s) => s.trim())
    .filter((s) => UUID_RE.test(s))
    .slice(0, 20)
  return ids.length > 0 ? ids : undefined
}

/** CSV de ids da busca do ranking → uuids válidos, únicos e limitados ao lote do Auth. */
export function parseRankingUserIds(csv: string | undefined): string[] | undefined {
  if (csv === undefined) return undefined
  const ids = [
    ...new Set(
      csv
        .split(',')
        .map((value) => value.trim())
        .filter((value) => UUID_RE.test(value)),
    ),
  ].slice(0, 100)
  return ids
}
/**
 * Corpo de `POST /members/admin/teacher-threads` — o professor ABRE/CONTINUA uma
 * conversa por CONTEXTO (Entrega do Estúdio ou recado geral; o Mural entra por
 * webhook). `blockId` é o contexto da entrega (obrigatório em `studio_submission`);
 * os denormalizados (course/lesson/title) são snapshot p/ a caixa renderizar.
 */
export const AdminTeacherThreadPostBody = t.Object({
  userId: UUID,
  accountId: t.Optional(UUID),
  audience: AUDIENCE,
  contextType: t.Union([t.Literal('studio_submission'), t.Literal('general')]),
  blockId: t.Optional(UUID),
  courseId: t.Optional(UUID),
  lessonId: t.Optional(UUID),
  title: t.Optional(t.String({ maxLength: 200 })),
  // Markdown do professor (print + código) — espelha a coluna `teacher_messages.body`.
  body: t.String({ minLength: 1, maxLength: 8000 }),
})

/** Corpo de `POST/PATCH /members/admin/...blocks`. */
export const BlockBody = t.Object({ content: LessonBlockContentSchema })

// ── Desafio do mês — gestão pelo admin ───────────────────────────────────────
/** Mês SEM o prefixo `m:` (URLs do admin não carregam `:`); vira chave no handler. */
export const ChallengeMonthParams = t.Object({
  month: t.String({ pattern: '^\\d{4}-(0[1-9]|1[0-2])$' }),
})
/** Exatamente UM dos dois — validado no service (XOR não cabe bem no TypeBox). */
export const ChallengeOverrideBody = t.Object({
  builtinSlug: t.Optional(t.String({ minLength: 1, maxLength: 64, pattern: '^[a-z0-9-]+$' })),
  customThemeId: t.Optional(UUID),
})
export const ChallengeThemeBody = t.Object({
  emoji: t.String({ minLength: 1, maxLength: 16 }),
  title: t.String({ minLength: 1, maxLength: 80 }),
  description: t.String({ minLength: 1, maxLength: 300 }),
})
export const ChallengeThemePatchBody = t.Object({
  emoji: t.Optional(t.String({ minLength: 1, maxLength: 16 })),
  title: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
  description: t.Optional(t.String({ minLength: 1, maxLength: 300 })),
  archived: t.Optional(t.Boolean()),
})

// ── "Guardado na sua conta": criações do Estúdio Completo, do Pinta, do Molda e do Sonora ──
/**
 * `studio` | `pinta` | `molda` | `sonora` | `lesson-studio` | `lesson-pinta` | `lesson-molda` (o enum
 * `creation_tool`; espelho de `CREATION_TOOLS`). Os `lesson-*` são os rascunhos da fase (um item
 * por bloco).
 */
/** As ferramentas de produto (a galeria livre): o `itemId` é o id do editor. */
const PRODUCT_CREATION_TOOL = t.Union([
  t.Literal('studio'),
  t.Literal('pinta'),
  t.Literal('molda'),
  t.Literal('sonora'),
])
/** Os rascunhos da fase: o `itemId` é o uuid do bloco. */
const LESSON_CREATION_TOOL = t.Union([
  t.Literal('lesson-studio'),
  t.Literal('lesson-pinta'),
  t.Literal('lesson-molda'),
  t.Literal('lesson-pensa'),
])
export const CREATION_TOOL = t.Union([PRODUCT_CREATION_TOOL, LESSON_CREATION_TOOL])
export const CreationToolParams = t.Object({ tool: CREATION_TOOL })
/**
 * `itemId` = id do projeto/desenho no editor (ulid do Estúdio, uuid do Pinta,
 * `pensa-<uuid sem hífen>`): charset seguro para virar chave no R2. Nunca `:`.
 */
export const CreationItemParams = t.Union([
  t.Object({
    tool: PRODUCT_CREATION_TOOL,
    itemId: t.String({ minLength: 1, maxLength: 64, pattern: '^[A-Za-z0-9_-]+$' }),
  }),
  t.Object({ tool: LESSON_CREATION_TOOL, itemId: UUID }),
])
/**
 * Corpo da reserva de upload — só metadados; o blob vai direto ao R2. O BFF já corta
 * nome/kind nos tetos e descarta a miniatura grande; os `maxLength` aqui são a rede de
 * segurança de quem chegar por outro caminho.
 */
// Elysia's t.Integer coerces numeric strings, unlike this strict JSON number contract.
const CreationFormatVersion = t.Number({ minimum: 1, maximum: 65_535, multipleOf: 1 })
export const CreationUploadBody = t.Object({
  formatVersion: t.Optional(CreationFormatVersion),
  maxReadFormatVersion: t.Optional(CreationFormatVersion),
  name: t.String({ minLength: 1, maxLength: 120 }),
  kind: t.String({ minLength: 1, maxLength: 40 }),
  /** `updatedAt` do item no relógio do editor (ISO). */
  itemUpdatedAt: t.String({ format: 'date-time' }),
  /**
   * Bytes COMPRIMIDOS que vão subir (o BFF assina exatamente esse Content-Length).
   * O teto do DTO barra o absurdo antes de o serviço responder 409 (e antes de estourar
   * o `integer` da coluna); o teto de negócio continua sendo `CREATION_LIMITS.maxItemBytes`.
   */
  bytes: t.Integer({ minimum: 1, maximum: 1_000_000_000 }),
  /** PNG data URL pequeno, opcional. Acima do teto do serviço (12 k) é descartado, não recusado. */
  thumb: t.Optional(t.Union([t.String({ maxLength: 20_000 }), t.Null()])),
  /**
   * A revisão da nuvem que o aparelho conhece para o item (0 = nunca viu / item novo).
   * Presente → a reserva só passa se for a corrente (409 CREATION_STALE_BASE se outro
   * aparelho subiu depois). Ausente → sem conferência (clientes antigos).
   */
  baseRevision: t.Optional(t.Integer({ minimum: 0 })),
  /**
   * PARTES referenciadas pela revisão (hash SHA-256 hex do conteúdo; `bytes` só é preciso
   * para as que o item ainda não tem — o members responde 409 CREATION_PARTS_NEED_BYTES com
   * os hashes quando faltam). Ausente = blob único.
   */
  parts: t.Optional(
    t.Array(
      t.Object({
        hash: t.String({ pattern: '^[a-f0-9]{64}$' }),
        bytes: t.Optional(t.Integer({ minimum: 1, maximum: 40 * 1024 * 1024 })),
      }),
      { maxItems: 128 },
    ),
  ),
  /**
   * Impressão digital versionada do conteúdo (régua do core): o "envio em dia" a compara com
   * a do envio. Opcional; promovida no commit junto com os outros metadados.
   */
  fingerprint: t.Optional(t.String({ pattern: CONTENT_FINGERPRINT_PATTERN.source })),
})

/** Exclusões também são condicionais: uma lápide velha não pode apagar uma edição nova. */
export const CreationDeleteBody = t.Object({
  baseRevision: t.Integer({ minimum: 0 }),
  maxFormatVersion: t.Optional(CreationFormatVersion),
})

export const CreationListQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  cursor: t.Optional(t.String({ minLength: 1, maxLength: 512 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 500 })),
})
/**
 * Só a revisão: bytes e metadados são os da RESERVA (o que foi conferido e assinado).
 * `uploadedParts` = hashes das partes que o cliente PUTou (as faltantes da reserva).
 */
export const CreationCommitBody = t.Object({
  revision: t.Integer({ minimum: 1 }),
  /** Lista lida pelo BFF no manifesto validado; o endpoint público não aceita esse campo. */
  verifiedPartHashes: t.Optional(
    t.Array(t.String({ pattern: '^[a-f0-9]{64}$' }), { maxItems: 128 }),
  ),
  /** Versão lida pelo BFF do documento validado; deve ser igual à reserva sob lock. */
  verifiedFormatVersion: t.Optional(t.Integer({ minimum: 1, maximum: 65_535 })),
  uploadedParts: t.Optional(t.Array(t.String({ pattern: '^[a-f0-9]{64}$' }), { maxItems: 128 })),
})

// ── "Como fazer" (biblioteca de ajuda do Kids, 26/09/2026) ──────────────────
// ⚠️ TODO campo do documento é declarado: o `normalize` do Elysia apaga campo não declarado
// em silêncio, e o tutorial chegaria ao banco sem `posterUrl`, `imageAlt` ou `related`.
// As allowlists (ícone, cor, ferramenta, provedor) DERIVAM do core, nunca reescritas aqui.
const HELP_SLUG = t.String({
  minLength: 1,
  maxLength: HELP_SLUG_MAX,
  pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
})
const HELP_COLLECTION_ICON = t.Union(HELP_COLLECTION_ICONS.map((icon) => t.Literal(icon)))
const HELP_COLLECTION_TONE = t.Union(HELP_COLLECTION_TONES.map((tone) => t.Literal(tone)))
const HELP_TOOL_REF = t.Union(HELP_TOOL_REFS.map((tool) => t.Literal(tool)))
const HELP_TUTORIAL_KIND = t.Union(HELP_TUTORIAL_KINDS.map((kind) => t.Literal(kind)))
const HELP_VIDEO_PROVIDER = t.Union(HELP_VIDEO_PROVIDERS.map((provider) => t.Literal(provider)))
const HELP_STATUS = t.Union(HELP_TUTORIAL_STATUSES.map((status) => t.Literal(status)))
const HELP_URL = t.String({ minLength: 1, maxLength: 2000, pattern: HTTP_URL_PATTERN })

export const HelpStepSchema = t.Object(
  {
    id: t.String({ minLength: 1, maxLength: 64 }),
    title: t.String({ maxLength: 160 }),
    body: t.String({ maxLength: 20_000 }),
    imageUrl: t.Optional(HELP_URL),
    imageAlt: t.Optional(t.String({ maxLength: 300 })),
  },
  { additionalProperties: false },
)

export const HelpDocumentSchema = t.Object(
  {
    title: t.String({ maxLength: 200 }),
    summary: t.String({ maxLength: 600 }),
    keywords: t.Array(t.String({ minLength: 1, maxLength: 60 }), { maxItems: 40 }),
    toolRef: t.Optional(HELP_TOOL_REF),
    video: t.Optional(
      t.Object(
        {
          provider: HELP_VIDEO_PROVIDER,
          src: HELP_URL,
          posterUrl: t.Optional(HELP_URL),
        },
        { additionalProperties: false },
      ),
    ),
    steps: t.Array(HelpStepSchema, { maxItems: 60 }),
    related: t.Optional(t.Array(HELP_SLUG, { maxItems: 20 })),
    // Lote 6 (16/12/2026): passo a passo ou pergunta. Ausente = passo a passo.
    kind: t.Optional(HELP_TUTORIAL_KIND),
  },
  { additionalProperties: false },
)

export const HelpCollectionBody = t.Object(
  {
    slug: HELP_SLUG,
    title: t.String({ minLength: 1, maxLength: 60 }),
    description: t.String({ maxLength: 240 }),
    icon: HELP_COLLECTION_ICON,
    tone: HELP_COLLECTION_TONE,
  },
  { additionalProperties: false },
)
export const HelpCollectionPatchBody = t.Partial(HelpCollectionBody)
export const HelpCollectionOrderBody = t.Object({ ids: t.Array(UUID, { maxItems: 100 }) })

export const HelpTutorialCreateBody = t.Object(
  {
    slug: HELP_SLUG,
    collectionId: UUID,
    position: t.Optional(t.Integer({ minimum: 0, maximum: 10_000 })),
    draft: t.Optional(HelpDocumentSchema),
  },
  { additionalProperties: false },
)
export const HelpTutorialPatchBody = t.Object(
  {
    expectedRevision: t.Integer({ minimum: 1 }),
    slug: t.Optional(HELP_SLUG),
    collectionId: t.Optional(UUID),
    position: t.Optional(t.Integer({ minimum: 0, maximum: 10_000 })),
    draft: t.Optional(HelpDocumentSchema),
  },
  { additionalProperties: false },
)
export const HelpRevisionBody = t.Object({ expectedRevision: t.Integer({ minimum: 1 }) })
export const HelpImportBody = t.Object(
  {
    collections: t.Optional(
      t.Array(
        t.Object(
          {
            slug: HELP_SLUG,
            title: t.String({ minLength: 1, maxLength: 60 }),
            description: t.String({ maxLength: 240 }),
            icon: HELP_COLLECTION_ICON,
            tone: HELP_COLLECTION_TONE,
            position: t.Optional(t.Integer({ minimum: 0, maximum: 10_000 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 50 },
      ),
    ),
    tutorials: t.Array(
      t.Object(
        {
          slug: HELP_SLUG,
          collection: HELP_SLUG,
          position: t.Optional(t.Integer({ minimum: 0, maximum: 10_000 })),
          draft: HelpDocumentSchema,
        },
        { additionalProperties: false },
      ),
      { maxItems: 300 },
    ),
  },
  { additionalProperties: false },
)
export const HelpAdminListQuery = t.Object({
  status: t.Optional(HELP_STATUS),
  collectionId: t.Optional(UUID),
  q: t.Optional(t.String({ maxLength: 200 })),
})
export const HelpSlugParams = t.Object({ slug: HELP_SLUG })

// ── Conjuntos de aulas e evidências (Famílias e Escolas, lote 18) ───────────
// Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.6 e 3. Os corpos
// declaram os campos (o `normalize` do Elysia apaga o que não está aqui), mas a régua de verdade é
// a do core (`parseLessonSetInput`, `parseLessonEvidenceRequest`): com `t.Unknown()` o tipo torto
// chega a ela e volta com a frase dela (400 `LESSON_SET_INVALID` / `LESSON_EVIDENCE_INVALID`).

/** ⚠️ União de literais, nunca `t.Optional(t.UnionEnum(...))`: na QUERY o Elysia preencheria o
 * UnionEnum ausente com o primeiro valor (achado do Lote 17). */
const LESSON_SET_STATUS = t.Union(LESSON_SET_STATUSES.map((status) => t.Literal(status)))

export const LessonSetListQuery = t.Object({
  courseId: t.Optional(UUID),
  status: t.Optional(LESSON_SET_STATUS),
})

export const LessonSetCreateBody = t.Object({
  courseId: t.Optional(t.Unknown()),
  title: t.Optional(t.Unknown()),
  description: t.Optional(t.Unknown()),
  meetings: t.Optional(t.Unknown()),
  lessonIds: t.Optional(t.Unknown()),
})

export const LessonSetUpdateBody = t.Object({
  title: t.Optional(t.Unknown()),
  description: t.Optional(t.Unknown()),
  meetings: t.Optional(t.Unknown()),
  lessonIds: t.Optional(t.Unknown()),
  status: t.Optional(t.Unknown()),
})

/**
 * Corpo de `POST /members/internal/lesson-evidence` (`LessonEvidenceRequest` do core). ⚠️ Lote 19:
 * `timelineSince` e `skillsSince` PRECISAM estar declarados aqui: campo não declarado o Elysia apaga
 * em silêncio (lição do lote 5), e a régua do core nunca os veria.
 */
export const LessonEvidenceBody = t.Object({
  institutionId: t.Optional(t.Unknown()),
  lessonIds: t.Optional(t.Unknown()),
  profileIds: t.Optional(t.Unknown()),
  until: t.Optional(t.Unknown()),
  timelineSince: t.Optional(t.Unknown()),
  skillsSince: t.Optional(t.Unknown()),
  // E6 ("Feita antes"): quando cada aluno recebeu a atividade da escola.
  assignedSince: t.Optional(t.Unknown()),
})
