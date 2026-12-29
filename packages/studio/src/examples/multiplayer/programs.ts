/**
 * A parte local de cada projeto de referência: o cenário do motor, o texto na tela e as teclas
 * que PEDEM jogadas à sala. Nada daqui decide a partida: os valores mostrados vêm do estado
 * confirmado (`mp.sharedValue`, `mp.teamScore`, `mp.roundResult`), e os pedidos podem ser
 * recusados pelo servidor. Só APIs que os exemplos oficiais de cada motor já usam; nenhuma arte
 * nova (formas e cores do próprio motor).
 */
import type { EngineId } from '@sistemazero/core/multiplayer'
import { FINISHED, OBJECTIVE, TEAM } from './rules'
import type { ExampleBlueprint } from './types'

/** O texto e as cores do cenário de um exemplo. */
export interface ExampleScene {
  readonly title: string
  /** O que aparece quando a partida começa. */
  readonly hint: string
  /** O nome dos itens no placar ("Maçãs"). */
  readonly itemLabel?: string
  /** O que aparece quando a turma completa a meta. */
  readonly done?: string
  /** A ajuda das teclas, embaixo. */
  readonly help: string
  readonly background: string
  readonly floor: string
}

type Key = { readonly label: string; readonly code: string }

/** Uma tecla que pede algo à sala, e o que ela pede (uma linha de código). */
interface Press {
  readonly key: { readonly flat: string; readonly codeName: string; readonly python: PythonKey }
  readonly javascript: string
  readonly python: string
  /** O pedido é a ação sem valores das regras (marcar, pegar a bandeira): um botão do controle. */
  readonly button?: true
}

/**
 * Os motores em que os controles do personagem (`usePlayerControls`) já mandam, no Espaço, a
 * primeira ação sem valores das regras: o Jogo 2D e todos os do Python (no editor e no pacote
 * local). Neles o programa não pede essa ação de novo no Espaço, senão cada aperto sairia como dois
 * pedidos (achado do e2e da MP-51: uma marca virava duas). Nos motores 3D o Espaço é o pulo.
 */
export const SPACE_SENDS_FIRST_BUTTON: ReadonlySet<EngineId> = new Set<EngineId>([
  'game-2d',
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
])

interface PythonKey {
  readonly turtle: string
  readonly pgzero: string
  readonly pygame: string
  readonly raylib: string
}

const KEYS = {
  one: {
    flat: '1',
    codeName: 'KeyQ',
    python: { turtle: '1', pgzero: 'keys.K_1', pygame: 'pygame.K_1', raylib: 'KEY_ONE' },
  },
  two: {
    flat: '2',
    codeName: 'KeyE',
    python: { turtle: '2', pgzero: 'keys.K_2', pygame: 'pygame.K_2', raylib: 'KEY_TWO' },
  },
  three: {
    flat: '3',
    codeName: 'KeyR',
    python: { turtle: '3', pgzero: 'keys.K_3', pygame: 'pygame.K_3', raylib: 'KEY_THREE' },
  },
  space: {
    flat: ' ',
    codeName: 'Space',
    python: {
      turtle: 'space',
      pgzero: 'keys.SPACE',
      pygame: 'pygame.K_SPACE',
      raylib: 'KEY_SPACE',
    },
  },
  sun: {
    flat: 's',
    codeName: 'KeyQ',
    python: { turtle: 's', pgzero: 'keys.S', pygame: 'pygame.K_s', raylib: 'KEY_S' },
  },
  moon: {
    flat: 'l',
    codeName: 'KeyE',
    python: { turtle: 'l', pgzero: 'keys.L', pygame: 'pygame.K_l', raylib: 'KEY_L' },
  },
} as const satisfies Readonly<Record<string, Press['key']>>

const AMOUNT_KEYS = [KEYS.one, KEYS.two, KEYS.three] as const

/**
 * As teclas dos baús do híbrido: o número do baú, também nos motores 3D (o menu comum das teclas 3D
 * tem 1, 2 e 3). Cada aperto pede UM baú: a sala confere cada pedido com a revisão que a tela viu,
 * e um segundo pedido no mesmo instante chegaria velho e seria recusado.
 */
