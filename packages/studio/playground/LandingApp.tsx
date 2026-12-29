import { ProjectList } from '@sistemazero/studio/project-list'
import type { JSX } from 'react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { studioEssentialPackage } from '../src/core/essentialPackages'
import { DemoHostChrome, HOST_DEMO } from './hostChromeDemo'
import {
  PLAYGROUND_DEMO_MISSION,
  PLAYGROUND_LESSON,
  PLAYGROUND_PEDAGOGICAL_BAND,
  playgroundBandUrl,
} from './initialQuery'

const EditorPlayground = lazy(async () => {
  const module = await import('./App')
  return { default: module.App }
})

const BandPresentation = lazy(async () => {
  const module = await import('./bandPresentation')
  return { default: module.BandPresentation }
})

const LessonPlayground = lazy(async () => {
  const module = await import('./lessonHarness')
  return { default: module.LessonHarness }
})

function needsEditor(): boolean {
  return window.location.pathname === '/dual' || window.location.pathname.startsWith('/editor/')
}

/**
 * Entrada leve do playground. O host completo e o editor só entram no grafo
 * quando a URL pede uma tela de edição; a lista inicial não pré-carrega Blockly,
 * Monaco, runtimes ou catálogos de exemplos.
 */
export function LandingApp(): JSX.Element {
  const [editorRequested, setEditorRequested] = useState(needsEditor)

  useEffect(() => {
    const onPopState = () => setEditorRequested(needsEditor())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (PLAYGROUND_LESSON) {
    return (
      <Suspense fallback={null}>
        <LessonPlayground />
      </Suspense>
    )
  }

  if (editorRequested) {
    return (
      <Suspense
        fallback={
          <div
            role="status"
            className="flex h-full items-center justify-center bg-sz-bg text-sm text-sz-fg-soft"
          >
            Carregando editor…
          </div>
        }
      >
        <EditorPlayground
          demoMission={PLAYGROUND_DEMO_MISSION}
          onExitBand={
            PLAYGROUND_PEDAGOGICAL_BAND
              ? () => {
                  window.history.pushState(null, '', playgroundBandUrl('/'))
                  setEditorRequested(false)
                }
              : undefined
          }
        />
      </Suspense>
    )
  }

  const band = PLAYGROUND_PEDAGOGICAL_BAND
  const repertoire = band ? studioEssentialPackage(band) : null
  const list = (
    <ProjectList
      {...(repertoire
        ? {
            allowedExtensions: [repertoire.extensionId],
            grantedBlockIds: repertoire.blocks,
            extensionPresentation: {
              offeredIds: [repertoire.extensionId],
              initialIds: [repertoire.extensionId],
              detail: 'initial' as const,
            },
          }
        : {})}
      cenaVivaCreation={band === 'faisca' || band === 'explorador' ? band : undefined}
      professional={!PLAYGROUND_PEDAGOGICAL_BAND}
      showExamples={!PLAYGROUND_PEDAGOGICAL_BAND}
      onOpenProject={(projectId) => {
        window.history.pushState(
          null,
          '',
          playgroundBandUrl(`/editor/${encodeURIComponent(projectId)}`),
        )
        setEditorRequested(true)
      }}
    />
  )
  // `?host=1` liga o chrome de HOST de mentira na lista (ver hostChromeDemo.tsx).
  const hosted = HOST_DEMO ? <DemoHostChrome>{list}</DemoHostChrome> : list
  // `?faixa=<faixa>`: a galeria no desenho da faixa, como o host a mostra.
  // Sob demanda: a apresentação da faixa puxa o catálogo das ferramentas, que não pode entrar na
  // lista inicial (`initialBundleBudget.test.ts`).
  return PLAYGROUND_PEDAGOGICAL_BAND ? (
    <Suspense fallback={null}>
      <BandPresentation>{hosted}</BandPresentation>
    </Suspense>
  ) : (
    hosted
  )
}
