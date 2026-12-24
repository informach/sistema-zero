'use client'

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiSend } from '@/lib/api'

type ReportTarget = {
  target: 'threads' | 'comments'
  id: string
  operationId: string
}

/**
 * Estado e comando da denúncia; mantém a moderação fora do orquestrador do espaço.
 *
 * `naTela` (Explorador, 24/12/2026): a janela dela mostra o "Obrigado por avisar" e a falha, no lugar
 * do aviso flutuante. O motivo vem pronto em `onSubmitReason` (a opção tocada e o que ela contou).
 */
export function useKidsSpaceReport(naTela = false) {
  const [target, setTarget] = useState<ReportTarget | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [foi, setFoi] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const submitted = useRef<{ operationId: string; reason: string } | null>(null)

  const onReport = useCallback((kind: ReportTarget['target'], id: string) => {
    submitted.current = null
    setReason('')
    setFoi(false)
    setErro(null)
    setTarget({ target: kind, id, operationId: crypto.randomUUID() })
  }, [])

  async function submit(value: string) {
    if (!target || busy) return
    const trimmedReason = value.trim()
    if (!trimmedReason) {
      toast.error('Conta pra gente o que aconteceu. ✏️')
      return
    }
    const intent = submitted.current ?? { operationId: target.operationId, reason: trimmedReason }
    submitted.current = intent
    setBusy(true)
    setErro(null)
    try {
      await apiSend(`/api/hub/${target.target}/${encodeURIComponent(target.id)}/report`, 'POST', {
        operationId: intent.operationId,
        reason: intent.reason,
      })
      if (naTela) {
        setFoi(true)
        return
      }
      toast.success('Avisamos a equipe. Obrigado! 💙')
      setTarget(null)
    } catch (error) {
      if (naTela) setErro('Não deu para avisar agora. Tente de novo ou chame um adulto.')
      else toast.error((error as ApiError).message ?? 'Não consegui avisar.')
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
      onSubmitReport: () => void submit(reason),
      onSubmitReason: (value: string) => void submit(value),
      reportFoi: foi,
      reportErro: erro,
    },
  }
}
