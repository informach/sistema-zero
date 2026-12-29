import type {
  ExportacaoFerramenta,
  ExportacaoFormato,
} from '@sistemazero/core/creations/exportacoes'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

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
    context: LearningStorageContext
    ferramenta: ExportacaoFerramenta
    itemId: string
    formato: ExportacaoFormato
  }): Promise<ExportacaoGuardada>
  /** As exportações mais recentes do perfil numa ferramenta (consulta só, sem N+1). */
  recentes(
    context: LearningStorageContext,
    ferramenta: ExportacaoFerramenta,
    limite: number,
  ): Promise<ExportacaoGuardada[]>
}
