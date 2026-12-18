import arquiteto from './arquiteto-basico.json'

// A correção do simulado do Arquiteto só reconhece o acervo do Básico do Arquiteto (o nível
// `arquiteto-basico` do mapa). Não depende do player nem dos demais mapas.
const indice = new Map(arquiteto.map((item) => [item.id, item.atividade] as const))
export const TOTAL_ATIVIDADES_DO_ARQUITETO = indice.size

/** A atividade é do Básico do Arquiteto (o id e o título do catálogo)? */
export function isArchitectBasicItem(item: { activityId: string; title: string }) {
  return indice.get(item.activityId) === item.title
}

/** O acervo inteiro é o do Básico do Arquiteto (o mesmo reconhecimento do mapa, `tentativas.ts`)? */
export function isArchitectBasicLibrary(items: readonly { activityId: string; title: string }[]) {
  return (
    items.length === indice.size &&
    new Set(items.map((item) => item.activityId)).size === indice.size &&
    items.every(isArchitectBasicItem)
  )
}
