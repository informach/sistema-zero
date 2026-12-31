import { type MetaDeQuadros, orcamentoMs } from '../../engine/orcamento'
import { parametrosDasIlhas } from '../parametros'

// Acima do limite por vários quadros, reduzir. Deixar uma faixa neutra
// para que uma tela de 60 Hz não oscile perto de 16,7 ms.
function limites(meta: MetaDeQuadros) {
  const alvo = orcamentoMs(meta) / 1000
  return { maximo: alvo * 1.1, recuperacao: Math.min(0.023, alvo * 1.03) }
}
// Janelas em segundos. Uma troca de qualidade não deve oscilar com o FPS.
export function controleResolucao(meta: MetaDeQuadros = 30) {
  const { maximo, recuperacao } = limites(meta)
  const { reduzirAposS, recuperarAposS, dprMinimo } = parametrosDasIlhas.qualidade
  let lento = 0,
    rapido = 0
  return (dt: number, atual: number, teto: number) => {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 0.25) {
      lento = rapido = 0
      return atual
    }
    lento = dt > maximo ? lento + dt : Math.max(0, lento - dt * 2)
    rapido = dt < recuperacao ? rapido + dt : 0
    if (lento < reduzirAposS && rapido < recuperarAposS) return atual
    const escala = Math.min(
      teto,
      Math.max(dprMinimo, atual + (lento >= reduzirAposS ? -0.15 : 0.1)),
    )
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
function janela(meta: MetaDeQuadros, reduzir: number, recuperar: number) {
  const { maximo, recuperacao } = limites(meta)
  let lento = 0
  let rapido = 0
  let nivel = 0
  return (dt: number) => {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 0.25) {
      lento = rapido = 0
      return nivel
    }
    lento = dt > maximo ? lento + dt : Math.max(0, lento - 2 * dt)
    rapido = dt < recuperacao ? rapido + dt : 0
    if (lento >= reduzir || rapido >= recuperar) {
      nivel = Math.min(2, Math.max(0, nivel + (lento >= reduzir ? 1 : -1)))
      lento = rapido = 0
    }
    return nivel
  }
}

export function controleVisual(qualidade: number, meta: MetaDeQuadros = 30) {
  const base = perfisGraficos[qualidade]
  if (!base) throw new RangeError('Perfil gráfico desconhecido')
  const sombra = janela(meta, 1.5, 5)
  const particulas = janela(meta, 0.85, 3)
  const escala = controleResolucao(meta)
  const custo = { sombra: Number(base.sombra), gotas: Number(base.gotas) }
  return {
    custo,
    atualizar(dt: number, atual: number, teto: number) {
      const s = sombra(dt)
      const p = particulas(dt)
      custo.sombra = Math.min(900, Math.round(base.sombra * (1 + 0.75 * s)))
      custo.gotas = Math.max(6, Math.round(base.gotas * (1 - 0.25 * p)))
      return escala(dt, atual, teto)
    },
  }
}
