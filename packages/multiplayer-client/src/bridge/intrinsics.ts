import type { BridgePort } from './endpoint'

// The official bootstrap imports this module before author scripts. A port can arrive later;
// author changes to Function.bind or MessagePort.prototype must not observe that capability.
const apply = Reflect.apply
const bind = Function.prototype.bind
const freeze = Object.freeze

export function captureMethod<F extends (...args: never[]) => unknown>(
  method: F,
  receiver: unknown,
): F {
  return apply(bind, method, [receiver])
}

/** Capture the real receiving realm's native prototype before starting the author program. */
export function captureNativeBridgePortFactory(prototype: BridgePort) {
  const postMessage = prototype.postMessage,
    addEventListener = prototype.addEventListener,
    removeEventListener = prototype.removeEventListener,
    start = prototype.start,
    close = prototype.close
  return (port: BridgePort): BridgePort =>
    freeze({
      postMessage: captureMethod(postMessage, port),
      addEventListener: captureMethod(addEventListener, port),
      removeEventListener: captureMethod(removeEventListener, port),
      start: captureMethod(start, port),
      close: captureMethod(close, port),
    })
}
