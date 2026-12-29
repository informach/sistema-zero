import { describe, expect, test } from 'bun:test'
import { PensaBoardDocumentSchema, pensaFaiscaSummary } from '@sistemazero/core/pensa'
import {
  comNomeDaHistoria,
  FAISCA_HISTORIAS_PRONTAS,
  nomeDaHistoria,
  passosDaHistoria,
  quadroDaHistoria,
} from './historiasProntas'
import { faiscaSlots } from './model'

describe('as histórias prontas da Faísca', () => {
  for (const historia of FAISCA_HISTORIAS_PRONTAS) {
    test(`${historia.id}: abre na Faísca com os cinco lugares cheios e o nome da história`, () => {
      const doc = PensaBoardDocumentSchema.parse(quadroDaHistoria(historia))
      const view = faiscaSlots(doc)
      expect(view).not.toBeNull()
      expect(pensaFaiscaSummary(doc)?.filled).toHaveLength(5)
      expect(pensaFaiscaSummary(doc)?.quem).toBe(historia.quem)
      expect(pensaFaiscaSummary(doc)?.onde).toBe(historia.onde)
      expect(doc.title).toBe(nomeDaHistoria(historia))
      expect(passosDaHistoria(historia).every((rotulo) => rotulo.length > 0)).toBe(true)
    })
  }

  test('os nomes', () => {
    expect(FAISCA_HISTORIAS_PRONTAS.map(nomeDaHistoria)).toEqual([
      'O sapo na lagoa',
      'O gato na praia',
      'O foguete de noite',
      'O cachorro na floresta',
    ])
  })
})

describe('o nome que acompanha a história', () => {
  test('"Minha ideia" ganha o nome; o nome escrito fica; mudar o Quem muda o automático', () => {
    const historia = FAISCA_HISTORIAS_PRONTAS[0]
    if (!historia) throw new Error('sem história')
    const pronta = quadroDaHistoria(historia)
    const vazia = { ...pronta, title: 'Minha ideia' }
    expect(comNomeDaHistoria(null, vazia).title).toBe('O sapo na lagoa')
    const escrito = { ...pronta, title: 'A aventura do Théo' }
    expect(comNomeDaHistoria(pronta, escrito)).toBe(escrito)
    const outroQuem = quadroDaHistoria({ ...historia, quem: 'gato' })
    expect(comNomeDaHistoria(pronta, { ...outroQuem, title: pronta.title }).title).toBe(
      'O gato na lagoa',
    )
  })
})
