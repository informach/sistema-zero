import { expect, test } from 'bun:test'
import { PensaBoardNodeSchema, pensaBoardNode, pensaOpenQuestions } from '../src/pensa'

test('dúvidas em aberto: só Dúvida com texto e sem resolvida, do quadro mais recente primeiro', () => {
  const id = () => crypto.randomUUID()
  const [a, b] = [id(), id()]
  const result = pensaOpenQuestions([
    {
      id: a,
      title: 'Mapa do jogo',
      updatedAt: '2026-12-10T10:00:00.000Z',
      nodes: [
        { id: 'n1', role: 'question', text: ' O pulo deixa subir em parede? ' },
        { id: 'n2', role: 'question', text: 'Já resolvida', resolved: true },
        { id: 'n3', role: 'idea', text: 'Uma ideia' },
        { id: 'n4', role: 'question', text: '   ' },
      ],
    },
    {
      id: b,
      title: 'Fase 2',
      updatedAt: '2026-12-11T10:00:00.000Z',
      nodes: [{ id: 'n5', role: 'question', text: 'Quantas vidas?' }],
    },
  ])
  expect(result.map((item) => [item.boardTitle, item.text])).toEqual([
    ['Fase 2', 'Quantas vidas?'],
    ['Mapa do jogo', 'O pulo deixa subir em parede?'],
  ])
  const many = pensaOpenQuestions([
    {
      id: a,
      title: 'Muitas',
      updatedAt: '2026-12-10T10:00:00.000Z',
      nodes: Array.from({ length: 30 }, (_, index) => ({
        id: `q${index}`,
        role: 'question',
        text: `Dúvida ${index}`,
      })),
    },
  ])
  expect(many).toHaveLength(20)
})

test('o registro aceita resolvida opcional e recusa outro tipo de valor', () => {
  const node = { ...pensaBoardNode('text', 10, 10), role: 'question' as const }
  expect(PensaBoardNodeSchema.safeParse(node).success).toBe(true)
  expect(PensaBoardNodeSchema.safeParse({ ...node, resolved: true }).success).toBe(true)
  expect(PensaBoardNodeSchema.safeParse({ ...node, resolved: 'sim' }).success).toBe(false)
})
