import { describe, expect, test } from 'bun:test'
import { createAnalysisPythonParser } from './analysisParser'
import { ServerPythonSyntaxError } from './serverSyntaxError'
import type { PythonAnalysisIdentity, PythonNode, PythonParsedDocument } from './types'

const tree = { type: 'Module', body: [] } as unknown as PythonNode

function fake(result: (identity: PythonAnalysisIdentity) => Partial<PythonParsedDocument>) {
  const calls: { identity: PythonAnalysisIdentity; options: unknown }[] = []
  return {
    calls,
    session: {
      async parse(
        identity: PythonAnalysisIdentity,
        source: string,
        _signal?: AbortSignal,
        options?: { compilable?: boolean },
      ): Promise<PythonParsedDocument> {
        calls.push({ identity, options })
        return {
          version: 1,
          language: 'python',
          identity,
          source,
          tree,
          tokens: [],
          diagnostics: [],
          ...result(identity),
        } as PythonParsedDocument
      },
    },
  }
}

const base = { projectId: 'p1', revision: 'b'.repeat(64), instanceId: 'multiplayer-lab' }

describe('parser Python do laboratório pelo quadro de análise', () => {
  test('pede a árvore compilável de cada arquivo, com a revisão e uma geração nova', async () => {
    const probe = fake(() => ({}))
    const parser = createAnalysisPythonParser({ ...base, session: probe.session })
    expect(await parser.parse('x = 1\n', 'main.py')).toBe(tree)
    expect(await parser.parse('y = 2\n', 'jogo/util.py')).toBe(tree)
    expect(probe.calls.map((call) => call.options)).toEqual([
      { compilable: true },
      { compilable: true },
    ])
    expect(probe.calls.map((call) => call.identity)).toEqual([
      { ...base, path: 'main.py', generation: 1 },
      { ...base, path: 'jogo/util.py', generation: 2 },
    ])
  })

  test('erro de sintaxe vira o mesmo erro localizado do parser de servidor', async () => {
    const probe = fake(() => ({
      tree: null,
      diagnostics: [{ kind: 'syntax', message: 'invalid syntax', range: { start: 3, end: 4 } }],
    }))
    const parser = createAnalysisPythonParser({ ...base, session: probe.session })
    const error = await parser.parse('if\n', 'main.py').catch((caught) => caught)
    expect(error).toBeInstanceOf(ServerPythonSyntaxError)
    expect((error as ServerPythonSyntaxError).location).toEqual({
      path: 'main.py',
      start: 3,
      end: 4,
    })
  })

  test('sem árvore e sem diagnóstico, recusa; cancelado, nem pergunta', async () => {
    const probe = fake(() => ({ tree: null }))
    const parser = createAnalysisPythonParser({ ...base, session: probe.session })
    await expect(parser.parse('x\n', 'main.py')).rejects.toThrow('erro de sintaxe')
    const aborted = new AbortController()
    aborted.abort(new Error('saiu'))
    await expect(parser.parse('x\n', 'main.py', aborted.signal)).rejects.toThrow('saiu')
    expect(probe.calls).toHaveLength(1)
  })
})
