import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type { StudioSealedReceipt } from '@sistemazero/core/creations/studio-sealed-storage'
import type {
  CenaVivaPredictionScene,
  CenaVivaPredictionStage,
  FamilyInterestMap,
  JeitoPredictionScene,
  LessonLearningProgress,
  LessonRequirement,
  LessonSection,
  SectionCompletion,
  SectionCompletionView,
  SectionProgressView,
} from '@sistemazero/core/learning'
import type {
  QuizQuestionSpeech,
  SceneVozes,
  ZappySpeechOverride,
} from '@sistemazero/core/learning/scene'
import type { AmbassadorShareUrls } from '@sistemazero/core/referrals'

// "Como fazer" (biblioteca de ajuda do Kids): as views nascem no core e valem nos dois lados.
export type {
  HelpCollectionView,
  HelpTutorialDocument,
  HelpTutorialEntry,
  HelpTutorialView,
} from '@sistemazero/core/help'

/**
 * Tipos compartilhados client/server do app do aluno. SEM lógica e SEM imports de
 * `server/*` — Client Components importam daqui com segurança. Espelham as views
 * REAIS dos serviços (members `application/mappers/views.ts`, payments
 * `application/mappers/payment-view.ts`, auth `application/mappers/user-view.ts`).
 */

// Tipos do editor embarcável (bloco `studio`) — type-only (erasado em runtime).
import type { AnyBlockLevel, IDEMode, EditableStudioProject as Project } from '@sistemazero/studio'
import type { MySubscriptionView as SubscriptionViewForFamily } from './subscription-card'

// ── Sessão / usuário (claims do JWT do auth) ────────────────────────────────

export const IMPERSONATION_MODES = ['readonly', 'write'] as const
export type ImpersonationMode = (typeof IMPERSONATION_MODES)[number]

/**
 * Claim de ATOR (RFC 8693 `act`): presente quando a sessão é de IMPERSONAÇÃO —
 * um admin navegando como o aluno (suporte). `sub` = id do admin; `email`/`name`
 * são do ADMIN (exibição no banner); `mode` controla a capacidade da sessão.
 * Sessão normal não tem a claim.
 */
export interface ActClaim {
  sub: string
  email?: string
  name?: string
  /** Capacidade explícita da sessão; claims antigas são normalizadas para readonly. */
  mode: ImpersonationMode
}

/**
 * Claim de PERFIL (estilo Netflix `pfl`): a sessão age COMO um perfil de criança —
 * `id` (sub) do JWT = o perfil; `accountId` = a conta do responsável; `name` = nome
 * do perfil (a UI exibe em vez do nome da conta). Sessão da conta não tem a claim.
 */
export interface ProfileClaim {
  accountId: string
  name?: string
}

export interface SessionUser {
  /** Metadados de JWT verificado estritamente; ausentes na sessão expirada usada só para exibição. */
  regularSessionId?: string
  sessionExpiresAt?: string
  kids?: import('@sistemazero/core/security').KidsSessionClaim
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  /** Sessão de impersonação (suporte). Ausente = sessão normal do aluno. */
  act?: ActClaim
  /** Sessão de PERFIL (kids): conta do responsável + nome do perfil ativo. Ausente = sessão da conta. */
  activeProfile?: ProfileClaim
  /**
   * Vínculos ATIVOS com instituições (claim `inst`, Famílias e Escolas, lote 10): os da conta
   * (quem trabalha na instituição) ou, na sessão de perfil, os da criança (aluno). A sessão lida
   * do cookie sempre preenche (lista vazia sem a claim). Informativo para a tela: quem autoriza
   * é o serviço, pelo cabeçalho `x-auth-institutions` da borda.
   */
  institutions?: import('@sistemazero/core/institutions').InstitutionLinkClaim[]
  /**
   * O app em que a sessão foi aberta (claim `app`, Jornada única J4b), pela régua única do core
   * (`resolveSessionApp`): sessão do Kids ou de perfil é `kids`; a regular é `familia` (token
   * antigo sem a claim também) ou `escola`. Ausente só no desktop de marketing. O app Escola (A1)
   * recusa a sessão que não for `escola`; quem autoriza os dados continua sendo a borda.
   */
  app?: import('@sistemazero/core/security').SessionApp
}

/** Perfil (estilo Netflix) — a grade do responsável (view do `/auth/profiles`). */
export interface ProfileView {
  id: string
  /**
   * `pending` enquanto o perfil novo entra na jornada: a criança ainda não abre o perfil. OPCIONAL
   * para tolerar o auth antigo (ausente conta como pronto).
   */
  admissionState?: 'pending' | 'ready'
  name: string
  fullName?: string
  publicNickname?: string | null
  identityConfirmed?: boolean
  avatarUrl: string | null
  whatsapp: string | null
  /** Data de nascimento (`YYYY-MM-DD`) — só os pais editam (controle de idade). */
  birthDate: string | null
  /** Perfil público entre crianças (opt-in dos pais). */
  publicProfileEnabled: boolean
  /**
   * A criança pode falar em vez de escrever para a equipe (opt-in dos pais, 14/10/2026). OPCIONAL
   * para tolerar o auth antigo: só `=== true` liga.
   */
  voiceInputEnabled?: boolean
  /** Autorização efetiva para ditar mensagens à equipe, apenas no próprio perfil. */
  voiceMessagesEnabled?: boolean
  sortOrder: number
}

/** Sessão + avatar fresco (claims não carregam foto — o layout hidrata via GET /auth/me). */
export interface SessionUserWithAvatar extends SessionUser {
  avatarUrl: string | null
}

/** UserView do auth (GET /auth/me — traz phone/avatar, que não estão nas claims). */
export interface UserView {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  phone?: string
  signupSource?: string
  avatarUrl?: string
  /** Já definiu uma senha? A senha é opcional (entra pelo código do e-mail). */
  passwordSet?: boolean
}

// ── Members (área do aluno) ─────────────────────────────────────────────────
export interface AccessView {
  accessType: string
  /** ISO-8601 ou null quando não há uma data de término exibível. */
  expiresAt: string | null
}

/**
 * Dificuldade do curso (espelha o enum `course_level` do members). `lenda` é uma
 * categoria FORA da jornada (bônus da formatura, só na trilha da Lenda no kids) —
 * NÃO é degrau: `courseTierOf` devolve `undefined` p/ ela.
 */
export type CourseLevelSlug =
  | 'primeiros-passos'
  | 'iniciante'
  | 'intermediario'
  | 'avancado'
  | 'lenda'

/** Eixo 2D/3D do curso (espelha o enum `course_track` do members). Par com `level` = degrau. */
export type CourseTrack = '2d' | '3d'

export interface CourseProgress {
  completedLessons: number
  totalLessons: number
  percent: number
}

export interface CourseProgressView extends CourseProgress {
  lastCompletedAt: string | null
}

/**
 * Os marcos do aluno num curso (mirror do members) — concluir e publicar no Mural
 * são passos DISTINTOS, e é a diferença entre eles que o selo do card mostra.
 * ⚠️ NÃO é o `progress`: este regride quando a autora publica uma aula nova; o marco
 * é congelado no ledger e é dele que a jornada e o contador da trilha vivem.
 * Vitrine adulta vem sempre zerado (não há Mural lá).
 */
export interface CourseMilestonesView {
  completed: boolean
  showcased: boolean
}

/**
 * Item de `GET /members/catalog` → `{ courses: CatalogCourseView[] }` —
 * "Todos os cursos" da plataforma com a flag de acesso do aluno.
 */
export interface CatalogCourseView {
  accessReason?:
    | 'journey'
    | 'direct-purchase'
    | 'gift'
    | 'manual-grant'
    | 'retained'
    | 'staff'
    // Curso para pais aberto pela chave dos cursos Kids (14/11/2026).
    | 'parents'
  /** Stable curriculum identity for explicit policy requirements; labels/slugs may change. */
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  coverImageUrl: string | null
  /** Quem apresenta o curso (Mesa da família, lote 4); só nos cursos do adulto. Opcional: members antigo não manda. */
  presenterName?: string | null
  hasAccess: boolean
  /** Dificuldade do curso — opcional p/ tolerar members antigo. */
  level?: CourseLevelSlug
  /** Eixo 2D/3D — opcional p/ tolerar members antigo (ausente ≙ `2d`). */
  track?: CourseTrack
  /** Marcos do aluno neste curso; ausente = members antigo (trate como nenhum). */
  milestones?: CourseMilestonesView
  /** URL da página de vendas (funil); `null` → fallback FUNNEL_URL no server. */
  salesPageUrl: string | null
  /**
   * A oferta de venda do curso no catálogo (25/11/2026): a área dos pais vende o curso fechado
   * por ela, no mini checkout. Ausente/`null` = sem venda na plataforma (members antigo também).
   */
  salesOfferRef?: string | null
  description?: string | null
  /** Aulas publicadas: no catálogo dos cursos para pais e no do adulto (Mesa da família, lote 6). */
  lessonsCount?: number
  /** Criação do curso (ISO) — ordena o seletor por data; opcional p/ members antigo. */
  createdAt?: string
}

/**
 * `GET /members/access?refs=` → mapa ref→tem-acesso. Gate de produtos que NÃO são
 * curso de trilha (ex.: o Estúdio Completo vendável). Distinto do `AccessView` acima
 * (matrícula de curso) — este é a resposta da checagem de acesso por ref.
 */
export interface ProductAccessView {
  access: Record<string, boolean>
  /**
   * Virada, lote V6: onde as criações do sujeito moram, só fora do `legacy` (`migrating` na pausa,
   * `canonical_subject` depois da virada). A página passa ao editor, que escolhe a nuvem.
   */
  creationSource?: 'migrating' | 'canonical_subject'
}

/** Uma assinatura no certificado: imagem (URL http(s)) + nome. */
export interface CertificateSignature {
  imageUrl?: string
  name?: string
  /** Assina como: pela empresa ou como ministrante (30/11/2026). Ausente = só o nome. */
  role?: import('@sistemazero/core/course/certificate').CertificateSignatureRole
  /** Formação e registro do ministrante (até 2 linhas, separadas por `\n`). */
  credentials?: string
}

/** Config de autoria do bloco certificado (espelha CertificateBlock do members). */
export interface CertificateConfig {
  /** Imagem base (fundo A4 paisagem, por curso) — o conteúdo é desenhado por cima. */
  baseImageUrl?: string
  /** Linha fixa antes do nome (default "Certificamos que"). */
  introLine?: string
  /** Frase curta específica do curso (o que concluiu), abaixo do nome. */
  coursePhrase?: string
  /** Parágrafo explicando o que o aluno fez. */
  bodyText?: string
  /** Assinaturas (até 2): imagem + nome. */
  signatures?: CertificateSignature[]
  /** Cor do texto desenhado sobre a imagem (hex; default escuro). */
  accentColor?: string
  /** @deprecated layout antigo (sem imagem base). */
  title?: string
  issuerName?: string
  signatureImageUrl?: string
  logoUrl?: string
  message?: string
}

/** Conteúdo member-facing do bloco certificado (`kind` + config). */
export interface CertificateBlock extends CertificateConfig {
  kind: 'certificate'
}

