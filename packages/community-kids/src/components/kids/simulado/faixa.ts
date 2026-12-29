import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { FaixaDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { ehSimuladoDoArquiteto } from '@/components/kids/arquiteto/simulado'
import { ehSimuladoDoConstrutor } from '@/components/kids/construtor/simulado'
import { ehSimuladoDoExplorador } from '@/components/kids/explorador/simulado'
import { ehSimuladoDoInventor } from '@/components/kids/inventor/simulado'
import { ehSimuladoDoRealizador } from '@/components/kids/realizador/simulado'
import { ehSimuladoDoVisionario } from '@/components/kids/visionario/simulado'

const REGRAS: readonly (readonly [
  FaixaDoSimulado,
  (content: LearnerActivityContent) => boolean,
])[] = [
  ['explorador', ehSimuladoDoExplorador],
  ['construtor', ehSimuladoDoConstrutor],
  ['inventor', ehSimuladoDoInventor],
  ['arquiteto', ehSimuladoDoArquiteto],
  ['visionario', ehSimuladoDoVisionario],
  ['realizador', ehSimuladoDoRealizador],
]

/** A faixa da prova, ou `null` quando a atividade não é um simulado com tela própria. */
export const faixaDoSimuladoNaTela = (content: LearnerActivityContent): FaixaDoSimulado | null =>
  REGRAS.find(([, casa]) => casa(content))?.[0] ?? null
