// Janelas em segundos. Uma troca de qualidade não deve oscilar com o FPS.
export function controleResolucao() {
  let lento = 0,
    rapido = 0
  return (dt: number, atual: number, teto: number) => {
    if (dt <= 0) return atual
    lento = dt > 0.049 ? lento + dt : Math.max(0, lento - dt * 2)
    rapido = dt < 0.023 ? rapido + dt : 0
    if (lento < 2 && rapido < 4) return atual
    const escala = Math.min(teto, Math.max(0.85, atual + (lento >= 2 ? -0.15 : 0.1)))
    lento = rapido = 0
    return escala
  }
}

export const perfisGraficos = [
  { nome: 'Econômico', dpr: 1, movel: 0.95, sombra: 500, detalhe: 0.81, gotas: 12 },
  { nome: 'Equilibrado', dpr: 1.6, movel: 1.25, sombra: 180, detalhe: 1, gotas: 22 },
  { nome: 'Alto', dpr: 2, movel: 1.6, sombra: 85, detalhe: 1.22, gotas: 28 },
] as const

// Os controles não alteram a simulação nem o perfil escolhido. Uma queda
// curta não deve trocar a qualidade e o retorno exige folga sustentada.
function janela(reduzir: number, recuperar: number) {
  let lento = 0
  let rapido = 0
  let nivel = 0
  return (dt: number) => {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 0.25) {
      lento = rapido = 0
      return nivel
    }
    lento = dt > 0.049 ? lento + dt : Math.max(0, lento - 2 * dt)
    rapido = dt < 0.023 ? rapido + dt : 0
    if (lento >= reduzir || rapido >= recuperar) {
      nivel = Math.min(2, Math.max(0, nivel + (lento >= reduzir ? 1 : -1)))
      lento = rapido = 0
    }
    return nivel
  }
}

export function controleVisual(qualidade: number) {
  const base = perfisGraficos[qualidade]
  if (!base) throw new RangeError('Perfil gráfico desconhecido')
  const sombra = janela(1.5, 5)
  const particulas = janela(0.85, 3)
  const escala = controleResolucao()
  const custo = { sombra: Number(base.sombra), gotas: Number(base.gotas) }
  return {
    custo,
    atualizar(dt: number, atual: number, teto: number) {
      const s = sombra(dt)
      const p = particulas(dt)
      custo.sombra = Math.min(900, Math.round(base.sombra * (1 + 0.75 * s)))
      custo.gotas = Math.max(6, Math.round(base.gotas * (1 - 0.25 * p)))
      return dt > 0 && dt <= 0.25 ? escala(dt, atual, teto) : atual
    },
  }
}
