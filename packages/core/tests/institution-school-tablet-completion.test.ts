import { describe, expect, test } from 'bun:test'
import { isSchoolTabletLessonEditor, schoolTabletCompletion } from '../src/institutions'

/**
 * C2b (Sistema Zero Escola): a régua de concluir no tablet, a mesma do cartão da professora (A3), da
 * leitura da aula do crachá e do aviso da atividade (K3). O Python do Estúdio e o desenho do Pinta
 * entregue na aula abriram; a galeria segue fechada quando é entrega obrigatória.
 */
const block = (id: string, kind: string, extra: Record<string, unknown> = {}) => ({
  id,
  kind,
  content: { kind, ...extra },
})
const part = (blockIds: string[], completion: string[] | null) => ({
  intent: 'application',
  blockIds,
  ...(completion ? { completion: { blockIds: completion } } : {}),
})

describe('C2b: concluir no tablet da escola', () => {
  test('o projeto Python do Estúdio e o desenho do Pinta da aula concluem no tablet', () => {
    const python = block('s', 'studio', {
      initialProject: { programmingLanguage: 'python', kind: 'classic' },
    })
    const pinta = block('p', 'pinta')
    expect(schoolTabletCompletion([python, pinta], [part(['s', 'p'], ['s', 'p'])])).toBe(true)
    // Sem partes guardadas (a aula antiga), o mesmo.
    expect(schoolTabletCompletion([python, pinta], [])).toBe(true)
  })

  test('o Pinta de experimento ou de arte para o Estúdio nunca fecha', () => {
    const experiment = block('e', 'pinta', { purpose: 'experiment' })
    const art = block('a', 'pinta', { artSlot: 'nave' })
    expect(schoolTabletCompletion([experiment, art], [part(['e', 'a'], [])])).toBe(true)
  })

  test('a galeria obrigatória fecha; a de experimento ou fora do critério das partes não', () => {
    const studio = block('g', 'studio', { gallery: { minItems: 1, maxItems: 1 } })
    const pinta = block('h', 'pinta', { gallery: { minItems: 1, maxItems: 3 } })
    for (const gallery of [studio, pinta]) {
      expect(schoolTabletCompletion([gallery], [part([gallery.id], [gallery.id])])).toBe(false)
      expect(schoolTabletCompletion([gallery], [part([gallery.id], ['outro'])])).toBe(true)
      // Sem como saber se é obrigatória (nenhuma parte com critério), não promete concluir.
      expect(schoolTabletCompletion([gallery], [part([gallery.id], null)])).toBe(false)
      expect(schoolTabletCompletion([{ ...gallery, id: undefined }], [])).toBe(false)
      expect(
        schoolTabletCompletion(
          [{ ...gallery, content: { ...gallery.content, purpose: 'experiment' } }],
          [part([gallery.id], [gallery.id])],
        ),
      ).toBe(true)
    }
  })

  test('o certificado, o "em breve", a ação na plataforma e o material seguem fechados', () => {
    for (const closed of [block('c', 'certificate'), block('b', 'coming_soon')])
      expect(schoolTabletCompletion([closed], [])).toBe(false)
    expect(
      schoolTabletCompletion(
        [block('v', 'video')],
        [{ completion: { blockIds: [], platformAction: 'change-theme' } }],
      ),
    ).toBe(false)
    expect(
      schoolTabletCompletion(
        [block('v', 'video')],
        [{ completion: { blockIds: ['m'], materialItems: [{ blockId: 'm', itemIds: ['x'] }] } }],
      ),
    ).toBe(false)
    expect(schoolTabletCompletion([block('v', 'video')], [{ intent: 'material' }])).toBe(false)
  })
})

describe('C3: o aluno que entrou com o perfil da família', () => {
  const closed = { lessonDrafts: 'closed' as const }
  test('a entrega obrigatória do Estúdio, do Pinta ou do Molda fecha só com os rascunhos fechados', () => {
    for (const kind of ['studio', 'pinta', 'molda']) {
      const editor = block('x', kind)
      expect(schoolTabletCompletion([editor], [part(['x'], ['x'])])).toBe(true)
      expect(schoolTabletCompletion([editor], [part(['x'], ['x'])], closed)).toBe(false)
      // Sem como saber se é obrigatória, não promete.
      expect(schoolTabletCompletion([editor], [], closed)).toBe(false)
      expect(schoolTabletCompletion([editor], [part(['x'], ['outro'])], closed)).toBe(true)
    }
  })

  test('experimento, vídeo e quiz continuam concluindo; a galeria segue a régua dela', () => {
    expect(
      schoolTabletCompletion(
        [block('e', 'pinta', { purpose: 'experiment' }), block('v', 'video'), block('q', 'quiz')],
        [part(['e', 'v', 'q'], ['e', 'v', 'q'])],
        closed,
      ),
    ).toBe(true)
    expect(isSchoolTabletLessonEditor(block('g', 'studio', { gallery: { minItems: 1 } }))).toBe(
      false,
    )
    expect(isSchoolTabletLessonEditor(block('m', 'molda'))).toBe(true)
    expect(isSchoolTabletLessonEditor(block('v', 'video'))).toBe(false)
  })
})
