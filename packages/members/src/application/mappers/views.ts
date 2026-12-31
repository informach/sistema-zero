import { signatureCredentialLines } from '@sistemazero/core/course/certificate'
import type { CourseDestination, CourseOrigin } from '@sistemazero/core/course/distribution'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type {
  LessonRequirement,
  SectionCompletionView,
  SectionProgressView,
} from '@sistemazero/core/learning'
import {
  type FamilyInterestMap,
  type LessonLearningProgress,
  type LessonSection,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
import type { CertificateRecord } from '../../domain/certificate/certificate'
import type { Course, LessonWithContent, ModuleWithLessons } from '../../domain/course/course'
import {
  type CertificateBlock,
  hasComingSoonBlock,
  type MaterialItem,
  toMemberFacingStudioContent,
} from '../../domain/course/lesson-block'
import { toMemberFacingQuizContent } from '../../domain/course/quiz'
import type { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { COIN_VALUES } from '../../domain/gamification/coins'
import { XP_VALUES } from '../../domain/gamification/gamification'
import type { AwardResult } from '../../domain/ports/gamification-repository.port'
import type { CourseProgress } from '../../domain/progress/progress'
import type { CourseFeedbackAnswers, CourseRating } from '../../domain/rating/course-rating'
import type { RoomItemCategory, RoomState } from '../../domain/room/room-catalog'

/** Acesso do aluno àquele curso (snapshot da matrícula ativa). */
export interface AccessView {
  accessType: string
  /** ISO-8601 ou `null` (vitalício / assinatura ativa sem validade calculada). */
  expiresAt: string | null
}

export function toAccessView(e: EntitlementAggregate): AccessView {
  return { accessType: e.accessType, expiresAt: e.expiresAt ? e.expiresAt.toISOString() : null }
}

export interface CourseProgressView extends CourseProgress {
  lastCompletedAt: string | null
}

export function toCourseProgressView(
  progress: CourseProgress,
  lastCompletedAt: Date | null,
): CourseProgressView {
  return { ...progress, lastCompletedAt: lastCompletedAt ? lastCompletedAt.toISOString() : null }
}

/**
 * Delta de gamificação de UMA ação (complete/quiz aprovado) — devolvido NA
 * RESPOSTA da ação (a UI celebra sem round-trip). `null` na rota = award
 * falhou (fail-open) ou quiz reprovado. Campo ADITIVO: o community adulto
 * ignora; a vitrine v1 é o community-kids.
 */
export interface GamificationDeltaView {
  /** XP desta ação (0 = tudo já premiado antes — ledger idempotente). */
  xpAwarded: number
  totalXp: number
  streak: { current: number; best: number; extended: boolean }
  badgesUnlocked: { slug: string; unlockedAt: string }[]
  /**
   * `true` quando ESTA ação FECHOU a unidade. Desde 09/2026 isso NÃO significa que
   * o XP entrou: o prêmio é do baú da trilha, que a criança abre com um clique. O
   * campo virou convite ("tem um baú te esperando"), não recibo.
   */
  unitCompleted: boolean
  /** Moedas Zappy ganhas nesta ação (já com teto diário aplicado). */
  coinsAwarded: number
  /** Saldo da carteira Zappy após a ação. */
  coinBalance: number
  /** `true` quando o teto diário cortou parte do ganho de moeda (feedback gentil). */
  coinsCapped: boolean
}

export function toGamificationDeltaView(result: AwardResult): GamificationDeltaView {
  return {
    xpAwarded: result.xpAwarded,
    totalXp: result.totalXp,
    // Só os 3 campos públicos — `freezesConsumed` é detalhe interno do repo.
    streak: {
      current: result.streak.current,
      best: result.streak.best,
      extended: result.streak.extended,
    },
    badgesUnlocked: result.badgesUnlocked.map((b) => ({
      slug: b.slug,
      unlockedAt: b.unlockedAt.toISOString(),
    })),
    // Preenchido pelo chamador que SABE se a unidade fechou (o mark-lesson-complete
    // calcula isso do outline). O ledger não serve mais de fonte: o evento do baú
    // só nasce no clique, e pode nunca ter acontecido nesta ação.
    unitCompleted: false,
    coinsAwarded: result.coinsAwarded,
    coinBalance: result.coinBalance,
    coinsCapped: result.coinsCapped,
  }
}

/** Certificado emitido (Date→ISO) — devolvido ao BFF na emissão/consulta. */
export interface CertificateView {
  id: string
  serial: string
  studentName: string
  courseTitle: string
  /**
   * O curso (revisão da A3 do Escola): o `courseRef` é o slug guardado na emissão e pode não ser
   * mais o do curso; quem procura o certificado de um curso compara pelo id.
   */
  courseId: string
  courseRef: string
  completedAt: string
  issuedAt: string
  revokedAt: string | null
  /** Carga horária em horas inteiras (a da emissão ou, nos antigos, a do curso). */
  workloadHours: number | null
  /**
   * Quem apresenta o curso e as aulas no ar dele HOJE (Mesa da família, lote 4: a lista de
   * certificados do Família). Só na lista do próprio aluno; `null` = curso sem quem apresenta ou
   * que saiu do catálogo.
   */
  presenterName?: string | null
  lessonCount?: number | null
}

export function toCertificateView(
  record: Omit<CertificateRecord, 'userId' | 'accountId'>,
): CertificateView {
  return {
    id: record.id,
    serial: record.serial,
    studentName: record.studentName,
    courseTitle: record.courseTitle,
    courseId: record.courseId,
    courseRef: record.courseRef,
    completedAt: record.completedAt.toISOString(),
    issuedAt: record.issuedAt.toISOString(),
    revokedAt: record.revokedAt ? record.revokedAt.toISOString() : null,
    workloadHours: record.workloadHours,
  }
}

/** Estado do bloco certificado p/ a UI do aluno (emitir vs baixar). */
export interface CertificateStateView {
  /** Todas as aulas publicadas anteriores ao certificado concluídas? */
  eligible: boolean
  /** Já há certificado emitido para este aluno+curso? */
  issued: boolean
  /** Emitido, mas revogado pelo admin. */
  revoked: boolean
  serial: string | null
  issuedAt: string | null
  revokedAt: string | null
}

/** Resultado da validação PÚBLICA (só dados não-sensíveis — propósito do validador). */
export interface CertificateValidationView {
  valid: boolean
  revoked: boolean
  studentName: string | null
  courseTitle: string | null
  issuedAt: string | null
  revokedAt: string | null
  serial: string | null
  /** Carga horária em horas inteiras (30/11/2026). */
  workloadHours: number | null
  /** Quem ministrou: a assinatura de ministrante do bloco de certificado do curso. */
  instructor: CertificateInstructorView | null
}

/** Nome e formação/registro de quem ministrou (as linhas da formação, já aparadas). */
export interface CertificateInstructorView {
  name: string
  credentials: string[]
}

/** A assinatura de ministrante com nome, ou `null` (bloco sem papel = certificado de sempre). */
export function certificateInstructor(
  config: CertificateBlock | null,
): CertificateInstructorView | null {
  const signature = config?.signatures?.find((s) => s.role === 'instructor' && s.name?.trim())
  if (!signature?.name) return null
  return {
    name: signature.name.trim(),
    credentials: signatureCredentialLines(signature.credentials),
  }
}

export function toCertificateValidationView(
  record: CertificateRecord | null,
  instructor: CertificateInstructorView | null = null,
): CertificateValidationView {
  if (!record) {
    return {
      valid: false,
      revoked: false,
      studentName: null,
      courseTitle: null,
      issuedAt: null,
      revokedAt: null,
      serial: null,
      workloadHours: null,
      instructor: null,
    }
  }
  return {
    // Revogado → inválido, mas ainda mostra de quem/qual curso era (a página dirá "revogado").
    valid: record.revokedAt === null,
    revoked: record.revokedAt !== null,
    studentName: record.studentName,
    courseTitle: record.courseTitle,
    issuedAt: record.issuedAt.toISOString(),
    revokedAt: record.revokedAt ? record.revokedAt.toISOString() : null,
    serial: record.serial,
    workloadHours: record.workloadHours,
    instructor,
  }
}

/** Dica de vitrine (Mural): a aula concluída é ponto de auto-publicação. */
export interface LessonCompleteShowcaseHint {
  /** Bloco de estúdio a publicar (o BFF re-busca o conteúdo autoritativo). */
  blockId: string
  /** Título do projeto (preview do botão "Publicar no Mural"). */
  title: string
}

/** Resposta do complete da aula: progresso + delta de gamificação (aditivo). */
export interface LessonCompleteView extends CourseProgressView {
  gamification: GamificationDeltaView | null
  /**
   * Aula é ponto de VITRINE (bloco de estúdio com `showcase.enabled`): o front
   * mostra o botão "Publicar no Mural". `null` quando a aula não publica nada
   * (aditivo — o community adulto ignora).
   */
  showcase: LessonCompleteShowcaseHint | null
}

/** Perfil de gamificação do aluno (widgets/perfil — `GET /members/gamification/me`). */
export interface GamificationMeView {
  /**
   * Trilhas por faixa (T4): a faixa de quem aprende (criança: a efetiva; adulto: Realizador). O
   * serviço sempre preenche; o repositório não a conhece.
   */
  platform?: import('@sistemazero/core/kids-platform').KidsPlatformContext
  ageBand?: import('@sistemazero/core/age-bands').LearnerAgeBandView
  /**
   * Trilhas por faixa (T8): as ferramentas de quem aprende (a faixa, o guardado e a Jornada antiga)
   * e o que a próxima faixa acrescenta. O serviço sempre preenche.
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
   * Proteção do menor (07/12/2026): o ranking aparece quando os pais não escolheram? É o padrão pela
   * faixa da IDADE (desligado na Faísca e sem idade conhecida), não pela faixa da turma. Só no Kids.
   */
  rankingDefault?: boolean
  /** Chaves dos pais do perfil (Kids, fora da equipe; Famílias e Escolas, lote 2). */
  parentControls?: import('@sistemazero/core/parent-controls').ParentControls
  /** E6: a regra do Zappy da escola (só a criança com vaga numa escola). */
  schoolControls?: import('@sistemazero/core/institutions').SchoolAiChatControl
  xp: number
  /** Revisão curta das ferramentas do Estúdio; presente na vitrine kids. */
  studioUnlockRevision?: string
  /**
   * Carteira Zappy Coins (saldo gastável). Segregada por vitrine, como o XP.
   * `unlimited` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞.
   */
  coins: { balance: number; unlimited?: boolean }
  streak: {
    /** Streak de EXIBIÇÃO: 0 quando quebrado (e nem freeze nem férias cobrem). */
    current: number
    best: number
    /** `true` = já houve atividade com XP hoje (data civil de São Paulo). */
    activeToday: boolean
    /** Protetores de sequência disponíveis (1 grátis/mês + comprados). */
    freezesAvailable: number
    /** `true` = hoje está dentro da janela de férias (sequência pausada, sem culpa). */
    onVacation: boolean
    /** Data civil SP do fim das férias quando `onVacation` (senão null). */
    vacationUntil: string | null
    /** Segunda a domingo da semana atual: `true` onde houve atividade com XP (só no Kids). */
    weekDays?: boolean[]
    /** O XP ganho hoje, dia civil de São Paulo (só no Kids): a meta do dia do Inventor. */
    xpToday?: number
  }
  /** Catálogo COMPLETO na ordem do domain — badge bloqueada tem `unlockedAt: null`. */
  badges: { slug: string; unlockedAt: string | null }[]
  /**
   * Colocação no ranking de XP da VITRINE pedida (`?ranking=true` junto do
   * `?audience=`) — XP/perfil/coorte são por audiência, então os rankings
   * adult/kids são separados. Ausente quando o caller não pediu.
   */
  ranking?: { position: number; totalStudents: number }
  /**
   * Pediu o ranking e a posição nunca virá por causa do degrau da família (Famílias e Escolas,
   * lote 12): a conta só tem a instituição e/ou o plano pelo código. Ausente nos outros casos.
   */
  rankingNotInPlan?: true
  /** Jornada válida; posição não calculada enquanto a coorte nativa não está qualificada. */
  rankingUnavailable?: true
}

/** Linha pública do ranking geral. Nunca carrega ids internos de conta. */
export interface RankingEntryView {
  position: number
  xp: number
  isMe: boolean
  firstName: string | null
  photoUrl: string | null
  /** Trilhas por faixa (G1): a divisão da liga da semana, a cor em volta do avatar. */
  division: import('../../domain/gamification/league').LeagueTier | null
  /** Só existe quando o perfil kids aceitou ser público. */
  profileId?: string
}

/** Página pública do ranking geral, com a própria linha disponível fora da página. */
export interface RankingLeaderboardView {
  audience?: 'adult'
  /** Trilhas por faixa (G1): o ranking é o do mês (`m:YYYY-MM`), dentro da faixa de quem vê. */
  monthKey: string
  band: import('@sistemazero/core/age-bands').AgeBand | null
  items: RankingEntryView[]
  total: number
  limit: number
  nextCursor: string | null
  me: RankingEntryView | null
}

/** Linha interna do ranking, consumida exclusivamente pelo BFF administrativo. */
export interface AdminRankingEntryView {
  userId: string
  accountId: string | null
  position: number
  xp: number
  lastActivityDate: string | null
  photoUrl: string | null
  /** Trilhas por faixa (G1): a divisão da liga da semana. */
  division: import('../../domain/gamification/league').LeagueTier | null
}

/** Página interna; `totalMatches` permite paginar buscas sem alterar a posição global. */
export interface AdminRankingPageView {
  items: AdminRankingEntryView[]
  totalParticipants: number
  totalMatches: number
  limit: number
  offset: number
  me: AdminRankingEntryView | null
}

/**
 * Perfil PÚBLICO de uma criança (`GET /members/profiles/:profileId/public`) — visível
 * a qualquer aluno da comunidade. SÓ dado de jogo: XP, colocação, conquistas QUE TEM
 * (não o catálogo), avatar e quarto. NENHUM dado sensível (nome vem do auth no BFF;
 * e-mail/telefone/nascimento/conta NUNCA). `ranking` null = fora da coorte.
 */
export interface PublicProfileView {
  audience?: 'adult'
  displayName?: string
  profileId: string
  xp: number
  ranking: { position: number; totalStudents: number } | null
  /** SÓ as conquistas conquistadas (não o catálogo completo). */
  badges: { slug: string; unlockedAt: string }[]
  /** O avatar equipado (encaixe → peça do pack). */
  avatar: { style: string; slots: Record<string, string> }
  /** Foto (snapshot) do avatar 3D — mostrada no card público; `null` se nunca tirou. */
  avatarPhotoUrl: string | null
  /** Quarto virtual (modo visualização) — `null` se a criança nunca montou. */
  room: RoomState | null
  /**
   * Jogos publicados no Mural (mais recentes primeiro) — vitrine do perfil público.
   * `[]` quando não há jogos OU o hub está indisponível (best-effort). Os jogos já
   * são públicos na página `/jogar`.
   */
  games: { title: string; playId: string | null; coverUrl: string | null; publishedAt: string }[]
}

/** Uma missão do aluno (`GET /members/gamification/missions/me`). */
export interface MissionView {
  slug: string
  cadence: 'daily' | 'weekly' | 'monthly'
  goalType: string
  target: number
  /** Progresso DERIVADO do ledger no período (limitado ao alvo). */
  progress: number
  completed: boolean
  /** Já resgatou o prêmio? (claim idempotente). */
  claimed: boolean
  rewardXp: number
  rewardCoins: number
  /** Chave do período (dia civil SP, `w:<segunda>` ou `m:<YYYY-MM>`) — o front passa no claim. */
  periodKey: string
}

/** Missões do aluno por cadência (`GET …/missions/me`). */
export interface MissionsMeView {
  audience?: 'adult'
  daily: MissionView[]
  weekly: MissionView[]
  monthly: MissionView[]
}

/**
 * Uma linha do board da liga. Enriquecida na vitrine kids com rosto+divisão+1º nome do
 * colega (mesma decisão do Clube/Mural — `revealNames`): `photoUrl` vem do avatar 3D e
 * `division` da liga da semana; `firstName` do auth (ausente → o front cai em "Colega"); `profileId`
 * sai SÓ p/ perfil PÚBLICO (opt-in dos pais) → habilita o link p/ `/crianca/[id]`.
 * Best-effort: se a hidratação falhar, sobram só `position`/`weeklyXp`/`isMe`.
 */
export interface LeagueEntryView {
  position: number
  weeklyXp: number
  isMe: boolean
  /** Foto do avatar 3D (`null`/ausente → boneco padrão). */
  photoUrl?: string | null
  /** Trilhas por faixa (G1): a divisão da liga da semana, a cor em volta do avatar. */
  division?: import('../../domain/gamification/league').LeagueTier | null
  /** 1º nome do colega (só a vitrine kids revela; ausente → "Colega"). */
  firstName?: string | null
  /** id do perfil — SÓ quando público (opt-in) → link p/ `/crianca/[id]`. */
  profileId?: string
}

/** Liga semanal do aluno (`GET …/league/me`). */
export interface LeagueMeView {
  audience?: 'adult'
  tier: string
  weekKey: string
  /** Trilhas por faixa (G1): a faixa da coorte da semana (nula nas semanas de antes das faixas). */
  band: import('@sistemazero/core/age-bands').AgeBand | null
  /** Quantos sobem no topo / caem na base ESTA semana (0 = semana amistosa, pouca massa). */
  promotionCount: number
  relegationCount: number
  /** Board da coorte (audiência+semana+tier), por XP da semana — você incluído. */
  entries: LeagueEntryView[]
  /** Sua colocação atual na coorte (1 = 1º). */
  myPosition: number
}

/** Resultado do resgate de uma missão (`POST …/missions/:slug/claim`). */
export interface MissionClaimView {
  /** `false` = já tinha sido resgatada antes (idempotente — o front trata como ok). */
  claimed: boolean
  xpAwarded: number
  coinsAwarded: number
  coinBalance: number
}

/**
 * Um item/tema do catálogo do quarto na visão do aluno (lojinha/editor).
 * `tier: 'trophy'` (07/2026) = NÃO-comprável, GANHO por conquista (badge mapeada).
 */
export interface RoomItemView {
  id: string
  category: RoomItemCategory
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

/** Estado do quarto do aluno (`GET /members/room`): montado + catálogo + saldo. */
export interface RoomEditorView {
  morada?: import('../room/morada-house.service').MoradaHouseEnvelope
  state: RoomState
  items: RoomItemView[]
  themes: RoomThemeView[]
  /** Pisos e presets de iluminação/clima (mesmo shape de tema: id/tier/price/owned/locked). */
  floors: RoomThemeView[]
  lightings: RoomThemeView[]
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  balanceUnlimited?: boolean
}

/**
 * Estado do avatar do aluno (`GET /members/avatar`). O catálogo (peças, conjuntos, preços, regras,
 * arquivos) é o `@sistemazero/core/avatar`, o mesmo na tela e aqui; esta view traz só o que é da
 * pessoa: o que veste, o que tem, o filtro escolhido, a foto e o saldo.
 */
export interface AvatarStateView {
  style: string
  /** Encaixe → peça (com as orelhas da cor do corpo). */
  equipped: Record<string, string>
  /** Menina, menino ou todos; `null` = ainda não escolheu (a tela pergunta). */
  filter: 'girl' | 'boy' | 'all' | null
  /** `true` quando a própria pessoa já salvou uma escolha (o sorteado nasce `false`). */
  customized: boolean
  /** Ids no inventário: peças pagas e da festa, e conjuntos de fantasia (as grátis são de todos). */
  owned: string[]
  /** Foto (snapshot) atual do avatar — `null` se ainda não há. */
  photoUrl: string | null
  /** Saldo de moedas Zappy. */
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  balanceUnlimited?: boolean
  /** O enquadramento da última escolha na Cabine de fotos (`null` = nunca escolheu). */
  photoFraming: 'face' | 'body' | null
}

export interface MyCourseView {
  accessReason?: CourseAccessReason
  /** Stable curriculum identity for explicit policy requirements; labels/slugs may change. */
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  coverImageUrl: string | null
  /** Plataforma do curso (`adult` | `kids`) — a vitrine já vem filtrada. */
  audience: string
  /** Dificuldade do curso (`iniciante` | `intermediario` | `avancado`). */
  level: string
  /** Eixo 2D/3D do curso (`2d` | `3d`) — par com `level` = degrau pedagógico. */
  track: string
  access: AccessView
  progress: CourseProgress
  /** Marcos do aluno neste curso (ledger) — o selo do card. Kids; adulto vem zerado. */
  milestones: CourseMilestonesView
  /** Atalho seguro do card: última aula acessada, ou a próxima liberada se a última travou. */
  continueLessonId: string | null
  /** Primeira ida ao ar (ISO; nula = sem data). Ordena os "Últimos lançamentos" do Início Kids. */
  publishedAt?: string | null
  /** Faixa do curso (nula = sem faixa) e "para todas as idades", para o filtro do Início Kids. */
  ageBand?: string | null
  allAges?: boolean
  /** Quem apresenta o curso ("com Helena" no "Continue assistindo"); `null` = sem. */
  presenterName?: string | null
}

export function toMyCourseView(
  course: Course,
  entitlement: EntitlementAggregate | AccessView,
  progress: CourseProgress,
  continueLessonId: string | null,
  milestones: CourseMilestonesView = { completed: false, showcased: false },
): MyCourseView {
  return {
    courseId: course.id,
    courseSlug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    coverImageUrl: course.coverImageUrl,
    audience: course.audience,
    level: course.level,
    track: course.track,
    milestones,
    access: 'toSnapshot' in entitlement ? toAccessView(entitlement) : entitlement,
    progress,
    continueLessonId,
    ...(course.publishedAt !== undefined
      ? { publishedAt: course.publishedAt ? course.publishedAt.toISOString() : null }
      : {}),
    ...(course.ageBand !== undefined ? { ageBand: course.ageBand } : {}),
    ...(course.allAges !== undefined ? { allAges: course.allAges } : {}),
    ...presenterNameField(course),
  }
}

type PresenterCourse = Pick<Course, 'presenterName' | 'audience' | 'learner'>

/**
 * Quem apresenta o curso nas vistas (Mesa da família, lote 4). Só nos cursos que o ADULTO lê (o
 * adulto e o curso para pais): o curso da criança nunca leva o campo. E só quando o curso foi lido
 * com ele (o repositório sempre lê; o curso montado à mão nos testes não tem): a vista não ganha
 * uma chave `undefined`.
 */
function showsPresenter(course: Pick<Course, 'audience' | 'learner'>): boolean {
  return course.audience === 'adult' || course.learner === 'parents'
}

export function presenterNameField(course: PresenterCourse): { presenterName?: string | null } {
  return showsPresenter(course) && course.presenterName !== undefined
    ? { presenterName: course.presenterName }
    : {}
}

/** O nome e a foto de quem apresenta (o cabeçalho do curso). */
export function presenterFields(course: PresenterCourse & Pick<Course, 'presenterPhotoUrl'>): {
  presenterName?: string | null
  presenterPhotoUrl?: string | null
} {
  return {
    ...presenterNameField(course),
    ...(showsPresenter(course) && course.presenterPhotoUrl !== undefined
      ? { presenterPhotoUrl: course.presenterPhotoUrl }
      : {}),
  }
}

/**
 * Card do catálogo "Todos os cursos" (descoberta/venda): todo curso `published`
 * com a flag de acesso do aluno. Sem progresso (isso é da home/detalhe).
 */
export interface CatalogCourseView {
  accessReason?: CourseAccessReason
  /** Stable curriculum identity for explicit policy requirements; labels/slugs may change. */
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  coverImageUrl: string | null
  /** Plataforma do curso (`adult` | `kids`) — o catálogo já vem filtrado. */
  audience: string
  /** Dificuldade do curso (`iniciante` | `intermediario` | `avancado`). */
  level: string
  /** Eixo 2D/3D do curso (`2d` | `3d`) — par com `level` = degrau pedagógico. */
  track: string
  hasAccess: boolean
  /** Marcos do aluno neste curso (ledger) — o selo do card. Kids; adulto vem zerado. */
  milestones: CourseMilestonesView
  /** URL da página de vendas (funil) — de `course.metadata.salesPageUrl`; `null` se não setada. */
  salesPageUrl: string | null
  /**
   * A oferta de venda do curso no catálogo (`metadata.salesOfferRef`, 25/11/2026): a área dos
   * pais vende o curso fechado por ela, no mini checkout. `null` = sem venda na plataforma.
   */
  salesOfferRef: string | null
  description: string | null
  /** Aulas publicadas: no catálogo dos cursos para pais e no do adulto (Mesa da família, lote 6). */
  lessonsCount?: number
  /** Criação do curso (ISO) — alimenta o seletor de ordem por data do catálogo. */
  createdAt: string
  /** Quem apresenta o curso ("com Helena" na capa e na tabela "Todos os cursos"); `null` = sem. */
  presenterName?: string | null
}

export function toCatalogCourseView(
  course: Course,
  hasAccess: boolean,
  milestones: CourseMilestonesView = { completed: false, showcased: false },
): CatalogCourseView {
  return {
    courseId: course.id,
    courseSlug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    coverImageUrl: course.coverImageUrl,
    audience: course.audience,
    level: course.level,
    track: course.track,
    milestones,
    hasAccess,
    salesPageUrl: resolveSalesPageUrl(course),
    salesOfferRef: resolveSalesOfferRef(course),
    description: course.description,
    createdAt: course.createdAt.toISOString(),
    ...presenterNameField(course),
  }
}

/**
 * Os marcos do aluno NESTE curso, como o card precisa deles: separados.
 *
 * Concluir e publicar no Mural são passos distintos e só o segundo costuma ficar
 * para trás. Lote FC1: os marcos vêm do ledger (`listCourseMilestones`) da pessoa no
 * público da vitrine, para quem aprende e para a equipe (antes, da projeção da Jornada).
 *
 * ⚠️ NÃO é o `progress`: o progresso regride quando a autora publica uma aula nova,
 * o marco não.
 */
export interface CourseMilestonesView {
  /** Concluiu o curso inteiro (marco `course_complete`). */
  completed: boolean
  /** Publicou o projeto no Mural (marco `course_showcased`). */
  showcased: boolean
}

export type CourseAccessReason =
  | 'journey'
  | 'profile-license'
  | 'direct-purchase'
  | 'gift'
  | 'manual-grant'
  | 'retained'
  | 'staff'
  /** Curso para pais aberto pela chave dos cursos Kids (fora da Jornada). */
  | 'parents'

/** A oferta de venda (`metadata.salesOfferRef`), só com o formato de slug do catálogo. */
export function resolveSalesOfferRef(course: Course): string | null {
  if (course.status === 'archived') return null
  const raw = course.metadata?.salesOfferRef
  return typeof raw === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$/.test(raw) ? raw : null
}

/** "Você vai entregar" do curso (`metadata.deliverable`), ou `null` sem o texto. */
export function resolveDeliverable(course: Course): string | null {
  const raw = course.metadata?.deliverable
  return typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 400) : null
}

/** "Situações e mudanças" do curso (`metadata.situations`): só as linhas de texto válidas. */
export function resolveSituations(course: Course): string[] {
  const raw = course.metadata?.situations
  return Array.isArray(raw)
    ? raw
        .filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
        .map((line) => line.trim().slice(0, 120))
        .slice(0, 6)
    : []
}

/** URL da página de vendas (funil) — `metadata.salesPageUrl` string não-vazia, senão `null`. */
export function resolveSalesPageUrl(course: Course): string | null {
  if (course.status === 'archived') return null
  const raw = course.metadata?.salesPageUrl
  return typeof raw === 'string' && raw.length > 0 ? raw : null
}

/**
 * Blocos que ESTE curso libera no Estúdio livre quando o aluno satisfaz o critério
 * atual (bônus Kids: conclusão; demais: conclusão + Mural) —
 * `metadata.studioUnlockBlocks` (jsonb, SEM migração; mesmo padrão do `salesPageUrl`).
 * É o mesmo formato da lista `allowBlocks` da aula, só que no CURSO:
 * a paleta do aluno passa a ser a UNIÃO dos cursos que ele já conquistou, em vez de
 * um conjunto fixo por nível. Lista vazia/ausente = este curso não libera nada. Sem
 * reserva desde 02/10/2026: quem não conquistou bloco nenhum tem o Estúdio livre trancado
 * (`kidsStudioTier`/`adultStudioTier` no member-shell).
 * Tolerante a lixo: só strings não-vazias entram, e a ordem é preservada sem repetir.
 */
export function resolveStudioUnlockBlocks(course: Course): string[] {
  const raw = course.metadata?.studioUnlockBlocks
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0) seen.add(item)
  }
  return [...seen]
}

