import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import {
  PARA_FAZER_STATE_LABELS,
  type ParaFazerContinueItem,
  type ParaFazerFamilyItem,
  type ParaFazerHighlight,
  type ParaFazerState,
  type ParaFazerView,
  paraFazerDue,
} from '@sistemazero/member-shell/lib/para-fazer'

/** Para onde a atividade da escola abre em casa (só a que a professora deixou continuar). */
export function schoolHomeHref(
  activity: SchoolLearnerHomeActivityView,
  courseSlugs: ReadonlyMap<string, string>,
): string | null {
  if (!activity.mayContinueAtHome) return null
  if (activity.kind === 'biblioteca_atividade') {
    const query = new URLSearchParams({
      revisao: activity.contentRevisionId,
      biblioteca: activity.parentId,
    })
    return `/bibliotecas/atividade/${encodeURIComponent(activity.contentId)}?${query}`
  }
  const slug = courseSlugs.get(activity.parentId)
  return slug
    ? `/cursos/${encodeURIComponent(slug)}/aulas/${encodeURIComponent(activity.contentId)}`
    : null
}

/** Para onde a sugestão da família leva: a tentativa aberta ou a ficha da revisão sugerida. */
export function familyHref(item: ParaFazerFamilyItem): string {
  const { suggestion } = item
  if (suggestion.attempt && item.state !== 'nao-comecou')
    return `/bibliotecas/tentativa/${encodeURIComponent(suggestion.attempt.attemptId)}`
  const query = new URLSearchParams({
    revisao: suggestion.revisionId,
    biblioteca: suggestion.libraryId,
  })
  if (suggestion.variantId) query.set('variante', suggestion.variantId)
  return `/bibliotecas/atividade/${encodeURIComponent(suggestion.activityId)}?${query}`
}

export function continueHref(item: ParaFazerContinueItem): string {
  return `/bibliotecas/tentativa/${encodeURIComponent(item.attempt.attemptId)}`
}

const DIA_DA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })

/** O dia do prazo, curto: "sexta". */
export function diaDoPrazo(dueOn: string): string | null {
  const date = new Date(`${dueOn}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return DIA_DA_SEMANA.format(date).replace('-feira', '')
}

export type OrigemDoPedido = 'escola' | 'familia' | 'comecou' | 'feito'
export type EstadoDoPedido = 'novo' | 'parado' | 'esperando' | 'na-escola' | 'feito'

/**
 * Um pedido da escola, uma sugestão da família ou o que a própria pessoa começou, já com as
 * palavras da faixa: o mesmo no Aprender e na página "Para fazer".
 */
export interface Pedido {
  readonly chave: string
  readonly origem: OrigemDoPedido
  /** "Da escola", "Sugestão da família". */
  readonly de: string
  readonly titulo: string
  /** Quem pediu e até quando; `null` quando o estado já diz tudo. */
  readonly detalhe: string | null
  /** Só o prazo: é o que vai ao Ouvir, que não leva o nome de quem pediu. */
  readonly quando: string | null
  readonly estado: EstadoDoPedido
  readonly estadoDito: string
  /** `null` quando só se faz na escola, ou quando a aula ainda não abre em casa. */
  readonly href: string | null
  readonly acao: 'Começar' | 'Continuar' | 'Rever'
  readonly recados: number
}

const crianca = (faixa: AgeBand) => ageBandIndex(faixa) < ageBandIndex('construtor')

const ESTADO: Record<ParaFazerState, { estado: EstadoDoPedido; dito: string }> = {
  'nao-comecou': { estado: 'novo', dito: 'Ainda não abriu' },
  'em-construcao': { estado: 'parado', dito: 'Você começou' },
  'em-pausa': { estado: 'parado', dito: 'Você parou aqui' },
  aguardando: { estado: 'esperando', dito: 'Esperando a resposta' },
}

function doEstado(state: ParaFazerState, faixa: AgeBand) {
  const { estado, dito } = ESTADO[state]
  return { estado, estadoDito: crianca(faixa) ? dito : PARA_FAZER_STATE_LABELS[state] }
}

export const daEscola = (faixa: AgeBand) => (faixa === 'realizador' ? 'Da turma' : 'Da escola')

/** Um item da leitura no que o cartão mostra. */
export function pedidoDe(
  destaque: ParaFazerHighlight,
  faixa: AgeBand,
  cursos: ReadonlyMap<string, string>,
): Pedido {
  if (destaque.kind === 'escola') {
    const { item } = destaque
    const href = schoolHomeHref(item, cursos)
    const quem = crianca(faixa)
      ? item.teacherName
      : [item.teacherName, item.className].filter(Boolean).join(', ')
    const dia = item.dueOn ? diaDoPrazo(item.dueOn) : null
    const quando = !item.dueOn
      ? null
      : faixa === 'faisca'
        ? dia && `Até ${dia}`
        : paraFazerDue(item.dueOn)
    const naSala = faixa === 'realizador' ? 'Fazer em sala' : 'Fazer na escola'
    return {
      chave: `escola:${item.activityId}`,
      origem: 'escola',
      de: daEscola(faixa),
      titulo: activityLearnerTitle(item.title),
      // Quem lê pouco vê só o dia ("Até sexta"); quem mandou fica fora do cartão.
      detalhe: faixa === 'faisca' ? quando : [quem, quando].filter(Boolean).join(' · ') || null,
      quando,
      ...(href
        ? doEstado('nao-comecou', faixa)
        : {
            estado: 'na-escola' as const,
            estadoDito: crianca(faixa) ? 'Faça na escola' : naSala,
          }),
      href,
      acao: 'Começar',
      recados: item.unreadMessages,
    }
  }
  if (destaque.kind === 'familia') {
    const { item } = destaque
    return {
      chave: `familia:${item.suggestion.suggestionId}`,
      origem: 'familia',
      de: crianca(faixa) ? 'Da sua família' : 'Sugestão da família',
      titulo: activityLearnerTitle(item.suggestion.activityTitle),
      detalhe: faixa === 'explorador' ? 'Quando você quiser' : null,
      quando: faixa === 'explorador' ? 'Quando você quiser' : null,
      ...doEstado(item.state, faixa),
      href: familyHref(item),
      acao: item.state === 'nao-comecou' ? 'Começar' : 'Continuar',
      recados: 0,
    }
  }
  const { item } = destaque
  return {
    chave: `comecou:${item.attempt.attemptId}`,
    origem: 'comecou',
    de: 'Você começou',
    titulo: activityLearnerTitle(item.attempt.activityTitle),
    detalhe: null,
    quando: null,
    ...doEstado(item.state, faixa),
    href: continueHref(item),
    acao: 'Continuar',
    recados: 0,
  }
}

/** O que a pessoa terminou por último (só o Explorador mostra). */
export function pedidosFeitos(view: ParaFazerView): Pedido[] {
  return (view.done ?? []).map((attempt) => ({
    chave: `feito:${attempt.attemptId}`,
    origem: 'feito',
    de: 'Você terminou',
    titulo: activityLearnerTitle(attempt.activityTitle),
    detalhe: null,
    quando: null,
    estado: 'feito',
    estadoDito: 'Feito',
    href: `/bibliotecas/tentativa/${encodeURIComponent(attempt.attemptId)}`,
    acao: 'Rever',
    recados: 0,
  }))
}
