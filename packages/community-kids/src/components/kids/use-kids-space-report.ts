'use client'

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiSend } from '@/lib/api'

type ReportTarget = {
  target: 'threads' | 'comments'
  id: string
  operationId: string
}

/** Estado e comando da denúncia; mantém a moderação fora do orquestrador do espaço. */
export function useKidsSpaceReport() {
  const [target, setTarget] = useState<ReportTarget | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const submitted = useRef<{ operationId: string; reason: string } | null>(null)

  const onReport = useCallback((kind: ReportTarget['target'], id: string) => {
    submitted.current = null
    setReason('')
    setTarget({ target: kind, id, operationId: crypto.randomUUID() })
  }, [])

  async function submit() {
    if (!target) return
    const trimmedReason = reason.trim()
    if (!trimmedReason) {
      toast.error('Conta pra gente o que aconteceu. ✏️')
      return
    }
    const intent = submitted.current ?? { operationId: target.operationId, reason: trimmedReason }
    submitted.current = intent
    setBusy(true)
    try {
      await apiSend(`/api/hub/${target.target}/${encodeURIComponent(target.id)}/report`, 'POST', {
        operationId: intent.operationId,
        reason: intent.reason,
      })
      toast.success('Avisamos a equipe. Obrigado! 💙')
      setTarget(null)
    } catch (error) {
      toast.error((error as ApiError).message ?? 'Não consegui avisar.')
    } finally {
      setBusy(false)
    }
  }

  return {
    onReport,
    report: {
      reportOpen: target !== null,
      reportReason: reason,
      reportBusy: busy,
      onReportReasonChange: (value: string) => {
        if (!submitted.current) setReason(value)
      },
      reportReasonLocked: submitted.current !== null,
      onCloseReport: () => {
        if (!busy) setTarget(null)
      },
      onSubmitReport: submit,
    },
  }
}
