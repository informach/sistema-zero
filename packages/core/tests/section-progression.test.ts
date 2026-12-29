import { describe, expect, test } from 'bun:test'
import {
  defaultLessonSection,
  evaluateLearning,
  type InteractiveBlock,
  isInteractiveBlock,
  isSectionCompletion,
  publicInteractiveBlock,
  sectionCompletionIssues,
  sectionProgressView,
} from '../src/learning'

const question: InteractiveBlock = {
  kind: 'interactive',
  title: 'Preparação',
  instructions: 'Confira a ideia.',
  hints: ['Primeiro prepare.'],
  required: true,
  activity: { type: 'html', html: '<p>Prepare o desenho.</p>' },
  checkpoint: {
    prompt: 'O que vem antes do desenho?',
    choices: [
      { id: 'prepare', label: 'Preparar' },
      { id: 'finish', label: 'Terminar' },
    ],
    correctChoiceId: 'prepare',
    explanation: 'O desenho usa a preparação.',
  },
}

describe('section progression', () => {
  test('certificate issuance and video watch can be separate required sections', () => {
    const certificate = {
      ...defaultLessonSection('certificate-section', 'Seu certificado', ['certificate']),
      completion: { version: 1 as const, blockIds: ['certificate'] },
    }
    const pitch = {
      ...defaultLessonSection('pitch-section', 'Próximos passos', ['pitch']),
      completion: { version: 1 as const, blockIds: ['pitch'] },
    }
    const blocks = [
      { id: 'certificate', content: { kind: 'certificate' } },
      { id: 'pitch', content: { kind: 'video' } },
    ]
    expect(sectionCompletionIssues([certificate, pitch], blocks)).toEqual([])
    expect(
      sectionCompletionIssues(
        [{ ...certificate, completion: { version: 1 as const, blockIds: [] } }, pitch],
        blocks,
      ).some((issue) => issue.message.includes('emissão do certificado')),
    ).toBe(true)
  })
  test('video and selected material files form one valid cumulative rule', () => {
    const blocks = [
      { id: 'video', content: { kind: 'video' } },
      {
        id: 'files',
        content: {
          kind: 'materials',
          items: [
            { id: 'required', kind: 'file', attachmentId: 'attachment' },
            { id: 'optional', kind: 'file', attachmentId: 'other' },
          ],
        },
      },
    ]
    const section = {
      ...defaultLessonSection('section', 'Vídeo e arquivos', ['video', 'files']),
      completion: {
        version: 1 as const,
        blockIds: ['video', 'files'],
        materialItems: [{ blockId: 'files', itemIds: ['required'] }],
      },
    }
    expect(isSectionCompletion(section.completion)).toBe(true)
    expect(sectionCompletionIssues([section], blocks)).toEqual([])
    expect(
      sectionCompletionIssues(
        [{ ...section, completion: { ...section.completion, materialItems: undefined } }],
        blocks,
      ).some((issue) => issue.message.includes('ao menos um arquivo')),
    ).toBe(true)
    expect(
      sectionCompletionIssues(
        [
          {
            ...section,
            completion: {
              ...section.completion,
              materialItems: [{ blockId: 'files', itemIds: ['missing'] }],
            },
          },
        ],
        blocks,
      ).some((issue) => issue.message.includes('removido')),
    ).toBe(true)
    expect(
      isSectionCompletion({
        ...section.completion,
        materialItems: [{ blockId: 'files', itemIds: ['required', 'required'] }],
      }),
    ).toBe(false)
  })
  test('delivery can precede the final quiz without allowing more construction afterwards', () => {
    const delivery = {
      ...defaultLessonSection('delivery', 'Enviar', ['project']),
      intent: 'delivery' as const,
      completion: { version: 1 as const, blockIds: ['project'] },
    }
    const closing = {
      ...defaultLessonSection('closing', 'Quiz final', ['quiz']),
      intent: 'closing' as const,
      completion: { version: 1 as const, blockIds: ['quiz'] },
    }
    const blocks = [
      { id: 'project', content: { kind: 'studio' } },
      { id: 'quiz', content: { kind: 'quiz', passingScore: 100, questions: [{}] } },
    ]
    expect(sectionCompletionIssues([delivery, closing], blocks)).toEqual([])
    expect(
      sectionCompletionIssues([delivery, { ...closing, intent: 'application' }], blocks).length,
    ).toBeGreaterThan(0)
  })
  test('native checkpoint requires a real correct answer and keeps the key private', () => {
    expect(isInteractiveBlock(question)).toBe(true)
    expect(isInteractiveBlock({ ...question, checkpoint: undefined })).toBe(false)
    expect(evaluateLearning(question, {}).passed).toBe(false)
    expect(evaluateLearning(question, { participated: true, checkpoint: 'finish' }).passed).toBe(
      false,
    )
    expect(evaluateLearning(question, { participated: true, checkpoint: 'prepare' })).toMatchObject(
      {
        passed: true,
        verifiedBy: 'server',
      },
    )
    expect(publicInteractiveBlock(question).checkpoint).not.toHaveProperty('correctChoiceId')
  })
  test('only completed evidence changes percent; future sections have no activity details', () => {
    const sections = ['a', 'b', 'c'].map((id) => ({ id, title: id }))
    const state = sectionProgressView(
      'revision',
      sections,
      new Set(['a']),
      new Map([['c', ['Secret question']]]),
    )
    expect(state.percent).toBeCloseTo(100 / 3)
    expect(state.sections.map((s) => s.status)).toEqual(['completed', 'available', 'locked'])
    expect(state.sections[2]?.pending).toEqual(['Conclua a parte anterior'])
    // Os itens TIPADOS (30/09/2026): a seção travada é `locked`; texto cru vira `other`.
    expect(state.sections[2]?.pendingItems).toEqual([
      { kind: 'locked', text: 'Conclua a parte anterior' },
    ])
    expect(state.sections[1]?.pendingItems).toEqual([])
    expect(state.sections[0]?.pendingItems).toEqual([])
    const tipado = sectionProgressView(
      'revision',
      sections,
      new Set(),
      new Map([
        ['a', [{ kind: 'VIDEO_GATE_NOT_WATCHED' as const, text: 'Veja o vídeo' }, 'Solto']],
      ]),
    )
    expect(tipado.sections[0]?.pendingItems).toEqual([
      { kind: 'VIDEO_GATE_NOT_WATCHED', text: 'Veja o vídeo' },
      { kind: 'other', text: 'Solto' },
    ])
    expect(tipado.sections[0]?.pending).toEqual(['Veja o vídeo', 'Solto'])
    // ⚠️ Sem repetidos: um requisito nasce por bloco, e três descobertas obrigatórias viravam três
    // "Termine o experimento" na faixa (review do lote 2).
    const repetido = sectionProgressView(
      'revision',
      sections,
      new Set(),
      new Map([
        [
          'a',
          [
            { kind: 'LEARNING_GATE_INCOMPLETE' as const, text: 'Termine o experimento' },
            { kind: 'LEARNING_GATE_INCOMPLETE' as const, text: 'Termine o experimento' },
            { kind: 'other' as const, text: 'Termine o experimento' },
          ],
        ],
      ]),
    )
    expect(repetido.sections[0]?.pendingItems).toEqual([
      { kind: 'LEARNING_GATE_INCOMPLETE', text: 'Termine o experimento' },
      { kind: 'other', text: 'Termine o experimento' },
    ])
  })
  test('os passos vão só na parte aberta, com os já feitos', () => {
    const passos = [
      { kind: 'VIDEO_GATE_NOT_WATCHED' as const, text: 'Veja o vídeo', done: true },
      { kind: 'project-check' as const, text: 'Cumpra os objetivos', done: false },
    ]
    const state = sectionProgressView(
      'revision',
      ['a', 'b', 'c'].map((id) => ({ id, title: id })),
      new Set(['a']),
      new Map(),
      { steps: new Map(['a', 'b', 'c'].map((id) => [id, passos])) },
    )
    expect(state.sections.map((s) => s.steps)).toEqual([undefined, passos, undefined])
  })
  test('publication rejects missing, foreign and participation-only criteria', () => {
    const section = {
      ...defaultLessonSection('s', 'Começo', ['q']),
      completion: { version: 1 as const, blockIds: ['q'] },
    }
    expect(sectionCompletionIssues([section], [{ id: 'q', content: question }])).toEqual([])
    expect(
      sectionCompletionIssues(
        [{ ...section, completion: { version: 1, blockIds: ['foreign'] } }],
        [{ id: 'q', content: question }],
      ),
    ).not.toEqual([])
    expect(
      sectionCompletionIssues(
        [section, defaultLessonSection('empty', 'Fim', [])],
        [{ id: 'q', content: question }],
      ),
    ).not.toEqual([])
    expect(
      sectionCompletionIssues(
        [section],
        [
          {
            id: 'q',
            content: {
              ...question,
              activity: {
                type: 'prediction',
                choices: question.checkpoint?.choices,
                outcome: 'Observe.',
              },
              checkpoint: undefined,
            },
          },
        ],
      ),
    ).not.toEqual([])
  })
  test('a shared project can be used early but delivery belongs to closing', () => {
    const first = {
      ...defaultLessonSection('a', 'Construir', ['q']),
      workspaceBlockId: 'project',
      completion: { version: 1 as const, blockIds: ['q'] },
    }
    const last = {
      ...defaultLessonSection('b', 'Enviar', ['project']),
      intent: 'closing' as const,
      completion: { version: 1 as const, blockIds: ['project'] },
    }
    const blocks = [
      { id: 'q', content: question },
      { id: 'project', content: { kind: 'studio' } },
    ]
    expect(sectionCompletionIssues([first, last], blocks)).toEqual([])
    expect(sectionCompletionIssues([{ ...last, intent: 'application' }], blocks)).not.toEqual([])
  })
  test.each(['studio', 'pinta'])('the %s delivery must close the actual section order', (kind) => {
    const first = {
      ...defaultLessonSection('a', 'Construir', ['q']),
      workspaceBlockId: 'project',
      completion: { version: 1 as const, blockIds: ['q'] },
    }
    const last = {
      ...defaultLessonSection('b', 'Enviar', ['project']),
      intent: 'closing' as const,
      completion: { version: 1 as const, blockIds: ['project'] },
    }
    const blocks = [
      { id: 'q', content: question },
      { id: 'project', content: { kind } },
    ]
    expect(sectionCompletionIssues([first, last], blocks)).toEqual([])
    expect(sectionCompletionIssues([last, first], blocks)).toContainEqual({
      sectionId: last.id,
      message:
        'Coloque a entrega antes do quiz final, em Entrega e compartilhamento, ou no último Fechamento.',
    })
    // Delivery is still mandatory when the author selects another checkpoint as evidence.
    const early = {
      ...last,
      blockIds: ['project', 'q'],
      completion: { version: 1 as const, blockIds: ['q'] },
    }
    const later = {
      ...defaultLessonSection('c', 'Continuar', ['other']),
      completion: { version: 1 as const, blockIds: ['other'] },
    }
    expect(
      sectionCompletionIssues([early, later], [...blocks, { id: 'other', content: question }]),
    ).toContainEqual({
      sectionId: early.id,
      message:
        'Coloque a entrega antes do quiz final, em Entrega e compartilhamento, ou no último Fechamento.',
    })
    expect(
      sectionCompletionIssues(
        [{ ...early, intent: 'exploration' }, later],
        [
          { id: 'q', content: question },
          { id: 'other', content: question },
          { id: 'project', content: { kind, purpose: 'experiment' } },
        ],
      ),
    ).toEqual([])
  })
})
