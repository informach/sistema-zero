import { expect, test } from 'bun:test'
import {
  AventuraDasIlhasSchema,
  criarSalvamentoInicial,
  SALVAMENTO_MAX_BYTES,
  SalvamentoSchema,
} from '@sistemazero/arquipelago-contracts'
import {
  alvo,
  estrear,
  gravarPagina,
  indicePista,
  inicio,
  locais,
  type Mapa,
  niveis,
  type Pecas,
  valido,
} from '../src/aventura/expedicoes'
import type { Faixa } from '../src/aventura/faixas'
import { ponteAberta } from '../src/aventura/jornada'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const casa = {
  obra: LOTE_DA_CASA_GRANDE.obraInicial,
  roof: 2,
  decor: [
    ['sakura', -10, -2, 0],
    ['bench', -9, 3, 0.22],
  ],
}
const legado = AventuraDasIlhasSchema.parse({
  phase: 2,
  houses: [casa, casa],
  pos: null,
  found: [1, 4],
  pets: [0, 1],
  farm: 0,
  fruit: 0,
  rides: 4,
  dirs: [0, 0],
  mode: '',
  mark: 0,
  signal: false,
  weather: false,
})
for (const faixa of Object.keys(niveis) as Faixa[]) {
  test('as 23 experiências e o desvio são solucionáveis em ' + faixa, () => {
    expect(locais.length).toBe(23)
    for (const [i, l] of locais.entries()) {
      for (const desvio of [false, true]) {
        const alvoAtual = alvo(i, faixa, desvio)
        const p = inicio(i, faixa, desvio)
        expect(indicePista(p, alvoAtual)).not.toBe(-1)
        expect(valido(i, alvoAtual)).toBe(true)
        if (desvio && niveis[faixa] >= 4) expect(alvoAtual).not.toEqual(alvo(i, faixa))
        let tentativas = 0
        for (let j = indicePista(p, alvoAtual); j >= 0; j = indicePista(p, alvoAtual)) {
          if (j !== 0 && j !== 1 && j !== 2) throw Error('fora da grade')
          expect(l.grupos[j].split('|').length).toBe(4)
          p[j] = (p[j] + 1) % 3
          expect(++tentativas).toBeLessThanOrEqual(6)
        }
        expect(p).toEqual(alvoAtual)
      }
    }
  })
}
test('salvamento anterior permanece intacto e um rascunho não libera a ponte', () => {
  const p = { id: 0, rascunho: { faixa: 'inventor', pecas: [1, 2, 0], desvio: false } }
  const comMapa = AventuraDasIlhasSchema.parse({ ...legado, mapa: { paginas: [p] } })
  expect(legado.mapa).toBeUndefined()
  expect(comMapa.houses).toEqual(legado.houses)
  expect(ponteAberta(comMapa)).toBe(false)
  for (const paginas of [
    [p, p],
    [{ ...p, id: 23 }],
    [{ ...p, atual: [3, 0, 0] }],
    [{ ...p, foto: 'x' }],
  ]) {
    expect(AventuraDasIlhasSchema.safeParse({ ...legado, mapa: { paginas } }).success).toBe(false)
  }
})
test('as versões cabem no contrato, não alteram a primeira criação e não duplicam páginas', () => {
  let m: Mapa = {
    paginas: [],
    primeiras: [legado.houses[0], legado.houses[1]],
    anteriores: [legado.houses[0], legado.houses[1]],
  }
  for (const [id, l] of locais.entries()) {
    const primeira = estrear({ id }, l.desejo)
    const outra: Pecas = [0, 1, 2]
    const atual = estrear(estrear(primeira, outra), [1, 1, 1])
    expect(atual.primeira).toEqual(l.desejo)
    expect(atual.anterior).toEqual(outra)
    m = gravarPagina(gravarPagina(m, primeira), {
      ...atual,
      rascunho: { faixa: 'faisca', pecas: [0, 0, 0], desvio: false },
    })
  }
  expect(m.paginas.length).toBe(23)
  const estado = SalvamentoSchema.parse({
    ...criarSalvamentoInicial(new Date()),
    aventura: { ...legado, mapa: m },
  })
  expect(estado.aventura?.mapa).toEqual(m)
  expect(new TextEncoder().encode(JSON.stringify(estado)).byteLength).toBeLessThan(
    SALVAMENTO_MAX_BYTES,
  )
})
