import {
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolWallAttentionView,
  type SchoolWallDecision,
  type SchoolWallReviewItemView,
  type SchoolWallReviewView,
} from '@sistemazero/core/institutions'
import { escolaErrorMessage } from './escola-api'
import { formatShortDay } from './escola-format'

/**
 * C4 (Sistema Zero Escola, S03): as regras puras do mural da turma no Escola (P1 e P2). A equipe vê
 * o nome do cadastro e o apelido que aparece no mural; a turma e a escola só veem o apelido.
 */

/**
 * "Mural da turma · 3" (o número só com jogo esperando a decisão). Revisão do C4: é a conta exata do
 * hub de todos os envios esperando, com o que mudou depois do envio (a equipe pode não aprovar).
 */
export function wallTabLabel(review: Pick<SchoolWallReviewView, 'pendingCount'> | null): string {
  return review && review.pendingCount > 0
    ? `${SCHOOL_WALL_STAFF_TEXTS.tab} · ${review.pendingCount}`
    : SCHOOL_WALL_STAFF_TEXTS.tab
}

/** "Bruno Tavares · no mural como Bruno T. · enviado em 09/03". */
export function wallItemDetail(item: SchoolWallReviewItemView): string {
  return `${item.studentName} · no mural como ${item.authorNickname} · enviado em ${formatShortDay(item.createdAt)}`
}

/**
 * O que a equipe pode fazer com o envio agora (o serviço confere de novo). Revisão do C4: o jogo que
 * mudou depois do envio não abre nem é aprovado (aprovar só vale para a versão de agora), mas pode
 * não ser aprovado, com o motivo que o aluno lê. Tirar do mural vale para todo aprovado, mesmo o que
 * mudou (para os alunos ele já saiu do mural).
 */
export function wallItemActions(
  item: Pick<SchoolWallReviewItemView, 'state'>,
  list: 'pending' | 'onWall',
): { play: boolean; approve: boolean; reject: boolean; remove: boolean } {
  return {
    play: item.state === 'esperando' || item.state === 'no_mural',
    approve: list === 'pending' && item.state === 'esperando',
    reject: list === 'pending' && (item.state === 'esperando' || item.state === 'mudou'),
    remove: list === 'onWall',
  }
}

/**
 * Revisão do C4: o que a lista "Esperando você" diz em texto sobre o número da aba: quantos dos
 * jogos que aparecem mudaram depois do envio (eles contam) e quando o número passa do que aparece.
 */
export function wallPendingNotes(
  review: Pick<SchoolWallReviewView, 'pending' | 'pendingCount'>,
): string[] {
  const changed = review.pending.filter((item) => item.state === 'mudou').length
  return [
    ...(changed > 0 ? [SCHOOL_WALL_STAFF_TEXTS.changedPending(changed)] : []),
    ...(review.pendingCount > review.pending.length
      ? [SCHOOL_WALL_STAFF_TEXTS.moreThanShown(review.pending.length, review.pendingCount)]
      : []),
  ]
}

/** A frase do que deu certo. */
export function wallDecisionDone(decision: SchoolWallDecision, title: string): string {
  if (decision === 'aprovar') return `"${title}" está no mural da escola.`
  if (decision === 'recusar') return `"${title}" não foi aprovado. O aluno vê o motivo no tablet.`
  return `"${title}" saiu do mural.`
}

/** A frase da recusa: o jogo que mudou tem a frase da equipe; o resto, a do serviço. */
export function wallErrorText(result: { status: number; body: unknown }, fallback: string): string {
  const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
  if (code === 'SCHOOL_WALL_SOURCE_CHANGED') return SCHOOL_WALL_STAFF_TEXTS.changed
  if (result.status === 0)
    return 'Não foi possível falar com o Escola agora. Confira a internet e tente de novo.'
  return escolaErrorMessage(result.body, result.status, fallback)
}

/**
 * "Pede sua atenção" (P1): a linha do mural com o total e o "Olhar" para a turma com mais jogos
 * esperando. `null` sem nada esperando.
 */
export function wallAttentionRow(
  view: SchoolWallAttentionView | null,
): { title: string; text: string; href: string; action: string } | null {
  if (!view || view.pending === 0) return null
  const first = [...view.classes].sort((a, b) => b.pending - a.pending)[0]
  if (!first) return null
  return {
    title: SCHOOL_WALL_STAFF_TEXTS.attention(view.pending),
    text: SCHOOL_WALL_STAFF_TEXTS.attentionHint,
    href: `/turmas/${first.classId}?parte=mural`,
    action: SCHOOL_WALL_STAFF_TEXTS.look,
  }
}