const CHEST_KEYS = [
  {
    flat: '1',
    codeName: 'Digit1',
    python: { turtle: '1', pgzero: 'keys.K_1', pygame: 'pygame.K_1', raylib: 'KEY_ONE' },
  },
  {
    flat: '2',
    codeName: 'Digit2',
    python: { turtle: '2', pgzero: 'keys.K_2', pygame: 'pygame.K_2', raylib: 'KEY_TWO' },
  },
  {
    flat: '3',
    codeName: 'Digit3',
    python: { turtle: '3', pgzero: 'keys.K_3', pygame: 'pygame.K_3', raylib: 'KEY_THREE' },
  },
] as const satisfies readonly Press['key'][]

/** A ajuda das teclas que somam: "1 ou 2" no plano, "Q ou E" nos motores 3D. */
export function amountKeys(maxStep: number, threeD: boolean): Key[] {
  return AMOUNT_KEYS.slice(0, maxStep).map((key, index) => ({
    label: threeD ? key.codeName.replace('Key', '') : key.flat,
    code: String(index + 1),
  }))
}

/** O que muda conforme o arquétipo: as teclas, os avisos e o texto do placar. */
interface LocalPlan {
  readonly presses: readonly Press[]
  /** Eventos de apresentação: [evento, argumento, aviso novo]. */
  readonly events: readonly {
    readonly event: 'started' | 'objective' | 'shared'
    readonly argument?: string
    readonly message: string
  }[]
  /** O placar como expressão: JavaScript e Python. */
  readonly hud: { readonly javascript: string; readonly python: string }
}

const quoteJs = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
const quotePy = (text: string) => JSON.stringify(text)

function plan(engineId: EngineId, blueprint: ExampleBlueprint, scene: ExampleScene): LocalPlan {
  const local = modePlan(blueprint, scene)
  if (!SPACE_SENDS_FIRST_BUTTON.has(engineId)) return local
  for (const press of local.presses)
    if (press.button && press.key !== KEYS.space)
      throw new Error('O botão do controle de um exemplo sai no Espaço.')
  return { ...local, presses: local.presses.filter((press) => !press.button) }
}

