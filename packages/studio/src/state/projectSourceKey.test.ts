import { expect, test } from 'bun:test'
import { familyProject } from '../../tests/multiplayer/fixtures'
import { projectSourceKey } from './projectSourceKey'

test('gravar (data e revisão) não muda a chave; código, materiais, extensões e projeto mudam', () => {
  const project = familyProject('cooperative', 'game-2d-advanced')
  const saved = { ...structuredClone(project), updatedAt: project.updatedAt + 5000, revision: 7 }
  expect(projectSourceKey(saved)).toBe(projectSourceKey(project))

  const edited = structuredClone(project)
  edited.files['script.js'] += '\n// outra linha'
  expect(projectSourceKey(edited)).not.toBe(projectSourceKey(project))

  const other = { ...structuredClone(project), id: 'outro-projeto' }
  expect(projectSourceKey(other)).not.toBe(projectSourceKey(project))

  const extensions = {
    ...structuredClone(project),
    installedExtensions: project.installedExtensions.slice(0, 1),
  }
  expect(projectSourceKey(extensions)).not.toBe(projectSourceKey(project))

  const assets = { ...structuredClone(project), assets: [{ id: 'a', name: 'a', kind: 'image' }] }
  expect(projectSourceKey(assets)).not.toBe(projectSourceKey(project))
})
