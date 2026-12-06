import { SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'

/**
 * C4 (Sistema Zero Escola, S03): as frases do mural da escola no tablet para cada recusa do BFF. O
 * código vem do servidor; a tela nunca inventa uma situação.
 */
export function schoolWallSendText(status: number, code: string | null): string {
  if (code === 'SCHOOL_WALL_PAUSED' || code === 'SCHOOL_WALL_CLOSED')
    return SCHOOL_WALL_TEXTS.sendClosed
  if (code === 'SCHOOL_WALL_ONLY_JAVASCRIPT') return SCHOOL_WALL_TEXTS.sendOnlyJavascript
  if (
    code === 'SCHOOL_WALL_NOT_SAVED' ||
    code === 'SCHOOL_WALL_SOURCE_CHANGED' ||
    code === 'SCHOOL_WALL_FILE_INVALID'
  )
    return SCHOOL_WALL_TEXTS.sendSaveFirst
  if (code === 'SCHOOL_WALL_NOT_PUBLISHABLE')
    return 'Este jogo não vai para o mural da escola. Fale com a professora.'
  if (code === 'SESSION_CHANGED') return 'Outra pessoa entrou neste tablet. Abra a página de novo.'
  if (code === 'SCHOOL_SESSION_REQUIRED' || status === 401)
    return 'Sua vez no tablet acabou. Entre de novo com o crachá.'
  return SCHOOL_WALL_TEXTS.sendFailed
}

/** A frase da lista do mural que não abriu. */
export function schoolWallListText(status: number, code: string | null): string {
  if (code === 'SCHOOL_WALL_CLOSED') return SCHOOL_WALL_TEXTS.closed
  if (code === 'SESSION_CHANGED') return 'Outra pessoa entrou neste tablet. Abra a página de novo.'
  if (code === 'SCHOOL_SESSION_REQUIRED' || status === 401)
    return 'Sua vez no tablet acabou. Entre de novo com o crachá.'
  if (status === 404) return 'O mural da escola abre para quem está matriculado.'
  return SCHOOL_WALL_TEXTS.unavailable
}

/** As cores do cartão (o título no lugar da capa: nenhum arquivo do jogo sai para a lista). */
const TILES = ['--band-ceu', '--band-menta', '--band-amarelo', '--band-lilas', '--band-rosa']

export function schoolWallTile(index: number): string {
  return `var(${TILES[index % TILES.length] ?? '--band-ceu'})`
}