function modePlan(blueprint: ExampleBlueprint, scene: ExampleScene): LocalPlan {
  const started = { event: 'started' as const, message: scene.hint }
  const winnerJs =
    "(mp.roundResult() === null ? '' : ' Venceu o jogador ' + mp.roundResult().winner + '!')"
  const winnerPy = 'vencedor()'
  switch (blueprint.kind) {
    case 'cooperative':
    case 'drawing': {
      const total =
        blueprint.kind === 'cooperative' ? blueprint.theme.items.length : blueprint.theme.marks
      const label = scene.itemLabel ?? 'Pontos'
      return {
        presses:
          blueprint.kind === 'drawing'
            ? [
                {
                  key: KEYS.space,
                  javascript: "mp.requestAction('marcar', []);",
                  python: 'sz.request_action("marcar", [])',
                  button: true,
                },
              ]
            : [],
        events: [
          started,
          { event: 'objective', argument: OBJECTIVE, message: scene.done ?? 'Conseguimos!' },
        ],
        hud: {
          javascript: `aviso + ' ${label}: ' + mp.teamScore('${TEAM}') + ' de ${total}'`,
          python: `aviso + " ${label}: " + str(sz.team_score("${TEAM}")) + " de ${total}"`,
        },
      }
    }
    case 'turns': {
      const { target, maxStep } = blueprint.theme
      return {
        presses: AMOUNT_KEYS.slice(0, maxStep).map((key, index) => ({
          key,
          javascript: `mp.submitTurn('somar', [${index + 1}]);`,
          python: `sz.submit_turn("somar", [${index + 1}])`,
        })),
        events: [started],
        hud: {
          javascript:
            `aviso + ' Total: ' + mp.sharedValue('total') + ' de ${target}. ' + ` +
            `(mp.isMyTurn() ? 'Sua vez!' : 'Espere a sua vez.') + ${winnerJs}`,
          python:
            `aviso + " Total: " + str(sz.shared_value("total")) + " de ${target}. " + ` +
            `("Sua vez!" if sz.is_my_turn() else "Espere a sua vez.") + ${winnerPy}`,
        },
      }
    }
    case 'action':
      return {
        presses:
          blueprint.theme.kind === 'flag'
            ? [
                {
                  key: KEYS.space,
                  javascript: "mp.requestAction('pegar-bandeira', []);",
                  python: 'sz.request_action("pegar-bandeira", [])',
                  button: true,
                },
              ]
            : [],
        events: [started],
        hud: { javascript: `aviso + ${winnerJs}`, python: `aviso + ${winnerPy}` },
      }
    case 'hybrid': {
      const [sun, moon] = blueprint.theme.teams
      const chests = blueprint.theme.chests.length
      return {
        presses: [
          // A tecla do baú pede ESTE baú pela referência dele; o servidor só abre o que está perto.
          ...CHEST_KEYS.slice(0, chests).map((key, index) => ({
            key,
            javascript: `mp.requestAction('abrir-bau', [${20 + index}, 0, 1, 0]);`,
            python: `sz.request_action("abrir-bau", [${20 + index}, 0, 1, 0])`,
          })),
          {
            key: KEYS.sun,
            javascript: "mp.submitTurn('escolher-equipe', [0]);",
            python: 'sz.submit_turn("escolher-equipe", [0])',
          },
          {
            key: KEYS.moon,
            javascript: "mp.submitTurn('escolher-equipe', [1]);",
            python: 'sz.submit_turn("escolher-equipe", [1])',
          },
        ],
        events: [
          started,
          { event: 'objective', argument: OBJECTIVE, message: scene.done ?? 'Baús abertos!' },
          { event: 'shared', argument: FINISHED, message: 'A rodada acabou!' },
        ],
        hud: {
          javascript: `aviso + ' ${sun.label} ' + mp.teamScore('${sun.id}') + ' x ' + mp.teamScore('${moon.id}') + ' ${moon.label}.' + ${winnerJs}`,
          python: `aviso + " ${sun.label} " + str(sz.team_score("${sun.id}")) + " x " + str(sz.team_score("${moon.id}")) + " ${moon.label}." + ${winnerPy}`,
        },
      }
    }
  }
}

const JS_EVENT = {
  started: (_argument: string | undefined) => 'mp.whenStarted(() => {',
  objective: (argument: string | undefined) => `mp.whenObjectiveCompleted('${argument}', () => {`,
  shared: (argument: string | undefined) => `mp.whenSharedChanged('${argument}', () => {`,
}

function jsEvents(local: LocalPlan): string {
  return local.events
    .map(
      ({ event, argument, message }) =>
        `${JS_EVENT[event](argument)}\n  aviso = ${quoteJs(message)};\n});`,
    )
    .join('\n')
}

const indent = (text: string, spaces: string) =>
  text
    .split('\n')
    .map((line) => (line ? `${spaces}${line}` : line))
    .join('\n')

/**
 * Os personagens da partida na tela da criança, em JavaScript (MP-51): um objeto do motor por
 * jogador (`mp.forEachPlayer`), ligado à partida (`mp.bindPlayer`), e o do próprio jogador recebe
 * as setas (`mp.usePlayerControls`). Sem o vínculo, as setas não andam: só o objeto que o programa
 * liga e pede recebe os controles. `criar` faz o objeto do motor com a cor `CORES[jogador - 1]`.
 */
function jsCharacters(create: string, spaces = ''): string {
  return [
    'mp.forEachPlayer(function (jogador) {',
    `  const personagem = ${create};`,
    '  mp.bindPlayer(personagem, jogador);',
    '  personagens[jogador] = personagem;',
    '  if (jogador === mp.myPlayer()) {',
    '    mp.usePlayerControls(personagem);',
    '  }',
    '});',
  ]
    .map((line) => spaces + line)
    .join('\n')
}

