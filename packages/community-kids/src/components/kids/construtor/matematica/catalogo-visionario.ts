import visionario from './visionario-basico.json'

// A correção do simulado do Visionário só reconhece o acervo do Básico do Visionário (o nível
// `visionario-basico` do mapa). Não depende do player nem dos demais mapas.
const indice = new Map(visionario.map((item) => [item.id, item.atividade] as const))
export const TOTAL_ATIVIDADES_DO_VISIONARIO = indice.size

/** A atividade é do Básico do Visionário (o id e o título do catálogo)? */
export function isVisionaryBasicItem(item: { activityId: string; title: string }) {
  return indice.get(item.activityId) === item.title
}

/** O acervo inteiro é o do Básico do Visionário (o mesmo reconhecimento do mapa, `tentativas.ts`)? */
export function isVisionaryBasicLibrary(items: readonly { activityId: string; title: string }[]) {
  return (
    items.length === indice.size &&
    new Set(items.map((item) => item.activityId)).size === indice.size &&
    items.every(isVisionaryBasicItem)
  )
}
