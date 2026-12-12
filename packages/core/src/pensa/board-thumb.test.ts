import { describe, expect, test } from 'bun:test'
import { PensaBoardListSchema } from './board'
import { PENSA_BOARD_THUMB_MAX, pensaBoardThumb } from './board-thumb'

/** Marco C (C3b): a miniatura desenhada do quadro do Pensa. */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const no = (n: number, x: number, y: number, extra: Record<string, unknown> = {}) => ({
  id: id(n),
  kind: 'text' as const,
  x,
  y,
  role: 'idea' as const,
  ...extra,
})

describe('a miniatura do quadro do Pensa', () => {
  test('quadro vazio não tem miniatura', () => {
    expect(pensaBoardThumb({ nodes: [], links: [] })).toBeNull()
  })

  test('um bloco colorido por registro e as ligações, num SVG em data URL pequena', () => {
    const thumb = pensaBoardThumb({
      nodes: [
        no(1, 60, 60),
        no(2, 400, 60, { role: 'question' }),
        no(3, 60, 300, { kind: 'group' }),
      ],
      links: [{ from: id(1), to: id(2) }],
    })
    expect(thumb?.startsWith('data:image/svg+xml,')).toBe(true)
    const svg = decodeURIComponent(thumb?.slice('data:image/svg+xml,'.length) ?? '')
    expect(svg.match(/<rect /g)?.length).toBe(4) // o fundo e os três registros
    expect(svg).toContain('#ffd166')
    expect(svg).toContain('#8ecae6')
    expect(svg).toContain('stroke-dasharray')
    expect(svg).toContain('<path d="M')
    // Nada do conteúdo: sem texto.
    expect(svg).not.toContain('<text')
    expect(thumb?.length).toBeLessThanOrEqual(PENSA_BOARD_THUMB_MAX)
  })

  test('o quadro mais cheio fica no teto (sem as ligações, se precisar) e passa no contrato da lista', () => {
    const nodes = Array.from({ length: 100 }, (_, n) =>
      no(n + 1, (n % 10) * 300, Math.floor(n / 10) * 250),
    )
    const links = Array.from({ length: 200 }, (_, n) => ({
      from: id((n % 100) + 1),
      to: id(((n * 7 + 3) % 100) + 1),
    }))
    const thumb = pensaBoardThumb({ nodes, links })
    expect(thumb === null || thumb.length <= PENSA_BOARD_THUMB_MAX).toBe(true)
    const lista = PensaBoardListSchema.safeParse([
      {
        id: id(1),
        title: 'Quadro',
        revision: 1,
        updatedAt: '2026-12-12T10:00:00.000Z',
        thumb,
      },
      { id: id(2), title: 'Antigo', revision: 1, updatedAt: '2026-12-12T10:00:00.000Z' },
    ])
    expect(lista.success).toBe(true)
  })
})
