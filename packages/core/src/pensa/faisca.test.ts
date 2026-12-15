import { describe, expect, test } from 'bun:test'
import { CENA_ICONS } from '../cena-art/icons'
import { type PensaBoardDocument, pensaBoardNode } from './board'
import { FAISCA_ACTIONS, faiscaAction, readPensaFaiscaStory } from './faisca'

function board(
  fill: Record<string, { labels?: string[]; text?: string; kind?: 'text' | 'drawing' }>,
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
