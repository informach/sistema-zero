import 'server-only'
import { StudioGameMarksSchema } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { cache } from 'react'
import { shell } from './shell-context'

const NONE: ReadonlySet<string> = new Set()

type Tool = 'studio' | 'pinta' | 'molda' | 'pensa' | 'sonora'

/** Onde o Members guarda as marcas de cada ferramenta. */
const MARKS_PATH: Record<Tool, string> = {
  studio: '/members/studio-game-marks',
  pinta: '/members/pinta-drawing-marks',
  molda: '/members/molda-model-marks',
  pensa: '/members/pensa-idea-marks',
  sonora: '/members/sonora-song-marks',
}

/**
 * Os itens que a criança tirou da galeria e que ainda estão guardados (até 30 dias), para as
 * leituras do servidor (Início, Criar, acervo, Mural) não mostrarem o que sumiu da galeria.
 * O Estúdio, o Pinta, o Molda, o Pensa e o Sonora têm marcas. Falha na leitura = nada
 * escondido: a lista nunca cai por isso.
 */
export const hiddenCreationIds = cache(async (tool: Tool): Promise<ReadonlySet<string>> => {
  const path = MARKS_PATH[tool]
  try {
    const result = await shell.gateway.gatewayFetchReadonly(path, { timeoutMs: 1500 })
    const parsed = StudioGameMarksSchema.safeParse(result.status === 200 ? result.body : null)
    return parsed.success ? new Set(parsed.data.removed.map((mark) => mark.itemId)) : NONE
  } catch {
    return NONE
  }
})
