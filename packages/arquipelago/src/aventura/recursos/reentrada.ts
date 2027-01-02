import type { Malha } from './decodificar'
import type { Pacote } from './manifesto'

// Somente vetores de leitura do acervo público verificado. A cena cria seus
// próprios BufferAttributes. Nunca guardar avatar, objetos Three ou perfil.
export class Reentrada {
  private lote?: Map<string, Malha[]>
  private prazo = 0
  private timer?: ReturnType<typeof setTimeout>
  constructor(
    private limite = 32 * 1024 * 1024,
    private janela = 5000,
  ) {}
  private limpar() {
    clearTimeout(this.timer)
    this.lote = undefined
  }
  guardar(lote: Map<string, Malha[]>) {
    this.limpar()
    let bytes = 0
    for (const modelos of lote.values())
      for (const m of modelos) {
        bytes += m.indices.byteLength + m.rgb.byteLength
        for (const q of m.quadros) bytes += q.pos.byteLength + q.normal.byteLength
        if (bytes > this.limite) return
      }
    this.lote = lote
    this.prazo = performance.now() + this.janela
    this.timer = setTimeout(() => this.limpar(), this.janela)
  }
  consumir(pacotes: Pacote[]) {
    const lote = this.lote
    this.limpar()
    if (!lote || performance.now() >= this.prazo) return
    for (const p of pacotes) {
      if (p.setor === 'substituto') continue
      const modelos = lote.get(p.integridade)
      if (modelos?.length !== p.ids.length || modelos.some((m) => !p.ids.includes(m.id))) return
    }
    return lote
  }
}
