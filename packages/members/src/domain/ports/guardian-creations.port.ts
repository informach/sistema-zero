import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { GuardianCreationTool } from '@sistemazero/core/parent-controls/guardian-creations'
import type {
  StudioGameMarkChildResolution,
  StudioGameMarkKind,
} from '@sistemazero/core/parent-controls/guardian-studio-games'

/**
 * A ferramenta que o leitor das criações lê: as da aba Criações, o Estúdio (os jogos) e, desde
 * 19/12/2026, o Pensa (as ideias, que moram em `pensa_boards`, com leitor próprio).
 */
export type GuardianReadableTool = GuardianCreationTool | 'studio' | 'pensa' | 'sonora'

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
  list(profileId: string, tool: GuardianReadableTool, limit: number): Promise<GuardianCreationRow[]>
  /** As vivas com estes ids (os jogos tirados, que podem estar além das 60 mais novas). */
  items(
    profileId: string,
    tool: GuardianReadableTool,
    itemIds: readonly string[],
  ): Promise<GuardianCreationRow[]>
  item(
    profileId: string,
    tool: GuardianReadableTool,
    itemId: string,
  ): Promise<GuardianCreationFile | null>
}

/** Uma ideia do Pensa inteira, para a baixa do responsável (19/12/2026). */
export interface GuardianPensaIdeaDocument {
  id: string
  title: string
  updatedAt: Date
  document: unknown
}

/**
 * As ideias do Pensa da criança para o responsável (19/12/2026): os quadros vivos da geração atual
 * do perfil (`pensa_boards`), lidos como as criações (a lista, os tirados e o item) e, para a
 * baixa, o documento inteiro de um quadro. Só leitura.
 */
export interface GuardianPensaIdeasReader extends GuardianCreationsReader {
  document(profileId: string, boardId: string): Promise<GuardianPensaIdeaDocument | null>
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

/** Uma marca aberta de um jogo do Estúdio (`studio_game_marks`). */
export interface StudioGameMarkRow {
  id: string
  profileId: string
  itemId: string
  kind: StudioGameMarkKind
  name: string
  createdAt: Date
}

/**
 * As marcas dos jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026). O lado do responsável
 * passa pela autorização do serviço (sem a sessão da criança), conferindo a cerca do perfil; o lado
 * da criança, pelo contexto qualificado da sessão dela.
 */
export interface StudioGameMarksRepository {
  /** As marcas abertas do perfil (os dois tipos), das mais novas às mais antigas. */
  open(profileId: string): Promise<StudioGameMarkRow[]>
  /**
   * O responsável trouxe o jogo de volta: resolve a marca `removed` aberta, só se ela foi criada
   * depois de `since` (dentro dos 30 dias). `false` quando não havia.
   */
  restore(profileId: string, itemId: string, since: Date, at: Date): Promise<boolean>
  /** A mesma caixa da criança, com o responsável como autor da retirada. */
  removeForGuardian(
    input: {
      id: string
      profileId: string
      itemId: string
      name: string
      createdBy: string
      at: Date
    },
    max: number,
  ): Promise<StudioGameMarkRow>
  /** O nome novo: troca o que esperava (`replaced`) e grava o novo, sob a trava do perfil. */
  rename(input: {
    id: string
    profileId: string
    itemId: string
    name: string
    createdBy: string
    at: Date
  }): Promise<StudioGameMarkRow>
  /** O responsável desistiu do nome novo. `false` quando não havia. */
  cancelRename(profileId: string, itemId: string, at: Date): Promise<boolean>
  /** A criança na própria sessão: as marcas abertas. */
  openForChild(context: LearningStorageContext): Promise<StudioGameMarkRow[]>
  /**
   * A criança tirou o jogo: grava a marca `removed` (ou devolve a que já estava aberta). Recusa
   * acima de `max` abertas.
   */
  removeForChild(
    context: LearningStorageContext,
    input: { id: string; itemId: string; name: string },
    max: number,
  ): Promise<StudioGameMarkRow>
  /** Reserva temporária para um aparelho gravar o nome. Mantém a marca aberta. */
  claimRenameForChild?(context: LearningStorageContext, markId: string): Promise<boolean>
  /**
   * O aparelho da criança fez o que a marca pedia. `resolved` na primeira vez, `already` quando
   * já estava resolvida assim, `null` quando não é dela ou o tipo não combina. `restored` (a criança
   * trouxe de volta) só dentro dos 30 dias; `deleted` só depois deles.
   */
  resolveForChild(
    context: LearningStorageContext,
    markId: string,
    resolution: StudioGameMarkChildResolution,
  ): Promise<'resolved' | 'already' | null>
}
