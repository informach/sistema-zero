// A página do ensaio da vaga de arte: os componentes reais do player da aula e dos blocos de
// Pinta, Molda e Estúdio do member-shell, com a aula vinda do members (ver `serve.ts`).

import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import { MaterialsBlockView } from '@sistemazero/member-shell/components/materials-block'
import { MoldaBlockView } from '@sistemazero/member-shell/components/molda/molda-block'
import { PintaBlockView } from '@sistemazero/member-shell/components/pinta/pinta-block'
import { StudioBlockView } from '@sistemazero/member-shell/components/studio/studio-block'
import { createAdultLessonDraftScope } from '@sistemazero/member-shell/lib/adult-lesson-draft-scope'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import { loadPintaLessonDelivery } from '@sistemazero/member-shell/lib/pinta-lesson-document'
import { lessonStudioProjectId } from '@sistemazero/member-shell/lib/studio-project-id'
import type {
  DialogueBlock,
  LessonBlockView,
  LessonDetailView,
  MaterialsBlock,
  MoldaBlock,
  PintaBlock,
  StudioBlock,
} from '@sistemazero/member-shell/lib/types'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { resumoDoDesenho } from './pinta-delivery-summary'

type Fixture = {
  slug: string
  lessonId: string
  viewerId: string
  regularSessionId: string
  /** As aulas do curso (nos extras de várias aulas, abertos com `?curso=`). */
  lessons?: Record<string, string>
  /** O gabarito do bloco de Estúdio do curso (o projeto inteiro, com os blocos certos). */
  gabarito?: string
}

function Blocks({ blocks }: { blocks: LessonBlockView[] }) {
  return blocks.map((block) => {
    const content = block.content as { kind: string }
    if (content.kind === 'dialogue')
      return <DialogueBlockView key={block.id} content={content as DialogueBlock} mascot={null} />
    if (content.kind === 'interactive')
      return <InteractiveLessonBlock key={block.id} block={block} />
    if (content.kind === 'materials')
      return (
        <MaterialsBlockView
          key={block.id}
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as MaterialsBlock}
        />
      )
    if (content.kind === 'pinta')
      return (
        <PintaBlockView
          key={block.id}
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as PintaBlock}
          pintaState={block.pintaState ?? null}
        />
      )
    if (content.kind === 'molda')
      return (
        <MoldaBlockView
          key={block.id}
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as MoldaBlock}
          moldaState={block.moldaState ?? null}
        />
      )
    if (content.kind === 'studio')
      return (
        <StudioBlockView
          key={block.id}
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as StudioBlock}
          studioState={block.studioState ?? null}
        />
      )
    return null
  })
}

function Aula({ fixture }: { fixture: Fixture }) {
  const key = JSON.stringify([fixture.viewerId, fixture.regularSessionId, fixture.lessonId])
  const owner = useRef<{
    key: string
    scope: ReturnType<typeof createAdultLessonDraftScope>
  } | null>(null)
  if (owner.current?.key !== key) {
    void owner.current?.scope.close().catch(() => undefined)
    owner.current = {
      key,
      scope: createAdultLessonDraftScope({
        viewerId: fixture.viewerId,
        sessionId: fixture.regularSessionId,
        lessonId: fixture.lessonId,
      }),
    }
  }
  const scope = owner.current.scope
  useLayoutEffect(
    () => () => {
      void scope.close().catch(() => undefined)
    },
    [scope],
  )
  const [lesson, setLesson] = useState<LessonDetailView | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const carregar = useCallback(async () => {
    const res = await fetch(
      `/api/members/courses/${encodeURIComponent(fixture.slug)}/lessons/${encodeURIComponent(fixture.lessonId)}`,
    )
    if (!res.ok) {
      setErro(`A aula não abriu: ${res.status} ${await res.text()}`)
      return
    }
    setLesson((await res.json()) as LessonDetailView)
  }, [fixture])
  useEffect(() => {
    void carregar()
  }, [carregar])
  const player = useMemo(
    () => ({
      lessonId: fixture.lessonId,
      courseSlug: fixture.slug,
      viewerId: fixture.viewerId,
      lessonDrafts: scope.cloud,
      viewerWatermark: null,
      initialPositionSeconds: null,
      refreshAfterLearning: () => void carregar(),
      refreshAfterQuiz: () => void carregar(),
      refreshAfterStudio: () => void carregar(),
    }),
    [fixture, carregar, scope],
  )
  if (erro) return <p role="alert">{erro}</p>
  if (!lesson) return <p>Abrindo a aula…</p>
  return (
    <LessonPlayerProvider value={player}>
      <LessonSections
        lesson={lesson}
        kids
        lessonTitle={lesson.title}
        renderBlocks={(blocks) => <Blocks blocks={blocks} />}
      />
    </LessonPlayerProvider>
  )
}

