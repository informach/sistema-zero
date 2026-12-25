import {
  createDictionaryTranslator,
  type Dicionarios,
  type Locale,
  type Translator,
} from '../translator'
import { ptBR } from './pt-BR'

export const DICIONARIOS_DA_LISTA: Dicionarios = { 'pt-BR': ptBR }

/** Textos compartilhados: a lista de projetos não precisa carregar o vocabulário do Pro. */
export function createSharedTranslator(locale: Locale = 'pt-BR'): Translator {
  return createDictionaryTranslator(DICIONARIOS_DA_LISTA, locale)
}
