import { describe, expect, test } from 'bun:test'
import { CENA_ICONS } from '../cena-art/icons'
import { type PensaBoardDocument, PensaBoardListSchema, pensaBoardNode } from './board'
import {
  FAISCA_ACTIONS,
  FAISCA_DEFAULT_TITLE,
  faiscaAction,
  faiscaStoryTitle,
  faiscaTitleIsAuto,
  pensaFaiscaSummary,
  readPensaFaiscaStory,
} from './faisca'

function board(
  fill: Record<string, { labels?: string[]; text?: string; kind?: 'text' | 'drawing' | 'image' }>,
) {
  const slots = ['quem', 'onde', 'primeiro', 'depois', 'final']
  const groups = slots.map((slot, index) => ({
    ...pensaBoardNode('group', 40 + index * 100, 40),
    text: slot,
    labels: [`faisca:${slot}`],
  }))
  const items = slots.flatMap((slot, index) => {
    const item = fill[slot]
    if (!item) return []
    const base = pensaBoardNode(item.kind ?? 'text', 60 + index * 100, 80)
    return [
      { ...base, text: item.text ?? '', labels: item.labels ?? [], groupId: groups[index]?.id },
    ]
  })
  return {
    version: 1,
    title: 'O sapo',
    nodes: [...groups, ...items],
    links: [],
  } as PensaBoardDocument
}

describe('as ações da Faísca', () => {
  test('cada ação tem um ícone da Cena Viva e ids únicos', () => {
    expect(new Set(FAISCA_ACTIONS.map((action) => action.id)).size).toBe(FAISCA_ACTIONS.length)
    for (const action of FAISCA_ACTIONS) expect(action.icon in CENA_ICONS).toBe(true)
    expect(faiscaAction('pular')?.block).toBe('pular')
    expect(faiscaAction('nada')).toBeNull()
  })
})

describe('readPensaFaiscaStory', () => {
  test('lê figuras e ações pelos ids, sem o texto da criança', () => {
    const story = readPensaFaiscaStory(
      board({
        quem: { labels: ['figura:sapo'], text: 'Meu sapo Tito' },
        onde: { labels: ['figura:lagoa'] },
        primeiro: { labels: ['acao:pular'], text: 'O sapo pula' },
        depois: { text: 'Ele acha um amigo' },
        final: { labels: ['acao:nada-disso'] },
      }),
    )
    expect(story).toEqual({
      titulo: 'O sapo',
      quem: 'sapo',
      onde: 'lagoa',
      passos: [
        { lugar: 'primeiro', acao: 'pular', figura: null },
        { lugar: 'depois', acao: null, figura: null },
        { lugar: 'final', acao: null, figura: null },
      ],
    })
    expect(JSON.stringify(story)).not.toContain('Tito')
    expect(JSON.stringify(story)).not.toContain('amigo')
  })

  test('quadro sem os cinco lugares não vira história', () => {
    const doc = board({})
    expect(readPensaFaiscaStory({ ...doc, nodes: doc.nodes.slice(1) })).toBeNull()
    expect(readPensaFaiscaStory({ version: 1, title: 'x', nodes: [], links: [] })).toBeNull()
  })
})