// Only the fixture's signed object origin is redirected; production HTTPS/key admission remains.
const fetchObject = globalThis.fetch.bind(globalThis)
globalThis.fetch = Object.assign(
  (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href)
    return fetchObject(url.origin === 'https://art-slots-storage.test' ? url.pathname : input, init)
  },
  globalThis.fetch,
)
/** O GLB de um `data:` em base64: o tamanho e os 4 bytes mágicos (`glTF`). */
function glbDe(dataUrl: string | undefined) {
  const base64 = dataUrl?.split(',')[1] ?? ''
  const bytes = Uint8Array.from(atob(base64.slice(0, 8)), (c) => c.charCodeAt(0))
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return {
    bytes: (base64.length / 4) * 3 - padding,
    magic: String.fromCharCode(...bytes.slice(0, 4)),
  }
}

/**
 * Atalhos do ensaio (só desta página), no banco LOCAL que o bloco de Estúdio usa:
 * - `materiaisDoEstudio`: os materiais do projeto guardado (nome, tipo, origem e o GLB medido);
 * - `blocosDoGabarito`: troca os BLOCOS do projeto guardado pelos do gabarito, mantendo os
 *   materiais (o modelo da criança), no lugar de montar os blocos arrastando. Grava como o
 *   rascunho da conta grava (`lesson-studio-draft.ts`: conferido e `replaceLocalProject`) e roda
 *   numa página SEM o Estúdio montado (o salvamento dele gravaria por cima).
 */
