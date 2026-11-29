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
import type { JSX, Ref } from 'react'
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { SceneWorkshopHost } from '../components/editor/scene/SceneWorkshopHost'
import { MoldaToolAccessProvider } from '../components/toolAccess'
import { ToastProvider } from '../components/ui/Toast'
import { COPY } from '../core/copy'
import type { MoldaToolAccess } from '../core/toolFamilies'
import type { MoldaSceneDocument } from '../scene/document'
import { getMoldaGenerationStore } from '../state/persistence'
import type { SceneEditorStore } from '../state/sceneEditorStore'
import { createScenePersistence } from '../state/scenePersistence'
import type { SceneViewportFactory } from '../viewport/sceneViewportTypes'
import {
  MOLDA_MAX_TRIANGLES,
  type MoldaLessonToolTier,
  moldaLessonToolFamilies,
  readSceneDocument,
  sceneToJsonText,
  sceneTriangleCount,
} from './sceneDocument'

export interface MoldaLessonHandle {
  /** O documento VIVO (inclui edição ainda não gravada). Antes de abrir, o documento inicial. */
  getDocument(): MoldaSceneDocument
  /**
   * Grava agora o que estiver pendente e devolve o documento CONFIRMADO, com o texto que trafega
   * (`JSON.stringify(sceneToJson(document))`). `null` = não confirmou (a oficina ainda abre, ou o
   * armazenamento recusou): o host não deve enviar.
   */
  flush(): Promise<{ document: MoldaSceneDocument; json: string } | null>
}

export interface MoldaLessonProps {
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
   * Só olhar (a entrega já conferida, por exemplo): todas as famílias de ferramenta trancadas.
   * ⚠️ É a trava de AUTORIA da oficina, não um visualizador: o palco navega normalmente.
   */
  readOnly?: boolean
  /** Cada revisão CONFIRMADA no armazenamento (nunca ao abrir). É por aqui que o host salva. */
  onChange?: (document: MoldaSceneDocument) => void
  theme?: 'light' | 'dark'
  /** Palco injetável (testes e playground). */
  viewportFactory?: SceneViewportFactory
  handleRef?: Ref<MoldaLessonHandle | null>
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
  initialDocument,
  namespace,
  allowTools,
  toolAccess,
  maxTriangles = MOLDA_MAX_TRIANGLES,
  readOnly = false,
  onChange,
  theme = 'light',
  viewportFactory,
  handleRef,
}: MoldaLessonProps): JSX.Element {
  // Lido e SANEADO uma vez, na borda: vem do backend, e a oficina não sanea o que recebe.
  const [boot] = useState(() => {
    const read = readSceneDocument(initialDocument)
    if (read.status !== 'valid') return null
    return { seed: read.document, store: getMoldaGenerationStore(namespace) }
  })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(boot ? 'loading' : 'error')
  const [editor, setEditor] = useState<SceneEditorStore | null>(null)
  const [triangles, setTriangles] = useState(() => (boot ? sceneTriangleCount(boot.seed) : 0))
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!boot) return
    let alive = true
    void (async () => {
      try {
        const persistence = createScenePersistence(boot.store)
        const stored = await persistence.read(boot.seed.id)
        if (stored.status === 'missing' || stored.status === 'deleted') {
          const result =
            stored.status === 'missing'
              ? await persistence.save(boot.seed, null)
              : await persistence.restore(boot.seed, stored.tombstone.revision)
          if (result.status === 'conflict') {
            // Outra aba semeou primeiro: o que ela gravou vale.
            const again = await persistence.read(boot.seed.id)
            if (again.status !== 'active') throw new Error('seed conflict')
          }
        } else if (stored.status !== 'active') throw new Error('unreadable lesson document')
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

  // `onChange` e a contagem acompanham o SALVO. A trava é a identidade do `savedAsset`: abrir não
  // dispara nada (o zustand só avisa mudanças).
  useEffect(() => {
    if (!editor) return
    setTriangles(sceneTriangleCount(editor.getState().savedAsset))
    return editor.subscribe((state, previous) => {
      if (state.savedAsset === previous.savedAsset) return
      setTriangles(sceneTriangleCount(state.savedAsset))
      onChangeRef.current?.(state.savedAsset)
    })
  }, [editor])

  useImperativeHandle(
    handleRef,
    () => ({
      getDocument: () => editor?.getState().asset ?? boot?.seed ?? (initialDocument as never),
      async flush() {
        if (!editor) return null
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
    [editor, boot, initialDocument],
  )

  const access = useMemo(
    () => combinedAccess(allowTools, toolAccess, readOnly),
    [allowTools, toolAccess, readOnly],
  )
  const onEditorChange = useCallback((next: SceneEditorStore | null) => setEditor(next), [])
  const over = triangles > maxTriangles

  return (
    <div
      data-molda-theme={theme}
      data-molda-lesson=""
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-mld-bg text-mld-text"
    >
      {status === 'error' || !boot ? (
        <p role="alert" className="m-auto max-w-80 p-6 text-center">
          {boot ? COPY.lesson.loadError : COPY.lesson.brokenDocument}
        </p>
      ) : status === 'loading' ? (
        <p role="status" className="m-auto p-6 text-mld-text-soft">
          {COPY.lesson.loading}
        </p>
      ) : (
        <MoldaToolAccessProvider access={access}>
          <ToastProvider>
            <p
              data-molda-lesson-status=""
              data-over={over ? 'true' : undefined}
              className="shrink-0 px-3 py-1 text-sm text-mld-text-soft"
            >
              {readOnly ? `${COPY.lesson.readOnly} ` : ''}
              {COPY.lesson.triangles(triangles, maxTriangles)}
            </p>
            {over && (
              <p role="alert" className="shrink-0 px-3 pb-1 text-sm font-semibold">
                {COPY.lesson.overLimit(maxTriangles)}
              </p>
            )}
            <SceneWorkshopHost
              store={boot.store}
              initialId={boot.seed.id}
              exitable={false}
              theme={theme}
              onEditorChange={onEditorChange}
              {...(viewportFactory ? { viewportFactory } : {})}
            />
          </ToastProvider>
        </MoldaToolAccessProvider>
      )}
    </div>
  )
}
