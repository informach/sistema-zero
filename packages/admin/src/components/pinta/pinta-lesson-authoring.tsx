'use client'

import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import {
  decodePintaLessonSeed,
  loadPintaLessonModel,
} from '@sistemazero/member-shell/lib/pinta-lesson-document'
import { pintaLessonDocumentFingerprint } from '@sistemazero/pinta/assets/lesson'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import { Button } from '@sistemazero/ui/button'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { apiGet, apiSend } from '@/lib/api'
import type { BlockForm } from '@/lib/lesson-block-form'
import type { LessonDraftSession } from '@/lib/lesson-draft-session'
import type { LessonFormBuffer } from '@/lib/lesson-form-buffer'
import { PintaLessonModelCapture } from '@/lib/pinta-lesson-model-capture'
import { type PintaModelLocalOpen, preparePintaModelLocal } from '@/lib/pinta-lesson-model-local'
import { PintaLessonModelUpload } from '@/lib/pinta-lesson-model-upload'
import { PintaEmbed } from './pinta-embed'
import { loadPintaEmbedModule } from './pinta-embed-loader'

export interface PintaLessonAuthoringHandle {
  flush(): Promise<void>
  portable(): Promise<NonNullable<Awaited<ReturnType<PintaHandle['captureUnsavedDocument']>>>>
}
interface Props<T extends { kind: string }> {
  authorId: string
  lessonId: string
  blockId: string
  opening: LessonFormBuffer<BlockForm>
  editorOwner: object
  seed: unknown
  replacePreviousJSON?: string
  session: LessonDraftSession<T>
  assertCurrent(): void
  captureControls(): boolean
  captureRef: RefObject<PintaLessonAuthoringHandle | null>
}

