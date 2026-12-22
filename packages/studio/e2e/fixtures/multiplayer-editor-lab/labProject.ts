/** O projeto da família (Jogo 2D + Multiplayer) que o laboratório do editor abre em quatro telas. */
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { presentationSource } from '../multiplayer-editor-four/presentationSource'

/**
 * O mesmo projeto vale para a sala local (importado no editor) e para a sala online, em que o
 * ensaio guarda esta cópia na conta de quem abre a sala (`multiplayer/tests/e2e/online-stack.ts`).
 */
export function labProject() {
  const project = familyProject('cooperative', 'game-2d')
  project.files['index.html'] = '<canvas id="tela"></canvas>'
  project.files['script.js'] += presentationSource
  return project
}
