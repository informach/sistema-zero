import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { desenho, falhaPista, percurso } from '../src/aventura/autoria'
import { caderno, dupla, marcas } from '../src/aventura/bilhetes'
import { passoSolar } from '../src/aventura/caminhoDoSol'
import { cuidar, folego, lanche, motivos } from '../src/aventura/cuidados'
import { gravarPagina, niveis } from '../src/aventura/expedicoes'
import { ajuste } from '../src/aventura/percursoLivre'

test('O descanso e a comida recuperam até com os três cuidados zerados', () => {
  const zero = { fome: 0, energia: 0, diversao: 0 }
  expect(cuidar(zero, 5, 'deitar').energia).toBeGreaterThan(cuidar(zero, 5, 'sentar').energia)
  expect(cuidar(zero, 61, 'deitar')).toEqual({ ...zero, energia: 100 })
  expect(cuidar(zero, 15, 'brincar').diversao).toBeGreaterThan(20)
  expect(lanche(zero).fome).toBeGreaterThan(20)
  expect(lanche(zero, true).fome).toBeGreaterThan(lanche(zero).fome)
  expect(cuidar(zero, 600, null, true, false)).toEqual(zero)
  expect(motivos({ energia: 21, fome: 21, diversao: 21 })).toBe('')
  expect(motivos(zero)).toContain('Mau humor')
})
test('Energia baixa limita somente as corridas longas, sem guardar a pausa no perfil', () => {
  const inicio = { esforco: 0, pausa: 0 },
    n = { energia: 20 }
  const cinco = folego(n, inicio, 5, true)
  expect(cinco.pausa).toBe(0)
  expect(folego(n, cinco, 0.1, false)).toEqual(inicio)
  const limite = folego(n, cinco, 1, true)
  expect(limite.pausa).toBe(3)
  expect(folego(n, limite, 3, false)).toEqual(inicio)
  expect(folego({ energia: 21 }, limite, 0.01, true)).toEqual(inicio)
})
test('Quatro pontos na sequência do teatro, mesmo após reabrir o livro', () => {
  expect([1, 1, 3, 4].map((etapa, i) => passoSolar({ etapa, achados: (1 << i) - 1 }))).toEqual([
    0, 1, 2, 3,
  ])
})
test('Os bilhetes são preservados ao alterar outra página e cada par une duas ilhas', () => {
  const mapa = AventuraDasIlhasSchema.shape.mapa
  for (let i = 0; i < 3; i++) {
    const mask = 9 << i
    expect(dupla(1 << i, i)).toBe(false)
    expect(dupla(mask, i + 3)).toBe(true)
    expect(dupla(mask, (i + 1) % 3)).toBe(false)
    expect(mapa.parse(gravarPagina({ paginas: [], bilhetes: mask }, { id: 2 })).bilhetes).toBe(mask)
  }
  expect(mapa.safeParse({ paginas: [], bilhetes: 64 }).success).toBe(false)
  for (const f of Object.keys(niveis))
    for (const m of marcas) expect(caderno(63, f)).toContain(m[6])
})
test('O editor preserva os encaixes vizinhos e recusa o degrau alto', () => {
  for (const id of [4, 21]) {
    const d = desenho(id, 'faisca')
    const original = percurso(id, d)
    for (let i = 0; i < 7; i++)
      for (const chave of ['nivel', 'passo']) {
        for (let vez = 0; vez < 3; vez++) {
          const a = ajuste(d, chave, i)
          expect(a.i).toBe(vez)
          d[a.chave] = a.proximo
          for (let j = 0; j < 7; j++) if (i !== j) expect(ajuste(d, chave, j).i).toBe(0)
        }
      }
    expect(percurso(id, d)).toEqual(original)
    expect(falhaPista(id, { ...d, nivelA: 6 })).toBe(1)
  }
})