/** As cores das vagas e o lugar de guardar o personagem de cada jogador. */
const jsCharacterSlots = () =>
  [
    `const CORES = [${SLOT_COLORS.map((color) => quoteJs(color)).join(', ')}];`,
    'const personagens = {};',
  ].join('\n')

/** Desenha o personagem de cada jogador (só nos motores 2D, que pedem o desenho a cada quadro). */
const jsDrawCharacters = (draw: string, spaces: string) =>
  [`${spaces}mp.forEachPlayer(function (jogador) {`, `${spaces}  ${draw};`, `${spaces}});`].join(
    '\n',
  )

/** A parte local em JavaScript, no formato que a Ponte lê (como os exemplos oficiais). */
export function javascriptProgram(
  engineId: EngineId,
  blueprint: ExampleBlueprint,
  scene: ExampleScene,
): string {
  const local = plan(engineId, blueprint, scene)
  const events = jsEvents(local)
  const intro = `let aviso = ${quoteJs(scene.hint)};`
  switch (engineId) {
    case 'game-2d': {
      const keys = local.presses
        .map(
          (press) =>
            `SZGame2D.onKey(${quoteJs(press.key.flat === ' ' ? 'Space' : press.key.flat)}, function () {\n  ${press.javascript}\n});`,
        )
        .join('\n')
      return [
        `SZGame2D.setupStage(480, 360, ${quoteJs(scene.background)});`,
        "const ctx = document.getElementById('tela').getContext('2d');",
        `const chao = SZGame2D.createSprite({ x: 0, y: 330, w: 480, h: 30, color: ${quoteJs(scene.floor)} });`,
        `const placar = SZGame2D.createTextSprite(${quoteJs(scene.title)}, 12, 12);`,
        `SZGame2D.setTextStyle(placar, 16, '#ffffff');`,
        `const ajuda = SZGame2D.createTextSprite(${quoteJs(scene.help)}, 12, 338);`,
        `SZGame2D.setTextStyle(ajuda, 14, '#ffffff');`,
        jsCharacterSlots(),
        jsCharacters('SZGame2D.createSprite({ w: 24, h: 24, color: CORES[jogador - 1] })'),
        intro,
        events,
        keys,
        'SZGame2D.gameLoop(function () {',
        '  SZGame2D.clear();',
        '  SZGame2D.drawSprite(ctx, chao);',
        jsDrawCharacters('SZGame2D.drawSprite(ctx, personagens[jogador])', '  '),
        `  SZGame2D.setSpriteText(placar, ${local.hud.javascript});`,
        '  SZGame2D.drawSprite(ctx, placar);',
        '  SZGame2D.drawSprite(ctx, ajuda);',
        "}, 'jogo');",
      ]
        .filter(Boolean)
        .join('\n')
    }
    case 'game-2d-advanced': {
      const keys = local.presses
        .map(
          (press) =>
            `  if (SZGameKit.keyPressed(${quoteJs(press.key.flat)})) {\n${indent(press.javascript, '    ')}\n  }`,
        )
        .join('\n')
      return [
        `SZGameKit.setup({ width: 480, height: 270, background: ${quoteJs(scene.background)} });`,
        `const chao = SZGameKit.createCharacter({ w: 480, h: 16, color: ${quoteJs(scene.floor)} });`,
        'SZGameKit.placeCharacter(chao, 0, SZGameKit.height() - 16);',
        jsCharacterSlots(),
        jsCharacters('SZGameKit.createCharacter({ w: 16, h: 16, color: CORES[jogador - 1] })'),
        // O jogo começa direto em "jogando": no menu o motor não anda nem roda "a cada quadro".
        "SZGameKit.setState('jogando');",
        intro,
        events,
        ...(keys ? ['SZGameKit.onUpdate(function (dt) {', keys, '});'] : []),
        'SZGameKit.onDraw(function () {',
        '  SZGameKit.drawCharacter(chao);',
        jsDrawCharacters('SZGameKit.drawCharacter(personagens[jogador])', '  '),
        '});',
        'SZGameKit.onDrawHud(function (ctx) {',
        `  SZGameKit.drawText(${quoteJs(scene.title)}, 16, 20, 16, '#ffffff');`,
        `  SZGameKit.drawText(${local.hud.javascript}, 16, 42, 14, '#ffffff');`,
        `  SZGameKit.drawText(${quoteJs(scene.help)}, 16, 250, 12, '#ffffff');`,
        '});',
      ]
        .filter(Boolean)
        .join('\n')
    }
    case 'game-3d': {
      const keys = local.presses
        .map(
          (press) =>
            `SZGame3D.onKey(${quoteJs(press.key.codeName)}, () => {\n  ${press.javascript}\n});`,
        )
        .join('\n')
      return [
        `const cena = SZGame3D.createFullscreenScene(${quoteJs(scene.background)});`,
        `SZGame3D.setSky(cena, ${quoteJs(scene.background)}, '#ffffff');`,
        "SZGame3D.cameraMode(cena, 'cima', null);",
        "SZGame3D.addSunLight(cena, '#ffffff', 1);",
        `const chao = SZGame3D.createBlock(cena, { width: 24, height: 1, depth: 24, color: ${quoteJs(scene.floor)} });`,
        'SZGame3D.setPosition(chao, 0, -0.5, 0);',
        jsCharacterSlots(),
        jsCharacters('SZGame3D.createBox(cena, { size: 1, color: CORES[jogador - 1] })'),
        `SZGame3D.hudText('bottom-center', ${quoteJs(scene.help)});`,
        intro,
        events,
        keys,
        'SZGame3D.animate(cena, () => {',
        `  SZGame3D.hudText('top-left', ${quoteJs(`${scene.title}. `)} + ${local.hud.javascript});`,
        '});',
      ]
        .filter(Boolean)
        .join('\n')
    }
    case 'game-3d-advanced': {
      const keys = local.presses
        .map(
          (press) =>
            `  if (SZGameKit3D.keyPressed(${quoteJs(press.key.codeName)})) {\n${indent(press.javascript, '    ')}\n  }`,
        )
        .join('\n')
      return [
        `SZGameKit3D.setup({ width: 480, height: 270, world: 30, sky: ${quoteJs(scene.background)}, ground: ${quoteJs(scene.floor)} });`,
        // Um molde por cor de vaga: o personagem só nasce com a partida jogando.
        ...SLOT_COLORS.map(
          (color, index) =>
            `SZGameKit3D.defineMold('jogador${index + 1}', { speed: 4 }, function () {\n  SZGameKit3D.part({ shape: 'box', color: ${quoteJs(color)}, w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 });\n});`,
        ),
        jsCharacterSlots(),
        // O menu passa direto para o jogo, e o personagem de cada jogador nasce uma vez só.
        "SZGameKit3D.onEnterState('menu', function () {\n  SZGameKit3D.setState('jogando');\n});",
        "SZGameKit3D.onEnterState('jogando', function () {",
        '  if (!personagens[mp.myPlayer()]) {',
        jsCharacters("SZGameKit3D.spawn('jogador' + jogador, 0, 0, 0)", '    '),
        '  }',
        '});',
        `SZGameKit3D.hudText('bottom-center', ${quoteJs(scene.help)});`,
        intro,
        events,
        'SZGameKit3D.onUpdate(function (dt) {',
        keys,
        `  SZGameKit3D.hudText('top-left', ${quoteJs(`${scene.title}. `)} + ${local.hud.javascript});`,
        '});',
      ]
        .filter(Boolean)
        .join('\n')
    }
    case 'world-3d': {
      const keys = local.presses
        .map(
          (press) =>
            `  if (SZWorld3D.keyPressed(${quoteJs(press.key.codeName)})) {\n${indent(press.javascript, '    ')}\n  }`,
        )
        .join('\n')
      return [
        `SZWorld3D.setup({ style: 'floresta', world: 120 });`,
        'SZWorld3D.terrain(0, 6);',
        // A partida acontece no meio do mundo: a cratera rebaixa o chão e nada nasce ali.
        'SZWorld3D.crater(0, 0, 200, 12);',
        'SZWorld3D.clearArea(0, 0, 58);',
        // O Mundo 3D tem UMA pessoa a pé (`person` é sempre a mesma): ela é o personagem de quem
        // joga nesta tela, e os outros jogadores aparecem pelas réplicas da partida.
        `const CORES = [${SLOT_COLORS.map((color) => quoteJs(color)).join(', ')}];`,
        "const eu = SZWorld3D.person(CORES[mp.myPlayer() - 1], 'bone');",
        'mp.bindPlayer(eu, mp.myPlayer());',
        'mp.usePlayerControls(eu);',
        `SZWorld3D.hudText('bottom-center', ${quoteJs(scene.help)});`,
        intro,
        events,
        'SZWorld3D.onUpdate(function () {',
        keys,
        `  SZWorld3D.hudText('top-left', ${quoteJs(`${scene.title}. `)} + ${local.hud.javascript});`,
        '});',
      ]
        .filter(Boolean)
        .join('\n')
    }
    default:
      throw new Error(`O motor ${engineId} não é JavaScript.`)
  }
}

