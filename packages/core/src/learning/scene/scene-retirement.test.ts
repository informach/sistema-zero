import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { isManifestQuiz } from '../manifest-quiz'
import { SCENE_IDS, SCENE_PORTS, scenePorts } from './actions'
import { sceneModel } from './catalog'
import { isExperimentationActivity } from './index'

const policy = z
  .object({
    manifestScenes: z.array(z.string()),
    manifestQuizScenes: z.array(z.string()),
    removedScenes: z.array(z.string()),
    removedQuizScenes: z.array(z.string()),
  })
  .parse(
    JSON.parse(
      readFileSync(
        resolve(import.meta.dir, '../../../../../docs/qa/scene-cleanup-20261201/usage-policy.json'),
        'utf8',
      ),
    ),
  )

test('catálogo mantém as cenas dos manifestos atuais e as duas ainda presentes no histórico', () => {
  expect(new Set<string>(SCENE_IDS)).toEqual(
    new Set([...policy.manifestScenes, 'copy-vs-original', 'lives']),
  )
  expect(SCENE_IDS).toHaveLength(52)
  expect(new Set<string>(SCENE_PORTS)).toEqual(new Set(SCENE_IDS.flatMap(scenePorts)))
  for (const scene of SCENE_IDS) {
    expect(isExperimentationActivity({ type: 'experimentation', scene })).toBe(true)
    expect(sceneModel(scene).id).toBe(scene)
  }
})

test('autoria recusa todas as cenas retiradas, preservando as oito cenas novas de Meu Jeito', () => {
  expect(policy.removedScenes).toHaveLength(29)
  for (const scene of policy.removedScenes)
    expect(isExperimentationActivity({ type: 'experimentation', scene })).toBe(false)
  expect(SCENE_IDS.filter((scene) => scene.startsWith('jeito-'))).toHaveLength(8)
})

const quiz = (predictionScene: string) => ({
  kind: 'quiz',
  passingScore: 80,
  questions: [
    {
      id: 'q',
      predictionScene,
      prompt: 'Qual é a sua previsão?',
      choices: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      correctChoiceIds: ['a'],
    },
  ],
})

test('as 67 previsões atuais continuam válidas e os três quizzes sem uso são recusados', () => {
  expect(policy.manifestQuizScenes).toHaveLength(67)
  for (const scene of policy.manifestQuizScenes) expect(isManifestQuiz(quiz(scene))).toBe(true)
  expect(policy.removedQuizScenes).toHaveLength(3)
  for (const scene of policy.removedQuizScenes) expect(isManifestQuiz(quiz(scene))).toBe(false)
})
