'use client'

import { Button } from '@sistemazero/ui/button'
import { Spinner } from '@sistemazero/ui/spinner'
import { Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { activityErrorIssues } from '@/lib/activity-library'
import {
  type ActivityManifestExportTarget,
  activityManifestDownloadSource,
  activityManifestErrorMessage,
  activityManifestFilename,
  exportActivityManifest,
} from '@/lib/activity-manifests'
import { downloadJsonSource } from '@/lib/download-json'
import { ErrorNote } from './activity-fields'

type Props = {
  target: ActivityManifestExportTarget
  disabled?: boolean
  disabledReason?: string
}

/** Export reads the saved draft from the server, including its stable source identity. */
export function ActivityManifestExport(props: Props) {
  return <ExportSession key={`${props.target.kind}:${props.target.id}`} {...props} />
}

function ExportSession({ target, disabled = false, disabledReason }: Props) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(false)
  const [failure, setFailure] = useState<{
    message: string
    issues: ReturnType<typeof activityErrorIssues>
  } | null>(null)
  const live = useRef({ mounted: false, controller: null as AbortController | null })
  useEffect(() => {
    live.current.mounted = true
    return () => {
      live.current.mounted = false
      live.current.controller?.abort()
    }
  }, [])
  useEffect(() => {
    if (disabled) {
      live.current.controller?.abort()
      setBusy(false)
    }
  }, [disabled])
  async function download() {
    if (disabled || busy) return
    setBusy(true)
    setFailure(null)
    setNotice(false)
    const controller = new AbortController()
    live.current.controller = controller
    try {
      const manifest = await exportActivityManifest(target, controller.signal)
      if (!live.current.mounted || controller.signal.aborted) return
      downloadJsonSource(
        activityManifestFilename(manifest),
        activityManifestDownloadSource(manifest),
      )
      setNotice(true)
    } catch (error) {
      if (live.current.mounted && !controller.signal.aborted)
        setFailure({
          message: activityManifestErrorMessage(error),
          issues: activityErrorIssues(error),
        })
    } finally {
      if (live.current.mounted && !controller.signal.aborted) setBusy(false)
    }
  }
  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        className="min-h-11"
        disabled={disabled || busy}
        onClick={() => void download()}
      >
        {busy ? <Spinner /> : <Download className="size-4" />}
        {target.kind === 'library' ? 'Exportar biblioteca' : 'Exportar atividade'}
      </Button>
      <p className="max-w-xl text-xs text-muted-foreground">
        {disabled && disabledReason
          ? disabledReason
          : 'Baixa o conteúdo salvo em JSON, com respostas de referência para a equipe. A versão atual aceita atividades interativas sem anexos ou projetos.'}
      </p>
      {notice ? (
        <p role="status" className="text-sm text-success-foreground">
          Manifesto preparado para download.
        </p>
      ) : null}
      <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />
    </div>
  )
}
