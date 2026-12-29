import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { Project } from '@sistemazero/studio'
import { useState } from 'react'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// Os editores reais travam o projeto inicial no mount. Os doubles mantêm essa
// semântica: o teste só vê a versão nova se o viewer realmente REMONTAR o embed.
mock.module('@/components/studio/studio-embed', () => ({
  StudioEmbed: ({ initialProject }: { initialProject: Project }) => {
    const [mountedProject] = useState(initialProject)
    return <div data-testid="studio-project">{mountedProject.name}</div>
  },
}))
mock.module('@/components/pinta/pinta-embed', () => ({
  PintaEmbed: () => <div data-testid="pinta-project" />,
}))
mock.module('../../src/app/admin/membros/cursos/[courseId]/teacher-thread-panel', () => ({
  TeacherThreadPanel: () => <div data-testid="teacher-thread" />,
}))

const actualProfessorCounts = await import('@/components/admin/professor-counts-store')
let refreshCalls = 0
mock.module('@/components/admin/professor-counts-store', () => ({
  ...actualProfessorCounts,
  refreshProfessorCounts: () => {
    refreshCalls += 1
  },
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { StudioSubmissionViewer } = await import(
  '../../src/app/admin/membros/cursos/[courseId]/studio-submission-viewer'
)

function project(name: string): Project {
  return {
    id: 'project-1',
    name,
    createdAt: 1,
    updatedAt: 1,
    mode: 'blocks',
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    assets: [],
    ir: null,
    blocksState: null,
    installedExtensions: [],
  }
}

function buttonWithText(text: string): HTMLButtonElement | null {
  return (
    Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === text,
    ) ?? null
  )
}

async function waitForElement<T>(find: () => T | null): Promise<T> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const found = find()
    if (found) return found
    await act(async () => {
      // Native project admission can finish on the event loop, beyond the microtask queue.
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
  throw new Error('Elemento esperado não apareceu depois de esvaziar a fila de updates.')
}

afterEach(() => {
  refreshCalls = 0
  document.body.replaceChildren()
})

describe('restauração no viewer da entrega', () => {
  test('após o swap recarrega o detalhe e remonta o editor com a versão restaurada', async () => {
    const calls: Array<{ path: string; method: string }> = []
    let detailRequest = 0
    const originalFetch = globalThis.fetch
    const viewerFetch = Object.assign(
      async (input: URL | RequestInfo, init?: RequestInit | BunFetchRequestInit) => {
        const path = String(input)
        const method = init?.method ?? 'GET'
        calls.push({ path, method })

        if (path === '/api/members/blocks/bloco-1/studio-submissions/aluno-1') {
          detailRequest += 1
          return Response.json({
            project: project(detailRequest === 1 ? 'Versão atual' : 'Versão restaurada'),
            submittedAt:
              detailRequest === 1 ? '2026-08-18T12:00:00.000Z' : '2026-08-17T12:00:00.000Z',
            previousSubmittedAt:
              detailRequest === 1 ? '2026-08-17T12:00:00.000Z' : '2026-08-18T12:00:00.000Z',
            score: null,
            results: null,
            checkedAt: null,
            passed: false,
            message: null,
            reviewedAt: null,
            reviewed: false,
          })
        }
        if (
          path === '/api/members/studio-submissions/bloco-1/aluno-1/restore-previous' &&
          method === 'POST'
        ) {
          return Response.json({ restored: true })
        }
        throw new Error(`Fetch inesperado: ${method} ${path}`)
      },
      {
        preconnect: (
          _url: string | URL,
          _options?: { dns?: boolean; tcp?: boolean; http?: boolean; https?: boolean },
        ) => {},
      },
    ) satisfies typeof fetch
    globalThis.fetch = viewerFetch

    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    try {
      await act(async () => {
        root.render(
          <StudioSubmissionViewer
            open
            onClose={() => {}}
            blockId="bloco-1"
            userId="aluno-1"
            studentName="Aluno"
            audience="kids"
            courseId="curso-1"
            lessonId="aula-1"
            lessonTitle="Aula 1"
          />,
        )
      })

      await waitForElement(() =>
        document.querySelector('[data-testid="studio-project"]')?.textContent === 'Versão atual'
          ? document.querySelector<HTMLElement>('[data-testid="studio-project"]')
          : null,
      )

      const restoreButton = await waitForElement(() => buttonWithText('Restaurar versão anterior'))
      await act(async () => restoreButton.click())

      const confirmButton = await waitForElement(() => buttonWithText('Restaurar'))
      await act(async () => {
        confirmButton.click()
        await Promise.resolve()
      })

      await waitForElement(() =>
        document.querySelector('[data-testid="studio-project"]')?.textContent ===
        'Versão restaurada'
          ? document.querySelector<HTMLElement>('[data-testid="studio-project"]')
          : null,
      )

      expect(calls).toEqual([
        {
          path: '/api/members/blocks/bloco-1/studio-submissions/aluno-1',
          method: 'GET',
        },
        {
          path: '/api/members/studio-submissions/bloco-1/aluno-1/restore-previous',
          method: 'POST',
        },
        {
          path: '/api/members/blocks/bloco-1/studio-submissions/aluno-1',
          method: 'GET',
        },
      ])
      expect(refreshCalls).toBe(1)
    } finally {
      globalThis.fetch = originalFetch
      await act(async () => root.unmount())
      container.remove()
    }
  })
})

describe('recado falado (14/10/2026)', () => {
  async function renderDetail(message: string | null, messageSpoken?: boolean) {
    const originalFetch = globalThis.fetch
    globalThis.fetch = Object.assign(
      async (input: URL | RequestInfo) => {
        const path = String(input)
        if (path === '/api/members/blocks/bloco-1/studio-submissions/aluno-1') {
          return Response.json({
            project: project('Projeto'),
            submittedAt: '2026-10-14T12:00:00.000Z',
            score: null,
            results: null,
            checkedAt: null,
            passed: false,
            message,
            ...(messageSpoken === undefined ? {} : { messageSpoken }),
            reviewedAt: null,
            reviewed: false,
          })
        }
        throw new Error(`Fetch inesperado: ${path}`)
      },
      { preconnect: () => {} },
    ) as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <StudioSubmissionViewer
          open
          onClose={() => {}}
          blockId="bloco-1"
          userId="aluno-1"
          studentName="Aluno"
          audience="kids"
          courseId="curso-1"
          lessonId="aula-1"
          lessonTitle="Aula 1"
        />,
      )
    })
    await waitForElement(() => document.querySelector('[data-testid="studio-project"]'))
    return async () => {
      globalThis.fetch = originalFetch
      await act(async () => root.unmount())
      container.remove()
    }
  }

  test('o recado que veio da fala ganha o selo "falado", lido como transcrito automaticamente', async () => {
    const cleanup = await renderDetail('meu personagem não pula', true)
    try {
      const text = document.body.textContent ?? ''
      expect(text).toContain('meu personagem não pula')
      expect(text).toContain('falado')
      expect(text).toContain('transcrito automaticamente')
    } finally {
      await cleanup()
    }
  })

  test('recado escrito e members antigo (sem o campo) não mostram o selo', async () => {
    for (const spoken of [false, undefined]) {
      const cleanup = await renderDetail('escrevi isto', spoken)
      try {
        expect(document.body.textContent).toContain('escrevi isto')
        expect(document.body.textContent).not.toContain('falado')
      } finally {
        await cleanup()
      }
    }
  })
})

