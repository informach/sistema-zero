/**
 * MP-58: rollback N/N-1 com código de verdade dos dois lados. O N é esta árvore; o N-1 é a
 * `origin/staging` (uma árvore à parte com as dependências instaladas, `--n1`), rodando o próprio
 * nó de teste. Os dois no mesmo banco, no mesmo Redis e no mesmo armazenamento (um diretório: o nó
 * de teste do N-1 só fala com diretório).
 *
 * - N → N-1: a sala do N cai (kill -9) e o N-1 a elege. O N-1 não lê a cauda do diário no banco
 *   (MP-58): ou volta (se o último checkpoint cobria tudo) ou fecha com motivo (`recovery-failed`).
 *   Nunca segue com estado errado. A drenagem nem oferece a sala ao N-1 (formato do diário 2 ≠ 1).
 * - N-1 → N: a sala do N-1 cai e o N a elege: o N lê os lotes antigos do armazenamento e volta no
 *   prazo, sem perder ação confirmada.
 */
import { resolve } from 'node:path'
import { evaluateLoadReport, type LoadEvaluation, type StageReport } from './report'
import type { LoadStack } from './stack'
import { type ChaosPlan, runStage, type StageExtra } from './stage'

export async function runRollback(
  stack: LoadStack,
  n1Root: string,
  dir: string,
  outDir: string,
): Promise<{ report: StageReport; extra: StageExtra; evaluation: LoadEvaluation }[]> {
  const n1Script = resolve(
    n1Root,
    'packages/multiplayer/tests/fixtures/multiplayer-node-process.ts',
  )
  const startNew = (port?: number) =>
    stack.startNode('novo', { checkpointDir: dir, release: 'n', ...(port ? { port } : {}) })
  const startOld = (port?: number) =>
    stack.startNode('velho', {
      script: n1Script,
      cwd: resolve(n1Root, 'packages/multiplayer'),
      checkpointDir: dir,
      release: 'n-1',
      env: { MP_TEST_PUBLICATION_ID: stack.publicationIds['coop-2d'] },
      ...(port ? { port } : {}),
    })
  const novo = await startNew()
  await stack.startGateway('novo', novo)
  const velho = await startOld()
  await stack.startGateway('velho', velho)
  const results: { report: StageReport; extra: StageExtra; evaluation: LoadEvaluation }[] = []
  for (const direction of ['n-para-n1', 'n1-para-n'] as const) {
    const victim = direction === 'n-para-n1' ? 'novo' : 'velho'
    const result = await runStage(
      stack,
      {
        name: `rollback-${direction}`,
        scenario: 'coop-2d',
        // Três salas: o nó N-1 só conhece uma publicação (um autor, três salas por autor).
        rooms: 3,
        publicationOf: () => 0,
        durationSeconds: 110,
        warmupSeconds: 5,
        workers: 1,
        concurrency: 2,
        // Toda sala nasce no nó que vai cair (a borda dele só conhece ele).
        gatewayOf: () => (victim === 'novo' ? 0 : 1),
        chaos: async (context): Promise<ChaosPlan[]> => {
          await context.sleep(15_000)
          const rooms = (await context.roomsByNode()).get(victim) ?? []
          const port = stack.nodes.get(victim)!.port
          const faultAt = Date.now()
          await stack.stopNode(victim, 'SIGKILL')
          await context.sleep(60_000)
          if (victim === 'novo') await startNew(port)
          else await startOld(port)
          return [
            {
              kind: `rollback-${direction}`,
              faultAt,
              endAt: Date.now(),
              affected: rooms,
              notes:
                direction === 'n-para-n1'
                  ? 'o N-1 não lê a cauda no banco: volta só se o checkpoint cobria tudo; senão fecha com motivo'
                  : 'o N lê os lotes antigos do armazenamento e retoma',
            },
          ]
        },
      },
      outDir,
    )
    const evaluation = evaluateLoadReport({ formatVersion: 1, stages: [result.report] })
    // No sentido N-1 → N a sala TEM de voltar (fechar não vale).
    if (direction === 'n1-para-n')
      for (const chaos of result.report.chaos ?? [])
        if (chaos.recoveryMs === null) {
          evaluation.passed = false
          evaluation.failures.push({
            stage: result.report.name,
            budget: 'o N retoma a sala do N-1',
            value: 'não voltou',
            limit: '≤ 60 s',
          })
        }
    results.push({ report: result.report, extra: result.extra, evaluation })
  }
  return results
}
