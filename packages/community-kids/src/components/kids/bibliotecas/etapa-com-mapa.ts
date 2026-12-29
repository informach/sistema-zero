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
import { libraryActivityHref, libraryStepHref } from '@/lib/band-tracks'
import {
  type FaiscaParada,
  faiscaTrilhaDaBiblioteca,
  faiscaTrilhaDasParadas,
} from '@/lib/faisca-biblioteca'
import { faixaDaMatematica, nivelDaMatematica } from '../construtor/matematica/nomes'
import { ordemDaPratica } from './catalogo-praticas'
import { MATERIAS, NOME_DO_NIVEL } from './dados'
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

import {
  nomeDoLaboratorio,
  posicaoDoLaboratorio,
} from '@sistemazero/core/activity-library/activity-title'

type ComTitulo = { title: string }
type Laboratorio<T> = { nome: string; atividade: T }

/**
 * Sem laboratórios, manter a própria lista. Com eles, separar sem mudar a ordem das paradas: as
 * missões saem na ordem do número do título, porque o acervo chega na ordem dos ids.
 */
export function separarLaboratorios<T extends ComTitulo>(
  atividades: T[],
): {
  paradas: T[]
  laboratorios: Laboratorio<T>[]
}
export function separarLaboratorios<T extends ComTitulo>(
  atividades: readonly T[],
): {
  paradas: readonly T[]
  laboratorios: Laboratorio<T>[]
}
export function separarLaboratorios<T extends ComTitulo>(atividades: readonly T[]) {
  const laboratorios: Laboratorio<T>[] = []
  let paradas: T[] | undefined
  for (const [i, atividade] of atividades.entries()) {
    const nome = nomeDoLaboratorio(atividade.title)
    if (nome) {
      paradas ??= atividades.slice(0, i)
      laboratorios.push({ nome, atividade })
    } else paradas?.push(atividade)
  }
  laboratorios.sort(
    (a, b) => posicaoDoLaboratorio(a.atividade.title) - posicaoDoLaboratorio(b.atividade.title),
  )
  return { paradas: paradas ?? atividades, laboratorios }
}

function desenhoDeComputacao(paradas: readonly ComTitulo[]) {
  const tela = mapaDeComputacao(paradas)
  if (!tela) return
  return {
    faixa: faixaDeComputacao(tela),
    materia: 'computacao',
    nivel: nivelDoMapa(tela),
  } satisfies DesenhoDaEtapa
}

/** A página avulsa não tem a trilha. Reconhecer só o catálogo completo que o Members entregou. */
export function desenhoDoDocumento(pagina?: { items: readonly ComTitulo[]; hasMore: boolean }) {
  if (!pagina || pagina.hasMore) return
  return (
    ordemDaPratica(pagina.items)?.desenho ??
    desenhoDeComputacao(separarLaboratorios(pagina.items).paradas)
  )
}

/** Identificar só a ilustração. A abertura ainda depende da consulta atual ao acervo e à licença. */
export function mapaDaEtapa(atividades: readonly Atividade[]): { desenho: DesenhoDaEtapa } | null {
  const pratica = ordemDaPratica(atividades)
  if (pratica) return { desenho: pratica.desenho }
  atividades = separarLaboratorios(atividades).paradas
  const computacao = desenhoDeComputacao(atividades)
  if (computacao) return { desenho: computacao }
  const vila = atividades.length === MISSOES_DA_VILA && vilaTier(atividades)
  if (vila)
    return {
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
    return { desenho: { faixa, nivel, materia: 'financas' } }
  }
  const comActivityId = atividades.map(({ id, title, revisionId }) => ({
    activityId: id,
    title,
    revisionId,
  }))
  const paradas = faiscaTrilhaDaBiblioteca(comActivityId)
  if (paradas) return { desenho: desenhoDasMissoes(paradas) }
  if (!isConstructorLibrary(comActivityId)) return null
  const level = constructorLevel(comActivityId)
  return {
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

/** Dentro da trilha, a troca de nível mantém o caminho de volta e só oferece etapas dela. */
export function niveisDaEtapa(
  trilha: { id: string; items: readonly LearnerTrackItemView[] },
  { materia, faixa }: Pick<DesenhoDaEtapa, 'materia' | 'faixa'>,
) {
  if (materia !== 'digitacao' && materia !== 'empreendedorismo' && materia !== 'computacao') return
  // A trilha já trouxe o catálogo visível. Não consultar e auditar as mesmas
  // bibliotecas outra vez só para montar links. Cada destino valida o acesso.
  return trilha.items.flatMap(({ library }) => {
    if (!library) return []
    const desenho =
      materia !== 'computacao'
        ? ordemDaPratica(library.activities)?.desenho
        : desenhoDeComputacao(separarLaboratorios(library.activities).paradas)
    if (!desenho || desenho.faixa !== faixa || desenho.materia !== materia) return []
    const id = desenho.nivel
    return [{ id, nome: NOME_DO_NIVEL[id], href: libraryStepHref(trilha.id, library.libraryId) }]
  })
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
  const pratica = etapa.library && ordemDaPratica(etapa.library.activities)
  const financas = etapa.library && financeira(etapa.library.activities)
  return {
    nome: pratica
      ? MATERIAS[pratica.desenho.materia].final
      : financas
        ? MATERIAS.financas.final
        : MATERIAS.matematica.final,
    href: libraryActivityHref(trilha.id, prova.libraryId, unica),
    feito: prova.done >= prova.total,
  }
}
const financeira = (atividades: readonly Atividade[]) =>
  !!financeLibrary(atividades) || !!vilaTier(atividades)
