import type { Ponto } from '../contratos'
import { tracks } from '../ilhas/geografia'
import { ramalDoRecanto, recuo } from '../recanto/planta'

const dist = (p: Ponto, q: Ponto) => Math.hypot(p.x - q.x, p.z - q.z)
type No = Ponto & { vizinhos: Set<No> }
// Os mesmos eixos de estrada da malha em metros. Partilhar os cruzamentos e
// amostrar segmentos longos para quem volta à estrada a meio do caminho.
export function estradas(ramal?: readonly (readonly [number, number])[]) {
  const nos = new Map<string, No>()
  function inserir(x: number, z: number) {
    const k = x + ',' + z
    let no = nos.get(k)
    if (!no) {
      no = { x, z, vizinhos: new Set() }
      nos.set(k, no)
    }
    return no
  }
  function trecho(a: No, b: No) {
    let ultimo = a
    const n = Math.ceil(dist(a, b) / 7)
    for (let j = 1; j <= n; j++) {
      const p = j === n ? b : inserir(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n)
      ultimo.vizinhos.add(p)
      p.vizinhos.add(ultimo)
      ultimo = p
    }
  }
  for (const [i, trilhas] of tracks.entries()) {
    for (const pontos of trilhas) {
      let ultimo: No | undefined
      for (const [x, z] of pontos) {
        const p = inserir(x, z - 700 * i)
        if (ultimo?.x === -151 && ultimo.z === -119 && x === -178 && z === -19) {
          const norte = inserir(...ramalDoRecanto.pontos[0])
          const sul = inserir(...ramalDoRecanto.pontos[6])
          trecho(ultimo, norte)
          trecho(norte, sul)
          trecho(sul, p)
        } else if (ultimo) trecho(ultimo, p)
        ultimo = p
      }
    }
  }
  if (ramal) {
    let ultimo = inserir(-92, -76)
    for (const [x, z] of ramal) {
      const p = inserir(x, z)
      trecho(ultimo, p)
      ultimo = p
    }
  }
  for (const { pontos } of [ramalDoRecanto, recuo]) {
    for (let j = 1; j < pontos.length; j++) {
      const [ax, az] = pontos[j - 1]!
      const [bx, bz] = pontos[j]!
      trecho(inserir(ax, az), inserir(bx, bz))
    }
  }
  trecho(inserir(0, -205), inserir(0, -437))
  const pontos = [...nos.values()]
  function perto(p: Ponto) {
    let maisProximo = pontos[0]!
    let menorDistancia = Infinity
    for (const no of pontos) {
      const dx = no.x - p.x
      const dz = no.z - p.z
      const quadrado = dx * dx + dz * dz
      if (quadrado <= menorDistancia) {
        menorDistancia = quadrado
        maisProximo = no
      }
    }
    return maisProximo
  }
  // Uma árvore por destino. A posição da criança não participa do cálculo.
  return (destino: Ponto) => {
    const fim = perto(destino),
      custos = new Map<No, number>([[fim, 0]]),
      proximo = new Map<No, No>()
    const fila = new Set([fim])
    while (fila.size) {
      let atual = fim,
        menor = Infinity
      for (const p of fila) {
        const custo = custos.get(p)!
        if (custo < menor) {
          atual = p
          menor = custo
        }
      }
      fila.delete(atual)
      for (const p of atual.vizinhos) {
        const custo = menor + dist(atual, p)
        if (custo >= (custos.get(p) ?? Infinity)) continue
        custos.set(p, custo)
        proximo.set(p, atual)
        fila.add(p)
      }
    }
    return (u: Ponto) => {
      if (dist(u, destino) < 15) return destino
      let p = perto(u)
      while (dist(u, p) < 10) {
        const seguinte = proximo.get(p)
        if (!seguinte) return destino
        p = seguinte
      }
      return p === fim || !custos.has(p) ? destino : p
    }
  }
}
