import { lerLote } from './lote-prancha'

declare const self: Pick<Worker, 'onmessage' | 'postMessage'>
self.onmessage = async (e: MessageEvent<[string, string][]>) => {
  try {
    const lote = await lerLote(e.data)
    self.postMessage(
      lote,
      lote.flatMap((m) => [m.pos.buffer, m.normal.buffer, m.indices.buffer, m.rgb.buffer]),
    )
  } catch (erro) {
    self.postMessage({ erro: erro instanceof Error ? erro.message : 'Malha inválida' })
  }
}
