import { z } from 'zod'
import { InstantSchema } from '../contracts'

/**
 * A imagem exportada de uma criação (o Meu acervo do Construtor, proposta visual de 11/12/2026,
 * prancha P8): quando a criança baixa a imagem de um desenho do Pinta (PNG, GIF animado, folha de
 * sprites ou SVG), a conta guarda QUE baixou, em que formato e quando. O arquivo em si fica no
 * aparelho dela; a conta não guarda a imagem.
 *
 * Um registro por perfil, ferramenta e criação: baixar de novo troca o formato e a data.
 */
export const EXPORTACAO_FERRAMENTAS = ['pinta'] as const
export const ExportacaoFerramentaSchema = z.enum(EXPORTACAO_FERRAMENTAS)
export type ExportacaoFerramenta = z.infer<typeof ExportacaoFerramentaSchema>

export const EXPORTACAO_FORMATOS = ['png', 'gif', 'folha', 'svg'] as const
export const ExportacaoFormatoSchema = z.enum(EXPORTACAO_FORMATOS)
export type ExportacaoFormato = z.infer<typeof ExportacaoFormatoSchema>

/** O id da criação na conta (o mesmo do índice de criações e do `?desenho=`). */
export const EXPORTACAO_ITEM_ID_PATTERN = '^[A-Za-z0-9_-]{1,128}$'
export const ExportacaoItemIdSchema = z.string().regex(new RegExp(EXPORTACAO_ITEM_ID_PATTERN))

/** Quantas exportações o acervo lê (as mais recentes). */
export const EXPORTACOES_LISTA_MAX = 100

export const ExportacaoPedidoSchema = z.strictObject({
  ferramenta: ExportacaoFerramentaSchema,
  itemId: ExportacaoItemIdSchema,
  formato: ExportacaoFormatoSchema,
})
export type ExportacaoPedido = z.infer<typeof ExportacaoPedidoSchema>

export const ExportacaoSchema = z.strictObject({
  ferramenta: ExportacaoFerramentaSchema,
  itemId: ExportacaoItemIdSchema,
  formato: ExportacaoFormatoSchema,
  exportadoEm: InstantSchema,
})
export type Exportacao = z.infer<typeof ExportacaoSchema>

export const ExportacoesListaSchema = z.strictObject({
  items: z.array(ExportacaoSchema).max(EXPORTACOES_LISTA_MAX),
})
