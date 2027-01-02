import { decodificar } from './malha-compacta'

export async function lerLote(entradas: [string, string][]) {
  return Promise.all(
    entradas.map(async ([id, dados]) => {
      const { quadros, indices, rgb, d } = await decodificar(id, dados)
      return { id, indices, rgb, altura: d[1]!, ...quadros[0]! }
    }),
  )
}
export type Lote = Awaited<ReturnType<typeof lerLote>>
