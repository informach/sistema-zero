import type { BridgePort } from './endpoint'

// The official bootstrap imports this module before author scripts. A port can arrive later;
// author changes to Function.bind or MessagePort.prototype must not observe that capability.
const apply = Reflect.apply
const bind = Function.prototype.bind
const freeze = Object.freeze
const then = Promise.prototype.then
const setPrototypeOf = Object.setPrototypeOf

/** Private capabilities returned through promises must not inherit an author's then getter. */
export function sealBridgeRecord<T extends object>(record: T): Readonly<T> {
  setPrototypeOf(record, null)
  return freeze(record)
}

export function captureMethod<F extends (...args: never[]) => unknown>(
  method: F,
  receiver: unknown,
): F {
  return apply(bind, method, [receiver])
}

/** A late bridge must not pass through a then-hook installed by author code. */
export function observeBridgePromise<T, Success = T, Failure = never>(
  promise: Promise<T>,
  fulfilled?: ((value: T) => Success | PromiseLike<Success>) | null,
  rejected?: ((reason: unknown) => Failure | PromiseLike<Failure>) | null,
): Promise<Success | Failure> {
  return apply(then, promise, [fulfilled, rejected])
}

/** Capture the real receiving realm's native prototype before starting the author program. */
export function captureNativeBridgePortFactory(prototype: BridgePort) {
  const postMessage = prototype.postMessage,
    addEventListener = prototype.addEventListener,
    removeEventListener = prototype.removeEventListener,
    start = prototype.start,
    close = prototype.close
  return (port: BridgePort): BridgePort =>
    sealBridgeRecord({
      postMessage: captureMethod(postMessage, port),
      addEventListener: captureMethod(addEventListener, port),
      removeEventListener: captureMethod(removeEventListener, port),
      start: captureMethod(start, port),
      close: captureMethod(close, port),
    })
}
