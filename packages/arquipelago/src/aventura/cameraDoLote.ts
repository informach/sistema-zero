export type Ponto = { x: number; z: number }
const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const planta = (tipo: string) =>
  ['sakura', 'orchard', 'bush', 'flowers', 'pot'].includes(tipo)

// A grade começa dois quadrados atrás do centro do lote. A borda livre inclui a copa,
// mesmo quando o pivô da árvore está fora da área da casa.
export function invadeLote(
  x: number,
  z: number,
  largura: number,
  fundo: number,
  angulo: number,
  folga = 0,
) {
  const c = Math.abs(Math.cos(angulo)),
    s = Math.abs(Math.sin(angulo))
  return (
    Math.abs(x) < 16 + (largura * c + fundo * s) / 2 + folga &&
    Math.abs(z + 2) < 14 + (largura * s + fundo * c) / 2 + folga
  )
}
export function cameraDoLote() {
  let giro = 0,
    altura = 60,
    zoom = 1,
    x = 0,
    z = 0,
    escala = 1
  const dedos = new Map<number, Ponto>()
  let arrastou = false,
    orbita = false
  const seno = () => Math.sin((altura * Math.PI) / 180)
  function mover(dx: number, dy: number) {
    const u = dx / escala,
      v = dy / escala / seno()
    x = limitar(x - u * Math.cos(giro) - v * Math.sin(giro), -16, 16)
    z = limitar(z + u * Math.sin(giro) - v * Math.cos(giro), -14, 14)
  }
  function girar(dx: number, dy: number) {
    giro += dx
    altura = limitar(altura + dy, 26, 89.999)
  }
  function aproximar(f: number) {
    zoom = limitar(zoom * f, 0.75, 5)
  }
  function acao(k: string) {
    switch (k) {
      case 'inicio':
      case 'cima':
      case '0':
        x = z = giro = 0
        altura = k === 'cima' ? 89.999 : 60
        zoom = 1
        break
      case 'q':
        girar(-Math.PI / 4, 0)
        break
      case 'e':
        girar(Math.PI / 4, 0)
        break
      case 'subir':
        girar(0, 15)
        break
      case 'baixar':
        girar(0, -15)
        break
      case 'arrowup':
        mover(0, 36)
        break
      case 'arrowdown':
        mover(0, -36)
        break
      case 'arrowleft':
        mover(36, 0)
        break
      case 'arrowright':
        mover(-36, 0)
        break
      case 'plus':
      case '=':
      case '+':
        aproximar(1.25)
        break
      case 'minus':
      case '-':
        aproximar(0.8)
        break
      case 'girar':
        orbita = true
        break
      case 'mover':
        orbita = false
        break
      default:
        return false
    }
    return true
  }
  function distancia() {
    const [a, b] = [...dedos.values()]
    if (!a || !b) return 0
    return Math.hypot(a.x - b.x, a.z - b.z)
  }
  return {
    acao,
    aproximar,
    get girando() {
      return orbita
    },
    get tocando() {
      return dedos.size > 0
    },
    ajustar(w: number, h: number) {
      const c = Math.abs(Math.cos(giro)),
        s = Math.abs(Math.sin(giro)),
        cos = Math.cos((altura * Math.PI) / 180)
      escala = Math.max(
        0.1,
        Math.min((w - 12) / (34 * c + 30 * s), (h - 10) / ((30 * c + 34 * s) * seno() + 10 * cos)) *
          zoom,
      )
      return {
        x,
        z,
        escala,
        dx: 80 * Math.sin(giro) * cos,
        dz: 80 * Math.cos(giro) * cos,
        dy: 80 * seno(),
        giro,
        altura,
        zoom,
      }
    },
    iniciar(id: number, x: number, z: number) {
      arrastou = dedos.size > 0
      dedos.set(id, { x, z })
    },
    arrastar(id: number, x: number, z: number, shift = false) {
      const anterior = dedos.get(id)
      if (!anterior) return
      const dx = x - anterior.x,
        dz = z - anterior.z
      if (!arrastou && Math.hypot(dx, dz) < 5) return
      arrastou = true
      const d = dedos.size === 2 ? distancia() : 0
      dedos.set(id, { x, z })
      if (dedos.size === 2) {
        if (d > 2) aproximar(distancia() / d)
        mover(dx / 2, dz / 2)
      } else if (dedos.size === 1) {
        if (orbita || shift) girar(-dx * 0.011, dz * 0.3)
        else mover(dx, dz)
      }
    },
    soltar(id: number) {
      return dedos.delete(id) && !arrastou && dedos.size === 0
    },
    cancelar() {
      dedos.clear()
      arrastou = true
    },
  }
}
