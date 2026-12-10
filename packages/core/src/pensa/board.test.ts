import { describe, expect, test } from 'bun:test'
import { emptyPensaBoard, PensaBoardDocumentSchema, pensaBoardNode } from './board'

describe('quadro privado de pensamento livre', () => {
  test('não exige texto, IA ou nome antes de desenhar', () => {
    const node = {
      ...pensaBoardNode('drawing'),
      strokes: [
        [
          { x: 1, y: 2 },
          { x: 30, y: 60 },
        ],
      ],
    }
    expect(
      PensaBoardDocumentSchema.parse({ ...emptyPensaBoard(), nodes: [node] }).nodes,
    ).toHaveLength(1)
  })
  test('recusa ligações órfãs, grupos aninhados e IDs repetidos', () => {
    const node = pensaBoardNode('text')
    expect(
      PensaBoardDocumentSchema.safeParse({ ...emptyPensaBoard(), nodes: [node, node] }).success,
    ).toBe(false)
    expect(
      PensaBoardDocumentSchema.safeParse({
        ...emptyPensaBoard(),
        nodes: [node],
        links: [{ id: crypto.randomUUID(), from: node.id, to: crypto.randomUUID(), label: '' }],
      }).success,
    ).toBe(false)
    expect(
      PensaBoardDocumentSchema.safeParse({
        ...emptyPensaBoard(),
        nodes: [{ ...pensaBoardNode('group'), groupId: node.id }, node],
      }).success,
    ).toBe(false)
  })
  test('imagens incorporadas não aceitam SVG, URL externa ou HTML', () => {
    for (const image of [
      'data:image/svg+xml;base64,PHN2Zz4=',
      'https://site.example/image.png',
      'javascript:alert(1)',
    ])
      expect(
        PensaBoardDocumentSchema.safeParse({
          ...emptyPensaBoard(),
          nodes: [{ ...pensaBoardNode('image'), image }],
        }).success,
      ).toBe(false)
  })
  test('referências só usam HTTPS e os limites são do documento, não da faixa', () => {
    const node = pensaBoardNode('text')
    expect(
      PensaBoardDocumentSchema.safeParse({
        ...emptyPensaBoard(),
        nodes: [{ ...node, reference: 'javascript:alert(1)' }],
      }).success,
    ).toBe(false)
    expect(
      PensaBoardDocumentSchema.safeParse({
        ...emptyPensaBoard(),
        nodes: [{ ...node, reference: 'https://example.com/artigo' }],
      }).success,
    ).toBe(true)
  })
})