describe('pensaFaiscaSummary', () => {
  test('o quadro vazio não tem lugar preenchido nem figura', () => {
    expect(pensaFaiscaSummary(board({}))).toEqual({ filled: [], quem: null, onde: null })
  })

  test('devolve os lugares preenchidos na ordem da tela, desenho e imagem contam', () => {
    expect(
      pensaFaiscaSummary(
        board({
          final: { text: 'Fim' },
          quem: { kind: 'image', text: '' },
          onde: { kind: 'drawing' },
        }),
      ),
    ).toEqual({ filled: ['quem', 'onde', 'final'], quem: null, onde: null })
  })

  test('leva a figura pronta do Quem e o cenário do Onde', () => {
    expect(
      pensaFaiscaSummary(
        board({ quem: { labels: ['figura:sapo'] }, onde: { labels: ['figura:lagoa'] } }),
      ),
    ).toEqual({ filled: ['quem', 'onde'], quem: 'sapo', onde: 'lagoa' })
  })

  test('figura desconhecida ou do tipo errado fica sem figura', () => {
    expect(
      pensaFaiscaSummary(
        board({ quem: { labels: ['figura:lagoa'] }, onde: { labels: ['figura:dragao'] } }),
      ),
    ).toEqual({ filled: ['quem', 'onde'], quem: null, onde: null })
  })

  test('quadro livre e lugar repetido não têm resumo', () => {
    expect(pensaFaiscaSummary({ version: 1, title: 'x', nodes: [], links: [] })).toBeNull()
    const doc = board({ quem: { text: 'a' } })
    const extra = { ...pensaBoardNode('group', 900, 900), labels: ['faisca:quem'] }
    expect(pensaFaiscaSummary({ ...doc, nodes: [...doc.nodes, extra] })).toBeNull()
  })

  test('a lista aceita o resumo e o quadro antigo sem ele', () => {
    const item = {
      id: '6d1b8b0e-2f4a-4c3e-9a51-1f2b3c4d5e6f',
      title: 'Ideia',
      revision: 1,
      updatedAt: '2026-12-15T10:00:00.000Z',
    }
    const ok = (faisca: unknown) => PensaBoardListSchema.safeParse([{ ...item, faisca }]).success
    expect(ok({ filled: ['quem'], quem: 'sapo', onde: null })).toBe(true)
    expect(ok(null)).toBe(true)
    expect(PensaBoardListSchema.safeParse([item]).success).toBe(true)
    expect(ok({ filled: ['lua'], quem: null, onde: null })).toBe(false)
    expect(ok(['quem'])).toBe(false)
    expect(ok({ filled: [], quem: 'Sapo Tito', onde: null })).toBe(false)
  })
})

test('a ponte usa apenas imagens válidas de Quem e Onde e a galeria continua sem imagens', () => {
  const doc = board({ quem: { kind: 'image' }, onde: { kind: 'image' }, depois: { kind: 'image' } })
  const png = 'data:image/png;base64,iVBORw0KGgoAAA=='
  for (const node of doc.nodes) if (node.kind === 'image') node.image = png
  expect(readPensaFaiscaStory(doc)?.imagens).toEqual({ quem: png, onde: png })
  expect(JSON.stringify(pensaFaiscaSummary(doc))).not.toContain('base64')
  for (const node of doc.nodes)
    if (node.kind === 'image') node.image = 'https://example.invalid/externa'
  expect(readPensaFaiscaStory(doc)?.imagens).toBeUndefined()
})

describe('o nome que nasce da história (galeria da Faísca, 19/12/2026)', () => {
  test('Quem e Onde prontos dão o nome; desenho e vazio ficam "Minha ideia"', () => {
    expect(faiscaStoryTitle({ quem: 'gato', onde: 'praia' })).toBe('O gato na praia')
    expect(faiscaStoryTitle({ quem: 'estrela', onde: 'lagoa' })).toBe('A estrela na lagoa')
    expect(faiscaStoryTitle({ quem: 'foguete', onde: 'noite' })).toBe('O foguete de noite')
    expect(faiscaStoryTitle({ quem: 'sapo', onde: null })).toBe('O sapo')
    expect(faiscaStoryTitle({ quem: null, onde: 'floresta' })).toBe('Uma ideia na floresta')
    expect(faiscaStoryTitle({ quem: null, onde: null })).toBe(FAISCA_DEFAULT_TITLE)
    expect(faiscaStoryTitle(null)).toBe('Minha ideia')
  })

  test('toda figura pronta tem um nome com artigo, e todo lugar uma preposição', () => {
    for (const quem of [
      'gato',
      'peixe',
      'estrela',
      'lampada',
      'sapo',
      'cachorro',
      'passaro',
      'robo',
      'foguete',
    ])
      expect(faiscaStoryTitle({ quem, onde: null })).toMatch(/^[OA] \S/)
    for (const onde of ['praia', 'floresta', 'noite', 'lagoa'])
      expect(faiscaStoryTitle({ quem: null, onde })).toMatch(/^Uma ideia (na|no|de) \S/)
  })

  test('só o nome automático acompanha a história', () => {
    expect(faiscaTitleIsAuto('Minha ideia', null)).toBe(true)
    expect(faiscaTitleIsAuto('O gato', { quem: 'gato', onde: null })).toBe(true)
    expect(faiscaTitleIsAuto('A aventura do Théo', { quem: 'gato', onde: null })).toBe(false)
  })
})
