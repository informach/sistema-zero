import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { UseStore } from 'idb-keyval'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { copySceneProject } from '../../../import/sceneProjectFile'
import { createSceneProject, type SceneProjectStart } from '../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../scene/document'
import { sceneToJson } from '../../../scene/documentJson'
import { openSceneWorkshop } from '../../../state/openSceneWorkshop'
import type { SceneEditorStore } from '../../../state/sceneEditorStore'
import { createScenePersistence } from '../../../state/scenePersistence'
import type { SceneViewportFactory } from '../../../viewport/sceneViewportTypes'
import { useOptionalMoldaApp } from '../../appContext'
import type { MoldaCompletionControl } from '../../completionControl'
import { Button } from '../../ui/Button'
import type { ResyncToStudio } from '../useStudioResync'
import { FaiscaSceneWorkshop } from './faisca/FaiscaSceneWorkshop'
import { useMoldaFaixaNaAulaValue } from './faisca/faixaNaAula'
import type { SceneExitMode } from './SceneExitControl'
import type { RestoreSceneProject } from './SceneProjectRestore'
import { SceneStart } from './SceneStart'
import { SceneWorkshop } from './SceneWorkshop'

/** Abre a oficina 3D no banco do perfil, com leitura compatível dos arquivos existentes. */
export function SceneWorkshopHost({
  store,
  initialId = null,
  onRouteChange,
  viewportFactory,
  theme = 'light',
  resyncToStudio,
  canResyncToStudio,
  onCompletionControlChange,
  exitable = true,
  onEditorChange,
}: {
  store: UseStore
  initialId?: string | null
  onRouteChange?: (id: string | null) => void
  viewportFactory?: SceneViewportFactory
  theme?: 'light' | 'dark'
  /** Ponte opcional para atualizar uma criação já levada ao Estúdio. */
  resyncToStudio?: ResyncToStudio
  canResyncToStudio?: (id: string) => Promise<boolean>
  onCompletionControlChange?: (control: MoldaCompletionControl | null) => void
  /**
   * `false` = UM documento só (o bloco de aula, `@sistemazero/molda/lesson`): sem o botão de sair
   * da oficina e sem a volta à lista de criações quando a abertura falha. Default `true`.
   */
  exitable?: boolean
  /** O editor do documento aberto (`null` ao fechar). É assim que o bloco de aula lê e salva. */
  onEditorChange?: (editor: SceneEditorStore | null) => void
}) {
  // A Faísca (16/12/2026) tem a oficina dela, e o Explorador (17/12/2026) a mesma oficina com
  // `band="explorador"` (substitui no Explorador a montagem simplificada de 16/12). O gate é a
  // FAIXA, comparada uma a uma, nunca o `creatorBandLayout`. O bloco de aula (`exitable === false`)
  // segue na oficina de sempre: as conferências da aula contam com as ferramentas dela. O
  // Construtor (17/12/2026) também, atrás do passo B do formato (`CONSTRUTOR_FORMATO.grava`: as
  // versões moram no documento); com ele desligado, o Construtor segue na oficina de sempre. O
  // Inventor (17/12/2026) idem, atrás do passo B do formato 4 (`INVENTOR_FORMATO.grava`: plano,
  // registro, créditos, conferências e a marca `noContact` moram no documento).
  // Desde 17/12/2026 o bloco de aula também abre a tela da faixa (`FAIXA_NA_AULA.liga`, passo B):
  // o `<MoldaLesson>` põe o `MoldaFaixaNaAulaProvider` (o bloco só olhando não põe e segue na
  // oficina comum). O Arquiteto (13–14) entra atrás do `ARQUITETO_FORMATO.grava`.
  const band = useCreatorPresentation()?.band
  const aula = useMoldaFaixaNaAulaValue()
  const telaDaFaixa = exitable || (FAIXA_NA_AULA.liga && aula.naAula)
  const faisca =
    telaDaFaixa &&
    (band === 'faisca' ||
      band === 'explorador' ||
      (band === 'construtor' && CONSTRUTOR_FORMATO.grava) ||
      (band === 'inventor' && INVENTOR_FORMATO.grava) ||
      // O Arquiteto usa o trabalho do Inventor (plano, registro, conferências) por baixo: só abre
      // com os dois gravadores ligados, para nada do que ele faz se perder no arquivo.
      (band === 'arquiteto' && ARQUITETO_FORMATO.grava && INVENTOR_FORMATO.grava))
      ? band
      : null
  const listen = useOptionalMoldaApp()?.adapter.renderPlatformListen ?? aula.listen
  const scope = useMemo(
    () => ({ store, persistence: createScenePersistence(store), active: false }),
    [store],
  )
  const routeCallback = useRef(onRouteChange)
  useLayoutEffect(() => {
    routeCallback.current = onRouteChange
  }, [onRouteChange])
  useLayoutEffect(() => {
    scope.active = true
    return () => {
      scope.active = false
    }
  }, [scope])
  const [route, setRoute] = useState({ scope, id: initialId })
  const id = route.scope === scope ? route.id : initialId
  type Opened = { scope: typeof scope; id: string; editor: SceneEditorStore; flushOnClose: boolean }
  const [opened, setOpened] = useState<Opened | null>(null)
  const [failure, setFailure] = useState<{ scope: typeof scope; id: string } | null>(null)
  const current = opened?.scope === scope && opened.id === id ? opened : null
  useEffect(() => {
    if (!onCompletionControlChange || !current) return
    onCompletionControlChange({
      async flush() {
        await current.editor.getState().flush()
        if (!scope.active) throw new Error('A oficina foi fechada durante o salvamento')
        const state = current.editor.getState()
        if (state.asset !== state.savedAsset || state.saveState !== 'saved')
          throw new Error(state.saveError ?? 'A criação não foi salva')
        return { id: state.savedAsset.id, json: JSON.stringify(sceneToJson(state.savedAsset)) }
      },
    })
    return () => onCompletionControlChange(null)
  }, [current, onCompletionControlChange, scope])
  useEffect(() => {
    if (!onEditorChange || !current) return
    onEditorChange(current.editor)
    return () => onEditorChange(null)
  }, [current, onEditorChange])
  const failed = failure?.scope === scope && failure.id === id
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Only navigation/ready transitions move focus, not edits or list updates.
    const target = id === null || current ? 'h1' : failed ? '[role="alert"]' : null
    if (target) root.current?.querySelector<HTMLElement>(target)?.focus()
  }, [id, current, failed])
  useEffect(() => {
    const abort = new AbortController()
    let owned: Opened | null = null
    setOpened(null)
    setFailure(null)
    if (id === null) return
    void openSceneWorkshop(scope.store, id, { signal: abort.signal }).then(
      (editor) => {
        if (abort.signal.aborted) {
          editor.getState().dispose()
          return
        }
        owned = { scope, id, editor, flushOnClose: true }
        setOpened(owned)
      },
      () => {
        if (!abort.signal.aborted) setFailure({ scope, id })
      },
    )
    return () => {
      abort.abort()
      if (!owned) return
      const state = owned.editor.getState()
      if (owned.flushOnClose) void state.flush().finally(() => state.dispose())
      else state.dispose()
    }
  }, [scope, id])
  const choose = useCallback(
    (next: string | null) => {
      if (!scope.active) return
      setRoute({ scope, id: next })
      routeCallback.current?.(next)
    },
    [scope],
  )
  const saveNew = useCallback(
    async (build: () => MoldaSceneDocument, signal: AbortSignal) => {
      signal.throwIfAborted()
      if (!scope.active) throw new DOMException('Closed workspace', 'AbortError')
      const document = build()
      const result = await scope.persistence.save(document, null)
      if (result.status !== 'saved') throw new Error('Project creation conflicted')
      // A commit cannot be undone by cancelling navigation: the new project remains in the list.
      signal.throwIfAborted()
      if (scope.active) choose(document.id)
    },
    [scope, choose],
  )
  const create = useCallback(
    (input: SceneProjectStart, signal: AbortSignal) =>
      saveNew(() => createSceneProject(input), signal),
    [saveNew],
  )
  const leave = useCallback(
    (mode: SceneExitMode) => {
      if (!current || !scope.active) return
      // Exit control either finished the flush or obtained explicit discard consent.
      // In particular, unmount must NOT retry a save the child chose to discard.
      current.flushOnClose = false
      if (mode === 'discard') void current.editor.recovery?.discardCurrent()
      choose(null)
    },
    [current, scope, choose],
  )
  const restore: RestoreSceneProject = useCallback(
    (source, name, signal) => saveNew(() => copySceneProject(source, name), signal),
    [saveNew],
  )
  return (
    <div
      ref={root}
      data-molda-theme={theme}
      className="flex min-h-0 flex-1 flex-col bg-mld-bg text-mld-text"
    >
      {id === null ? (
        <SceneStart
          persistence={scope.persistence}
          onCreate={create}
          onOpen={choose}
          onRestore={restore}
          viewportFactory={viewportFactory}
        />
      ) : current && faisca ? (
        <FaiscaSceneWorkshop
          key={current.id}
          band={faisca}
          editor={current.editor}
          storage={current.editor.storage}
          recovery={current.editor.recovery}
          viewportFactory={viewportFactory}
          theme={theme}
          // No bloco de aula não há saída: o bloco mora na aula (sem Voltar nem "Minhas criações").
          onExit={exitable ? leave : undefined}
          listen={listen}
          {...((faisca === 'inventor' || faisca === 'arquiteto') && exitable
            ? { onRestore: restore }
            : {})}
          {...(resyncToStudio ? { resyncToStudio, canResyncToStudio } : {})}
        />
      ) : current ? (
        <SceneWorkshop
          key={current.id}
          editor={current.editor}
          storage={current.editor.storage}
          recovery={current.editor.recovery}
          viewportFactory={viewportFactory}
          theme={theme}
          onExit={exitable ? leave : undefined}
          {...(resyncToStudio ? { resyncToStudio, canResyncToStudio } : {})}
        />
      ) : failed ? (
        <div className="space-y-4 p-6">
          <p role="alert" tabIndex={-1}>
            {COPY.scene.openError}
          </p>
          {exitable && <Button onClick={() => choose(null)}>{COPY.scene.exit.open}</Button>}
        </div>
      ) : (
        <p role="status" className="p-6">
          {COPY.scene.starting}
        </p>
      )}
    </div>
  )
}
