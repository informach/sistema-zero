import inventor from './inventor.json'

// A correção do simulado do Inventor só reconhece o acervo do Básico do Inventor (o nível
// `inventor` do mapa). Não depende do player nem dos demais mapas.
const indice = new Map(inventor.map((item) => [item.id, item.atividade] as const))
export const TOTAL_ATIVIDADES_DO_INVENTOR = indice.size

/** A atividade é do Básico do Inventor (o id e o título do catálogo)? */
export function isInventorBasicItem(item: { activityId: string; title: string }) {
  return indice.get(item.activityId) === item.title
}

/** O acervo inteiro é o do Básico do Inventor (o mesmo reconhecimento do mapa, `tentativas.ts`)? */
export function isInventorBasicLibrary(items: readonly { activityId: string; title: string }[]) {
  return (
    items.length === indice.size &&
    new Set(items.map((item) => item.activityId)).size === indice.size &&
    items.every(isInventorBasicItem)
  )
}
