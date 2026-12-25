import { expect, test } from 'bun:test'
import { PYTHON_COURSE_BLOCKS } from '@sistemazero/studio/python-course-unlocks'
import {
  freePythonCurriculum,
  hasPythonCourseAccess,
} from '../../src/domain/studio/free-python-curriculum'

/**
 * MP-30 (adequação Família/Kids/Escola): uma aula ou biblioteca com blocos do Multiplayer não abre
 * a criação livre em Python. Os blocos ganhos continuam decidindo a extensão, como sempre.
 */
const multiplayer = PYTHON_COURSE_BLOCKS.filter((block) => block.owner === 'multiplayer').map(
  (block) => block.id,
)
const pygame = PYTHON_COURSE_BLOCKS.filter((block) => block.owner === 'python-pygame').map(
  (block) => block.id,
)

test('Multiplayer blocks alone never open free Python creation', () => {
  expect(multiplayer.length).toBeGreaterThan(0)
  expect(hasPythonCourseAccess(multiplayer)).toBe(false)
  expect(hasPythonCourseAccess([])).toBe(false)
  // A prévia da equipe (sem teto de blocos ganhos) continua abrindo.
  expect(hasPythonCourseAccess(null)).toBe(true)
})

test('an engine block opens free Python creation and the earned Multiplayer still decides its grant', () => {
  expect(hasPythonCourseAccess([...multiplayer, ...pygame])).toBe(true)
  const curriculum = freePythonCurriculum(
    [...multiplayer, ...pygame],
    ['python-pygame', 'multiplayer', 'python-turtle'],
    [...multiplayer, ...pygame],
  )
  expect(curriculum.grantedExtensionIds).toEqual(['python-pygame', 'multiplayer'])
})
