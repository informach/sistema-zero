/** O projeto da família (Jogo 2D + Multiplayer) que o laboratório do editor abre em quatro telas. */
import { familyProjectFormat2 } from '../../../tests/multiplayer/fixtures'
import { presentationSource } from '../multiplayer-editor-four/presentationSource'
import type { LabMode } from './mode'

/**
 * O mesmo projeto vale para a sala local (importado no editor) e para a sala online, em que o
 * ensaio guarda esta cópia na conta de quem abre a sala (`multiplayer/tests/e2e/online-stack.ts`).
 *
 * No formato 2 do documento, o que o Estúdio grava no JavaScript (24/12/2026): os ensaios da sala
 * online (família, Kids e tablet da escola) abrem o jogo como a criança o tem guardado. Sem a
 * representação dos blocos, como o projeto de antes: o código é a fonte.
 */
export function labProject(mode: LabMode = 'cooperative') {
  const project = { ...familyProjectFormat2(mode, 'game-2d'), ir: null, blocksState: null }
  project.files['index.html'] = '<canvas id="tela"></canvas>'
  project.files['script.js'] += presentationSource
  return project
}