/** Classificação do curso feita pelo aluno (nota 1–5 em passos de 0.5). */
export interface CourseRatingView {
  rating: number
  comment: string | null
  feedbackAnswers: CourseFeedbackAnswers | null
  createdAt: string
  updatedAt: string
}

export function toCourseRatingView(r: CourseRating): CourseRatingView {
  return {
    rating: r.ratingHalf / 2,
    comment: r.comment,
    feedbackAnswers: r.feedbackAnswers,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }
}

export interface LessonOutlineView {
  id: string
  slug: string
  title: string
  sortOrder: number
  estimatedMinutes: number | null
  completed: boolean
  /**
   * Trava sequencial (estilo Duolingo): `true` = a aula ainda está bloqueada
   * porque uma aula publicada anterior não foi concluída. Sempre `false` quando o
   * curso tem a trava desligada, para equipe interna, ou se a aula já foi concluída.
   */
  locked: boolean
}

/**
 * Baú de fim de unidade na trilha. `null` fora da vitrine kids (o adulto não tem
 * trilha nem baú). Sem este campo, um F5 apagava a memória de que o baú já foi
 * aberto: o estado era derivado no cliente e não tinha como saber.
 */
export interface ModuleChestView {
  /** Todas as aulas publicadas da unidade concluídas: dá para abrir. */
  unlocked: boolean
  /** Já aberto. Contas antigas nascem `true` pela linha do ledger, sem backfill. */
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

export interface CourseDetailView {
  courseTools?: import('@sistemazero/core/course-tools').ToolConfig | null
  accessReason?: CourseAccessReason
  id: string
  milestones?: CourseMilestonesView
  showcaseLessonId?: string | null
  materialLessonIds?: string[]
  /** O curso tem certificado (um bloco de certificado publicado). Kids, para o Explorador. */
  hasCertificate?: boolean
  /** "Você vai entregar" (o texto da autora), ou `null`. */
  deliverable?: string | null
  /** "Situações e mudanças" (o curso usado como desafio); vazio sem elas. */
  situations?: string[]
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  /** Plataforma do curso (`adult` | `kids`) — o BFF pode validar/redirecionar. */
  audience: string
  /**
   * Revisão da A4 (Sistema Zero Escola): de onde vem o curso e o app de destino (Jornada única).
   * O BFF do Escola leva o curso à área certa (a Jornada ou a Formação). `null` = curso sem a
   * distribuição conhecida (objeto antigo).
   */
  origin: CourseOrigin | null
  destination: CourseDestination | null
  /** Dificuldade do curso (`iniciante` | `intermediario` | `avancado`). */
  level: string
  /** Eixo 2D/3D do curso (`2d` | `3d`) — par com `level` = degrau pedagógico. */
  track: string
  access: AccessView
  progress: CourseProgressView
  /** Aula-alvo do CTA "Continuar de onde parou" (ver `resolveContinueLesson`). */
  continueLessonId: string | null
  /** Classificação que ESTE aluno deu ao curso — `null` se ainda não classificou. */
  myRating: CourseRatingView | null
  /** URL da página de vendas (compartilhar) — `metadata.salesPageUrl`; `null` se não setada. */
  salesPageUrl: string | null
  /** Quem apresenta o curso: o nome e a foto do cabeçalho do curso (`null` = sem). */
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  modules: ModuleOutlineView[]
}

export function toCourseDetailView(
  course: Course,
  modules: ModuleWithLessons[],
  completedLessonIds: Set<string>,
  entitlement: EntitlementAggregate,
  progress: CourseProgressView,
  continueLessonId: string | null,
  myRating: CourseRating | null,
  // Aulas TRAVADAS pela trava sequencial (já resolvido pelo service: vazio quando a
  // trava está desligada ou para equipe interna). Default vazio = nada travado.
  lockedLessonIds: Set<string> = new Set(),
  /** Unidades cujo baú já foi aberto. `null` = curso sem trilha (adulto). */
  claimedUnitIds: Set<string> | null = null,
): CourseDetailView {
  return toCourseDetailViewWithAccess(
    course,
    modules,
    completedLessonIds,
    toAccessView(entitlement),
    progress,
    continueLessonId,
    myRating,
    lockedLessonIds,
    claimedUnitIds,
  )
}

export function toCourseDetailViewWithAccess(
  course: Course,
  modules: ModuleWithLessons[],
  completedLessonIds: Set<string>,
  access: AccessView,
  progress: CourseProgressView,
  continueLessonId: string | null,
  myRating: CourseRating | null,
  // Aulas TRAVADAS pela trava sequencial (já resolvido pelo service: vazio quando a
  // trava está desligada ou para equipe interna). Default vazio = nada travado.
  lockedLessonIds: Set<string> = new Set(),
  /** Unidades cujo baú já foi aberto. `null` = curso sem trilha (adulto). */
  claimedUnitIds: Set<string> | null = null,
): CourseDetailView {
  return {
    id: course.id,
    ...(course.courseTools?.enabled.length ? { courseTools: course.courseTools } : {}),
    deliverable: resolveDeliverable(course),
    situations: resolveSituations(course),
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    coverImageUrl: course.coverImageUrl,
    audience: course.audience,
    origin: course.origin ?? null,
    destination: course.destination ?? null,
    level: course.level,
    track: course.track,
    access,
    progress,
    continueLessonId,
    myRating: myRating ? toCourseRatingView(myRating) : null,
    salesPageUrl: resolveSalesPageUrl(course),
    ...presenterFields(course),
    modules: modules.map((m) => ({
      id: m.id,
      title: m.title,
      summary: m.summary,
      animation: m.animation ?? null,
      sortOrder: m.sortOrder,
      chest: claimedUnitIds
        ? {
            // Unidade sem aula publicada NUNCA libera: baú impossível não vira
            // prêmio grátis só porque a autora ainda não montou a unidade.
            unlocked: m.lessons.length > 0 && m.lessons.every((l) => completedLessonIds.has(l.id)),
            claimed: claimedUnitIds.has(m.id),
            xp: XP_VALUES.UNIT_COMPLETE,
            coins: COIN_VALUES.UNIT_COMPLETE,
          }
        : null,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        sortOrder: l.sortOrder,
        estimatedMinutes: l.estimatedMinutes,
        completed: completedLessonIds.has(l.id),
        locked: lockedLessonIds.has(l.id),
      })),
    })),
  }
}

