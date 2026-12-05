import type { ExtensionDefinition } from './types'

/**
 * A loja de extensões mostra o que já está no projeto e o que o perfil pode instalar. Uma
 * extensão `unlisted` (o complemento Multiplayer, até a partida online existir) só aparece
 * quando o projeto já a declara: nunca é oferecida para instalar.
 */
export function isOfferedInExtensionStore(
  extension: Pick<ExtensionDefinition, 'catalogVisibility'>,
  input: { installed: boolean; allowedForProfile: boolean },
): boolean {
  if (input.installed) return true
  return extension.catalogVisibility !== 'unlisted' && input.allowedForProfile
}
