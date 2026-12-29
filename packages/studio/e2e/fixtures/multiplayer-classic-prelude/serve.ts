/** Real Classic recipe, kernel-produced initial view and opaque browser document. */
import { authoringFixture } from '../../../../multiplayer-client/tests/support/authoring-fixture'
import { extensionBootstrapContext } from '../../../src/extensions/runtime'
import { DEFAULT_GAME_UI_FONT } from '../../../src/official-extensions/gameUiFonts/catalog'
import { prepareGame2dMultiplayerResources } from '../../../src/official-extensions/multiplayer/preview/game2dPrelude'
import { simulatorControls } from '../../../src/official-extensions/multiplayer/simulator/rulesControls'
import {
  buildJavaScriptClassicDocument,
  loadJavaScriptClassicResources,
} from '../../../src/runtime/javascript/classicDocument'

const port = Number(process.env.MULTIPLAYER_PRELUDE_PORT ?? 5238)
const documentMode = process.argv[2] === '--document'
const origin = documentMode ? process.argv[3] : `http://127.0.0.1:${port}`
if (!origin || new URL(origin).origin !== origin)
  throw new Error('A origem da bancada deve ser absoluta.')
const data = await authoringFixture()
const controls = simulatorControls(data.rules)
const ids = ['game-2d', 'multiplayer']
const ordinary = await loadJavaScriptClassicResources(
  ids,
  DEFAULT_GAME_UI_FONT,
  extensionBootstrapContext({ js: 'SZGame2D.setupStage(480,360);' }),
)
const resources = prepareGame2dMultiplayerResources(ordinary, ids, {
  parentOrigin: origin,
  context: data.context,
  rules: data.rules,
  declarationRules: data.rules,
  initial: data.initial,
  appearance: data.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
  controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
})
const document = buildJavaScriptClassicDocument({
  html: '<!doctype html><html><head><title>Partida de teste</title><script>window.HEAD_SDK = typeof mp;</script></head><body><canvas id="tela"></canvas><button onclick="return authorGlobal()">Meu botão</button><button onclick="authorResize()">Mudar palco</button></body></html>',
  css: '',
  resources,
  parentOrigin: origin,
  js: `SZGame2D.setupStage(480,360,'#11172a');
function authorGlobal(){ document.body.dataset.clicked = 'true'; return false; }
function authorResize(){ SZGame2D.setupStage(640,400,'#11172a'); }
window.CLASSIC_FACTS = { sdkAtHead: window.HEAD_SDK, connected: ctx.canvas.isConnected, sameCanvas: ctx.canvas === document.querySelector('canvas'), width: SZGame2D.stageWidth(), height: SZGame2D.stageHeight(), privateBootstrapAbsent: !('__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP' in window) };
SZGame2D.gameLoop(function(){ SZGame2D.clear(); ctx.fillStyle = '#ff0000'; ctx.fillRect(10,10,20,20); }, 'author-draw');`,
})
const publicHeroes = data.initial.publicState.entities
  .filter((entity) => entity.playerBinding)
  .map((entity) => [...entity.position])
if (publicHeroes.length !== 4) throw new Error('The kernel fixture needs four real player entities')
data.dispose()
const parentHTML =
  '<!doctype html><iframe title="Jogo da criança" sandbox="allow-scripts" src="/game"></iframe>'
if (documentMode) {
  process.stdout.write(JSON.stringify({ document, publicHeroes, parentHTML }))
} else
  Bun.serve({
    hostname: '127.0.0.1',
    port,
    fetch(request) {
      if (new URL(request.url).pathname === '/public-heroes') return Response.json(publicHeroes)
      return new Response(new URL(request.url).pathname === '/game' ? document : parentHTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    },
  })
