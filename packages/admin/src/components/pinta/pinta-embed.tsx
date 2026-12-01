'use client'

import '@sistemazero/pinta/styles.css'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { loadPintaLessonModel } from '@sistemazero/member-shell/lib/pinta-lesson-document'
import { Button } from '@sistemazero/ui/button'
import { Spinner } from '@sistemazero/ui/spinner'
import { type RefObject, useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'
import { loadPintaEmbedModule, type PintaEmbedModule } from './pinta-embed-loader'

type PintaComponent = PintaEmbedModule['PintaLesson']
type PintaHandle = import('@sistemazero/pinta/lesson').PintaHandle
/** O desenho já vem SANEADO de quem monta o embed (`sanitizePintaAsset` na borda). */
type PintaAsset = import('@sistemazero/pinta/lesson').PintaAsset

interface Options {
  persistence?: import('@sistemazero/pinta/lesson').PintaLessonProps['persistence']
  allowTools?: readonly string[]
  features?: import('@sistemazero/pinta/lesson').PintaLessonProps['features']
  onChange?: (asset: PintaAsset) => void
  onDocumentChange?: () => void
  /** Desenho que o editor abre — já criado pelo form (tipo + tamanho) ou o do bloco salvo. */
  /** Handle imperativo: o pai lê `getAsset()` ao salvar o bloco. */
  handleRef: RefObject<PintaHandle | null>
  className?: string
}

type Props = Options &
  (
    | { initialAsset: PintaAsset; initialDocument?: never; initialModel?: never; modelURL?: never }
    | { initialDocument: string; initialAsset?: never; initialModel?: never; modelURL?: never }
    | {
        initialModel: PintaLessonModel
        modelURL: string
        initialAsset?: never
        initialDocument?: never
      }
  )

/**
 * Pinta embutido no painel — a professora DESENHA o ponto de partida da aula aqui.
 *
 * ⭐ Prévias usam `persistence="none"`. A autoria injeta o armazenamento integral isolado do
 * bloco e captura o documento completo, preservando o trabalho enquanto o upload está pendente.
 *
 * ⚠️ `features={{resize:true, export:true}}` de propósito, ao contrário da aula: aqui quem manda
 * no tamanho é a autora (é a tela que ela está definindo), e baixar serve para reaproveitar o
 * desenho em outra aula. Na criança as duas ficam desligadas.
 */
export function PintaEmbed({
  initialAsset,
  initialDocument,
  initialModel,
  modelURL,
  handleRef,
  persistence = 'none',
  onChange,
  onDocumentChange,
  allowTools,
  features = { resize: true, export: true },
  className = 'h-[36rem]',
}: Props) {
  const [mod, setMod] = useState<PintaEmbedModule | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [modelDocument, setModelDocument] = useState<{ identity: string; json: string } | null>(
    null,
  )
  const [modelError, setModelError] = useState(false)
  const modelJson = initialModel ? canonicalJson(initialModel) : null
  const modelIdentity = modelJson && modelURL ? modelJson + ':' + modelURL : null
  useEffect(() => {
    if (!modelJson || !modelURL) return
    const controller = new AbortController(),
      identity = modelJson + ':' + modelURL
    setModelDocument(null)
    setModelError(false)
    void (async () => {
      try {
        const model = PintaLessonModelSchema.parse(JSON.parse(modelJson))
        const view = await apiGet<unknown>(modelURL, { signal: controller.signal })
        const document = await loadPintaLessonModel(view, model, { signal: controller.signal })
        if (!controller.signal.aborted) setModelDocument({ identity, json: document.json })
      } catch {
        if (!controller.signal.aborted) setModelError(true)
      }
    })()
    return () => controller.abort()
  }, [modelJson, modelURL, loadAttempt])

  useEffect(() => {
    let active = true
    if (loadAttempt > 0) setMod(null)
    void (async () => {
      setLoadError(false)
      const result = await loadPintaEmbedModule()
      if (!active) return
      if (!result.module) {
        console.error('Não foi possível carregar o Pinta na autoria.', result.error)
        setLoadError(true)
        return
      }
      setMod(result.module)
    })()
    return () => {
      active = false
    }
  }, [loadAttempt])

  const PintaLesson = mod?.PintaLesson as PintaComponent | undefined
  const document = initialModel
    ? modelDocument?.identity === modelIdentity
      ? modelDocument.json
      : null
    : initialDocument
  const seed = document ? { initialDocument: document } : initialAsset ? { initialAsset } : null

  return (
    <div className={`overflow-hidden rounded-lg border border-border bg-muted ${className}`}>
      {loadError || modelError ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground text-sm">
          <p>
            {modelError
              ? 'Não consegui abrir o modelo completo. Seus dados foram mantidos.'
              : 'Não foi possível carregar o Pinta.'}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            Tentar novamente
          </Button>
        </div>
      ) : PintaLesson && seed ? (
        <PintaLesson
          key={modelIdentity ?? 'initial'}
          handleRef={handleRef}
          {...seed}
          persistence={persistence}
          onChange={onChange}
          onDocumentChange={onDocumentChange}
          features={features}
          allowTools={allowTools}
        />
      ) : (
        <div className="flex h-full items-center justify-center gap-2 text-muted-foreground text-sm">
          <Spinner /> Carregando o Pinta...
        </div>
      )}
    </div>
  )
}
