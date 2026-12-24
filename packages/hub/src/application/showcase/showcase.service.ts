import { createHash } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  CREATOR_SHOWCASE_SLUGS,
  canonicalJson,
  creativeToolAccessRef,
  creatorCommunityAccessRef,
} from '@sistemazero/core/creations'
import {
  PublicPortfolioCursorSchema,
  PublicPortfolioPageSchema,
} from '@sistemazero/core/hub-access'
import {
  INSTITUTION_WALL_CHANNEL,
  type InstitutionGrade,
  parseInstitutionWallSlug,
  type WallKind,
} from '@sistemazero/core/institutions'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { normalizarOrigem, type OrigemDoPost } from '@sistemazero/core/mural/origem'
import {
  conviteDoJogo,
  modelosDoMural,
  pilotoMural,
  type TriagemMural,
} from '@sistemazero/core/mural/triagem'
import { StudioPublicProjectMetadataSchema } from '@sistemazero/core/studio/public-metadata'
import {
  STUDIO_UNRELEASED_EXTENSION_IDS,
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
} from '@sistemazero/core/studio/unreleased-extensions'
import {
  AccessUnavailableError,
  ChannelNotFoundError,
  PostingNotAllowedError,
  PublicationConsentUnavailableError,
  ShowcaseMoveNotAllowedError,
  ShowcaseNotFoundError,
  ShowcaseOtherWallError,
  SocialPublicationRefusedError,
  SpaceNotFoundError,
  WallClosedError,
  WallGradeMissingError,
} from '../../domain/hub-errors'
import {
  type HubSubjectSnapshot,
  hubSubjectSnapshot,
} from '../../domain/identity/hub-general-context'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import type { PublicationConsentSource } from '../../domain/ports/publication-consent.port'
import {
  noopPublicationWithdrawalNotifier,
  type PublicationWithdrawalNotifier,
} from '../../domain/ports/publication-withdrawal-notifier.port'
import type {
  StudioReservationInput,
  StudioReservationOutcome,
} from '../../domain/ports/studio-reservation-repository.port'
import type {
  CreateShowcaseThreadInput,
  ThreadRepository,
} from '../../domain/ports/thread-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import {
  captureLearningPublicationAuthority,
  type LearningPublicationAuthority,
  learningPublicationIdentityKey,
  learningPublicationNotification,
  learningPublicationOriginAccountId,
} from '../../domain/showcase/learning-publication-authority'
import { studentWallLink, studentWallSegment } from '../../domain/space/institution-wall'
import type { Channel, Space } from '../../domain/space/space'
import {
  sanitizeAuthorship,
  type Thread,
  type ThreadAuthorship,
  type ThreadStudioMeta,
} from '../../domain/thread/thread'
import type {
  AccessResolutionService,
  AccountCommunityAccess,
  Actor,
} from '../access/access-resolution.service'
import { requireHubGeneralActor } from '../access/general-actor'
import { AdultAuthorNames } from '../adult-author-names'
import { type ThreadView, toThreadView } from '../mappers/thread-views'
import { PublicAuthorIdentities } from '../public-author-identities'
import { threadSlug } from '../slug'

const MAX_TITLE = 300
const MAX_BODY = 50_000
const MAX_DISPLAY_NAME = 120
/** Descrição kid-driven no card da parede (plain text, ≤1 parágrafo). */
const MAX_STUDIO_DESCRIPTION = 280
/**
 * Ref do produto vendável "Estúdio Completo" (= slug do produto/curso no catálogo;
 * `entitlement.courseRef`). Quem possui acessa o editor E pode publicar do estúdio
 * standalone. Fixo como `MURAL_SPACE_SLUG`/`showcaseChannelSlug` — muda junto com o catálogo.
 */
const STUDIO_STANDALONE_ACCESS_REF = 'estudio-completo'
/**
 * Ref do produto "Clube dos Criadores" — junto do Estúdio, é a POSSE exigida p/
 * participar do DESAFIO do mês (decisão da usuária: game jam MENSAL só p/ quem
 * tem os dois). Fixa como o slug do produto no catálogo/hub.
 */
const CHALLENGE_CLUB_REF = 'clube-dos-criadores'
const MURAL_VISITOR_REF = 'mural-dos-criadores-visitante'
const MURAL_FULL_REF = 'mural-dos-criadores'

const CHALLENGE_KEY_RE = /^m:\d{4}-\d{2}$/
// `m:YYYY-MM` do mês civil de São Paulo — MESMA régua do members (challenges.ts).
const SP_MONTH_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
})
function currentChallengeKey(now: Date): string {
  return `m:${SP_MONTH_FORMAT.format(now)}`
}

/** Teto de ids de extensão gravados no metadado (espelha o DTO). */
const MAX_STUDIO_META_EXTENSIONS = 8

/**
 * Saneia o metadado do projeto (dedupe + teto — a forma já passou pelo DTO).
 * COSMÉTICO por contrato: alimenta o selo de nível do remix no card; o gate real
 * é a checagem do cliente sobre o snapshot jogável + a trava do próprio Estúdio.
 */
