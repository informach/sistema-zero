import { describe, expect, test } from 'bun:test'
import {
  isSchoolTabletLessonEditor,
  schoolLessonGalleryWorks,
  schoolTabletCompletion,
} from '../src/institutions'

/**
 * C2b (Sistema Zero Escola): a régua de concluir no tablet, a mesma do cartão da professora (A3), da
 * leitura da aula do crachá e do aviso da atividade (K3). O Python do Estúdio e o desenho do Pinta
 * entregue na aula abriram. D3: a galeria escolhe entre os trabalhos da própria aula e só fecha sem
 * eles.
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

  test('D3: a galeria obrigatória conclui com trabalhos da aula para escolher; sem eles, fecha', () => {
    const studio = block('g', 'studio', { gallery: { minItems: 1, maxItems: 1 } })
    const pinta = block('h', 'pinta', { gallery: { minItems: 2, maxItems: 3 } })
    // Sozinha na aula, a galeria não tem o que escolher (nada da ferramenta livre entra).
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
    // Com os editores da mesma ferramenta nesta aula, no mínimo que a galeria pede, conclui.
    const project = block('s', 'studio')
    expect(schoolTabletCompletion([project, studio], [part(['s', 'g'], ['g'])])).toBe(true)
    const one = block('p1', 'pinta', { purpose: 'experiment' }),
      two = block('p2', 'pinta')
    expect(schoolTabletCompletion([one, pinta], [part(['p1', 'h'], ['h'])])).toBe(false)
    expect(schoolTabletCompletion([one, two, pinta], [part(['p1', 'p2', 'h'], ['h'])])).toBe(true)
    // O editor de outra ferramenta (o Molda, ou o Estúdio para a galeria do Pinta) não conta.
    expect(
      schoolTabletCompletion([block('m', 'molda'), project, pinta], [part(['m', 's', 'h'], ['h'])]),
    ).toBe(false)
    // Com os rascunhos fechados (o perfil da família no tablet), não há trabalho guardado.
    expect(
      schoolTabletCompletion([project, studio], [part(['s', 'g'], ['g'])], {
        lessonDrafts: 'closed',
      }),
    ).toBe(false)
  })

  test('revisão do D3: a galeria que o Members não aceita entregar (limites tortos) fecha no tablet', () => {
    const project = block('s', 'studio'),
      drawing = block('p', 'pinta')
    // O Estúdio recebe um trabalho só; o mínimo acima do máximo ou sem máximo também é torto.
    for (const gallery of [
      block('g', 'studio', { gallery: { minItems: 1, maxItems: 2 } }),
      block('g', 'pinta', { gallery: { minItems: 1 } }),
      block('g', 'pinta', { gallery: { minItems: 3, maxItems: 2 } }),
      block('g', 'pinta', { gallery: { minItems: 0, maxItems: 1 } }),
    ])
      expect(
        schoolTabletCompletion([project, drawing, gallery], [part(['s', 'p', 'g'], ['g'])]),
      ).toBe(false)
    // Os mesmos editores com limites que o Members aceita: conclui.
    expect(
      schoolTabletCompletion(
        [project, drawing, block('g', 'pinta', { gallery: { minItems: 1, maxItems: 12 } })],
        [part(['s', 'p', 'g'], ['g'])],
      ),
    ).toBe(true)
  })

  test('D3: os trabalhos que a galeria oferece são os editores da mesma ferramenta', () => {
    const blocks = [
      block('s', 'studio'),
      block('p', 'pinta', { purpose: 'experiment' }),
      block('m', 'molda'),
      block('g', 'pinta', { gallery: { minItems: 1, maxItems: 2 } }),
      block('v', 'video'),
    ]
    expect(schoolLessonGalleryWorks(blocks, 'pinta').map((item) => item.id)).toEqual(['p'])
    expect(schoolLessonGalleryWorks(blocks, 'studio').map((item) => item.id)).toEqual(['s'])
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
