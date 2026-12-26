import basic from './casos.json'

// A correção do simulado usa só as identidades do Básico. Não depende do player nem dos demais mapas.
// A partida é reconhecida pela identidade: o nome dela é da criança e pode mudar.
const ids = new Set(basic.map((item) => item.id))
export const TOTAL_ATIVIDADES_BASICAS = ids.size

export function isConstructorBasicItem({ activityId }: { activityId: string }) {
  return ids.has(activityId)
}

export function isConstructorBasicLibrary(items: readonly { activityId: string }[]) {
  return (
    items.length === ids.size &&
    items.every(isConstructorBasicItem) &&
    new Set(items.map((item) => item.activityId)).size === ids.size
  )
}
