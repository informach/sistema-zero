import { describe, expect, test } from 'bun:test'
import { faiscaStarterBoard } from '../faiscaStarterBoard'
import { faiscaCapa, faiscaPrecisaDeCapa } from './capa'
import { FAISCA_HISTORIAS_PRONTAS, quadroDaHistoria } from './historiasProntas'
import { faiscaSlots, setFaiscaItem } from './model'

describe('a capa da ideia feita no aparelho (19/12/2026)', () => {
  test('só quando o Quem ou o Onde é desenho', () => {
    const historia = FAISCA_HISTORIAS_PRONTAS[0]
    if (!historia) throw Error('sem histórias')
    const comFiguras = quadroDaHistoria(historia)
    expect(faiscaPrecisaDeCapa(comFiguras)).toBe(false)
    expect(faiscaPrecisaDeCapa(faiscaStarterBoard())).toBe(false)
    const slots = faiscaSlots(comFiguras)
    if (!slots) throw Error('sem lugares')
    const { doc: comDesenho } = setFaiscaItem(comFiguras, slots, 'quem', {
      strokes: [
        [
          { x: 0, y: 0 },
          { x: 40, y: 30 },
        ],
      ],
    })
    expect(faiscaPrecisaDeCapa(comDesenho)).toBe(true)
  })

  test('sem canvas (como aqui), nenhuma capa e nunca lança', async () => {
    const historia = FAISCA_HISTORIAS_PRONTAS[0]
    if (!historia) throw Error('sem histórias')
    const base = quadroDaHistoria(historia)
    const slots = faiscaSlots(base)
    if (!slots) throw Error('sem lugares')
    const { doc } = setFaiscaItem(base, slots, 'onde', {
      image: 'data:image/png;base64,AAAA',
      source: 'p1',
    })
    expect(await faiscaCapa(doc)).toBe(null)
  })
})
