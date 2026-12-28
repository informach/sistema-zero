/**
 * O leitor da colisão do cenário do Molda no editor (MP-36): o mesmo `readMoldaSceneCollision` do
 * serviço de salas, num Worker (`moldaScene.worker.ts`). O motor dos cenários fica fora do pacote do
 * editor: no mesmo grafo, ele levava o descompressor inteiro para os pedaços que abrem o modo Blocos
 * (`initialBundleBudget.test.ts`).
 */
import type { MoldaSceneRead, MoldaSceneReader } from '../moldaScene'

export const readMoldaSceneInWorker: MoldaSceneReader = (assets, sceneId, signal) =>
  new Promise<MoldaSceneRead>((resolve, reject) => {
    signal.throwIfAborted()
    const worker = new Worker(new URL('./moldaScene.worker.ts', import.meta.url), {
      type: 'module',
    })
    const finish = () => {
      signal.removeEventListener('abort', abort)
      worker.terminate()
    }
    const abort = () => {
      finish()
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = (event: MessageEvent<MoldaSceneRead | { failed: string }>) => {
      finish()
      if ('failed' in event.data) reject(new Error(event.data.failed))
      else resolve(event.data)
    }
    worker.onerror = (event) => {
      finish()
      reject(new Error(event.message || 'O leitor do cenário parou.'))
    }
    worker.postMessage({ assets, sceneId })
  })
