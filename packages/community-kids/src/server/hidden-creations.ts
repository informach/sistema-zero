import 'server-only'
import { StudioGameMarksSchema } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { cache } from 'react'
import { shell } from './shell-context'

const NONE: ReadonlySet<string> = new Set()

/** Onde o Members guarda as marcas de cada ferramenta (o Molda ainda não tem). */
const MARKS_PATH: Partial<Record<'studio' | 'pinta' | 'molda', string>> = {
  studio: '/members/studio-game-marks',
  pinta: '/members/pinta-drawing-marks',
}

/**
 * Os itens que a criança tirou da galeria e que ainda estão guardados (até 30 dias), para as
 * leituras do servidor (Início, Criar, acervo, Mural) não mostrarem o que sumiu da galeria.
 * O Estúdio e, desde 19/12/2026, o Pinta têm marcas. Falha na leitura = nada escondido: a lista
 * nunca cai por isso.
 */
export const hiddenCreationIds = cache(
  async (tool: 'studio' | 'pinta' | 'molda'): Promise<ReadonlySet<string>> => {
    const path = MARKS_PATH[tool]
    if (!path) return NONE
    try {
      const result = await shell.gateway.gatewayFetchReadonly(path, { timeoutMs: 1500 })
      const parsed = StudioGameMarksSchema.safeParse(result.status === 200 ? result.body : null)
      return parsed.success ? new Set(parsed.data.removed.map((mark) => mark.itemId)) : NONE
    } catch {
      return NONE
    }
  },
)
