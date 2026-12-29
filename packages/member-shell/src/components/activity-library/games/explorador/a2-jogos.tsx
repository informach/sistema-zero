'use client'

import { FitasJogo } from './a2-fitas'
import { GiraJogo } from './a2-gira'
import { MontarJogo } from './a2-montar'
import { PassosJogo } from './a2-passos'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Faísca · experiências das aulas, grupo 2 (A05–A08). Arquivo do agente deste grupo: só ele mexe
 * aqui e nos `a2-*.tsx`. Cada mecânica liga o seu componente; os dois momentos da aula saem da
 * mesma tela, pela config (`momento`).
 */
export const A2_JOGOS: ExploradorJogos = {
  aula_gira: GiraJogo,
  aula_passos: PassosJogo,
  aula_montar: MontarJogo,
  aula_fitas: FitasJogo,
}

/** As experiências das aulas não têm cartão A–E. */
export const A2_FIGURAS: ExploradorFiguras = {}
