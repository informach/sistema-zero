import type { LessonPlayerContextValue } from '@sistemazero/member-shell/components/lesson-player-context'
import type { LessonDetailView } from '@/lib/types'

/**
 * C3b (Sistema Zero Escola): o perfil que a família assumiu da escola guarda os rascunhos da aula
 * em casa no mesmo escritor canônico do tablet. Revisão do C3b: o envio do desenho do Pinta também
 * abriu em casa, do objeto canônico do rascunho da aula (`schoolOriginPintaDeliveryUrl`). D3: a
 * galeria da aula também, escolhendo entre os trabalhos desta aula
 * (`schoolOriginGalleryDeliveryUrl`), nunca as criações livres. Enquanto o perfil é preparado, nada
 * da aula fica guardado: a galeria mostra este texto no lugar do envio (também com a fonte em
 * `canonical`: sem a admissão, ele não guarda criação nenhuma para escolher).
 */
export const SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE = {
  gallery:
    'Este perfil ainda está sendo preparado. Volte daqui a pouco para escolher seus trabalhos desta aula.',
} as const

/**
 * Revisão do C3b: o perfil veio da escola e ainda não foi admitido (a leitura da aula diz
 * `lessonDraftSource: 'school_origin_preparing'`). Nenhum escritor guardaria o trabalho: o editor
 * não abre, e o bloco diz que o perfil está sendo preparado.
 */
export const SCHOOL_ORIGIN_PREPARING =
  'Este perfil ainda está sendo preparado. Volte daqui a pouco para fazer esta parte.'

/** Revisão do C3b: o BFF da entrega do desenho do Pinta em casa do perfil assumido da escola. */
export function schoolOriginPintaDeliveryUrl(lessonId: string, blockId: string) {
  return `/api/aulas/${encodeURIComponent(lessonId)}/entregas/pinta/${encodeURIComponent(blockId)}`
}

/** D3: o BFF da galeria da aula em casa do perfil assumido da escola (os trabalhos desta aula). */
export function schoolOriginGalleryDeliveryUrl(lessonId: string, blockId: string) {
  return `/api/aulas/${encodeURIComponent(lessonId)}/entregas/galeria/${encodeURIComponent(blockId)}`
}

/**
 * As opções do player em casa pela leitura da aula (quem decide é o servidor). `canonical`: o envio
 * do desenho e a galeria (com os trabalhos desta aula) vão aos BFFs do objeto canônico.
 * `school_origin_preparing`: o editor não abre (o texto do preparo) e a galeria mostra o texto. Sem
 * o campo, nada muda (o perfil criado pela família segue na galeria de sempre).
 *
 * Galeria da aula em casa (decisão de 09/12/2026): com `creationSource: 'canonical_subject'` na
 * leitura da aula (o Members só diz ao perfil de origem da escola, com a fonte global em
 * `canonical`, a régua que abre a galeria de sempre dele), a galeria é a de sempre, como a de todo
 * perfil da família: sem `lessonGallery` e listando do canônico (`creationSource: 'canonical'`). O
 * envio do desenho do Pinta e os rascunhos seguem pelo C3b. Em `legacy` e `frozen` o campo não vem
 * e fica a galeria da aula do D3. O tablet não passa por aqui (segue no D3).
 */
export function schoolOriginLessonPlayer(
  source: LessonDetailView['lessonDraftSource'],
  creationSource?: LessonDetailView['creationSource'],
): Pick<
  LessonPlayerContextValue,
  | 'deliveryUnavailable'
  | 'pintaDeliveryUrl'
  | 'editorUnavailable'
  | 'lessonGallery'
  | 'creationSource'
> {
  if (source === 'canonical' && creationSource === 'canonical_subject')
    return { pintaDeliveryUrl: schoolOriginPintaDeliveryUrl, creationSource: 'canonical' }
  if (source === 'canonical')
    return {
      pintaDeliveryUrl: schoolOriginPintaDeliveryUrl,
      lessonGallery: { url: schoolOriginGalleryDeliveryUrl },
    }
  if (source === 'school_origin_preparing')
    return {
      editorUnavailable: SCHOOL_ORIGIN_PREPARING,
      deliveryUnavailable: SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE,
    }
  return {}
}
