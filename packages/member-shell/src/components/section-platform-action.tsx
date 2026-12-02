'use client'

import {
  PLATFORM_ACTION_LABELS,
  type PlatformAction,
  type PlatformActionResult,
} from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { useRef, useState } from 'react'
import { apiSend } from '../lib/api'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'

export function SectionPlatformAction({
  action,
  sectionId,
  revision,
  preview = false,
  completed = false,
}: {
  action: PlatformAction
  sectionId: string
  revision: string | null
  preview?: boolean
  completed?: boolean
}) {
  const player = useLessonPlayer()
  const { acaoDePlataforma, erroDoServidor } = useLessonCopy()
  const [result, setResult] = useState<PlatformActionResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  // Nonce da conferência: a mesma conferência repetida (rede caiu antes da resposta) reaproveita o
  // id e recebe o resultado original; um novo clique depois de uma resposta é outra conferência.
  const operation = useRef<{ key: string; id: string } | null>(null)
  const destination =
    action === 'customize-avatar'
      ? '/meu-avatar'
      : action === 'customize-room'
        ? '/quarto'
        : '/perfil'
  async function verify() {
    if (!player || !revision || preview || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    const key = `${player.lessonId}:${sectionId}:${revision}`
    if (operation.current?.key !== key) operation.current = { key, id: crypto.randomUUID() }
    try {
      const saved = await apiSend<PlatformActionResult>(
        `/api/members/lessons/${encodeURIComponent(player.lessonId)}/sections/${encodeURIComponent(sectionId)}/action-check`,
        'POST',
        { revision, operationId: operation.current.id },
        { 'x-sz-viewer': player.viewerId ?? '' },
      )
      operation.current = null
      setResult(saved)
      if (saved.passed) player.refreshAfterLearning?.()
    } catch (cause) {
      // Uma resposta recebida (recusa, conflito) encerra esta conferência; sem resposta, repete.
      if (typeof cause === 'object' && cause !== null && 'status' in cause) operation.current = null
      setError(erroDoServidor(cause, 'Não consegui verificar agora. Tente novamente.'))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      {player?.renderInstruction?.(
        action === 'change-theme'
          ? 'Vá em Meu perfil, escolha a sua cor e volte aqui para eu conferir!'
          : 'Deixe do seu jeito, salve e volte aqui para eu conferir!',
      )}
      <div className="flex flex-wrap gap-3">
        <a
          href={destination}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 font-medium"
        >
          {PLATFORM_ACTION_LABELS[action]}
          <span className="sr-only"> em outra aba</span>
        </a>
        <Button onClick={() => void verify()} disabled={busy || preview}>
          {busy ? 'Verificando…' : 'Verificar minha ação'}
        </Button>
      </div>
      {preview && <p className="text-sm text-muted-foreground">{acaoDePlataforma.previa}</p>}
      <div role="status" className="text-sm">
        {error || result?.feedback || (completed ? acaoDePlataforma.concluida : '')}
      </div>
      {result?.passed && player?.renderActionEvidence?.(result)}
    </div>
  )
}