/** Estado das tentativas do aluno num bloco de quiz (derivado do histórico). */
export interface QuizStateView {
  lastScore: number | null
  passed: boolean
  attemptsCount: number
  /** ISO; não-nulo só durante o cooldown após reprovar. */
  retryAvailableAt: string | null
}

/** Estado da entrega do aluno num bloco de estúdio (já enviou? quando? nota?). */
export interface StudioStateView {
  submitted: boolean
  /** ISO da última entrega; `null` se ainda não enviou. */
  submittedAt: string | null
  /**
   * O professor já conferiu ESTA entrega (o carimbo dele é posterior ao último
   * envio). Reenviar volta para `false` — a entrega nova ainda não foi olhada.
   */
  reviewed?: boolean
  /**
   * Impressão digital do conteúdo ENVIADO ("envio em dia"): o bloco compara com o projeto de
   * agora para avisar "mudou depois de enviar". `null` = sem conferência.
   */
  contentFingerprint?: string | null
}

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
  /**
   * Presente só em blocos de Pinta. MESMA forma do `studioState` (a entrega mora na mesma
   * tabela), em campo separado para o front não precisar adivinhar de qual bloco o estado é.
   */
  pintaState?: StudioStateView | null
  /** Presente só em blocos de Molda. Mesma forma do `studioState`, em campo próprio. */
  moldaState?: StudioStateView | null
  pensaState?: StudioStateView | null
  /**
   * Presente só em blocos de certificado, e só quando a aula NÃO tem progresso por seção (conta
   * da equipe, layout antigo): aí a tela recalcula os requisitos bloco a bloco e precisa saber se
   * o certificado já foi pego. Revogado conta como pego (reemitir devolve 410).
   */
  certificateState?: { issued: boolean } | null
  /**
   * Presente só no Conheça a aula: a criança já fez este tema em alguma aula (11/12/2026). O
   * cartão aparece como feito, com "Ver de novo", em vez de pedir de novo.
   */
  conhecaJaFeito?: boolean
  familyInterests?: FamilyInterestMap
}

