/** Actual compiler in Bun; the browser never imports its Node modules. */
import { compileMultiplayerProject } from '../../../src/official-extensions/multiplayer/compiler'
import { prepareEditableStudioProject } from '../../../src/state/editableProjectValidation'
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { payloadSchema, SAVED_MARKER } from './payload'
import { semanticSource } from './semanticProject'

const kernelHash = process.argv[2]
if (!kernelHash || !/^[a-f0-9]{64}$/.test(kernelHash))
  throw new Error('Kernel qualificado ausente.')
const original = familyProject('cooperative', 'game-2d')
const scenario = process.argv[3]
if (scenario) {
  if (scenario !== 'cooperative' && scenario !== 'turn-based') throw new Error('Cenário inválido.')
  original.files['script.js'] = semanticSource(scenario)
}
original.files['index.html'] = '<canvas id="tela"></canvas>'
original.files['script.js'] += `
SZGame2D.onStart(function () {
  window.heroi = SZGame2D.createSprite({w: 16, h: 16, color: '#fbbf24'});
  mp.bindPlayer(window.heroi, mp.myPlayer());
  mp.usePlayerControls(window.heroi);
  mp.followPlayer(window.heroi);
  SZGame2D.gameLoop(function () {
    SZGame2D.clear();
    SZGame2D.drawSprite(window.ctx, window.heroi);
  }, 'personagem');
}, 'personagem');
mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });
function fatosDoAutor() {
  return { slot: mp.myPlayer(), players: mp.playerCount(), x: window.heroi.x, y: window.heroi.y,
    cameraX: SZGame2D.cameraX(), cameraY: SZGame2D.cameraY(), canvas: ctx.canvas.isConnected };
}
${SAVED_MARKER}`
const project = await prepareEditableStudioProject(original)
if (!project || project.programmingLanguage === 'python') throw new Error('Projeto inválido.')
const compiled = await compileMultiplayerProject(
  {
    project,
    descriptor: {
      engineId: 'game-2d',
      language: 'javascript',
      engineVersion: '1.0.0',
      adapterVersion: '1.0.0',
      engineHash: 'b'.repeat(64),
      protocolVersion: 1,
    },
    kernelHash,
    minimumPlayers: 2,
  },
  {
    pythonParser: {
      parse: async () => {
        throw new Error('A prova usa JavaScript.')
      },
    },
  },
)
if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
process.stdout.write(
  JSON.stringify(
    payloadSchema.parse({
      project,
      rules: compiled.rules,
      declarationRules: compiled.declarationRules,
      kernelHash,
      rulesHash: compiled.manifest.rulesHash,
    }),
  ),
)
