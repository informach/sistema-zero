import { describe, expect, it } from 'bun:test'
import { pensaContentFingerprint } from '../creations/pensa-content-fingerprint'
import { emptyPensaBoard, pensaBoardNode } from '../pensa/board'
import { isPensaLessonBlock, pensaLessonBlockIssue } from './pensa-block'

describe('quadro do Pensa na aula', () => {
  it('aceita começo vazio ou quadro válido, exploração e entrega', () => {
    for (const purpose of ['experiment', 'submission', undefined]) {
      expect(isPensaLessonBlock({ kind: 'pensa', initialBoard: null, purpose })).toBe(true)
      expect(isPensaLessonBlock({ kind: 'pensa', initialBoard: emptyPensaBoard(), purpose })).toBe(
        true,
      )
    }
  })

  it('recusa campos de identidade, faixa e IA no conteúdo editorial', () => {
    for (const field of ['viewerId', 'band', 'aiAllowed'])
      expect(
        pensaLessonBlockIssue({ kind: 'pensa', initialBoard: null, [field]: 'x' }),
      ).not.toBeNull()
  })

  it('recusa quadro com ligações soltas e formatos desconhecidos', () => {
    const board = emptyPensaBoard()
    expect(isPensaLessonBlock({ kind: 'pensa', initialBoard: { ...board, version: 2 } })).toBe(
      false,
    )
    expect(
      isPensaLessonBlock({
        kind: 'pensa',
        initialBoard: {
          ...board,
          links: [
            {
              id: crypto.randomUUID(),
              from: crypto.randomUUID(),
              to: crypto.randomUUID(),
              label: '',
            },
          ],
        },
      }),
    ).toBe(false)
  })

  it('reconhece o mesmo conteúdo e identifica mudanças na representação', async () => {
    const board = emptyPensaBoard()
    board.nodes.push(pensaBoardNode('text', 10, 10))
    const fingerprint = await pensaContentFingerprint(board)
    expect(fingerprint).toMatch(/^v1:[a-f0-9]{64}$/)
    expect(await pensaContentFingerprint(structuredClone(board))).toBe(fingerprint)
    board.nodes[0]!.x = 20
    expect(await pensaContentFingerprint(board)).not.toBe(fingerprint)
    expect(await pensaContentFingerprint({ version: 2 })).toBeNull()
  })
})
