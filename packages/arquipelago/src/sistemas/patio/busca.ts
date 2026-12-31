import type { Sala } from './planta'
import { chave, type Estado, inicio, type Sentido, sentidos, tentar, venceu } from './regras'

interface Aresta {
  origem: string
  direcao: Sentido
  empurra: boolean
}
export interface Custo {
  passos: number
  empurroes: number
  dica?: Sentido
}
// Busca reversa a partir da saída alcançada após o encaixe. Nunca consulta o gabarito.
export function analisar(r: Sala) {
  const inicial = inicio(r),
    estados = new Map([[chave(inicial), inicial]])
  const entradas = new Map<string, Aresta[]>(),
    custos = new Map<string, Custo>()
  const fila: string[] = []
  for (const [id, e] of estados) {
    if (venceu(r, e) && e.p === r.fim) {
      fila.push(id)
      custos.set(id, { passos: 0, empurroes: 0 })
    }
    for (const direcao of sentidos) {
      const acao = tentar(r, e, direcao)
      if (!acao) continue
      const destino = chave(acao.estado)
      if (!estados.has(destino)) estados.set(destino, acao.estado)
      const lista = entradas.get(destino) ?? []
      lista.push({ origem: id, direcao, empurra: !!acao.peca })
      entradas.set(destino, lista)
    }
  }
  // Relaxar novamente ao encontrar menos empurrões, depois menos passos.
  for (const id of fila) {
    const atual = custos.get(id)!
    for (const a of entradas.get(id) ?? []) {
      const passos = atual.passos + 1,
        empurroes = atual.empurroes + Number(a.empurra)
      const antigo = custos.get(a.origem)
      if (
        antigo &&
        (antigo.empurroes < empurroes ||
          (antigo.empurroes === empurroes && antigo.passos <= passos))
      )
        continue
      custos.set(a.origem, { passos, empurroes, dica: a.direcao })
      fila.push(a.origem)
    }
  }
  return { estados, custos, ...consultar(r, custos) }
}

export function consultar(r: Sala, custos: ReadonlyMap<string, Custo>) {
  const inicial = inicio(r)
  const custo = (e: Estado) => custos.get(chave(e))
  if (!custo(inicial)) throw Error('Não há solução com saída livre')
  return {
    custo,
    viaveis: custos.size,
    jogar(e: Estado, d: Sentido) {
      const a = tentar(r, e, d)
      return a && custo(e) && custo(a.estado) ? a : null
    },
  }
}
export type Busca = ReturnType<typeof consultar>
