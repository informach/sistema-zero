/**
 * O projeto da família no Jogo 3D (Etapa 3.2): o objeto que a criança cria com `createBox` vira o
 * jogador pelo vínculo nativo, nas quatro telas do laboratório.
 */
// MP-58: a coleta que abre a sala online (em 3D, com 4 faíscas: a de 8 passa do teto de saída).
import { onlineFamilyProject as familyProject } from '../../../tests/multiplayer/fixtures'
import { labModeFromArgs } from '../multiplayer-editor-lab/mode'

const project = familyProject(labModeFromArgs(), 'game-3d')
project.files['index.html'] = ''
project.files['script.js'] += `
const cena = SZGame3D.createFullscreenScene('#0b1026');
const chao = SZGame3D.createBlock(cena, { width: 24, height: 1, depth: 24, color: '#15803d' });
SZGame3D.setPosition(chao, 0, -0.5, 0);
window.heroi = SZGame3D.createBox(cena, { size: 1, color: '#fbbf24' });
mp.bindPlayer(window.heroi, mp.myPlayer());
mp.usePlayerControls(window.heroi);
mp.followPlayer(window.heroi);
SZGame3D.animate(cena, function () {});
document.body.dataset.vinculo = 'ok';
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
`
process.stdout.write(JSON.stringify(project))