function sanitizeStudioMeta(meta: ThreadStudioMeta | null | undefined): ThreadStudioMeta | null {
  if (!meta) return null
  // Segunda barreira (a recusa principal é no BFF): extensão ainda em construção (Multiplayer,
  // 06/12/2026) não vira post. Conferido antes do teto, sobre a lista inteira que chegou.
  if (meta.extensions.some((id) => STUDIO_UNRELEASED_EXTENSION_IDS.includes(id.trim())))
    throw new ValidationError(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
  const extensions = [...new Set(meta.extensions.map((id) => id.trim()).filter(Boolean))].slice(
    0,
    MAX_STUDIO_META_EXTENSIONS,
  )
  const parsed = StudioPublicProjectMetadataSchema.safeParse({
    pro: meta.pro === true,
    extensions,
    ...(meta.programmingLanguage ? { programmingLanguage: meta.programmingLanguage } : {}),
    ...(meta.runtime
      ? {
          runtime: {
            profileId: meta.runtime.profileId,
            releaseId: meta.runtime.releaseId,
            manifestSha256: meta.runtime.manifestSha256,
          },
        }
      : {}),
  })
  if (!parsed.success) throw new ValidationError('Metadados do projeto inválidos.')
  return parsed.data
}

export interface CreateShowcaseCommand {
  targetAgeBand?: AgeBand
  /** Slug do servidor do Mural (ex.: `mural-dos-criadores`). */
  spaceSlug: string
  /** Aula + bloco do projeto — o hub re-confere a elegibilidade no members por eles. */
  lessonId: string
  blockId: string
  /** Capa CAPTURADA (print do jogo) já no R2 público; `null` → cai na capa padrão do members. */
  coverImageUrl: string | null
}

export interface CreateShowcaseFromStudioCommand {
  triagem?: TriagemMural
  targetAgeBand?: AgeBand
  reservationId?: string
  snapshotHash?: string
  publisher: { authorId: string; accountId: string; audience: 'kids' | 'adult' }
  spaceSlug: string
  lessonId: string
  blockId: string
  coverImageUrl: string | null
  /** Descrição escrita/editada pela criança (≤280 chars). Vira o `body` do post. */
  description: string
  /** Id público do artefato jogável (UUID) — vira o link /jogar/<playId>. */
  playId: string
  /** Chave de idempotência gerada no cliente (UUID) — dedup-a duplo-clique/retry. */
  clientIdempotencyKey: string
  /** Metadado do projeto ({pro, extensions[]}) — selo de nível do remix (cosmético). */
  studioMeta?: ThreadStudioMeta | null
  /** A autoria escrita pela criança (decisão, créditos, ajuda do Zappy); ausente = sem o quadro. */
  authorship?: ThreadAuthorship | null
  /**
   * "De onde veio" dos recursos do projeto (Construtor). Cosmético, como o `studioMeta`: o
   * service normaliza e o que não for uma origem válida vira `null` (o post sai sem a linha).
   */
  origem?: OrigemDoPost | null
}

export interface CreateStandaloneShowcaseCommand {
  triagem?: TriagemMural
  targetAgeBand?: AgeBand
  reservationId?: string
  snapshotHash?: string
  publisher: { authorId: string; accountId: string; audience: 'kids' | 'adult' }
  liveWorkspace?: { id: string; revision: number; playId?: string; publicationToken: string }
  spaceSlug: string
  /** Título escrito pela criança (= nome do projeto). NÃO há título autoritativo (sem aula). */
  title: string
  /** Descrição escrita/editada pela criança (≤280 chars). Vira o `body` do post. */
  description: string
  coverImageUrl: string | null
  /** Id público do artefato jogável (UUID) — vira o link /jogar/<playId>. */
  playId: string
  /** Chave de idempotência gerada no cliente (UUID) — dedup-a duplo-clique/retry. */
  clientIdempotencyKey: string
  /**
   * Tag do DESAFIO do mês (`m:YYYY-MM`) — o hub VALIDA (posse Clube+Estúdio + mês
   * corrente em SP) e, reprovada, grava o post SEM a tag (drop silencioso: a
   * publicação da criança NUNCA falha por causa do desafio).
   */
  challengeKey?: string | null
  /** Metadado do projeto ({pro, extensions[]}) — selo de nível do remix (cosmético). */
  studioMeta?: ThreadStudioMeta | null
  /** A autoria escrita pela criança (decisão, créditos, ajuda do Zappy); ausente = sem o quadro. */
  authorship?: ThreadAuthorship | null
  /**
   * "De onde veio" dos recursos do projeto (Construtor). Cosmético, como o `studioMeta`: o
   * service normaliza e o que não for uma origem válida vira `null` (o post sai sem a linha).
   */
  origem?: OrigemDoPost | null
  /**
   * Id do projeto no Estúdio livre: com ele, republicar o mesmo projeto ATUALIZA o post.
   * Ausente (cliente antigo) = cada publicação cria um post, como antes.
   */
  sourceProjectId?: string | null
  /** Link local de uma publicação antiga do projeto (Pro/Python) — adoção do post antigo. */
  adoptPlayId?: string | null
  /** "Publicar como jogo novo": cria um post e passa a ele o vínculo do projeto. */
  asNewPost?: boolean
}

/** Qual projeto o status do botão Compartilhar pergunta (o post vem só do próprio autor). */
export type ShowcaseSourceQuery =
  | { kind: 'lesson'; lessonId: string; blockId: string }
  | { kind: 'free'; spaceSlug: string; projectId: string; adoptPlayId?: string | null }
  | { kind: 'live'; workspaceId: string }

type PublishMode = 'prepare' | 'finalize' | 'update'

/** Trocar de mural (lote 17, seção 4.4): qual jogo do próprio autor e para qual mural. */
export interface MoveShowcaseCommand {
  targetAgeBand?: AgeBand
  playId: string
  spaceSlug: string
}

/** O destino resolvido da vitrine (lote 17: a marca do mural decide tudo do destino Kids). */
interface ShowcaseDestination {
  space: Space
  channel: Channel
  /** A marca do espaço (`criadores`, `instituicao`; `null` só na Mostra adulta sem marca). */
  wall: WallKind | null
  /** O ano do vínculo, só no mural da escola. */
  authorGrade: InstitutionGrade | null
}

interface DestinationOptions {
  modeloConferido?: boolean
  /** A oficina ao vivo e a auto-publicação antiga só vão ao Mural dos Criadores (regra adotada 63). */
  creatorsOnly?: boolean
  /** A oficina ao vivo não passa pela guarda do Mural dos Criadores (a vaga é por criança). */
  skipCreatorsGuard?: boolean
}

/**
 * Auto-publicação de um post de PROJETO no Mural dos Criadores.
 *
 * ⚠️ A rota `POST /hub/internal/showcase-thread` é alcançável por QUALQUER conta ativa
 * na borda (o BFF publica em nome da criança, sem role), então o `x-internal-token`
 * injetado pelo gateway NÃO é uma fronteira de confiança real e o CORPO não é confiável.
 * Por isso o hub:
 *  1. RE-VALIDA a elegibilidade no members (S2S, fail-closed): só publica quem REALMENTE
 *     concluiu o projeto (entrega existe) — fecha o "projeto fake/não concluído".
 *  2. usa o conteúdo AUTORITATIVO do members (título/resumo/audiência/curso/cadeia) —
 *     o corpo não dita título/resumo.
 *  3. tira o `authorDisplayName` do HEADER confiável do gateway (perfil), não do corpo.
 *  4. DERIVA a idempotência no servidor (`autor:curso:cadeia`) — sem chave forjável.
 * Continua ignorando `postingPolicy: 'staff_only'` (a criança não posta livre, mas o
 * projeto concluído vira post) e exige que o destino seja um space KIDS com canal curado.
 */
export class ShowcaseService {
  private readonly identities: PublicAuthorIdentities
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly threads: ThreadRepository,
    private readonly members: MembersGateway,
    private readonly clock: () => Date,
    private readonly newId: () => string,
    /** Acesso: o publicar do mural da instituição (lote 17) e o interagir da Mostra adulta. */
    private readonly access: AccessResolutionService,
    options: {
      /** Slug do canal que recebe os posts de vitrine no Mural dos Criadores (`parede`). */
      channelSlug?: string
      /** Slugs das Mostras ADULTAS (destino adulto). */
      adultWalls?: ReadonlySet<string>
      /**
       * P1-14: escolha do responsável sobre publicar nos espaços do Sistema Zero. Sem fonte
       * configurada, a composição usa uma fonte indisponível e a publicação infantil fica fechada.
       */
      consent?: PublicationConsentSource
      /**
       * Qualifica o ator com a identidade ATUAL (o mesmo `ResolveHubGeneralActorService` das rotas
       * gerais). O `AccessResolutionService` só resolve licença com essa identidade; sem ela, a
       * Mostra adulta `community_gated` recusaria toda publicação.
       */
      qualifyActor?: (actor: Actor) => Promise<Actor>
      /** Apelido público atual do adulto (Auth): nome da publicação e da leitura. */
      adultNames?: AdultAuthorNames
      /** MP-25: o post de vitrine que saiu do ar avisa as salas da publicação (Multiplayer). */
      publications?: PublicationWithdrawalNotifier
    } = {},
  ) {
    this.adultNames = options.adultNames ?? new AdultAuthorNames()
    this.identities = new PublicAuthorIdentities(members, this.adultNames)
    this.showcaseChannelSlug = options.channelSlug ?? 'parede'
    this.adultWalls = options.adultWalls ?? new Set()
    this.consent = options.consent
    this.qualifyActor = options.qualifyActor
    this.publications = options.publications ?? noopPublicationWithdrawalNotifier
  }
  private readonly adultNames: AdultAuthorNames
  private readonly showcaseChannelSlug: string
  private readonly adultWalls: ReadonlySet<string>
  private readonly consent: PublicationConsentSource | undefined
  private readonly qualifyActor: ((actor: Actor) => Promise<Actor>) | undefined
  private readonly publications: PublicationWithdrawalNotifier

  private async publicationMetadata(
    actor: Actor,
    spaceSlug: string,
    input?: ThreadStudioMeta | null,
  ): Promise<ThreadStudioMeta | null> {
    const metadata = sanitizeStudioMeta(input)
    if (
      !actor.privileged ||
      actor.userId !== actor.accountId ||
      (spaceSlug !== CREATOR_SHOWCASE_SLUGS.adult && spaceSlug !== CREATOR_SHOWCASE_SLUGS.kids)
    )
      return metadata
    const qualified = await this.accessActor(actor)
    const identity = qualified.currentIdentity
    identity?.assertCurrent()
    if (
      !qualified.privileged ||
      identity?.kind !== 'adult_account' ||
      !['admin', 'superadmin', 'staff'].includes(identity.currentRole)
    )
      return metadata
    return { ...(metadata ?? { pro: false, extensions: [] }), teamGame: true }
  }

  /**
   * O ator com a identidade atual para a conferência de licença do destino adulto. As rotas de
   * publicação entregam o ator dos cabeçalhos; a licença da Mostra adulta precisa da sessão
   * qualificada. Sem sessão no pedido (a consulta S2S de disponibilidade) nada há a qualificar: o
   * ator segue como veio e uma Mostra `community_gated` continua fechada para ele.
   */
  private async accessActor(actor: Actor): Promise<Actor> {
    if (actor.currentIdentity || !actor.learningActor || !this.qualifyActor) return actor
    return this.qualifyActor(actor)
  }

  /**
   * O Mural dos Criadores exige autorização vigente. Pendência ou recusa → 403 com a entrega
   * privada como alternativa; fonte indisponível → 503, nada publicado. O mural da instituição
   * segue a regra dele (F2). Equipe interna não passa por aqui.
   */
  private async assertPublicationConsent(actor: Actor) {
    if (!this.consent || !actor.kidsContext || actor.privileged) return
    const state = await this.consent.current(actor.userId)
    if (state === 'pending')
      throw new SocialPublicationRefusedError(
        'Para mostrar no Mural, peça à sua família que autorize a publicação. Você ainda pode enviar o projeto só para a equipe.',
      )
    if (state === 'denied') throw new SocialPublicationRefusedError()
    if (state === 'temporarily_unavailable') throw new PublicationConsentUnavailableError()
  }

  /** O BFF dos alunos atesta a versão e a decisão da família, nunca o formulário.
   * A autorização vigente já foi consultada em resolveShowcaseDestination.
   * As outras vitrines e o protocolo anterior continuam com as regras próprias. */
  private statusDoEstudio(
    actor: Actor,
    destination: ShowcaseDestination,
    cmd: CreateShowcaseFromStudioCommand | CreateStandaloneShowcaseCommand,
  ): 'visible' | 'pending' {
    if (actor.privileged || destination.space.audience !== 'kids') return 'visible'
    if (
      !cmd.triagem ||
      !pilotoMural(process.env) ||
      destination.space.slug !== CREATOR_SHOWCASE_SLUGS.kids ||
      destination.wall !== 'criadores' ||
      !actor.kidsContext ||
      !this.consent
    )
      return 'pending'
    const { pedido, modelo } = cmd.triagem
    // Um pedido antigo não substitui a verificação atual, nem o novo aceite.
    if (
      !pedido &&
      modelo &&
      'title' in cmd &&
      !cmd.liveWorkspace &&
      cmd.sourceProjectId &&
      !cmd.authorship &&
      !cmd.origem?.length &&
      !cmd.coverImageUrl &&
      cmd.studioMeta?.programmingLanguage === 'javascript' &&
      !cmd.studioMeta.pro &&
      !cmd.studioMeta.extensions.length &&
      cmd.description === conviteDoJogo &&
      modelosDoMural.some(([title, key]) => title === cmd.title && key === modelo)
    )
      return 'visible'
    throw new PostingNotAllowedError('Confira a apresentação e envie esta versão novamente.')
  }

  private reservationInput(
    actor: Actor,
    cmd: CreateShowcaseFromStudioCommand | CreateStandaloneShowcaseCommand,
    input: CreateShowcaseThreadInput,
    context: string,
  ): StudioReservationInput {
    if (!cmd.snapshotHash || !/^[a-f0-9]{64}$/.test(cmd.snapshotHash))
      throw new ValidationError('Snapshot da publicação inválido.')
    const audience = cmd.publisher.audience
    return {
      ...(input.learningAuthority ? { learningAuthority: input.learningAuthority } : {}),
      id: this.newId(),
      authorId: actor.userId,
      accountId: input.learningAuthority
        ? learningPublicationOriginAccountId(input.learningAuthority)
        : actor.accountId,
      audience,
      context,
      scopeKey: createHash('sha256')
        .update(
          input.learningAuthority
            ? canonicalJson([
                'studio-reservation:native:v1',
                learningPublicationIdentityKey(input.learningAuthority),
                context,
                cmd.clientIdempotencyKey,
              ])
            : canonicalJson([
                audience,
                actor.userId,
                actor.accountId,
                context,
                cmd.clientIdempotencyKey,
              ]),
        )
        .digest('hex'),
      idempotencyKey: input.idempotencyKey,
      expectedChannelId: input.channelId,
      expectedPublishedBand: input.publishedKidsBand ?? null,
      semanticHash: createHash('sha256')
        .update(
          canonicalJson({
            context,
            snapshotHash: cmd.snapshotHash,
            ...(cmd.triagem ? { triagem: cmd.triagem } : {}),
            channelId: input.channelId,
            publishedKidsBand: input.publishedKidsBand ?? null,
            title: input.title,
            description: input.body,
            studioMeta: input.studioMeta ?? null,
            challengeKey: 'challengeKey' in cmd ? (cmd.challengeKey ?? null) : null,
            // Só quando há origem: a reserva preparada antes desta coluna mantém o mesmo hash.
            ...(input.origem != null ? { origem: input.origem } : {}),
          }),
        )
        .digest('hex'),
      snapshotHash: cmd.snapshotHash,
      ...('liveWorkspace' in cmd && cmd.liveWorkspace
        ? { livePlayId: cmd.liveWorkspace.playId ?? cmd.playId }
        : {}),
      now: new Date(input.now.getTime()),
    }
  }
  private modoDeEnvio(actor: Actor, space: ShowcaseDestination['space'], modeloConferido = false) {
    return modeloConferido &&
      pilotoMural(process.env) &&
      actor.kidsContext &&
      this.consent &&
      space.slug === CREATOR_SHOWCASE_SLUGS.kids &&
      space.wallKind === 'criadores' &&
      !space.institution &&
      space.audience === 'kids'
      ? 'read'
      : 'publish'
  }

  private async assertPublicationDestination(
    actor: Actor,
    thread: Thread,
    channelId: string,
    expectedBand?: AgeBand | null,
    modeloConferido = false,
  ) {
    const space = await this.read.findSpaceByChannelId(thread.channelId)
    if (
      thread.channelId !== channelId ||
      (expectedBand !== undefined && (thread.publishedKidsBand ?? null) !== expectedBand) ||
      !space ||
      !(await this.access.cohortAllows(
        await this.accessActor(actor),
        space,
        this.modoDeEnvio(actor, space, modeloConferido),
      )) ||
      !(await this.access.threadInAudience(await this.accessActor(actor), space, thread))
    )
      throw new PostingNotAllowedError(
        'A faixa ou o destino mudou. Prepare uma nova publicação; o histórico foi preservado.',
      )
  }
  private async reservationView(
    outcome: StudioReservationOutcome,
    audience: 'kids' | 'adult',
    actor: Actor,
    channelId: string,
    expectedBand?: AgeBand | null,
    modeloConferido = false,
  ) {
    if ('thread' in outcome && outcome.thread)
      await this.assertPublicationDestination(
        actor,
        outcome.thread,
        channelId,
        expectedBand,
        modeloConferido,
      )
    if (outcome.state === 'finalized')
      return {
        ...outcome,
        thread: toThreadView(await this.identities.one(outcome.thread, audience)),
      }
    if (outcome.state === 'retired')
      return {
        ...outcome,
        thread: outcome.thread
          ? toThreadView(await this.identities.one(outcome.thread, audience))
          : null,
      }
    return outcome
  }
  async prepareFromStudio(actor: Actor, cmd: CreateShowcaseFromStudioCommand) {
    const result = await this.executeFromStudio(actor, cmd, 'prepare')
    if (!('state' in result)) throw new Error('Invalid publication preparation')
    return result
  }
  async createFromStudio(
    actor: Actor,
    cmd: CreateShowcaseFromStudioCommand,
  ): Promise<{ thread: ThreadView; deduped: boolean }> {
    const result = await this.executeFromStudio(actor, cmd, 'finalize')
    if ('state' in result || 'updated' in result)
      throw new Error('Invalid publication finalization')
    return result
  }
  /** Republicar o mesmo projeto da aula: atualiza o post (mesmas guardas da criação). */
  async updateFromStudio(actor: Actor, cmd: CreateShowcaseFromStudioCommand) {
    const result = await this.executeFromStudio(actor, cmd, 'update')
    if (!('updated' in result)) throw new Error('Invalid publication update')
    return result
  }
  async prepareStandaloneShowcase(actor: Actor, cmd: CreateStandaloneShowcaseCommand) {
    const result = await this.executeStandaloneShowcase(actor, cmd, 'prepare')
    if (!('state' in result)) throw new Error('Invalid publication preparation')
    return result
  }
  async createStandaloneShowcase(
    actor: Actor,
    cmd: CreateStandaloneShowcaseCommand,
  ): Promise<{ thread: ThreadView; deduped: boolean }> {
    const result = await this.executeStandaloneShowcase(actor, cmd, 'finalize')
    if ('state' in result || 'updated' in result)
      throw new Error('Invalid publication finalization')
    return result
  }
  /** Republicar o mesmo projeto do Estúdio livre ou da oficina: atualiza o post. */
  async updateStandaloneShowcase(actor: Actor, cmd: CreateStandaloneShowcaseCommand) {
    const result = await this.executeStandaloneShowcase(actor, cmd, 'update')
    if (!('updated' in result)) throw new Error('Invalid publication update')
    return result
  }

  /**
   * O post que hoje representa o projeto do próprio ator (ou `null`). Só leitura de
   * identidade: não publica nada, então não repete as guardas de posse — o post já é
   * dele. Na aula, sem entrega (inelegível) não há o que compartilhar: `null`.
   */
  async showcaseSource(actor: Actor, query: ShowcaseSourceQuery) {
    if (query.kind === 'lesson') {
      this.assertLearningActor(actor)
      const elig = await this.members.getShowcaseEligibility({
        actor: actor.learningActor,
        userId: actor.userId,
        accountId: actor.accountId,
        lessonId: query.lessonId,
        blockId: query.blockId,
        privileged: actor.privileged,
      })
      if (!elig.eligible) return { thread: null, wall: null }
      if (!elig.authority) throw new AccessUnavailableError()
      const current = captureLearningPublicationAuthority(
        elig.authority,
        { authorId: actor.userId, accountId: actor.accountId, courseId: elig.courseId },
        this.clock,
      )
      const found = await this.existingSource(
        actor,
        this.lessonSourceKey(current.authority, elig.courseId, elig.chain ?? query.blockId),
        {
          context: this.lessonContext(query.lessonId, query.blockId),
          learningAuthority: current.authority,
        },
      )
      current.assertCurrent()
      return { thread: found?.thread ?? null, wall: found?.wall ?? null }
    }
    if (query.kind === 'live') {
      const found = await this.existingSource(
        actor,
        this.liveSourceKey(actor, query.workspaceId),
        {},
      )
      return { thread: found?.thread ?? null, wall: found?.wall ?? null }
    }
    const audience: 'adult' | 'kids' = this.adultWalls.has(query.spaceSlug) ? 'adult' : 'kids'
    const found = await this.existingSource(
      actor,
      this.freeSourceKey(actor, audience, query.projectId),
      { playId: query.adoptPlayId ?? undefined },
    )
    return { thread: found?.thread ?? null, wall: found?.wall ?? null }
  }

  /**
   * Quais destes projetos do Estúdio livre do PRÓPRIO ator estão no Mural (o Meu acervo do
   * Construtor, proposta visual de 11/12/2026): uma consulta só pelas chaves dos projetos, sem
   * adoção de post antigo (a leitura não grava nada). Volta só o que tem post, com o mural, o estado
   * e o link de jogar; o BFF monta o endereço do post.
   */
  async showcaseSources(actor: Actor, query: { spaceSlug: string; projectIds: readonly string[] }) {
    actor = await this.accessActor(actor)
    requireHubGeneralActor(actor).assertCurrent()
    const audience: 'adult' | 'kids' = this.adultWalls.has(query.spaceSlug) ? 'adult' : 'kids'
    const byKey = new Map(
      [...new Set(query.projectIds)].map((projectId) => [
        this.freeSourceKey(actor, audience, projectId),
        projectId,
      ]),
    )
    const rows = await this.threads.findShowcaseSourcesByKeys(actor.userId, [...byKey.keys()])
    // Os murais dos posts (quase sempre um ou dois): uma leitura por mural, não por post.
    const walls = new Map<string, string | null>()
    for (const channelId of new Set(rows.map((row) => row.channelId))) {
      const space = await this.read.findSpaceByChannelId(channelId)
      walls.set(channelId, space?.slug ?? null)
    }
    return {
      items: rows.flatMap((row) => {
        const projectId = byKey.get(row.sourceKey)
        const wall = walls.get(row.channelId)
        return projectId && wall
          ? [
              {
                projectId,
                threadId: row.threadId,
                playId: row.playId,
                status: row.status,
                wall: { slug: wall },
              },
            ]
          : []
      }),
    }
  }

  /**
   * Trocar o jogo de mural (lote 17, seção 4.4; regra adotada 64). O destino passa pela MESMA
   * régua da publicação (`resolveShowcaseDestination`), sem exigir acesso ao mural de origem: a
   * criança tira o jogo de um mural que deixou de ver. O MESMO post muda de canal (o link de
   * jogar, as jogadas, a capa e as versões vão junto); os comentários e as reações ficam para trás.
   * Nenhum aviso ao members: o marco da Jornada já foi gravado na primeira publicação.
   */
  async moveShowcase(actor: Actor, cmd: MoveShowcaseCommand) {
    actor = await this.accessActor(actor)
    requireHubGeneralActor(actor).assertCurrent()
    const thread = await this.threads.findShowcaseByAuthorPlayId(actor.userId, cmd.playId)
    if (!thread) throw new ShowcaseNotFoundError()
    const from = await this.read.findSpaceByChannelId(thread.channelId)
    if (
      from?.audience !== 'kids' ||
      (!from.institution &&
        (!(await this.access.cohortAllows(actor, from, 'publish')) ||
          !(await this.access.threadInAudience(actor, from, thread))))
    )
      throw new ShowcaseMoveNotAllowedError('Este jogo não pode mudar de mural.')
    // Só post no ar: trocar de mural não pode ser um jeito de fugir da moderação.
    if (thread.status !== 'visible') throw new ShowcaseMoveNotAllowedError()
    const destination = await this.resolveShowcaseDestination(cmd.spaceSlug, 'kids', actor)
    const wall = { slug: destination.space.slug }
    if (destination.channel.id === thread.channelId)
      return { moved: false, thread: await this.view(thread, 'kids'), wall }
    const result = await this.threads.moveShowcaseThread({
      threadId: thread.id,
      authorId: actor.userId,
      toChannelId: destination.channel.id,
      publishedKidsBand: await this.access.publicationBand(
        actor,
        destination.space,
        cmd.targetAgeBand ?? thread.publishedKidsBand ?? undefined,
      ),
      status: !actor.privileged && destination.space.audience === 'kids' ? 'pending' : 'visible',
      authorGrade: destination.authorGrade,
      now: this.clock(),
    })
    if (!result) throw new ShowcaseMoveNotAllowedError()
    requireHubGeneralActor(actor).assertCurrent()
    return { moved: true, thread: await this.view(result.thread, 'kids'), wall }
  }

  private async view(thread: Thread, audience: 'adult' | 'kids') {
    return toThreadView(await this.identities.one(thread, audience))
  }

  /** O mural (slug do servidor) de um post; o servidor existe sempre (FK em cascata). */
  private async wallOf(thread: Pick<Thread, 'channelId'>): Promise<{ slug: string }> {
    const space = await this.read.findSpaceByChannelId(thread.channelId)
    if (!space) throw new Error('O post de vitrine não tem servidor.')
    return { slug: space.slug }
  }

  /**
   * "Publicar como jogo novo" só no mural do post de agora (lote 17, seção 4.3): com o post em
   * outro mural, o mesmo jogo ficaria em dois murais.
   */
  private async assertNewPostSameWall(actor: Actor, sourceKey: string, destination: Space) {
    const current = await this.threads.findShowcaseBySourceKey(sourceKey)
    if (!current || current.authorId !== actor.userId) return
    const wall = await this.read.findSpaceByChannelId(current.channelId)
    if (wall && wall.id !== destination.id) throw new ShowcaseOtherWallError()
  }

  /** Só o Members, depois da autorização atual do responsável. Ocultar preserva o projeto
   * e mantém a reserva da fonte, inclusive para uma repetição do envio. */
  async retirarPelaFamilia({
    profileId,
    playId,
    validUntil,
  }: {
    profileId: string
    playId: string
    validUntil: string
  }) {
    if (!pilotoMural(process.env)) throw new ShowcaseNotFoundError()
    const thread = await this.threads.findShowcaseByAuthorPlayId(profileId, playId)
    const space = thread && (await this.read.findSpaceByChannelId(thread.channelId))
    if (
      !thread ||
      thread.authorId !== profileId ||
      thread.playId !== playId ||
      !thread.isShowcase ||
      !space ||
      space.audience !== 'kids' ||
      space.slug !== CREATOR_SHOWCASE_SLUGS.kids ||
      space.institution ||
      !(Date.parse(validUntil) > this.clock().getTime())
    )
      return { retirado: false, playId }
    const retirado =
      thread.status === 'hidden' ||
      (await this.threads.setThreadStatus(thread.id, 'hidden', ['visible'], this.clock(), false, {
        kind: 'channel',
        channelId: thread.channelId,
      })) === 'updated'
    // MP-25: o jogo saiu do Mural; as salas abertas dele conferem já (repetir não faz mal).
    if (retirado) this.publications.withdrawn({ playId, status: 'hidden' })
    return { retirado, playId }
  }

  /** Restaurar uma versão antiga do jogo também conta como atualização (selo). */
  async touchShowcase(actor: Actor, playId: string) {
    const thread = await this.threads.findShowcaseByAuthorPlayId(actor.userId, playId)
    const space = thread ? await this.read.findSpaceByChannelId(thread.channelId) : null
    if (
      !space ||
      !(await this.access.cohortAllows(await this.accessActor(actor), space, 'publish')) ||
      !thread ||
      !(await this.access.threadInAudience(await this.accessActor(actor), space, thread))
    )
      return { touched: false }
    return { touched: await this.threads.touchShowcaseGame(actor.userId, playId, this.clock()) }
  }

  private sourceKey(actor: Actor, parts: readonly string[]) {
    return createHash('sha256')
      .update(canonicalJson(['showcase-source:v1', actor.userId, ...parts]))
      .digest('hex')
  }
  private lessonSourceKey(
    authority: LearningPublicationAuthority,
    courseId: string,
    chainOrBlock: string,
  ) {
    return createHash('sha256')
      .update(
        canonicalJson([
          'showcase-source:native:v1',
          learningPublicationIdentityKey(authority),
          'lesson',
          courseId,
          chainOrBlock,
        ]),
      )
      .digest('hex')
  }
  private liveSourceKey(actor: Actor, workspaceId: string) {
    return this.sourceKey(actor, ['live', workspaceId])
  }
  private freeSourceKey(actor: Actor, audience: 'adult' | 'kids', projectId: string) {
    return this.sourceKey(actor, ['free', audience, projectId])
  }
  private lessonContext(lessonId: string, blockId: string) {
    return canonicalJson({ kind: 'lesson', lessonId, blockId })
  }

  /** Post atual do projeto; adota um post antigo do próprio autor quando ainda não há vínculo. */
  private async existingSource(
    actor: Actor,
    sourceKey: string,
    adopt: { context?: string; playId?: string; learningAuthority?: LearningPublicationAuthority },
  ) {
    actor = await this.accessActor(actor)
    requireHubGeneralActor(actor).assertCurrent()
    let thread = await this.threads.findShowcaseBySourceKey(sourceKey, adopt.learningAuthority)
    if (!thread && adopt.context) {
      const legacy = await this.threads.findFinalizedReservationThread(actor.userId, adopt.context)
      if (legacy?.playId)
        thread = await this.threads.adoptShowcaseSource(
          actor.userId,
          legacy.playId,
          sourceKey,
          adopt.learningAuthority,
        )
    }
    if (!thread && adopt.playId)
      thread = await this.threads.adoptShowcaseSource(
        actor.userId,
        adopt.playId,
        sourceKey,
        adopt.learningAuthority,
      )
    if (!thread?.playId || thread.authorId !== actor.userId) return null
    if (actor.kidsContext && thread.status === 'hidden' && pilotoMural(process.env))
      throw new PostingNotAllowedError('Este jogo foi retirado do Mural.')
    const space = await this.read.findSpaceByChannelId(thread.channelId)
    if (
      !space ||
      (!space.institution &&
        (!(await this.access.cohortAllows(actor, space)) ||
          !(await this.access.threadInAudience(actor, space, thread))))
    )
      return null
    requireHubGeneralActor(actor).assertCurrent()
    return {
      state: 'existing' as const,
      playId: thread.playId,
      thread: toThreadView(thread),
      // Lote 17: o mural do post de agora (o BFF troca de mural quando a criança escolhe outro).
      wall: await this.wallOf(thread),
    }
  }

  private async applyUpdate(
    actor: Actor,
    sourceKey: string,
    input: {
      expectedChannelId: string
      expectedPublishedBand?: AgeBand | null
      status?: 'pending' | 'visible'
      playId: string
      title?: string
      body: string
      coverImageUrl: string | null
      studioMeta: ThreadStudioMeta | null
      authorship?: ThreadAuthorship | null
      origem: OrigemDoPost | null
      learningAuthority?: LearningPublicationAuthority
    },
  ) {
    const current = input.learningAuthority
      ? captureLearningPublicationAuthority(
          input.learningAuthority,
          { authorId: actor.userId, accountId: actor.accountId },
          this.clock,
        )
      : null
    const mutationAt = current ? new Date(current.assertCurrent()) : this.clock()
    const result = await this.threads.updateShowcaseThread({
      ...(current ? { learningAuthority: current.authority } : {}),
      authorId: actor.userId,
      sourceKey,
      playId: input.playId,
      expectedChannelId: input.expectedChannelId,
      expectedPublishedBand: input.expectedPublishedBand,
      status: input.status,
      ...(input.title ? { title: input.title } : {}),
      body: input.body,
      coverImageUrl: input.coverImageUrl,
      studioMeta: input.studioMeta,
      ...(input.authorship !== undefined ? { authorship: input.authorship } : {}),
      origem: input.origem,
      now: mutationAt,
    })
    if (!result) throw new PostingNotAllowedError('Esta publicação não pode mais ser atualizada')
    // Sem notificação ao members: atualizar não é publicar de novo (sem XP, marco nem desafio).
    return {
      thread: toThreadView(result.thread),
      previousCoverUrl: result.previousCoverUrl,
      updated: true as const,
    }
  }

  private assertLearningActor(actor: Actor) {
    if (!actor.learningActor)
      throw new PostingNotAllowedError('Entre na sessão de estudo para compartilhar esta aula.')
  }

  /**
   * A Mostra adulta está aberta para a conta? (consulta S2S do Members, para as missões de publicar.)
   * Com `learningActor` (a sessão da conta adulta que o Members recebeu), o ator é qualificado como
   * nas rotas de publicar, e a licença da Mostra `community_gated` é resolvida de verdade. Sem ele,
   * ou com outra conta, uma Mostra fechada responde `false` (achado 3 do Hub).
   */
  async adultCommunityAvailable(
    userId: string,
    accountId: string,
    learningActor?: unknown,
  ): Promise<boolean> {
    if (userId !== accountId) return false
    let session: LearningDeliveryActor | undefined
    if (learningActor !== undefined) {
      const parsed = LearningDeliveryActorSchema.safeParse(learningActor)
      if (
        !parsed.success ||
        parsed.data.kind !== 'adult_account' ||
        parsed.data.accountId !== accountId
      )
        return false
      session = parsed.data
    }
    const actor: Actor = {
      ...(session ? { learningActor: session } : {}),
      userId,
      accountId,
      displayName: 'Criador',
      profilePublic: false,
      privileged: false,
      role: 'customer',
      status: 'active',
      kidsContext: false,
      institutions: [],
    }
    try {
      await this.resolveShowcaseDestination(CREATOR_SHOWCASE_SLUGS.adult, 'adult', actor)
      return true
    } catch {
      return false
    }
  }

  /**
   * Quem pode publicar no Mural dos Criadores (Kids), além da elegibilidade do projeto:
   * - o curso presenteado pode ser concluído, mas a visita ao Mural não autoriza publicar;
   * - degrau da família (29/11/2026, Famílias e Escolas, lote 12): a conta com APENAS matrículas
   *   da instituição e/ou do plano pelo código não publica (o Mural dos Criadores é do plano de
   *   R$ 97). Trava negativa: `fullPlan` ausente (members anterior) não fecha nada.
   * A equipe (`privileged`) passa; a publicação da oficina ao vivo (`liveWorkspace`) não chama
   * esta guarda (a vaga da oficina é um produto à parte, por criança).
   */
  private async assertNotVisitorOnly(
    actor: Actor,
    space: Space,
    audience: 'adult' | 'kids' = 'kids',
  ): Promise<void> {
    if (audience === 'adult') return
    if (actor.privileged) return
    let access: AccountCommunityAccess
    try {
      access = await this.access.accountCommunityAccess(
        await this.accessActor(actor),
        [MURAL_VISITOR_REF, MURAL_FULL_REF],
        space,
      )
    } catch {
      throw new AccessUnavailableError()
    }
    if (access.familyCommunity) return
    if (access.allocationRequired) {
      if (access.profileSpaceAccess?.publishRefs.has(MURAL_FULL_REF) !== true)
        throw new PostingNotAllowedError('O acesso deste perfil não permite publicar neste mural')
      return
    }
    if (
      access.communities.has(MURAL_VISITOR_REF) &&
      !access.communities.has(MURAL_FULL_REF) &&
      !access.hasMasterKids
    )
      throw new PostingNotAllowedError(
        'O acesso de visitante permite ver e jogar, mas não publicar no Mural',
      )
    if (access.fullPlan === false)
      throw new PostingNotAllowedError(
        'Publicar no Mural dos Criadores não está disponível no acesso desta conta',
      )
  }

  /**
   * Destino da vitrine (FONTE ÚNICA das 3 publicações): o Mural é um space KIDS
   * cuja parede é um canal `staff_only` (curado pelo admin) E está na allowlist de
   * slugs. Barra injeção cross-vitrine (servidores adultos), num futuro space
   * curado kids que NÃO seja a parede, e em canal de postagem livre.
   * ⚠️ Esta é a invariante de segurança do destino — NÃO afrouxar.
   */
  private assertAdultActor(actor: Actor) {
    if (actor.userId !== actor.accountId || actor.kidsContext)
      throw new PostingNotAllowedError('A publicação adulta exige uma conta de aluno adulto')
  }

  private async adultCreatorState(actor: Actor) {
    this.assertAdultActor(actor)
    const state = await this.members.getAdultCreatorState?.(actor.userId)
    if (!state) throw new AccessUnavailableError()
    return state
  }

  /**
   * O destino da vitrine (FONTE ÚNICA de todas as publicações e da troca de mural). Kids (lote 17):
   * a marca do espaço decide tudo, e um espaço Kids curado sem a marca segue recusado.
   * - `criadores`: o canal `parede` `staff_only` e a guarda do Mural dos Criadores
   *   (`assertNotVisitorOnly`, que antes rodava ANTES do destino e fecharia o mural da instituição
   *   para a criança do plano pelo código);
   * - `instituicao`: `institutionWallAccess(...).publish` pelo vínculo do token; recusa com o mesmo
   *   `WALL_CLOSED` para outra instituição, mural desligado, pausado ou sem autorização; escola sem
   *   ano, `WALL_GRADE_MISSING`; o canal é o do segmento (escola) ou `parede`.
   * Adulto: a Mostra configurada, como antes.
   * ⚠️ Esta é a invariante de segurança do destino — NÃO afrouxar.
   */
  private async resolveShowcaseDestination(
    spaceSlug: string,
    audience: 'adult' | 'kids',
    actor: Actor,
    options: DestinationOptions = {},
  ): Promise<ShowcaseDestination> {
    const space = await this.read.findActiveSpaceBySlug(spaceSlug)
    if (!space) {
      // O mural de instituição que não existe (ou já saiu do ar) responde como o mural fechado:
      // nem a existência de outro mural se confirma.
      if (audience === 'kids' && parseInstitutionWallSlug(spaceSlug)) throw new WallClosedError()
      throw new SpaceNotFoundError()
    }
    if (audience === 'adult') {
      this.assertAdultActor(actor)
      if (!this.adultWalls.has(space.slug))
        throw new PostingNotAllowedError('Destino adulto não configurado')
      if (space.audience !== audience)
        throw new PostingNotAllowedError(
          'O projeto e o destino precisam pertencer ao mesmo público',
        )
      const channel = await this.curatedChannel(space)
      if (!(await this.access.canInteractChannel(await this.accessActor(actor), space, channel)))
        throw new PostingNotAllowedError('Sem acesso para publicar nesta mostra adulta')
      return { space, channel, wall: space.wallKind, authorGrade: null }
    }
    // A marca do mural no lugar da lista em variável: não basta ser kids + staff_only.
    if (!space.wallKind) throw new PostingNotAllowedError('Destino não é uma parede de vitrine')
    if (space.audience !== audience)
      throw new PostingNotAllowedError('O projeto e o destino precisam pertencer ao mesmo público')
    if (space.wallKind === 'criadores') {
      // Só este fluxo pode mostrar um jogo da Faísca. Conversas e outros murais não mudam.
      if (
        !(await this.access.cohortAllows(
          await this.accessActor(actor),
          space,
          this.modoDeEnvio(actor, space, options.modeloConferido),
        ))
      )
        throw new PostingNotAllowedError('Este destino não permite a publicação deste perfil.')
      if (!options.skipCreatorsGuard) await this.assertNotVisitorOnly(actor, space, audience)
      await this.assertPublicationConsent(actor)
      return {
        space,
        channel: await this.curatedChannel(space),
        wall: 'criadores',
        authorGrade: null,
      }
    }
    if (options.creatorsOnly)
      throw new PostingNotAllowedError('Esta publicação só vai ao Mural dos Criadores')
    const institution = space.institution
    const link = studentWallLink(space, actor.institutions)
    if (!institution || !link) throw new WallClosedError()
    if (!(await this.access.wallAccess(actor, space)).publish) throw new WallClosedError()
    const segment = institution.kind === 'escola' ? studentWallSegment(link) : null
    if (institution.kind === 'escola' && !segment) throw new WallGradeMissingError()
    const channels = await this.read.listActiveChannels(space.id)
    const channel =
      institution.kind === 'escola'
        ? channels.find((c) => c.segment === segment)
        : channels.find((c) => c.slug === INSTITUTION_WALL_CHANNEL && c.segment === null)
    if (channel?.postingPolicy !== 'staff_only') throw new WallClosedError()
    if (!(await this.access.wallAccess(actor, space, channel)).publish) throw new WallClosedError()
    return {
      space,
      channel,
      wall: 'instituicao',
      authorGrade: institution.kind === 'escola' ? (link.g ?? null) : null,
    }
  }

  /** O canal curado (`parede`, `staff_only`) do Mural dos Criadores e da Mostra adulta. */
  private async curatedChannel(space: Space): Promise<Channel> {
    const channels = await this.read.listActiveChannels(space.id)
    const channel = channels.find((c) => c.slug === this.showcaseChannelSlug)
    if (!channel) throw new ChannelNotFoundError()
    if (channel.postingPolicy !== 'staff_only') {
      throw new PostingNotAllowedError('A vitrine só publica na parede curada (staff_only)')
    }
    return channel
  }

  async create(
    actor: Actor,
    cmd: CreateShowcaseCommand,
  ): Promise<{ thread: ThreadView; deduped: boolean }> {
    // 1+2. Elegibilidade + conteúdo autoritativo (acesso pela CONTA, entrega pelo PERFIL).
    this.assertLearningActor(actor)
    const elig = await this.members.getShowcaseEligibility({
      actor: actor.learningActor,
      userId: actor.userId,
      accountId: actor.accountId,
      lessonId: cmd.lessonId,
      blockId: cmd.blockId,
      // Equipe (chave-mestra virtual) publica no Mural p/ TESTAR o fluxo — o members
      // honra o `privileged` (como já faz na rota de aluno). Aluno comum = false.
      privileged: actor.privileged,
    })
    if (!elig.eligible) throw new PostingNotAllowedError('Projeto não elegível para o Mural')
    if (!elig.authority) throw new AccessUnavailableError()
    const current = captureLearningPublicationAuthority(
      elig.authority,
      { authorId: actor.userId, accountId: actor.accountId, courseId: elig.courseId },
      this.clock,
    )
    const publicationAccountId =
      current.source.identity.kind === 'learner_profile'
        ? current.source.identity.creatorAccountSnapshotId
        : current.source.identity.accountId

    // Destino: a auto-publicação antiga (ressalva do lote 17) só vai ao Mural dos Criadores, com a
    // guarda dele dentro do destino (ver helper).
    const { space, channel } = await this.resolveShowcaseDestination(
      cmd.spaceSlug,
      elig.audience,
      actor,
      {
        creatorsOnly: true,
      },
    )

    const title = elig.title.trim()
    const body = elig.summary.trim()
    const adultIdentity = elig.audience === 'adult' ? await this.adultCreatorState(actor) : null
    // Adulto (e equipe sem perfil): o apelido do Auth; perfil: o nome do cabeçalho.
    const displayName = (await this.adultNames.forPublication(actor)).trim()
    if (!title || title.length > MAX_TITLE) throw new PostingNotAllowedError('Título inválido')
    if (!body || body.length > MAX_BODY) throw new PostingNotAllowedError('Resumo inválido')
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) {
      throw new PostingNotAllowedError('Nome do autor inválido')
    }

    // 3. Capa capturada (BFF→R2) OU a padrão do admin (members). A parede é infantil
    // e servida em HTTPS — só aceitamos capa https (o `defaultCoverUrl` do members
    // admite `http://`); capa não-https vira `null` (sem capa) em vez de mixed content.
    const resolvedCover = cmd.coverImageUrl ?? elig.defaultCoverUrl
    const coverImageUrl = resolvedCover?.startsWith('https://') ? resolvedCover : null
    // 4. Idempotência derivada no servidor (sem chave forjável). Em projeto de CADEIA
    // usamos o nome da cadeia (re-publicar a cadeia dedupe); em projeto AVULSO (sem
    // cadeia) o `blockId` desambigua — senão dois avulsos do MESMO curso colidiriam
    // na chave `autor:curso:` e o 2º some da parede (deduped silencioso).
    const idempotencyKey = createHash('sha256')
      .update(
        canonicalJson([
          'showcase-publish:native:v1',
          learningPublicationIdentityKey(current.authority),
          elig.courseId,
          elig.chain ?? cmd.blockId,
          channel.id,
        ]),
      )
      .digest('hex')

    const id = this.newId()
    const { thread, deduped } = await this.threads.createShowcaseThread({
      learningAuthority: current.authority,
      id,
      channelId: channel.id,
      publishedKidsBand: await this.access.publicationBand(
        await this.accessActor(actor),
        space,
        cmd.targetAgeBand,
      ),
      status: !actor.privileged && space.audience === 'kids' ? 'pending' : 'visible',
      authorId: actor.userId,
      authorAccountId: publicationAccountId,
      authorDisplayName: displayName,
      authorPublic: adultIdentity?.publicEnabled ?? actor.profilePublic,
      title,
      slug: threadSlug(title, id),
      body,
      coverImageUrl,
      playId: null,
      coursePublication: {
        userId: actor.userId,
        accountId: publicationAccountId,
        courseId: elig.courseId,
        audience: elig.audience,
      },
      idempotencyKey,
      now: new Date(current.assertCurrent()),
    })
    // Nível do aluno: avisa o members que este curso foi publicado no Mural (best-effort,
    // idempotente por user+curso; nunca derruba a publicação). Notifica mesmo no deduped —
    // recupera uma notificação que falhou na 1ª publicação (a 1ª talvez não tenha gravado).
    // FIRE-AND-FORGET (não `await`): a thread já está salva; bloquear a resposta aqui
    // penduraria o "Publicar no Mural" por segundos se o members estivesse lento/fora (o
    // método tem retries internos). O nível do aluno é consistência eventual — o marco
    // grava em background (idempotente) e a UI o reflete na próxima leitura. NUNCA lança.
    if (thread.status === 'visible')
      void this.members.notifyShowcasePublished(
        learningPublicationNotification(current.authority, thread),
      )
    return { thread: toThreadView(await this.identities.one(thread, elig.audience)), deduped }
  }

  /**
   * Link público `/jogar/:playId` só vale enquanto o post do Mural segue visível.
   * `countHit` funde o incremento de `playsCount` na MESMA ida (o BFF já deduplicou
   * por ip:playId — o hub não conhece o IP real de quem joga).
   *
   * Marco de PLAYS (retenção pós-cursos, 07/2026): quando o hit faz o contador cruzar
   * EXATAMENTE 10 ou 100 (o UPDATE é atômico — cada hit vê um valor distinto, o
   * crossing dispara 1 vez), avisa o members em fire-and-forget best-effort → badge
   * plays-10/plays-100 (+ troféu) para o AUTOR do jogo. Falha do webhook = perda
   * aceitável de vaidade (o retry interno de 3 tentativas mitiga).
   */
  async isPlayable(
    playId: string,
    countHit = false,
    audience: 'adult' | 'kids' = 'kids',
  ): Promise<{
    visible: boolean
    authorDisplayName: string | null
    authorId: string | null
    authorAccountId: string | null
  }> {
    const res = await this.threads.hasVisibleShowcasePlayId(playId, countHit, audience)
    if (
      countHit &&
      res.visible &&
      res.authorId &&
      (res.playsCount === 10 || res.playsCount === 100)
    ) {
      void this.members.notifyPlaysMilestone({
        userId: res.authorId,
        // Vitrines legadas não têm o snapshot da conta → cai no próprio perfil
        // (inócuo: o marco é amount 0 e nunca toca o perfil de gamificação).
        accountId: res.authorAccountId ?? res.authorId,
        audience,
        playId,
        milestone: res.playsCount,
      })
    }
    // `authorId` alimenta SÓ o play-check S2S (validação do remix) — a rota pública
    // do /jogar segue expondo apenas visible + 1º nome.
    const identity = res.authorId
      ? await this.identities.one(
          {
            authorId: res.authorId,
            authorSubject: res.authorSubject ?? null,
            authorAccountId: res.authorAccountId ?? null,
            authorDisplayName: res.authorDisplayName,
            authorPublic: false,
          },
          audience,
        )
      : null
    return {
      visible: res.visible,
      authorDisplayName: identity?.authorDisplayName ?? null,
      authorId: res.authorId,
      // MP-26: a conta do autor para a regra de hospedagem (só o S2S; a rota pública não expõe).
      authorAccountId: res.authorAccountId ?? null,
    }
  }

  /** The cleanup job must distinguish a reversible hide from a deleted post. */
  showcaseCoverReference(playId: string, audience: 'adult' | 'kids') {
    return this.threads.showcaseCoverReference(playId, audience)
  }

  /** Jornada do aluno: quantos jogos publicados (visíveis) + soma das jogadas. */
  async myShowcaseStats(actor: Actor): Promise<{ published: number; plays: number }> {
    // `authorId` das threads de vitrine é o PERFIL (actor.userId) — mesma identidade
    // usada na criação; a agregação nunca vaza dados de outros autores.
    return this.threads.showcaseStatsByAuthor(actor.userId)
  }

  /** Publicações recentes do próprio perfil; sem fonte, capa ou identidade de terceiros. */
  async myPlayableShowcase(actor: Actor): Promise<{ jogos: { playId: string; titulo: string }[] }> {
    const rows = await this.threads.listShowcaseByAuthor(
      actor.userId,
      24,
      actor.kidsContext ? 'kids' : 'adult',
    )
    const vistos = new Set<string>()
    return {
      jogos: rows.flatMap((row) => {
        if (!row.playId || vistos.has(row.playId)) return []
        vistos.add(row.playId)
        return [{ playId: row.playId, titulo: row.title }]
      }),
    }
  }

  /**
   * Perfil público kids: TODOS os jogos de vitrine visíveis de UM perfil, com CAPA.
   * S2S members→hub (rota HMAC, NUNCA exposta no gateway) — o members resolve o
   * profileId e só monta a seção num perfil PÚBLICO (opt-in dos pais). Os jogos já
   * são públicos (a página `/jogar` é aberta), então não há dado sensível aqui.
   */
  async publicPortfolio(profileId: string, inputCursor?: string) {
    if (!this.threads.publicPortfolio) throw new AccessUnavailableError()
    let cursor: { at: string; id: string } | null = null
    if (inputCursor) {
      try {
        const parsed = PublicPortfolioCursorSchema.parse(
          JSON.parse(Buffer.from(inputCursor, 'base64url').toString('utf8')),
        )
        if (parsed.profileId !== profileId) throw new Error('Wrong portfolio')
        cursor = parsed
      } catch {
        throw new ValidationError('Atualize a lista de projetos para continuar.')
      }
    }
    const result = await this.threads.publicPortfolio(profileId, cursor, 24)
    const last = result.items.at(-1)
    return PublicPortfolioPageSchema.parse({
      profileId,
      items: result.items.map((row) => ({
        publicationKey: createHash('sha256').update(row.id).digest('hex'),
        title: row.title,
        playId: row.playId,
        coverUrl: row.coverImageUrl,
        publishedAt: row.createdAt.toISOString(),
        ageBand: row.publishedKidsBand,
      })),
      nextCursor:
        result.hasMore && last
          ? Buffer.from(
              JSON.stringify({ version: 1, profileId, at: last.cursorAt, id: last.id }),
            ).toString('base64url')
          : null,
    })
  }

  async listShowcaseByAuthor(
    authorId: string,
    limit: number,
    audience: 'adult' | 'kids' = 'kids',
  ): Promise<
    Array<{ title: string; playId: string | null; coverImageUrl: string | null; createdAt: Date }>
  > {
    // Lote 17 (regra adotada 67): o perfil público só lê murais SEM instituição.
    return this.threads.listShowcaseByAuthor(authorId, limit, audience, 'public')
  }

  /**
   * Publicação KID-DRIVEN a partir do botão "Compartilhar" do Estúdio: a criança
   * escreve a DESCRIÇÃO (rascunho da IA, editado) e o projeto ganha um LINK PÚBLICO
   * de jogar (`playId`). Reusa TODAS as guardas de `create` (elegibilidade S2S
   * fail-closed, destino kids+parede curada, autor do header) — NÃO afrouxar. Duas
   * divergências DELIBERADAS: o `body` é a descrição da criança (não o resumo do
   * admin) e a idempotência inclui o `clientIdempotencyKey` (re-publicar depois =
   * post NOVO, imutável; duplo-clique/retry do MESMO ato dedup-a). O TÍTULO continua
   * AUTORITATIVO do members (defesa em profundidade — a parede é curada).
   */
  private async executeFromStudio(
    actor: Actor,
    cmd: CreateShowcaseFromStudioCommand,
    mode: PublishMode,
  ) {
    actor = { ...actor }
    cmd = structuredClone(cmd)
    if (cmd.publisher.authorId !== actor.userId || cmd.publisher.accountId !== actor.accountId)
      throw new PostingNotAllowedError('Autor da publicação divergente')
    this.assertLearningActor(actor)
    const elig = await this.members.getShowcaseEligibility({
      actor: actor.learningActor,
      userId: actor.userId,
      accountId: actor.accountId,
      lessonId: cmd.lessonId,
      blockId: cmd.blockId,
      // Equipe (chave-mestra virtual) publica no Mural p/ TESTAR o fluxo — o members
      // honra o `privileged` (como já faz na rota de aluno). Aluno comum = false.
      privileged: actor.privileged,
    })
    if (!elig.eligible) throw new PostingNotAllowedError('Projeto não elegível para o Mural')
    if (cmd.publisher.audience !== elig.audience)
      throw new PostingNotAllowedError('Audiência da publicação divergente')
    if (!elig.authority) throw new AccessUnavailableError()
    const current = captureLearningPublicationAuthority(
      elig.authority,
      { authorId: actor.userId, accountId: actor.accountId, courseId: elig.courseId },
      this.clock,
    )
    const publicationAccountId =
      current.source.identity.kind === 'learner_profile'
        ? current.source.identity.creatorAccountSnapshotId
        : current.source.identity.accountId

    // Destino (lote 17): o Mural dos Criadores (com a guarda dele) ou o mural da instituição pelo
    // vínculo. A elegibilidade da aula vale para qualquer mural.
    const destination = await this.resolveShowcaseDestination(cmd.spaceSlug, elig.audience, actor)
    const channel = destination.channel

    // Título AUTORITATIVO do admin; corpo = descrição da criança (limitada).
    const title = elig.title.trim()
    const body = cmd.description.trim()
    const adultIdentity = elig.audience === 'adult' ? await this.adultCreatorState(actor) : null
    // Adulto (e equipe sem perfil): o apelido do Auth; perfil: o nome do cabeçalho.
    const displayName = (await this.adultNames.forPublication(actor)).trim()
    if (!title || title.length > MAX_TITLE) throw new PostingNotAllowedError('Título inválido')
    if (!body || body.length > MAX_STUDIO_DESCRIPTION) {
      throw new PostingNotAllowedError('Descrição inválida')
    }
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) {
      throw new PostingNotAllowedError('Nome do autor inválido')
    }

    const resolvedCover = cmd.coverImageUrl ?? elig.defaultCoverUrl
    const coverImageUrl = resolvedCover?.startsWith('https://') ? resolvedCover : null

    // Idempotência inclui o clientKey: duplo-clique/retry do MESMO ato dedup-a;
    // republicar depois (clientKey novo) = post NOVO (imutabilidade = post novo).
    const idempotencyKey = createHash('sha256')
      .update(
        canonicalJson([
          'showcase-publish:native:v1',
          learningPublicationIdentityKey(current.authority),
          elig.courseId,
          elig.chain ?? cmd.blockId,
          cmd.clientIdempotencyKey,
        ]),
      )
      .digest('hex')

    const id = this.newId()
    const candidate: CreateShowcaseThreadInput = {
      learningAuthority: current.authority,
      id,
      channelId: channel.id,
      publishedKidsBand: await this.access.publicationBand(
        await this.accessActor(actor),
        destination.space,
        cmd.targetAgeBand,
      ),
      status: this.statusDoEstudio(actor, destination, cmd),
      authorId: actor.userId,
      authorAccountId: publicationAccountId,
      authorDisplayName: displayName,
      authorPublic: adultIdentity?.publicEnabled ?? actor.profilePublic,
      title,
      slug: threadSlug(title, id),
      body,
      coverImageUrl,
      playId: cmd.playId,
      studioMeta: await this.publicationMetadata(actor, destination.space.slug, cmd.studioMeta),
      authorship: sanitizeAuthorship(cmd.authorship),
      origem: normalizarOrigem(cmd.origem),
      coursePublication: {
        userId: actor.userId,
        accountId: publicationAccountId,
        courseId: elig.courseId,
        audience: elig.audience,
      },
      idempotencyKey,
      showcaseSourceKey: this.lessonSourceKey(
        current.authority,
        elig.courseId,
        elig.chain ?? cmd.blockId,
      ),
      authorGrade: destination.authorGrade,
      now: new Date(current.assertCurrent()),
    }
    const sourceKey = candidate.showcaseSourceKey as string
    if (mode === 'update')
      return this.applyUpdate(actor, sourceKey, {
        learningAuthority: current.authority,
        expectedChannelId: channel.id,
        expectedPublishedBand: candidate.publishedKidsBand ?? null,
        status: candidate.status,
        playId: cmd.playId,
        title,
        body,
        coverImageUrl: cmd.coverImageUrl,
        studioMeta: candidate.studioMeta ?? null,
        // Republicar sem os campos (Estúdio antigo) preserva a autoria; com eles, troca.
        ...(cmd.authorship !== undefined ? { authorship: candidate.authorship ?? null } : {}),
        origem: candidate.origem ?? null,
      })
    const prepare = mode === 'prepare'
    if (prepare) {
      const existing = await this.existingSource(actor, sourceKey, {
        context: this.lessonContext(cmd.lessonId, cmd.blockId),
        learningAuthority: current.authority,
      })
      current.assertCurrent()
      if (existing) return existing
    }
    const reservation = this.reservationInput(
      actor,
      cmd,
      candidate,
      this.lessonContext(cmd.lessonId, cmd.blockId),
    )
    if (prepare)
      return this.reservationView(
        await this.threads.prepareStudioPublication(reservation),
        elig.audience,
        actor,
        channel.id,
        candidate.publishedKidsBand ?? null,
      )
    if (!cmd.reservationId) throw new ValidationError('Prepare a publicação antes de finalizar.')
    const { thread, deduped } = await this.threads.finalizeStudioPublication(
      cmd.reservationId,
      reservation,
      candidate,
    )
    await this.assertPublicationDestination(
      actor,
      thread,
      channel.id,
      candidate.publishedKidsBand ?? null,
    )
    if (thread.status !== 'visible')
      return { thread: toThreadView(await this.identities.one(thread, elig.audience)), deduped }
    // Nível do aluno: mesma notificação best-effort do `create` (idempotente por user+curso).
    // FIRE-AND-FORGET (não `await`): a thread já está salva; bloquear a resposta aqui
    // penduraria o "Publicar no Mural" por segundos se o members estivesse lento/fora (o
    // método tem retries internos). O nível do aluno é consistência eventual — o marco
    // grava em background (idempotente) e a UI o reflete na próxima leitura. NUNCA lança.
    if (thread.status === 'visible')
      void this.members.notifyShowcasePublished(
        learningPublicationNotification(current.authority, thread),
      )
    return { thread: toThreadView(await this.identities.one(thread, elig.audience)), deduped }
  }

  /**
   * Publicação do ESTÚDIO COMPLETO (produto vendável, SEM aula): a criança cria um
   * projeto livre e o compartilha no Mural. NÃO há `lessonId`/`blockId` nem payload
   * autoritativo do members, então:
   *  - A ELEGIBILIDADE vira "a CONTA possui o produto do Estúdio"
   *    (`members.checkAccess([estudio-completo])`, fail-closed) — espelha o gate do
   *    próprio editor; barra quem alcança a rota na borda sem ter o produto.
   *  - `title` e `description` vêm da criança (sanitizados/limitados) — não há admin.
   *  - Autor do header confiável; destino kids + parede curada (mesmas guardas).
   *  - Idempotência = `autor:standalone:clientKey` (duplo-clique dedup-a; republicar = post novo).
   */
  private async executeStandaloneShowcase(
    actor: Actor,
    cmd: CreateStandaloneShowcaseCommand,
    mode: PublishMode,
  ) {
    actor = { ...actor }
    cmd = structuredClone(cmd)
    // Elegibilidade = posse do produto do Estúdio (acesso pela CONTA). Fail-closed:
    // um erro transitório no members NÃO libera a publicação (o gateway re-entrega).
    // Com tag de DESAFIO, a MESMA chamada também resolve a posse do Clube (1 ida).
    const audience: 'adult' | 'kids' = this.adultWalls.has(cmd.spaceSlug) ? 'adult' : 'kids'
    if (
      cmd.publisher.authorId !== actor.userId ||
      cmd.publisher.accountId !== actor.accountId ||
      cmd.publisher.audience !== audience
    )
      throw new PostingNotAllowedError('Autor da publicação divergente')
    if (audience === 'adult') {
      this.assertAdultActor(actor)
    }
    const adultIdentity = audience === 'adult' ? await this.adultCreatorState(actor) : null
    const studioRef = creativeToolAccessRef(STUDIO_STANDALONE_ACCESS_REF, audience)
    const clubRef = creatorCommunityAccessRef(CHALLENGE_CLUB_REF, audience)
    const wantsChallenge = !cmd.liveWorkspace && Boolean(cmd.challengeKey)
    const refs = wantsChallenge ? [studioRef, clubRef] : [studioRef]
    let owns = false
    let ownsClub = false
    if (cmd.liveWorkspace) {
      // A workshop grants only this saved project. It does not unlock the Studio product.
      const eligibility = await this.members.getLiveShowcaseEligibility({
        userId: actor.userId,
        accountId: actor.accountId,
        ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
        workspaceId: cmd.liveWorkspace.id,
        revision: cmd.liveWorkspace.revision,
        // Na atualização o token prova a revisão nova; o post mantém o próprio playId.
        playId: cmd.liveWorkspace.playId ?? cmd.playId,
        publicationToken: cmd.liveWorkspace.publicationToken,
      })
      owns = eligibility.eligible && (audience !== 'adult' || eligibility.audience === 'adult')
    } else if (actor.privileged) {
      // Equipe (chave-mestra virtual): passe livre p/ TESTAR a publicação (e o desafio)
      // sem comprar o produto — espelha o bypass da rota `/members/access` e da
      // elegibilidade por aula. O papel vem do gateway; aluno comum nunca é privileged.
      owns = true
      ownsClub = true
    } else {
      try {
        // C4 (o consumidor que faltava do S01): na sessão de perfil Kids, a posse do Estúdio é a
        // do PERFIL no Members (o perfil que veio da escola não herda a conta cheia da família).
        // O perfil legado (o id é o da conta) e o adulto seguem pela conta, como antes.
        const profileId =
          audience === 'kids' && actor.kidsContext === true && actor.userId !== actor.accountId
            ? actor.userId
            : undefined
        const access = await this.members.checkAccess(actor.accountId, refs, refs, profileId)
        const has = (ref: string) =>
          access.granted.includes(ref) ||
          access.communities.includes(ref) ||
          (audience === 'kids' ? access.hasMasterKids : access.hasMaster)
        owns = has(studioRef)
        ownsClub = has(clubRef)
      } catch {
        // Fail-closed EM AMBOS: erro transitório não libera publicar nem entrar no desafio.
        owns = false
        ownsClub = false
      }
    }
    if (!owns) throw new PostingNotAllowedError('Sem acesso ao Estúdio para publicar')
    if (audience === 'adult' && !actor.privileged && !cmd.liveWorkspace) {
      const capabilities = adultIdentity?.capabilities
      if (
        !capabilities?.includes('studio') ||
        (cmd.studioMeta?.pro && !capabilities.includes('pro'))
      )
        throw new PostingNotAllowedError('Sua conta ainda não tem a ferramenta deste projeto')
    }
    // Destino (lote 17): a oficina ao vivo só vai ao Mural dos Criadores e não passa pela guarda
    // dele (a vaga da oficina é por criança); o resto, o Mural dos Criadores (com a guarda) ou o
    // mural da instituição pelo vínculo.
    const destination = await this.resolveShowcaseDestination(
      cmd.spaceSlug,
      audience,
      actor,
      cmd.liveWorkspace
        ? { creatorsOnly: true, skipCreatorsGuard: true }
        : { modeloConferido: Boolean(cmd.triagem?.modelo) },
    )
    const channel = destination.channel

    // Tag do desafio: formato + mês CORRENTE (SP, recomputado aqui — o corpo não
    // dita o mês) + posse do Clube. Reprovada → post SEM a tag (drop SILENCIOSO:
    // a publicação da criança nunca falha por causa do desafio).
    // O desafio é do mês da 1ª publicação: atualizar nunca entra, sai ou troca de mês.
    // Lote 17: a prateleira é do Mural dos Criadores; no mural da instituição a tag cai calada.
    const challengeKey =
      mode !== 'update' &&
      destination.wall !== 'instituicao' &&
      wantsChallenge &&
      cmd.challengeKey &&
      CHALLENGE_KEY_RE.test(cmd.challengeKey) &&
      cmd.challengeKey === currentChallengeKey(this.clock()) &&
      ownsClub
        ? cmd.challengeKey
        : null

    // Sem aula → título E corpo são da criança (limitados). O nome do autor vem do header.
    const title = cmd.title.trim()
    const body = cmd.description.trim()
    // Adulto (e equipe sem perfil): o apelido do Auth; perfil: o nome do cabeçalho.
    const displayName = (await this.adultNames.forPublication(actor)).trim()
    if (!title || title.length > MAX_TITLE) throw new PostingNotAllowedError('Título inválido')
    if (!body || body.length > MAX_STUDIO_DESCRIPTION) {
      throw new PostingNotAllowedError('Descrição inválida')
    }
    if (!displayName || displayName.length > MAX_DISPLAY_NAME) {
      throw new PostingNotAllowedError('Nome do autor inválido')
    }

    const coverImageUrl = cmd.coverImageUrl?.startsWith('https://') ? cmd.coverImageUrl : null

    // Achados 1 e 2 do Hub: na finalização, quem publica do Estúdio livre ou da oficina fica
    // vinculado ao tópico pela sessão de AGORA (o mesmo qualificador das outras publicações). Sem
    // sessão no pedido (chamada antiga), publica como antes, sem o vínculo.
    let generalSubject: HubSubjectSnapshot | undefined
    if (mode === 'finalize') {
      const qualified = await this.accessActor(actor)
      if (qualified.currentIdentity) generalSubject = hubSubjectSnapshot(qualified.currentIdentity)
    }

    // Sem curso/cadeia: a idempotência é só `autor:standalone:clientKey` (duplo-clique
    // dedup-a; republicar com clientKey novo = post NOVO, snapshot imutável).
    const idempotencyKey = createHash('sha256')
      .update(
        `${actor.userId}:${cmd.liveWorkspace ? `live:${cmd.liveWorkspace.id}:${cmd.liveWorkspace.revision}` : audience === 'adult' ? 'adult-studio-standalone' : 'studio-standalone'}:${cmd.clientIdempotencyKey}`,
      )
      .digest('hex')

    const id = this.newId()
    const candidate: CreateShowcaseThreadInput = {
      id,
      channelId: channel.id,
      publishedKidsBand: await this.access.publicationBand(
        await this.accessActor(actor),
        destination.space,
        cmd.targetAgeBand,
      ),
      status: this.statusDoEstudio(actor, destination, cmd),
      authorId: actor.userId,
      ...(adultIdentity ? { authorAccountId: actor.accountId } : {}),
      authorDisplayName: displayName,
      authorPublic: adultIdentity?.publicEnabled ?? actor.profilePublic,
      title,
      slug: threadSlug(title, id),
      body,
      coverImageUrl,
      playId: cmd.playId,
      challengeKey,
      studioEvents: [
        ...(challengeKey
          ? [
              {
                kind: 'challenge' as const,
                payload: {
                  userId: actor.userId,
                  accountId: actor.accountId,
                  audience,
                  challengeKey,
                  publishedAt: this.clock().toISOString(),
                },
              },
            ]
          : []),
        ...(!cmd.liveWorkspace
          ? [
              {
                kind: 'standalone' as const,
                payload: {
                  userId: actor.userId,
                  accountId: actor.accountId,
                  audience,
                  playId: cmd.playId,
                  publishedAt: this.clock().toISOString(),
                },
              },
            ]
          : []),
      ],
      studioMeta: await this.publicationMetadata(actor, destination.space.slug, cmd.studioMeta),
      authorship: sanitizeAuthorship(cmd.authorship),
      origem: normalizarOrigem(cmd.origem),
      idempotencyKey,
      showcaseSourceKey: cmd.liveWorkspace
        ? this.liveSourceKey(actor, cmd.liveWorkspace.id)
        : cmd.sourceProjectId
          ? this.freeSourceKey(actor, audience, cmd.sourceProjectId)
          : null,
      authorGrade: destination.authorGrade,
      ...(generalSubject ? { generalSubject } : {}),
      now: this.clock(),
    }
    const sourceKey = candidate.showcaseSourceKey
    if (mode === 'update') {
      if (!sourceKey) throw new ValidationError('Informe o projeto para atualizar a publicação.')
      return this.applyUpdate(actor, sourceKey, {
        expectedChannelId: channel.id,
        expectedPublishedBand: candidate.publishedKidsBand ?? null,
        status: candidate.status,
        playId: cmd.playId,
        title,
        body,
        coverImageUrl,
        studioMeta: candidate.studioMeta ?? null,
        // Republicar sem os campos (Estúdio antigo) preserva a autoria; com eles, troca.
        ...(cmd.authorship !== undefined ? { authorship: candidate.authorship ?? null } : {}),
        origem: candidate.origem ?? null,
      })
    }
    const prepare = mode === 'prepare'
    // "Publicar como jogo novo" só no mural do post de agora (lote 17), no prepare e na finalização.
    if (sourceKey && cmd.asNewPost)
      await this.assertNewPostSameWall(actor, sourceKey, destination.space)
    if (prepare && sourceKey && !cmd.asNewPost) {
      const existing = await this.existingSource(actor, sourceKey, {
        playId: cmd.adoptPlayId ?? undefined,
      })
      if (existing) return existing
    }
    const reservation = this.reservationInput(
      actor,
      cmd,
      candidate,
      canonicalJson(
        cmd.liveWorkspace
          ? {
              kind: 'live',
              workspaceId: cmd.liveWorkspace.id,
              revision: cmd.liveWorkspace.revision,
            }
          : { kind: 'free', audience },
      ),
    )
    if (prepare)
      return this.reservationView(
        await this.threads.prepareStudioPublication(reservation),
        audience,
        actor,
        channel.id,
        candidate.publishedKidsBand ?? null,
        Boolean(cmd.triagem?.modelo && candidate.status === 'visible'),
      )
    if (!cmd.reservationId) throw new ValidationError('Prepare a publicação antes de finalizar.')
    const finalized = await this.threads.finalizeStudioPublication(
      cmd.reservationId,
      reservation,
      candidate,
    )
    await this.assertPublicationDestination(
      actor,
      finalized.thread,
      channel.id,
      candidate.publishedKidsBand ?? null,
      Boolean(cmd.triagem?.modelo && candidate.status === 'visible'),
    )
    const deduped = finalized.deduped
    // O vínculo gravado com o tópico entra na resposta: o nome público sai certo (não "Criador(a)").
    const thread = generalSubject
      ? { ...finalized.thread, authorSubject: generalSubject }
      : finalized.thread
    if (thread.status !== 'visible')
      return { thread: toThreadView(await this.identities.one(thread, audience)), deduped }
    // Desafio do mês: avisa o members (XP + badge) SÓ quando a thread nasceu/existe
    // com a tag — fire-and-forget best-effort como o notifyShowcasePublished; o
    // members deduplica por mês (mesmo no `deduped` a notificação recupera uma 1ª falha).
    if (thread.challengeKey) {
      void this.members.notifyChallengeEntry(
        {
          userId: actor.userId,
          accountId: actor.accountId,
          audience,
          challengeKey: thread.challengeKey,
          publishedAt: thread.createdAt.toISOString(),
        },
        `studio:${thread.id}:challenge`,
      )
    }
    // Retenção pós-cursos: publicar standalone gera gamificação — marco `studio_published`
    // (missões gated por estudio-completo) + XP diário de publicar (streak/liga de quem
    // só cria). FIRE-AND-FORGET best-effort (espelha o notifyShowcasePublished); notifica
    // mesmo no `deduped` (recupera falha anterior; o members é idempotente por playId/dia).
    if (thread.playId && !cmd.liveWorkspace) {
      void this.members.notifyStandaloneShowcase(
        {
          userId: actor.userId,
          accountId: actor.accountId,
          audience,
          playId: thread.playId,
          publishedAt: thread.createdAt.toISOString(),
        },
        `studio:${thread.id}:standalone`,
      )
    }
    return { thread: toThreadView(await this.identities.one(thread, audience)), deduped }
  }
}
