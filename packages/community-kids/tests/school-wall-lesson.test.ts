import { describe, expect, test } from 'bun:test'
import { parseLessonBlock } from '@sistemazero/member-shell/lib/lesson-block-content'
import type { LessonBlockView } from '@sistemazero/member-shell/lib/types'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'
import { schoolLessonSendsToWall } from '../src/lib/school-wall-lesson'

/**
 * Revisão final: a aula do tablet tem um jogo que pode ir ao mural da escola? A mesma régua do botão
 * "Mandar para o mural da escola" do bloco do Estúdio, com a vitrine ligada pelo admin, e o aluno
 * com o perfil da escola (o perfil da família no tablet não manda ao mural). D2: blocos, JavaScript,
 * Python e Pro vão com a mesma régua.
 */
// O projeto clássico (blocos e JavaScript) que o player aceita.
const blocks = {
  id: 'p1',
  name: 'O farol que pisca',
  createdAt: 1,
  updatedAt: 1,
  mode: 'blocks',
  files: { 'index.html': '<!doctype html>', 'style.css': '', 'script.js': '' },
  extraFiles: [],
  assets: [],
  ir: { version: 2, html: [], css: [], behavior: { start: [], events: [], loops: [] } },
  blocksState: { blocks: { languageVersion: 0, blocks: [] } },
  installedExtensions: [],
}
function studio(
  initialProject: Record<string, unknown>,
  showcase?: { enabled: boolean },
): LessonBlockView {
  return {
    id: crypto.randomUUID(),
    kind: 'studio',
    sortOrder: 0,
    content: { kind: 'studio', initialProject, ...(showcase ? { showcase } : {}) },
  }
}

describe('o jogo da aula que vai ao mural da escola', () => {
  test('o Estúdio de blocos ou JavaScript com a vitrine ligada vai', () => {
    expect(
      schoolLessonSendsToWall({
        tabletLessonDrafts: 'available',
        blocks: [studio(blocks, { enabled: true })],
      }),
    ).toBe(true)
  })

  test('D2: o Python (Clássico e Pro) e o Estúdio Pro com a vitrine ligada também vão', () => {
    for (const [language, kind] of [
      ['python', 'classic'],
      ['python', 'pro'],
      ['javascript', 'pro'],
    ] as const) {
      // Sem a capa do fixture (a capa aponta para um material que a aula não traz).
      const { coverAssetName: _capa, ...fixture } = documentFixture(language, kind)
      const project = { ...fixture, assets: [] }
      expect({
        language,
        kind,
        vai: schoolLessonSendsToWall({
          tabletLessonDrafts: 'available',
          blocks: [studio(project, { enabled: true })],
        }),
      }).toEqual({ language, kind, vai: true })
      // Sem a vitrine, não vai (a mesma régua do Clássico).
      expect(
        schoolLessonSendsToWall({
          tabletLessonDrafts: 'available',
          blocks: [studio(project)],
        }),
      ).toBe(false)
    }
  })

  test('D2: o bloco com a extensão em construção (o Multiplayer escondido) não vai', () => {
    const multiplayer = {
      ...blocks,
      installedExtensions: [{ id: 'multiplayer', version: '0.1.0', installedAt: 1 }],
    }
    const block = studio(multiplayer, { enabled: true })
    const lesson = { tabletLessonDrafts: 'available' as const, blocks: [block] }
    // O parser monta o bloco (ele existe na aula); quem recusa é a régua da extensão escondida.
    expect(parseLessonBlock(block) !== null).toBe(true)
    expect(schoolLessonSendsToWall(lesson)).toBe(false)
  })

  test('sem vitrine, perfil da família ou sem Estúdio, não vai', () => {
    const cases = [
      { tabletLessonDrafts: 'available' as const, blocks: [studio(blocks)] },
      { tabletLessonDrafts: 'available' as const, blocks: [studio(blocks, { enabled: false })] },
      {
        tabletLessonDrafts: 'family_profile' as const,
        blocks: [studio(blocks, { enabled: true })],
      },
      {
        tabletLessonDrafts: 'available' as const,
        blocks: [{ id: 'q', kind: 'quiz', sortOrder: 0, content: { kind: 'quiz', questions: [] } }],
      },
    ]
    for (const lesson of cases) expect(schoolLessonSendsToWall(lesson)).toBe(false)
  })
})