/** The only teacher drawing writer: whole native document -> private model -> existing draft queue. */
export function PintaLessonAuthoring<T extends { kind: string }>(props: Props<T>) {
  const latest = useRef(props)
  latest.current = props
  const pinta = useRef<PintaHandle | null>(null)
  const edited = useRef(false)
  const editorIdentity = useMemo(
    () => ({
      authorId: props.authorId,
      opening: props.opening,
      owner: props.editorOwner,
      seed: props.seed,
      key: crypto.randomUUID(),
    }),
    [props.authorId, props.opening, props.editorOwner, props.seed],
  )
  const identity = useRef(editorIdentity.key)
  identity.current = editorIdentity.key
  const model = useMemo(() => PintaLessonModelSchema.safeParse(props.seed), [props.seed])
  const nativeModel = model.success ? model.data : null
  const [prepared, setPrepared] = useState<{ identity: string; value: PintaModelLocalOpen } | null>(
    null,
  )
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [choosing, setChoosing] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  useEffect(() => {
    void attempt
    const owner = {
      authorId: props.authorId,
      lessonId: props.lessonId,
      blockId: props.blockId,
      opening: props.opening,
      seed: props.seed,
      identity: editorIdentity.key,
    }
    const signalOwner = new AbortController(),
      signal = signalOwner.signal
    const current = () => {
      signal.throwIfAborted()
      const latestOwner = latest.current
      latestOwner.assertCurrent()
      if (
        identity.current !== owner.identity ||
        latestOwner.authorId !== owner.authorId ||
        latestOwner.lessonId !== owner.lessonId ||
        latestOwner.blockId !== owner.blockId ||
        latestOwner.opening !== owner.opening ||
        latestOwner.seed !== owner.seed
      )
        throw Error('A abertura do desenho mudou.')
    }
    setLoadError('')
    setChoosing(false)
    void (async () => {
      try {
        const loaded = await loadPintaEmbedModule()
        current()
        if (!loaded.module) throw Error('Não consegui abrir o Pinta. Tente novamente.')
        const store = loaded.module.createWorkshopPintaPersistence({
          namespace: 'autoria-pinta-' + owner.authorId + '-' + owner.lessonId + '-' + owner.blockId,
          lessonDocument: true,
        })
        const legacy = nativeModel ? null : await decodePintaLessonSeed(owner.seed)
        current()
        const fingerprint = legacy ? await pintaLessonDocumentFingerprint(legacy) : null
        const expected =
          nativeModel ??
          (legacy && fingerprint
            ? {
                root: { id: legacy.root.id, name: legacy.root.name, kind: legacy.root.kind },
                contentFingerprint: fingerprint,
              }
            : null)
        if (!expected)
          throw Error('O modelo completo precisa ser atualizado. Seus dados foram mantidos.')
        const value = await preparePintaModelLocal({
          store,
          expected,
          signal,
          assertCurrent: current,
          replaceIfUnchangedFrom: props.replacePreviousJSON,
          async loadModel() {
            if (legacy) return legacy
            if (!nativeModel) throw Error('Modelo indisponível')
            const view = await apiGet<unknown>(
              '/api/members/lessons/' +
                encodeURIComponent(owner.lessonId) +
                '/draft/pinta-model?blockId=' +
                encodeURIComponent(owner.blockId),
              { signal },
            )
            return loadPintaLessonModel(view, nativeModel, { signal })
          },
        })
        current()
        setPrepared({ identity: owner.identity, value })
      } catch (error) {
        try {
          current()
        } catch {
          return
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Não consegui abrir o desenho completo. Seus dados foram mantidos.',
        )
      }
    })()
    return () => signalOwner.abort()
  }, [
    props.authorId,
    props.lessonId,
    props.blockId,
    props.opening,
    props.seed,
    props.replacePreviousJSON,
    nativeModel,
    editorIdentity.key,
    attempt,
  ])
  const controller = useMemo(() => {
    const owner = {
      authorId: props.authorId,
      lessonId: props.lessonId,
      blockId: props.blockId,
      opening: props.opening,
      editorOwner: props.editorOwner,
      seed: props.seed,
    }
    let capturedHandle: PintaHandle | null = null
    const assertCurrent = () => {
      const current = latest.current
      current.assertCurrent()
      if (
        current.authorId !== owner.authorId ||
        current.lessonId !== owner.lessonId ||
        current.blockId !== owner.blockId ||
        current.opening !== owner.opening ||
        current.editorOwner !== owner.editorOwner ||
        current.seed !== owner.seed ||
        !owner.opening.isCurrent() ||
        (capturedHandle && pinta.current !== capturedHandle)
      )
        throw Error('A abertura do desenho mudou. Revise o bloco antes de continuar.')
    }
    const capture = async (unsaved: boolean) => {
      assertCurrent()
      const handle = pinta.current
      if (!handle) return null
      capturedHandle = handle
      const document = await (unsaved ? handle.captureUnsavedDocument() : handle.captureDocument())
      assertCurrent()
      return document
    }
    const path = '/api/members/lessons/' + encodeURIComponent(owner.lessonId) + '/draft/pinta-model'
    return new PintaLessonModelCapture<T>({
      blockId: owner.blockId,
      session: props.session,
      assertCurrent,
      assertWritable: () => {
        assertCurrent()
        if (!latest.current.session.canEdit())
          throw Error(
            'Resolva o estado do rascunho antes de guardar o modelo. Seu desenho local foi mantido.',
          )
      },
      captureDocument: () => capture(false),
      captureUnsavedDocument: () => capture(true),
      captureControls: () => {
        assertCurrent()
        return latest.current.captureControls()
      },
      uploader: new PintaLessonModelUpload(
        owner.lessonId,
        {
          send: (method, body, signal) => apiSend<unknown>(path, method, body, { signal }),
          async put(url, bytes, signal) {
            const result = await fetch(url, {
              method: 'PUT',
              signal,
              credentials: 'omit',
              headers: { 'content-type': 'application/gzip' },
              body: bytes,
            })
            if (!result.ok)
              throw Error('Não consegui enviar o desenho completo. A edição foi mantida.')
          },
        },
        owner.authorId,
      ),
    })
  }, [
    props.authorId,
    props.lessonId,
    props.blockId,
    props.opening,
    props.editorOwner,
    props.seed,
    props.session,
  ])
  const mounted = useRef<{ controller: typeof controller; ticket: object } | null>(null)
  useEffect(() => {
    const ticket = {}
    mounted.current = { controller, ticket }
    // Strict Mode may replay this effect for the same owner. A real change/unmount still retires it.
    return () =>
      queueMicrotask(() => {
        const current = mounted.current
        if (current?.controller !== controller || current.ticket === ticket) controller.retire()
      })
  }, [controller])
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  )
  const changed = useCallback(() => {
    edited.current = true
    controller.changed()
  }, [controller])
  useImperativeHandle(
    props.captureRef,
    () => ({
      flush: () => {
        controller.changed()
        return controller.flush()
      },
      portable: () => controller.portable(),
    }),
    [controller],
  )
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (edited.current && controller.getSnapshot().status !== 'saved') {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [controller])
  const local = prepared?.identity === editorIdentity.key ? prepared.value : null
  const ready = local?.kind === 'ready' ? local : null
  const choose = async (kind: 'local' | 'model') => {
    if (local?.kind !== 'conflict') return
    const selected = editorIdentity.key
    setChoosing(true)
    setLoadError('')
    try {
      const value = await (kind === 'local' ? local.continueLocal() : local.selectModel())
      if (identity.current === selected) setPrepared({ identity: selected, value })
    } catch (error) {
      if (identity.current === selected)
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Não consegui abrir o desenho. Seus dados foram mantidos.',
        )
    } finally {
      if (identity.current === selected) setChoosing(false)
    }
  }
  const download = (json: string, name: string) => {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' })),
      link = window.document.createElement('a')
    link.href = url
    link.download = name + '.pinta.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="space-y-3">
      {ready ? (
        <PintaEmbed
          key={editorIdentity.key}
          initialDocument={ready.json}
          persistence={ready.store}
          handleRef={pinta}
          onDocumentChange={changed}
        />
      ) : local?.kind === 'conflict' ? (
        <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
          <p role="alert" className="text-sm">
            {local.reason === 'unavailable'
              ? 'Não consegui conferir o modelo da aula. Seu desenho deste navegador foi mantido.'
              : 'Há um desenho deste navegador diferente do modelo da aula. Escolha qual continuar.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={choosing}
              onClick={() => void choose('local')}
            >
              Continuar desenho deste navegador
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={choosing}
              onClick={() => void choose('model')}
            >
              Usar modelo da aula e guardar cópia local
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => download(local.localJSON, 'desenho-deste-navegador')}
            >
              Baixar desenho deste navegador
            </Button>
          </div>
        </div>
      ) : (
        <p
          role={loadError ? 'alert' : 'status'}
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          {loadError || (
            <>
              <Spinner />
              Abrindo o desenho completo…
            </>
          )}
        </p>
      )}
      {loadError && local?.kind === 'conflict' && (
        <p role="alert" className="text-sm text-destructive">
          {loadError}
        </p>
      )}
      {loadError && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAttempt((value) => value + 1)}
        >
          Tentar abrir novamente
        </Button>
      )}
      <p
        role={state.status === 'error' ? 'alert' : 'status'}
        className="text-sm text-muted-foreground"
      >
        {state.status === 'error'
          ? state.error
          : state.status === 'saving'
            ? 'Guardando o desenho completo…'
            : state.status === 'saved'
              ? 'Desenho guardado no rascunho.'
              : 'Há alterações no desenho para guardar.'}
      </p>
      {state.status === 'error' && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void controller.flush().catch(() => {})}
          >
            Tentar guardar novamente
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setDownloadError('')
              const selected = editorIdentity.key
              void controller
                .portable()
                .then((snapshot) => {
                  if (identity.current === selected) download(snapshot.json, snapshot.root.name)
                })
                .catch(() => {
                  if (identity.current === selected)
                    setDownloadError('Não consegui baixar o desenho completo. Tente novamente.')
                })
            }}
          >
            Baixar desenho completo
          </Button>
        </div>
      )}
      {ready?.hasRecovery && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            const selected = editorIdentity.key
            setDownloadError('')
            void (async () => {
              const port = ready.store.lessonDocument
              if (!port) throw Error('Armazenamento indisponível')
              const backup = await port.captureRecovery()
              if (identity.current !== selected) return
              if (!backup) throw Error('A cópia anterior não está disponível.')
              download(backup.json, backup.root.name + '-anterior')
            })().catch(() => {
              if (identity.current === selected)
                setDownloadError(
                  'Não consegui baixar a cópia local anterior. Seus dados foram mantidos.',
                )
            })
          }}
        >
          Baixar desenho local anterior
        </Button>
      )}
      {downloadError && (
        <p role="alert" className="text-sm text-destructive">
          {downloadError}
        </p>
      )}
    </div>
  )
}
