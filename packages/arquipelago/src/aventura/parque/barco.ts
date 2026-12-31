import { LAGUINHO } from '../aguas'
import { lagoDoBarco } from '../lagoParque'
import type { Montagem } from './montagem'
import { azul, coral, grupo, mel, neve } from './primitivas'

const { PI } = Math
export function montarBarco({ parque, pontos, formas }: Montagem) {
  const { caixa, bola, anel, assento } = formas
  const borda = grupo(parque, LAGUINHO.x, 0.105, LAGUINHO.z)
  borda.rotation.x = -PI / 2
  anel(borda, 0, 0, 0, 7.02, 0.08, neve)
  const barco = grupo(parque)
  caixa(barco, 0, 0.81, 0, 1.92, 0.52, 3.1, coral)
  for (const k of [-1, 1]) {
    caixa(barco, 0.91 * k, 1.18, 0, 0.2, 0.38, 3.21, neve)
    bola(barco, 0.95 * k, 1.05, 0.77, 0.27, mel)
  }
  assento(grupo(barco, 0, 1, 0), azul)
  caixa(barco, 0, 1.14, 1.48, 1.8, 0.27, 0.21, mel)
  const lago = lagoDoBarco(parque, barco)
  pontos.barco = (f: number) => lago.navegar(f)
  return lago
}
