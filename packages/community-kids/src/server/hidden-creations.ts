import 'server-only'
import { StudioGameMarksSchema } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { cache } from 'react'
import { shell } from './shell-context'

const NONE: ReadonlySet<string> = new Set()

/**
 * Os itens que a criança tirou da galeria e que ainda estão guardados (até 30 dias), para as
 * leituras do servidor (Início, Criar, acervo, Mural) não mostrarem o que sumiu da galeria.
 * Só o Estúdio tem marcas hoje. Falha na leitura = nada escondido: a lista nunca cai por isso.
 */
export const hiddenCreationIds = cache(
  async (tool: 'studio' | 'pinta' | 'molda'): Promise<ReadonlySet<string>> => {
    if (tool !== 'studio') return NONE
    try {
      const result = await shell.gateway.gatewayFetchReadonly('/members/studio-game-marks', {
        timeoutMs: 1500,
      })
      const parsed = StudioGameMarksSchema.safeParse(result.status === 200 ? result.body : null)
      return parsed.success ? new Set(parsed.data.removed.map((mark) => mark.itemId)) : NONE
    } catch {
      return NONE
    }
  },
)
