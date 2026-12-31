import { type Peca, pecas, type Sala } from './planta'
export const eixos = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] } as const
export type Sentido = keyof typeof eixos
export const sentidos = Object.keys(eixos) as Sentido[]
export type Estado = Readonly<Record<Peca, number> & { p: number; memoria: boolean }>
export const inicio = (r: Sala): Estado => ({ ...r.caixas, p: r.inicio, memoria: false })
export const chave = (e: Estado) => [e.p, e.s, e.a, e.b, +e.memoria].join(',')
type Trava = Sala['travas'][number]
export const ativa = (t: Trava, e: Estado) => (t.peca === 's' ? e.memoria : e[t.peca] === t.placa)
export const venceu = (r: Sala, e: Estado) => e.s === r.alvo && r.travas.every((t) => ativa(t, e))
export function adjacente(r: Sala, c: number, d: Sentido) {
  const [dx, dz] = eixos[d],
    x = (c % r.w) + dx,
    z = Math.floor(c / r.w) + dz
  return x < 0 || x >= r.w || z < 0 || z >= r.h ? -1 : z * r.w + x
}
export const solido = (r: Sala, e: Estado, c: number) =>
  c < 0 || c >= r.w * r.h || r.muros.has(c) || r.travas.some((t) => t.grade === c && !ativa(t, e))
export const bloco = (e: Estado, c: number) => pecas.find((k) => e[k] >= 0 && e[k] === c)
export interface Acao {
  estado: Estado
  peca?: Peca
}
// A malha prova a disponibilidade da face traseira. Ela nunca move a cápsula.
export function tentar(r: Sala, e: Estado, d: Sentido): Acao | null {
  const p = adjacente(r, e.p, d)
  if (solido(r, e, p)) return null
  const k = bloco(e, p)
  if (!k) return { estado: { ...e, p } }
  if (venceu(r, e) || r.travas.some((t) => t.peca === k && k !== 's' && ativa(t, e))) return null
  const destino = adjacente(r, p, d)
  if (solido(r, e, destino) || bloco(e, destino)) return null
  const memoria =
    e.memoria || (k === 's' && r.travas.some((t) => t.peca === k && destino === t.placa))
  return { peca: k, estado: { ...e, p, [k]: destino, memoria } }
}
