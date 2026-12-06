import type { LessonPlayerContextValue } from '@sistemazero/member-shell/components/lesson-player-context'
import type { LessonDetailView } from '@/lib/types'

/**
 * C3b (Sistema Zero Escola): o perfil que a família assumiu da escola guarda os rascunhos da aula
 * em casa no mesmo escritor canônico do tablet. Revisão do C3b: o envio do desenho do Pinta também
 * abriu em casa, do objeto canônico do rascunho da aula (`schoolOriginPintaDeliveryUrl`). A galeria
 * segue fechada: ela escolhe criações das ferramentas livres, que esse perfil ainda não guarda na
 * conta. O bloco mostra o texto no lugar do botão de enviar, em vez de prometer um envio que falharia.
 */
export const SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE = {
  gallery:
    'Com o perfil que veio da escola, a entrega pela galeria ainda não abre em casa. Fale com a equipe.',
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

/**
 * As opções do player em casa pela leitura da aula (quem decide é o servidor). `canonical`: o envio
 * do desenho vai ao BFF do objeto canônico e a galeria mostra o texto. `school_origin_preparing`: o
 * editor não abre (o texto do preparo) e a galeria também mostra o texto. Sem o campo, nada muda.
 */
export function schoolOriginLessonPlayer(
  source: LessonDetailView['lessonDraftSource'],
): Pick<
  LessonPlayerContextValue,
  'deliveryUnavailable' | 'pintaDeliveryUrl' | 'editorUnavailable'
> {
  if (source === 'canonical')
    return {
      deliveryUnavailable: SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE,
      pintaDeliveryUrl: schoolOriginPintaDeliveryUrl,
    }
  if (source === 'school_origin_preparing')
    return {
      editorUnavailable: SCHOOL_ORIGIN_PREPARING,
      deliveryUnavailable: SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE,
    }
  return {}
}
