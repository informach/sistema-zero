/**
 * O projeto da família no Mundo 3D (Etapa 3.4): o personagem a pé que a criança cria vira o jogador
 * pelo vínculo nativo, nas quatro telas do laboratório. O mundo é o neutro dos cenários comuns
 * (`tests/multiplayer/world3dProject.ts`), que o laboratório fotografa antes das telas.
 */
import { createBlankProjectSnapshot } from '../../../src/core/blankProject'
// MP-58: a coleta que abre a sala online (em 3D, com 4 faíscas: a de 8 passa do teto de saída).
import { onlineFamilyProject as familyProject } from '../../../tests/multiplayer/fixtures'
import { labModeFromArgs } from '../multiplayer-editor-lab/mode'

const project = familyProject(labModeFromArgs(), 'world-3d')
project.files['index.html'] = createBlankProjectSnapshot(project.id, project.name).files[
  'index.html'
]
project.files['script.js'] += `
window.eu = SZWorld3D.person('#f97316', 'bone');
mp.bindPlayer(window.eu, mp.myPlayer());
mp.usePlayerControls(window.eu);
mp.followPlayer(window.eu);
document.body.dataset.vinculo = 'ok';
SZWorld3D.start();
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
`
process.stdout.write(JSON.stringify(project))