/** Certificado emitido (devolvido na emissão; o BFF usa p/ montar o PDF). */
export interface CertificateView {
  id: string
  serial: string
  studentName: string
  courseTitle: string
  /**
   * O curso do certificado (revisão da A3 do Escola): o slug guardado na emissão pode mudar depois.
   * Opcional: um members anterior ao campo não manda.
   */
  courseId?: string
  courseRef: string
  completedAt: string
  issuedAt: string
  revokedAt: string | null
  /**
   * Carga horária em horas inteiras (30/11/2026). Opcional: um members anterior ao campo não manda,
   * e o PDF sai sem a carga.
   */
  workloadHours?: number | null
  /**
   * Quem apresenta o curso e quantas aulas no ar ele tem hoje (Mesa da família, lote 4). Só na
   * lista do próprio adulto; `null` = sem quem apresenta ou curso fora do catálogo. Opcionais: um
   * members anterior não manda.
   */
  presenterName?: string | null
  lessonCount?: number | null
}

/** Resposta da emissão: registro + config do bloco. */
export interface CertificateIssueView {
  certificate: CertificateView
  config: CertificateConfig
  readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
}
export interface CertificateExportView {
  certificate: CertificateView
  config: CertificateConfig | null
  readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
}
export interface OwnCertificateListView {
  certificates: CertificateView[]
  nextCursor: { issuedAt: string; id: string } | null
  legacyState: 'known' | 'classification_pending'
  readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
}

/** Estado do bloco certificado p/ a UI (emitir vs baixar). */
export interface StudyCertificateStateView {
  viewMode: 'study'
  certificateId: string | null
  eligible: boolean
  issued: boolean
  revoked: boolean
  serial: string | null
  issuedAt: string | null
  revokedAt: string | null
}
export type CertificateStateView =
  | StudyCertificateStateView
  | {
      viewMode: 'content_preview'
      config: CertificateBlock
    }

/** Validação pública do certificado (`/validar/:id`) — só dados não-sensíveis. */
export interface CertificateValidationView {
  valid: boolean
  revoked: boolean
  studentName: string | null
  courseTitle: string | null
  issuedAt: string | null
  revokedAt: string | null
  serial: string | null
  /** Carga horária em horas inteiras (30/11/2026; opcional: members anterior não manda). */
  workloadHours?: number | null
  /** Quem ministrou (assinatura de ministrante do bloco do certificado), se houver. */
  instructor?: { name: string; credentials: string[] } | null
}

/** Item de `GET /members/courses` → `{ courses: MyCourseView[] }`. */
export interface MyCourseView {
  accessReason?:
    | 'journey'
    | 'direct-purchase'
    | 'gift'
    | 'manual-grant'
    | 'retained'
    | 'staff'
    // Curso para pais aberto pela chave dos cursos Kids (14/11/2026).
    | 'parents'
  /** Stable curriculum identity for explicit policy requirements; labels/slugs may change. */
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  coverImageUrl: string | null
  /** Quem apresenta o curso (Mesa da família, lote 4); só nos cursos do adulto. Opcional: members antigo não manda. */
  presenterName?: string | null
  /** Dificuldade do curso — opcional p/ tolerar members antigo. */
  level?: CourseLevelSlug
  /** Eixo 2D/3D — opcional p/ tolerar members antigo (ausente ≙ `2d`). */
  track?: CourseTrack
  /** Marcos do aluno neste curso; ausente = members antigo (trate como nenhum). */
  milestones?: CourseMilestonesView
  access: AccessView
  progress: CourseProgress
  /** Atalho seguro do card: última aula acessada, ou a próxima liberada se a última travou. */
  continueLessonId: string | null
  /** Primeira ida ao ar (ISO). Ausente = members antigo; nula = sem data. */
  publishedAt?: string | null
  /** Faixa do curso (nula = sem faixa). Ausente = members antigo. */
  ageBand?: string | null
  /** "Para todas as idades". Ausente = members antigo. */
  allAges?: boolean
}

export interface LessonOutlineView {
  id: string
  slug: string
  title: string
  sortOrder: number
  estimatedMinutes: number | null
  completed: boolean
  /**
   * Trava sequencial (estilo Duolingo): `true` = aula ainda bloqueada porque uma
   * aula publicada anterior não foi concluída. `false` quando o curso tem a trava
   * desligada, para equipe interna, ou se a aula já foi concluída.
   */
  locked: boolean
}

/**
 * Baú de fim de unidade na trilha kids. `null` no curso adulto (não tem trilha).
 * O estado vem do SERVIDOR: derivar no cliente não sobrevive a um F5.
 */
export interface ModuleChestView {
  /** Todas as aulas publicadas da unidade concluídas: dá para abrir. */
  unlocked: boolean
  /** Já aberto (e pago). */
  claimed: boolean
  /** O prêmio, para a criança ver ANTES de abrir. */
  xp: number
  coins: number
}

export interface ModuleOutlineView {
  id: string
  title: string
  summary: string | null
  animation?: ModuleAnimation | null
  sortOrder: number
  lessons: LessonOutlineView[]
  chest: ModuleChestView | null
}

// ── Classificação do curso (estilo Udemy) ───────────────────────────────────
/** Chaves das perguntas fixas do passo opcional — espelham o members (domain/rating). */
export type CourseFeedbackQuestionKey =
  | 'importantInfo'
  | 'clearExplanations'
  | 'engagingInstructor'
  | 'enoughPractice'
  | 'meetsExpectations'
  | 'knowledgeable'

export type CourseFeedbackAnswer = 'yes' | 'no' | 'unsure'

export type CourseFeedbackAnswers = Partial<Record<CourseFeedbackQuestionKey, CourseFeedbackAnswer>>

/** Classificação que ESTE aluno deu ao curso (`PUT /members/courses/:slug/rating`). */
export interface CourseRatingView {
  /** 1–5 em passos de 0.5. */
  rating: number
  comment: string | null
  feedbackAnswers: CourseFeedbackAnswers | null
  createdAt: string
  updatedAt: string
}

/** `GET /members/courses/:slug` — detalhe com módulos/aulas (outline). */
export interface CourseDetailView {
  previousEdition?: true
  purchaseEntry?: string
  courseTools?: import('@sistemazero/core/course-tools').CourseToolView | null
  ratingState?: 'known' | 'classification_pending'
  accessReason?:
    | 'journey'
    | 'direct-purchase'
    | 'gift'
    | 'manual-grant'
    | 'retained'
    | 'staff'
    // Curso para pais aberto pela chave dos cursos Kids (14/11/2026).
    | 'parents'
  /** Stable catalog ID; optional while rolling out the Members upgrade. */
  id?: string
  /**
   * Jornada única: de onde vem o curso e o app de destino (o Members manda desde a revisão da A4;
   * opcional para tolerar o anterior). O Escola leva o curso à área certa (Jornada ou Formação).
   */
  origin?: import('@sistemazero/core/course/distribution').CourseOrigin | null
  destination?: import('@sistemazero/core/course/distribution').CourseDestination | null
  /** Permanent course milestones; independent of newly added lessons. */
  milestones?: CourseMilestonesView
  /** Published, unlocked lesson containing the course publication action. */
  showcaseLessonId?: string | null
  materialLessonIds?: string[]
  /** O curso tem certificado (o members manda desde o Explorador visual; opcional). */
  hasCertificate?: boolean
  /** "Você vai entregar" (o texto da autora; opcional para tolerar o members anterior). */
  deliverable?: string | null
  /** "Situações e mudanças" do curso usado como desafio (opcional para tolerar o anterior). */
  situations?: string[]
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  /** Quem apresenta o curso (Mesa da família, lote 4); só nos cursos do adulto. Opcional: members antigo não manda. */
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  /** Dificuldade do curso — opcional p/ tolerar members antigo. */
  level?: CourseLevelSlug
  /** Eixo 2D/3D — opcional p/ tolerar members antigo (ausente ≙ `2d`). */
  track?: CourseTrack
  access: AccessView
  progress: CourseProgressView
  /** Aula-alvo do "Continuar de onde parei" (última acessada > 1ª não concluída > 1ª). */
  continueLessonId: string | null
  /** Classificação deste aluno — `null` se ainda não classificou (mostra o link). */
  myRating: CourseRatingView | null
  /** URL da página de vendas (compartilhar); `null` → fallback FUNNEL_URL no server. */
  salesPageUrl: string | null
  modules: ModuleOutlineView[]
}

/** Resposta nativa: a prévia da equipe nunca é convertida em fatos de um aluno. */
export type StudyCourseDetailView = CourseDetailView & {
  viewMode: 'study'
  ratingState: 'known' | 'classification_pending'
  accessPeriod: { startsAt: string; endsAt: string | null } | null
  familyCatalogEndsAt?: string
}
export interface CourseContentPreviewView {
  courseTools?: import('@sistemazero/core/course-tools').CourseToolView
  viewMode: 'content_preview'
  id: string
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  audience: 'kids' | 'adult'
  access: AccessView
  progress: null
  myRating: null
  continueLessonId: null
  salesPageUrl: string | null
  modules: (Omit<ModuleOutlineView, 'chest' | 'lessons'> & {
    lessons: Omit<LessonOutlineView, 'completed' | 'locked'>[]
  })[]
}
export type NativeCourseDetailView = (StudyCourseDetailView | CourseContentPreviewView) & {
  forParents?: true
}
export interface CourseCollectionPreviewEntry {
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  presenterName?: string | null
  audience: 'kids' | 'adult'
  level: string
  track: string
  salesPageUrl: string | null
  createdAt: string
}
export type NativeCourseCollectionView =
  | { viewMode: 'study'; courses: MyCourseView[] }
  | { viewMode: 'content_preview'; courses: CourseCollectionPreviewEntry[] }
export interface CourseRatingStateView {
  rating: CourseRatingView | null
  legacyState: 'known' | 'classification_pending'
  classificationReasons: ('legacy_rating_unclassified' | 'reward_namespace_conflict')[]
}

// ── Blocos de aula (união discriminada por `kind` — espelha o members/admin) ─
export interface RichTextBlock {
  kind: 'rich_text'
  html?: string
  markdown?: string
  codeLanguageHints?: string[]
}
/** Poses que o balão de fala oferece (subconjunto do elenco do mascote). */
export type DialoguePose = 'speaking' | 'happy' | 'thinking' | 'celebrating'
/** Fala do mascote num balão, no lugar de contexto corrido. Texto SIMPLES. */
export interface DialogueBlock {
  kind: 'dialogue'
  pose?: DialoguePose
  text: string
  /**
   * A voz do Zappy: `texto falado → MP3`, gerado na autoria (core `voz.ts`). Mirror do members.
   * ⚠️ Sem ele o balão não ganha botão de ouvir — aqui NÃO há queda para a voz do sistema, que
   * seria outro personagem falando no lugar do Zappy.
   */
  vozes?: SceneVozes
  /** Pronúncia particular desta fala, presa ao texto que a criança vê. */
  zappySpeech?: ZappySpeechOverride
}
export interface VideoBlock {
  kind: 'video'
  provider: 'mux' | 'youtube' | 'vimeo' | 'file'
  src: string
  posterUrl?: string
  durationSeconds?: number
  captions?: { lang: string; url: string }[]
}
export interface ImageBlock {
  kind: 'image'
  url: string
  alt?: string
  caption?: string
}
export interface AudioBlock {
  kind: 'audio'
  url: string
  durationSeconds?: number
}
/**
 * Quiz member-facing: o GET da aula NÃO traz gabarito (`correctChoiceIds`/
 * `explanation` só chegam na RESPOSTA do submit — `QuizAttemptResultView`).
 */
