import type { Volume } from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
import type { navegacao } from '../fisica/navegacao'
import type { objetosDaIlha } from './objetos'

// Remover só a decoração, depois do sorteio, para preservar a composição fora da área.
export function liberarDecoracao(
  { batch, shadows }: Pick<ReturnType<typeof objetosDaIlha>, 'batch' | 'shadows'>,
  { world, solids }: { world: Pick<MundoDasIlhas, 'removeCollider'>; solids: Volume[] },
  navegante: Pick<ReturnType<typeof navegacao>, 'remover'>,
  abranger: (x: number, z: number, raio: number) => boolean,
  preservar = (_id: string, _x: number, _z: number) => false,
) {
  retirarInstancias(
    { batch, shadows },
    { world, solids },
    navegante,
    (id, { x, z, w, d }) =>
      /^(pine2?|tree|oak|sakura|palm|orchard|bush|rock|grass|pink|red|tulip|daisy|flowers|stone)$/.test(
        id,
      ) &&
      !preservar(id, x, z) &&
      abranger(x, z, Math.hypot(w, d) / 2),
  )
}

export function retirarInstancias(
  { batch, shadows }: Pick<ReturnType<typeof objetosDaIlha>, 'batch' | 'shadows'>,
  { world, solids }: { world: Pick<MundoDasIlhas, 'removeCollider'>; solids: Volume[] },
  navegante: Pick<ReturnType<typeof navegacao>, 'remover'>,
  retirar: (id: string, item: import('../contratos').Instancia) => boolean,
) {
  const removidos = new Map<number, Set<number>>()
  for (const [id, lote] of Object.entries(batch)) {
    for (let i = lote.items.length - 1; i >= 0; i--) {
      const item = lote.items[i]!
      if (!retirar(id, item)) continue
      const { x, z, collider } = item
      let linha = removidos.get(x)
      if (!linha) {
        linha = new Set()
        removidos.set(x, linha)
      }
      linha.add(z)
      lote.items.splice(i, 1)
      if (!collider) continue
      const j = solids.findIndex((v) => v.hit === collider)
      if (j >= 0) navegante.remover(solids.splice(j, 1)[0]!)
      world.removeCollider(collider, false)
    }
  }
  if (!removidos.size) return
  // Preservar a ordem e a referência da lista usada na pintura da ilha.
  let destino = 0
  for (const sombra of shadows) {
    if (removidos.get(sombra[0])?.has(sombra[1])) continue
    shadows[destino++] = sombra
  }
  shadows.length = destino
}
