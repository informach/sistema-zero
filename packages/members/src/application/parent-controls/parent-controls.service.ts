import { type AgeBand, rankingVisibleByDefault } from '@sistemazero/core/age-bands'
import type {
  GuardianAuthorizationRequest,
  ParentProfileActor,
  ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import {
  PARENT_CHILD_SCHOOL_UNAVAILABLE,
  type ParentChildSchoolView,
  SCHOOL_AI_CHAT_REASON_LABELS,
} from '@sistemazero/core/institutions'
import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  parseParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { ConsentAuthority } from '../../domain/ports/consent-authority.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  ParentControlsAuthorization,
  ParentControlsRepository,
} from '../../domain/ports/parent-controls-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import type { SchoolZappyService } from '../school-access/school-zappy.service'

/** Quem pede uma conversa com IA, como as portas de IA o conhecem. */
export interface AiChatActor {
  /** O perfil da criança (ou a própria conta, fora de sessão de perfil). */
  userId: string
  accountId: string
  /** Prévia de conta interna; perfis infantis continuam sujeitos às chaves dos pais. */
  privileged: boolean
  audience?: 'kids' | 'adult'
}

/**
 * Chaves dos pais por criança (aba Limites da área dos pais). Os pais usam a própria sessão;
 * as portas da plataforma perguntam o que vale para a criança agora.
 */
export class ParentControlsService {
  constructor(
    private readonly repository: ParentControlsRepository,
    private readonly clock: () => Date,
    private readonly authority?: GuardianAuthorizationAuthority,
    /**
     * E6: a regra do Zappy da escola (a criança com vaga numa escola). Sem ela, só os pais. Lote F:
     * `parentView` dá aos pais a vaga da escola do filho (opcional: sem ela, os pais não leem).
     */
    private readonly school?: Pick<SchoolZappyService, 'control'> &
      Partial<Pick<SchoolZappyService, 'parentView'>>,
    /**
     * Trilhas por faixa (G1): a faixa da criança pela IDADE, para o padrão do ranking (Faísca e sem
     * idade conhecida desligado; a turma não liga, decisão de 07/12/2026).
     */
    private readonly bands?: { ageBandOf(profileId: string): Promise<AgeBand | null> },
    /**
     * Proteção do menor (07/12/2026): o Zappy está hoje nas ferramentas da criança (a faixa com a
     * régua da idade, o guardado e a Jornada; o `ToolAccessService`)?
     */
    private readonly tools?: { zappyInTools(profileId: string): Promise<boolean> },
    /**
     * Multiplayer (5.5c): as chaves mudaram, a sala reconfere a criança na hora (desligar
     * "participar" ou "hospedar", ou o limite do dia, vale já). Não espera nem falha a gravação.
     */
    private readonly multiplayerNotice?: (profileId: string) => void,
    /** Piloto de staging. Ausência de fonte configurada (null) fecha só a conversa. */
    private readonly consentimentoZappy?: ConsentAuthority | null,
  ) {}

  /**
   * O Zappy está nas ferramentas da criança hoje (a aba Limites diz quando ele ainda não aparece)?
   * Só o booleano: a faixa da idade não sai daqui. `null` = não deu para ler agora (a tela não
   * afirma nada). Só depois de `read`/`save` autorizarem os pais para este perfil. As chaves dos pais
   * e a regra da escola ficam de fora: elas aparecem na própria tela.
   */
  async zappyInTools(profileId: string): Promise<boolean | null> {
    if (!this.tools) return null
    try {
      return await this.tools.zappyInTools(profileId)
    } catch {
      return null
    }
  }

  /**
   * O padrão do ranking pela faixa da idade da criança, quando os pais não escolheram (a tela de
   * limites mostra o estado que vale). Só depois de `read`/`save` autorizarem os pais para este
   * perfil. Diz só ligado ou desligado: a faixa da idade não sai daqui.
   */
  async rankingDefault(profileId: string): Promise<boolean> {
    return rankingVisibleByDefault((await this.bands?.ageBandOf(profileId)) ?? null)
  }

  /** Leitura exige autorização para os controles, independente de quem paga. */
  async read(actor: ParentProfileActor, profileId: string): Promise<ParentControls> {
    const request = await this.authorize(actor, profileId, 'manage_consents')
    const result = (await this.repository.get(request.profileId)) ?? DEFAULT_PARENT_CONTROLS
    this.assertCurrent(request)
    return result
  }

  /**
   * Lote F (Família com escola): as chaves e a vaga da escola do filho numa leitura só. A vaga só é
   * lida depois de a autorização dos pais passar (a mesma de `read`); sem vaga, `school` é `null`.
   * Falha ao ler a vaga não derruba as chaves e nunca vira "sem escola" (revisão do lote F): vira
   * `PARENT_CHILD_SCHOOL_UNAVAILABLE` (desligada, `indisponivel`, `seatUnavailable`), como a porta do
   * Zappy, que falha fechada.
   */
  async readWithSchool(
    actor: ParentProfileActor,
    profileId: string,
  ): Promise<{ controls: ParentControls; school: ParentChildSchoolView | null }> {
    const request = await this.authorize(actor, profileId, 'manage_consents')
    const controls = (await this.repository.get(request.profileId)) ?? DEFAULT_PARENT_CONTROLS
    this.assertCurrent(request)
    const school = this.school?.parentView
      ? await this.school
          .parentView(request.profileId)
          .catch((): ParentChildSchoolView => ({ ...PARENT_CHILD_SCHOOL_UNAVAILABLE }))
      : null
    return { controls, school }
  }

