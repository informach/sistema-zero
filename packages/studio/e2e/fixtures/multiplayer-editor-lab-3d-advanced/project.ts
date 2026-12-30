/**
 * O projeto da família no Jogo 3D Avançado (Etapa 3.3): o personagem que a criança faz nascer em
 * "quando o jogo entrar no estado jogando" vira o jogador pelo vínculo nativo, nas quatro telas do
 * laboratório. O menu passa direto para o jogo (é a criança quem decide isso no projeto).
 */
// MP-58: a coleta que abre a sala online (em 3D, com 4 faíscas: a de 8 passa do teto de saída).
import { onlineFamilyProject as familyProject } from '../../../tests/multiplayer/fixtures'
import { labModeFromArgs } from '../multiplayer-editor-lab/mode'

const project = familyProject(labModeFromArgs(), 'game-3d-advanced')
project.files['index.html'] = ''
project.files['script.js'] += `
SZGameKit3D.runProject(function () {
  SZGameKit3D.setup({ world: 40 });
  SZGameKit3D.defineMold('heroi', { speed: 4 }, function () {
    SZGameKit3D.part({ shape: 'box', color: '#fbbf24', w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 });
  });
  SZGameKit3D.onEnterState('menu', function () { SZGameKit3D.setState('jogando'); });
  SZGameKit3D.onEnterState('jogando', function () {
    window.heroi = SZGameKit3D.spawn('heroi', 0, 0, 0);
    mp.bindPlayer(window.heroi, mp.myPlayer());
    mp.usePlayerControls(window.heroi);
    mp.followPlayer(window.heroi);
    document.body.dataset.vinculo = 'ok';
  });
});
SZGameKit3D.start();
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
`
process.stdout.write(JSON.stringify(project))
