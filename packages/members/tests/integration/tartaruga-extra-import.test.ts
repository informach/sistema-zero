import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { isLearningManifest, manifestoParaDestino } from '@sistemazero/core/learning'
import { loadStudioAuthoringPolicy } from '../../src/infrastructure/config/studio-authoring-policy'
import { draftRequest, readDraft } from '../draft-authoring-helpers'
import { buildApp, seedSampleCourse } from '../helpers'

/** O catálogo do Estúdio publicado em staging e produção (`STUDIO_AUTHORING_POLICY_SHA256`). */
const CATALOGO_PUBLICADO = '022e5b54bce19be4a83b90fad0049b8d951e0d88d9e9cdb2eb6a896bf17544d8'

// O extra do Construtor "A Tartaruga", o primeiro curso em Python: as duas aulas importam e
// reimportam com os mesmos ids, e o bloco do Estúdio chega com o projeto Python, a curadoria dos
// blocos Python e os objetivos de projeto Python. O seed só reserva a `aula-1`: a `aula-2` é criada
// no Admin antes de importar (aqui, a segunda aula do curso de exemplo). A política de autoria é a do
// catálogo publicado: ela aceita a release, a extensão Turtle, o nível 1, os modos e a paleta.
for (const audience of ['kids', 'adult'] as const)
  test(`A Tartaruga ${audience}: as duas aulas importam e reimportam com o Estúdio Python`, async () => {
    const studioAuthoringPolicy = await loadStudioAuthoringPolicy({
      STUDIO_AUTHORING_POLICY_SHA256: CATALOGO_PUBLICADO,
    })
    if (!studioAuthoringPolicy) throw Error('Catálogo publicado ausente')
    const env = buildApp({ requireAdmin: true, studioAuthoringPolicy })
    const slug = `jornada-construtor-extra-2${audience === 'adult' ? '-adulto' : ''}`
    const course = seedSampleCourse(env.courses, slug, 'published', audience)
    for (const [index, lessonSlug] of (['aula-1', 'aula-2'] as const).entries()) {
      const lessonId = course.lessonIds[index]!
      const lesson = env.courses.lessons.find((l) => l.id === lessonId)!
      lesson.slug = lessonSlug
      const authored: unknown = await Bun.file(
        resolve(
          import.meta.dirname,
          `../../../../docs/aulas-interativas/construtor/a-tartaruga/tartaruga-${lessonSlug}.manifesto.json`,
        ),
      ).json()
      if (!isLearningManifest(authored)) throw Error('Autoria inválida')
      const document = manifestoParaDestino(authored, { courseSlug: slug, lessonSlug })
      const request = (action: string, body: unknown) =>
        env.app.handle(
          new Request(`http://localhost/members/admin/lessons/${lessonId}/${action}`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
              'x-auth-user-role': 'admin',
              'x-auth-user-status': 'active',
            },
            body: JSON.stringify(body),
          }),
        )
      let firstIds: string[] = []
      for (let round = 0; round < 2; round++) {
        const preview = await request('import-preview', { document, mode: 'preserve' })
        const proposal = (await preview.json()) as { fingerprint: string }
        expect(preview.status, JSON.stringify(proposal)).toBe(200)
        const applied = await request('import-learning', {
          document,
          mode: 'preserve',
          expectedFingerprint: proposal.fingerprint,
          operationId: randomUUID(),
        })
        expect(applied.status, await applied.text()).toBe(200)
        const draft = await readDraft(env.app, lessonId)
        const ids = draft.document.blocks.map((b) => b.id)
        if (round === 0) firstIds = ids
        else expect(ids).toEqual(firstIds)
        const studio = draft.document.blocks
          .map((b) => b.content as Record<string, unknown>)
          .find((c) => c.kind === 'studio')
        expect(studio?.pythonLevel).toBe(1)
        expect(studio?.allowedModes).toEqual(['blocks', 'bridge'])
        const initial = studio?.initialProject as {
          programmingLanguage?: string
          installedExtensions?: { id: string }[]
        }
        expect(initial.programmingLanguage).toBe('python')
        expect(initial.installedExtensions?.map((e) => e.id)).toEqual(['python-turtle'])
        const checks = draft.document.sections.flatMap(
          (s) =>
            (s as { completion?: { projectChecks?: { programmingLanguage?: string }[] } })
              .completion?.projectChecks ?? [],
        )
        expect(checks.length).toBeGreaterThan(2)
        expect(checks.every((c) => c.programmingLanguage === 'python')).toBe(true)
      }
      // O "Conferir" pode acusar os vídeos ainda não gravados, mas nunca o projeto nem os objetivos.
      const draft = await readDraft(env.app, lessonId)
      const res = await draftRequest(env.app, lessonId, '/validate', 'POST', {
        expectedRevision: draft.revision,
        operationId: randomUUID(),
        readyVideoIds: [],
      })
      expect(res.status).toBe(200)
      const issues = (await res.json()) as { message: string }[]
      expect(issues.some((issue) => /vídeo pendente/i.test(issue.message))).toBe(true)
      expect(issues.some((issue) => issue.message.includes('Em Material do curso'))).toBe(false)
      expect(
        issues.filter((i) => /objetivo|projeto|python|estúdio/i.test(i.message)),
        JSON.stringify(issues),
      ).toEqual([])
    }
  })