/**
 * Anexo na visão do ALUNO — SEM `url`: a localização real (key do bucket privado
 * ou link externo) nunca chega ao browser. O download é pela rota autenticada do
 * community (que resolve via `AttachmentDownloadView` e aplica a marca d'água).
 */
export interface LessonAttachmentView {
  id: string
  label: string
  fileType: string | null
  sizeBytes: number | null
  sortOrder: number
}

/** Resolução de download (server↔server, BFF do community): localização real do anexo. */
export interface AttachmentDownloadView {
  label: string
  fileType: string | null
  sizeBytes: number | null
  /** `r2priv:<key>` (bucket privado) ou URL http(s) externa/legada. */
  storageRef: string
}

/** Resolução do PDF do bloco e-book (server↔server, BFF do community). */
export interface EbookDownloadView {
  title: string | null
  /** `r2priv:<key>` (bucket privado) ou URL http(s) externa/legada. */
  storageRef: string
}

export interface LessonDetailView {
  creatorBand?: import('@sistemazero/core/age-bands').AgeBand | null
  commerceAccessSource?: import('@sistemazero/core/commerce').CommerceAccessSource | null
  requirements?: LessonRequirement[]
  sections?: (Pick<
    LessonSection,
    'id' | 'title' | 'blockIds' | 'workspaceBlockId' | 'externalTool'
  > & {
    /** O objetivo da parte em uma frase (vem só quando a autora escreveu). */
    objective?: string
    /** A VISTA do critério: os objetivos sem a regra (`sectionCompletionView`). */
    completion?: SectionCompletionView
  })[]
  legacyLayout?: boolean
  structureRevision?: string | null
  sectionProgress?: SectionProgressView
  learningProgress?: LessonLearningProgress
  /** Orientação do player. A prévia editorial recebe a opção desligada. */
  videoBeforeActivity?: boolean
  id: string
  slug: string
  title: string
  moduleId: string
  courseSlug: string
  estimatedMinutes: number | null
  completed: boolean
  /** Posição de reprodução salva (segundos) — `null` se nunca assistiu. */
  positionSeconds: number | null
  blocks: LessonBlockView[]
  attachments: LessonAttachmentView[]
}

