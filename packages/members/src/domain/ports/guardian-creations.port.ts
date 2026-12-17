import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { GuardianCreationTool } from '@sistemazero/core/parent-controls/guardian-creations'

/** Uma criação viva da criança, lida pela mesma fonte da galeria dela. */
export interface GuardianCreationRow {
  itemId: string
  name: string
  kind: string
  itemUpdatedAt: Date
  bytes: number
  formatVersion: number
  thumb: string | null
}

/** O arquivo da criação: a chave do blob (o documento da ferramenta, em gzip) e as partes. */
export interface GuardianCreationFile extends GuardianCreationRow {
  storageRef: string
  partCount: number
}

/**
 * Leitura das criações da criança para o responsável (Criações, 16/12/2026). Só leitura, numa
 * transação só de leitura: a fonte viva (`subjectCreationReadSelection`), o perfil cercado ou
 * excluído recusado. A autorização (`read_progress`) é do serviço, antes desta fronteira.
 */
export interface GuardianCreationsReader {
  list(profileId: string, tool: GuardianCreationTool, limit: number): Promise<GuardianCreationRow[]>
  item(
    profileId: string,
    tool: GuardianCreationTool,
    itemId: string,
  ): Promise<GuardianCreationFile | null>
}

export interface GuardianCreationDropRow {
  id: string
  profileId: string
  tool: GuardianCreationTool
  objectKey: string
  fileName: string
  sizeBytes: number
  createdAt: Date
}

/** Os envios do responsável para a criança (`guardian_creation_drops`). */
export interface GuardianCreationDropRepository {
  /** Os pendentes do perfil (todas as ferramentas), do mais antigo ao mais novo. */
  pending(profileId: string): Promise<GuardianCreationDropRow[]>
  /**
   * Registra um envio pendente, sob a trava do perfil: recusa acima de `max` pendentes, com o perfil
   * cercado ou excluído e com o id já usado.
   */
  create(
    input: GuardianCreationDropRow & { createdBy: string },
    max: number,
  ): Promise<GuardianCreationDropRow>
  /** Cancela um pendente do perfil; devolve a chave do arquivo, ou `null` se não estava pendente. */
  cancel(
    profileId: string,
    tool: GuardianCreationTool,
    dropId: string,
    at: Date,
  ): Promise<{ objectKey: string } | null>
  /** A criança na própria sessão: os pendentes de uma ferramenta. */
  pendingForChild(
    context: LearningStorageContext,
    tool: GuardianCreationTool,
  ): Promise<GuardianCreationDropRow[]>
  /**
   * A criança confirma que importou. `imported` com a chave na primeira vez; `already` quando já
   * estava confirmado; `null` quando não é dela ou foi cancelado.
   */
  ack(
    context: LearningStorageContext,
    dropId: string,
  ): Promise<{ state: 'imported'; objectKey: string } | { state: 'already' } | null>
}
