/**
 * O projeto da família no Jogo 2D Avançado (Etapa 3): o personagem que a criança cria com
 * `createCharacter` vira o jogador pelo vínculo nativo, nas quatro telas do laboratório.
 */
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { labModeFromArgs } from '../multiplayer-editor-lab/mode'

const project = familyProject(labModeFromArgs(), 'game-2d-advanced')
project.files['index.html'] = ''
project.files['script.js'] += `
SZGameKit.setup({ width: 480, height: 270 });
SZGameKit.runProject(function () {
  window.heroi = SZGameKit.createCharacter({ w: 16, h: 16, color: '#fbbf24' });
  mp.bindPlayer(window.heroi, mp.myPlayer());
  mp.usePlayerControls(window.heroi);
  mp.followPlayer(window.heroi);
  SZGameKit.onDraw(function () { SZGameKit.drawCharacter(window.heroi); });
  document.body.dataset.vinculo = 'ok';
});
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
SZGameKit.setState('jogando');
SZGameKit.start();
`
process.stdout.write(JSON.stringify(project))
