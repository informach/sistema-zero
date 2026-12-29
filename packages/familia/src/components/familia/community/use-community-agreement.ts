'use client'
import {
  COMMUNITY_AGREEMENT,
  type CommunityAgreementCommand,
  CommunityAgreementStateSchema,
} from '@sistemazero/core/community-agreements'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
export type AgreementPhase =
  | 'loading'
  | 'required'
  | 'accepting'
  | 'accepted'
  | 'unavailable'
  | 'session_changed'
/** Estado de apresentação apenas: o Hub confere seu próprio recibo em cada TX de participação. */
export function useCommunityAgreement(enabled: boolean, scope: string) {
  const [data, setData] = useState<{ scope: string; phase: AgreementPhase }>({
      scope,
      phase: 'loading',
    }),
    changed = useRef(false),
    pending = useRef<CommunityAgreementCommand | null>(null)
  const capture = useLearningRequestInstance(scope, () => {
    changed.current = true
    pending.current = null
    setData({ scope, phase: 'session_changed' })
  })
  const refresh = useCallback(async () => {
    if (!enabled || changed.current) return
    const current = capture()
    setData({ scope, phase: 'loading' })
    try {
      const state = CommunityAgreementStateSchema.parse(
        await apiGet<unknown>('/api/hub/community-agreements'),
      )
      if (!current()) return
      setData({ scope, phase: state.receipt ? 'accepted' : 'required' })
    } catch {
      if (current()) setData({ scope, phase: 'unavailable' })
    }
  }, [enabled, scope, capture])
  useEffect(() => {
    changed.current = false
    pending.current = null
    void refresh()
  }, [refresh])
  const accept = useCallback(async () => {
    if (!enabled || changed.current || data.scope !== scope || data.phase !== 'required') return
    const current = capture()
    // Documento constante validado pelo GET: nenhuma versão/hash do navegador concede acesso.
    const document = COMMUNITY_AGREEMENT
    const command = pending.current ?? {
      operationId: crypto.randomUUID(),
      version: document.version,
      documentHash: document.documentHash,
    }
    pending.current = command
    setData({ scope, phase: 'accepting' })
    try {
      const state = CommunityAgreementStateSchema.parse(
        await apiSend<unknown>('/api/hub/community-agreements', 'POST', command),
      )
      if (!current()) return
      if (state.receipt?.operationId !== command.operationId)
        throw new Error('Resposta de outra operação de aceite.')
      setData({ scope, phase: 'accepted' })
    } catch {
      if (current()) setData({ scope, phase: 'unavailable' })
    }
  }, [enabled, scope, data, capture])
  const phase = data.scope === scope ? data.phase : 'loading'
  return { phase, canParticipate: !enabled || phase === 'accepted', accept, refresh }
}
