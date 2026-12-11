import { describe, expect, test } from 'bun:test'
import { isLearningManifest, type LessonDraftDocument } from '@sistemazero/core/learning'
import { catalogKinds } from '../src/components/editor/lesson-content-catalog'
import {
  completionBlockLabel,
  lessonContentLabel,
  sectionCompletionCandidates,
} from '../src/lib/lesson-authoring'
import { buildContent, EMPTY_BLOCK, validateBlock } from '../src/lib/lesson-block-form'
import { buildLessonManifest } from '../src/lib/lesson-manifest-export'
import type { LessonBlockContent } from '../src/lib/types'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

describe('bloco Conheça a aula no admin', () => {
  test('o formulário guarda só o tema, sem escolha de faixa', () => {
    const form = { ...EMPTY_BLOCK, kind: 'conheca' as const, conhecaTema: 'estudio' as const }
    expect(validateBlock(form)).toBeNull()
    expect(buildContent(form)).toEqual({ kind: 'conheca', tema: 'estudio' })
  })

  test('aparece entre os primeiros do catálogo do Kids', () => {
    expect(catalogKinds('kids').slice(0, 7)).toContain('conheca')
    expect(catalogKinds('adult')).toContain('conheca')
  })

  const content: LessonBlockContent = { kind: 'conheca', tema: 'botoes' }
  const document: LessonDraftDocument<LessonBlockContent> = {
    title: 'Primeira aula',
    slug: 'primeira-aula',
    estimatedMinutes: 10,
    attachments: [],
    plannedVideos: [],
    blocks: [{ id: id(1), content }],
    sections: [
      {
        id: id(99),
        title: 'Conheça por aqui',
        objective: '',
        intent: 'presentation',
        blockIds: [id(1)],
        workspaceBlockId: null,
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: [] },
      },
    ],
  }

  test('tem nome na lista da parte e nunca é candidato a critério de conclusão', () => {
    expect(lessonContentLabel({ id: id(1), content })).toBe('Conheça os botões')
    expect(completionBlockLabel(content)).toBe('Concluir a atividade')
    const section = document.sections[0]
    if (!section) throw new Error('seção ausente')
    expect(sectionCompletionCandidates(document, section)).toEqual([])
  })

  test('viaja no manifesto, que continua válido', () => {
    const result = buildLessonManifest(document, 'curso')
    expect(isLearningManifest(result.manifest)).toBe(true)
    const block = result.manifest.blocks[0]
    expect(block && 'content' in block ? block.content : null).toEqual(content)
  })
})
