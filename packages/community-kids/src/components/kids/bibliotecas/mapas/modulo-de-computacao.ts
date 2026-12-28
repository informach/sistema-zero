import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { MapasDaMateria } from './tipos'

type Modulo = Promise<{ default: MapasDaMateria }>
// Sete módulos de arte pública. O servidor usa o próprio cache de módulos e não guarda pedidos.
const modulos = new Map<AgeBand, Modulo>()

export function moduloDeComputacao(faixa: AgeBand, carregar: () => Modulo) {
  if (typeof window === 'undefined') return carregar()
  const atual = modulos.get(faixa)
  if (atual) return atual
  const pedido = carregar()
  modulos.set(faixa, pedido)
  void pedido.catch(() => modulos.delete(faixa))
  return pedido
}
