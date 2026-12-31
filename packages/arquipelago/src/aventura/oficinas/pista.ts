import { concluiuPista } from '../autoria'
import type { Pagina, Terreno } from '../contratos'
import { locais } from '../expedicoes'
import { resultadoPista } from '../regras/atividades'
import type { Corrida } from './sessao'
export function ponto(land: Terreno, ativo: Corrida, j: number) {
  const p = ativo.trajeto?.[j]
  if (!p) throw new RangeError('Trecho inexistente')
  const c = locais[ativo.id]!.x
  const x = ativo.chao ? c + 7 + (p.x - c) * 0.45 : p.x
  return { x, z: p.z, y: land(x, p.z) + (ativo.chao ? 0 : p.h) }
}

export function finalizarPista(a: Corrida, p: Pagina, duracao: number, contar: boolean) {
  if (a.passo !== 6) return
  const visitas = (a.visitas ?? p.visitas ?? 0) | (a.chao ? 1 : 2)
  const { ms, recorde } = resultadoPista(duracao, a.recorde ?? p.recorde, contar)
  a.inverterVento = a.id === 4
  const passadas = (a.d.ensaio ?? 0) | (a.chao ? 1 : 2)
  a.d.ensaio = passadas
  a.concluido = concluiuPista(a.n, passadas)
  if (!a.visitante) {
    a.mudou = true
    a.recorde = recorde
    a.visitas = visitas
  }
  a.recado =
    (a.concluido
      ? a.visitante
        ? 'Chegou! Devolva o controle.'
        : 'Chegou! Passe o controle ou estreie.'
      : 'Agora teste a outra rota.') + (contar ? ' Tempo ' + (ms / 1000).toFixed(1) + ' s.' : '')
  a.passo = -1
}
