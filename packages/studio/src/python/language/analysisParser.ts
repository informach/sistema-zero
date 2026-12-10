/**
 * O parser Python do compilador de regras do Multiplayer no NAVEGADOR do editor (laboratório das
 * quatro telas, Etapa 4): o mesmo `analyzer.py` do parser de servidor (`server.ts`), rodando no
 * quadro de análise da distribuição Python aprovada, que confere a versão do CPython antes de
 * responder. A árvore é a mesma `operation: 'parse'` com `compilable: true`, e as recusas são as
 * mesmas do servidor: erro de sintaxe localizado, ou fonte que o analisador não confirma.
 *
 * O laboratório não publica nada: a publicação (MP-26/27) compila de novo no servidor.
 */

import { type ServerPythonParser, ServerPythonSyntaxError } from './serverSyntaxError'
import type { PythonAnalysisSession } from './session'

export function createAnalysisPythonParser(options: {
  readonly session: Pick<PythonAnalysisSession, 'parse'>
  readonly projectId: string
  /** A revisão da execução que o laboratório compila (64 hexadecimais). */
  readonly revision: string
  readonly instanceId: string
}): ServerPythonParser {
  let generation = 0
  return Object.freeze({
    async parse(source: string, path: string, signal?: AbortSignal) {
      signal?.throwIfAborted()
      const parsed = await options.session.parse(
        {
          projectId: options.projectId,
          instanceId: options.instanceId,
          path,
          revision: options.revision,
          generation: ++generation,
        },
        source,
        signal,
        { compilable: true },
      )
      signal?.throwIfAborted()
      const syntax = parsed.diagnostics[0]
      if (syntax)
        throw new ServerPythonSyntaxError(
          'Confira a sintaxe Python no trecho indicado. O original foi preservado.',
          { path, ...syntax.range },
        )
      if (!parsed.tree)
        throw new Error('A fonte Python tem um erro de sintaxe. O original foi preservado.')
      return parsed.tree
    },
  })
}
