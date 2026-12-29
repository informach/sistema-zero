'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * "O jogo da festa está aberto?" (24/12/2026). O editor da aula continua montado por baixo da festa,
 * com o jogo rodando: sem calar o de baixo, a música tocava em dobro. Estado de módulo, como o de
 * `lesson-activity-expansion`: uma aba só tem uma aula aberta.
 */
let abertos = 0
const ouvintes = new Set<() => void>()

function mudar(delta: number) {
  abertos += delta
  for (const ouvinte of ouvintes) ouvinte()
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** O diálogo do jogo chama enquanto está na tela. */
export function useReportLessonGameOpen() {
  useEffect(() => {
    mudar(1)
    return () => mudar(-1)
  }, [])
}

export function useLessonGameOpen(): boolean {
  return useSyncExternalStore(
    assinar,
    () => abertos > 0,
    () => false,
  )
}