// ------------------------------------------------------------------ Python

const PY_EVENT = {
  started: (_argument: string | undefined) => '@sz.when_started()',
  objective: (argument: string | undefined) => `@sz.when_objective_completed("${argument}")`,
  shared: (argument: string | undefined) => `@sz.when_shared_changed("${argument}")`,
}

const PY_EVENT_NAME = { started: 'comecou', objective: 'completou', shared: 'mudou' }

function pyEvents(local: LocalPlan, refresh: string): string {
  return local.events
    .map(({ event, argument, message }) =>
      [
        PY_EVENT[event](argument),
        `def ${PY_EVENT_NAME[event]}():`,
        '    global aviso',
        `    aviso = ${quotePy(message)}`,
        // Quando a partida começa, cada jogador ganha o seu personagem na tela (MP-51).
        ...(event === 'started' ? ['    ligar_personagens()'] : []),
        ...(refresh ? [`    ${refresh}`] : []),
        '',
        '',
      ].join('\n'),
    )
    .join('')
}

/** A cor de cada vaga, a mesma da camada da partida (`CORES_DAS_VAGAS` do pacote local). */
const SLOT_COLORS = ['#38bdf8', '#f472b6', '#a3e635', '#fb923c'] as const

/**
 * Os personagens da partida na tela da criança (MP-51): um objeto do motor por jogador, ligado à
 * partida (`sz.bind_player`), e o do próprio jogador recebe as setas (`sz.use_player_controls`).
 * Sem isso as setas não andam: com a execução protegida, só o objeto que o programa liga e pede
 * recebe os controles (no editor e no pacote local).
 */
