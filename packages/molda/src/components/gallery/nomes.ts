import { nomeDaSugestao } from '@sistemazero/ui/creator-gallery-band-nomes'
import { COPY } from '../../core/copy'
import { displayModelName } from '../../core/displayName'
import { normalizeAssetName } from '../../core/names'

/**
 * O nome do modelo como se LÊ até o Explorador. O arquivo segue sem acento e com hífen; na tela
 * voltam o espaço, a maiúscula e, nos nomes que a plataforma sugeriu, o acento.
 */
export function nomeNaTela(arquivo: string): string {
  const sugerido = nomeDaSugestao(arquivo)
  if (sugerido) return sugerido
  const lido = displayModelName(arquivo)
  return lido.charAt(0).toLocaleUpperCase('pt-BR') + lido.slice(1)
}

/** Do Construtor em diante o nome é o do arquivo. O que não serve volta inteiro, para ser conferido. */
export const nomeArrumado = (nome: string): string => normalizeAssetName(nome) ?? nome.trim()
export const nomeQueFalta = (nome: string): string | null =>
  normalizeAssetName(nome) ? null : COPY.newAsset.nameInvalid
