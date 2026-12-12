import { expect, test } from 'bun:test'
import { checkPythonSectionProject } from '../src/components/studio/check-python-section-project'

function input(): Parameters<typeof checkPythonSectionProject>[0] {
  return {
    project: { name: 'Candidate only', tree: { 'main.py': { kind: 'file', content: 'pass\n' } } },
    sectionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    checks: [
      {
        id: 'loop',
        label: 'Repita',
        programmingLanguage: 'python',
        profileId: 'python-test',
        rule: { type: 'usesLoop' },
      },
    ],
    scope: {
      userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      context: {
        kind: 'authoring',
        lessonId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        draftRevision: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        blockId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        purpose: 'rehearsal',
      },
    },
    signal: new AbortController().signal,
    assertCurrent() {},
  }
}

test('Python authoring sends the candidate and exact section scope while private references stay on the server', async () => {
  const original = globalThis.fetch
  let sent: Record<string, unknown> | undefined
  globalThis.fetch = Object.assign(
    async (_url: string | URL | Request, options?: RequestInit) => {
      sent = JSON.parse(String(options?.body))
      return Response.json({
        passed: false,
        results: [{ checkId: 'loop', passed: false, kind: 'structure', verifiedBy: 'server' }],
      })
    },
    { preconnect: original.preconnect },
  )
  try {
    const request = input()
    const results = await checkPythonSectionProject(request)
    expect(sent?.sectionId).toBe(request.sectionId)
    expect(sent?.context).toEqual(request.scope.context)
    expect(sent).not.toHaveProperty('referenceProject')
    expect(sent).not.toHaveProperty('references')
    expect(results).toMatchObject([{ checkId: 'loop', label: 'Repita', passed: false }])
  } finally {
    globalThis.fetch = original
  }
})

test('Python authoring refuses a response for another criterion instead of showing a stale success', async () => {
  const original = globalThis.fetch
  globalThis.fetch = Object.assign(
    async () =>
      Response.json({
        passed: true,
        results: [{ checkId: 'foreign', passed: true, kind: 'structure', verifiedBy: 'server' }],
      }),
    { preconnect: original.preconnect },
  )
  try {
    await expect(checkPythonSectionProject(input())).rejects.toThrow('exatamente os objetivos')
  } finally {
    globalThis.fetch = original
  }
})
