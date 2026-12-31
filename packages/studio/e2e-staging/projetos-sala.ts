/**
 * Os projetos JavaScript da sala pela tela na staging (`sala-pela-tela.spec.ts`): a coleta da
 * família de cada motor, a mesma regra do laboratório (`e2e/fixtures/multiplayer-editor-lab*`), com
 * a parte de jogo da criança como nos exemplos de referência do Multiplayer (MP-51,
 * `src/examples/multiplayer/programs.ts`): um objeto do motor por jogador (`mp.forEachPlayer`),
 * ligado à partida (`mp.bindPlayer`), e só o do próprio jogador recebe as setas. Assim cada tela
 * desenha o personagem de cada pessoa na pose que o servidor confirmou, e o aceite lê essa pose
 * (`window.posicaoDe(vaga)`) na tela da outra pessoa.
 *
 * O Mundo 3D tem uma pessoa a pé só (`SZWorld3D.person`): os outros jogadores aparecem pelas réplicas
 * da partida, e o aceite os acha na cena (o projeto só diz a pose da própria pessoa).
 *
 * MP-44: `world-3d-pro` é o mesmo Mundo 3D convertido para o Pro pela conversão REAL
 * (`convertClassicToProTree`), como a criança faria; `world-3d-pro-react` é ele com uma biblioteca
 * além do `three` (o React, do catálogo do compilador, num placar escrito pela criança): a execução
 * leve não monta esse projeto, e a foto do mundo da sala sai do compilador.
 *
 * Uso: `bun --no-env-file packages/studio/e2e-staging/projetos-sala.ts <motor>`; imprime o projeto.
 */
import { createBlankProjectSnapshot } from '../src/core/blankProject'
import { convertClassicToProTree } from '../src/state/convertToPro'
import {
  familyProject,
  familyProjectFormat2,
  onlineFamilyProject,
} from '../tests/multiplayer/fixtures'

/** As cores das vagas, as mesmas dos exemplos de referência (`SLOT_COLORS`). */
const CORES = "var CORES_DAS_VAGAS = ['#38bdf8', '#f472b6', '#a3e635', '#fb923c'];"

/** Um objeto por jogador, ligado à partida; o da própria pessoa recebe as setas e a câmera. */
const ligar = (criar: string, recuo: string) =>
  [
    'mp.forEachPlayer(function (jogador) {',
    `  var personagem = ${criar};`,
    '  mp.bindPlayer(personagem, jogador);',
    '  window.personagens[jogador] = personagem;',
    '  if (jogador === mp.myPlayer()) {',
    '    mp.usePlayerControls(personagem);',
    '    mp.followPlayer(personagem);',
    '  }',
    '});',
    'window.heroi = window.personagens[mp.myPlayer()];',
  ]
    .map((linha) => recuo + linha)
    .join('\n')

/** A pose (no plano do chão) do personagem de uma vaga nesta tela, ou null. */
const pose = (leitura: string) => `window.personagens = {};
window.posicaoDe = function (jogador) {
  var p = window.personagens[jogador];
  return p ? ${leitura} : null;
};`

const PRONTA = "mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });"

