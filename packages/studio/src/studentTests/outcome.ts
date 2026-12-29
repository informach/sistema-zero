import type { ExecutionObservation } from '@sistemazero/core/learning'

/**
 * O resultado de um teste da aba "Meus testes", o mesmo nos dois executores: o palco escondido do
 * JavaScript (`runner.ts`) e a execução escondida do Python (`pythonRunner.ts`). Módulo à parte
 * porque cada executor traz o que só ele usa (o do JavaScript, o analisador do instrumentador).
 */
export type StudentTestOutcome =
  | { status: 'passed'; observation: ExecutionObservation }
  | {
      status: 'failed'
      detail: string
      observation: ExecutionObservation
      /** "Ver como o jogo terminou": a foto do palco escondido no fim (ou `null` sem foto). */
      ending: string | null
    }
  /** O jogo não respondeu a tempo (abriu travado, ou um passo nunca terminou). */
  | { status: 'timeout' }
  /** O teste não segue o contrato inteiro (um passo ou uma conferência fora dos limites). */
  | { status: 'invalid' }
  /** Um passo que este executor ainda não sabe fazer. */
  | { status: 'unsupported' }
  /** A prévia não tem como montar o jogo agora (os materiais ou os motores chegando). */
  | { status: 'unavailable' }
  /** O projeto não pôde ser gravado antes (o teste, como o Rodar, só roda o que está gravado). */
  | { status: 'unsaved' }
  | { status: 'cancelled' }
  /**
   * O resultado do executor do servidor (o Pro): passou ou não, e o que ele viu (o teste é da
   * própria criança, o valor esperado é dela). Sem a observação nem a foto do fim.
   */
  | { status: 'remote'; passed: boolean; detail: string | null }

/** O tamanho do palco do teste: o mesmo do executor do servidor (`CHECK_VIEWPORT`). */
export const STUDENT_TEST_VIEWPORT = { width: 1024, height: 640 } as const

/** O teste passou (no navegador ou no servidor). */
export function outcomePassed(outcome: StudentTestOutcome | undefined): boolean {
  return outcome?.status === 'passed' || (outcome?.status === 'remote' && outcome.passed)
}

/**
 * O resumo de uma rodada para o host (proposta visual do Arquiteto): só quando todos os testes
 * chegaram a um resultado de verdade (passou, falhou, estourou o tempo ou a resposta do servidor).
 * Uma rodada com a prévia carregando, o projeto sem gravar ou cancelada não vira "falhou".
 */
export function studentTestsRunSummary(
  project: { id: string; name: string },
  tests: readonly { id: string; name: string }[],
  outcomes: Readonly<Record<string, StudentTestOutcome | undefined>>,
): {
  projectId: string
  projectName: string
  total: number
  passed: number
  firstFailed: string | null
} | null {
  const decided = tests.filter((test) => {
    const status = outcomes[test.id]?.status
    return status === 'passed' || status === 'failed' || status === 'timeout' || status === 'remote'
  })
  if (decided.length === 0 || decided.length !== tests.length) return null
  const failed = decided.filter((test) => !outcomePassed(outcomes[test.id]))
  return {
    projectId: project.id,
    projectName: project.name.slice(0, 120) || 'Meu jogo',
    total: Math.min(decided.length, 20),
    passed: Math.min(decided.length - failed.length, 20),
    firstFailed: failed[0] ? failed[0].name.slice(0, 60) || 'Teste' : null,
  }
}
