import { expect, spyOn, test } from 'bun:test'
import { studentTestRunReporter } from '../src/lib/student-test-run-report'

test('prévias, ensaios sem pessoa, leitura e aula sem vínculo não recebem um gravador', () => {
  const scopes = [
    { kind: 'free' as const, viewerId: null, band: 'arquiteto' as const },
    {
      kind: 'lesson' as const,
      viewerId: null,
      band: 'arquiteto' as const,
      lessonId: null,
      readOnly: false,
    },
    {
      kind: 'lesson' as const,
      viewerId: 'real-viewer',
      band: 'arquiteto' as const,
      lessonId: 'lesson',
      readOnly: true,
    },
    {
      kind: 'lesson' as const,
      viewerId: 'real-viewer',
      band: 'arquiteto' as const,
      lessonId: null,
      readOnly: false,
    },
    { kind: 'free' as const, viewerId: 'real-viewer', band: 'faisca' as const },
  ]
  for (const scope of scopes) expect(studentTestRunReporter(scope)).toBeUndefined()
})
test('a aula vinculada e a criação própria do Arquiteto enviam somente o resumo', async () => {
  const request = spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ saved: true }))
  try {
    const run = {
      projectId: 'test-project',
      projectName: 'Teste',
      total: 1,
      passed: 1,
      firstFailed: null,
    }
    for (const scope of [
      { kind: 'free' as const, viewerId: 'real-viewer', band: 'arquiteto' as const },
      {
        kind: 'lesson' as const,
        viewerId: 'real-viewer',
        band: 'arquiteto' as const,
        lessonId: 'lesson',
        readOnly: false,
      },
    ]) {
      const report = studentTestRunReporter(scope)
      expect(typeof report).toBe('function')
      report?.(run)
    }
    await new Promise((resolve) => setImmediate(resolve))
    expect(request).toHaveBeenCalledTimes(2)
    for (const call of request.mock.calls) {
      expect(call[0]).toBe('/api/studio/student-test-runs')
      expect(call[1]?.method).toBe('PUT')
      expect(JSON.parse(String(call[1]?.body))).toEqual(run)
    }
  } finally {
    request.mockRestore()
  }
})
