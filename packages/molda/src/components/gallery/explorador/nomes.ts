import { nomeDaSugestao } from '@sistemazero/ui/creator-gallery-band-nomes'
import { displayModelName } from '../../../core/displayName'

/**
 * O nome do modelo como o Explorador LÊ. O arquivo segue sem acento e com hífen; na tela voltam o
 * espaço, a maiúscula e, nos nomes que a plataforma sugeriu, o acento.
 */
export function nomeNaTela(arquivo: string): string {
  const sugerido = nomeDaSugestao(arquivo)
  if (sugerido) return sugerido
  const lido = displayModelName(arquivo)
  return lido.charAt(0).toLocaleUpperCase('pt-BR') + lido.slice(1)
}
