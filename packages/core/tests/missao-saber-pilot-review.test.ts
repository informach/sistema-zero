import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { MISSAO_SABER_PILOT_ACTIVITIES } from '../src/activity-interactions/pilot'
import {
  missaoSaberCurricularReferences,
  missaoSaberPedagogicalClassifications,
} from '../src/missao-saber/pedagogical-review'
import {
  missaoSaberPilotCurricularReferences,
  missaoSaberPilotPedagogicalClassifications,
} from '../src/missao-saber/pilot-pedagogical-review'

test('os nove modelos usam a mesma revisão e as mesmas fontes do catálogo completo', () => {
  expect(MISSAO_SABER_PILOT_ACTIVITIES).toHaveLength(9)
  for (const activity of MISSAO_SABER_PILOT_ACTIVITIES) {
    expect(missaoSaberPilotPedagogicalClassifications(activity.id)).toEqual(
      missaoSaberPedagogicalClassifications('informach.missao-saber', activity.id),
    )
    expect(missaoSaberPilotCurricularReferences(activity.id)).toEqual(
      missaoSaberCurricularReferences('informach.missao-saber', activity.id),
    )
  }
  for (const key of ['pecas.soma', 'laboratorio.l01.agrupar-e-contar', 'modelo-desconhecido']) {
    expect(missaoSaberPilotPedagogicalClassifications(key)).toEqual([])
    expect(missaoSaberPilotCurricularReferences(key)).toEqual([])
  }
})

test('os bundles separam os modelos do Admin, a curadoria completa e o conteúdo do aluno', async () => {
  // O build real não compartilha módulos ou fixtures carregados pelas outras suítes do runner.
  const child = Bun.spawn({
    cmd: [
      process.execPath,
      '--no-env-file',
      fileURLToPath(new URL('./fixtures/missao-saber-bundles.ts', import.meta.url)),
    ],
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
  const sizes = JSON.parse(stdout)
  expect(sizes.pilotBytes).toBeGreaterThan(0)
  expect(sizes.learnerBytes).toBeGreaterThan(0)
})
