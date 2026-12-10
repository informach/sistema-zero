'use client'

import {
  type FamilyContinuityDirectoryPage,
  type FamilyContinuityInvitationView,
  FamilyContinuityInvitationViewSchema,
} from '@sistemazero/core/family-continuity'
import { useEffect, useRef, useState } from 'react'
import { looksLikeEmail } from '@/components/community/auth/auth-fields'
import { apiSend } from '@/lib/api'
import { continuityInvitation } from '@/lib/continuity-invitation'
import { continuityFailure } from './continuity-errors'

type Item = FamilyContinuityDirectoryPage['items'][number]
const BASE = '/api/familia/continuidade'

/** Estado e transporte do convite; o segredo só vive nesta instância do formulário. */
export function useContinuityInvitation(item: Item, onChanged: () => void) {
  const [email, setEmail] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [created, setCreated] = useState<FamilyContinuityInvitationView | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<ReturnType<typeof continuityFailure> | null>(null)
  const [copied, setCopied] = useState(false)
  const [closedId, setClosedId] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const operation = useRef<{ email: string; requestId: string } | null>(null)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const invitationId =
    created?.requestId ??
    (item.invitation?.requestId !== closedId ? item.invitation?.requestId : undefined)
  const canWithdraw = created !== null || item.invitation?.canWithdraw === true

  async function invite() {
    const recipientEmail = email.trim().toLowerCase()
    if (pending.current || busy || !acknowledged || !looksLikeEmail(recipientEmail)) return
    const request =
      operation.current?.email === recipientEmail
        ? operation.current
        : { email: recipientEmail, requestId: crypto.randomUUID() }
    operation.current = request
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFailure(null)
    try {
      const result = FamilyContinuityInvitationViewSchema.parse(
        await apiSend<unknown>(
          `${BASE}/convites`,
          'POST',
          {
            requestId: request.requestId,
            profileId: item.profileId,
            recipientEmail,
          },
          undefined,
          { signal: controller.signal },
        ),
      )
      if (controller.signal.aborted) return
      if (result.state !== 'pending') {
        setClosedId(result.requestId)
        setConfirmed(result.state === 'completed')
        operation.current = null
        onChanged()
        return
      }
      setCreated(result)
      // O fragmento não é enviado ao servidor ou usado como parâmetro de login.
      setLink(result.token ? continuityInvitation.link(window.location.origin, result.token) : null)
    } catch (cause) {
      if (!controller.signal.aborted) setFailure(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  async function withdraw() {
    if (!invitationId || !canWithdraw || pending.current || busy) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFailure(null)
    try {
      const result = FamilyContinuityInvitationViewSchema.parse(
        await apiSend<unknown>(
          `${BASE}/convites/retirar`,
          'POST',
          {
            profileId: item.profileId,
            invitationId,
          },
          undefined,
          { signal: controller.signal },
        ),
      )
      if (controller.signal.aborted) return
      setCreated(null)
      setClosedId(invitationId)
      setConfirmed(result.state === 'completed')
      setLink(null)
      setCopied(false)
      operation.current = null
      onChanged()
    } catch (cause) {
      if (!controller.signal.aborted) setFailure(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setFailure({ message: 'Selecione e copie o link no campo acima.', reauthenticate: false })
    }
  }
  function reauthenticate() {
    setFailure(null)
    void (invitationId ? withdraw() : invite())
  }
  return {
    email,
    setEmail,
    acknowledged,
    setAcknowledged,
    link,
    busy,
    failure,
    copied,
    confirmed,
    invitationId,
    canWithdraw,
    invite,
    withdraw,
    copy,
    reauthenticate,
  }
}
