import { isMultiplayerEngineId } from '@sistemazero/core/multiplayer/composition'
import { lifecycleContractForExtensions } from '../../extensions/lifecycle'

/**
 * O complemento precisa de uma extensão de jogo que ofereça o contexto descartável da partida
 * (MP-02). Sem ela, o gerador recusa a composição; o editor mostra este aviso nos blocos e
 * mantém a prévia no último estado válido, em vez de quebrar ao gerar.
 */
export const MULTIPLAYER_COMPOSITION_MESSAGE =
  'O Multiplayer funciona junto com o Jogo 2D, o Jogo 2D Avançado, o Jogo 3D, o Jogo 3D Avançado ou o Mundo 3D. Os seus blocos continuam guardados.'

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

/**
 * A IR dos blocos só lista as extensões cujos blocos aparecem. Um projeto Jogo 2D + Multiplayer
 * que ainda só tem blocos Multiplayer (as regras antes do jogo) precisa do motor instalado
 * para gerar a partida: ele entra na composição a partir da declaração do projeto. Projeto
 * sem Multiplayer, ou que já usa blocos do motor, não muda.
 */
export function withInstalledPrimaryForCompanion<
  T extends { extensions: { extensionId: string }[] },
>(ir: T, installed: readonly { id: string }[] | undefined): T {
  const ids = ir.extensions.map((extension) => extension.extensionId)
  if (!ids.includes('multiplayer') || ids.some(isMultiplayerEngineId)) return ir
  const primary = installed?.find((extension) => isMultiplayerEngineId(extension.id))
  return primary ? { ...ir, extensions: [{ extensionId: primary.id }, ...ir.extensions] } : ir
}
