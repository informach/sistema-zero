import type { Casa } from './catalogo'
// A identidade dos vasos liga o desenho às culturas. Guardar cada versão sem
// clonar os móveis permite restaurar a ordem das plantas ao desfazer um giro.
export function historicoDoLote() {
  const anteriores: Casa[] = [],
    seguintes: Casa[] = []
  function trocar(origem: Casa[], destino: Casa[], atual: Casa) {
    const casa = origem.pop()
    if (!casa) return atual
    destino.push(atual)
    return casa
  }
  return {
    get podeDesfazer() {
      return anteriores.length > 0
    },
    get podeRefazer() {
      return seguintes.length > 0
    },
    limpar() {
      anteriores.length = seguintes.length = 0
    },
    registrar(casa: Casa) {
      anteriores.push(casa)
      if (anteriores.length > 60) anteriores.shift()
      seguintes.length = 0
    },
    desfazer(atual: Casa) {
      return trocar(anteriores, seguintes, atual)
    },
    refazer(atual: Casa) {
      return trocar(seguintes, anteriores, atual)
    },
  }
}
