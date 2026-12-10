import { parseSchoolWallPostView, SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'
import { STUDIO_RECORDED_VOICE_REFUSAL } from '@sistemazero/core/studio/recorded-voice'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'

/**
 * C4 (Sistema Zero Escola, S03): as frases do mural da escola no tablet para cada recusa do BFF. O
 * código vem do servidor; a tela nunca inventa uma situação.
 */
export function schoolWallSendText(status: number, code: string | null): string {
  if (code === 'SCHOOL_WALL_PAUSED' || code === 'SCHOOL_WALL_CLOSED')
    return SCHOOL_WALL_TEXTS.sendClosed
  // D2: o jogo que usa uma extensão ainda em construção (o Multiplayer escondido) não vai ao mural.
  if (code === 'SCHOOL_WALL_UNRELEASED_EXTENSION') return STUDIO_UNRELEASED_EXTENSION_REFUSAL
  // Proteção do menor: o jogo com a voz gravada da criança não vai para a turma.
  if (code === 'SCHOOL_WALL_RECORDED_VOICE') return STUDIO_RECORDED_VOICE_REFUSAL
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

/**
 * Revisão do C4: o que o bloco do Estúdio diz depois de mandar, pela situação e pelo `created` que o
 * servidor devolveu. O envio novo foi para a professora olhar; o mesmo jogo que já estava vivo não
 * cria outro envio: "já está no mural" (aprovado e igual) ou "já está esperando a professora".
 */
export function schoolWallSubmitResult(result: {
  status: number
  code: string | null
  body: unknown
}): { ok: boolean; message: string } {
  if (result.status !== 200 && result.status !== 201)
    return { ok: false, message: schoolWallSendText(result.status, result.code) }
  const body = result.body as { post?: unknown; created?: unknown } | null
  const post = parseSchoolWallPostView(body?.post)
  if (body?.created !== true && post?.state === 'no_mural')
    return { ok: true, message: SCHOOL_WALL_TEXTS.alreadyOnWall }
  if (body?.created !== true && post?.state === 'esperando')
    return { ok: true, message: SCHOOL_WALL_TEXTS.alreadyWaiting }
  return { ok: true, message: SCHOOL_WALL_TEXTS.sent }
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
