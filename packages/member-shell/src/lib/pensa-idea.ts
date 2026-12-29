import { PensaBoardViewSchema } from '@sistemazero/core/pensa'
import {
  type PensaFaiscaStory,
  pensaIdeaBoardId,
  pensaIdeaProjectId,
  readPensaFaiscaStory,
} from '@sistemazero/core/pensa/faisca'
import { sessionFetch } from './session-fetch'

/**
 * A ponte do Pensa Faísca com o Estúdio ("Fazer no Estúdio"). O Pensa cria o projeto da ideia
 * (`ideia-<32 hex>`, o mesmo por quadro) e abre `/estudio?projeto=<id>&ideia=<quadro>`; o Estúdio
 * relê o quadro para mostrar a faixa "Minha ideia". O quadro é a verdade: nada da história viaja
 * no endereço.
 */
export function pensaIdeaStudioPath(boardId: string): string {
  const projectId = pensaIdeaProjectId(boardId)
  return `/estudio?projeto=${encodeURIComponent(projectId)}&ideia=${encodeURIComponent(boardId)}`
}

/** Volta ao quadro da ideia no Pensa. */
export function pensaIdeaBoardPath(boardId: string): string {
  return `/pensa?quadro=${encodeURIComponent(boardId)}`
}

/** O `?ideia=` vale só para o projeto daquele quadro; qualquer outra combinação é ignorada. */
export function pensaIdeaMatchesProject(boardId: string | null, projectId: string | null): boolean {
  if (!boardId || !projectId) return false
  try {
    return pensaIdeaProjectId(boardId) === projectId
  } catch {
    return false
  }
}

/** A galeria da Faísca também abre o jogo sem ?ideia=. Um vínculo explícito
 * divergente nunca autoriza uma leitura. A permissão do quadro continua no BFF. */
export function resolvePensaIdeaBoard(
  projectId: string | null,
  linkedBoardId: string | null,
  fromFaiscaGallery: boolean,
): string | null {
  if (!projectId) return null
  if (linkedBoardId !== null) {
    return pensaIdeaMatchesProject(linkedBoardId, projectId) ? linkedBoardId : null
  }
  return fromFaiscaGallery ? pensaIdeaBoardId(projectId) : null
}

/**
 * Lê o quadro pelo BFF do Pensa e devolve a história dos cinco lugares. `null` quando o quadro não
 * é do jeito da Faísca ou não chegou: o Estúdio abre o projeto sem a faixa.
 */
export async function loadPensaIdeaStory(
  boardId: string,
  viewerId: string | null,
  signal?: AbortSignal,
): Promise<PensaFaiscaStory | null> {
  const response = await sessionFetch(`/api/pensa/boards/${encodeURIComponent(boardId)}`, {
    cache: 'no-store',
    headers: viewerId ? { 'x-sz-viewer': viewerId } : {},
    ...(signal ? { signal } : {}),
  })
  // Servidor fora ou ocupado: lança, e a faixa mostra "Sua ideia não veio agora" com "Tentar de
  // novo". Quadro que não existe ou não é dela: nenhuma faixa.
  if (response.status >= 500 || response.status === 429) throw new Error('PENSA_IDEA_UNAVAILABLE')
  if (!response.ok) return null
  const parsed = PensaBoardViewSchema.safeParse(await response.json().catch(() => null))
  if (!parsed.success || parsed.data.id !== boardId) return null
  return readPensaFaiscaStory(parsed.data.document)
}
