// O renderizador interpola, as regras de colisão e o salvamento só leem a pose física.
export const passo = 1 / 60
const maximo = 5
export function relogio() {
  let saldo = 0,
    anterior = null
  return {
    perdidos: 0,
    tick: 0,
    pausar() {
      saldo = 0
      anterior = null
    },
    quadro(agora) {
      const tempo = anterior === null ? 0 : Math.max(0, (agora - anterior) / 1000)
      anterior = agora
      this.intervalo = tempo
      return Math.min(0.125, tempo)
    },
    avancar(dt, simular) {
      saldo += dt
      const n = Math.floor((saldo + 1e-10) / passo)
      saldo = Math.max(0, saldo - n * passo)
      this.perdidos += Math.max(0, n - maximo)
      for (let i = 0; i < Math.min(maximo, n); i++) {
        this.tick++
        simular(passo)
      }
      return saldo / passo
    },
  }
}
export function poseVisual() {
  const antes = {},
    depois = {},
    vista = {}
  let valida = false
  const copiar = (p, u) => {
    p.x = u.x
    p.y = u.y
    p.z = u.z
    p.angle = u.angle
  }
  function confere(u) {
    return (
      valida && u.x === depois.x && u.y === depois.y && u.z === depois.z && u.angle === depois.angle
    )
  }
  return {
    reset() {
      valida = false
    },
    antes(u) {
      copiar(antes, u)
    },
    depois(u) {
      copiar(depois, u)
      valida = true
    },
    ler(u, t) {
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
// A borda do botão não depende de quantos passos físicos cabem no quadro.
export function controleAnalogico() {
  let a = false,
    e = false
  return {
    x: 0,
    z: 0,
    giro: 0,
    pulo: false,
    acao: false,
    atualizar(pad) {
      const x = pad?.axes[0] || 0,
        y = pad?.axes[1] || 0,
        r = Math.hypot(x, y)
      const escala = r > 0.16 ? Math.min(1, (r - 0.16) / 0.84) / r : 0
      this.x = x * escala
      this.z = y * escala
      const direita = pad?.axes[2] || 0
      this.giro = Math.abs(direita) > 0.18 ? -direita : 0
      const salto = !!pad?.buttons[0]?.pressed,
        usar = !!pad?.buttons[1]?.pressed
      this.pulo = salto && !a
      this.acao = usar && !e
      a = salto
      e = usar
    },
  }
}
