import { capaEmDados } from './capa'
import type { Musica } from './galeria'

const capas = new WeakMap<Musica, string>()
/** A capa da música. Cada música guardada é imutável: desenha uma vez só. */
export function capaDe(musica: Musica): string {
  let capa = capas.get(musica)
  if (!capa) {
    capa = capaEmDados(musica)
    capas.set(musica, capa)
  }
  return capa
}

/** A capa na barra e nas janelas. O nome da música já está escrito ao lado. */
export const Capa = ({ musica }: { musica: Musica }) => <img src={capaDe(musica)} alt="" />
