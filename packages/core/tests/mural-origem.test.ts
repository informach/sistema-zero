import { describe, expect, test } from 'bun:test'
import {
  normalizarOrigem,
  ORIGEM_QUANTIDADE_MAX,
  OrigemDoPostSchema,
  TIPOS_DE_ORIGEM,
  textoDaOrigem,
} from '../src/mural/origem'

describe('o "De onde veio" do post do Mural', () => {
  test('guarda um item por tipo, na ordem fixa, somando os repetidos', () => {
    expect(
      normalizarOrigem([
        { tipo: 'recorded', quantidade: 1 },
        { tipo: 'pinta', quantidade: 2 },
        { tipo: 'pinta', quantidade: 1 },
      ]),
    ).toEqual([
      { tipo: 'pinta', quantidade: 3 },
      { tipo: 'recorded', quantidade: 1 },
    ])
  })

  test('a lista vazia vale (tudo feito no Estúdio) e o resto vira null', () => {
    expect(normalizarOrigem([])).toEqual([])
    expect(normalizarOrigem(null)).toBeNull()
    expect(normalizarOrigem('pinta')).toBeNull()
    expect(normalizarOrigem([{ tipo: 'outro', quantidade: 1 }])).toBeNull()
    expect(normalizarOrigem([{ tipo: 'pinta', quantidade: 0 }])).toBeNull()
    expect(normalizarOrigem([{ tipo: 'pinta', quantidade: 1.5 }])).toBeNull()
    expect(normalizarOrigem([{ tipo: 'pinta', quantidade: 1, extra: true }])).toBeNull()
  })

  test('a soma para no teto', () => {
    expect(
      normalizarOrigem([
        { tipo: 'upload', quantidade: ORIGEM_QUANTIDADE_MAX },
        { tipo: 'upload', quantidade: 5 },
      ]),
    ).toEqual([{ tipo: 'upload', quantidade: ORIGEM_QUANTIDADE_MAX }])
  })

  test('o esquema recusa mais itens que tipos', () => {
    const todos = TIPOS_DE_ORIGEM.map((tipo) => ({ tipo, quantidade: 1 }))
    expect(OrigemDoPostSchema.safeParse(todos).success).toBe(true)
    expect(OrigemDoPostSchema.safeParse([...todos, todos[0]]).success).toBe(false)
  })

  test('as frases são as do diálogo de publicar do Estúdio', () => {
    expect(
      textoDaOrigem([
        { tipo: 'pinta', quantidade: 2 },
        { tipo: 'recorded', quantidade: 1 },
      ]),
    ).toBe('desenhos meus do Pinta (2); sons que gravei (1)')
    expect(textoDaOrigem([])).toBe('Tudo foi feito aqui no Estúdio.')
  })
})