export interface QuizQuestion {
  id: string
  predictionScene?:
    | 'garden-touch'
    | 'garden-count'
    | 'garden-repeat'
    | 'lighthouse-order'
    | 'lighthouse-memory'
    | 'lighthouse-door'
    | 'lighthouse-retest'
    | 'island-view'
    | 'island-position'
    | 'island-height'
    | 'island-retest'
    | 'moedas-poucas'
    | 'moedas-igual'
    | 'moedas-volta'
    | 'cabana-so-chave'
    | 'cabana-ou'
    | 'cabana-ordem'
    | 'ponte-a-tempo'
    | 'ponte-atrasado'
    | 'ponte-de-novo'
    | 'simbolos-ordem'
    | 'simbolos-fora'
    | 'simbolos-recomeca'
    | 'escudo-protege'
    | 'escudo-acabou'
    | 'escudo-renova'
    | 'escudo-sem-guarda'
    | 'triplo-juntos'
    | 'triplo-leque'
    | 'triplo-um'
    | 'triplo-grupos'
    | 'inimigo-meio'
    | 'inimigo-segue'
    | 'inimigo-acerta'
    | 'inimigo-limpeza'
    | 'chefao-um-tiro'
    | 'chefao-sem-retirada'
    | 'chefao-sem-guarda'
    | 'chefao-guarda'
    | 'arma-trancada'
    | 'arma-plasma'
    | 'arma-reinicio'
    | 'arma-placar'
    // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista única do core (`jeito/previsoes.ts`).
    | JeitoPredictionScene
    // ⭐ A Cena Viva (Explorador, 11/12/2026): o palco parado vem do `predictionStage`.
    | CenaVivaPredictionScene
  /** O palco da Cena Viva antes da previsão (só com a cena `cena-viva`). */
  predictionStage?: CenaVivaPredictionStage
  prompt: string
  choices: { id: string; label: string }[]
  /** Pronúncia da pergunta na voz do Zappy (a da explicação não vem no GET). */
  zappySpeech?: QuizQuestionSpeech
}
export interface QuizBlock {
  kind: 'quiz'
  questions: QuizQuestion[]
  /** Nota de corte que BLOQUEIA a conclusão da aula; `null` = quiz de fixação. */
  passingScore?: number | null
  /** A voz do Zappy das PERGUNTAS. A da explicação chega no submit (`explanationAudioUrl`). */
  vozes?: SceneVozes
}
/**
 * Interativo v3: HTML que roda SEMPRE em iframe sandbox 16:9 (largura total).
 * `embedType`/`src`/`height` são legado da autoria v2 (renderer ignora).
 */
export interface EmbedBlock {
  kind: 'embed'
  html?: string
  sandbox?: string
  /** @deprecated legado da autoria v2 */
  embedType?: string
  /** @deprecated legado da autoria v2 */
  src?: string
  /** @deprecated legado da autoria v2 */
  height?: number
}
/**
 * E-book member-facing: SEM `url` (a localização real do PDF nunca chega ao
 * browser) — o livro 3D busca o PDF pela rota autenticada do BFF, que aplica a
 * marca d'água do aluno.
 */
export interface EbookBlock {
  kind: 'ebook'
  title?: string
}
/**
 * Bloco Estúdio: renderiza o @sistemazero/studio pré-configurado pelo admin. A config
 * NÃO é segredo (o aluno precisa dela p/ montar o editor). `initialProject` é o snapshot
 * `Project` da lib. A entrega do aluno (mesmo JSON do "Exportar projeto") bloqueia a
 * conclusão da aula até ser enviada — `studioState` reflete se já enviou.
 */
export interface StudioBlock {
  pythonLevel?: 1 | 2 | 3
  gallery?: import('@sistemazero/core/learning').GalleryDeliveryConfig
  purpose?: 'experiment' | 'submission'
  kind: 'studio'
  initialProject: Project
  /**
   * Aceita a escala LEGADA de 3 níveis além da escada de 6: aulas salvas antes
   * da reforma 2D/3D vivem no jsonb para sempre; o `<StudioLesson>` normaliza
   * na fronteira (`resolveLearning`) — aqui só flui.
   */
  level?: AnyBlockLevel
  allowBlocks?: string[]
  allowCategories?: string[]
  allowedModes?: IDEMode[]
  allowLevelReveal?: boolean
  /**
   * Nome do projeto contínuo (cadeia). Quando presente, o editor carrega a última
   * entrega do aluno no bloco contínuo da aula anterior da mesma cadeia (carryover).
   */
  chain?: string
  /**
   * Vitrine (Mural): o admin liga `enabled` no bloco da ÚLTIMA aula do projeto. É o que
   * habilita o botão "Compartilhar" (publicar no Mural) no editor — SÓ na última aula. O
   * members manda o `content` inteiro ao aluno, então o flag já chega aqui (title/summary/
   * cover são autorais; no Compartilhar a criança escreve a própria descrição).
   */
  showcase?: {
    enabled: boolean
    title?: string
    summary?: string
    defaultCoverUrl?: string
  }
  /**
   * Vagas de arte que este jogo importa (29/10/2026): o desenho que a criança fez no bloco de
   * Pinta da vaga entra nos materiais do jogo (`add`) ou toma o lugar de uma imagem (`replace`).
   * A criança recebe só os nomes; o desenho vem de `GET …/art-slots`.
   */
  artSlots?: import('@sistemazero/core/learning').StudioArtSlotImport[]
}
/**
 * Bloco PINTA: o ateliê de desenho embarcado na aula, com o desenho JÁ criado pelo professor
 * (tipo e tamanho decididos por ele). Como no Estúdio, a config NÃO é segredo — é o que monta o
 * editor —, e a entrega bloqueia a conclusão da aula até ser enviada (`pintaState` reflete).
 *
 * ⚠️ `initialAsset` é o snapshot `PintaAsset` da lib, tratado aqui como JSON opaco: tipar o
 * formato interno (bitmaps RLE, formas vetoriais, camadas) puxaria o pacote inteiro para o bundle
 * do tipo. Quem sanea é o `<PintaLesson>`, na borda.
 */
export interface PintaBlock {
  gallery?: import('@sistemazero/core/learning').GalleryDeliveryConfig
  purpose?: 'experiment' | 'submission'
  kind: 'pinta'
  initialAsset: unknown
  /** Ferramentas liberadas pelo professor. Vazia/ausente = a caixa inteira. */
  allowTools?: string[]
  /** Nome do desenho contínuo (cadeia entre aulas). */
  chain?: string
  /** A vaga de arte que este desenho preenche (o jogo de um bloco de Estúdio o importa). */
  artSlot?: import('@sistemazero/core/learning').PintaArtSlot
  /** A Proposta da parte (Visionário, 18/12/2026). Ver `core/src/learning/lesson-brief.ts`. */
  brief?: import('@sistemazero/core/learning').LessonBrief
}
/**
 * Bloco MOLDA (29/11/2026): o Molda (modelagem 3D) embarcado na aula, espelho do bloco de Pinta.
 * Não há documento autorado: o professor escolhe só como começa (`start`), o nome do modelo, a
 * faixa de ferramentas e o teto de triângulos; o documento nasce no navegador da criança
 * (`createLessonSceneDocument`). A entrega bloqueia a conclusão da aula (`moldaState`).
 */
export type PensaBlock = import('@sistemazero/core/learning').PensaLessonBlock
export type MoldaBlock = import('@sistemazero/core/learning').MoldaLessonBlock
/** Conheça a aula (11/12/2026): a experiência guiada do ambiente da aula. Ver `core/learning/conheca.ts`. */
export type ConhecaBlock = import('@sistemazero/core/learning').ConhecaBlock
/**
 * "Em breve": a aula está EM PRODUÇÃO. Quando este bloco existe, o members devolve
 * SÓ ele (os demais blocos e os anexos nem saem do servidor) e recusa a conclusão
 * com `LESSON_COMING_SOON`. A equipe recebe a aula inteira. `message` sobrescreve o
 * recado padrão, que vive em cada renderizador (o tom do kids ≠ o do adulto).
 */
export interface ComingSoonBlock {
  kind: 'coming_soon'
  message?: string
}
/**
 * Um item da lista de materiais complementares (espelho do members).
 *
 * ⚠️⚠️ O item de ARQUIVO nunca traz a URL: ele aponta para um anexo da aula pelo id, e o
 * servidor preenche `label`/`fileType`/`sizeBytes` na projeção. O download é pela rota
 * autenticada de anexo, que é quem resolve a localização real e aplica a marca d'água.
 */
export type MaterialItem =
  | {
      id: string
      kind: 'file'
      attachmentId: string
      label?: string
      note?: string
      fileType?: string | null
      sizeBytes?: number | null
    }
  | { id: string; kind: 'image'; url: string; alt?: string; caption?: string }
  | { id: string; kind: 'text'; markdown: string }
  | { id: string; kind: 'link'; url: string; label: string; note?: string }
  | { id: string; kind: 'video'; url: string; label?: string }
/**
 * **Materiais complementares.** Um bloco como qualquer outro: mora numa seção e aparece no
 * ponto em que a autora o colocou. Nunca trava a conclusão.
 */
export interface MaterialsBlock {
  kind: 'materials'
  title?: string
  bookPreview?: boolean
  items: MaterialItem[]
}
export type { GiftBlock, PurchaseBlock } from '@sistemazero/core/commerce'

import type { GiftBlock, PurchaseBlock } from '@sistemazero/core/commerce'

export type LessonBlockContent =
  | RichTextBlock
  | DialogueBlock
  | VideoBlock
  | ImageBlock
  | AudioBlock
  | QuizBlock
  | EmbedBlock
  | EbookBlock
  | StudioBlock
  | PintaBlock
  | MoldaBlock
  | PensaBlock
  | ConhecaBlock
  | CertificateBlock
  | ComingSoonBlock
  | MaterialsBlock
  | GiftBlock
  | PurchaseBlock

/** Estado das tentativas do aluno num bloco de quiz (vem no GET da aula). */
export interface QuizStateView {
  lastScore: number | null
  passed: boolean
  attemptsCount: number
  /** ISO; não-nulo só durante o cooldown de retry após reprovar. */
  retryAvailableAt: string | null
}

/** Estado da entrega do aluno num bloco de estúdio (vem no GET da aula). */
export interface StudioStateView {
  submitted: boolean
  /** ISO da última entrega; `null` se ainda não enviou. */
  submittedAt: string | null
  /**
   * O professor já conferiu ESTA entrega. Reenviar volta para `false` (a versão
   * nova ainda não foi olhada). Não tem relação com a nota: é o professor
   * dizendo que viu.
   */
  reviewed?: boolean
  /**
   * Impressão digital do conteúdo ENVIADO ("envio em dia", 10/10/2026). O bloco compara com a
   * do projeto de agora para avisar que ele mudou depois do envio. `null`/ausente = sem conferência.
   */
  contentFingerprint?: string | null
}

/**
 * Entrega do bloco de PINTA. MESMA forma do `StudioStateView` (as duas moram na mesma tabela),
 * em campo próprio na view do bloco — o front escolhe o renderizador pelo `kind`, não por qual
 * estado veio preenchido. `lastScore`/`passed` não se aplicam: não há correção de desenho.
 */
export type PintaStateView = StudioStateView

/** `POST /members/lessons/:lessonId/blocks/:blockId/pinta-submission`. */
export interface PintaSubmissionResultView {
  submittedAt: string
}

