import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { mapaDeComputacao } from '@/components/kids/computacao/catalogo'
import { financeLibrary, financeSize } from '@/components/kids/construtor/financeira-progress'
import { isConstructorLibrary } from '@/components/kids/construtor/matematica/niveis'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { libraryActivityHref } from '@/lib/band-tracks'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'
import { MATERIAS } from './dados'
import type { PropsDoMapaDasBibliotecas } from './mapa-das-bibliotecas'

/** As missões da Vila das Moedas em cada nível (o mapa só abre com todas). */
const MISSOES_DA_VILA = 44

type Atividade = { id: string; title: string; revisionId: string }

/**
 * A etapa biblioteca de uma trilha abre o mapa? São os mesmos da página Bibliotecas. Cada um só abre
 * com a biblioteca inteira, então a conferência aqui é a mesma de lá.
 */
export function mapaDaEtapa(atividades: readonly Atividade[]) {
  if (mapaDeComputacao([...atividades])) return { adiantarAcesso: true }
  if (atividades.length === MISSOES_DA_VILA && vilaTier(atividades))
    return { adiantarAcesso: false }
  const financeira = financeLibrary(atividades)
  if (financeira)
    return atividades.length === financeSize(financeira) &&
      new Set(atividades.map(({ title }) => title)).size === atividades.length
      ? { adiantarAcesso: false }
      : null
  const comActivityId = atividades.map(({ id, title, revisionId }) => ({
    activityId: id,
    title,
    revisionId,
  }))
  if (faiscaTrilhaDaBiblioteca(comActivityId)) return { adiantarAcesso: false }
  return isConstructorLibrary(comActivityId) ? { adiantarAcesso: true } : null
}

export function etapaTemMapa(atividades: readonly Atividade[]): boolean {
  return mapaDaEtapa(atividades) !== null
}

/** A última ilha do mapa: a prova que vem logo depois desta biblioteca na trilha. */
export function provaDaEtapa(
  trilha: { id: string; items: readonly LearnerTrackItemView[] },
  etapa: LearnerTrackItemView,
): PropsDoMapaDasBibliotecas['final'] {
  const depois = trilha.items.slice(trilha.items.indexOf(etapa) + 1)
  const prova = depois.find((item) => item.library?.activities.length === 1)?.library
  const [unica] = prova?.activities ?? []
  if (!prova || !unica) return null
  const financas = etapa.library && financeira(etapa.library.activities)
  return {
    nome: financas ? MATERIAS.financas.final : MATERIAS.matematica.final,
    href: libraryActivityHref(trilha.id, prova.libraryId, unica),
    feito: prova.done >= prova.total,
  }
}
const financeira = (atividades: readonly Atividade[]) =>
  !!financeLibrary(atividades) || !!vilaTier(atividades)
