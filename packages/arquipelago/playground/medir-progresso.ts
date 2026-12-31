// Apenas em laboratório. Mesmo formato da chave usada em gravacaoDaAventura.
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const estado = restaurarProgresso({ faixa: 'faisca' }, { ...LOTE_DA_CASA_GRANDE, ocupadas: [] })
function medir() {
  const g = AventuraDasIlhasSchema.parse(estado)
  const cuidados = { fome: 80, higiene: 60, energia: 50, diversao: 90 }
  const tempos: number[] = []
  let bytes = 0
  for (let i = -100; i < 1000; i++) {
    g.pos = [i / 10, 0, 0]
    const inicio = performance.now()
    const texto = JSON.stringify([g, cuidados])
    const ms = performance.now() - inicio
    if (i >= 0) tempos.push(ms)
    if (i === 0) bytes = new TextEncoder().encode(texto).length
  }
  tempos.sort((a, b) => a - b)
  return {
    bytes,
    amostras: tempos.length,
    p50Ms: tempos[499],
    p95Ms: tempos[949],
    p99Ms: tempos[989],
  }
}
const inicial = medir()
for (const casa of estado.houses) {
  const itens = casa.decor.slice()
  casa.decor = Array.from({ length: 120 }, (_, i) => [
    itens[i % itens.length]![0],
    (i % 12) - 6,
    Math.floor(i / 12) - 5,
    i % 4,
  ])
}
estado.mapa = {
  primeiras: structuredClone(estado.houses),
  anteriores: structuredClone(estado.houses),
  paginas: Array.from({ length: 23 }, (_, id) => ({
    id,
    primeira: [0, 1, 2],
    anterior: [1, 2, 0],
    atual: [2, 0, 1],
    rascunho: { pecas: [0, 0, 1], faixa: 'faisca', desvio: false },
  })),
}
console.log(JSON.stringify({ inicial, extenso: medir() }, null, 2))