/** `GET` do mesmo path: o desenho que a criança já enviou. `null` = nunca enviou. */
export interface OwnPintaSubmissionView {
  asset: unknown | null
  /** Signed only after the containing submission/chain has been authorized. */
  document?: {
    snapshot: import('@sistemazero/core/learning').PintaLessonDelivery
    downloadUrl: string
  }
}

/** Entrega do bloco de MOLDA: a mesma forma do Estúdio e do Pinta, em campo próprio. */
export type PensaStateView = StudioStateView
export type MoldaStateView = StudioStateView

/** `POST /members/lessons/:lessonId/blocks/:blockId/molda-submission`. */
export interface MoldaSubmissionResultView {
  submittedAt: string
}

/** `GET` do mesmo path: o modelo (`sceneToJson`) que a criança já enviou. `null` = nunca enviou. */
export interface OwnMoldaSubmissionView {
  scene: unknown | null
}

/** Uma vaga que o bloco de Estúdio importa, com o desenho que a criança entregou para ela. */
export interface ArtSlotView {
  /** Signed only after the containing lesson and source submission have been authorized. */
  document?: import('@sistemazero/core/learning').PintaLessonDeliveryReadView['document']
  name: string
  mode: import('@sistemazero/core/learning').ArtSlotImportMode
  /** A imagem do jogo que o desenho substitui (o `replaces` da vaga no bloco de Pinta). */
  replaces: string | null
  /**
   * A última entrega do perfil; `null` sem nada. `image`: o `PintaAsset` (formato de arquivo).
   * `model3d`: o documento do Molda (`sceneToJson`); o GLB nasce no navegador.
   */
  asset: unknown | null
  /** O que preenche a vaga (29/11/2026). Ausente (members antigo) = imagem do Pinta. */
  assetKind?: import('@sistemazero/core/learning').ArtSlotAssetKind | null
  /**
   * Revisão do C2b (tablet da escola): a entrega existe, mas o BFF não conseguiu abrir a cópia.
   * Vem com `asset: null`; a vaga fica vazia com o aviso, e as outras abrem.
   */
  unavailable?: true
}

export interface ArtSlotsView {
  slots: ArtSlotView[]
}

// ── "Guardado na sua conta": criações do Estúdio Completo e do Pinta (18/08/2026) ──
/** `lesson-*` = o rascunho do Estúdio/Pinta DENTRO da aula (um item por bloco, 10/10/2026). */
export type CreationToolView =
  | 'studio'
  | 'pinta'
  | 'molda'
  | 'sonora'
  | 'lesson-studio'
  | 'lesson-pinta'
  | 'lesson-molda'
  | 'lesson-pensa'

/** Uma linha do índice `GET /members/creations/:tool` (sem o blob). */
export interface CreationSummaryView {
  /** Ausente nas respostas de servidores anteriores ao guard de formato. */
  formatVersion?: number
  tool: CreationToolView
  itemId: string
  name: string
  kind: string
  /** ISO — `updatedAt` do item no relógio do editor (a régua de "quem é mais novo"). */
  itemUpdatedAt: string
  revision: number
  bytes: number
  thumb: string | null
  syncedAt: string
  /** ISO presente apenas para uma lápide de exclusão. */
  deletedAt?: string | null
  /** Impressão digital do conteúdo da revisão corrente (rascunhos da aula). */
  contentFingerprint?: string | null
}

export interface CreationTombstoneView {
  itemId: string
  revision: number
  deletedAt: string
}

export type CreationIndexView = CreationSummaryView | CreationTombstoneView

/** Uma PARTE (asset do Estúdio endereçado por conteúdo) a assinar/baixar. */
export interface CreationPartTicketView {
  hash: string
  bytes: number
  storageKey: string
}

/** `POST /members/creations/:tool/:itemId/upload` — a reserva que o BFF assina (+ as partes FALTANTES). */
export interface CreationUploadTicketView {
  pintaLessonStorage?: 'pinta-lesson-sealed-v1'
  inventoryFloor?: number
  maxReadFormatVersion?: number
  revision: number
  /** Missing only from old servers; confirms legacy format 1, never a newer format. */
  formatVersion?: number
  storageKey: string
  bytes: number
  parts: CreationPartTicketView[]
}

/**
 * `POST /members/creations/:tool/:itemId/commit` — o resumo promovido + o que a revisão nova
 * soltou no R2 (o BFF apaga, best-effort). `previousStorageKey` fica por compat;
 * `releasedStorageKeys` é o conjunto completo (blob anterior + partes não referenciadas).
 */
export interface CreationCommitResultView {
  item: CreationSummaryView
  /** Chave da revisão ANTERIOR no R2 (o BFF apaga, best-effort). `null` = primeira/idempotente. */
  previousStorageKey: string | null
  releasedStorageKeys?: string[]
}

/** `DELETE /members/creations/:tool/:itemId` — lixeira lógica; `storageKeys` = tudo o que soltou (o BFF apaga). */
export interface CreationDeleteResultView {
  deleted: boolean
  storageKey: string | null
  storageKeys?: string[]
  /** Revisão autoritativa no servidor (0 quando o item nunca existiu). */
  revision: number
}

/** `GET /members/creations/:tool/:itemId/download` — onde está o blob corrente (+ partes). */
export interface CreationDownloadTicketView {
  pintaLessonStorage?: unknown
  storageKey: string
  revision: number
  bytes: number
  summary: CreationSummaryView
  parts?: CreationPartTicketView[]
  studioSealReceipt?: StudioSealedReceipt
  /** Virada, lote V6: a fonte do sujeito, só fora do `legacy` (`migrating` ou `canonical_subject`). */
  creationSource?: 'migrating' | 'canonical_subject'
}

/** `POST /members/lessons/:lessonId/blocks/:blockId/studio-submission`. */
export interface StudioSubmissionResultView {
  submittedAt: string
  gamification?: GamificationDelta | null
}

/** Correção por questão — devolvida SÓ pelo submit do quiz. */
export interface QuizQuestionResultView {
  questionId: string
  correct: boolean
  correctChoiceIds: string[]
  explanation: string | null
  /** A explicação na voz do Zappy, quando a autoria a gerou. */
  explanationAudioUrl?: string
}

// ── Gamificação (XP/streak/badges — vitrine v1 = community-kids) ────────────
/** Catálogo v1 de badges (mirror de members `domain/gamification/badges.ts`). */
export type BadgeSlug =
  | 'first-lesson'
  // 1º jogo publicado no Mural (07/2026, lote troféus).
  | 'first-showcase'
  // Um jogo SEU foi jogado 10×/100× no /jogar público (retenção pós-cursos 07/2026).
  | 'plays-10'
  | 'plays-100'
  | 'streak-7'
  | 'streak-30'
  | 'streak-60'
  | 'streak-180'
  | 'streak-365'
  | 'course-complete'
  | 'course-complete-2'
  | 'course-complete-3'
  | 'quiz-perfect'
  | 'quiz-perfect-10'
  | 'quiz-perfect-30'
  // Maestria (06/2026): projetos do Estúdio + poupador de moedas.
  | 'studio-first'
  | 'studio-master-3'
  | 'studio-master-10'
  | 'coins-saver-300'
  | 'coins-saver-1000'
  // Pensa (07/2026): planejamento guiado — 1ª Carta da Ideia + lançamentos de versão.
  | 'pensa-first-idea'
  | 'pensa-first-launch'
  | 'pensa-creator-3'
  // Desafio do mês (07/2026, Fase 5): 1ª e 3ª participações (ledger `challenge_entry`).
  | 'challenge-first'
  | 'challenge-3'
  // Clube dos Criadores (07/2026): 1ª conversa aprovada (ledger `clube_thread`).
  | 'clube-primeiro-post'
  // Full review 24/07: remix, decoração, estilo e apoio aos colegas.
  | 'remix-first'
  | 'room-decorator-5'
  | 'avatar-style-5'
  | 'mural-commenter-10'
  // Cursos ao vivo (14/10/2026): 1º encontro recebido e "Oficina completa" (com troféu).
  | 'live-first-encounter'
  | 'live-course-complete'
  // Trilhas por faixa (G2): trilhas completas e "Foi além" (itens feitos como desafio).
  | 'track-complete'
  | 'track-complete-3'
  | 'went-beyond'
  | 'went-beyond-3'
  | 'went-beyond-10'

/**
 * Delta de UMA ação (complete/quiz aprovado) — vem NA resposta da ação (a UI
 * celebra sem round-trip). `null` = award falhou no members (fail-open) ou
 * resposta de um members antigo sem o campo.
 */
export interface GamificationDelta {
  /** XP desta ação (0 = já premiado antes — ledger idempotente). */
  xpAwarded: number
  totalXp: number
  streak: { current: number; best: number; extended: boolean }
  /** `slug` largo de propósito (forward-compat) — a UI ignora slug desconhecido. */
  badgesUnlocked: { slug: string; unlockedAt: string }[]
  /** `true` quando ESTA ação fechou a unidade (baú já incluído no xpAwarded). */
  unitCompleted: boolean
  /** Moedas Zappy ganhas nesta ação (já com teto diário). `?? 0` p/ members antigo. */
  coinsAwarded?: number
  /** Saldo da carteira Zappy após a ação. */
  coinBalance?: number
  /** `true` quando o teto diário cortou parte do ganho (feedback gentil). */
  coinsCapped?: boolean
}

/** Rosto + aura de um autor do fórum kids (`GET /members/avatars` em lote). */
export interface ProfileAvatarView {
  /** Foto do avatar 3D (`null` = boneco padrão). */
  photoUrl: string | null
  /** Trilhas por faixa (G1b): a divisão da liga da semana, a cor da aura (o posto saiu no lote FK). */
  division?: string | null
}

/** Resposta de `GET /members/avatars` — mapa profileId → avatar e divisão. */
export interface AvatarsBatchView {
  avatars: Record<string, ProfileAvatarView>
}

/**
 * Retorno da moderação para quem aprende (Famílias e Escolas, lote 7): as próprias denúncias com o
 * desfecho e as próprias publicações tiradas do ar, com o motivo e o pedido de revisão.
 */
export interface HubMyModerationView {
  unseen: number
  /** Situação genérica do serviço: não revela existência de relato por perfil. */
  reportsState: 'protected_hold'
  reports: []
  removed: Array<{
    targetType: 'thread' | 'comment'
    targetId: string
    status: 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'
    excerpt: string
    /** Post de jogo do Mural: qual jogo é e a capa dele. Ausente na mensagem e no hub de antes. */
    jogo?: { playId: string; capa: string | null }
    reason: string | null
    moderatedAt: string
    canAppeal: boolean
    /**
     * Quem tirou do ar (lote 17): `equipe` ou o tipo da instituição dona do mural. Ausente com o
     * hub de antes (a tela mostra o texto de sempre).
     */
    removedBy?: import('@sistemazero/core/institutions').WallRemovedBy
    appeal: {
      status: 'open' | 'accepted' | 'denied'
      createdAt: string
      resolvedAt: string | null
      note: string | null
    } | null
  }>
}

/** Item leve de `GET /hub/my-threads` — sino "novas respostas nas suas conversas". */
export interface HubMyThreadView {
  id: string
  title: string
  slug: string
  channelId: string
  commentCount: number
  lastActivityAt: string
  /** Jogo do Mural referenciado pela conversa (`/jogar/<id>`), se houver. */
  playId: string | null
  /** A capa, só nos posts do Mural da própria pessoa. Ausente com o hub de antes. */
  coverImageUrl?: string | null
}

