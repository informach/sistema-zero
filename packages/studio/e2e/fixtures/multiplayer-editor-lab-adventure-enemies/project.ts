/**
 * A aventura do Jogo 2D Avançado com inimigos na sala online (MP-35): duas fases.
 *
 * - `guardiao`: a saída que pede o guardião fica à esquerda do começo (com ele vivo, ela põe quem
 *   encosta do lado esquerdo dela, como a campanha); à direita, uma moeda, a estrela, o ponto de
 *   retorno e o guardião, que passa na frente de uma parede (quem chega nela com a estrela encosta
 *   nele e o derrota).
 * - `pisada`: um terrestre preso num buraco de um tile no meio do patamar; quem anda para a direita
 *   cai em cima dele e o pisa. Um gatilho no fundo do buraco (`fundo`) só dispara com o terrestre
 *   fora (ele ocupa o buraco). A última saída fica à esquerda do começo.
 *
 * O projeto ouve os avisos da campanha (`onCampaignEvent`) e guarda cada um em `window.__avisos`,
 * na tela de cada pessoa.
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

function tiles(width: number, height: number, solid: (column: number, row: number) => boolean) {
  return Array.from({ length: height }, (_, row) =>
    Array.from({ length: width }, (_, column) => (solid(column, row) ? '#' : '.')).join(''),
  )
}

const guardiao = {
  schemaVersion: 1,
  id: 'guardiao',
  world: 1,
  order: 1,
  theme: 'campo',
  width: 40,
  height: 10,
  // Chão, as paredes das pontas e a parede da coluna 27 (três tiles de altura).
  tiles: tiles(
    40,
    10,
    (column, row) => row === 9 || column === 0 || column === 39 || (column === 27 && row >= 6),
  ),
  entities: [
    { kind: 'hero', id: 'inicio', x: 10, y: 8 },
    { kind: 'exit', id: 'portao', x: 6, y: 8, props: { requiresBoss: true } },
    { kind: 'coin', id: 'moeda', x: 13, y: 8 },
    { kind: 'powerup', id: 'estrela', x: 16, y: 8, variant: 'invencivel' },
    { kind: 'checkpoint', id: 'bandeira', x: 20, y: 8 },
    { kind: 'boss', id: 'chefe', x: 24, y: 7.6, props: { speed: 2 } },
  ],
  // A tecla só é solta quando a pessoa chega à parede, fora do alcance da saída.
  triggers: [{ kind: 'recuo', x: 1, y: 8, w: 1, h: 1 }],
  nextStage: 'pisada',
  timeLimit: 0,
}

const pisada = {
  schemaVersion: 1,
  id: 'pisada',
  world: 1,
  order: 2,
  theme: 'campo',
  // Deixar espaço para frear depois da troca de fase mesmo com entrada atrasada.
  // A distância entre o começo e o terrestre continua em seis tiles.
  width: 40,
  height: 10,
  // O patamar (linhas 7 e 8) com o buraco na coluna 32; o chão na linha 9.
  tiles: tiles(
    40,
    10,
    (column, row) => row === 9 || column === 0 || column === 39 || (row >= 7 && column !== 32),
  ),
  entities: [
    { kind: 'hero', id: 'inicio', x: 26, y: 6 },
    { kind: 'walker', id: 'bicho', x: 32, y: 8 },
    { kind: 'exit', id: 'fim', x: 2, y: 6 },
  ],
  triggers: [{ kind: 'fundo', x: 32, y: 8.6, w: 1, h: 0.4 }],
  timeLimit: 0,
}

const script = [
  `mp.rules.configure(${JSON.stringify(configuration)});`,
  'SZGameKit.setup({ width: 640, height: 270 });',
  'window.__avisos = [];',
  "['coleta', 'bloco', 'checkpoint', 'fase', 'fim', 'guardiao', 'saida-bloqueada', 'recuo', 'fundo'].forEach(function (nome) {",
  '  SZGameKit.onCampaignEvent(nome, function (dados) { window.__avisos.push([nome, JSON.parse(JSON.stringify(dados || {}))]); });',
  '});',
  'SZGameKit.defineCampaign({ id: "inimigos", version: 1, firstStage: "guardiao", players: 1, seed: 7, requiredGems: 0 });',
  `SZGameKit.defineCampaignStage(${JSON.stringify(guardiao)});`,
  `SZGameKit.defineCampaignStage(${JSON.stringify(pisada)});`,
  'SZGameKit.startCampaign("guardiao");',
  "mp.whenStarted(function () { document.body.dataset.partida = 'pronta'; });",
  "SZGameKit.setState('jogando');",
  'SZGameKit.start();',
].join('\n')

const project = {
  formatVersion: 3,
  id: `multiplayer-aventura-inimigos-${mode}`,
  name: 'Aventura dos inimigos',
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
