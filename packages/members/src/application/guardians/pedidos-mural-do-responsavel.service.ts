import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  DecisaoPedidoMuralFeitaSchema,
  DecisaoPedidoMuralSchema,
  PEDIDO_MURAL_ABERTOS_MAX,
  PedidosMuralDoResponsavelSchema,
} from '@sistemazero/core/mural/pedidos'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { PedidoMuralNaoEncontradoError } from '../../domain/mural/pedido-mural.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { PedidoMuralRepository } from '../../domain/ports/pedido-mural-repository.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

/**
 * Mostrar uma criação no Mural passa por um adulto (Mural do Explorador, proposta visual de
 * 11/12/2026): o responsável vê os pedidos que esperam, com a capa e o nome, e aprova ou recusa. É
 * uma decisão de consentimento sobre o que a criança mostra, então vale a permissão
 * `manage_consents`, conferida no Auth a cada leitura e a cada decisão. Aprovar não publica: libera a
 * publicação de sempre do Estúdio para aquele projeto. Recusar deixa um recado curto para a criança.
 */
export class PedidosMuralDoResponsavelService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      pedidos: Pick<PedidoMuralRepository, 'pendentes' | 'decidir'>
      clock: () => Date
    },
  ) {}

  private async autorizar(actor: ParentProfileActor, profileId: string) {
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'manage_consents',
    })
    return captureGuardianActionWindow(authorization, 'manage_consents', this.deps.clock)
  }

  /** Os pedidos que esperam o responsável, do mais antigo para o mais novo. */
  async listar(actor: ParentProfileActor, profileId: string) {
    const current = await this.autorizar(actor, profileId)
    const pedidos = await this.deps.pedidos.pendentes(
      current.authorization.profileId,
      PEDIDO_MURAL_ABERTOS_MAX,
    )
    const result = PedidosMuralDoResponsavelSchema.safeParse({
      profileId: current.authorization.profileId,
      pedidos: pedidos.map((pedido) => ({
        id: pedido.id,
        titulo: pedido.titulo,
        descricao: pedido.descricao,
        capa: pedido.capa,
        criadoEm: pedido.criadoEm.toISOString(),
      })),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  /** Aprova ou recusa um pedido pendente da criança. */
  async decidir(actor: ParentProfileActor, profileId: string, id: string, input: unknown) {
    const parsed = DecisaoPedidoMuralSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('A decisão do pedido é inválida.')
    const decisao = parsed.data
    const current = await this.autorizar(actor, profileId)
    current.assertCurrent()
    const pedido = await this.deps.pedidos.decidir({
      profileId: current.authorization.profileId,
      id,
      estado: decisao.decisao === 'aprovar' ? 'aprovado' : 'recusado',
      recado: decisao.decisao === 'recusar' ? decisao.recado : null,
      agora: this.deps.clock(),
    })
    if (!pedido) throw new PedidoMuralNaoEncontradoError()
    return DecisaoPedidoMuralFeitaSchema.parse({ id: pedido.id, estado: pedido.estado })
  }
}
