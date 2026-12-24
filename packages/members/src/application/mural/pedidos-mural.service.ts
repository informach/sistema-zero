import { ValidationError } from '@sistemazero/core/errors'
import {
  LiberacaoDoMuralSchema,
  PEDIDO_MURAL_ABERTOS,
  PEDIDO_MURAL_ABERTOS_MAX,
  PEDIDO_MURAL_LISTA_MAX,
  type PedidoMural,
  PedidoMuralCriadoSchema,
  PedidoMuralNovoSchema,
  PedidoMuralProjetoIdSchema,
  PedidoMuralPublicadoSchema,
  PedidosMuralSchema,
} from '@sistemazero/core/mural/pedidos'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import {
  PedidoMuralNaoEncontradoError,
  PedidosMuralDemaisError,
} from '../../domain/mural/pedido-mural.errors'
import type {
  PedidoMuralGuardado,
  PedidoMuralRepository,
} from '../../domain/ports/pedido-mural-repository.port'

/** O perfil da criança da sessão (a borda e a rota conferem o contexto `student`). */
export interface CriancaDoMural {
  profileId: string
}

export function vistaDoPedido(pedido: PedidoMuralGuardado): PedidoMural {
  return {
    id: pedido.id,
    projetoId: pedido.projetoId,
    titulo: pedido.titulo,
    ...(pedido.revisao?.galeria ? { galeria: true } : {}),
    capa: pedido.capa,
    estado: pedido.estado,
    // O recado do adulto vale na recusa e, desde 16/12/2026, no aprovado e no publicado.
    recado: pedido.estado === 'pendente' ? null : pedido.recado,
    criadoEm: pedido.criadoEm.toISOString(),
    decididoEm: pedido.decididoEm ? pedido.decididoEm.toISOString() : null,
    // O jogo que entrou no Mural (24/12/2026): o "Ver no Mural" da criança.
    playId: pedido.estado === 'publicado' ? pedido.playId : null,
  }
}

const aberto = (pedido: PedidoMuralGuardado) =>
  (PEDIDO_MURAL_ABERTOS as readonly string[]).includes(pedido.estado)

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026): a criança pede, vê o
 * estado dos pedidos e, aprovado o pedido, a publicação do Estúdio pergunta se pode e avisa que
 * publicou. O dono é sempre o perfil da sessão; nada aqui publica.
 */
export class PedidosMuralService {
  constructor(
    private readonly deps: {
      pedidos: PedidoMuralRepository
      clock: () => Date
    },
  ) {}

  /** Os pedidos recentes da criança, com o estado de cada um. */
  async listar(crianca: CriancaDoMural) {
    const pedidos = await this.deps.pedidos.doPerfil(crianca.profileId, PEDIDO_MURAL_LISTA_MAX)
    return PedidosMuralSchema.parse({ pedidos: pedidos.map(vistaDoPedido) })
  }

  /**
   * Abre o pedido (ou devolve o que já está aberto para o mesmo projeto). O nome e a miniatura vêm do
   * BFF, que os leu da conta da criança.
   */
  async pedir(crianca: CriancaDoMural, input: unknown) {
    const parsed = PedidoMuralNovoSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('O pedido do Mural é inválido.')
    const novo = parsed.data
    if ((novo.aviso || novo.revisao) && (!pilotoMural(process.env) || !novo.revisao))
      throw new ValidationError('Revisão indisponível neste ambiente.')
    if (
      !novo.aviso &&
      (await this.deps.pedidos.contarAbertos(crianca.profileId)) >= PEDIDO_MURAL_ABERTOS_MAX
    ) {
      const existente = (
        await this.deps.pedidos.doPerfil(crianca.profileId, PEDIDO_MURAL_LISTA_MAX)
      ).find((pedido) => aberto(pedido) && pedido.projetoId === novo.projetoId)
      if (!existente) throw new PedidosMuralDemaisError()
      if (!novo.revisao || existente.revisao?.versao === novo.revisao.versao)
        return PedidoMuralCriadoSchema.parse({ pedido: vistaDoPedido(existente) })
    }
    const { pedido } = await this.deps.pedidos.abrir({
      profileId: crianca.profileId,
      ...(novo.revisao ? { revisao: novo.revisao, aviso: novo.aviso } : {}),
      projetoId: novo.projetoId,
      titulo: novo.titulo,
      descricao: novo.descricao,
      capa: novo.capa,
      agora: this.deps.clock(),
    })
    return PedidoMuralCriadoSchema.parse({ pedido: vistaDoPedido(pedido) })
  }

  /** A publicação do Estúdio pergunta: há um pedido aprovado (sem publicar) para este projeto? */
  async liberacao(crianca: CriancaDoMural, projetoId: unknown) {
    const projeto = PedidoMuralProjetoIdSchema.safeParse(projetoId)
    if (!projeto.success) throw new ValidationError('O projeto é inválido.')
    const pedido = await this.deps.pedidos.aprovado(crianca.profileId, projeto.data)
    return LiberacaoDoMuralSchema.parse({
      ...(pedido?.revisao ? { versao: pedido.revisao.versao } : {}),
      liberado: pedido !== null,
      pedidoId: pedido?.id ?? null,
    })
  }

  /** A publicação aprovada entrou no Mural: o pedido vira `publicado`, com o post. */
  async publicado(crianca: CriancaDoMural, id: string, input: unknown) {
    const parsed = PedidoMuralPublicadoSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('A publicação é inválida.')
    const pedido = await this.deps.pedidos.publicar({
      profileId: crianca.profileId,
      id,
      playId: parsed.data.playId,
      agora: this.deps.clock(),
    })
    if (!pedido) throw new PedidoMuralNaoEncontradoError()
    return PedidoMuralCriadoSchema.parse({ pedido: vistaDoPedido(pedido) })
  }
}
