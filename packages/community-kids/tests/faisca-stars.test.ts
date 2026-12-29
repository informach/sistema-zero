import { describe, expect, it } from 'bun:test'
import { estrelasAcesas, estrelasDaAula, estrelasDoCurso } from '@/lib/faisca-stars'

describe('estrelas da Faísca', () => {
  it('o curso acende a parte de 3 das aulas concluídas e as 3 ao terminar', () => {
    expect(estrelasDoCurso(0, 1)).toBe(0)
    expect(estrelasDoCurso(1, 1)).toBe(3)
    expect(estrelasDoCurso(1, 3)).toBe(1)
    expect(estrelasDoCurso(2, 3)).toBe(2)
    expect(estrelasDoCurso(3, 6)).toBe(1)
    expect(estrelasDoCurso(5, 6)).toBe(2)
  })

  it('curso sem aulas ou com dado inválido não acende estrela', () => {
    expect(estrelasDoCurso(0, 0)).toBe(0)
    expect(estrelasDoCurso(Number.NaN, 3)).toBe(0)
    expect(estrelasDoCurso(-1, 3)).toBe(0)
  })

  it('a aula acende uma estrela por fato confirmado', () => {
    const base = { primeiraParteConcluida: false, objetivoCumprido: false, aulaConcluida: false }
    expect(estrelasDaAula(base)).toBe(0)
    expect(estrelasDaAula({ ...base, primeiraParteConcluida: true })).toBe(1)
    expect(estrelasDaAula({ ...base, primeiraParteConcluida: true, objetivoCumprido: true })).toBe(
      2,
    )
    expect(estrelasDaAula({ ...base, aulaConcluida: true })).toBe(3)
  })

  it('o total soma os cursos', () => {
    expect(
      estrelasAcesas([
        { concluidas: 1, total: 1 },
        { concluidas: 1, total: 3 },
        { concluidas: 0, total: 2 },
      ]),
    ).toBe(4)
  })
})
