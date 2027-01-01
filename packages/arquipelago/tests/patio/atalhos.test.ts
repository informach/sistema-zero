import { expect, test } from 'bun:test'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import {
  adjacente,
  ativa,
  bloco,
  chave,
  type Estado,
  inicio,
  sentidos,
  solido,
  tentar,
  venceu,
} from '@sistemazero/arquipelago-contracts/patio/regras'

// Adversário mais livre que o avatar: pode transpor qualquer conjunto de blocos
// dentro do setor, sem provar que um salto real tem essa altura ou alcance.
for (const [i, r] of patio.salas.entries()) {
  test(`sala ${r.nivel} • nem saltando os blocos há atalho`, () => {
    const fila = [{ e: inicio(r), n: 0 }],
      vistos = new Set<string>()
    let minimo = Infinity
    for (const { e, n } of fila) {
      if (vistos.has(chave(e))) continue
      const setor = new Set([e.p])
      for (const p of setor)
        for (const d of sentidos) {
          const c = adjacente(r, p, d)
          if (!solido(r, e, c)) setor.add(c)
        }
      for (const p of setor) {
        if (bloco(e, p)) continue
        const livre: Estado = { ...e, p }
        vistos.add(chave(livre))
        for (const d of sentidos) {
          const a = tentar(r, livre, d)
          if (!a?.peca) continue
          const b = a.estado
          const [t1, t2] = r.travas
          if (t2 && ativa(t2, b)) expect(ativa(t1!, b)).toBe(true)
          if (b.s === r.alvo) {
            expect(venceu(r, b)).toBe(true)
            minimo = Math.min(minimo, n + 1)
          } else if (!vistos.has(chave(b))) fila.push({ e: b, n: n + 1 })
        }
      }
    }
    expect(minimo).toBe(patio.referencias[i]!.minPush)
  })
}
