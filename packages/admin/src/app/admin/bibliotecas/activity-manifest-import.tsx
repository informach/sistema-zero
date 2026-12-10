'use client'

import {
  ACTIVITY_MANIFEST_MAX_BYTES,
  type ActivityManifest,
  type ActivityManifestApplyView,
  type ActivityManifestPreviewView,
  type ApplyActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { Check, FileJson, Upload, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { activityErrorIssues, formatIssuePath } from '@/lib/activity-library'
import {
  ActivityManifestSourceError,
  activityManifestErrorMessage,
  activityManifestItems,
  activityManifestResolutionKey,
  applyActivityManifest,
  isActivityManifestDefinitiveRefusal,
  isActivityManifestPreviewStale,
  parseActivityManifestSource,
  previewActivityManifest,
} from '@/lib/activity-manifests'
import { ErrorNote } from './activity-fields'
import { ActivityManifestComparison } from './activity-manifest-comparison'

type Props = {
  targetLibraryId: string | null
  targetLibraryTitle?: string
  canWrite: boolean
  disabled?: boolean
  disabledReason?: string
  onImported: (
    result: ActivityManifestApplyView,
    kind: ActivityManifest['kind'],
  ) => void | Promise<void>
  onOpenDraft?: (draftId: string, activityId: string) => void
  onBusyChange?: (busy: boolean) => void
}
type Resolution = ApplyActivityManifestCommand['resolutions'][number]
type Preview = { view: ActivityManifestPreviewView; manifest: ActivityManifest }
type ImportedPart = {
  index: number
  name: string
  result: ActivityManifestApplyView
  kind: ActivityManifest['kind']
}
const MAX_SELECTED_FILES = 50
const MAX_SELECTION_BYTES = 64 * 1024 * 1024
type Failure = {
  message: string
  issues: ReturnType<typeof activityErrorIssues>
  sourceIssues: readonly { path: readonly PropertyKey[]; message: string }[]
}
const statusLabels = {
  create: 'Nova',
  update: 'Atualizar',
  unchanged: 'Sem mudança',
  conflict: 'Precisa de escolha',
} as const
const resultLabels = {
  created: 'Rascunho criado',
  updated: 'Rascunho atualizado',
  unchanged: 'Sem mudança',
  kept: 'Conteúdo do Admin mantido',
} as const

function failureOf(error: unknown): Failure {
  return {
    message: activityManifestErrorMessage(error),
    issues: activityErrorIssues(error),
    sourceIssues: error instanceof ActivityManifestSourceError ? error.issues : [],
  }
}

/** A different destination or permission starts a separate import session. */
export function ActivityManifestImport(props: Props) {
  return (
    <ManifestImportSession key={`${props.targetLibraryId ?? 'new'}:${props.canWrite}`} {...props} />
  )
}

function ManifestImportSession({
  targetLibraryId,
  targetLibraryTitle,
  canWrite,
  disabled = false,
  disabledReason,
  onImported,
  onOpenDraft,
  onBusyChange,
}: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [files, setFiles] = useState<readonly File[]>([])
  const [fileIndex, setFileIndex] = useState(0)
  const [importedParts, setImportedParts] = useState<readonly ImportedPart[]>([])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, Resolution>>({})
  const [busy, setBusy] = useState<'file' | 'preview' | 'apply' | 'open' | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [result, setResult] = useState<ActivityManifestApplyView | null>(null)
  const [awaitingRetry, setAwaitingRetry] = useState(false)
  const pendingApply = useRef<ApplyActivityManifestCommand | null>(null)
  const live = useRef({ mounted: false, epoch: 0, controller: null as AbortController | null })
  useEffect(() => {
    live.current.mounted = true
    return () => {
      live.current.mounted = false
      live.current.epoch++
      live.current.controller?.abort()
    }
  }, [])
  useEffect(() => {
    onBusyChange?.(busy !== null)
    return () => onBusyChange?.(false)
  }, [busy, onBusyChange])

  const locked = disabled || busy !== null || awaitingRetry || result !== null
  const begin = () => {
    live.current.controller?.abort()
    const controller = new AbortController()
    live.current.controller = controller
    const epoch = ++live.current.epoch
    return {
      signal: controller.signal,
      current: () =>
        live.current.mounted && live.current.epoch === epoch && !controller.signal.aborted,
    }
  }
  function change(text: string, name: string | null = null, keepSelection = false) {
    live.current.epoch++
    live.current.controller?.abort()
    setSource(text)
    setFileName(name)
    setPreview(null)
    setResolutions({})
    setFailure(null)
    setResult(null)
    setAwaitingRetry(false)
    pendingApply.current = null
    if (!keepSelection) {
      setFiles([])
      setFileIndex(0)
      setImportedParts([])
    }
  }
  async function readFile(file: File) {
    change('', file.name, true)
    const request = begin()
    setBusy('file')
    setFailure(null)
    setPreview(null)
    setResolutions({})
    try {
      if (file.size > ACTIVITY_MANIFEST_MAX_BYTES)
        throw new ActivityManifestSourceError(
          'O arquivo deve ter até 2 MiB. Divida bibliotecas maiores em arquivos menores.',
        )
      const text = await file.text()
      if (!request.current()) return
      change(text, file.name, true)
      setBusy(null)
    } catch (error) {
      if (request.current()) {
        setFailure(failureOf(error))
        setBusy(null)
      }
    }
  }
  async function readFiles(selection: readonly File[]) {
    if (!selection.length || locked) return
    if (
      selection.length > MAX_SELECTED_FILES ||
      selection.some((file) => file.size > ACTIVITY_MANIFEST_MAX_BYTES) ||
      selection.reduce((total, file) => total + file.size, 0) > MAX_SELECTION_BYTES
    ) {
      setFailure(
        failureOf(
          new ActivityManifestSourceError(
            'Selecione até 50 arquivos, com até 2 MiB por arquivo e 64 MiB no total.',
          ),
        ),
      )
      return
    }
    setFiles(selection)
    setFileIndex(0)
    setImportedParts([])
    await readFile(selection[0]!)
  }
  async function nextFile() {
    const next = files[fileIndex + 1]
    if (!next || busy !== null || disabled || awaitingRetry || (canWrite && !result)) return
    setFileIndex((current) => current + 1)
    await readFile(next)
  }
  async function inspect() {
    if (locked) return
    const request = begin()
    setBusy('preview')
    setFailure(null)
    setPreview(null)
    setResolutions({})
    pendingApply.current = null
    try {
      const manifest = parseActivityManifestSource(source, targetLibraryId)
      const view = await previewActivityManifest({ manifest, targetLibraryId }, request.signal)
      if (request.current()) setPreview({ view, manifest })
    } catch (error) {
      if (request.current()) setFailure(failureOf(error))
    } finally {
      if (request.current()) setBusy(null)
    }
  }
  async function openResult(value: ActivityManifestApplyView, kind: ActivityManifest['kind']) {
    const request = begin()
    setBusy('open')
    try {
      await onImported(value, kind)
      if (request.current()) setFailure(null)
    } catch {
      if (request.current())
        setFailure({
          message:
            'A importação foi concluída, mas a biblioteca não abriu. Tente abrir novamente; não é preciso importar outra vez.',
          issues: [],
          sourceIssues: [],
        })
    } finally {
      if (request.current()) setBusy(null)
    }
  }
  const conflicts = preview
    ? [
        ...(preview.view.library.status === 'conflict'
          ? [{ ...preview.view.library, kind: 'library' as const }]
          : []),
        ...preview.view.items
          .filter((item) => item.status === 'conflict')
          .map((item) => ({ ...item, kind: 'activity' as const })),
      ]
    : []
  const unresolved = conflicts.filter(
    (item) =>
      !item.sourceNamespace ||
      !item.key ||
      !resolutions[activityManifestResolutionKey(item.kind, item.sourceNamespace, item.key)],
  )
  const blocked = conflicts.some((item) => item.allowedActions.length === 0)

  async function apply() {
    if (!preview || !canWrite || disabled || busy !== null || blocked || unresolved.length > 0)
      return
    const command = pendingApply.current ?? {
      manifest: preview.manifest,
      targetLibraryId,
      expectedFingerprint: preview.view.fingerprint,
      operationId: crypto.randomUUID(),
      resolutions: Object.values(resolutions),
    }
    pendingApply.current = command
    setBusy('apply')
    setFailure(null)
    const request = begin()
    try {
      const applied = await applyActivityManifest(command, request.signal)
      if (!request.current()) return
      setResult(applied)
      setAwaitingRetry(false)
      pendingApply.current = null
      setBusy(null)
      if (files.length > 1) {
        setImportedParts((parts) => [
          ...parts.filter((part) => part.index !== fileIndex),
          {
            index: fileIndex,
            name: fileName ?? `Parte ${fileIndex + 1}`,
            result: applied,
            kind: preview.manifest.kind,
          },
        ])
      } else await openResult(applied, preview.manifest.kind)
    } catch (error) {
      if (!request.current()) return
      setFailure(failureOf(error))
      if (isActivityManifestDefinitiveRefusal(error)) {
        pendingApply.current = null
        setAwaitingRetry(false)
        if (isActivityManifestPreviewStale(error)) {
          setPreview(null)
          setResolutions({})
        }
      } else setAwaitingRetry(true)
      setBusy(null)
    }
  }
  function choose(
    kind: Resolution['kind'],
    sourceNamespace: string,
    key: string,
    action: Resolution['action'],
  ) {
    setResolutions((before) => ({
      ...before,
      [activityManifestResolutionKey(kind, sourceNamespace, key)]: {
        kind,
        sourceNamespace,
        key,
        action,
      },
    }))
  }
  const importedItems = preview ? activityManifestItems(preview.manifest) : []
  const counts = preview?.view.items.reduce(
    (total, item) => {
      total[item.status]++
      return total
    },
    { create: 0, update: 0, unchanged: 0, conflict: 0 },
  )

  if (!open)
    return (
      <div className="space-y-2">
        <Button
          variant="outline"
          className="min-h-11"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          <Upload className="size-4" /> Importar manifesto
        </Button>
        {disabledReason && disabled ? (
          <p className="text-sm text-muted-foreground">{disabledReason}</p>
        ) : null}
      </div>
    )
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2">
            <FileJson className="size-5 text-primary" /> Importar manifesto
          </CardTitle>
          <CardDescription>
            {targetLibraryId ? (
              <>
                Destino: <strong>{targetLibraryTitle ?? 'esta biblioteca'}</strong>. Você pode
                trazer uma atividade ou uma biblioteca inteira para cá.
              </>
            ) : (
              'Traga uma biblioteca completa. Para importar uma atividade avulsa, abra primeiro a biblioteca de destino.'
            )}
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11"
          aria-label="Fechar importação"
          disabled={busy !== null}
          onClick={() => setOpen(false)}
        >
          <X className="size-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
          <p>
            Esta versão leva desafios interativos e orientações em texto. Projetos e anexos ficam
            para outro formato.
          </p>
          <p className="mt-2">
            As atividades entram em rascunhos, que você pode editar normalmente depois. Revisões já
            publicadas continuam iguais. Atividades fora do arquivo são preservadas.
          </p>
        </div>
        {disabled ? (
          <p role="status" className="text-sm">
            {disabledReason ?? 'Resolva as alterações pendentes antes de importar.'}
          </p>
        ) : null}
        {files.length > 1 ? (
          <section
            aria-label="Partes selecionadas"
            className="space-y-2 rounded-xl border border-border p-4 text-sm"
          >
            <p className="font-semibold">
              Arquivo {fileIndex + 1} de {files.length}: {fileName}
            </p>
            <p>
              {importedParts.length} de {files.length} arquivos importados. Confira e aplique cada
              parte; as anteriores ficam salvas.
            </p>
            <p className="text-muted-foreground">
              A seleção fica nesta tela. Se você sair, pode selecionar os arquivos novamente: a
              conferência identifica o que já foi importado.
            </p>
            {importedParts.length ? (
              <details>
                <summary className="min-h-11 cursor-pointer py-3">Ver arquivos importados</summary>
                <ul className="space-y-2">
                  {importedParts.map((part) => (
                    <li key={part.index} className="flex flex-wrap items-center gap-2">
                      <Check className="size-4 text-success" />
                      <span className="min-w-0 flex-1 break-all">{part.name}</span>
                      <Button
                        variant="ghost"
                        className="min-h-11"
                        disabled={busy !== null || awaitingRetry}
                        onClick={() => void openResult(part.result, part.kind)}
                      >
                        Abrir resultado
                      </Button>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            {!canWrite && preview && files[fileIndex + 1] ? (
              <Button
                variant="outline"
                className="min-h-11"
                disabled={busy !== null || disabled}
                onClick={() => void nextFile()}
              >
                Próximo arquivo para conferir
              </Button>
            ) : null}
            {!source && failure && files[fileIndex] ? (
              <Button
                variant="outline"
                className="min-h-11"
                disabled={busy !== null || disabled}
                onClick={() => void readFile(files[fileIndex]!)}
              >
                Tentar ler esta parte
              </Button>
            ) : null}
          </section>
        ) : null}
        <fieldset className="min-w-0 space-y-4" disabled={locked}>
          <Field
            label="Escolher arquivo JSON"
            htmlFor={`${id}-file`}
            hint="Você pode selecionar várias partes. Até 2 MiB e 50 atividades por arquivo."
          >
            <input
              id={`${id}-file`}
              type="file"
              multiple
              accept=".json,application/json"
              className="block min-h-11 w-full rounded-lg border border-input p-2 text-sm"
              onChange={(event) => {
                const selected = Array.from(event.currentTarget.files ?? [])
                event.currentTarget.value = ''
                if (selected.length) void readFiles(selected)
              }}
            />
          </Field>
          <Field
            label="Ou colar o conteúdo JSON"
            htmlFor={`${id}-source`}
            hint={
              fileName
                ? `Arquivo carregado: ${fileName}`
                : 'A conferência compara o arquivo com o que está salvo no Admin.'
            }
          >
            <Textarea
              id={`${id}-source`}
              rows={7}
              value={source}
              spellCheck={false}
              className="max-h-80 font-mono text-xs"
              onChange={(event) => change(event.target.value)}
            />
          </Field>
          <Button
            variant="outline"
            className="min-h-11"
            disabled={!source.trim() || locked}
            onClick={() => void inspect()}
          >
            {busy === 'preview' || busy === 'file' ? <Spinner /> : <FileJson className="size-4" />}{' '}
            Conferir importação
          </Button>
        </fieldset>
        <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />
        {failure?.sourceIssues.length ? (
          <ul className="list-disc space-y-1 pl-5 text-sm text-destructive">
            {failure.sourceIssues.slice(0, 20).map((issue, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: immutable validation result, no editable rows.
              <li key={`${issue.path.join('.')}:${index}`}>
                {formatIssuePath(
                  issue.path.filter((part): part is string | number => typeof part !== 'symbol'),
                )}
                : {issue.message}
              </li>
            ))}
          </ul>
        ) : null}
        {awaitingRetry ? (
          <p
            role="status"
            className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm"
          >
            A confirmação não chegou. Mantivemos este pedido para repetir a mesma importação com
            segurança. O arquivo e as escolhas ficam guardados até a resposta.
          </p>
        ) : null}

        {preview ? (
          <section
            aria-label="Prévia da importação"
            className="space-y-4 rounded-2xl border border-primary/25 bg-primary/5 p-3 sm:p-5"
          >
            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold">Confira o que vai entrar</h3>
              <p className="text-sm">
                {counts?.create} {counts?.create === 1 ? 'nova' : 'novas'} · {counts?.update} para
                atualizar · {counts?.unchanged} sem mudança · {counts?.conflict} com conflito
              </p>
            </div>
            <article className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold">Dados da biblioteca</h4>
                <Badge variant={preview.view.library.status === 'conflict' ? 'warning' : 'muted'}>
                  {statusLabels[preview.view.library.status]}
                </Badge>
              </div>
              <p className="text-sm">
                {preview.view.library.incoming?.title ??
                  preview.view.library.current?.title ??
                  targetLibraryTitle}
              </p>
              {preview.view.library.reason ? (
                <p className="rounded-lg bg-muted p-3 text-sm">{preview.view.library.reason}</p>
              ) : null}
              {preview.view.library.status !== 'unchanged' ? (
                <ActivityManifestComparison
                  current={preview.view.library.current}
                  incoming={preview.view.library.incoming}
                />
              ) : null}
              {preview.view.library.status === 'conflict' &&
              preview.view.library.sourceNamespace &&
              preview.view.library.key ? (
                <ConflictChoice
                  name={`${id}-library`}
                  allowedActions={preview.view.library.allowedActions}
                  value={
                    resolutions[
                      activityManifestResolutionKey(
                        'library',
                        preview.view.library.sourceNamespace,
                        preview.view.library.key,
                      )
                    ]?.action
                  }
                  disabled={locked || !canWrite}
                  onChoose={(action) =>
                    choose(
                      'library',
                      preview.view.library.sourceNamespace!,
                      preview.view.library.key!,
                      action,
                    )
                  }
                />
              ) : null}
            </article>
            {preview.view.items.map((item, index) => {
              const key = activityManifestResolutionKey('activity', item.sourceNamespace, item.key)
              const incoming = importedItems.find(
                (entry) => entry.sourceNamespace === item.sourceNamespace && entry.key === item.key,
              )
              return (
                <article
                  key={key}
                  className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold">{item.title}</h4>
                    <Badge
                      variant={
                        item.status === 'conflict'
                          ? 'warning'
                          : item.status === 'create'
                            ? 'success'
                            : 'muted'
                      }
                    >
                      {statusLabels[item.status]}
                    </Badge>
                  </div>
                  {item.reason ? (
                    <p className="text-sm text-muted-foreground">{item.reason}</p>
                  ) : null}
                  {item.status !== 'unchanged' && incoming ? (
                    item.status === 'create' || item.currentContent !== null ? (
                      <ActivityManifestComparison
                        current={item.currentContent}
                        incoming={incoming.content}
                      />
                    ) : (
                      <p className="rounded-lg bg-muted p-3 text-sm">
                        O conteúdo atual não está disponível nesta comparação lado a lado. Confira o
                        aviso acima antes de escolher o que manter.
                      </p>
                    )
                  ) : null}
                  {item.status === 'conflict' ? (
                    <ConflictChoice
                      name={`${id}-activity-${index}`}
                      allowedActions={item.allowedActions}
                      value={resolutions[key]?.action}
                      disabled={locked || !canWrite}
                      onChoose={(action) =>
                        choose('activity', item.sourceNamespace, item.key, action)
                      }
                    />
                  ) : null}
                  <details className="text-xs text-muted-foreground">
                    <summary className="min-h-11 cursor-pointer py-3">Detalhes técnicos</summary>
                    <dl className="space-y-1 break-all">
                      <div>
                        <dt className="inline font-semibold">Origem: </dt>
                        <dd className="inline">{item.sourceNamespace}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold">Chave estável: </dt>
                        <dd className="inline">{item.key}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold">Versão do conteúdo: </dt>
                        <dd className="inline">{item.contentVersion}</dd>
                      </div>
                    </dl>
                  </details>
                </article>
              )
            })}
            {result ? (
              <div role="status" className="space-y-3 rounded-xl bg-success/15 p-4">
                <p className="flex items-center gap-2 font-semibold">
                  <Check className="size-4" />{' '}
                  {files[fileIndex + 1] ? 'Parte importada' : 'Importação concluída'}
                </p>
                <p className="text-sm">
                  Confira os rascunhos no editor. A revisão e a publicação continuam no fluxo
                  normal.
                </p>
                {result.items.map((item) => (
                  <div
                    key={item.draftId}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span>
                      {
                        importedItems.find(
                          (entry) =>
                            entry.sourceNamespace === item.sourceNamespace &&
                            entry.key === item.key,
                        )?.content.title
                      }{' '}
                      · {resultLabels[item.status]}
                    </span>
                    {onOpenDraft ? (
                      <Button
                        variant="outline"
                        className="min-h-11"
                        onClick={() => onOpenDraft(item.draftId, item.activityId)}
                      >
                        Abrir rascunho
                      </Button>
                    ) : null}
                  </div>
                ))}
                {files[fileIndex + 1] ? (
                  <Button
                    className="min-h-11"
                    disabled={busy !== null || disabled}
                    onClick={() => void nextFile()}
                  >
                    Carregar próxima parte
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  className="min-h-11"
                  disabled={busy !== null || Boolean(files[fileIndex + 1])}
                  onClick={() => void openResult(result, preview.manifest.kind)}
                >
                  {preview.manifest.kind === 'activity'
                    ? 'Abrir atividade importada'
                    : 'Abrir biblioteca importada'}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={busy !== null || Boolean(files[fileIndex + 1])}
                  onClick={() => change('')}
                >
                  Importar outro arquivo
                </Button>
              </div>
            ) : (
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">
                  {blocked
                    ? 'Há um impedimento que precisa ser resolvido antes de importar. Confira os recados acima.'
                    : unresolved.length > 0
                      ? `Escolha o que fazer com ${unresolved.length === 1 ? 'o conflito' : `os ${unresolved.length} conflitos`} antes de aplicar.`
                      : 'A importação grava os rascunhos e os dados da biblioteca mostrados acima.'}
                </p>
                {!canWrite ? (
                  <p className="text-sm text-muted-foreground">
                    Você pode conferir o arquivo. Só a administração aplica a importação.
                  </p>
                ) : null}
                <Button
                  className="min-h-11"
                  disabled={
                    !canWrite || disabled || busy !== null || blocked || unresolved.length > 0
                  }
                  onClick={() => void apply()}
                >
                  {busy === 'apply' ? <Spinner /> : <Upload className="size-4" />}
                  {awaitingRetry ? 'Repetir a mesma importação' : 'Aplicar importação'}
                </Button>
              </div>
            )}
          </section>
        ) : null}
      </CardContent>
    </Card>
  )
}

function ConflictChoice({
  name,
  allowedActions,
  value,
  disabled,
  onChoose,
}: {
  name: string
  allowedActions: readonly ('keep' | 'replace')[]
  value?: 'keep' | 'replace'
  disabled: boolean
  onChoose: (action: 'keep' | 'replace') => void
}) {
  if (allowedActions.length === 0)
    return <p className="text-sm text-destructive">A importação deste item está bloqueada.</p>
  return (
    <fieldset
      className="min-w-0 space-y-2 rounded-xl border border-warning/40 bg-warning/5 p-2 sm:p-3"
      disabled={disabled}
    >
      <legend className="px-1 text-sm font-semibold">Como resolver este conflito?</legend>
      {allowedActions.map((action) => (
        <label
          key={action}
          className="flex min-h-11 cursor-pointer items-start gap-2 rounded-lg p-1 text-sm sm:gap-3 sm:p-2"
        >
          <input
            className="mt-0.5 size-4 accent-primary"
            type="radio"
            name={name}
            value={action}
            checked={value === action}
            onChange={() => onChoose(action)}
          />
          <span>
            <strong className="block">
              {action === 'keep' ? 'Manter o que está no Admin' : 'Usar o conteúdo do arquivo'}
            </strong>
            {action === 'keep'
              ? 'Preserva o conteúdo atual deste item.'
              : 'Troca o conteúdo deste item, incluindo edições manuais.'}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
