import { createStudioGameMarks, PINTA_DRAWING_MARKS_API } from './studio-game-marks'

/** Os desenhos do Pinta que a criança tirou da galeria (os ids), para quem lê a galeria. */
export type PintaHiddenDrawings = () => Promise<ReadonlySet<string>>

/**
 * Os desenhos tirados (galeria do Pinta da Faísca, 19/12/2026): o "Tirar daqui" guarda o desenho
 * por 30 dias neste aparelho, escondido. Quem lê a galeria fora do Pinta (a gaveta "Trazer do
 * Pinta" do Estúdio, o quadro do Pensa, o esboço do Inventor no Molda) também não o mostra.
 * Só o perfil da criança tem marcas; sem `viewerId`, nada. Falha = nada escondido (a lista nunca
 * cai por isso).
 */
export function pintaHiddenDrawings(
  viewerId: string | null | undefined,
): PintaHiddenDrawings | undefined {
  if (!viewerId) return undefined
  const marks = createStudioGameMarks({ viewerId, basePath: PINTA_DRAWING_MARKS_API })
  return async () => {
    try {
      const { removed } = await marks.list()
      return new Set(removed.map((mark) => mark.itemId))
    } catch {
      return new Set()
    }
  }
}