function atalhosDoEnsaio(fixture: Fixture) {
  async function aulaDoCurso(aula: string) {
    const lessonId = fixture.lessons?.[aula]
    if (!lessonId) throw new Error(`Aula ausente: ${aula}`)
    const res = await fetch(
      `/api/members/courses/${encodeURIComponent(fixture.slug)}/lessons/${encodeURIComponent(lessonId)}`,
    )
    return { lessonId, lesson: (await res.json()) as LessonDetailView }
  }
  async function projetoDaAula(aula: string) {
    const { lesson } = await aulaDoCurso(aula)
    const block = lesson.blocks.find((b) => (b.content as { kind: string }).kind === 'studio')
    if (!block) throw new Error(`A ${aula} não tem bloco de Estúdio`)
    const projectId = lessonStudioProjectId(block.id, fixture.viewerId)
    const studio = await import('@sistemazero/studio')
    const { prepareLessonStudioStorage } = await import('@sistemazero/studio/lesson-storage')
    const storage = await prepareLessonStudioStorage({
      ownerId: fixture.viewerId,
      blockId: block.id,
    })
    return {
      studio,
      projectId,
      storage,
      atual: await studio.loadProjectSnapshotForCloud(projectId, storage).catch(() => null),
    }
  }
  return {
    /** A entrega do bloco de Molda da aula aberta, como o members a guardou, lida pelo Molda. */
    async entregaDoMolda() {
      const res = await fetch(
        `/api/members/courses/${encodeURIComponent(fixture.slug)}/lessons/${encodeURIComponent(fixture.lessonId)}`,
      )
      const lesson = (await res.json()) as LessonDetailView
      const block = lesson.blocks.find((b) => (b.content as { kind: string }).kind === 'molda')
      if (!block) throw new Error('A aula não tem bloco de Molda')
      const { scene } = (await (
        await fetch(
          `/api/members/lessons/${encodeURIComponent(fixture.lessonId)}/blocks/${encodeURIComponent(block.id)}/molda-submission`,
        )
      ).json()) as { scene: unknown }
      const { readSceneDocument, sceneTriangleCount } = await import(
        '@sistemazero/molda/scene-document'
      )
      const read = readSceneDocument(scene)
      return read.status === 'valid'
        ? {
            status: read.status,
            name: read.document.name,
            meshes: read.document.nodes.filter((n) => n.kind === 'mesh').length,
            triangles: sceneTriangleCount(read.document),
            submitted: block.moldaState?.submitted ?? false,
          }
        : { status: read.status }
    },
    /** A entrega do bloco de Pinta de uma aula do curso, como o members a guardou. */
    async entregaDoPinta(aula: string) {
      const { lessonId, lesson } = await aulaDoCurso(aula)
      const block = lesson.blocks.find((b) => (b.content as { kind: string }).kind === 'pinta')
      if (!block) throw new Error(`A ${aula} não tem bloco de Pinta`)
      const response = await fetch(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(block.id)}/pinta-submission`,
      )
      if (!response.ok)
        throw new Error(`Não foi possível consultar a entrega: HTTP ${response.status}`)
      const view: unknown = await response.json()
      if (
        typeof view === 'object' &&
        view !== null &&
        !Array.isArray(view) &&
        Object.keys(view).length === 1 &&
        'asset' in view &&
        view.asset === null
      )
        return null
      const document = await loadPintaLessonDelivery(view, {
        userId: fixture.viewerId,
        blockId: block.id,
      })
      return resumoDoDesenho(document.root)
    },
    async materiaisDoEstudio(aula: string) {
      const { atual } = await projetoDaAula(aula)
      return (atual?.assets ?? []).map((asset) => ({
        name: asset.name,
        kind: asset.kind,
        source: asset.source ?? null,
        originalFileName: asset.originalFileName ?? null,
        dataUrl: asset.dataUrl,
        width: asset.width ?? null,
        height: asset.height ?? null,
        sprite: asset.sprite ?? null,
        ...(asset.kind === 'model3d' ? { glb: glbDe(asset.dataUrl) } : {}),
      }))
    },
    async blocosDoGabarito(aula: string) {
      const { studio, projectId, storage, atual } = await projetoDaAula(aula)
      if (!atual) throw new Error('O Estúdio da aula ainda não guardou o projeto neste navegador')
      if (!fixture.gabarito) throw new Error('O curso desta prova não declarou seu gabarito.')
      const response = await fetch(fixture.gabarito)
      if (!response.ok)
        throw new Error(`Não foi possível abrir o gabarito: HTTP ${response.status}`)
      const gabarito: unknown = await response.json()
      if (typeof gabarito !== 'object' || gabarito === null || Array.isArray(gabarito))
        throw new Error('Gabarito inválido para o projeto desta aula.')
      const conferido = await studio.validateCloudProjectSnapshot(
        { ...gabarito, id: projectId, name: atual.name, assets: atual.assets },
        { expectedId: projectId },
      )
      await studio.replaceLocalProject(conferido.project, storage)
    },
  }
}

export type AtalhosDoEnsaio = ReturnType<typeof atalhosDoEnsaio>

const root = document.getElementById('root')
if (!root) throw new Error('Raiz ausente')
const fixture = (await (await fetch(`/fixture.json${window.location.search}`)).json()) as Fixture
Object.assign(window, { __ensaio: atalhosDoEnsaio(fixture) })
createRoot(root).render(
  <PecasDoKids>
    <main className="kids-aula mx-auto max-w-[1400px] p-4">
      <LessonCopyProvider value={KIDS_LESSON_COPY}>
        <Aula fixture={fixture} />
      </LessonCopyProvider>
    </main>
  </PecasDoKids>,
)
