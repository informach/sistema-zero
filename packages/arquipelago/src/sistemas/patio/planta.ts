import {
  type Peca,
  PlantaPatioSchema,
  pecas,
  type Retangulo,
  type Vao,
} from '@sistemazero/arquipelago-contracts/patio'
import dados from './planta-v4.json'

export { type Peca, pecas }

type Par = [number, number]
function soleira([x, y, w, h]: Retangulo, [a, b, d]: Vao, [i, j]: Par) {
  const u = a - x,
    v = b - y
  return d
    ? (u === 0 || u === w) && j + 0.5 === v && i === (u ? w - 1 : 0)
    : (v === 0 || v === h) && i + 0.5 === u && j === (v ? h - 1 : 0)
}
export function lerPlanta(raw: unknown) {
  const p = PlantaPatioSchema.parse(raw)
  let entrada = p.entrada,
    area = 0
  const terreno = new Set<string>()
  const salas = p.salas.map((r, i) => {
    const [x, y, w, h] = r.p
    const falha = () => {
      throw Error(`Planta incompatível na sala ${i + 1}`)
    }
    if (w * h <= area || !soleira(r.p, entrada, r.start) || !soleira(r.p, r.out, r.exit)) falha()
    area = w * h
    const portas = { entrada, saida: r.out }
    entrada = r.out
    for (let u = x; u < x + w; u++)
      for (let v = y; v < y + h; v++) {
        const id = `${u},${v}`
        if (terreno.has(id)) falha()
        terreno.add(id)
      }
    const ocupadas = new Set<number>()
    function indice([a, b]: Par) {
      const c = a + b * w
      if (a >= w || b >= h || ocupadas.has(c)) falha()
      ocupadas.add(c)
      return c
    }
    const inicio = indice(r.start),
      fim = indice(r.exit),
      alvo = indice(r.f)
    const caixas = { s: indice(r.s), a: r.a ? indice(r.a) : -1, b: r.b ? indice(r.b) : -1 }
    const muros = new Set(r.walls.map(indice))
    const travas = r.pads.map(([a, b, k], n) => {
      const g = r.gates[n]
      if (!g || caixas[k] < 0) throw Error('Placa sem mecanismo')
      return { peca: k, placa: indice([a, b]), grade: indice([g[0], g[1]]), vertical: !!g[2] }
    })
    const esperadas = ['', '', '', 's', 's', 'a', 'a', 'ab', 'ab'][i]
    if (
      travas.map((t) => t.peca).join('') !== esperadas ||
      r.gates.length !== travas.length ||
      caixas.a >= 0 !== !!esperadas?.includes('a') ||
      caixas.b >= 0 !== !!esperadas?.includes('b')
    )
      falha()
    return {
      nivel: i + 1,
      nome: r.n,
      texto: r.desc,
      w,
      h,
      inicio,
      fim,
      alvo,
      caixas,
      muros,
      travas,
      portas,
      x,
      y,
    }
  })
  return { ...p, salas, referencias: p.salas }
}
export const patio = lerPlanta(dados)
export type Sala = (typeof patio.salas)[number]
