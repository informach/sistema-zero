import { type Progresso, ProgressoPatioSchema } from '@sistemazero/arquipelago-contracts/patio'

import { analisar, type Busca, type Custo, consultar } from './busca'
import { patio, type Sala } from './planta'
import { type Estado, inicio, type Sentido, venceu } from './regras'

export type { Progresso }

export const novo = (): Progresso => ({
  versao: 1,
  descoberto: false,
  concluidos: 0,
  insigniaRecolhida: false,
  usarNaCapa: false,
})
const buscas = new Map<Sala, Busca>()
// Tabela estática do empacotador, nunca fornecida pela tentativa da criança.
declare const __PATIO_V4__: Record<number, [string, Custo][]>
export function grafo(r: Sala) {
  let b = buscas.get(r)
  if (!b) {
    const tabela =
      typeof __PATIO_V4__ !== 'undefined' && r === patio.salas[r.nivel - 1]
        ? __PATIO_V4__[r.nivel]
        : undefined
    b = tabela ? consultar(r, new Map(tabela)) : analisar(r)
    buscas.set(r, b)
  }
  return b
}
export function retomar(raw: unknown): Progresso {
  if (raw === undefined) return novo()
  const p = ProgressoPatioSchema.parse(raw),
    t = p.tentativa
  if (
    (!p.descoberto && (p.concluidos || t)) ||
    (p.insigniaRecolhida && p.concluidos !== 9) ||
    (p.usarNaCapa && !p.insigniaRecolhida)
  )
    throw Error('Progresso incompatível')
  if (t) {
    const r = patio.salas[t.nivel - 1]!
    if (
      t.nivel !== p.concluidos + 1 ||
      t.ancora !== t.estado.p ||
      !grafo(r).custo(t.estado) ||
      venceu(r, t.estado)
    )
      throw Error('Tentativa incompatível')
  }
  return p
}
// Só recebe estados em repouso. A âncora é o apoio livre deixado pelo último movimento.
export function registrar(p: Progresso, r: Sala, e: Estado): Progresso {
  if (
    !p.descoberto ||
    r.nivel !== p.concluidos + 1 ||
    r !== patio.salas[r.nivel - 1] ||
    !grafo(r).custo(e)
  )
    throw Error('Avanço inválido')
  if (venceu(r, e)) return { ...p, concluidos: r.nivel, tentativa: undefined }
  return { ...p, tentativa: { nivel: r.nivel, planta: 4, estado: { ...e }, ancora: e.p } }
}
export function resgatar(p: Progresso): Progresso {
  return p.concluidos === 9 && !p.insigniaRecolhida ? { ...p, insigniaRecolhida: true } : p
}
export function partida(r: Sala, inicial = inicio(r)) {
  const busca = grafo(r)
  if (!busca.custo(inicial)) throw Error('Apoio inválido')
  let estado = inicial
  const historico: Estado[] = []
  return {
    get estado() {
      return estado
    },
    planejar(p: number, d: Sentido) {
      const origem = { ...estado, p }
      const a = busca.jogar(origem, d)
      if (!a?.peca) return null
      const antes = estado
      return {
        peca: a.peca,
        destino: a.estado[a.peca],
        confirmar() {
          if (estado !== antes) return false
          if (historico.length === 64) historico.shift()
          historico.push(origem)
          estado = a.estado
          return true
        },
      }
    },
    desfazer() {
      if (venceu(r, estado) || !historico.length) return false
      estado = { ...historico.pop()! }
      return true
    },
  }
}