  async save(
    actor: ParentProfileActor,
    profileId: string,
    input: unknown,
  ): Promise<ParentControls> {
    const patch = parseParentControlsPatch(input)
    if (!patch) throw new ValidationError('Pedido inválido para as chaves dos pais.')
    const request = await this.authorize(actor, profileId, 'manage_consents')
    const saved = await this.repository.save(
      request.profileId,
      patch,
      request.actor.userId,
      this.clock(),
      request,
    )
    this.multiplayerNotice?.(request.profileId)
    return saved
  }

  /**
   * As chaves que valem para a criança agora (o padrão, se os pais nunca mudaram nada). Falha de
   * leitura SOBE: quem pergunta para liberar alguma coisa trata a falha como recusa.
   */
  async forChild(userId: string): Promise<ParentControls> {
    return (await this.repository.get(userId)) ?? DEFAULT_PARENT_CONTROLS
  }

  /** Leitura da tela. Salas, ranking e permissões de voz não dependem desta consulta. */
  async paraTelaKids(profileId: string): Promise<ParentControls> {
    const controls = await this.forChild(profileId)
    if (!controls.aiChat || !this.exigeAceite()) return controls
    return { ...controls, aiChat: await this.conversaAutorizada(profileId) }
  }

  private exigeAceite() {
    return this.consentimentoZappy !== undefined
  }

  private async conversaAutorizada(profileId: string) {
    if (!this.consentimentoZappy) return false
    try {
      const result = await this.consentimentoZappy.current({
        profileId,
        purpose: 'conversational_ai',
        context: { kind: 'platform' },
      })
      return (
        result.state === 'allowed' &&
        result.selection.profileId === profileId &&
        result.selection.purpose === 'conversational_ai' &&
        result.selection.context.kind === 'platform' &&
        Date.parse(result.validUntil) > this.clock().getTime()
      )
    } catch {
      return false
    }
  }

  /** As chaves da criança nas oficinas ao vivo (voz e chat), para o servidor da sala. */
  async liveControls(learnerId: string): Promise<{ voice: boolean; chat: boolean }> {
    const controls = await this.forChild(learnerId)
    return { voice: controls.liveVoice !== false, chat: controls.liveChat !== false }
  }

  /**
   * A conversa com IA está liberada para este ator? A equipe e o adulto passam sem consulta. No
   * Kids a chave é sempre lida, mesmo com o id do perfil igual ao da conta: é o perfil-padrão das
   * contas antigas, e os pais dele também podem desligar.
   */
  async aiChatAllowed(actor: AiChatActor): Promise<boolean> {
    return (await this.aiChatRefusal(actor)) === null
  }

  /**
   * A frase da recusa da conversa com IA, ou `null` quando vale. Primeiro os pais, depois a regra da
   * escola (E6): a escola só desliga, e os pais nunca ligam além dela. Falha ao ler a regra da escola
   * vira recusa com a frase de indisponível.
   */
  async aiChatRefusal(actor: AiChatActor): Promise<string | null> {
    return (await this.aiChatBlock(actor))?.message ?? null
  }

  /**
   * Quem desligou a conversa com IA (`parent` ou `school`) e a frase, ou `null` quando vale. A
   * mesma ordem de `aiChatRefusal`; serve às portas que respondem o escopo da recusa (o consumo).
   */
  async aiChatBlock(
    actor: AiChatActor,
  ): Promise<{ by: 'parent' | 'school'; message: string } | null> {
    if (
      actor.audience === 'adult' ||
      (actor.privileged && actor.userId === actor.accountId && actor.audience !== 'kids')
    )
      return null
    if (!(await this.forChild(actor.userId)).aiChat)
      return { by: 'parent', message: AI_CHAT_OFF_MESSAGE }
    const school = this.school ? await this.school.control(actor.userId) : null
    if (school && !school.aiChat)
      return {
        by: 'school',
        message: SCHOOL_AI_CHAT_REASON_LABELS[school.reason ?? 'indisponivel'],
      }
    // A tela aberta, a reserva anterior e a preferência gravada não substituem o aceite atual.
    if (this.exigeAceite() && !(await this.conversaAutorizada(actor.userId)))
      return {
        by: 'parent',
        message: 'Para conversar com o Zappy, confira a autorização em Permissões com sua família.',
      }
    return null
  }

  /** Cada operação consulta Auth novamente; não há reserva por progresso ou cache de guarda. */
  async authorize(
    actor: ParentProfileActor,
    profileId: string,
    permission: ProfileGuardianPermission,
  ): Promise<GuardianAuthorizationRequest & ParentControlsAuthorization> {
    return authorizeGuardianAction(this.authority, this.clock, { actor, profileId, permission })
  }

  assertCurrent(authorization: ParentControlsAuthorization) {
    const now = this.clock().getTime(),
      until = Date.parse(authorization.validUntil)
    if (!Number.isFinite(now) || !Number.isFinite(until) || until <= now || until > now + 2_000)
      throw new ParentAuthorityUnavailableError()
  }
}

/** Frase única da recusa, para a criança e para o Pensa. */
export const AI_CHAT_OFF_MESSAGE =
  'Seus responsáveis desligaram a conversa com o Zappy por enquanto.'
