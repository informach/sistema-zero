import { lifecycleContractForExtensions } from '../../extensions/lifecycle'

/**
 * O complemento precisa de uma extensão de jogo que ofereça o contexto descartável da partida
 * (MP-02). Sem ela, o gerador recusa a composição; o editor mostra este aviso nos blocos e
 * mantém a prévia no último estado válido, em vez de quebrar ao gerar.
 */
export const MULTIPLAYER_COMPOSITION_MESSAGE =
  'O Multiplayer funciona junto com o Jogo 2D, o Jogo 2D Avançado, o Jogo 3D ou o Jogo 3D Avançado. Os seus blocos continuam guardados.'

export function multiplayerCompositionIssue(
  extensions: readonly { extensionId: string }[] | undefined,
): string | null {
  if (!extensions?.some((extension) => extension.extensionId === 'multiplayer')) return null
  try {
    lifecycleContractForExtensions(extensions)
    return null
  } catch {
    return MULTIPLAYER_COMPOSITION_MESSAGE
  }
}
