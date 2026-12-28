import type { initialLibraryMap } from '@sistemazero/member-shell/routes/activity-player'

export function documentoDoMapa(h: Pick<Headers, 'get' | 'has'>) {
  return (
    h.get('sec-fetch-dest') === 'document' &&
    h.get('sec-fetch-mode') === 'navigate' &&
    !h.has('rsc') &&
    !h.has('next-router-prefetch') &&
    !h.has('next-router-state-tree') &&
    !h.has('next-router-segment-prefetch') &&
    !['purpose', 'sec-purpose'].some((k) => /prefetch|prerender/i.test(h.get(k) ?? ''))
  )
}

export type MapaInicial = {
  libraryId: string
  subjectKey: string
  sessionId: string
  dados: ReturnType<typeof initialLibraryMap>
}

// Ao voltar pelo histórico, não usar a leitura do documento anterior nem conservar seu conteúdo.
const usadas = new WeakSet<MapaInicial['dados']>()
export function consumirDocumento(
  inicial: MapaInicial | undefined,
  libraryId: string,
  subjectKey: string,
  sessionId: string | null,
  desdeNavegacao: number,
) {
  if (!inicial || usadas.has(inicial.dados)) return
  usadas.add(inicial.dados)
  if (
    inicial.libraryId !== libraryId ||
    inicial.subjectKey !== subjectKey ||
    inicial.sessionId !== sessionId ||
    desdeNavegacao > 5000
  )
    return
  return inicial.dados
}
