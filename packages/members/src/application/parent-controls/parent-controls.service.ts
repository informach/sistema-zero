import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  parseParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import type { ParentControlsRepository } from '../../domain/ports/parent-controls-repository.port'
import { ValidationError } from '../../domain/shared/errors'

/** Quem pede uma conversa com IA, como as portas de IA o conhecem. */
export interface AiChatActor {
  /** O perfil da criança (ou a própria conta, fora de sessão de perfil). */
  userId: string
  accountId: string
  /** Equipe interna: nunca é barrada por chave de pais. */
  privileged: boolean
  audience?: 'kids' | 'adult'
}

/**
 * Chaves dos pais por criança (aba Limites da área dos pais). Os pais leem e gravam pela conta;
 * as portas da plataforma perguntam o que vale para a criança agora.
 */
export class ParentControlsService {
  constructor(
    private readonly repository: ParentControlsRepository,
    private readonly clock: () => Date,
    /** Reserva: pergunta ao auth quando o perfil ainda não tem registro na Jornada. */
    private readonly verifyOwnership?: (accountId: string, profileId: string) => Promise<boolean>,
  ) {}

  /** Leitura dos pais: só a conta dona do perfil. Perfil de outra família responde 404. */
  async read(accountId: string, profileId: string): Promise<ParentControls> {
    await this.assertOwned(accountId, profileId)
    return (await this.repository.get(profileId)) ?? DEFAULT_PARENT_CONTROLS
  }

  async save(
    accountId: string,
    profileId: string,
    input: unknown,
    updatedBy: string,
  ): Promise<ParentControls> {
    const patch = parseParentControlsPatch(input)
    if (!patch) throw new ValidationError('Pedido inválido para as chaves dos pais.')
    await this.assertOwned(accountId, profileId)
    const saved = await this.repository.save(
      { userId: profileId, accountId },
      patch,
      updatedBy,
      this.clock(),
    )
    if (!saved) throw new ContentNotFoundError('Perfil não encontrado.')
    return saved
  }

  /**
   * As chaves que valem para a criança agora (o padrão, se os pais nunca mudaram nada). Falha de
   * leitura SOBE: quem pergunta para liberar alguma coisa trata a falha como recusa.
   */
  async forChild(userId: string): Promise<ParentControls> {
    return (await this.repository.get(userId)) ?? DEFAULT_PARENT_CONTROLS
  }

  /**
   * A conversa com IA está liberada para este ator? A equipe e o adulto passam sem consulta. No
   * Kids a chave é sempre lida, mesmo com o id do perfil igual ao da conta: é o perfil-padrão das
   * contas antigas, e os pais dele também podem desligar.
   */
  async aiChatAllowed(actor: AiChatActor): Promise<boolean> {
    if (actor.privileged || actor.audience === 'adult') return true
    return (await this.forChild(actor.userId)).aiChat
  }

  private async assertOwned(accountId: string, profileId: string) {
    // O perfil-padrão das contas antigas tem o id da própria conta e também é admitido.
    if (await this.repository.isKidsProfileOf(profileId, accountId)) return
    // Perfil criado sem a política da Jornada publicada não tem a linha: o auth decide.
    if (this.verifyOwnership && (await this.verifyOwnership(accountId, profileId))) return
    throw new ContentNotFoundError('Perfil não encontrado.')
  }
}

/** Frase única da recusa, para a criança e para o Pensa. */
export const AI_CHAT_OFF_MESSAGE =
  'Seus responsáveis desligaram a conversa com o Zappy por enquanto.'
