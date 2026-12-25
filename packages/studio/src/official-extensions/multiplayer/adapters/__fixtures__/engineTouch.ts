/**
 * A superfície de toque de quem hospeda, sem DOM (MP-36 a MP-38): guarda o desenho que a ponte
 * pediu e deixa o teste apertar e soltar cada controle, como a superfície real faz.
 */
import type {
  EngineTouchControl,
  EngineTouchEvent,
  EngineTouchLayout,
} from '../../engineTouchInput'

interface KeyboardEvents<Listener> {
  addEventListener(type: string, listener: Listener): void
  removeEventListener(type: string, listener: Listener): void
}

export function touchEvents<Listener>(keyboard: KeyboardEvents<Listener>) {
  let listener: ((event: EngineTouchEvent) => void) | null = null
  let layout: EngineTouchLayout | null = null
  let unsubscribed = 0
  const send = (control: EngineTouchControl, pressed: boolean, index = 0) => {
    if (!listener) throw new Error('A ponte não assinou o toque.')
    listener({ control, index, pressed })
  }
  return {
    events: {
      addEventListener: (type: string, next: Listener) => keyboard.addEventListener(type, next),
      removeEventListener: (type: string, next: Listener) =>
        keyboard.removeEventListener(type, next),
      subscribeControls(
        wanted: EngineTouchLayout,
        next: (event: EngineTouchEvent) => void,
      ): () => void {
        layout = wanted
        listener = next
        return () => {
          unsubscribed++
          listener = null
        }
      },
    },
    layout: () => layout,
    unsubscribed: () => unsubscribed,
    press: (control: EngineTouchControl, index = 0) => send(control, true, index),
    release: (control: EngineTouchControl, index = 0) => send(control, false, index),
  }
}
