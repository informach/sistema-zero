import realizador from './realizador-basico.json'

// A correção do simulado do Realizador só reconhece o acervo do Básico do Realizador (o nível
// `realizador-basico` do mapa, a biblioteca `matematica-realizador-basico`). Não depende do player
// nem dos demais mapas.
const indice = new Map(realizador.map((item) => [item.id, item.atividade] as const))
export const TOTAL_ATIVIDADES_DO_REALIZADOR = indice.size

/** A atividade é do Básico do Realizador (o id e o título do catálogo)? */
export function isRealizadorBasicItem(item: { activityId: string; title: string }) {
  return indice.get(item.activityId) === item.title
}

/** O acervo inteiro é o do Básico do Realizador (o mesmo reconhecimento do mapa, `tentativas.ts`)? */
export function isRealizadorBasicLibrary(items: readonly { activityId: string; title: string }[]) {
  return (
    items.length === indice.size &&
    new Set(items.map((item) => item.activityId)).size === indice.size &&
    items.every(isRealizadorBasicItem)
  )
}
