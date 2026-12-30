import { preparar } from './decodificar'

// O carregador envia um setor por vez. Transferir os buffers sem os copiar.
self.onmessage = async ({ data }) => {
  try {
    await preparar(data, 4, (m) => {
      const transfer = [
        m.rgb.buffer,
        m.indices.buffer,
        ...m.quadros.flatMap((q) => [q.pos.buffer, q.normal.buffer]),
      ]
      self.postMessage(m, { transfer })
    })
    self.postMessage({ fim: true })
  } catch {
    self.postMessage({ falhou: true })
  }
}
