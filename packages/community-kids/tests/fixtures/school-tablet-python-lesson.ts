import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { studioPythonRuntimeRoute } from '@sistemazero/core/studio/python-runtime-distribution'
import { pythonEnvironmentFixture } from '../../../studio/src/state/fixtures/pythonEnvironment'
import type { LessonDetailView } from '../../src/lib/types'

/**
 * C2b: a aula com o projeto Python do Estúdio no tablet, a mesma na prova de navegador
 * (`school-tablet-browser.tsx`, `tests/escola-aula-browser.mjs`) e na montagem em happy-dom
 * (`tests/school-lesson-player.test.tsx`). O que depende de bytes do catálogo do ambiente (a aula, o
 * vínculo do projeto e a decisão do ambiente) é respondido aqui, com as funções do core, na forma
 * que o BFF do crachá entrega (`school_tablet_session_v1`, só a sessão, nunca o perfil). Transporte
 * controlado: NÃO é aceite do Members nem do BFF (provas próprias).
 */
export const AULA_PYTHON = 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2'
export const BLOCO_PYTHON = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2'
export const BLOCO_GALERIA = 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2'
export const COURSE_SLUG = 'a-chave-do-farol'

export async function schoolPythonLesson(sessionId: string) {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const initialProject = { ...project, id: BLOCO_PYTHON }
  const baselineId = 'b'.repeat(64)
  const lesson = {
    id: AULA_PYTHON,
    slug: AULA_PYTHON,
    title: 'O farol em Python',
    courseSlug: COURSE_SLUG,
    moduleId: 'unidade',
    estimatedMinutes: 40,
    completed: false,
    positionSeconds: null,
    attachments: [],
    blocks: [
      {
        id: BLOCO_PYTHON,
        kind: 'studio',
        sortOrder: 1,
        blockRevision: 'p'.repeat(32),
        content: {
          kind: 'studio',
          initialProject,
          pythonLevel: 2,
          showcase: { enabled: true, title: 'Meu farol' },
        },
      },
      {
        id: BLOCO_GALERIA,
        kind: 'pinta',
        sortOrder: 2,
        blockRevision: 'g'.repeat(32),
        content: { kind: 'pinta', gallery: { minItems: 1, maxItems: 2 } },
      },
    ],
  } as unknown as LessonDetailView
  const context = {
    id: baselineId,
    blockId: BLOCO_PYTHON,
    lessonId: AULA_PYTHON,
    bound: true,
    readOnly: false,
    configuration: { initialProject, pythonLevel: 2 },
  }
  /** A resposta da página para o caminho pedido, ou `null` (o servidor da prova responde). */
  async function answer(path: string, init: RequestInit | undefined, origin: string) {
    if (path === `/api/escola/membros/courses/${COURSE_SLUG}/lessons/${AULA_PYTHON}`)
      return Response.json(lesson)
    if (path.startsWith(`/api/escola/aulas/${AULA_PYTHON}/rascunhos/`))
      return Response.json({ item: null })
    if (path === `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-context`)
      return Response.json(context)
    if (
      path === `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-runtime`
    ) {
      const body = JSON.parse(String(init?.body)) as {
        operation: 'analyze' | 'execute' | 'python-repl'
        revision: string
        subject: { id: string; runtime: { manifestSha256: string } }
      }
      const issuedAt = Date.now()
      return Response.json({
        version: 1,
        actor: {
          userId: sessionId,
          accountId: null,
          school: { purpose: 'school_tablet_session_v1', sessionId },
        },
        context: { kind: 'lesson', lessonId: AULA_PYTHON, blockId: BLOCO_PYTHON, baselineId },
        projectId: body.subject.id,
        revision: body.revision,
        subjectSha256: await sha256Hex(canonicalJson(body.subject)),
        runtime: body.subject.runtime,
        releaseStatus: 'active',
        operation: body.operation,
        capabilities:
          body.operation === 'analyze' ? ['edit', 'export-source'] : ['edit', 'execute'],
        grantedExtensionIds: [],
        catalog: environment.catalog,
        blockIds: ['py_print'],
        curation: { pythonLevel: 2 },
        frame: {
          url: `${origin}${studioPythonRuntimeRoute(body.subject.runtime.manifestSha256)}frame.html`,
          allowedOrigins: [origin],
        },
        issuedAt,
        expiresAt: issuedAt + 30_000,
      })
    }
    // A análise da linguagem sem o serviço configurado, como o BFF responde (o editor segue).
    if (path.startsWith('/api/escola/python-language'))
      return Response.json({ error: { code: 'PYTHON_ANALYSIS_UNAVAILABLE' } }, { status: 503 })
    return null
  }
  return { lesson, answer }
}
