import {
  EXPORTACOES_LISTA_MAX,
  type Exportacao,
  type ExportacaoFerramenta,
  type ExportacaoPedido,
} from '@sistemazero/core/creations/exportacoes'
import type {
  CreationExportRepository,
  ExportacaoGuardada,
} from '../../domain/ports/creation-export-repository.port'

const paraTela = (guardada: ExportacaoGuardada): Exportacao => ({
  ferramenta: guardada.ferramenta,
  itemId: guardada.itemId,
  formato: guardada.formato,
  exportadoEm: guardada.exportadoEm.toISOString(),
})

/**
 * A imagem exportada das criações (o Meu acervo do Construtor): o Pinta avisa quando a criança
 * baixa a imagem de um desenho, e o acervo lê numa consulta só quais desenhos têm imagem.
 */
export class CreationExportsService {
  constructor(
    private readonly deps: { exportacoes: CreationExportRepository; clock: () => Date },
  ) {}

  async registrar(crianca: { profileId: string }, pedido: ExportacaoPedido): Promise<Exportacao> {
    return paraTela(
      await this.deps.exportacoes.registrar({
        profileId: crianca.profileId,
        ferramenta: pedido.ferramenta,
        itemId: pedido.itemId,
        formato: pedido.formato,
        agora: this.deps.clock(),
      }),
    )
  }

  async listar(
    crianca: { profileId: string },
    ferramenta: ExportacaoFerramenta,
  ): Promise<{ items: Exportacao[] }> {
    const guardadas = await this.deps.exportacoes.recentes(
      crianca.profileId,
      ferramenta,
      EXPORTACOES_LISTA_MAX,
    )
    return { items: guardadas.map(paraTela) }
  }
}
