import type { AgeBand } from '@sistemazero/core/age-bands'
import type { StudentTestRunInput } from '@sistemazero/core/studio/student-test-runs'
import { sessionFetch } from './session-fetch'

/**
 * Guarda o resumo da rodada dos casos de teste (Arquiteto): o "Para retomar" do Início e o
 * resumo no envio. Best-effort: sem rede, a aba de testes segue igual.
 */
export function reportStudentTestRun(summary: StudentTestRunInput): void {
  void sessionFetch('/api/studio/student-test-runs', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(summary),
  }).catch(() => undefined)
}

type StudentTestReportScope = { viewerId: string | null; band: AgeBand | null } & (
  | { kind: 'free' }
  | { kind: 'lesson'; lessonId: string | null; readOnly: boolean }
)
/** The host selects the writer; transport and current Auth authority remain server-side. */
export function studentTestRunReporter(scope: StudentTestReportScope) {
  if (
    !scope.viewerId ||
    scope.band !== 'arquiteto' ||
    (scope.kind === 'lesson' && (!scope.lessonId || scope.readOnly))
  )
    return undefined
  return reportStudentTestRun
}
