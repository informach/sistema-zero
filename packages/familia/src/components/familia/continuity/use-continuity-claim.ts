'use client'

import {
  type AdultLearnerOwnership,
  AdultLearnerOwnershipSchema,
  FAMILY_CONTINUITY_POLICY_VERSION,
  type FamilyContinuityPreview,
  FamilyContinuityPreviewSchema,
} from '@sistemazero/core/family-continuity'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { apiSend } from '@/lib/api'
import { continuityInvitation } from '@/lib/continuity-invitation'
import { continuityFailure } from './continuity-errors'

type View =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'unavailable' }
  | { kind: 'session_changed' }
  | { kind: 'pending'; profile: Extract<FamilyContinuityPreview, { state: 'pending' }> }
  | { kind: 'completed'; ownership: AdultLearnerOwnership }

const BASE = '/api/familia/continuidade'
const Sent = z.strictObject({ sent: z.boolean() })

/** A prévia não aceita o vínculo. O código só é consumido junto do comando definitivo no Auth. */
export function useContinuityClaim(userId: string) {
  const [view, setView] = useState<View>({ kind: 'loading' })
  const [code, setCode] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const token = useRef<string | null>(null)
  const pending = useRef<AbortController | null>(null)
  const ended = useRef(false)
  const capture = useLearningRequestInstance(`continuity:${userId}`, () => {
    ended.current = true
    pending.current?.abort()
    token.current = null
    setCode('')
    setAcknowledged(false)
    setView({ kind: 'session_changed' })
    setBusy(false)
    setNotice('')
    setError(null)
  })
  const complete = useCallback((ownership: AdultLearnerOwnership) => {
    token.current = null
    setCode('')
    setAcknowledged(false)
    setView({ kind: 'completed', ownership })
    try {
      continuityInvitation.forget(window.sessionStorage)
      setNotice('Seu acesso próprio foi confirmado.')
    } catch {
      setNotice(
        'Seu acesso foi confirmado. Feche esta aba ao terminar: não conseguimos limpar o convite guardado nela.',
      )
    }
  }, [])
  const preview = useCallback(async () => {
    if (pending.current || ended.current) return
    const controller = new AbortController()
    const current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setCode('')
    setAcknowledged(false)
    setNotice('')
    setView({ kind: 'loading' })
    try {
      const secret = continuityInvitation.read(window.sessionStorage)
      if (!secret) {
        setView({ kind: 'missing' })
        return
      }
      token.current = secret
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
      const response = FamilyContinuityPreviewSchema.parse(
        await apiSend<unknown>(`${BASE}/previa`, 'POST', { token: secret }, undefined, {
          signal,
        }),
      )
      signal.throwIfAborted()
      if (!current() || controller.signal.aborted) return
      if (response.state === 'completed') {
        if (response.ownership.userId !== userId) throw new Error('Titularidade inconsistente.')
        complete(response.ownership)
      } else {
        if (Date.parse(response.expiresAt) <= Date.now()) throw new Error('Prévia vencida.')
        setView({ kind: 'pending', profile: response })
      }
    } catch (cause) {
      if (current() && !controller.signal.aborted) {
        setView({ kind: 'unavailable' })
        setError(continuityFailure(cause).message)
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }, [capture, complete, userId])
  useEffect(() => {
    ended.current = false
    void preview()
    return () => {
      pending.current?.abort()
      pending.current = null
      token.current = null
    }
  }, [preview])

  async function execute(work: (signal: AbortSignal, current: () => boolean) => Promise<void>) {
    if (pending.current || ended.current || view.kind !== 'pending') return
    const controller = new AbortController()
    const current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      await work(AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]), current)
    } catch (cause) {
      if (current() && !controller.signal.aborted) setError(continuityFailure(cause).message)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }
  async function requestCode() {
    await execute(async (signal, current) => {
      const result = Sent.parse(
        await apiSend<unknown>(`${BASE}/codigo`, 'POST', {}, undefined, { signal }),
      )
      signal.throwIfAborted()
      if (!current()) return
      setNotice(
        result.sent
          ? 'Código enviado ao e-mail da sua conta.'
          : 'Não foi enviado um novo código agora. Confira seu e-mail ou aguarde antes de tentar novamente.',
      )
    })
  }
  async function claim() {
    if (view.kind !== 'pending' || !token.current || !acknowledged || !/^\d{6}$/.test(code)) return
    const body = {
      token: token.current,
      code,
      policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
      acknowledgeOwnProfile: true,
    }
    const profileId = view.profile.profileId
    await execute(async (signal, current) => {
      const result = AdultLearnerOwnershipSchema.parse(
        await apiSend<unknown>(`${BASE}/confirmar`, 'POST', body, undefined, { signal }),
      )
      signal.throwIfAborted()
      if (!current()) return
      if (result.userId !== userId || result.profileId !== profileId)
        throw new Error('Titularidade inconsistente.')
      complete(result)
    })
  }
  return {
    view,
    code,
    setCode,
    acknowledged,
    setAcknowledged,
    busy,
    error,
    notice,
    preview,
    requestCode,
    claim,
  }
}
