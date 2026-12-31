import type { Corrida, Jogador, Passeio, Posicao, Terreno } from '../contratos'
import { progressoTorre, proximaFracao } from '../interacoes'

const DURACAO_PONTE = 6.5
// Roteiros e câmera leem a mesma fase. Somente o passo pode concluir a atividade.
export function faseCapi(corrida: Corrida, tempo: number, reduzir: boolean) {
  const duracao = reduzir ? 0.36 : corrida.pts.length * 0.62
  return Math.min(1, (tempo - corrida.t) / duracao)
}

export function avancarPasseio(p: Passeio, tempo: number, dt: number, reduzir: boolean) {
  if (p.atracao) {
    p.fracaoAnterior = p.fracao
    p.fracao = proximaFracao({ atracao: p.atracao, fracao: p.fracao, lento: p.lento }, dt)
    if (p.fracao === 1) return 'desembarcar'
  } else if (p.type === 'escada' && progressoTorre(tempo - p.t, p.cansado, reduzir) === 1)
    return 'torre'
  return 'continuar'
}

export function atravessar(
  u: Jogador,
  decorrido: number,
  reduzir: boolean,
  inicio: number,
  fim: number,
  terreno: Terreno,
) {
  const fracao = reduzir ? 1 : Math.min(1, decorrido / DURACAO_PONTE)
  u.z = inicio + (fim - inicio) * fracao
  u.y = terreno(0, u.z) + 0.06
  return fracao === 1
}

export function pousou(u: Posicao, alvo: Posicao, noChao: boolean) {
  return noChao && Math.hypot(u.x - alvo.x, u.z - alvo.z) < 1.68 && Math.abs(u.y - alvo.y) < 0.43
}
export function resultadoPista(tempo: number, anterior: number | undefined, contar: boolean) {
  const ms = Math.max(1, Math.min(3600000, Math.round(tempo * 1000)))
  return { ms, recorde: contar ? Math.min(ms, anterior ?? ms) : anterior }
}
