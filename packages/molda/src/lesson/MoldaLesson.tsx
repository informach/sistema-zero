/**
 * `<MoldaLesson>` — o Molda DENTRO de uma aula: UM modelo 3D da geração 2, sem galeria atrás e
 * sem botão de sair. É o análogo do `<PintaLesson>`.
 *
 * O que ele NÃO faz, e por quê:
 * - **Não mostra a galeria.** Ela é do PERFIL inteiro; num bloco a criança veria (e poderia apagar)
 *   todas as criações dela. O modelo da aula mora num banco PRÓPRIO (`namespace`, um por bloco +
 *   perfil), isolado da galeria pessoal.
 * - **Não gera GLB.** O que a aula entrega é o documento (`sceneToJson`); o GLB nasce no navegador
 *   quando um Estúdio 3D usa o modelo.
 * - **Não tem `onSave`.** O salvamento é automático (o autosave da oficina); quem quer gravar na
 *   hora chama `handle.flush()` e recebe o documento confirmado.
 */

import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import type { JSX, Ref } from 'react'
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { MoldaPlatformListen } from '../components/appContext'
import { MoldaFaixaNaAulaProvider } from '../components/editor/scene/faisca/faixaNaAula'
import { SceneProjectNameLock } from '../components/editor/scene/SceneProjectName'
import { SceneWorkshopHost } from '../components/editor/scene/SceneWorkshopHost'
import { MoldaToolAccessProvider } from '../components/toolAccess'
import { ToastProvider } from '../components/ui/Toast'
import { COPY } from '../core/copy'
import type { MoldaToolAccess } from '../core/toolFamilies'
import type { MoldaSceneDocument } from '../scene/document'
import { sameSceneContent } from '../scene/documentContent'
import { getMoldaGenerationStore } from '../state/persistence'
import type { SceneEditorStore } from '../state/sceneEditorStore'
import { createScenePersistence } from '../state/scenePersistence'
import type { SceneViewportFactory } from '../viewport/sceneViewportTypes'
import { readLessonStore, replaceInLessonStore } from './lessonStore'
import {
  MOLDA_MAX_TRIANGLES,
  type MoldaLessonToolTier,
  moldaLessonToolFamilies,
  readSceneDocument,
  sceneToJsonText,
  sceneTriangleCount,
} from './sceneDocument'

export interface MoldaLessonHandle {
  /**
   * O documento VIVO (inclui edição ainda não gravada). Antes de abrir, o documento inicial já
   * saneado. `null` quando o `initialDocument` não abre (nunca a entrada crua).
   */
  getDocument(): MoldaSceneDocument | null
  /**
   * Grava agora o que estiver pendente e devolve o documento CONFIRMADO, com o texto que trafega
   * (`JSON.stringify(sceneToJson(document))`). `null` = não confirmou (a oficina ainda abre, o
   * armazenamento recusou ou é `readOnly`, que não tem o que enviar): o host não deve enviar.
   */
  flush(): Promise<{ document: MoldaSceneDocument; json: string } | null>
}

/** Por que o modelo guardado no banco do bloco não abre (`onUnreadableDraft`). */
export type MoldaLessonUnreadableReason = 'unsupported' | 'invalid'

/**
 * O banco SEPARADO de onde o `readOnly` mostra o `initialDocument`: ele é sobrescrito a cada
 * abertura e nunca é o banco do rascunho da criança (`namespace`).
 */
export function moldaLessonViewNamespace(namespace: string): string {
  return `${namespace}-olhar`
}