/** O jogo do Mural citado numa conversa do Clube, enquanto ele estiver no ar. */
export interface HubJogoCitado {
  playId: string
  titulo: string
  capa: string | null
}

/** `GET /members/gamification/me` — widgets (sidebar/home) e vitrine do perfil. */
export interface GamificationMeView {
  /** Trilhas por faixa (T4): a faixa efetiva de quem está na sessão. */
  platform?: import('@sistemazero/core/kids-platform').KidsPlatformContext
  ageBand?: import('@sistemazero/core/age-bands').LearnerAgeBandView
  /**
   * Trilhas por faixa (T8): as ferramentas de criação de quem está na sessão (a faixa somada ao que
   * já ganhou; a equipe e o adulto, o Realizador). Leia por `learnerTools` (`lib/learner-tools.ts`).
   */
  tools?: import('@sistemazero/core/creator-tools').LearnerToolsView
  /**
   * Trilhas por faixa (G2): a última faixa nova da criança (com o presente quando veio do
   * aniversário); `null` sem faixa nova. A tela celebra uma vez. Só no Kids.
   */
  bandCelebration?: import('@sistemazero/core/age-bands').BandCelebrationView | null
  /** Trilhas por faixa (G2): os prêmios de trilha dos últimos dias, para celebrar uma vez. */
  trackRewards?: import('@sistemazero/core/age-bands').TrackRewardView[]
  /**
   * Proteção do menor (07/12/2026): o ranking aparece quando os pais não escolheram? O members manda
   * pronto, pela faixa da IDADE (desligado na Faísca e sem idade conhecida), nunca pela faixa da
   * turma: a tela não deduz da `ageBand`. Só no Kids.
   */
  rankingDefault?: boolean
  /** Chaves dos pais do perfil (Kids, fora da equipe; Famílias e Escolas, lote 2). */
  parentControls?: import('@sistemazero/core/parent-controls').ParentControls
  /** E6: a regra do Zappy da escola (só a criança com vaga numa escola). A escola só desliga. */
  schoolControls?: import('@sistemazero/core/institutions').SchoolAiChatControl
  xp: number
  /** Revisão curta das ferramentas conquistadas; presente na vitrine kids. */
  studioUnlockRevision?: string
  /**
   * Carteira Zappy Coins (saldo gastável). Opcional p/ tolerar members antigo.
   * `unlimited` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞.
   */
  coins?: { balance: number; unlimited?: boolean }
  streak: {
    /** Streak de exibição: 0 quando quebrado. */
    current: number
    best: number
    /** Já houve atividade com XP hoje (dia civil de São Paulo). */
    activeToday: boolean
    /** Protetores de sequência disponíveis (opcional p/ tolerar members antigo). */
    freezesAvailable?: number
    /** Hoje está em férias (sequência pausada sem culpa). */
    onVacation?: boolean
    /** Fim das férias quando `onVacation` (data civil SP). */
    vacationUntil?: string | null
    /** Segunda a domingo da semana atual: `true` onde houve atividade com XP (Kids). */
    weekDays?: boolean[]
    /** O XP ganho hoje, dia civil de São Paulo (Kids): a meta do dia do Inventor. */
    xpToday?: number
  }
  /** Catálogo COMPLETO na ordem do members — bloqueada tem `unlockedAt: null`. */
  badges: { slug: string; unlockedAt: string | null }[]
  /**
   * Colocação no ranking de XP da VITRINE do app (rankings adult/kids são
   * separados). Presente só quando pedido com `withRanking` (página de perfil).
   */
  ranking?: { position: number; totalStudents: number }
  /**
   * Pediu o ranking e a posição nunca virá: a conta só tem a instituição e/ou o plano pelo código
   * (Famílias e Escolas, lote 12). A tela diz que o ranking geral não faz parte deste espaço.
   */
  rankingNotInPlan?: boolean
  rankingUnavailable?: boolean
}

/** Linha pública/redigida do ranking geral acumulado. */
export interface RankingEntryView {
  position: number
  xp: number
  isMe: boolean
  firstName: string | null
  photoUrl: string | null
  /** Presente somente quando o perfil kids é público por opt-in dos pais. */
  profileId?: string
  /** Trilhas por faixa (G1): a divisão da liga da semana (a cor em volta do avatar). */
  division?: string | null
}

export interface RankingLeaderboardView {
  audience?: 'adult'
  /** Trilhas por faixa (G1): a faixa do ranking e o mês (`m:YYYY-MM`). */
  band?: import('@sistemazero/core/age-bands').AgeBand | null
  monthKey?: string
  items: RankingEntryView[]
  total: number
  limit: number
  nextCursor: string | null
  /** Própria linha, mesmo quando ela não faz parte da página atual. */
  me: RankingEntryView | null
}

// ── Missões + proteção de sequência — espelham as views do members ──────────
export interface MissionView {
  slug: string
  cadence: 'daily' | 'weekly' | 'monthly'
  goalType: string
  target: number
  progress: number
  completed: boolean
  claimed: boolean
  rewardXp: number
  rewardCoins: number
  periodKey: string
}
export interface MissionsMeView {
  audience?: 'adult'
  daily: MissionView[]
  weekly: MissionView[]
  monthly: MissionView[]
}
/**
 * Paleta do Estúdio livre conquistada pelo CURRÍCULO (08/2026) — mirror do
 * `StudioUnlocksView` do members. É a UNIÃO dos blocos declarados pelos cursos que a
 * criança concluiu E publicou no Mural. Vazio = nenhum curso liberou nada ainda, e o
 * Estúdio livre fica trancado com o recado de concluir um curso (`StudioTier.hasPalette`).
 */
export interface StudioUnlocksView {
  blocks: string[]
}

/** Desafio do MÊS (game jam kids) — mirror do `ChallengeMeView` do members. */
export interface ChallengeMeView {
  audience?: 'adult'
  challenge: {
    /** `m:YYYY-MM` (mês civil SP) — a MESMA chave que o hub valida no publish. */
    key: string
    slug: string
    emoji: string
    title: string
    description: string
  }
  /** O perfil já publicou no desafio deste mês. */
  entered: boolean
}
export interface MissionClaimResult {
  claimed: boolean
  xpAwarded: number
  coinsAwarded: number
  coinBalance: number
}
export interface VacationResult {
  vacationFrom: string | null
  vacationTo: string | null
}

// ── Liga semanal — espelha as views do members ──────────────────────────────
// Na vitrine KIDS cada linha ganha rosto+divisão+1º nome do colega (mesma decisão do
// Clube/Mural); `profileId` só p/ perfil PÚBLICO (opt-in) → link p/ `/crianca/[id]`.
export interface LeagueEntryView {
  position: number
  weeklyXp: number
  isMe: boolean
  /** Foto do avatar 3D (`null`/ausente → boneco padrão). */
  photoUrl?: string | null
  /** 1º nome do colega (só a vitrine kids revela; ausente → "Colega"). */
  firstName?: string | null
  /** id do perfil — SÓ quando público (opt-in) → link p/ `/crianca/[id]`. */
  profileId?: string
  /** Trilhas por faixa (G1): a divisão da liga da semana (a cor em volta do avatar). */
  division?: string | null
}
export interface LeagueMeView {
  audience?: 'adult'
  /** Trilhas por faixa (G1): a faixa da liga. */
  band?: import('@sistemazero/core/age-bands').AgeBand | null
  tier: string
  weekKey: string
  promotionCount: number
  relegationCount: number
  entries: LeagueEntryView[]
  myPosition: number
}

// ── Avatar (pack Cute Characters) — espelha as views do members ─────────────────
/**
 * O catálogo, as regras e os preços são o `@sistemazero/core/avatar` (a tela lê direto); a view
 * traz só o que é da pessoa.
 */
export type AvatarFilterView = 'girl' | 'boy' | 'all'

/** O que se grava (`PUT /members/avatar`): encaixe → peça, e o filtro escolhido. */
export interface AvatarConfigInput {
  slots: Record<string, string>
  filter?: AvatarFilterView
}

/** `GET /members/avatar`. */
export interface AvatarStateView {
  style: string
  /** Encaixe → peça (com as orelhas da cor do corpo). */
  equipped: Record<string, string>
  /** `null` = ainda não escolheu (a tela pergunta). */
  filter: AvatarFilterView | null
  /** A própria pessoa já gravou uma escolha (o sorteado nasce `false`). */
  customized: boolean
  /** Peças pagas e da festa, e conjuntos de fantasia (as grátis são de todos). */
  owned: string[]
  /** Foto (snapshot) atual do avatar — `null` se ainda não há. */
  photoUrl: string | null
  /** O enquadramento da última escolha na Cabine de fotos (`null`/ausente = nunca escolheu). */
  photoFraming?: 'face' | 'body' | null
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  balanceUnlimited?: boolean
}

/** Resposta da compra de peça ou de fantasia (`POST /members/avatar/parts/:id/buy`). */
export interface AvatarPurchaseResult {
  alreadyOwned: boolean
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  unlimited?: boolean
}

/** Resposta de salvar o avatar (`PUT /members/avatar`). */
export interface AvatarEquipResult {
  equipped: Record<string, string>
  style: string
  filter: AvatarFilterView | null
}

/** Resposta de salvar a foto/snapshot (`POST /api/members/avatar/snapshot`). */
export interface AvatarSnapshotResult {
  url: string
}

// ── Quarto virtual ──────────────────────────────────────────────────────────
export interface RoomPlacedItem {
  itemId: string
  x: number
  y: number
  /** Rotação em quartos de volta (0=0°, 1=90°, 2=180°, 3=270°). Ausente = 0. Só item de chão. */
  rot?: 0 | 1 | 2 | 3
  /** Item de PAREDE: em qual parede (x=horizontal, y=altura). Ausente = item de chão. */
  wall?: 'left' | 'right'
  /** EM CIMA de uma superfície (24/07): itemId do pai posicionado. O members valida. */
  on?: string
  /** Nicho da superfície do pai (0-based). Presente sempre que `on` está. */
  slot?: number
}
/** Cor de cada parede do recorte em "L" (hex da paleta). Lado ausente = default do tema. */
export interface RoomWallColors {
  left?: string
  right?: string
}
/** Estado montado do quarto (tema + itens + pet + paredes/piso/luz). Serializável. */
export interface RoomStateView {
  /** O quarto é um cômodo do documento canônico Morada. */
  house?: import('@sistemazero/core/morada').MoradaHouse
  theme: string
  placedItems: RoomPlacedItem[]
  pet: string | null
  wallColors?: RoomWallColors
  floor?: string
  lighting?: string
}
/**
 * Item/tema do catálogo do quarto (lojinha/editor). `category` largo (forward-compat).
 * `tier: 'trophy'` (07/2026) = NÃO-comprável, GANHO por conquista (badge mapeada).
 */
export interface RoomItemView {
  id: string
  category: string
  tier: 'free' | 'coins' | 'trophy'
  price: number
  owned: boolean
  locked: boolean
}
export interface RoomThemeView {
  id: string
  tier: 'free' | 'coins'
  price: number
  owned: boolean
  locked: boolean
}
/** `GET /members/room` — quarto montado + catálogo + saldo. */
export interface RoomEditorView {
  state: RoomStateView
  items: RoomItemView[]
  themes: RoomThemeView[]
  /** Pisos e presets de iluminação/clima (mesmo shape de tema). */
  floors: RoomThemeView[]
  lightings: RoomThemeView[]
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  balanceUnlimited?: boolean
}
export interface RoomBuyResult {
  alreadyOwned: boolean
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  unlimited?: boolean
}

