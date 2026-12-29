import type { Game2dControl, Game2dControlEvent } from '../adapters/game2dRuntimeBridge'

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
const controls: readonly Game2dControl[] = ['left', 'right', 'up', 'down', 'primary', 'secondary']

/** Execution-owned presentation. Only bounded control intents leave this surface. */
export function createGame2dTouchControls(
  scope: Window,
  layout: { movement: unknown; buttons: readonly string[] },
) {
  const document = scope.document
  const touchDevice =
    scope.navigator.maxTouchPoints > 0 || scope.matchMedia('(pointer: coarse)').matches
  const controller = new AbortController()
  const abort = controller.abort.bind(controller)
  const create = document.createElement.bind(document)
  const root = create('div')
  const buttons: Partial<Record<Game2dControl, HTMLButtonElement>> = Object.create(null)
  const pointers: Record<string, Game2dControl | undefined> = Object.create(null)
  const held: Partial<Record<Game2dControl, number>> = Object.create(null)
  let pointerCount = 0,
    enabled = false,
    ended = false
  let listener: ((event: Game2dControlEvent) => void) | null = null
  const attr = (element: Element, name: string, value: string) =>
    apply(attribute, element, [name, value])
  const on = (target: EventTarget, type: string, handler: EventListener) =>
    apply(listen, target, [type, handler, { signal: controller.signal }])
  root.style.cssText =
    'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483646;display:flex;justify-content:space-between;align-items:end;gap:12px;pointer-events:none;'
  attr(root, 'role', 'group')
  attr(root, 'aria-label', 'Controles do jogador')

  function emit(control: Game2dControl, pressed: boolean) {
    const node = buttons[control]
    if (node) attr(node, 'aria-pressed', String(pressed))
    listener?.({ control, pressed })
  }
  function release() {
    for (const id in pointers) delete pointers[id]
    pointerCount = 0
    for (const control of controls) {
      if (held[control]) {
        held[control] = 0
        emit(control, false)
      }
    }
  }
  function up(event: Event) {
    if (!(event instanceof PointerInput)) return
    const id = String(event.pointerId)
    const control = pointers[id]
    if (!control) return
    delete pointers[id]
    pointerCount--
    held[control] = Math.max(0, (held[control] ?? 0) - 1)
    if (held[control] === 0) emit(control, false)
  }
  function button(
    parent: HTMLElement,
    control: Game2dControl,
    text: string,
    label: string,
    area?: string,
  ) {
    const node = create('button')
    node.type = 'button'
    node.textContent = text
    node.style.cssText =
      'width:48px;height:48px;min-width:48px;min-height:48px;padding:0;border:2px solid var(--sz-blue-deep,#0a2a7a);border-radius:14px;background:var(--sz-action,#1b5cf3);color:var(--sz-on-action,#fff);font:800 20px Nunito,ui-rounded,system-ui,sans-serif;box-shadow:0 3px 0 var(--sz-blue-deep,#0a2a7a);outline-offset:3px;touch-action:none;user-select:none;pointer-events:auto;'
    if (area) node.style.gridArea = area
    attr(node, 'aria-label', label)
    attr(node, 'aria-pressed', 'false')
    buttons[control] = node
    on(node, 'pointerdown', (event) => {
      if (!enabled || ended || pointerCount >= 8 || !(event instanceof PointerInput)) return
      const pointer = event
      const id = String(pointer.pointerId)
      if (pointers[id]) return
      apply(prevent, event, [])
      apply(capture, node, [pointer.pointerId])
      pointers[id] = control
      pointerCount++
      held[control] = (held[control] ?? 0) + 1
      if (held[control] === 1) emit(control, true)
    })
    on(node, 'lostpointercapture', up)
    on(node, 'keydown', (event) => {
      if (!(event instanceof KeyboardInput)) return
      const key = event.key
      if (key === ' ' || key === 'Enter') apply(stop, event, [])
    })
    // Native keyboard/assistive activation. Pointer clicks already emitted their pair.
    on(node, 'click', (event) => {
      if (
        enabled &&
        !ended &&
        !held[control] &&
        event instanceof MouseInput &&
        event.detail === 0
      ) {
        emit(control, true)
        emit(control, false)
      }
    })
    apply(append, parent, [node])
  }
  if (layout.movement) {
    const pad = create('div')
    pad.style.cssText = 'display:grid;grid-template:48px 48px / 48px 48px 48px;gap:6px;'
    attr(pad, 'role', 'group')
    attr(pad, 'aria-label', 'Direcional')
    button(pad, 'up', '↑', 'Mover para cima', '1 / 2')
    button(pad, 'left', '←', 'Mover para a esquerda', '2 / 1')
    button(pad, 'down', '↓', 'Mover para baixo', '2 / 2')
    button(pad, 'right', '→', 'Mover para a direita', '2 / 3')
    apply(append, root, [pad])
  }
  if (layout.buttons.length) {
    const actions = create('div')
    actions.style.cssText = 'display:flex;gap:8px;'
    button(actions, 'primary', 'A', 'Ação A')
    if (layout.buttons.length > 1) button(actions, 'secondary', 'B', 'Ação B')
    apply(append, root, [actions])
  }
  on(scope, 'pointerup', up)
  on(scope, 'pointercancel', up)
  on(scope, 'blur', release)
  on(document, 'visibilitychange', release)

  function setEnabled(active: boolean) {
    if (ended) return
    enabled = active
    if (active && touchDevice && (layout.movement || layout.buttons.length) && document.body)
      apply(append, document.body, [root])
    else {
      release()
      apply(remove, root, [])
    }
  }
  return {
    setEnabled,
    subscribeControls(next: (event: Game2dControlEvent) => void) {
      if (ended || listener) throw new Error('Os controles desta execução já foram entregues.')
      listener = next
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
