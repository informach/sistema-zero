/** O projeto da família (Jogo 2D + Multiplayer) que o laboratório do editor abre em quatro telas. */
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { presentationSource } from '../multiplayer-editor-four/presentationSource'

const project = familyProject('cooperative', 'game-2d')
project.files['index.html'] = '<canvas id="tela"></canvas>'
project.files['script.js'] += presentationSource
process.stdout.write(JSON.stringify(project))
