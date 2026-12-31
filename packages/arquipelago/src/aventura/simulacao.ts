import { PASSO_SEGUNDOS } from '../engine/tempo'
import { parametrosDasIlhas } from './parametros'
// O renderizador interpola, as regras de colisão e o salvamento só leem a pose física.
export const passo = PASSO_SEGUNDOS
const { maximoDePassos: maximo, intervaloMaximoS } = parametrosDasIlhas.relogio
export function relogio() {
  let epoca = 0
  let saldo = 0,
    anterior: number | null = null
  return {
    get geracao() {
      return epoca
    },
    pausas: 0,
    perdidos: 0,
    segundosCortados: 0,
    tick: 0,
    pausar() {
      if (anterior !== null || saldo > 0) this.pausas++
      epoca++
      saldo = 0
      anterior = null
    },
    intervalo: 0,
    quadro(agora: number) {
      const tempo = anterior === null ? 0 : Math.max(0, (agora - anterior) / 1000)
      anterior = agora
      this.intervalo = tempo
      const aceito = Math.min(intervaloMaximoS, tempo)
      this.segundosCortados += tempo - aceito
      return aceito
    },
    avancar(dt: number, simular: (dt: number) => void, preparar?: () => void) {
      saldo += dt
      const n = Math.floor((saldo + 1e-10) / passo)
      saldo = Math.max(0, saldo - n * passo)
      const geracao = epoca
      // Uma ação pode abrir um diálogo ou teleportar. Só contar um passo
      // quando ele realmente começar, depois de validar a geração.
      for (let i = 0; i < Math.min(maximo, n); i++) {
        preparar?.()
        if (geracao !== epoca) return 0
        this.tick++
        simular(passo)
        if (geracao !== epoca) return 0
      }
      this.perdidos += Math.max(0, n - maximo)
      return saldo / passo
    },
  }
}
export interface Pose {
  x: number
  y: number
  z: number
  angle: number
}
const origem = (): Pose => ({ x: 0, y: 0, z: 0, angle: 0 })
export function poseVisual() {
  const antes = origem(),
    depois = origem(),
    vista = origem()
  let valida = false
  const copiar = (p: Pose, u: Pose) => {
    p.x = u.x
    p.y = u.y
    p.z = u.z
    p.angle = u.angle
  }
  function confere(u: Pose) {
    return (
      valida && u.x === depois.x && u.y === depois.y && u.z === depois.z && u.angle === depois.angle
    )
  }
  return {
    reset() {
      valida = false
    },
    antes(u: Pose) {
      copiar(antes, u)
    },
    depois(u: Pose) {
      copiar(depois, u)
      valida = true
    },
    ler(u: Pose, t: number) {
      if (!confere(u) || Math.hypot(u.x - antes.x, u.z - antes.z, u.y - antes.y) > 1) return u
      vista.x = antes.x + (u.x - antes.x) * t
      vista.y = antes.y + (u.y - antes.y) * t
      vista.z = antes.z + (u.z - antes.z) * t
      const a = u.angle - antes.angle
      vista.angle = antes.angle + Math.atan2(Math.sin(a), Math.cos(a)) * t
      return vista
    },
  }
}
export interface AmostraDeControle {
  axes: readonly number[]
  buttons: readonly { pressed: boolean }[]
}
// A borda do botão não depende de quantos passos físicos cabem no quadro.
export function controleAnalogico() {
  let giroPronto = false
  let a = false,
    e = false
  return {
    x: 0,
    z: 0,
    giro: 0,
    pulo: false,
    acao: false,
    suspenderGiro() {
      giroPronto = false
      this.giro = 0
    },
    atualizar(pad?: AmostraDeControle | null) {
      const x = pad?.axes[0] || 0,
        y = pad?.axes[1] || 0,
        r = Math.hypot(x, y)
      const escala = r > 0.16 ? Math.min(1, (r - 0.16) / 0.84) / r : 0
      this.x = x * escala
      this.z = y * escala
      // Um eixo já inclinado ao conectar ou retomar não inicia uma órbita.
      // Alguns controles também expõem um gatilho em repouso como eixo 2.
      const direita = pad?.axes[2]
      if (direita === undefined || !Number.isFinite(direita) || Math.abs(direita) > 1)
        this.suspenderGiro()
      else {
        if (Math.abs(direita) <= 0.18) giroPronto = true
        const limiar = this.giro ? 0.18 : 0.25
        this.giro = giroPronto && Math.abs(direita) > limiar ? -direita : 0
      }
      const salto = !!pad?.buttons[0]?.pressed,
        usar = !!pad?.buttons[1]?.pressed
      this.pulo = salto && !a
      this.acao = usar && !e
      a = salto
      e = usar
    },
  }
}
