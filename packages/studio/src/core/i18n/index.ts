import { ptBR } from './pt-BR'
import { DICIONARIOS_DA_LISTA } from './shared'
import {
  createDictionaryTranslator,
  type Dicionarios,
  type Locale,
  type Translator,
} from './translator'

export type { Locale, Translator } from './translator'

const DICIONARIOS: Dicionarios = { 'pt-BR': ptBR }

/** Põe no Estúdio os textos de `ingles.ts`. */
export function acrescentarIngles(ingles: typeof import('./ingles')): void {
  DICIONARIOS.en = ingles.en
  DICIONARIOS_DA_LISTA.en = ingles.lista
}

/**
 * Tradução pura e segura para hosts JS sem tipagem. Um locale desconhecido cai
 * em pt-BR sem alterar estado global.
 */
export function translate(
  locale: Locale,
  key: string,
  vars: Record<string, string | number> = {},
): string {
  return createTranslator(locale)(key, vars)
}

export function createTranslator(locale: Locale = 'pt-BR'): Translator {
  return createDictionaryTranslator(DICIONARIOS, locale)
}

/** Tradução padrão para telas avulsas que não pertencem a uma instância Studio. */
export const t = createTranslator('pt-BR')

export { ptBR }
