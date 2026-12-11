import type {
  ExportacaoFerramenta,
  ExportacaoFormato,
} from '@sistemazero/core/creations/exportacoes'

/** Uma imagem exportada, como está na conta (`creation_exports`). */
export interface ExportacaoGuardada {
  ferramenta: ExportacaoFerramenta
  itemId: string
  formato: ExportacaoFormato
  exportadoEm: Date
}

export interface CreationExportRepository {
  /** Guarda (ou troca o formato e a data de) a exportação do perfil para a criação. */
  registrar(input: {
    profileId: string
    ferramenta: ExportacaoFerramenta
    itemId: string
    formato: ExportacaoFormato
    agora: Date
  }): Promise<ExportacaoGuardada>
  /** As exportações mais recentes do perfil numa ferramenta (consulta só, sem N+1). */
  recentes(
    profileId: string,
    ferramenta: ExportacaoFerramenta,
    limite: number,
  ): Promise<ExportacaoGuardada[]>
}