describe('entrega do bloco de Molda (29/11/2026)', () => {
  test('mostra o resumo do modelo 3D e baixa o JSON entregue', async () => {
    const { createLessonSceneDocument, sceneToJson, sceneTriangleCount } = await import(
      '@sistemazero/molda/scene-document'
    )
    const document3d = createLessonSceneDocument({
      start: { kind: 'template', templateId: 'carro' },
      modelName: 'meu-carro',
    })
    const scene = JSON.parse(JSON.stringify(sceneToJson(document3d)))
    const originalFetch = globalThis.fetch
    globalThis.fetch = Object.assign(
      async (input: URL | RequestInfo) => {
        const path = String(input)
        if (path === '/api/members/blocks/bloco-1/studio-submissions/aluno-1') {
          return Response.json({
            project: scene,
            submittedAt: '2026-11-29T12:00:00.000Z',
            score: null,
            results: null,
            checkedAt: null,
            passed: false,
            message: null,
            reviewedAt: null,
            reviewed: false,
          })
        }
        throw new Error(`Fetch inesperado: ${path}`)
      },
      { preconnect: () => {} },
    ) as typeof fetch
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    const blobs: Blob[] = []
    URL.createObjectURL = (blob: Blob) => {
      blobs.push(blob)
      return 'blob:modelo'
    }
    URL.revokeObjectURL = () => {}
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => {
        root.render(
          <StudioSubmissionViewer
            open
            onClose={() => {}}
            blockId="bloco-1"
            userId="aluno-1"
            studentName="Aluno"
            audience="kids"
            courseId="curso-1"
            lessonId="aula-1"
            lessonTitle="Aula 1"
          />,
        )
      })
      const baixar = await waitForElement(() => buttonWithText('Baixar modelo (.json)'))
      const text = document.body.textContent ?? ''
      expect(text).toContain('Modelo 3D no Molda: meu-carro')
      expect(text).toContain(sceneTriangleCount(document3d).toLocaleString('pt-BR'))
      expect(document.querySelector('[data-testid="studio-project"]') === null).toBe(true)
      expect(document.querySelector('[data-testid="pinta-project"]') === null).toBe(true)
      await act(async () => baixar.click())
      expect(blobs).toHaveLength(1)
      expect(JSON.parse(await (blobs[0] as Blob).text())).toEqual(scene)
    } finally {
      globalThis.fetch = originalFetch
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test('um modelo de uma versão futura do Molda não abre como projeto do Estúdio', async () => {
    // 5 = o Arquiteto (17/12/2026), 6 = o Visionário (18/12/2026): o futuro passou a ser o 7.
    const future = { kind: 'model', formatVersion: 7, name: 'nave-futura' }
    const originalFetch = globalThis.fetch
    globalThis.fetch = Object.assign(
      async (input: URL | RequestInfo) => {
        const path = String(input)
        if (path === '/api/members/blocks/bloco-1/studio-submissions/aluno-1') {
          return Response.json({
            project: future,
            submittedAt: '2026-11-29T12:00:00.000Z',
            score: null,
            results: null,
            checkedAt: null,
            passed: false,
            message: null,
            reviewedAt: null,
            reviewed: false,
          })
        }
        throw new Error(`Fetch inesperado: ${path}`)
      },
      { preconnect: () => {} },
    ) as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => {
        root.render(
          <StudioSubmissionViewer
            open
            onClose={() => {}}
            blockId="bloco-1"
            userId="aluno-1"
            studentName="Aluno"
            audience="kids"
            courseId="curso-1"
            lessonId="aula-1"
            lessonTitle="Aula 1"
          />,
        )
      })
      await waitForElement(() => buttonWithText('Baixar modelo (.json)'))
      expect(document.body.textContent).toContain('outra versão do Molda (7)')
      expect(document.querySelector('[data-testid="studio-project"]') === null).toBe(true)
    } finally {
      globalThis.fetch = originalFetch
      await act(async () => root.unmount())
      container.remove()
    }
  })
})

