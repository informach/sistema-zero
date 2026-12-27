import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  dicaDaEtapa,
  type EtapaDoCon,
  etapaDoCon,
  type FaiscaGameConfig,
  MARCAS_DE_ETAPA,
  perguntaDoCon,
} from '@sistemazero/core/activity-games'
import { useRef } from 'react'

/** O número fica na mesma linha do cifrão e da medida dele (“R$ 25,00”, “31 °C”, “750 mL”). */
export const semQuebra = (texto: string) =>
  texto
    .replace(/R\$ (?=\d|$)/g, 'R$\u00a0')
    .replace(/(\d) (?=(?:°C|mL|kg|km|cm|m|g|L|min|h)(?![\p{L}\d]))/gu, '$1\u00a0')

type Guardado = Readonly<{ config: unknown; valores: string; marks: readonly string[] }>

/**
 * A etapa do conteúdo do ano do Construtor (`aula_con_ano`). Quem abre a etapa é a conferência, e ela
 * some da tela a cada toque e a cada dica: aqui ficam as marcas da última que valeu para este mesmo
 * quadro, e a estimativa que já foi aceita. Assim o teclado e as cartas não fecham no meio da resposta.
 */
export function useEtapaDoCon(
  config: FaiscaGameConfig,
  state: ActivityFaiscaGameState,
  result: ActivityInteractionView | undefined,
): Readonly<{
  etapa: EtapaDoCon
  marks: readonly string[]
  pergunta: string | null
  dica: string | null
}> | null {
  const guardado = useRef<Guardado | null>(null)
  const aceita = useRef<Readonly<{ config: unknown; antes: number }> | null>(null)
  if (config.mechanic !== 'aula_con_ano' || state.play.mechanic !== 'aula_con_ano') return null
  const { play } = state
  const valores = play.valores.join()
  if (result?.result === 'not_yet') {
    const daqui = result.marks ?? []
    guardado.current = {
      config,
      valores,
      marks: daqui.filter((mark) => MARCAS_DE_ETAPA.has(mark)),
    }
    if (play.antes !== null && !daqui.includes('antes'))
      aceita.current = { config, antes: play.antes }
  }
  const ultima = guardado.current
  const marks =
    ultima && ultima.config === config && ultima.valores === valores ? [...ultima.marks] : []
  if (
    play.antes !== null &&
    aceita.current?.config === config &&
    aceita.current.antes === play.antes &&
    !marks.includes('quadro')
  )
    marks.push('quadro')
  const erros = new Set([...marks, ...(result?.marks ?? [])])
  const etapa = etapaDoCon(config, play, erros)
  return { etapa, marks, pergunta: perguntaDoCon(config, etapa), dica: dicaDaEtapa(etapa) }
}
