import { COPY } from '../../core/copy'
import { normalizeAssetName } from '../../core/project'

/** Do Construtor em diante o nome é o do arquivo. O que não serve volta inteiro, para ser conferido. */
export const nomeArrumado = (nome: string): string => normalizeAssetName(nome) ?? nome.trim()
export const nomeQueFalta = (nome: string): string | null =>
  normalizeAssetName(nome) ? null : COPY.newAsset.nameInvalid
