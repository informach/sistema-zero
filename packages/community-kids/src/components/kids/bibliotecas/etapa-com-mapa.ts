import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import {
  faixaDeComputacao,
  mapaDeComputacao,
  nivelDoMapa,
} from '@/components/kids/computacao/catalogo'
import {
  financeEdition,
  financeLibrary,
  financeSize,
} from '@/components/kids/construtor/financeira-progress'
import {
  constructorLevel,
  isConstructorLibrary,
} from '@/components/kids/construtor/matematica/niveis'
import { vilaTier } from '@/components/kids/explorador/vila-progress'
import { libraryActivityHref } from '@/lib/band-tracks'
import {
  type FaiscaParada,
  faiscaTrilhaDaBiblioteca,
  faiscaTrilhaDasParadas,
} from '@/lib/faisca-biblioteca'
import { faixaDaMatematica, nivelDaMatematica } from '../construtor/matematica/nomes'
import { MATERIAS } from './dados'
import type { PropsDoMapaDasBibliotecas } from './mapa-das-bibliotecas'
import type { NivelDoMapa } from './mapas'

/** As missões da Vila das Moedas em cada nível (o mapa só abre com todas). */
const MISSOES_DA_VILA = 44

type Atividade = { id: string; title: string; revisionId: string }

export type DesenhoDaEtapa = { faixa: AgeBand; materia: Materia; nivel: NivelDoMapa }
export function desenhoDasMissoes(paradas: readonly FaiscaParada[]) {
  const { perfil, level } = faiscaTrilhaDasParadas(paradas)
  return {
    faixa: perfil,
    materia: level.startsWith('financas-') ? 'financas' : 'matematica',
    nivel: level.replace('financas-', '') as NivelDoMapa,
  } satisfies DesenhoDaEtapa
}

/** Identificar só a ilustração. A abertura ainda depende da consulta atual ao acervo e à licença. */
export const deLaboratorio = ({ title }: { title: string }) => title.startsWith('Laboratório · ')
export function mapaDaEtapa(
  atividades: readonly Atividade[],
): { adiantarAcesso: boolean; desenho: DesenhoDaEtapa } | null {
  atividades = atividades.filter((a) => !deLaboratorio(a))
  const computacao = mapaDeComputacao(atividades)
  if (computacao)
    return {
      adiantarAcesso: true,
      desenho: {
        faixa: faixaDeComputacao(computacao),
        materia: 'computacao',
        nivel: nivelDoMapa(computacao),
      },
    }
  const vila = atividades.length === MISSOES_DA_VILA && vilaTier(atividades)
  if (vila)
    return {
      adiantarAcesso: false,
      desenho: { faixa: 'explorador', materia: 'financas', nivel: vila },
    }
  const financeira = financeLibrary(atividades)
  if (financeira) {
    if (
      atividades.length !== financeSize(financeira) ||
      new Set(atividades.map(({ title }) => title)).size !== atividades.length
    )
      return null
    const { faixa, nivel } = financeEdition(financeira)
    return { adiantarAcesso: false, desenho: { faixa, nivel, materia: 'financas' } }
  }
  const comActivityId = atividades.map(({ id, title, revisionId }) => ({
    activityId: id,
    title,
    revisionId,
  }))
  const paradas = faiscaTrilhaDaBiblioteca(comActivityId)
  if (paradas) return { adiantarAcesso: false, desenho: desenhoDasMissoes(paradas) }
  if (!isConstructorLibrary(comActivityId)) return null
  const level = constructorLevel(comActivityId)
  return {
    adiantarAcesso: true,
    desenho: {
      faixa: faixaDaMatematica(level),
      nivel: nivelDaMatematica(level),
      materia: 'matematica',
    },
  }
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
