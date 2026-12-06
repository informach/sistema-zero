import { describe, expect, test } from 'bun:test'
import { schoolLessonSendsToWall } from '../src/lib/school-wall-lesson'

/**
 * Revisão final: a aula do tablet tem um jogo que pode ir ao mural da escola? A mesma régua do botão
 * "Mandar para o mural da escola" do bloco do Estúdio: blocos ou JavaScript (o Clássico), com a
 * vitrine ligada pelo admin, e o aluno com o perfil da escola (o perfil da família no tablet não
 * manda ao mural).
 */
// O projeto clássico (blocos e JavaScript) que o player aceita; Python e Pro são marcados por cima.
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
function studio(initialProject: Record<string, unknown>, showcase?: { enabled: boolean }) {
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

  test('sem vitrine, Python, Pro, perfil da família ou sem Estúdio, não vai', () => {
    const cases = [
      { tabletLessonDrafts: 'available' as const, blocks: [studio(blocks)] },
      { tabletLessonDrafts: 'available' as const, blocks: [studio(blocks, { enabled: false })] },
      {
        tabletLessonDrafts: 'available' as const,
        blocks: [studio({ ...blocks, programmingLanguage: 'python' }, { enabled: true })],
      },
      {
        tabletLessonDrafts: 'available' as const,
        blocks: [studio({ ...blocks, kind: 'pro' }, { enabled: true })],
      },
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
