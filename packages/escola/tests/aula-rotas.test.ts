import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/**
 * A4: as rotas que a aula chama (`/api/members/lessons/...`, os anexos, as criações, o Estúdio, o
 * Pinta, a voz, as imagens da aula e a casca da prévia do Clássico) são as MESMAS do Família: cada
 * `route.ts` do Escola é o mesmo atalho de 1 a 3 linhas para `shell.routes.*` do member-shell,
 * byte a byte. Nada de cópia da lógica. Ficam de fora, de propósito, o Compartilhar no Mural e o
 * Estúdio livre (a professora guarda os projetos com ela, e o Escola não tem o Estúdio livre).
 */
const APP = join(import.meta.dir, '..', 'src', 'app')
const FAMILIA = join(import.meta.dir, '..', '..', 'familia', 'src', 'app')

/** As pastas de rotas de aula do Família que o Escola reaproveita. */
const LESSON_ROOTS = [
  'api/members/courses/[slug]/lessons',
  'api/members/courses/[slug]/rating',
  'api/members/lessons',
  'api/cursos',
  'api/creations',
  'api/studio',
  'api/pinta',
  'api/lesson-visuals',
  'api/voice',
  'api/members/ai-credits',
  'v1/classic-shell',
]
/** Fora do Escola: publicar no Mural e o Estúdio livre (dependências e build livre do Pro). */
const LEFT_OUT = [
  'api/studio/publication/route.ts',
  'api/studio/publish/route.ts',
  'api/studio/publish-standalone/route.ts',
  'api/studio/remix/route.ts',
  'api/studio/pro-runtime/dependencies/route.ts',
  'api/studio/pro-runtime/free-build/route.ts',
]
/** O Pro da aula usa o mesmo construtor do Família com o `shell` deste app. */
const OWN = 'api/studio/pro-runtime/build/route.ts'

function routes(root: string, base: string): string[] {
  const dir = join(base, root)
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...routes(relative(base, path), base))
    else if (name === 'route.ts') out.push(relative(base, path).split(sep).join('/'))
  }
  return out
}
const familia = LESSON_ROOTS.flatMap((root) => routes(root, FAMILIA)).sort()
const escola = LESSON_ROOTS.flatMap((root) => routes(root, APP)).sort()

describe('A4: as rotas da aula no Escola', () => {
  test('cada rota de aula do Família existe no Escola com o mesmo atalho, menos as de fora', () => {
    expect(familia.length).toBeGreaterThan(60)
    const expected = familia.filter((path) => !LEFT_OUT.includes(path))
    expect(escola).toEqual(expected)
    for (const path of expected) {
      if (path === OWN) continue
      const mine = readFileSync(join(APP, path), 'utf8').replaceAll('\r\n', '\n')
      const theirs = readFileSync(join(FAMILIA, path), 'utf8').replaceAll('\r\n', '\n')
      expect({ path, igual: mine === theirs }).toEqual({ path, igual: true })
    }
  })

  test('os atalhos só reexportam o shell deste app ou o member-shell (nenhuma lógica própria)', () => {
    for (const path of escola) {
      const text = readFileSync(join(APP, path), 'utf8')
      const imports = [...text.matchAll(/from '([^']+)'/g)].map((match) => match[1])
      for (const source of imports)
        expect({
          path,
          source,
          ok: source === '@/server/shell' || source?.startsWith('@sistemazero/member-shell/'),
        }).toEqual({
          path,
          source,
          ok: true,
        })
    }
  })

  test('as principais chamadas da aula têm rota (concluir, posição, quiz, Estúdio, anexo, certificado)', () => {
    for (const path of [
      'api/members/lessons/[lessonId]/complete/route.ts',
      'api/members/lessons/[lessonId]/position/route.ts',
      'api/members/lessons/[lessonId]/navigation/route.ts',
      'api/members/lessons/[lessonId]/blocks/[blockId]/quiz-attempts/route.ts',
      'api/members/lessons/[lessonId]/blocks/[blockId]/studio-submission/route.ts',
      'api/members/lessons/[lessonId]/blocks/[blockId]/pinta-submission/route.ts',
      'api/members/lessons/[lessonId]/blocks/[blockId]/molda-submission/route.ts',
      'api/members/lessons/[lessonId]/blocks/[blockId]/certificate/route.ts',
      'api/members/lessons/[lessonId]/sections/[sectionId]/project-check/route.ts',
      'api/cursos/[slug]/aulas/[lessonId]/anexos/[attachmentId]/route.ts',
      'api/creations/[tool]/[itemId]/route.ts',
      'api/studio/pro-runtime/build/route.ts',
      'v1/classic-shell/1.html/route.ts',
    ])
      expect({ path, existe: existsSync(join(APP, path)) }).toEqual({ path, existe: true })
    // O certificado da trilha baixa pela rota da A3 (a mesma do Família).
    expect(existsSync(join(APP, 'api/certificates/[id]/download/route.ts'))).toBe(true)
    for (const path of LEFT_OUT)
      expect({ path, existe: existsSync(join(APP, path)) }).toEqual({ path, existe: false })
  })

  test('o Pro da aula: o construtor do member-shell, adulto, com a aula e a sessão deste app', () => {
    const text = readFileSync(join(APP, OWN), 'utf8')
    expect(text).toContain('createLessonProRuntimeBuild')
    expect(text).toContain("audience: 'adult'")
    expect(text).toContain('getLesson: shell.members.getLesson')
    expect(text).toContain('openLessonStudio: shell.members.openLessonStudio')
    expect(text).toContain('getSession: shell.session.getSession')
  })
})
