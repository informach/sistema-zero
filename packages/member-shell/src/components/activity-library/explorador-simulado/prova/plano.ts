import type { QuestaoNoPlano, TrechoNoPlano } from '@sistemazero/ui/kids/jogo'
import type { ReactNode } from 'react'

/** As questões agrupadas pelos trechos da prova, na ordem dela. */
export const trechosNoPlano = (
  trechos: number,
  questoes: readonly (QuestaoNoPlano & Readonly<{ trecho: number }>)[],
  /** Ao lado do nome do trecho: o ritmo ou a meta. */
  lado?: (trecho: number) => ReactNode,
): TrechoNoPlano[] =>
  Array.from({ length: trechos }, (_, t) => ({
    nome: trechos > 1 ? `Trecho ${t + 1}` : undefined,
    lado: lado?.(t),
    questoes: questoes.filter((questao) => questao.trecho === t),
  }))
