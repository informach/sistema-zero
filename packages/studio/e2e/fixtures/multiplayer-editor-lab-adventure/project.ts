/**
 * A aventura do Jogo 2D Avançado na sala online (MP-35, peças da campanha): uma fase com o bloco
 * de prêmio em cima do começo, a escada encostada na parede da esquerda (uma moeda no topo dela)
 * e a água à direita (uma fileira de moedas na superfície). A criança não declara heróis nem
 * fases nas regras: a aventura traz os quatro heróis, o chão, as peças e as ações.
 */
import { labModeFromArgs } from '../multiplayer-editor-lab/mode'

const mode = labModeFromArgs()
const configuration = {
  version: 1,
  abiVersion: 1,
  protocolVersion: 1,
  limitsVersion: 1,
  compilerVersion: '1.0.0',
  dimension: '2d',
  mode,
  enabledModes: [mode],
  phases: [
    {
      id: 'play',
      mode,
      turnDurationTicks: mode === 'turn-based' ? 90 : null,
      joinPolicy: 'safe-checkpoint',
      nextPhaseId: null,
      transition: { kind: 'literal', value: false },
    },
  ],
  initialPhaseId: 'play',
  entities: [],
  globals: [],
  teams: [],
  objectives: [],
  initialState: { entities: [], globals: [] },
  assets: [],
}

const width = 30
const tiles: string[] = []
for (let row = 0; row < 10; row++) {
  let line = ''
  for (let column = 0; column < width; column++) {
    if (row === 9 || (column === 0 && row >= 1)) line += '#'
    else if ((column === 1 || column === 2) && row >= 2) line += 'H'
    else if ((column === 5 || column === 6) && row === 6) line += '?'
    else if (column >= 12 && column <= 27 && row >= 3) line += '~'
    else line += '.'
  }
  tiles.push(line)
}
const stage = {
  schemaVersion: 1,
  id: 'pecas',
  world: 1,
  order: 1,
  theme: 'campo',
  width,
  height: tiles.length,
  tiles,
  entities: [
    { kind: 'hero', id: 'inicio', x: 6, y: 8 },
    { kind: 'coin', id: 'moeda-escada', x: 1, y: 2 },
    ...Array.from({ length: 16 }, (_, index) => ({
      kind: 'coin',
      id: `moeda-agua-${index + 1}`,
      x: 12 + index,
      y: 3,
    })),
  ],
  triggers: [],
  timeLimit: 0,
}

const script = [
  `mp.rules.configure(${JSON.stringify(configuration)});`,
  'SZGameKit.setup({ width: 480, height: 270 });',
  'SZGameKit.defineCampaign({ id: "online", version: 1, firstStage: "pecas", players: 1, seed: 7, requiredGems: 0 });',
  `SZGameKit.defineCampaignStage(${JSON.stringify(stage)});`,
  'SZGameKit.startCampaign("pecas");',
  "mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });",
  "SZGameKit.setState('jogando');",
  'SZGameKit.start();',
].join('\n')

const project = {
  formatVersion: 3,
  id: `multiplayer-aventura-${mode}`,
  name: 'Aventura das peças',
  createdAt: 1,
  updatedAt: 2,
  assets: [],
  ir: null,
  blocksState: null,
  installedExtensions: [
    { id: 'game-2d-advanced', version: '1.0.0', installedAt: 1 },
    { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
  ],
  programmingLanguage: 'javascript',
  kind: 'classic',
  mode: 'bridge',
  runtime: {
    profileId: 'javascript-web',
    releaseId: 'adapter-harness-1',
    manifestSha256: 'a'.repeat(64),
  },
  files: { 'index.html': '', 'style.css': '', 'script.js': script },
}
process.stdout.write(JSON.stringify(project))
