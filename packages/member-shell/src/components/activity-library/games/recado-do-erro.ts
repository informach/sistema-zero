'use client'
import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import { PARTE_CERTA } from '@sistemazero/core/activity-games'
import { useRef } from 'react'

/**
 * O recado da última conferência. Quem erra do mesmo jeito outra vez não lê a mesma frase: no lugar
 * dela vem a dica, que é o próximo passo. Cada conferência tem o seu `recordedAt`.
 */
export function useRecadoDoErro(
  result: ActivityInteractionView | undefined,
  dicas: readonly string[],
  /** Passou para a parte seguinte: também volta como `not_yet`, e não é engano. */
  avancou = false,
): string | null {
  const ultimo = useRef({ quando: '', texto: '', vezes: 0 })
  const texto = result?.feedback || null
  if (!result || !texto || result.result !== 'not_yet') return texto
  if (avancou || result.marks?.includes(PARTE_CERTA)) return texto
  const antes = ultimo.current
  if (antes.quando !== result.recordedAt)
    ultimo.current = {
      quando: result.recordedAt,
      texto,
      vezes: antes.texto === texto ? antes.vezes + 1 : 1,
    }
  const outras = dicas.filter((dica) => dica !== texto)
  if (ultimo.current.vezes % 2 || !outras.length) return texto
  return outras[Math.min(ultimo.current.vezes / 2, outras.length) - 1] ?? texto
}
