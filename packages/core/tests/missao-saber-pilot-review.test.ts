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
  const built = await Bun.build({
    entrypoints: [
      fileURLToPath(new URL('../src/activity-interactions/pilot.ts', import.meta.url)),
      fileURLToPath(new URL('../src/activity-library/learner.ts', import.meta.url)),
    ],
    target: 'browser',
    minify: true,
  })
  if (!built.success) throw new Error(built.logs.map(String).join('\n'))
  expect(built.outputs).toHaveLength(2)
  const pilot = built.outputs.find((output) => output.path.endsWith('/pilot.js'))
  const learner = built.outputs.find((output) => output.path.endsWith('/learner.js'))
  if (!pilot || !learner) throw new Error('Um dos bundles de autoria e aluno não foi gerado.')
  const editorialBundle = await pilot.text()
  expect(editorialBundle.includes('missao-saber-explorador-bloco-repete')).toBe(true)
  expect(editorialBundle.includes('informach.missao-saber.acervo')).toBe(false)
  expect(editorialBundle.includes('informach.missao-saber.laboratorios')).toBe(false)
  expect(editorialBundle.includes('bank.diagnostic.canguru-s-3')).toBe(false)
  const learnerBundle = await learner.text()
  expect(learnerBundle.includes('missao-saber-explorador-bloco-repete')).toBe(false)
  expect(learnerBundle.includes('bank.diagnostic.canguru-s-3')).toBe(false)
  expect(learnerBundle.includes('reviewedContentSha256')).toBe(false)
})
