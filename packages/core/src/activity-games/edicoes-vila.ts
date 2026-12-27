import type { VilaTier } from './vila-regras'

/** Uma edição da Vila por vez. A página não precisa das cenas para mostrar o mapa. */
export async function carregarMissoesDaVila(nivel: VilaTier) {
  if (nivel === 'avancado') return (await import('./vila-avancado.json')).default
  if (nivel === 'intermediario') return (await import('./vila-intermediario.json')).default
  return (await import('./vila-cenas.json')).default
}