/** Identidade pública de um perfil (auth S2S) — só nome + flag (nunca PII). */
export interface PublicProfileIdentity {
  name: string
  publicProfileEnabled: boolean
}

/** Dado de jogo do perfil público (members) — sem identidade. */
export interface PublicProfileGameView {
  audience?: 'adult'
  displayName?: string
  profileId: string
  xp: number
  ranking: { position: number; totalStudents: number } | null
  /** SÓ as conquistas que a criança tem (não o catálogo). */
  badges: { slug: string; unlockedAt: string }[]
  avatar: { style: string; slots: Record<string, string> }
  /** Foto (snapshot) do avatar 3D — mostrada no card público; `null` se nunca tirou. */
  avatarPhotoUrl?: string | null
  /** Quarto virtual (modo visualização) — `null` se a criança nunca montou. */
  room: RoomStateView | null
  /**
   * Jogos publicados no Mural (mais recentes primeiro) — vitrine do perfil público.
   * `[]`/ausente quando não há jogos OU o hub está indisponível (best-effort). Os
   * jogos já são públicos na página `/jogar`. Opcional p/ tolerar members antigo.
   */
  games?: PublicProfileGameItem[]
}

/** Um jogo publicado no Mural, exibido no perfil público kids. */
export interface PublicProfileGameItem {
  title: string
  /** Link público de jogar (`/jogar/<playId>`); `null` em snapshot legado sem play. */
  playId: string | null
  /** Capa pública do jogo; `null` se não houver. */
  coverUrl: string | null
  publishedAt: string
}

/** Perfil público COMPLETO (BFF junta nome do auth + dado de jogo do members). */
export interface PublicProfileDTO extends PublicProfileGameView {
  name: string
}

/** "Esta semana" de um filho (semana civil SP corrente, parcial) — Fase 5. */
export interface ChildWeekStatsView {
  xpEarned: number
  lessonsCompleted: number
  quizzesPassed: number
  badgesUnlocked: number
  projectsSubmitted: number
  /** Entregas de atividades (Estúdio ou Pinta); ausente com members antigo. */
  submissionsSubmitted?: number
}

/** Jogo publicado no Mural na semana (o cartão QR usa `playId`). */
export interface ChildWeekGameView {
  title: string
  playId: string | null
  publishedAt: string
}

/** Resumo de progresso de UM filho (perfil) — espelha a view do members. */
export interface ChildStatsView {
  learningTopics?: import('@sistemazero/core/learning').LearningTopicSummary[]
  profileId: string
  xp: number
  streak: { current: number; best: number }
  badgesCount: number
  coursesInProgress: number
  coursesCompleted: number
  /** @deprecated Alias de compatibilidade; use `submissionsCount`. */
  projectsCount: number
  /** Entregas de atividades (Estúdio ou Pinta); ausente com members antigo. */
  submissionsCount?: number
  /** Colocação no ranking da vitrine (null = conta sem matrícula). */
  rankingPosition: number | null
  /** "Esta semana" (opcional p/ tolerar members antigo). */
  week?: ChildWeekStatsView
  /** Jogos publicados no Mural na semana (`null` = hub indisponível, degrada). */
  games?: ChildWeekGameView[] | null
  /**
   * Mapa de habilidades da semana e do mês (Famílias e Escolas, lote 6). Ausente com members antigo;
   * `null` = a leitura falhou (o bloco some).
   */
  skills?: import('@sistemazero/core/skills').ChildSkillsView | null
}

/** Preferência do report semanal dos pais (opt-out por CONTA). */
export interface ParentReportPrefsView {
  disabled: boolean
  /** Próximo envio do resumo (ISO); `null` desligado ou sem envio no ambiente. Ausente com members antigo. */
  nextSendAt?: string | null
}

/**
 * Embaixador do presente (auto-cadastro na área dos pais do Kids e em Meu perfil do adulto) —
 * mirror do `GET/POST /referrals/me/ambassador` do @sistemazero/referrals.
 */
export interface AmbassadorEnrollmentView {
  enrolled: boolean
  ambassador?: {
    code: string | null
    status: string
    /** Página do embaixador (capability-URL absoluta do funil). */
    pageUrl: string
    /**
     * Link do presente Kids (`/bolsa/<code>` no funil). Fica por compatibilidade: é o mesmo que
     * `shareUrls.kids`, e um referrals anterior a 20/10/2026 só manda este.
     */
    shareUrl: string | null
    /**
     * Um link por público (20/10/2026): `kids` para uma família, `adult` para um adulto.
     * Ausente em respostas antigas: aí só existe o `shareUrl` (Kids).
     */
    shareUrls?: AmbassadorShareUrls
    pixKeySet: boolean
  }
  stats?: { redemptionsCompleted: number; invitesSent: number }
  bonus?: {
    pendingCount?: number
    eligibleCount?: number
    paidCount?: number
    /** Valor VIGENTE do bônus (env do referrals) — a copy do app NUNCA o hardcoda. */
    amountCents?: number
    annualAmountCents?: number
    windowDays?: number
  }
  /** SÓ no POST: true = cadastro novo (o e-mail do link SAIU); false = retomada. */
  created?: boolean
  /**
   * SÓ no POST: já existe embaixador com este e-mail e a plataforma não
   * verifica e-mail, então o vínculo NÃO é feito — o magic-link vai para a
   * caixa do dono. `linkEmailSent` diz se o envio saiu.
   */
  emailPending?: boolean
  linkEmailSent?: boolean
}

/**
 * Resultado do consumo de 1 crédito de IA da CONTA (mirror do members).
 * `allowed:false` + `scope` = teto diário/mensal atingido (recusa é domínio, não
 * erro); `unlimited` = equipe (nunca recusada, uso gravado só p/ telemetria).
 */
/** Mirror do `AiCreditsView` do members (e do `@sistemazero/core/ai-credits`). */
export interface AiCreditsView {
  studioSource?: 'platform' | 'openrouter'
  dayLimit: number
  dayRemaining: number
  monthLimit: number
  monthRemaining: number
  /** Data civil SP em que o mês vira (`YYYY-MM-DD`). */
  monthRenewsOn: string
  unlimited?: boolean
}

export interface AiUsageConsumeView {
  allowed: boolean
  /**
   * `parent` = os pais desligaram a conversa com o Zappy para este perfil; `school` = a regra do
   * Zappy da escola (E6), com a frase em `message`.
   */
  scope?: 'day' | 'month' | 'parent' | 'school'
  /** E6: a frase da recusa da escola (o motivo: o ano, a aula ou a turma). */
  message?: string
  usedDay: number
  usedMonth: number
  unlimited?: boolean
  /** OPCIONAL de propósito: members antigo (skew de deploy) não manda. */
  credits?: AiCreditsView
}

export interface ZappyStoredResponseView {
  programmingLanguage?: 'javascript' | 'python'
  intent?: import('@sistemazero/core/studio').StudioTutorIntent
  kind?: 'classic' | 'pro'
  fileReferences?: import('@sistemazero/core/studio').StudioTutorFileReference[]
  sourceRevision?: number
  id: string
  text: string
  scope:
    | 'block'
    | 'mechanic'
    | 'error'
    | 'concept'
    | 'lesson'
    | 'needs-context'
    | 'redirect-pensa'
    | 'redirect-pinta'
    | 'unsupported'
    | 'project-review'
    | 'quota'
  blockReferences: Array<{
    blockId?: string
    blockType: string
    name: string
    category: string
    subcategory?: string
    area: string
  }>
  lessonReferences?: Array<{
    courseId: string
    courseSlug?: string
    lessonId: string
    title: string
  }>
  /** Tutoriais do "Como fazer" citados: o painel mostra "Passo a passo: …" e abre `/como-fazer/<slug>`. */
  helpReferences?: Array<{ slug: string; title: string }>
  /** Continuações prováveis da criança (chips que preenchem o campo, ≤3). */
  suggestions?: string[]
  createdAt: string
}

export interface ZappyHistoryMessageView {
  id: string
  role: 'user' | 'assistant'
  text: string
  createdAt: string
  response?: ZappyStoredResponseView
}

export interface ZappyHistoryPageView {
  messages: ZappyHistoryMessageView[]
  nextCursor: string | null
}

export interface ZappyLessonKnowledgeHitView {
  kind?: 'lesson'
  courseId: string
  courseSlug: string
  courseTitle: string
  lessonId: string
  lessonTitle: string
  sourceType: 'video-vtt' | 'rich-text' | 'student-notebook'
  content: string
}

/** Um tutorial publicado do "Como fazer" que casou com a pergunta (sem curso, sem gate). */
export interface ZappyHelpKnowledgeHitView {
  kind: 'help-tutorial'
  slug: string
  title: string
  collectionTitle: string
  content: string
}

export type ZappyKnowledgeHitView = ZappyLessonKnowledgeHitView | ZappyHelpKnowledgeHitView

export function isZappyHelpHit(hit: ZappyKnowledgeHitView): hit is ZappyHelpKnowledgeHitView {
  return hit.kind === 'help-tutorial'
}

export function isZappyLessonHit(hit: ZappyKnowledgeHitView): hit is ZappyLessonKnowledgeHitView {
  return hit.kind !== 'help-tutorial'
}

/** Card do filho na área dos pais: stats do members + identidade do perfil (auth). */
export interface ChildDashboardView extends ChildStatsView {
  name: string
  avatarUrl: string | null
}

/** Dica de vitrine (Mural): a aula concluída é ponto de auto-publicação. */
export interface LessonCompleteShowcaseHint {
  /** Bloco de estúdio a publicar (o BFF re-busca o conteúdo autoritativo). */
  blockId: string
  /** Título do projeto (preview do botão "Publicar no Mural"). */
  title: string
}

/** `POST /members/lessons/:lessonId/complete` — progresso + delta de gamificação. */
export interface LessonCompleteResult extends CourseProgressView {
  releasedTools?: string[]
  gamification: GamificationDelta | null
  /** Aula é ponto de vitrine (bloco de estúdio com `showcase.enabled`); `null` se não. */
  showcase: LessonCompleteShowcaseHint | null
}

/** `POST /members/lessons/:lessonId/blocks/:blockId/quiz-attempts`. */
export interface QuizAttemptResultView {
  score: number
  passed: boolean
  passingScore: number
  attemptsCount: number
  retryAvailableAt: string | null
  questions: QuizQuestionResultView[]
  /** Delta de XP/streak — só quando APROVADO (`null` reprovado/award falhou). */
  gamification?: GamificationDelta | null
}

/** Bloco como chega da API (`content` é `unknown` na borda — narrowing por `kind`). */
export interface LessonBlockView {
  blockRevision?: string
  id: string
  kind: string
  sortOrder: number
  content: unknown
  /** Presente só em blocos de quiz. */
  quizState?: QuizStateView | null
  /** Presente só em blocos de estúdio. */
  studioState?: StudioStateView | null
  /** Presente só em blocos de Pinta (mesma forma; campo separado — ver `PintaStateView`). */
  pintaState?: PintaStateView | null
  /** Presente só em blocos de Molda (mesma forma; campo separado). */
  moldaState?: MoldaStateView | null
  pensaState?: PensaStateView | null
  /**
   * Presente só em blocos de certificado de aula SEM progresso por seção (equipe, layout antigo):
   * os requisitos são recalculados aqui bloco a bloco e o certificado pego libera a conclusão.
   */
  certificateState?: { issued: boolean } | null
  /** Só no Conheça a aula: a criança já fez este tema em alguma aula (vem do members). */
  conhecaJaFeito?: boolean
  familyInterests?: FamilyInterestMap
}

