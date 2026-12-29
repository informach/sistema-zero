import type {
  EngineTouchControl,
  EngineTouchEvent,
  EngineTouchLayout,
} from '../adapters/engineTouchInput'

const apply = Reflect.apply
const append = Node.prototype.appendChild
const remove = Element.prototype.remove
const attribute = Element.prototype.setAttribute
const listen = EventTarget.prototype.addEventListener
const prevent = Event.prototype.preventDefault
const stop = Event.prototype.stopPropagation
const capture = Element.prototype.setPointerCapture
const PointerInput = PointerEvent
const KeyboardInput = KeyboardEvent
const MouseInput = MouseEvent
/** Alvos grandes para a mão da criança no tablet (o Jogo 2D usa 48 px; no 3D a tela é maior). */
const SIZE = 60
const MAX_POINTERS = 10

/**
 * A superfície de toque dos motores 3D na partida (MP-36 a MP-38), no mesmo desenho do Jogo 2D
 * (`game2dTouchControls.ts`): é de quem executa, aparece só em aparelho de toque e só enquanto a
 * criança controla o personagem da própria vaga com a partida rodando. Só intenções limitadas saem
 * daqui; o desenho (direcional, pular e botões) é pedido pela ponte do motor.
 */
export function createEngineTouchControls(scope: Window) {
  const document = scope.document
  const touchDevice =
    scope.navigator.maxTouchPoints > 0 || scope.matchMedia('(pointer: coarse)').matches
  const controller = new AbortController()
  const abort = controller.abort.bind(controller)
  const create = document.createElement.bind(document)
  const root = create('div')
  /** Uma chave por controle: o direcional e o pulo pelo nome, os botões por `button:<i>`. */
  const nodes: Record<string, HTMLButtonElement | undefined> = Object.create(null)
  const pointers: Record<string, string | undefined> = Object.create(null)
  const held: Record<string, number | undefined> = Object.create(null)
  let pointerCount = 0,
    enabled = false,
    ended = false,
    drawn = false
  let listener: ((event: EngineTouchEvent) => void) | null = null
  const attr = (element: Element, name: string, value: string) =>
    apply(attribute, element, [name, value])
  const on = (target: EventTarget, type: string, handler: EventListener) =>
    apply(listen, target, [type, handler, { signal: controller.signal }])
  root.style.cssText =
    'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483646;display:flex;justify-content:space-between;align-items:end;gap:16px;pointer-events:none;'
  attr(root, 'role', 'group')
  attr(root, 'aria-label', 'Controles do jogador')
  attr(root, 'data-multiplayer-touch', '')

  function parse(key: string): { control: EngineTouchControl; index: number } {
    if (key.startsWith('button:')) return { control: 'button', index: Number(key.slice(7)) }
    return { control: key as EngineTouchControl, index: 0 }
  }
  function emit(key: string, pressed: boolean) {
    const node = nodes[key]
    if (node) attr(node, 'aria-pressed', String(pressed))
    const { control, index } = parse(key)
    listener?.({ control, index, pressed })
  }
  function release() {
    for (const id in pointers) delete pointers[id]
    pointerCount = 0
    for (const key in held) {
      if (held[key]) {
        held[key] = 0
        emit(key, false)
      }
    }
  }
  function up(event: Event) {
    if (!(event instanceof PointerInput)) return
    const id = String(event.pointerId)
    const key = pointers[id]
    if (!key) return
    delete pointers[id]
    pointerCount--
    held[key] = Math.max(0, (held[key] ?? 0) - 1)
    if (held[key] === 0) emit(key, false)
  }
  function button(parent: HTMLElement, key: string, text: string, label: string, area?: string) {
    const node = create('button')
    node.type = 'button'
    node.textContent = text
    node.style.cssText = `width:${SIZE}px;height:${SIZE}px;min-width:${SIZE}px;min-height:${SIZE}px;padding:0;border:2px solid var(--sz-blue-deep,#0a2a7a);border-radius:16px;background:var(--sz-action,#1b5cf3);color:var(--sz-on-action,#fff);font:800 22px Nunito,ui-rounded,system-ui,sans-serif;box-shadow:0 3px 0 var(--sz-blue-deep,#0a2a7a);outline-offset:3px;touch-action:none;user-select:none;pointer-events:auto;`
    if (area) node.style.gridArea = area
    attr(node, 'aria-label', label)
    attr(node, 'aria-pressed', 'false')
    nodes[key] = node
    on(node, 'pointerdown', (event) => {
      if (!enabled || ended || pointerCount >= MAX_POINTERS || !(event instanceof PointerInput))
        return
      const id = String(event.pointerId)
      if (pointers[id]) return
      apply(prevent, event, [])
      apply(capture, node, [event.pointerId])
      pointers[id] = key
      pointerCount++
      held[key] = (held[key] ?? 0) + 1
      if (held[key] === 1) emit(key, true)
    })
    on(node, 'lostpointercapture', up)
    on(node, 'keydown', (event) => {
      if (!(event instanceof KeyboardInput)) return
      if (event.key === ' ' || event.key === 'Enter') apply(stop, event, [])
    })
    // Ativação pelo teclado ou pela tecnologia assistiva; o toque já mandou o par.
    on(node, 'click', (event) => {
      if (enabled && !ended && !held[key] && event instanceof MouseInput && event.detail === 0) {
        emit(key, true)
        emit(key, false)
      }
    })
    apply(append, parent, [node])
  }
  function draw(layout: EngineTouchLayout) {
    if (layout.movement) {
      const pad = create('div')
      pad.style.cssText = `display:grid;grid-template:${SIZE}px ${SIZE}px / ${SIZE}px ${SIZE}px ${SIZE}px;gap:8px;`
      attr(pad, 'role', 'group')
      attr(pad, 'aria-label', 'Direcional')
      button(pad, 'up', '↑', 'Andar para a frente', '1 / 2')
      button(pad, 'left', '←', 'Andar para a esquerda', '2 / 1')
      button(pad, 'down', '↓', 'Andar para trás', '2 / 2')
      button(pad, 'right', '→', 'Andar para a direita', '2 / 3')
      apply(append, root, [pad])
    }
    if (layout.jump || layout.buttons.length) {
      const actions = create('div')
      actions.style.cssText = `display:grid;grid-template-columns:repeat(3,${SIZE}px);gap:8px;direction:rtl;`
      attr(actions, 'role', 'group')
      attr(actions, 'aria-label', 'Ações')
      if (layout.jump) button(actions, 'jump', '⤒', 'Pular')
      layout.buttons.forEach((entry, index) => {
        button(actions, `button:${index}`, entry.text, entry.label)
      })
      apply(append, root, [actions])
    }
    drawn = layout.movement || layout.jump || layout.buttons.length > 0
  }
  on(scope, 'pointerup', up)
  on(scope, 'pointercancel', up)
  on(scope, 'blur', release)
  on(document, 'visibilitychange', release)

  function setEnabled(active: boolean) {
    if (ended) return
    enabled = active
    if (active && touchDevice && drawn && document.body) apply(append, document.body, [root])
    else {
      release()
      apply(remove, root, [])
    }
  }
  return {
    setEnabled,
    subscribeControls(layout: EngineTouchLayout, next: (event: EngineTouchEvent) => void) {
      if (ended || listener) throw new Error('Os controles desta execução já foram entregues.')
      listener = next
      draw(layout)
      if (enabled) setEnabled(true)
      return () => {
        if (listener === next) listener = null
      }
    },
    dispose() {
      if (ended) return
      try {
        setEnabled(false)
      } finally {
        ended = true
        listener = null
        abort()
        apply(remove, root, [])
      }
    },
  }
}
