import { type Lote, lerLote } from './lote-prancha'

// Um leitor por sessão. Trocar de área durante a leitura cancela também a
// descompressão e impede que uma resposta antiga preencha o cache da nova área.
export class LeitorDaPrancha {
  private worker?: Worker
  private cancelar?: () => void
  private local = false
  constructor(
    private criar = () =>
      new Worker(new URL('./prancha.worker.ts', import.meta.url), { type: 'module' }),
  ) {}
  async ler(entradas: [string, string][], sinal: AbortSignal): Promise<Lote> {
    sinal.throwIfAborted()
    this.cancelar?.()
    if (this.local) return lerLote(entradas)
    try {
      this.worker ??= this.criar()
    } catch {
      this.local = true
      return lerLote(entradas)
    }
    const w = this.worker
    return new Promise((resolve, reject) => {
      const limpar = () => {
        sinal.removeEventListener('abort', cancelar)
        this.cancelar = undefined
        w.onmessage = w.onerror = w.onmessageerror = null
      }
      const parar = () => {
        limpar()
        w.terminate()
        this.worker = undefined
      }
      const cancelar = () => {
        parar()
        reject(sinal.reason ?? new DOMException('Leitura cancelada', 'AbortError'))
      }
      const alternativa = () => {
        parar()
        this.local = true
        resolve(lerLote(entradas))
      }
      this.cancelar = cancelar
      sinal.addEventListener('abort', cancelar, { once: true })
      w.onerror = (e) => {
        e.preventDefault()
        alternativa()
      }
      w.onmessageerror = alternativa
      w.onmessage = ({ data }: MessageEvent<Lote | { erro: string }>) => {
        limpar()
        if ('erro' in data) reject(new Error(data.erro))
        else resolve(data)
      }
      try {
        w.postMessage(entradas)
      } catch {
        alternativa()
      }
    })
  }
  liberar() {
    this.cancelar?.()
    this.worker?.terminate()
    this.worker = undefined
  }
}
