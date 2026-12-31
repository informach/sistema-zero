import type { Resultado } from '../../sistemas/construcao/obra'
import type { Ponto } from '../contratos'
import * as A from '../motor'
import type { Lote } from './casa'
import { type Casa, ehMovel } from './catalogo'

const { abs, min, max } = Math

type Validacao = ReturnType<typeof import('./validar').validacaoDoLote>
type Plano = ReturnType<typeof A.planta>
type Aplicar = (next: Casa | Resultado) => boolean
export function criarComodo(
  temp: Casa,
  l: Lote,
  atual: Plano,
  f: Ponto,
  p: Ponto,
  { conflict, accessible }: Pick<Validacao, 'conflict' | 'accessible'>,
  mutate: Aplicar,
  toast: (msg: string) => void,
) {
  let o = temp.obra
  if (abs(p.x - f.x) < 3 || abs(p.z - f.z) < 3)
    return toast('Deixe pelo menos 3 quadrados de cada lado.')
  const points = [f, { x: p.x, z: f.z }, p, { x: f.x, z: p.z }, f]
  for (let j = 1; j < 5; j++) {
    const a = points[j - 1]!,
      d = points[j]!,
      r = A.esticarParede(o, l, a, d)
    if (!r.ok && r.motivo !== 'nada') return mutate(r)
    if (r.ok) o = r.obra
  }
  if (o === temp.obra) return toast('Esse cômodo já existe.')
  const x0 = min(f.x, p.x),
    x1 = max(f.x, p.x),
    z0 = min(f.z, p.z),
    z1 = max(f.z, p.z),
    x = Math.floor((x0 + x1 - 1) / 2),
    z = Math.floor((z0 + z1 - 1) / 2)
  for (const ar of [
    { x, z: z1, eixo: 'x' },
    { x: x1, z, eixo: 'z' },
    { x: x0, z, eixo: 'z' },
    { x, z: z0, eixo: 'x' },
  ] as const) {
    const r = A.porAbertura(o, l, 'porta', ar)
    if (!r.ok || r.aviso) continue
    const proposal = { ...temp, obra: r.obra },
      plan = A.planta(r.obra, l)
    if (
      proposal.decor.some(
        (d) => conflict(d, proposal, plan, -1, true) && !conflict(d, temp, atual, -1, true),
      )
    )
      continue
    if (accessible(proposal, plan)) {
      if (mutate(proposal)) toast('Cômodo criado com porta.')
      return
    }
  }
  if (mutate({ ...temp, obra: o })) toast('Adicione uma porta para entrar.')
  return
}
export function aplicarNaGrade(
  temp: Casa,
  l: Lote,
  atual: Plano,
  tool: string,
  q: Ponto,
  mutate: Aplicar,
  putDecor: (x: number, z: number) => boolean,
) {
  const c = A.celulaEm(q.x, q.z),
    ar = A.arestaMaisPerto(q.x, q.z),
    o = temp.obra
  if (tool === 'porta' || tool === 'janela-grande') return mutate(A.porAbertura(o, l, tool, ar))
  if (tool === 'tabua' || tool === 'ladrilho' || tool === 'azulejo') {
    const plan = atual,
      j = plan.comodoDe.get(A.chaveDaCelula(c))
    if (j !== undefined && plan.comodos[j]?.quarto) return mutate({ ...temp, baseFloor: tool })
    return mutate(A.trocarPiso(o, l, c, tool))
  }
  if (tool === 'path') return mutate(A.pintarCaminho(o, l, [c], 'pedra'))
  if (tool === 'erase') {
    if (A.aberturaEm(o, ar) !== -1) return mutate(A.tirarAbertura(o, ar, l))
    if (o.caminhos.some((a) => a.x === c.x && a.z === c.z))
      return mutate(A.apagarNaCelula(o, c, []))
    if (A.chavesDosTrechos(o.cercas).has(A.chaveDaAresta(ar))) return mutate(A.apagarCerca(o, [ar]))
    return mutate(A.apagarParede(o, l, [ar]))
  }
  if (ehMovel(tool)) return putDecor(c.x + 0.5, c.z + 0.5)
}
