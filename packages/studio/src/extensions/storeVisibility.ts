import type { ExtensionDefinition } from './types'

/**
 * A loja de extensões mostra o que já está no projeto e o que o perfil pode instalar. Uma
 * extensão `unlisted` (o complemento Multiplayer, até a partida online existir) só aparece
 * quando o projeto já a declara, ou quando o host liberou o laboratório da equipe
 * (`unlistedAllowed`) e o perfil pode instalá-la.
 */
export function isOfferedInExtensionStore(
  extension: Pick<ExtensionDefinition, 'catalogVisibility'>,
  input: { installed: boolean; allowedForProfile: boolean; unlistedAllowed?: boolean },
): boolean {
  if (input.installed) return true
  if (extension.catalogVisibility === 'unlisted')
    return input.unlistedAllowed === true && input.allowedForProfile
  return input.allowedForProfile
}
