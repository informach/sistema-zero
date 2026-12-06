import type {
  ContentRolesView,
  ContentRoleTarget,
  EditorialItemInput,
  EditorialItemPatch,
  EditorialItemView,
  EditorialTargetKind,
} from '@sistemazero/core/editorial'

export interface EditorialPerson {
  userId: string
  name: string
}

export interface EditorialListResult {
  items: EditorialItemView[]
  /** A leitura cortou no máximo; o quadro avisa em vez de esconder. */
  capped: boolean
}

export interface EditorialRepository {
  /** Itens ainda na esteira e os publicados desde `publishedSince`. */
  /** `courseIds`: só os itens destes cursos (o curso ou a aula dele), filtrados antes do teto. */
  list(input: {
    publishedSince: Date
    limit: number
    courseIds?: readonly string[] | null
  }): Promise<EditorialListResult>
  get(id: string): Promise<EditorialItemView | null>
  /**
   * Cria o item. Com `id`, a criação é idempotente: o mesmo id devolve o item que já existe (quem
   * cria a partir de outro registro, como um grupo de dúvidas, nunca duplica).
   */
  create(
    input: EditorialItemInput,
    createdBy: EditorialPerson,
    now: Date,
    id?: string,
  ): Promise<EditorialItemView>
  /**
   * Aplica a mudança se `version` ainda for a atual; `null` quando outra pessoa mudou antes ou o
   * item já foi publicado. Tudo sob a trava do item: trocar quem fez apaga a revisão final dessa
   * pessoa, e publicar confere a lista de qualificação de novo (lança `EDITORIAL_NOT_QUALIFIED`).
   */
  update(
    id: string,
    patch: EditorialItemPatch,
    options: { now: Date },
  ): Promise<EditorialItemView | null>
  /**
   * Marca ou desmarca uma conferência sob a trava do item; `null` quando ele já foi publicado ou
   * não existe. A revisão final confere quem fez dentro da mesma transação.
   */
  setCheck(
    id: string,
    key: string,
    value: { done: true; by: EditorialPerson; note: string | null } | { done: false },
    now: Date,
    /** Conferência de aparelho: vale também depois de publicado (não muda o conteúdo). */
    options?: { allowPublished?: boolean },
  ): Promise<EditorialItemView | null>
  /** Itens ainda abertos (não publicados) que apontam para o conteúdo. */
  openByTarget(kind: EditorialTargetKind, id: string): Promise<EditorialItemView[]>
  contentRoles(kind: ContentRoleTarget, id: string): Promise<ContentRolesView>
  replaceContentRoles(
    input: ContentRolesView,
    assignedBy: string,
    now: Date,
  ): Promise<ContentRolesView>
}

/** O conteúdo real está no ar agora? (curso publicado, aula publicada, revisão vigente…) */
export interface EditorialTargetStatus {
  isLive(kind: EditorialTargetKind, id: string): Promise<boolean>
}

/**
 * Aviso antecipado para os editores. A qualificação que autoriza a publicação e o fechamento
 * dos itens são obrigatoriamente revalidados na transação do conteúdo.
 */
export interface EditorialPublicationGate {
  /**
   * Lança `EDITORIAL_NOT_QUALIFIED` quando um item que conta não está qualificado. Quando o
   * conteúdo entra no ar agora (`goingLive`), conta o item do próprio conteúdo e os itens em
   * Qualificação; no conteúdo já no ar, só os itens em Qualificação. Uma explicação ainda em
   * pauta não congela uma aula publicada.
   */
  assertReady(kind: EditorialTargetKind, id: string, options: { goingLive: boolean }): Promise<void>
}

export const NO_EDITORIAL_GATE: EditorialPublicationGate = {
  assertReady: async () => {},
}