export interface MoldaLessonProps {
  presentation?: import('@sistemazero/core/creator-tools').CreatorPedagogicalPresentation
  presentationControls?: import('@sistemazero/ui/creator-presentation').CreatorPresentationController
  /**
   * O documento com que a oficina abre: o rascunho/entrega da criança ou o que o host criou com
   * `createLessonSceneDocument`. Aceita o objeto, o JSON de `sceneToJson` ou o texto dele; é lido
   * UMA vez, no mount (para abrir outro, remonte com `key`).
   *
   * ⚠️ A semeadura é CONDICIONAL: se o banco do bloco já tem um documento com esse id, abre o que
   * está lá (é o que a criança fez). O id precisa ser ESTÁVEL por bloco + perfil.
   */
  initialDocument: unknown
  /** Banco do bloco no IndexedDB (`sistema-zero-molda-<namespace>`), por bloco + perfil. */
  namespace: string
  /** Faixa de ferramentas (cumulativa). Ausente = a oficina inteira, ou o `toolAccess` do host. */
  allowTools?: MoldaLessonToolTier
  /** Acesso do host (a jornada). Com `allowTools`, valem só as famílias permitidas pelos DOIS. */
  toolAccess?: MoldaToolAccess
  /** Teto de triângulos mostrado à criança. Default: o teto do Molda. O servidor confere de novo. */
  maxTriangles?: number
  /**
   * Só olhar (a entrega já conferida, por exemplo): mostra o `initialDocument` (NUNCA o rascunho
   * do banco do bloco), com todas as famílias de ferramenta e o nome trancados. Não semeia nem
   * grava no banco do bloco: o modelo abre de um banco à parte (`moldaLessonViewNamespace`),
   * sobrescrito a cada abertura, e a miniatura que a oficina refaz fica só nele. `onChange` não
   * dispara e `flush()` devolve `null`. Lido UMA vez, no mount (para trocar, remonte com `key`).
   * O palco navega normalmente.
   */
  readOnly?: boolean
  /**
   * Cada revisão CONFIRMADA no armazenamento que mudou o CONTEÚDO (nunca ao abrir, nem quando só a
   * miniatura ou o carimbo de salvamento mudaram). É por aqui que o host salva.
   */
  onChange?: (document: MoldaSceneDocument) => void
  /**
   * O banco do bloco guarda um modelo que esta página não lê (`unsupported`: gravado por uma versão
   * mais nova do Molda; `invalid`: registro com defeito). A oficina mostra o recado e não abre.
   * Para RECOMEÇAR, o host desmonta, chama `replaceLessonSceneDraft(namespace, documento, {force:
   * true})` com o começo do professor (`createLessonSceneDocument`) e remonta (`key` nova).
   */
  onUnreadableDraft?: (reason: MoldaLessonUnreadableReason) => void
  /**
   * O envio do bloco (`FAIXA_NA_AULA`, 17/12/2026): o "Pronto!" da tela da faixa chama isto.
   * `true` = enviado (a tela mostra a festa); `false` = não foi (o bloco mostra o porquê).
   */
  onFinish?: () => Promise<boolean>
  /** O Ouvir da plataforma (a voz do Zappy, só no Kids) para a tela da faixa. */
  renderPlatformListen?: MoldaPlatformListen
  /**
   * A Proposta da parte (Visionário, 18/12/2026): objetivo (título da parte), público, critérios e
   * se a parte pede teste com pessoas. A tela do Visionário a mostra só para ler.
   */
  lessonBrief?: LessonBriefView
  theme?: 'light' | 'dark'
  /** Palco injetável (testes e playground). */
  viewportFactory?: SceneViewportFactory
  handleRef?: Ref<MoldaLessonHandle | null>
}

/**
 * A revisão salva mudou o CONTEÚDO do modelo? Ignora só a miniatura (`thumb`) e o carimbo de
 * salvamento (`updatedAt`): a oficina refaz a foto sozinha depois de abrir, e isso não pode virar
 * um rascunho novo na conta (review de 29/11/2026). Comparação RASA (o editor troca por cópia,
 * nunca muta no lugar); referência nova com o mesmo valor conta como mudança, o lado seguro.
 */
export function lessonContentChanged(
  previous: MoldaSceneDocument,
  next: MoldaSceneDocument,
): boolean {
  return !sameSceneContent(previous, next)
}

