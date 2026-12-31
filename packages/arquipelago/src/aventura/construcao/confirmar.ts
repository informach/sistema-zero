import type { Estado } from '../contratos'
import type { Mapa } from '../expedicoes'
import type { Casa } from './catalogo'

interface Transacao {
  g: Estado
  editI: 0 | 1
  temp: Casa
  cabe?: (g: Estado) => boolean
  ordenarCulturas: () => NonNullable<Mapa['vasos']>[number]
  save: () => boolean
}
// A referência de cada lote e o histórico antigo permanecem intactos até o aceite.
// Falha explícita ou exceção no adaptador devolve os dois objetos originais.
export function confirmarCasa({ g, editI, temp, cabe, ordenarCulturas, save }: Transacao) {
  let semCopia = false,
    aceito = false
  const anterior = g.houses[editI]
  const mapaAntes = g.mapa

  const tinhaMapa = Object.hasOwn(g, 'mapa')
  try {
    const mudou = JSON.stringify(anterior) !== JSON.stringify(temp)
    g.houses[editI] = temp
    if (mudou) {
      const anteriores: Mapa['anteriores'] = [...(g.mapa?.anteriores ?? [null, null])]
      const primeiras: Mapa['primeiras'] = [...(g.mapa?.primeiras ?? [null, null])]
      primeiras[editI] ??= anteriores[editI] ?? anterior
      anteriores[editI] = anterior
      const comAnterior = { ...g.mapa, paginas: g.mapa?.paginas ?? [], anteriores }
      g.mapa = { ...comAnterior, primeiras }
      // Nunca descartar cópias existentes para abrir espaço para uma nova.
      if (cabe && !cabe(g)) {
        g.mapa = comAnterior
        if (!cabe(g)) {
          g.mapa = mapaAntes
          semCopia = true
        }
      }
    }
    if (mudou && mapaAntes?.vasos) {
      const lista = structuredClone(mapaAntes.vasos)
      lista[editI] = ordenarCulturas()
      g.mapa = { ...g.mapa, paginas: g.mapa?.paginas ?? [], vasos: lista }
    }

    aceito = save()
    return { aceito, semCopia }
  } finally {
    if (!aceito) {
      if (tinhaMapa) g.mapa = mapaAntes
      else delete g.mapa
      g.houses[editI] = anterior
    }
  }
}
