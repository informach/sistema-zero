import type { AgeBand } from '@sistemazero/core/age-bands'
import { bandTrackLibraryProgress, type LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { desde, passo } from '@sistemazero/member-shell/components/kids'
import { itemStatus } from './band-tracks'

/** O que a janela da etapa diz. Só apresentação: quem abre e quem não abre vem do servidor. */
export interface JanelaDaEtapa {
  readonly tipo: 'curso' | 'biblioteca' | 'atividade' | 'desafio' | 'feita' | 'fechada'
  /** A plaquinha em cima do nome. Na Faísca só a etapa fechada tem. */
  readonly plaquinha: string | null
  readonly frase: string | null
  /** "15 aulas" ou "2 de 6 atividades", do Construtor em diante. */
  readonly conta: string | null
  /** O botão que leva para a etapa. `null` na etapa que ainda não abre. */
  readonly acao: string | null
}

const aulas = (n: number) => (n === 1 ? '1 aula' : `${n} aulas`)

/** Quantas aulas ou atividades a etapa tem e, no meio dela, quantas já foram. */
export function contaDaEtapa(item: LearnerTrackItemView): string | null {
  if (item.kind === 'library')
    return item.library ? bandTrackLibraryProgress(item.library.done, item.library.total) : null
  if (!item.lessons?.total) return null
  const { done, total } = item.lessons
  return done > 0 && !item.done ? `${done} de ${aulas(total)}` : aulas(total)
}

const PLAQUINHA = {
  curso: 'Curso',
  biblioteca: 'Biblioteca',
  atividade: 'Atividade',
  desafio: 'Desafio',
  feita: 'Você terminou',
  fechada: 'Ainda fechada',
} as const

const NAO_ABRE: Partial<Record<AgeBand, string>> = {
  faisca: 'Vamos para outra?',
  explorador: 'Esta etapa ainda não abre para você. As outras continuam abertas.',
  construtor: 'O acesso a esta etapa está sendo preparado. As outras continuam abertas.',
}

const UM_MAPA: Partial<Record<AgeBand, string>> = {
  faisca: 'Um mapa cheio de brincadeiras.',
  explorador: 'Um mapa com atividades para escolher.',
  construtor: 'Um mapa com paradas. Você escolhe por onde seguir.',
}

/** A biblioteca de uma atividade só (o desafio final) abre direto na atividade, sem mapa. */
const umaSo = (item: LearnerTrackItemView) => item.library?.total === 1

function acaoDaEtapa(item: LearnerTrackItemView, faixa: AgeBand): string {
  const { action } = itemStatus(item)
  if (item.kind === 'library') return umaSo(item) ? action : 'Abrir o mapa'
  if (item.done)
    return item.kind === 'course' && desde(faixa, 'construtor') ? 'Rever o curso' : 'Fazer de novo'
  if (faixa === 'faisca') return action
  return item.kind === 'course' ? 'Entrar no curso' : 'Abrir atividade'
}

/**
 * A janela que abre ao tocar numa etapa, nas sete faixas. `desafioDa`: o desafio da faixa seguinte,
 * que só no Explorador passa pela janela antes de abrir.
 */
export function janelaDaEtapa(
  item: LearnerTrackItemView,
  faixa: AgeBand,
  { abre = true, desafioDa = null }: { abre?: boolean; desafioDa?: string | null } = {},
): JanelaDaEtapa {
  const deOnde =
    item.kind === 'course' ? 'curso' : item.kind === 'library' ? 'biblioteca' : 'atividade'
  const tipo = !abre ? 'fechada' : desafioDa ? 'desafio' : item.done ? 'feita' : deOnde
  const plaquinha =
    faixa === 'faisca' && tipo !== 'fechada'
      ? null
      : tipo === 'biblioteca' && faixa === 'explorador'
        ? 'Atividades'
        : PLAQUINHA[tipo]
  const conta = desde(faixa, 'construtor') && abre ? contaDaEtapa(item) : null
  if (!abre) return { tipo, plaquinha, frase: passo(faixa, NAO_ABRE) ?? null, conta, acao: null }
  if (desafioDa)
    return {
      tipo,
      plaquinha,
      frase: `É da faixa ${desafioDa}. Vale XP em dobro.`,
      conta,
      acao: item.done
        ? 'Fazer de novo'
        : itemStatus(item).action === 'Continuar'
          ? 'Continuar'
          : 'Tentar o desafio',
    }
  const mapa = item.kind === 'library' && !umaSo(item) ? passo(faixa, UM_MAPA) : null
  return {
    tipo,
    plaquinha,
    frase: item.subtitle || mapa || null,
    conta,
    acao: acaoDaEtapa(item, faixa),
  }
}
