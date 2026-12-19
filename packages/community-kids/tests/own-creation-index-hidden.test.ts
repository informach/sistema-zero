import { describe, expect, test } from 'bun:test'
import {
  limitWithHidden,
  OWN_CREATION_INDEX_MAX_LIMIT,
  withoutHiddenCreations,
} from '../src/lib/own-creation-index'

const page = (ids: string[], extra: Record<string, unknown> = {}) => ({
  status: 200,
  body: { items: ids.map((itemId) => ({ itemId, name: itemId })), nextCursor: 'c1', ...extra },
})

describe('os jogos tirados da galeria somem do índice da conta', () => {
  test('tira só os escondidos e guarda o resto da página', () => {
    const reply = withoutHiddenCreations(page(['a', 'b', 'c']), new Set(['b']))
    expect(reply.status).toBe(200)
    expect(reply.body).toEqual({
      items: [
        { itemId: 'a', name: 'a' },
        { itemId: 'c', name: 'c' },
      ],
      nextCursor: 'c1',
    })
  })

  test('sem escondidos, ou sem nenhum na página, devolve a mesma resposta', () => {
    const reply = page(['a'])
    expect(withoutHiddenCreations(reply, new Set()) === reply).toBe(true)
    expect(withoutHiddenCreations(reply, new Set(['z'])) === reply).toBe(true)
  })

  test('erro e corpo torto passam como vieram', () => {
    const erro = { status: 503, body: null }
    expect(withoutHiddenCreations(erro, new Set(['a'])) === erro).toBe(true)
    const torto = { status: 200, body: { items: 'nada' } }
    expect(withoutHiddenCreations(torto, new Set(['a'])) === torto).toBe(true)
  })

  test('lápides (sem nome) com o id escondido também saem', () => {
    const reply = withoutHiddenCreations(
      { status: 200, body: { items: [{ itemId: 'b', deletedAt: 'x' }, { itemId: 'a' }] } },
      new Set(['b']),
    )
    expect(reply.body).toEqual({ items: [{ itemId: 'a' }] })
  })

  test('pede a mais o número de escondidos, sem passar do teto da lista', () => {
    expect(limitWithHidden(4, new Set())).toBe(4)
    expect(limitWithHidden(4, new Set(['a', 'b']))).toBe(6)
    const muitos = new Set(Array.from({ length: 200 }, (_, i) => `j${i}`))
    expect(limitWithHidden(400, muitos)).toBe(OWN_CREATION_INDEX_MAX_LIMIT)
  })
})
