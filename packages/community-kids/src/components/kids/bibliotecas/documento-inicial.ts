import type { initialLibraryMap } from '@sistemazero/member-shell/routes/activity-player'

export { isDocumentNavigation as documentoDoMapa } from '@sistemazero/member-shell/lib/document-navigation'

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