function combinedAccess(
  tier: MoldaLessonToolTier | undefined,
  host: MoldaToolAccess | undefined,
  readOnly: boolean,
): MoldaToolAccess | undefined {
  if (readOnly) return { allow: [] }
  if (!tier) return host
  const lesson = moldaLessonToolFamilies(tier)
  if (!host) return { allow: lesson }
  const hostAllowed = new Set(host.allow)
  return { allow: lesson.filter((id) => hostAllowed.has(id)) }
}

export function MoldaLesson({
  presentation,
  presentationControls,
  initialDocument,
  namespace,
  allowTools,
  toolAccess,
  maxTriangles = MOLDA_MAX_TRIANGLES,
  readOnly = false,
  onChange,
  onUnreadableDraft,
  onFinish,
  renderPlatformListen,
  lessonBrief,
  theme = 'light',
  viewportFactory,
  handleRef,
}: MoldaLessonProps): JSX.Element {
  // Lido e SANEADO uma vez, na borda: vem do backend, e a oficina não sanea o que recebe.
  const [boot] = useState(() => {
    const read = readSceneDocument(initialDocument)
    if (read.status !== 'valid') return null
    return {
      seed: read.document,
      readOnly,
      store: getMoldaGenerationStore(readOnly ? moldaLessonViewNamespace(namespace) : namespace),
    }
  })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | MoldaLessonUnreadableReason>(
    boot ? 'loading' : 'error',
  )
  const [editor, setEditor] = useState<SceneEditorStore | null>(null)
  const [triangles, setTriangles] = useState(() => (boot ? sceneTriangleCount(boot.seed) : 0))
  const onChangeRef = useRef(onChange)
  const onUnreadableRef = useRef(onUnreadableDraft)
  useEffect(() => {
    onChangeRef.current = onChange
    onUnreadableRef.current = onUnreadableDraft
  }, [onChange, onUnreadableDraft])

  useEffect(() => {
    if (!boot) return
    let alive = true
    void (async () => {
      try {
        if (boot.readOnly) {
          // Só olhar: o banco à parte passa a guardar exatamente o `initialDocument`.
          await replaceInLessonStore(boot.store, boot.seed, true)
          if (alive) setStatus('ready')
          return
        }
        const persistence = createScenePersistence(boot.store)
        const stored = await readLessonStore(boot.store, boot.seed.id)
        if (stored.status === 'unreadable') {
          // Recarregar não resolve o defeito: o host oferece recomeçar (`onUnreadableDraft`).
          if (alive) {
            setStatus(stored.reason)
            onUnreadableRef.current?.(stored.reason)
          }
          return
        }
        if (stored.status !== 'active') {
          const current = await persistence.read(boot.seed.id)
          const result =
            current.status === 'missing'
              ? await persistence.save(boot.seed, null)
              : current.status === 'deleted'
                ? await persistence.restore(boot.seed, current.tombstone.revision)
                : { status: 'conflict' as const }
          if (result.status === 'conflict') {
            // Outra aba semeou primeiro: o que ela gravou vale.
            const again = await persistence.read(boot.seed.id)
            if (again.status !== 'active') throw new Error('seed conflict')
          }
        }
        if (alive) setStatus('ready')
      } catch {
        // Sem este catch a criança ficaria com "Abrindo..." para sempre.
        if (alive) setStatus('error')
      }
    })()
    return () => {
      alive = false
    }
  }, [boot])

  // `onChange` e a contagem acompanham o SALVO, e só quando o CONTEÚDO mudou
  // (`lessonContentChanged`): abrir não dispara nada (o zustand só avisa mudanças) e a miniatura que
  // a oficina refaz ~700 ms depois de abrir, salva sozinha, também não. `readOnly` nunca avisa.
  useEffect(() => {
    if (!editor) return
    setTriangles(sceneTriangleCount(editor.getState().savedAsset))
    return editor.subscribe((state, previous) => {
      if (!lessonContentChanged(previous.savedAsset, state.savedAsset)) return
      setTriangles(sceneTriangleCount(state.savedAsset))
      if (!boot?.readOnly) onChangeRef.current?.(state.savedAsset)
    })
  }, [editor, boot])

  useImperativeHandle(
    handleRef,
    () => ({
      getDocument: () => editor?.getState().asset ?? boot?.seed ?? null,
      async flush() {
        if (!editor || boot?.readOnly) return null
        try {
          await editor.getState().flush()
        } catch {
          return null
        }
        const state = editor.getState()
        if (state.asset !== state.savedAsset || state.saveState !== 'saved') return null
        return { document: state.savedAsset, json: sceneToJsonText(state.savedAsset) }
      },
    }),
    [editor, boot],
  )

  const locked = boot?.readOnly ?? readOnly
  const access = useMemo(
    () => combinedAccess(allowTools, toolAccess, locked),
    [allowTools, toolAccess, locked],
  )
  const onEditorChange = useCallback((next: SceneEditorStore | null) => setEditor(next), [])
  const over = triangles > maxTriangles

  return (
    <div
      data-molda-theme={theme}
      data-molda-lesson=""
      data-creator-reduced-motion={presentation?.supports.reducedMotion || undefined}
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-mld-bg text-mld-text"
    >
      {status === 'error' || status === 'unsupported' || status === 'invalid' || !boot ? (
        <p
          role="alert"
          data-molda-lesson-error={status === 'error' ? undefined : status}
          className="m-auto max-w-80 p-6 text-center"
        >
          {!boot
            ? COPY.lesson.brokenDocument
            : status === 'unsupported'
              ? COPY.lesson.newerDraft
              : status === 'invalid'
                ? COPY.lesson.brokenDraft
                : COPY.lesson.loadError}
        </p>
      ) : status === 'loading' ? (
        <p role="status" className="m-auto p-6 text-mld-text-soft">
          {COPY.lesson.loading}
        </p>
      ) : (
        <CreatorPresentationProvider value={presentation ?? null}>
          <CreatorPresentationActionsProvider value={presentationControls ?? null}>
            <MoldaToolAccessProvider access={access}>
              <SceneProjectNameLock locked={locked}>
                <ToastProvider>
                  <p
                    data-molda-lesson-status=""
                    data-over={over ? 'true' : undefined}
                    className="shrink-0 px-3 py-1 text-sm text-mld-text-soft"
                  >
                    {locked ? `${COPY.lesson.readOnly} ` : ''}
                    {COPY.lesson.triangles(triangles, maxTriangles)}
                  </p>
                  {over && (
                    <p role="alert" className="shrink-0 px-3 pb-1 text-sm font-semibold">
                      {COPY.lesson.overLimit(maxTriangles)}
                    </p>
                  )}
                  {locked ? (
                    <SceneWorkshopHost
                      store={boot.store}
                      initialId={boot.seed.id}
                      exitable={false}
                      theme={theme}
                      onEditorChange={onEditorChange}
                      {...(viewportFactory ? { viewportFactory } : {})}
                    />
                  ) : (
                    <MoldaFaixaNaAulaProvider
                      aoTerminar={onFinish}
                      listen={renderPlatformListen}
                      proposta={lessonBrief}
                    >
                      <SceneWorkshopHost
                        store={boot.store}
                        initialId={boot.seed.id}
                        exitable={false}
                        theme={theme}
                        onEditorChange={onEditorChange}
                        {...(viewportFactory ? { viewportFactory } : {})}
                      />
                    </MoldaFaixaNaAulaProvider>
                  )}
                </ToastProvider>
              </SceneProjectNameLock>
            </MoldaToolAccessProvider>
          </CreatorPresentationActionsProvider>
        </CreatorPresentationProvider>
      )}
    </div>
  )
}