describe('revisão pelo contexto factual da conversa', () => {
  async function nativeViewer(conflict = false) {
    const calls: Array<{ path: string; method: string; body: unknown }> = []
    let revision = 'a'.repeat(64),
      reviewed = false,
      name = 'Projeto da conversa'
    const detail = () => ({
      project: project(name),
      submittedAt: '2026-11-29T12:00:00.000Z',
      message: null,
      messageSpoken: false,
      reviewedAt: reviewed ? '2026-11-29T12:01:00.000Z' : null,
      reviewed,
      previousSubmittedAt: '2026-11-28T12:00:00.000Z',
      revision,
    })
    const originalFetch = globalThis.fetch
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit | BunFetchRequestInit) => {
        const path = String(input),
          method = init?.method ?? 'GET',
          body: unknown = init?.body ? JSON.parse(String(init.body)) : null
        calls.push({ path, method, body })
        if (path === '/api/members/teacher-threads/conversa-factual/submission' && method === 'GET')
          return Response.json(detail())
        if (path.endsWith('/submission/review') && method === 'POST') {
          expect(body).toEqual({ expectedRevision: 'a'.repeat(64), reviewed: true })
          reviewed = true
          revision = 'b'.repeat(64)
          return Response.json(detail())
        }
        if (path.endsWith('/submission/restore') && method === 'POST') {
          if (conflict) {
            revision = 'd'.repeat(64)
            name = 'Versão que chegou depois'
            return Response.json(
              { error: { code: 'LEARNING_CONFLICT', message: 'A entrega mudou.' } },
              { status: 409 },
            )
          }
          expect(body).toEqual({ expectedRevision: 'b'.repeat(64) })
          revision = 'c'.repeat(64)
          name = 'Versão anterior restaurada'
          return Response.json(detail())
        }
        throw new Error(`Unexpected private review call ${method} ${path}`)
      },
      { preconnect: () => {} },
    ) satisfies typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <StudioSubmissionViewer
          conversationId="conversa-factual"
          open
          onClose={() => {}}
          blockId="bloco-antigo"
          userId="aluno-contexto"
          studentName="Lia"
          audience="kids"
          courseId="curso"
          lessonId="aula"
          lessonTitle="Aula"
        />,
      ),
    )
    await waitForElement(() => document.querySelector('[data-testid="studio-project"]'))
    return {
      calls,
      async close() {
        globalThis.fetch = originalFetch
        await act(async () => root.unmount())
        container.remove()
      },
    }
  }
  test('leitura, visto e restauração usam conversa e revisão retornada, preservando controles', async () => {
    const fixture = await nativeViewer()
    try {
      const review = await waitForElement(() => buttonWithText('Marcar como visto'))
      await act(async () => review.click())
      await waitForElement(() => buttonWithText('Tirar o visto'))
      const restore = await waitForElement(() => buttonWithText('Restaurar versão anterior'))
      await act(async () => restore.click())
      const confirm = await waitForElement(() => buttonWithText('Restaurar'))
      await act(async () => confirm.click())
      await waitForElement(() =>
        document.querySelector('[data-testid="studio-project"]')?.textContent ===
        'Versão anterior restaurada'
          ? document.querySelector('[data-testid="studio-project"]')
          : null,
      )
      expect(fixture.calls.map((call) => call.path)).toEqual([
        '/api/members/teacher-threads/conversa-factual/submission',
        '/api/members/teacher-threads/conversa-factual/submission/review',
        '/api/members/teacher-threads/conversa-factual/submission/restore',
        '/api/members/teacher-threads/conversa-factual/submission',
      ])
    } finally {
      await fixture.close()
    }
  })
  test('conflito de versão recarrega o projeto atual e não repete o swap automaticamente', async () => {
    const fixture = await nativeViewer(true)
    try {
      const restore = await waitForElement(() => buttonWithText('Restaurar versão anterior'))
      await act(async () => restore.click())
      const confirm = await waitForElement(() => buttonWithText('Restaurar'))
      await act(async () => confirm.click())
      await waitForElement(() =>
        document.querySelector('[data-testid="studio-project"]')?.textContent ===
        'Versão que chegou depois'
          ? document.querySelector('[data-testid="studio-project"]')
          : null,
      )
      expect(fixture.calls.filter((call) => call.method === 'POST')).toEqual([
        {
          path: '/api/members/teacher-threads/conversa-factual/submission/restore',
          method: 'POST',
          body: { expectedRevision: 'a'.repeat(64) },
        },
      ])
    } finally {
      await fixture.close()
    }
  })
})
