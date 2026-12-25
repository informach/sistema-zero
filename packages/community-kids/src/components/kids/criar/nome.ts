import type { AgeBand } from '@sistemazero/core/age-bands'
import { nomeDaSugestao } from '@sistemazero/ui/creator-gallery-band-nomes'
import type { HomeCreation } from '@/lib/home-model'

/**
 * O nome como a criança lê. O Pinta e o Molda guardam o arquivo sem acento e com hífen; até o
 * Explorador a tela mostra "Gato herói" no lugar de "gato-heroi".
 */
export function nomeDaCriacao(
  { title, tool }: Pick<HomeCreation, 'title' | 'tool'>,
  faixa: AgeBand | null,
): string {
  if (faixa !== 'faisca' && faixa !== 'explorador') return title
  if (tool !== 'pinta' && tool !== 'molda') return title
  const sugerido = nomeDaSugestao(title)
  if (sugerido) return sugerido
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(title)) return title
  const lido = title.replaceAll('-', ' ')
  return lido.charAt(0).toLocaleUpperCase('pt-BR') + lido.slice(1)
}