/**
 * Anexo SEM `url` — a localização real nunca chega ao browser; o download é
 * pela rota autenticada `/api/cursos/:slug/aulas/:lessonId/anexos/:id` (marca d'água).
 */
export interface LessonAttachmentView {
  id: string
  label: string
  fileType: string | null
  sizeBytes: number | null
  sortOrder: number
}

/**
 * `GET …/attachments/:id/resolve` (server↔server, SÓ o BFF consome): localização
 * real do anexo. NUNCA repassar `storageRef` ao browser.
 */
export interface AttachmentDownloadView {
  readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
  label: string
  fileType: string | null
  sizeBytes: number | null
  /** `r2priv:<key>` (bucket privado) ou URL http(s) externa/legada. */
  storageRef: string
}

/**
 * `GET …/blocks/:blockId/ebook/resolve` (server↔server, SÓ o BFF consome):
 * localização real do PDF do e-book. NUNCA repassar `storageRef` ao browser.
 */
export interface EbookDownloadView {
  readReceipt: import('@sistemazero/core/learning-identity').LearningOwnReadReceipt
  title: string | null
  /** `r2priv:<key>` (bucket privado) ou URL http(s) externa/legada. */
  storageRef: string
}

/** `GET /members/courses/:slug/lessons/:lessonId` (busca por ID, não slug). */
export interface LessonDetailView {
  creatorBand?: import('@sistemazero/core/age-bands').AgeBand | null
  commerceAccessSource?: import('@sistemazero/core/commerce').CommerceAccessSource | null
  requirements?: LessonRequirement[]
  /**
   * As partes da aula. Para a criança a conclusão chega como VISTA: os objetivos do projeto trazem
   * rótulo, dica e se são extra, nunca a regra (essa fica no members, que confere). A prévia do
   * Admin monta a aula do documento de autoria, que tem a regra inteira; o `LessonSections`
   * converte para a vista antes de qualquer coisa chegar à tela.
   */
  sections?: (Pick<
    LessonSection,
    'id' | 'title' | 'blockIds' | 'workspaceBlockId' | 'externalTool'
  > & {
    /** O objetivo da parte em uma frase (vem só quando a autora escreveu). */
    objective?: string
    completion?: SectionCompletionView | SectionCompletion
  })[]
  /** Presentation of an unconfigured lesson; completion still uses its original gates. */
  legacyLayout?: boolean
  structureRevision?: string | null
  sectionProgress?: SectionProgressView
  learningProgress?: LessonLearningProgress
  id: string
  slug: string
  title: string
  moduleId: string
  courseSlug: string
  estimatedMinutes: number | null
  completed: boolean
  /** Posição de reprodução salva (segundos) — `null` se nunca assistiu. */
  positionSeconds: number | null
  /** Orientação do player. A prévia editorial recebe a opção desligada. */
  videoBeforeActivity?: boolean
  /**
   * Revisão do C2 (Sistema Zero Escola): só na leitura da aula pela sessão do crachá. Se a aula
   * conclui no tablet, pela régua `schoolTabletCompletion` sobre a estrutura GUARDADA (a mesma do
   * cartão da professora), nunca sobre esta vista. Ausente = o tablet não promete concluir.
   */
  tabletCompletion?: boolean
  /**
   * C3: só na leitura da aula pela sessão do crachá. `family_profile`: o aluno entrou com o perfil
   * da família, que não guarda os rascunhos da aula no tablet (o Estúdio, o Pinta e o Molda não
   * abrem). Ausente = os rascunhos de sempre.
   */
  tabletLessonDrafts?: 'available' | 'family_profile'
  /**
   * C3b: só na leitura da aula da sessão do perfil em casa. `canonical`: o perfil veio da escola
   * (a família o assumiu) e guarda os rascunhos da aula no escritor canônico, o mesmo do tablet
   * (`schoolOriginLessonDraftCloudFor`), e envia o desenho do Pinta pelo objeto canônico.
   * Revisão do C3b: `school_origin_preparing`: o perfil veio da escola e ainda não foi admitido;
   * nenhum escritor guardaria (o canônico nunca admite e o V1 recusa), então o editor não abre.
   * Ausente = a nuvem de sempre (V1).
   * Virada, lote V5: a família e o adulto recebem `migrating` na pausa da virada (a fila guarda
   * neste aparelho e o selo diz "migrando"). Lote V6: `canonical_subject` com a fonte em
   * `canonical` (o transporte canônico de todo sujeito, `/api/criacoes/aulas/...`). Distinto de
   * `canonical`, que leva ao transporte da casa da escola. Em `legacy`, ausente (a nuvem V1).
   */
  lessonDraftSource?: 'canonical' | 'school_origin_preparing' | 'migrating' | 'canonical_subject'
  /**
   * Galeria da aula em casa (09/12/2026): só na leitura da aula da sessão do perfil de origem da
   * escola em casa, com a fonte global em `canonical` (a mesma régua que abre a galeria de sempre
   * dele no Members, lote V8). Com o campo, o player de casa mostra a galeria de sempre, listando
   * do canônico, no lugar da galeria da aula do D3; os rascunhos e o envio do desenho seguem pelo
   * caminho do C3b (`lessonDraftSource: 'canonical'`). Ausente em `legacy` e `frozen`, no crachá
   * e para os outros sujeitos (para eles, `lessonDraftSource` já diz a fonte).
   */
  creationSource?: 'canonical_subject'
  blocks: LessonBlockView[]
  attachments: LessonAttachmentView[]
}

// ── Payments ("minhas compras" — PaymentView PÚBLICA, sem dados sensíveis) ──
export interface PaymentView {
  subscriptionId?: string | null
  id: string
  consumerId: string
  status: string
  method: string
  /** Centavos serializados como STRING (bigint) → use `formatCentsStr`. */
  amountInCents: string
  currency: string
  description: string | null
  pix?: { txid: string; copiaECola: string; imagemQrcodeBase64?: string; expiresAt: string | null }
  boleto?: { barcode: string; digitableLine: string; pdfUrl: string; expiresAt: string | null }
  card?: { brand: string; last4: string; installments: number }
  metadata: Record<string, unknown>
  createdAt: string
  paidAt: string | null
  /** Tipo do pagamento no histórico (Mesa da família, lote 6). Opcional: payments antigo. */
  kind?: PaymentKind
  /** Só no histórico da família (`scope=family`): o primeiro nome de quem pagou. */
  payerFirstName?: string | null
  /** Só no histórico da família: a compra é de quem vê (visão completa). */
  isMine?: boolean
}

/**
 * Histórico da família (Mesa da família, lote 6, `scope=family`): a compra do OUTRO adulto só
 * aparece quando é da família e vem nesta visão mínima, sem Pix, boleto, cartão, descrição nem
 * metadata (o detalhe `GET /payments/my/:id` dela é 404 para quem não pagou).
 */
export interface FamilyPaymentSummaryView {
  id: string
  status: string
  method: string
  amountInCents: string
  createdAt: string
  paidAt: string | null
  kind: PaymentKind
  payerFirstName: string | null
  offerId: string | null
  isMine: false
}
/** A compra de quem vê, no histórico da família: a visão de sempre, com o tipo e o nome. */
export type FamilyOwnPaymentView = PaymentView & {
  kind: PaymentKind
  payerFirstName: string | null
  isMine: true
}
export type FamilyPaymentListItem = FamilyOwnPaymentView | FamilyPaymentSummaryView

/** Filtro do histórico por tipo (`GET /payments/my?kind=`). */
export const PAYMENT_KINDS = ['subscription', 'course', 'library', 'one_time'] as const
export type PaymentKind = (typeof PAYMENT_KINDS)[number]

/**
 * A assinatura do pacote da família vista por qualquer adulto atual (Mesa da família, lote 6).
 * `canManageCard`: trocar o cartão só quem paga e tem a cobrança da família.
 */
export type FamilySubscriptionItemView = Omit<SubscriptionViewForFamily, 'card'> & {
  /** `null` quando quem paga não é adulto atual da família (saiu dela): sem cartão na tela. */
  card: SubscriptionViewForFamily['card'] | null
  /** `null` também quando quem paga não é adulto atual. */
  payerFirstName: string | null
  isMine: boolean
  canManageCard: boolean
}
export interface FamilySubscriptionsView {
  items: FamilySubscriptionItemView[]
  adults: Array<{ firstName: string | null; isYou: boolean }>
  principalFirstName: string | null
  callerCanManageBilling: boolean
}

export interface Paginated<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  FAILED: 'Falhou',
  EXPIRED: 'Expirado',
  REFUNDED: 'Estornado',
  CANCELED: 'Cancelado',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Cartão de crédito',
}

// ── Assinaturas ("minhas assinaturas" — view PÚBLICA do payments) ───────────
export type {
  MySubscriptionView,
  SubscriptionCardConfigView,
  SubscriptionCardContextView,
  SubscriptionCardIntentView,
  SubscriptionPauseReminderDays,
  SubscriptionPauseView,
  SubscriptionRetryContextView,
  SubscriptionRetryIntentView,
} from './subscription-card'
export { nextChargeDate } from './subscription-card'

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  ACTIVE: 'Ativa',
  CANCELED: 'Cancelada',
  EXPIRED: 'Encerrada',
}

// ── Comunidade (fórum — @sistemazero/hub) ───────────────────────────────────
// Espelham as views STUDENT-facing do hub (`application/mappers/{views,thread-views}.ts`).

/** Servidor visto pelo aluno (sem accessConfig — detalhe interno do hub). */
export interface HubSpaceView {
  audienceBand?: import('@sistemazero/core/age-bands').AgeBand
  id: string
  slug: string
  name: string
  description: string | null
  iconUrl: string | null
  audience: 'adult' | 'kids'
  /** Aparece BLOQUEADO no menu (sem acesso): a UI mostra um recado e NÃO carrega canais. */
  locked: boolean
  /** Full community membership enables social actions; visitor entitlement is read-only. */
  canInteract: boolean
  /**
   * O espaço é um mural (lote 17): a instituição, o segmento, os anos com jogo e se está pausado.
   * Ausente fora dos murais e com o hub de antes.
   */
  wall?: import('@sistemazero/core/institutions').HubWallInfo
  /** O Clube fechado pela chave dos pais (lote 17, regra adotada 71): a tela neutra, sem compra. */
  lockReason?: 'parent'
}

/** Canal (fórum) visto pelo aluno. `requiresApproval` é o efetivo (canal ?? space). */
export interface HubChannelView {
  id: string
  spaceId: string
  slug: string
  name: string
  topic: string | null
  postingPolicy: 'members' | 'staff_only'
  requiresApproval: boolean
  /** Há atividade depois da última visita (badge de novidade). */
  hasUnread: boolean
  /**
   * Quantos tópicos tiveram atividade depois da última visita a este canal (sem visita, os dos
   * últimos 7 dias), até 99 (Mesa da família, lote 5). Ausente com o hub de antes.
   */
  unreadCount?: number
}

export type HubContentStatus = 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'

/** Resumo agregado de um emoji num tópico/comentário. */
export interface HubReaction {
  emoji: string
  count: number
  reactedByMe: boolean
}

