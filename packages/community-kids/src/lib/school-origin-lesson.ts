import type { LessonPlayerContextValue } from '@sistemazero/member-shell/components/lesson-player-context'
import type { LessonDetailView } from '@/lib/types'

/**
 * C3b (Sistema Zero Escola): o perfil que a família assumiu da escola guarda os rascunhos da aula
 * em casa no mesmo escritor canônico do tablet. Revisão do C3b: o envio do desenho do Pinta também
 * abriu em casa, do objeto canônico do rascunho da aula (`schoolOriginPintaDeliveryUrl`). D3: a
 * galeria da aula também, escolhendo entre os trabalhos desta aula
 * (`schoolOriginGalleryDeliveryUrl`), nunca as criações livres. Enquanto o perfil é preparado, nada
 * da aula fica guardado: a galeria mostra este texto no lugar do envio.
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
 */
export function schoolOriginLessonPlayer(
  source: LessonDetailView['lessonDraftSource'],
): Pick<
  LessonPlayerContextValue,
  'deliveryUnavailable' | 'pintaDeliveryUrl' | 'editorUnavailable' | 'lessonGallery'
> {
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
