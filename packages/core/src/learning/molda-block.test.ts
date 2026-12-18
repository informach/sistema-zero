import { describe, expect, it } from 'bun:test'
import { isLearningManifest } from './index'
import {
  isMoldaLessonBlock,
  MOLDA_LESSON_MAX_TRIANGLES,
  moldaLessonBlockIssue,
} from './molda-block'

const bloco = { kind: 'molda', start: { kind: 'empty' }, modelName: 'minha-peca' }

describe('bloco de Molda', () => {
  it('aceita o mínimo e todos os campos opcionais', () => {
    expect(moldaLessonBlockIssue(bloco)).toBeNull()
    expect(
      isMoldaLessonBlock({
        ...bloco,
        start: { kind: 'template', templateId: 'nave' },
        purpose: 'submission',
        allowTools: 'intermediate',
        maxTriangles: 2000,
        artSlot: { name: 'minha-nave' },
      }),
    ).toBe(true)
  })

  it('recusa começo, nome, faixa, teto e campo fora da régua', () => {
    expect(moldaLessonBlockIssue({ ...bloco, start: { kind: 'template', templateId: 'x' } })).toBe(
      'Escolha um modelo pronto do Molda.',
    )
    expect(
      moldaLessonBlockIssue({ ...bloco, start: { kind: 'empty', templateId: 'nave' } }),
    ).not.toBeNull()
    expect(moldaLessonBlockIssue({ ...bloco, start: { kind: 'empty', x: 1 } })).not.toBeNull()
    expect(moldaLessonBlockIssue({ ...bloco, modelName: 'Minha Peça' })).toContain('nome do modelo')
    expect(moldaLessonBlockIssue({ ...bloco, allowTools: 'all' })).not.toBeNull()
    expect(moldaLessonBlockIssue({ ...bloco, maxTriangles: 0 })).not.toBeNull()
    expect(moldaLessonBlockIssue({ ...bloco, maxTriangles: 1.5 })).not.toBeNull()
    expect(
      moldaLessonBlockIssue({ ...bloco, maxTriangles: MOLDA_LESSON_MAX_TRIANGLES + 1 }),
    ).not.toBeNull()
    expect(moldaLessonBlockIssue({ ...bloco, initialDocument: {} })).toContain('desconhecidos')
    expect(moldaLessonBlockIssue({ ...bloco, purpose: 'talvez' })).not.toBeNull()
  })

  it('a vaga de arte precisa da entrega', () => {
    expect(
      moldaLessonBlockIssue({ ...bloco, purpose: 'experiment', artSlot: { name: 'peca' } }),
    ).toContain('vaga de arte')
    expect(
      moldaLessonBlockIssue({ ...bloco, artSlot: { name: 'peca', replaces: 'x' } }),
    ).not.toBeNull()
  })

  it('aceita a Proposta da parte (brief) e recusa a torta', () => {
    const brief = { publico: 'A turma do 6º ano', criterios: ['Cabe na porta'], pedirTeste: true }
    expect(moldaLessonBlockIssue({ ...bloco, brief })).toBeNull()
    expect(isMoldaLessonBlock({ ...bloco, brief: { pedirTeste: true } })).toBe(true)
    expect(moldaLessonBlockIssue({ ...bloco, brief: {} })).toContain('vazia')
    expect(moldaLessonBlockIssue({ ...bloco, brief: { objetivo: 'x' } })).toContain('desconhecidos')
    expect(moldaLessonBlockIssue({ ...bloco, brief: { pedirTeste: false } })).not.toBeNull()
  })

  it('entra no manifesto portátil como espaço de trabalho da entrega', () => {
    const manifest = {
      version: 5,
      courseSlug: 'curso',
      lessonSlug: 'aula',
      title: 'Aula',
      blocks: [{ key: 'molda-1', content: bloco }],
      sections: [
        {
          key: 'entrega',
          title: 'Entrega',
          objective: '',
          intent: 'delivery',
          blockKeys: ['molda-1'],
          workspaceKey: 'molda-1',
          externalTool: null,
          pendingMedia: [],
          completion: { version: 1, blockIds: ['molda-1'] },
        },
      ],
    }
    expect(isLearningManifest(manifest)).toBe(true)
    expect(
      isLearningManifest({
        ...manifest,
        blocks: [{ key: 'molda-1', content: { ...bloco, modelName: '' } }],
      }),
    ).toBe(false)
  })
})
