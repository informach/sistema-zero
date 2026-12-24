import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'
import { vilaTier } from './vila-progress'

/** As missões da Vila das Moedas em cada nível (o mapa só abre com todas). */
const MISSOES_DA_VILA = 44

/**
 * A etapa biblioteca de uma trilha tem mapa do Explorador? São os dois mapas da página
 * Bibliotecas: a Vila das Moedas (as 44 missões de um nível) e a Expedição dos Números (as paradas
 * de uma trilha de Matemática do Explorador). A Computação já é reconhecida antes, em toda faixa.
 */
export function temMapaDoExplorador(
  atividades: readonly { id: string; title: string; revisionId: string }[],
): boolean {
  if (atividades.length === MISSOES_DA_VILA && vilaTier(atividades)) return true
  const paradas = faiscaTrilhaDaBiblioteca(
    atividades.map(({ id, title, revisionId }) => ({ activityId: id, title, revisionId })),
  )
  return paradas?.[0]?.perfil === 'explorador'
}
