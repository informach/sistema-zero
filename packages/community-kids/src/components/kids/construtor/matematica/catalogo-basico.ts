import basic from './casos.json'

// A correção do simulado usa só os títulos do Básico. Não depende do player nem dos demais mapas.
const titles = new Set(basic.map((item) => item.atividade))
export const TOTAL_TITULOS_BASICOS = titles.size

export function isConstructorBasicTitle(title: string) {
  return titles.has(title)
}

export function isConstructorBasicLibrary(items: readonly { title: string }[]) {
  return (
    items.length === titles.size &&
    items.every((item) => isConstructorBasicTitle(item.title)) &&
    new Set(items.map((item) => item.title)).size === titles.size
  )
}