function pyCharacters(create: string, colors: string): string {
  return `CORES = ${colors}
personagens = {}


def ligar_personagens():
    for jogador in sz.for_each_player():
${indent(create, '        ')}
        sz.bind_player(personagem, jogador)
        personagens[jogador] = personagem
        if jogador == sz.my_player():
            sz.use_player_controls(personagem)

`
}

const pyHexColors = () =>
  `{${SLOT_COLORS.map((color, index) => `${index + 1}: "${color}"`).join(', ')}}`
const pyRgbColors = (wrap: (rgb: string) => string) =>
  `{${SLOT_COLORS.map((color, index) => `${index + 1}: ${wrap(rgb(color).join(', '))}`).join(', ')}}`

/** O personagem de cada motor: só objetos e formas do próprio motor. */
function pyCharacter(engineId: EngineId): string {
  switch (engineId) {
    case 'python-turtle':
      return pyCharacters(
        [
          'personagem = turtle.Turtle()',
          'personagem.shape("turtle")',
          'personagem.color(CORES[jogador])',
          'personagem.penup()',
        ].join('\n'),
        pyHexColors(),
      )
    case 'python-pgzero':
      // O Actor precisa de uma imagem do projeto: o desenho `jogador` (troque pelo seu no Pinta).
      return pyCharacters(
        'personagem = Actor("jogador")',
        pyRgbColors((color) => `(${color})`),
      )
    case 'python-pygame':
      return pyCharacters(
        [
          'personagem = pygame.sprite.Sprite()',
          'personagem.image = pygame.Surface((28, 28), pygame.SRCALPHA)',
          'pygame.draw.circle(personagem.image, CORES[jogador], (14, 14), 14)',
          'personagem.rect = personagem.image.get_rect()',
        ].join('\n'),
        pyRgbColors((color) => `(${color})`),
      )
    case 'python-raylib-2d':
      return pyCharacters(
        'personagem = Vector2(0, 0)',
        pyRgbColors((color) => `Color(${color}, 255)`),
      )
    case 'python-raylib-3d':
      return pyCharacters(
        'personagem = Vector3(0, 0.5, 0)',
        pyRgbColors((color) => `Color(${color}, 255)`),
      )
    default:
      throw new Error(`O motor ${engineId} não é Python.`)
  }
}