const MOTORES = {
  'game-2d': () => {
    const project = {
      ...familyProjectFormat2('cooperative', 'game-2d'),
      ir: null,
      blocksState: null,
    }
    project.files['index.html'] = '<canvas id="tela"></canvas>'
    project.files['script.js'] += `
${CORES}
${pose('[p.x, p.y]')}
SZGame2D.onStart(function () {
${ligar('SZGame2D.createSprite({ w: 16, h: 16, color: CORES_DAS_VAGAS[jogador - 1] })', '  ')}
  SZGame2D.gameLoop(function () {
    SZGame2D.clear();
    mp.forEachPlayer(function (jogador) {
      if (window.personagens[jogador]) SZGame2D.drawSprite(window.ctx, window.personagens[jogador]);
    });
  }, 'personagem');
}, 'personagem');
${PRONTA}
`
    return project
  },
  'game-2d-advanced': () => {
    const project = familyProject('cooperative', 'game-2d-advanced')
    project.files['index.html'] = ''
    project.files['script.js'] += `
${CORES}
${pose('[p.x, p.y]')}
SZGameKit.setup({ width: 480, height: 270 });
SZGameKit.runProject(function () {
${ligar('SZGameKit.createCharacter({ w: 16, h: 16, color: CORES_DAS_VAGAS[jogador - 1] })', '  ')}
  SZGameKit.onDraw(function () {
    mp.forEachPlayer(function (jogador) {
      if (window.personagens[jogador]) SZGameKit.drawCharacter(window.personagens[jogador]);
    });
  });
  document.body.dataset.vinculo = 'ok';
});
${PRONTA}
SZGameKit.setState('jogando');
SZGameKit.start();
`
    return project
  },
  // MP-58: em 3D, a coleta que abre a sala online (4 faíscas; a de 8 passa do teto de saída).
  'game-3d': () => {
    const project = onlineFamilyProject('cooperative', 'game-3d')
    project.files['index.html'] = ''
    project.files['script.js'] += `
${CORES}
${pose('[p.position.x, p.position.z]')}
var cena = SZGame3D.createFullscreenScene('#0b1026');
var chao = SZGame3D.createBlock(cena, { width: 24, height: 1, depth: 24, color: '#15803d' });
SZGame3D.setPosition(chao, 0, -0.5, 0);
${ligar('SZGame3D.createBox(cena, { size: 1, color: CORES_DAS_VAGAS[jogador - 1] })', '')}
SZGame3D.animate(cena, function () {});
document.body.dataset.vinculo = 'ok';
${PRONTA}
`
    return project
  },
  'game-3d-advanced': () => {
    const project = onlineFamilyProject('cooperative', 'game-3d-advanced')
    project.files['index.html'] = ''
    project.files['script.js'] += `
${CORES}
${pose('[p.mesh.position.x, p.mesh.position.z]')}
SZGameKit3D.runProject(function () {
  SZGameKit3D.setup({ world: 40 });
  CORES_DAS_VAGAS.forEach(function (cor, indice) {
    SZGameKit3D.defineMold('jogador' + (indice + 1), { speed: 4 }, function () {
      SZGameKit3D.part({ shape: 'box', color: cor, w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 });
    });
  });
  SZGameKit3D.onEnterState('menu', function () { SZGameKit3D.setState('jogando'); });
  SZGameKit3D.onEnterState('jogando', function () {
    if (window.personagens[mp.myPlayer()]) return;
${ligar("SZGameKit3D.spawn('jogador' + jogador, 0, 0, 0)", '    ')}
    document.body.dataset.vinculo = 'ok';
  });
});
SZGameKit3D.start();
${PRONTA}
`
    return project
  },
  'world-3d': () => {
    const project = onlineFamilyProject('cooperative', 'world-3d')
    project.files['index.html'] = createBlankProjectSnapshot(project.id, project.name).files[
      'index.html'
    ]
    // A pessoa a pé como no laboratório (a foto do mundo roda o script antes da partida).
    project.files['script.js'] += `
window.eu = SZWorld3D.person('#f97316', 'bone');
mp.bindPlayer(window.eu, mp.myPlayer());
mp.usePlayerControls(window.eu);
mp.followPlayer(window.eu);
window.posicaoDe = function (jogador) {
  return jogador === mp.myPlayer() ? [SZWorld3D.playerPos('x'), SZWorld3D.playerPos('z')] : null;
};
document.body.dataset.vinculo = 'ok';
SZWorld3D.start();
${PRONTA}
`
    return project
  },
} as const

/** O placar da criança com o React (a biblioteca além do `three`), depois do motor na página. */
const PLACAR = `import { createElement } from 'react'
import { createRoot } from 'react-dom/client'

const lugar = document.createElement('div')
lugar.id = 'placar'
lugar.style.cssText = 'position:fixed;left:8px;top:8px;color:#fff;font:600 14px sans-serif;pointer-events:none'
document.body.appendChild(lugar)
createRoot(lugar).render(createElement('p', null, 'Mundo da família'))
document.body.dataset.placar = 'react'
`

/** O Mundo 3D da sala no Pro, pela conversão real; com `react`, o placar com a biblioteca. */
async function mundoPro(react: boolean) {
  const classico = { ...MOTORES['world-3d'](), ir: null, blocksState: null }
  const tree = await convertClassicToProTree({ ...classico, extraFiles: [] } as never)
  if (react) {
    const pacote = tree['package.json']
    const pagina = tree['index.html']
    if (pacote?.kind !== 'file' || pagina?.kind !== 'file' || !pagina.content.includes('</body>'))
      throw new Error('A conversão não escreveu o package.json e o index.html de sempre.')
    const manifesto = JSON.parse(pacote.content) as { dependencies?: Record<string, string> }
    manifesto.dependencies = { ...manifesto.dependencies, react: '19.2.0', 'react-dom': '19.2.0' }
    tree['package.json'] = { kind: 'file', content: `${JSON.stringify(manifesto, null, 2)}\n` }
    tree['src/placar.js'] = { kind: 'file', content: PLACAR }
    tree['index.html'] = {
      kind: 'file',
      content: pagina.content.replace(
        '</body>',
        '  <script type="module" src="/src/placar.js"></script>\n</body>',
      ),
    }
  }
  return {
    ...classico,
    id: `${classico.id}-pro${react ? '-react' : ''}`,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }
}

const PRO = {
  'world-3d-pro': () => mundoPro(false),
  'world-3d-pro-react': () => mundoPro(true),
} as const

const motor = process.argv[2] as keyof typeof MOTORES | keyof typeof PRO | undefined
const fazer = motor
  ? motor in PRO
    ? PRO[motor as keyof typeof PRO]
    : MOTORES[motor as keyof typeof MOTORES]
  : undefined
if (!fazer)
  throw new Error(
    `Motor desconhecido: ${motor}. Use ${[...Object.keys(MOTORES), ...Object.keys(PRO)].join(', ')}.`,
  )
process.stdout.write(JSON.stringify(await fazer()))
