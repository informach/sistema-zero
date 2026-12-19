import { createStudioGameMarks, MOLDA_MODEL_MARKS_API } from './studio-game-marks'

/** As criações do Molda que a criança tirou da galeria (os ids), para quem lê a galeria. */
export type MoldaHiddenModels = () => Promise<ReadonlySet<string>>

/**
 * As criações tiradas (galeria "Meus modelos" da Faísca, 19/12/2026): o "Tirar daqui" guarda a
 * criação por 30 dias neste aparelho, escondida. A gaveta "Trazer do Molda" do Estúdio também não a
 * mostra. Só o perfil da criança tem marcas; sem `viewerId`, nada. Falha = nada escondido.
 */
export function moldaHiddenModels(
  viewerId: string | null | undefined,
): MoldaHiddenModels | undefined {
  if (!viewerId) return undefined
  const marks = createStudioGameMarks({ viewerId, basePath: MOLDA_MODEL_MARKS_API })
  return async () => {
    try {
      const { removed } = await marks.list()
      return new Set(removed.map((mark) => mark.itemId))
    } catch {
      return new Set()
    }
  }
}
