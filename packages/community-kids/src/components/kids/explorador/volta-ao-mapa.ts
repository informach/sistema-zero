import { activityAttemptHref, activityBackTarget, activityOrigin } from '@/lib/activity-return'
import { type CourseBackTarget, resolveCourseBack } from '@/lib/course-return'

/**
 * A volta dos jogos abertos pelo mapa de uma biblioteca por dentro da trilha (Explorador,
 * 24/12/2026). A origem `mapa-<trilha>` viaja no mesmo `?de=` das outras: o jogo volta para o mapa,
 * e o mapa, para a trilha. As demais origens seguem as regras de `lib/activity-return`.
 */
const MAPA = /^mapa-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

export function origemDoMapa(trilhaId: string): string {
  return `mapa-${trilhaId.toLowerCase()}`
}

/** A trilha do mapa de onde a criança veio; `null` em qualquer outra origem. */
export function trilhaDoMapa(from: string | undefined): string | null {
  return (from && MAPA.exec(from)?.[1]?.toLowerCase()) || null
}

/** A origem aceita (lista fechada, nunca um caminho livre). */
export function origemDaAtividade(from: string | undefined): string | undefined {
  const trilha = trilhaDoMapa(from)
  return trilha ? origemDoMapa(trilha) : activityOrigin(from)
}

export function voltaDaAtividade(libraryId: string, from: string | undefined): CourseBackTarget {
  const trilha = trilhaDoMapa(from)
  return trilha
    ? {
        href: `/trilhas/${trilha}/biblioteca/${encodeURIComponent(libraryId)}`,
        label: 'Voltar ao mapa',
      }
    : activityBackTarget(libraryId, from)
}

/** Na espera da ficha ainda não há dados do servidor. Só aceitamos os IDs que o mapa envia. */
export function voltaDuranteAbertura(busca: Pick<URLSearchParams, 'get'>): CourseBackTarget | null {
  const biblioteca = busca.get('biblioteca')
  const origem = origemDaAtividade(busca.get('de') ?? undefined)
  if (!origem || !biblioteca || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(biblioteca))
    return null
  return voltaDaAtividade(biblioteca, origem)
}

/** A saída de quem veio de Aprender quando a biblioteca ainda não é conhecida; `null` sem origem. */
export function voltaDeAprender(from: string | undefined): CourseBackTarget | null {
  const trilha = trilhaDoMapa(from)
  const origem = trilha ? `trilha-${trilha}` : activityOrigin(from)
  return origem ? resolveCourseBack(origem) : null
}

/** A ficha da atividade: o começo de cada jogo, ou o que explica por que ele não abre. */
export const enderecoDaAtividade = (
  libraryId: string,
  item: { activityId: string; revisionId: string },
  from?: string,
): string =>
  `/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${libraryId}${from ? `&de=${from}` : ''}`

export function enderecoDaTentativa(
  attemptId: string,
  from: string | undefined,
  level?: number,
): string {
  const href = activityAttemptHref(attemptId, from, level)
  const trilha = trilhaDoMapa(from)
  return trilha ? `${href}${href.includes('?') ? '&' : '?'}de=${origemDoMapa(trilha)}` : href
}
