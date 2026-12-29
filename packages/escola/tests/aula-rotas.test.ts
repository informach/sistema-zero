import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/**
 * A4: as rotas que a aula chama (`/api/members/lessons/...`, os anexos, as criações, o Estúdio da
 * aula, o Pinta, as imagens da aula e a casca da prévia do Clássico) são as MESMAS do Família: cada
 * `route.ts` do Escola é o mesmo atalho de 1 a 3 linhas para `shell.routes.*` do member-shell,
 * byte a byte. Nada de cópia da lógica.
 *
 * Revisão da A4: só ficam as rotas que o player da aula chama do navegador NO ESCOLA (conferido no
 * member-shell com grep, 05/12/2026). Ficam de fora, de propósito: publicar no Mural e o jogo
 * publicado (público, sem login), a limpeza S2S da moderação do Mural e das reservas da publicação,
 * o Estúdio livre (opções, runtime livre, testes do Pro livre, XP de criar, exemplos grandes, tutor
 * Zappy e créditos), a medida dos mundos (só a equipe, página do Família), o Pinta livre (pedido de
 * ajuda da recuperação), a voz (a narração é do Pensa e do tutor do Estúdio livre; a fala só aparece
 * com `voiceInput`, que o Escola não liga) e o "Preciso de ajuda" (`helpRequests: false`).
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
/** Fora do Escola: o que o player da aula não chama no Escola (ver o comentário acima). */
const TRANSCRIPTS = 'api/members/courses/[slug]/lessons/[lessonId]/transcripts/route.ts'
const LEFT_OUT = [
  // A leitura da Mesa da família é da área adulta. O player da formação não a chama.
  TRANSCRIPTS,
  // Publicar no Mural, o jogo publicado e as limpezas S2S da publicação e da moderação.
  'api/studio/publication/route.ts',
  'api/studio/publish/route.ts',
  'api/studio/publish-standalone/route.ts',
  'api/studio/remix/route.ts',
  'api/studio/describe/route.ts',
  'api/studio/play/[id]/route.ts',
  'api/studio/public-runtime/route.ts',
  'api/studio/cleanup/route.ts',
  'api/studio/reservation-cleanup/route.ts',
  // O Estúdio livre (o Pro livre, as opções, o XP de criar, os exemplos grandes, o tutor Zappy).
  'api/studio/pro-runtime/dependencies/route.ts',
  'api/studio/pro-runtime/free-build/route.ts',
  'api/studio/free-options/route.ts',
  'api/studio/free-runtime/route.ts',
  'api/studio/student-tests/route.ts',
  'api/studio/activity/route.ts',
  'api/studio/example-files/[...caminho]/route.ts',
  'api/studio/zappy/route.ts',
  'api/studio/zappy/build/route.ts',
  'api/studio/zappy/feedback/route.ts',
  'api/studio/zappy/messages/route.ts',
  'api/members/ai-credits/route.ts',
  // A medida dos mundos grandes (só a equipe, página do Família).
  'api/studio/world-measurement/route.ts',
  // O Pinta livre (o pedido de ajuda da recuperação vai para os Recados).
  'api/pinta/recovery-help/route.ts',
  // A voz: a narração não está na aula, e a fala só aparece com `voiceInput` (o Escola não liga).
  'api/voice/narrate/route.ts',
  'api/voice/transcribe/route.ts',
  // O "Preciso de ajuda" da parte (`helpRequests: false`: o Escola não tem Recados).
  'api/members/lessons/[lessonId]/section-help/route.ts',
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
  test('a transcrição da Mesa usa o leitor do Família e não abre uma rota no Escola', () => {
    expect(readFileSync(join(FAMILIA, TRANSCRIPTS), 'utf8')).toContain(
      'export const { GET } = shell.routes.lessonTranscripts',
    )
    expect(existsSync(join(APP, TRANSCRIPTS))).toBe(false)
  })

  test('cada rota de aula do Família existe no Escola com o mesmo atalho, menos as de fora', () => {
    expect(familia.length).toBeGreaterThan(60)
    // Cada rota de fora existe no Família (a lista não envelhece em silêncio).
    for (const path of LEFT_OUT)
      expect({ path, noFamilia: familia.includes(path) }).toEqual({ path, noFamilia: true })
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
          ok:
            source === '@/server/shell' ||
            source === '@/server/shell-context' ||
            source?.startsWith('@sistemazero/member-shell/'),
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

  // Revisão da A4: no Escola a `APP_PUBLIC_URL` é a base do Família (o QR do certificado leva ao
  // `/validar` de lá). As rotas do member-shell que a leem como a PRÓPRIA origem não podem existir
  // aqui: publicar no Mural, o Estúdio livre do Pro, o OpenRouter e os arquivos do avatar e da morada.
  test('nenhuma rota do Escola lê a APP_PUBLIC_URL como a própria origem', () => {
    for (const path of routes('api', APP)) {
      const text = readFileSync(join(APP, path), 'utf8')
      for (const name of [
        'studioPublish',
        'studioPublication',
        'studioRemix',
        'studioOpenRouter',
        'avatarFile',
        'moradaFile',
        'free-pro-toolchain',
      ])
        expect({ path, name, usa: text.includes(name) }).toEqual({ path, name, usa: false })
    }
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
