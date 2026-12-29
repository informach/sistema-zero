import { guideReferenceCatalog } from '../../src/pedagogical-guide/planning'
import { PEDAGOGICAL_OBSERVATION_STATES } from '../../src/pedagogical-observations'
export function observationFixture() {
  const catalog = guideReferenceCatalog('construtor')
  return {
    ageBand: catalog.ageBand,
    guideEdition: catalog.guideEdition,
    sourceSha256: catalog.sourceSha256,
    objectiveRef: catalog.items[0]!.id,
    objective: 'Prever e alterar uma sequência.',
    observedOn: '2026-12-11',
    state: PEDAGOGICAL_OBSERVATION_STATES[2],
    situation: 'Na tarefa do caminho até o farol.',
    supports: 'Uma pista oral e leitura compartilhada.',
    action: 'Escolheu alterar a ordem e explicou a mudança.',
    nextStep: 'Repetir em outro caminho e comparar decisões.',
    decisionBy: 'learner' as const,
    operationBy: 'other' as const,
    evidenceId: null,
    transfer: null,
  }
}
