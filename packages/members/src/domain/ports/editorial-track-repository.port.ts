import type {
  EditorialTrackInput,
  EditorialTrackPatch,
  EditorialTrackView,
  PublishedTrack,
} from '@sistemazero/core/editorial'

export interface EditorialTrackCourseRef {
  id: string
  audience: 'kids' | 'adult'
  modality: 'recorded' | 'live'
  learner: 'child' | 'parents'
}

/** Contagens cruas de quem começou; o serviço aplica o piso de privacidade. */
export interface EditorialTrackStartCounts {
  started: number
  continued: number
  courses: { courseId: string; started: number }[]
}

export interface EditorialTrackRepository {
  list(): Promise<EditorialTrackView[]>
  get(id: string): Promise<EditorialTrackView | null>
  /** Os cursos que existem entre os pedidos, com o público de cada um. */
  courses(ids: readonly string[]): Promise<EditorialTrackCourseRef[]>
  create(input: EditorialTrackInput, createdBy: string, now: Date): Promise<EditorialTrackView>
  /** Aplica se `version` ainda for a atual; `null` quando outra pessoa mudou antes. */
  update(id: string, patch: EditorialTrackPatch, now: Date): Promise<EditorialTrackView | null>
  /**
   * Grava a ordem inteira das trilhas do público numa transação; `false` quando a lista enviada
   * não é exatamente a atual (outra pessoa criou ou mexeu antes).
   */
  reorder(audience: 'kids' | 'adult', trackIds: readonly string[], now: Date): Promise<boolean>
  startCounts(courseIds: readonly string[]): Promise<EditorialTrackStartCounts>
  /**
   * Trilhas por faixa (T6): a trilha é da autoria por faixa (tem área, está em rascunho, tem
   * atividade ou desafio). A tela antiga não troca os itens dela: perderia o que ela não mostra.
   */
  managedByBands(id: string): Promise<boolean>
  /**
   * Trilhas ativas com cursos gravados e publicados, sem trilha vazia. Curso parental pertence
   * à vitrine adulta, preservando seu cadastro original; oficina ao vivo fica de fora.
   */
  published(audience: 'kids' | 'adult'): Promise<PublishedTrack[]>
}