export function toLessonDetailView(
  lesson: LessonWithContent,
  courseSlug: string,
  completed: boolean,
  positionSeconds: number | null,
  quizStates: Map<string, QuizStateView> = new Map(),
  studioStates: Map<string, StudioStateView> = new Map(),
  privileged = false,
): LessonDetailView {
  // Aula EM PRODUÇÃO ("em breve"): o aluno recebe SÓ o recado — os demais blocos e
  // os ANEXOS não saem do servidor. Esconder na UI não bastaria: o conteúdo
  // inacabado viajaria no payload e qualquer um o leria no devtools. A EQUIPE vê a
  // aula inteira (é como a autoria confere pelo "Ver como aluno"). O gate da
  // conclusão vive no mark-lesson-complete; aqui é só a projeção.
  const comingSoon = hasComingSoonBlock(lesson.blocks) && !privileged
  let visibleBlocks = lesson.blocks
  if (comingSoon) {
    // Cada vídeo pendente pode trazer o mesmo recado. Preserve a primeira ocorrência
    // na ordem da aula e os textos diferentes. A prévia mantém os blocos originais.
    const messages = new Set<string>()
    visibleBlocks = lesson.blocks.filter(({ content }) => {
      if (content.kind !== 'coming_soon') return false
      const message = content.message?.trim() ?? ''
      if (messages.has(message)) return false
      messages.add(message)
      return true
    })
  }
  const anexos = new Map(lesson.attachments.map((a) => [a.id, a]))

  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    moduleId: lesson.moduleId,
    courseSlug,
    estimatedMinutes: lesson.estimatedMinutes,
    completed,
    positionSeconds,
    blocks: visibleBlocks.map((b) => {
      if (b.content.kind === 'interactive')
        return {
          id: b.id,
          kind: b.kind,
          sortOrder: b.sortOrder,
          blockRevision: b.contentRevision,
          content: publicInteractiveBlock(b.content),
        }
      // Quiz: NUNCA envia o gabarito (correctChoiceIds/explanation) ao aluno —
      // a projeção member-facing remove e anexa o estado das tentativas.
      if (b.content.kind === 'quiz') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: toMemberFacingQuizContent(b.content),
          quizState: quizStates.get(b.id) ?? {
            lastScore: null,
            passed: false,
            attemptsCount: 0,
            retryAvailableAt: null,
          },
        }
      }
      // E-book: o id do anexo também fica no servidor. O community resolve o PDF
      // pela rota autenticada e serve com marca d'água.
      if (b.content.kind === 'ebook') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: {
            kind: 'ebook' as const,
            ...(b.content.title ? { title: b.content.title } : {}),
          },
        }
      }
      // Estúdio: a config (initialProject/level/allowlist) NÃO é segredo — o aluno
      // precisa dela para montar o editor. Anexa só o estado da entrega (já enviou?).
      // ⚠️ O GABARITO da professora nunca sai (nem para a equipe: a view é a do aluno), e a
      // `activity` de conteúdo antigo (a auto-correção que saiu em 18/10/2026) também não.
      if (b.content.kind === 'studio') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: toMemberFacingStudioContent(b.content),
          studioState: studioStates.get(b.id) ?? { submitted: false, submittedAt: null },
        }
      }
      // Pinta: mesma régua do Estúdio — a config (desenho inicial + ferramentas liberadas) vai
      // inteira ao aluno, porque é o que monta o editor. O estado vem no campo PRÓPRIO
      // `pintaState`: os dois blocos podem coexistir na mesma aula, e o front escolhe o
      // renderizador pelo `kind`, não por qual estado veio preenchido.
      if (b.content.kind === 'pinta') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: b.content,
          pintaState: studioStates.get(b.id) ?? { submitted: false, submittedAt: null },
        }
      }
      // Molda: a config inteira (como começa, nome, faixa, teto, vaga) vai ao aluno; o estado vem
      // no campo PRÓPRIO `moldaState`, pela mesma razão do Pinta.
      if (b.content.kind === 'pensa') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: b.content,
          pensaState: studioStates.get(b.id) ?? { submitted: false, submittedAt: null },
        }
      }
      if (b.content.kind === 'molda') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: b.content,
          moldaState: studioStates.get(b.id) ?? { submitted: false, submittedAt: null },
        }
      }
      // Materiais complementares: o item de ARQUIVO guarda só o id do anexo, então é aqui que o
      // rótulo, o tipo e o tamanho entram — lidos do anexo da aula, que é quem guarda o arquivo.
      // ⚠️⚠️ A localização real (`r2priv:<key>`) segue sem sair do servidor: o download é pela
      // rota autenticada de anexo, a MESMA que aplica a marca d'água por aluno. ⚠️ Item cujo anexo
      // foi apagado SOME, em vez de virar uma linha morta que a criança clica e nada baixa.
      if (b.content.kind === 'materials') {
        return {
          id: b.id,
          blockRevision: b.contentRevision,
          kind: b.kind,
          sortOrder: b.sortOrder,
          content: {
            ...b.content,
            items: b.content.items.flatMap((item): MaterialItem[] => {
              if (item.kind !== 'file') return [item]
              const anexo = anexos.get(item.attachmentId)
              if (!anexo) return []
              return [
                {
                  ...item,
                  label: item.label?.trim() || anexo.label,
                  fileType: anexo.fileType,
                  sizeBytes: anexo.sizeBytes,
                },
              ]
            }),
          },
        }
      }
      return {
        id: b.id,
        blockRevision: b.contentRevision,
        kind: b.kind,
        sortOrder: b.sortOrder,
        content: b.content,
      }
    }),
    // Anexo é conteúdo baixável da aula — numa aula "em breve" ele some junto.
    attachments: (comingSoon ? [] : lesson.attachments).map((a) => ({
      id: a.id,
      label: a.label,
      fileType: a.fileType,
      sizeBytes: a.sizeBytes,
      sortOrder: a.sortOrder,
    })),
  }
}
