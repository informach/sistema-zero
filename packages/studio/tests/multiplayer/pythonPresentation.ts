/**
 * As telas dos cinco motores Python no harness comum (MP-33, MP-39 a MP-43). Só no Bun.
 *
 * Cada vaga tem o renderizador REAL do motor com a camada da partida (o do Pygame Zero hospeda a
 * camada do Pygame Zero, do pygame-ce e do Raylib 2D e 3D, como no quadro protegido; o do Turtle, a
 * do Turtle), a ponte real (`pythonCanvasRuntimeBridge.ts` / `pythonTurtleRuntimeBridge.ts`) e o
 * jogo da criança, que abre a janela dela antes da partida e pinta um quadro a cada tick. O
 * programa Python de verdade roda nos testes do interpretador (CPython) e no navegador (Pyodide).
 *
 * O que a tela mostra é lido da camada do renderizador (`presentation.inspect()`), nunca do que o
 * adaptador pediu: é a mesma fonte do desenho. A camada guarda o centro de cada ator em pixels a
 * partir do centro da janela (y para baixo); o centro da janela do jogo é somado aqui, como o
 * renderizador soma ao desenhar.
 *
 * Duas resoluções: as vagas pares jogam numa janela maior que as ímpares (MP-42). A partida é a
 * mesma sala; a transformação de cada tela é conferida contra a janela dela.
 */
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type {
  AdapterPresentationDescriptor,
  LocalEntityHandle,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import {
  createPgzeroScreen,
  SCREEN,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/screen'
import { createTurtleScreen } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/screen'
import {
  createPythonCanvasRuntimeBridge,
  type PythonCanvasAppearance,
  type PythonCanvasEngineId,
  pythonCanvasShapes,
} from '../../src/official-extensions/multiplayer/adapters/pythonCanvasRuntimeBridge'
import { PYTHON_PGZERO_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/pythonPgzeroPresentation'
import { PYTHON_PYGAME_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/pythonPygamePresentation'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from '../../src/official-extensions/multiplayer/adapters/pythonRaylibPresentation'
import { PYTHON_TURTLE_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/pythonTurtlePresentation'
import {
  createPythonTurtleRuntimeBridge,
  type PythonTurtleAppearance,
} from '../../src/official-extensions/multiplayer/adapters/pythonTurtleRuntimeBridge'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import type { NativeReplica, PresentationHost } from './contract'
import { FAMILY_APPEARANCE, type HarnessPresentation } from './harness-core'

export type PythonFamilyEngine = PythonCanvasEngineId | 'python-turtle'

export const PYTHON_DESCRIPTORS: Readonly<
  Record<PythonFamilyEngine, AdapterPresentationDescriptor>
> = {
  'python-turtle': PYTHON_TURTLE_PRESENTATION,
  'python-pgzero': PYTHON_PGZERO_PRESENTATION,
  'python-pygame': PYTHON_PYGAME_PRESENTATION,
  'python-raylib-2d': PYTHON_RAYLIB2D_PRESENTATION,
  'python-raylib-3d': PYTHON_RAYLIB3D_PRESENTATION,
}

/** A janela maior das vagas pares (a resolução de cada pessoa não muda a partida, MP-42). */
export const WIDE_SCREEN = Object.freeze({ width: 800, height: 600 })
export const screenFor = (slot: PlayerSlot) => (slot % 2 === 0 ? WIDE_SCREEN : SCREEN)

/** Uma cor por vaga (a identidade Kids, como na família do Jogo 2D). */
const PALETTE = ['#ef4444', '#f59e0b', '#16a34a', '#2563eb'] as const
const TEAMS = { family: 'Família' }
const PRIVATE_FIELD = { id: 'token', label: 'Sua ficha' }
/** A ação de botão das regras da família ("fire") sai pela tecla Enter, como nos motores 3D. */
const ACTION_KEY = 'Enter'

const definitionIds = (rules: unknown) =>
  ((rules as { entities?: readonly { id?: unknown }[] }).entities ?? []).map((entity) =>
    String(entity.id),
  )

/** O relógio da entrada anda com os quadros do jogo: 1/60 s por quadro, como em `pgzero/room.ts`. */
function virtualClock() {
  let now = 0
  let serial = 0
  const timers = new Map<number, { at: number; run(): void }>()
  return {
    now: () => now,
    setTimer(run: () => void, ms: number) {
      timers.set(++serial, { at: now + ms, run })
      return serial
    },
    clearTimer(id: unknown) {
      timers.delete(id as number)
    },
    advance(ms: number) {
      const end = now + ms
      for (;;) {
        const due = [...timers]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]
        if (!due) break
        timers.delete(due[0])
        now = Math.max(now, due[1].at)
        due[1].run()
      }
      now = end
    },
  }
}

function canvasAppearance(id: string): PythonCanvasAppearance {
  if (id === 'hero') return { role: 'player' }
  const known = FAMILY_APPEARANCE[id]
  if (!known) throw new Error(`Sem aparência para ${id}.`)
  return {
    role: 'item',
    color: known.color ?? '#94a3b8',
    label: id,
    // A moeda pega some da camada só quando o kernel decide (`collision-authority`).
    ...(known.hiddenWhen ? { hiddenField: known.hiddenWhen } : {}),
  }
}

/** A camada guarda o ator; o que a tela mostra é lido dela, na hora (nunca do que a ponte pediu). */
type LayerActor = {
  readonly id: number
  readonly x: number
  readonly y: number
  readonly z?: number
  readonly w: number
  readonly h: number
  readonly angle: number
  readonly color: string
  readonly visible: boolean
}

export async function createPythonCanvasPresentation(
  engine: PythonCanvasEngineId,
  rules: unknown,
  slot: PlayerSlot,
  /** O canvas de prova do renderizador (entrega os quadros de animação pendentes). */
  port: { frames(): unknown },
): Promise<HarnessPresentation> {
  const size = screenFor(slot)
  const screen = createPgzeroScreen(() => port.frames(), { size })
  // O jogo da criança abre a janela dele antes de a partida chegar.
  let childX = 100
  await screen.child(childX)
  const layer = screen.renderer.presentation
  if (!layer) throw new Error('O renderizador não abriu a camada da partida.')
  const baseline = layer.counts().listeners
  const errors: string[] = []
  const clock = virtualClock()
  const controls = simulatorControls(rules)
  const definitions = definitionIds(rules)
  const bridge = createPythonCanvasRuntimeBridge(engine, {
    target: screen.target,
    definitions,
    appearance: definitions.map(canvasAppearance),
    shapes: pythonCanvasShapes(rules),
    palette: PALETTE,
    descriptor: PYTHON_DESCRIPTORS[engine],
    controls,
    ...(controls.buttons[0] ? { buttons: { [ACTION_KEY]: controls.buttons[0] } } : {}),
    teams: TEAMS,
    privateField: PRIVATE_FIELD,
    onError: (error) => errors.push(`ponte: ${String(error)}`),
    clock,
  })
  const world = engine === 'python-raylib-3d'
  const actors = () => layer.inspect().actors as readonly LayerActor[]
  const native = (actor: LayerActor): NativeReplica =>
    world
      ? {
          x: actor.x,
          y: actor.y,
          z: actor.z ?? 0,
          w: actor.w,
          h: actor.h,
          color: actor.color,
          opacity: actor.visible ? 1 : 0,
        }
      : {
          x: size.width / 2 + actor.x - actor.w / 2,
          y: size.height / 2 + actor.y - actor.h / 2,
          w: actor.w,
          h: actor.h,
          // A camada guarda graus no sentido anti-horário da tela (y para baixo).
          angle: (-actor.angle * Math.PI) / 180,
          color: actor.color,
          opacity: actor.visible ? 1 : 0,
        }
  /** O ator da camada com este id, lido a cada pergunta (a réplica que o gravador guarda). */
  const live = (id: number): NativeReplica => {
    const read = () => {
      const actor = actors().find((item) => item.id === id)
      return actor ? native(actor) : null
    }
    return {
      get x() {
        return read()?.x ?? Number.NaN
      },
      get y() {
        return read()?.y ?? Number.NaN
      },
      get z() {
        return read()?.z
      },
      get w() {
        return read()?.w ?? Number.NaN
      },
      get h() {
        return read()?.h ?? Number.NaN
      },
      get angle() {
        return read()?.angle
      },
      get color() {
        return read()?.color
      },
      get opacity() {
        return read()?.opacity
      },
    }
  }
  let last: LocalEntityHandle | null = null
  const host: PresentationHost = {
    ...bridge,
    createReplica(view) {
      const handle = bridge.createReplica(view)
      last = handle
      return handle
    },
  }
  return {
    host,
    baseline,
    controlAction: controls.movement?.action ?? null,
    actionKey: ACTION_KEY,
    window: {
      key: (key, type) => screen.press(key, type === 'keydown'),
      frame() {
        clock.advance(1000 / 60)
        port.frames()
      },
      listenerCount: () => layer.counts().listeners,
      get errors() {
        return errors
      },
      // O "cenário" do jogo individual é a janela que o jogo da criança abriu.
      global: (name) => (name === 'cenario' ? screen.canvas() : undefined),
    },
    stage: () => ({ width: size.width, height: size.height }),
    // O Python não tem bloco "reiniciar": o jogo da criança volta a pintar a janela do começo, e a
    // partida (as réplicas) fica como estava.
    async restartProject() {
      childX = 100
      await screen.child(childX)
    },
    async settle() {
      await bridge.flush()
      childX = (childX + 3) % 600
      await screen.child(childX)
    },
    release: () => screen.dispose(),
    observed: {
      liveReplicas: () => actors().map(native),
      liveSprites: () => actors().map(native),
      lastReplica: () => (last ? live(last.localId) : null),
      destroyed: (object) => !(object instanceof Element) || !object.isConnected,
    },
  }
}

function turtleAppearance(id: string): PythonTurtleAppearance {
  if (id === 'hero') return { role: 'turtle', size: 12, colorField: null }
  const known = FAMILY_APPEARANCE[id]
  if (!known) throw new Error(`Sem aparência para ${id}.`)
  return {
    role: 'marker',
    shape: id === 'ground' ? 'square' : 'circle',
    // O raio do marcador vai de 1 a 64 pixels no protocolo do Turtle (o chão longo vira um marco).
    size: Math.min(64, Math.max(4, Math.round(Math.max(known.w, known.h) / 2))),
    color: known.color ?? '#94a3b8',
    label: id,
    // A moeda pega troca de cor (o Turtle não esconde marcadores).
    ...(known.hiddenWhen ? { doneField: known.hiddenWhen, doneColor: TURTLE_DONE } : {}),
  }
}

/** A cor do marcador feito (a moeda pega) no Turtle. */
const TURTLE_DONE = '#16a34a'

type TurtleSprite = {
  readonly id: number
  readonly x: number
  readonly y: number
  readonly size: number
  readonly color: string
  readonly visible: boolean
}

/** O tamanho da tela do Turtle nas provas (a origem é o centro, como no `turtle.goto`). */
const TURTLE_STAGE = Object.freeze({ width: 400, height: 400 })

export async function createPythonTurtlePresentation(
  rules: unknown,
  // A vaga não muda a tela do Turtle: a janela dele é do tamanho que o jogo da criança abre.
  _slot: PlayerSlot,
): Promise<HarnessPresentation> {
  const screen = await createTurtleScreen()
  const layer = screen.renderer.presentation
  const baseline = layer.counts().listeners
  const errors: string[] = []
  const controls = simulatorControls(rules)
  const definitions = definitionIds(rules)
  const bridge = createPythonTurtleRuntimeBridge({
    target: screen.target,
    definitions,
    appearance: definitions.map(turtleAppearance),
    palette: PALETTE,
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls,
    drawingBudget: 32,
    ...(controls.buttons[0] ? { buttons: { [ACTION_KEY]: controls.buttons[0] } } : {}),
    onError: (error) => errors.push(`ponte: ${String(error)}`),
  })
  const sprites = () => layer.inspect().sprites as readonly TurtleSprite[]
  // O sprite guarda o centro em pixels a partir do centro da tela, com y para baixo; o descritor do
  // Turtle conta y para cima. O rumo da tartaruga é o do caminho dela na tela (local), não um giro
  // do kernel: a observação não o declara (`rotationPresented: false`).
  const native = (sprite: TurtleSprite): NativeReplica => ({
    x: TURTLE_STAGE.width / 2 + sprite.x - sprite.size,
    y: TURTLE_STAGE.height / 2 - sprite.y - sprite.size,
    w: 2 * sprite.size,
    h: 2 * sprite.size,
    color: sprite.color,
    // A moeda pega aparece com a cor de feita: para a autoridade da colisão, ela saiu da tela.
    opacity: sprite.visible && sprite.color !== TURTLE_DONE ? 1 : 0,
  })
  const live = (id: number): NativeReplica => {
    const read = () => {
      const sprite = sprites().find((item) => item.id === id)
      return sprite ? native(sprite) : null
    }
    return {
      get x() {
        return read()?.x ?? Number.NaN
      },
      get y() {
        return read()?.y ?? Number.NaN
      },
      get w() {
        return read()?.w ?? Number.NaN
      },
      get h() {
        return read()?.h ?? Number.NaN
      },
      get color() {
        return read()?.color
      },
      get opacity() {
        return read()?.opacity
      },
    }
  }
  let last: LocalEntityHandle | null = null
  const host: PresentationHost = {
    ...bridge,
    createReplica(view) {
      const handle = bridge.createReplica(view)
      last = handle
      return handle
    },
  }
  return {
    host,
    baseline,
    controlAction: controls.movement?.action ?? null,
    actionKey: ACTION_KEY,
    window: {
      key: (key, type) => screen.key(key, type),
      frame() {},
      listenerCount: () => layer.counts().listeners,
      get errors() {
        return errors
      },
      global: (name) => (name === 'cenario' ? screen.canvas() : undefined),
    },
    stage: () => ({ ...TURTLE_STAGE }),
    // O Python não tem bloco "reiniciar": o desenho da criança continua e a partida fica igual.
    async restartProject() {
      await screen.child([])
    },
    async settle() {
      await bridge.flush()
    },
    release: () => screen.dispose(),
    observed: {
      liveReplicas: () => sprites().map(native),
      liveSprites: () => sprites().map(native),
      lastReplica: () => (last ? live(last.localId) : null),
      destroyed: (object) => !(object instanceof Element) || !object.isConnected,
    },
  }
}
