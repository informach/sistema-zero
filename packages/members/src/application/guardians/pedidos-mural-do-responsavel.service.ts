import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  DecisaoPedidoMuralFeitaSchema,
  DecisaoPedidoMuralSchema,
  PEDIDO_MURAL_ABERTOS_MAX,
  PedidoMuralApelidoSchema,
  PedidosMuralDoResponsavelSchema,
} from '@sistemazero/core/mural/pedidos'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { PedidoMuralNaoEncontradoError } from '../../domain/mural/pedido-mural.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { PedidoMuralRepository } from '../../domain/ports/pedido-mural-repository.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

/**
 * Mostrar uma criação no Mural passa por um adulto (Mural do Explorador, proposta visual de
 * 11/12/2026): o responsável vê os pedidos que esperam, com a capa e o nome, e aprova ou recusa. É
 * uma decisão de consentimento sobre o que a criança mostra, então vale a permissão
 * `manage_consents`, conferida no Auth a cada leitura e a cada decisão. Aprovar não publica: libera a
 * publicação de sempre do Estúdio para aquele projeto. Aprovar e recusar podem deixar um recado curto
 * para a criança (na aprovação desde 16/12/2026, Mesa da família, lote 3).
 *
 * A lista leva também o apelido público da criança (o que o Mural mostraria como autor: o Hub lê o
 * mesmo apelido do Auth, `/members/internal/public-profile-identities`) e o projeto de cada pedido.
 * Não há link para jogar antes: o projeto não publicado fica no espaço da criança, e o `/jogar` só
 * serve jogo visível no Mural.
 */
export class PedidosMuralDoResponsavelService {
  constructor(
    private readonly deps: {
      hub?: Pick<HubGateway, 'retirarDoMural'>
      authority: GuardianAuthorizationAuthority | undefined
      pedidos: Pick<PedidoMuralRepository, 'pendentes' | 'decidir' | 'avisos'>
      clock: () => Date
      /** O apelido público da criança no Auth; sem ele (ou fora do ar), `apelidoPublico: null`. */
      identidades?: Pick<AuthGateway, 'getProfileIdentities'>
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
    const perfil = current.authorization.profileId
    const [pedidos, apelidoPublico, avisos] = await Promise.all([
      this.deps.pedidos.pendentes(perfil, PEDIDO_MURAL_ABERTOS_MAX),
      this.apelidoPublico(perfil),
      this.deps.pedidos.avisos?.(perfil),
    ])
    const result = PedidosMuralDoResponsavelSchema.safeParse({
      profileId: perfil,
      apelidoPublico,
      ...(avisos?.length
        ? {
            avisos: avisos.map((a) => ({
              titulo: a.titulo,
              publicadoEm: a.publicadoEm?.toISOString(),
              playId: a.playId,
            })),
          }
        : {}),
      pedidos: pedidos.map((pedido) => ({
        id: pedido.id,
        ...(pedido.revisao ? { revisao: pedido.revisao } : {}),
        projetoId: pedido.projetoId,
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

  /**
   * O apelido público atual da criança (o que o Mural mostra como autor). Falha da leitura, perfil
   * que o Auth não devolveu ou apelido fora do contrato = `null`: a lista dos pedidos não cai por isso.
   */
  private async apelidoPublico(profileId: string): Promise<string | null> {
    if (!this.deps.identidades) return null
    try {
      const identidade = (await this.deps.identidades.getProfileIdentities([profileId])).get(
        profileId,
      )
      const apelido = PedidoMuralApelidoSchema.safeParse(identidade?.firstName)
      return apelido.success ? apelido.data : null
    } catch {
      return null
    }
  }

  /** Retirada da publicação, sem alterar o projeto nem as outras escolhas. */
  async retirar(actor: ParentProfileActor, profileId: string, playId: string) {
    const retirar = this.deps.hub?.retirarDoMural
    if (!pilotoMural(process.env) || !retirar) throw new ParentAuthorityUnavailableError()
    const current = await this.autorizar(actor, profileId)
    current.assertCurrent()
    const { profileId: perfil, validUntil } = current.authorization
    let retirado: boolean
    try {
      retirado = await retirar({ profileId: perfil, playId, validUntil })
    } catch (cause) {
      throw new ParentAuthorityUnavailableError(cause)
    }
    if (!retirado) throw new PedidoMuralNaoEncontradoError()
    return { playId, retirado: true as const }
  }
  /** Aprova ou recusa um pedido pendente da criança, com o recado curto opcional nos dois. */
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
      recado: decisao.recado ?? null,
      agora: this.deps.clock(),
    })
    if (!pedido) throw new PedidoMuralNaoEncontradoError()
    return DecisaoPedidoMuralFeitaSchema.parse({ id: pedido.id, estado: pedido.estado })
  }
}