const WINNER_PY = `def vencedor():
    resultado = sz.round_result()
    if resultado is None or resultado["winner"] is None:
        return ""
    return " Venceu o jogador " + str(resultado["winner"]) + "!"


`

const rgb = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255] as const
}

function pyKeys(local: LocalPlan, engine: keyof PythonKey, test: (key: string) => string) {
  return local.presses
    .map((press) => `if ${test(press.key.python[engine])}:\n${indent(press.python, '    ')}`)
    .join('\n')
}

/** A parte local em Python, como os projetos oficiais de cada motor. */
export function pythonProgram(
  engineId: EngineId,
  blueprint: ExampleBlueprint,
  scene: ExampleScene,
): string {
  const local = plan(engineId, blueprint, scene)
  const usesWinner = local.hud.python.includes('vencedor()')
  const winner = usesWinner ? WINNER_PY : ''
  const intro = `aviso = ${quotePy(scene.hint)}\n\n\n`
  switch (engineId) {
    case 'python-turtle': {
      const presses = local.presses
        .map((press, index) => {
          const name = `pedir_${index + 1}`
          return `def ${name}():\n${indent(press.python, '    ')}\n\n\ntela.onkey(${name}, "${press.key.python.turtle}")\n`
        })
        .join('\n')
      return [
        'import turtle\n',
        'tela = turtle.Screen()',
        `tela.bgcolor("${scene.background}")`,
        'placar = turtle.Turtle()',
        'placar.hideturtle()',
        'placar.speed(0)',
        'placar.color("#ffffff")',
        'placar.penup()\n',
        intro.trimEnd(),
        '\n',
        winner,
        pyCharacter(engineId),
        `def mostrar():
    placar.clear()
    placar.goto(-220, 170)
    placar.write(${quotePy(scene.title)}, font=("Arial", 16, "bold"))
    placar.goto(-220, 145)
    placar.write(${local.hud.python}, font=("Arial", 12, "normal"))
    placar.goto(-220, -190)
    placar.write(${quotePy(scene.help)}, font=("Arial", 11, "normal"))


`,
        pyEvents(local, 'mostrar()'),
        `@sz.when_shared_changed("${FINISHED}")
def acabou():
    mostrar()


`,
        presses,
        'tela.listen()',
        'mostrar()',
        'turtle.done()',
      ].join('\n')
    }
    case 'python-pgzero': {
      const [r, g, b] = rgb(scene.background)
      const [fr, fg, fb] = rgb(scene.floor)
      const keys = pyKeys(local, 'pgzero', (key) => `key == ${key}`)
      return [
        'import pgzrun\n',
        'WIDTH = 640',
        'HEIGHT = 480',
        `TITLE = ${quotePy(scene.title)}`,
        intro.trimEnd(),
        '\n',
        winner,
        pyCharacter(engineId),
        pyEvents(local, ''),
        `def draw():
    screen.fill((${r}, ${g}, ${b}))
    screen.draw.filled_rect(Rect((0, 440), (640, 40)), (${fr}, ${fg}, ${fb}))
    for jogador, personagem in personagens.items():
        screen.draw.filled_circle(personagem.pos, 22, CORES[jogador])
        personagem.draw()
    screen.draw.text(TITLE, (12, 10), color="white")
    screen.draw.text(${local.hud.python}, (12, 36), color="white")
    screen.draw.text(${quotePy(scene.help)}, (12, 450), color="white")


`,
        ...(keys ? [`def on_key_down(key):\n${indent(keys, '    ')}\n\n`] : []),
        'pgzrun.go()',
      ].join('\n')
    }
    case 'python-pygame': {
      const [r, g, b] = rgb(scene.background)
      const [fr, fg, fb] = rgb(scene.floor)
      const keys = pyKeys(local, 'pygame', (key) => `evento.key == ${key}`)
      return [
        'import pygame\n',
        'pygame.init()',
        'tela = pygame.display.set_mode((640, 480))',
        `pygame.display.set_caption(${quotePy(scene.title)})`,
        'fonte = pygame.font.Font(None, 26)',
        'relogio = pygame.time.Clock()',
        intro.trimEnd(),
        '\n',
        winner,
        pyCharacter(engineId),
        pyEvents(local, ''),
        'rodando = True',
        'while rodando:',
        '    for evento in pygame.event.get():',
        '        if evento.type == pygame.QUIT:',
        '            rodando = False',
        ...(keys
          ? ['        if evento.type == pygame.KEYDOWN:', indent(keys, '            ')]
          : []),
        `    tela.fill((${r}, ${g}, ${b}))`,
        `    pygame.draw.rect(tela, (${fr}, ${fg}, ${fb}), pygame.Rect(0, 440, 640, 40))`,
        '    for personagem in personagens.values():',
        '        tela.blit(personagem.image, personagem.rect)',
        `    tela.blit(fonte.render(${quotePy(scene.title)}, True, (255, 255, 255)), (12, 10))`,
        `    tela.blit(fonte.render(${local.hud.python}, True, (255, 255, 255)), (12, 36))`,
        `    tela.blit(fonte.render(${quotePy(scene.help)}, True, (255, 255, 255)), (12, 450))`,
        '    pygame.display.flip()',
        '    relogio.tick(60)',
        'pygame.quit()',
      ].join('\n')
    }
    case 'python-raylib-2d':
    case 'python-raylib-3d': {
      const [r, g, b] = rgb(scene.background)
      const [fr, fg, fb] = rgb(scene.floor)
      const keys = pyKeys(local, 'raylib', (key) => `is_key_pressed(${key})`)
      const threeD = engineId === 'python-raylib-3d'
      return [
        'from pyray import *\n',
        `init_window(640, 480, ${quotePy(scene.title)})`,
        ...(threeD
          ? [
              'camera = Camera3D(Vector3(0, 14, 12), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)',
            ]
          : []),
        'set_target_fps(60)',
        intro.trimEnd(),
        '\n',
        winner,
        pyCharacter(engineId),
        pyEvents(local, ''),
        'while not window_should_close():',
        ...(keys ? [indent(keys, '    ')] : []),
        '    begin_drawing()',
        `    clear_background(Color(${r}, ${g}, ${b}, 255))`,
        ...(threeD
          ? [
              '    begin_mode_3d(camera)',
              `    draw_plane(Vector3(0, 0, 0), Vector2(24, 24), Color(${fr}, ${fg}, ${fb}, 255))`,
              '    draw_grid(24, 1)',
              '    for jogador, personagem in personagens.items():',
              '        draw_sphere(personagem, 0.5, CORES[jogador])',
              '    end_mode_3d()',
            ]
          : [
              `    draw_rectangle(0, 440, 640, 40, Color(${fr}, ${fg}, ${fb}, 255))`,
              '    for jogador, personagem in personagens.items():',
              '        draw_circle_v(personagem, 14, CORES[jogador])',
            ]),
        `    draw_text(${quotePy(scene.title)}, 12, 10, 20, RAYWHITE)`,
        `    draw_text(${local.hud.python}, 12, 36, 18, RAYWHITE)`,
        `    draw_text(${quotePy(scene.help)}, 12, 452, 16, RAYWHITE)`,
        '    end_drawing()',
        'close_window()',
      ].join('\n')
    }
    default:
      throw new Error(`O motor ${engineId} não é Python.`)
  }
}