export type HubAttachmentKind = 'image' | 'pdf' | 'document' | 'audio' | 'video'

/** Anexo na view (SEM storageRef — o download é por `/api/hub/attachments/:id`). */
export interface HubAttachmentView {
  id: string
  kind: HubAttachmentKind
  mime: string
  sizeBytes: number
  width: number | null
  height: number | null
  durationSeconds: number | null
  originalName: string
}

/**
 * Resolução de anexo do hub — consumida SÓ pelo BFF (traz a `storageRef` que
 * NUNCA vai ao browser; o BFF mina a URL pré-assinada a partir dela).
 */
export interface HubResolvedAttachment {
  id: string
  storageRef: string
  mime: string
  kind: HubAttachmentKind
  originalName: string
  sizeBytes: number
  checkedAt: string
  validUntil: string
}

/** O comentário do cartão, depois da redação do BFF (`authorId` só o do próprio viewer). */
export type HubPrimeiroComentario =
  import('@sistemazero/core/mural/primeiro-comentario').PrimeiroComentarioDoPost & {
    authorProfileId?: string | null
    authorAvatarUrl?: string | null
  }

export interface HubThreadView {
  /**
   * A autoria do projeto publicado (proposta visual do Arquiteto): o que a criança decidiu, o que
   * quer testar, os créditos e a ajuda do Zappy. Opcional: posts antigos e hub anterior.
   */
  authorship?: import('./showcase-authorship').ShowcaseAuthorship | null
  id: string
  version: number
  channelId: string
  /** `null` quando NÃO é do viewer — o BFF redige o id de terceiros (ver `hub-redact`). */
  authorId: string | null
  /**
   * Id do PERFIL do autor p/ o link ao perfil público (`/crianca/[id]`) — presente SÓ
   * quando o autor é PÚBLICO (opt-in dos pais). `null`/ausente → sem link (a UI cai em
   * "Colega" no fórum; o Mural mostra o nome sem link).
   */
  authorProfileId?: string | null
  title: string
  slug: string
  body: string
  isPinned: boolean
  isLocked: boolean
  status: HubContentStatus
  /** Aguardando aprovação (só o autor/staff enxerga). */
  pending: boolean
  commentCount: number
  /** Post de PROJETO da vitrine (Mural) — a UI renderiza como card com capa/autor. */
  isShowcase: boolean
  /** Primeiro nome do autor (snapshot) — exibido na vitrine e no fórum (clicável se público). */
  authorDisplayName: string | null
  /** Perfil do autor é público (opt-in dos pais) — a UI decide o link. */
  authorPublic?: boolean
  /**
   * Foto do avatar 3D do autor, resolvida no BFF em LOTE (só na vitrine KIDS). Estrutural —
   * sobrevive à redação de `authorId`; NUNCA PII (o avatar é um boneco que a criança montou).
   * Ausente no fórum adulto.
   */
  authorAvatarUrl?: string | null
  /** Capa do projeto (URL pública) — só na vitrine. */
  coverImageUrl: string | null
  /**
   * Id público do artefato jogável (UUID) — só na vitrine do Estúdio. Quando
   * presente, o card do Mural mostra "Acessar" → `/jogar/<playId>` (página pública
   * sem login). `null` = sem link jogável (posts antigos / fluxo da aula).
   */
  playId: string | null
  /** Jogadas do link público (vaidade; opcional p/ tolerar hub antigo). */
  playsCount?: number
  /** Desafio mensal (`m:YYYY-MM`) — a UI mostra o selo/prateleira do mês. */
  challengeKey?: string | null
  /** Jogo com autoria da equipe verificada pelo Hub. */
  isTeamGame?: true
  /** Só jogar e criar versão. A conversa pertence a outro público. */
  gameOnly?: true
  /**
   * Metadado do projeto publicado ({pro, extensions[]}, snapshot no publish) — alimenta
   * o selo "remix a partir do nível X" no card do Mural. ESTRUTURAL (sobrevive à redação
   * de `authorId`); COSMÉTICO por contrato — o gate real do remix é a checagem no clique
   * sobre o snapshot jogável. Ausente/`null` = post antigo ou sem projeto.
   */
  studioMeta?: import('@sistemazero/core/studio/public-metadata').StudioPublicProjectMetadata | null
  /**
   * "De onde veio" dos recursos do projeto (Construtor, 11/12/2026). Ausente = o post não guarda a
   * origem (antigo, com a frase no fim do `body`, ou de outra faixa); `[]` = tudo feito no Estúdio.
   */
  origem?: import('@sistemazero/core/mural/origem').OrigemDoPost
  /**
   * O primeiro comentário visível do post (cartão do Mural do Construtor, pedido com
   * `primeiroComentario=1`). Redigido pelo BFF como qualquer comentário (`redactAuthors`).
   */
  primeiroComentario?: HubPrimeiroComentario
  /** Conversa do Clube que cita um jogo do Mural: a miniatura dele. */
  jogo?: HubJogoCitado
  reactions: HubReaction[]
  attachments: HubAttachmentView[]
  lastActivityAt: string
  createdAt: string
  editedAt: string | null
  /** Última atualização do jogo publicado pela criança (selo "Atualizado"); `null`/ausente = nunca. */
  gameUpdatedAt?: string | null
  /**
   * O ano do autor no mural da escola (lote 17: "de Sofia · 6º ano"); `null` fora da escola,
   * ausente com o hub de antes.
   */
  authorGrade?: import('@sistemazero/core/institutions').InstitutionGrade | null
}

/** Payload autoritativo da vitrine (members) — o BFF monta o post a partir dele. */
export interface ShowcasePayloadView {
  eligible: boolean
  title: string
  summary: string
  defaultCoverUrl: string | null
  chain: string | null
  courseId: string
  audience: 'adult' | 'kids'
}

// ── Recados (conversas com o professor — canal de retorno) ──────────────────
export type TeacherThreadContext =
  | 'studio_submission'
  | 'mural_publication'
  | 'general'
  | 'lesson_section'
  /** Ajuda do Pinta: o pedido do aviso de recuperação de desenhos, sem aula. */
  | 'pinta_recovery'
  /** Ajuda pedida numa oficina ao vivo (a equipe do encontro responde). */
  | 'workshop_occurrence'
export type TeacherMessageRole = 'teacher' | 'student'

/** Um turno da conversa (mirror do members). */
export interface TeacherMessageView {
  helpContext?: {
    courseSlug: string
    lessonId: string
    sectionId: string
    sectionTitle: string
    revision: string | null
    pending: string[]
  } | null
  id: string
  authorRole: TeacherMessageRole
  authorId: string | null
  /** Nome de EXIBIÇÃO do professor; `null` no aluno (a UI mostra "Você"). */
  authorName: string | null
  body: string
  /** O texto veio da fala transcrita (14/10/2026). OPCIONAL: members antigo não manda. */
  spoken?: boolean
  createdAt: string
}

/** Public native DTOs contain an explicit subject, never a financial-owner identity. */
export type {
  ConversationSummary as TeacherThreadSummaryView,
  ConversationView as TeacherThreadView,
} from '@sistemazero/core/conversations'

export interface HubCommentView {
  id: string
  version: number
  threadId: string
  /** `null` quando NÃO é do viewer — o BFF redige o id de terceiros (ver `hub-redact`). */
  authorId: string | null
  /** Id do perfil do autor p/ o link (`/crianca/[id]`) — só quando público. Ver `HubThreadView`. */
  authorProfileId?: string | null
  /** Primeiro nome do autor (snapshot) — exibido/clicável no fórum (se público). */
  authorDisplayName?: string | null
  /** Perfil do autor é público (opt-in dos pais) — a UI decide o link. */
  authorPublic?: boolean
  /** Foto do avatar 3D, em lote pelo BFF — só KIDS. Ver `HubThreadView`. */
  authorAvatarUrl?: string | null
  /** O ano do autor no mural da escola (lote 17); `null` fora da escola. Ver `HubThreadView`. */
  authorGrade?: import('@sistemazero/core/institutions').InstitutionGrade | null
  /** A resposta é de quem está lendo (o hub calcula). */
  isOwn?: boolean
  body: string
  status: HubContentStatus
  pending: boolean
  reactions: HubReaction[]
  attachments: HubAttachmentView[]
  replyToId: string | null
  /** O jogo do Mural citado na resposta. */
  jogo?: HubJogoCitado
  createdAt: string
  editedAt: string | null
  /**
   * Mesa da família, lote 5: a resposta foi apagada pelo autor (só vem com `apagadas=1`, quando
   * ainda tem resposta). Corpo vazio; a tela mostra "Resposta apagada".
   */
  deleted?: true
}

/** Página por cursor opaco (tópicos/comentários). */
export interface HubPage<T> {
  audienceBand?: import('@sistemazero/core/age-bands').AgeBand
  items: T[]
  nextCursor: string | null
  hasMore: boolean
}

/**
 * A página de tópicos de um canal. `challengeTotal` (Mesa da família, lote 5) só vem quando a
 * consulta traz `challenge` (Tema do mês): o total de jogos do tema no canal, não só a página.
 * Ausente com o hub de antes.
 */
export type HubThreadPage = HubPage<HubThreadView> & { challengeTotal?: number }

/**
 * Ordens ALTERNATIVAS da listagem de tópicos (filtros do Mural, 09/2026): `recent` =
 * "Novidades", `plays` = "Mais jogados". A padrão (atividade, fixados primeiro) é a
 * AUSÊNCIA do parâmetro. O cursor carrega a ordem: trocar de ordem = recomeçar a lista.
 */
export type HubThreadSort = 'recent' | 'plays'

// Projection returned only to the authenticated Pensa BFF. Public Pensa contracts
// are exported by @sistemazero/core/pensa; progress is persisted by Members.

export interface PensaTeamCapabilitiesView {
  /** Quem PROGRAMA: o jogo mora no Estúdio dela, então a paleta e o inventário são os dela. */
  code: {
    profileId: string
    /** Trilhas por faixa (T8): as ferramentas da pessoa (a pré-visualização da equipe: todas). */
    tools: import('@sistemazero/core/creator-tools').LearnerToolsView
    /** Os blocos que ela conquistou nos cursos (a paleta do Estúdio livre dela). */
    blocks: string[]
    /** Posse pela CONTA dela (a chave-mestra não conta). */
    access: { studio: boolean; pinta: boolean; molda: boolean }
    /** As criações vivas dela (até 200 por ferramenta), no formato de `GET /members/creations/:tool`. */
    creations: { pinta: CreationIndexView[]; molda: CreationIndexView[] }
  }
  /** Quem cuida das ARTES (os papéis efetivos: sem ninguém, quem programa). */
  art: Array<{
    profileId: string
    tools: import('@sistemazero/core/creator-tools').LearnerToolsView
    access: { pinta: boolean; molda: boolean }
  }>
}

export interface CreationDownloadUrlView {
  pintaLessonStorage?: unknown
  downloadUrl: string
  revision: number
  bytes: number
  item: CreationSummaryView
  parts: Array<{ hash: string; bytes: number; url: string }>
  serverNow: string
  studioSealReceipt?: StudioSealedReceipt
}

/** `GET /members/live/my-class` — a turma da oficina ao vivo e os colegas (Arquiteto, C5/C1). */
export interface MyClassView {
  classroom: {
    cohortId: string
    title: string
    classmates: Array<{ profileId: string; firstName: string | null }>
  } | null
}
