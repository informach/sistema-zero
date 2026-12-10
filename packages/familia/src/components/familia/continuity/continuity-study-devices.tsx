'use client'

import {
  AdultLearnerRevokeStudyGrantReceiptSchema,
  type AdultLearnerStudyGrantsPage,
  AdultLearnerStudyGrantsPageSchema,
} from '@sistemazero/core/family-continuity'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useEffect, useRef, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { apiGet, apiSend } from '@/lib/api'
import { continuityFailure } from './continuity-errors'

const PATH = '/api/familia/continuidade/acessos-estudo'
type Grant = AdultLearnerStudyGrantsPage['grants'][number]

export function ContinuityStudyDevices(props: { userId: string; profileId: string }) {
  return <DevicesForProfile key={`${props.userId}:${props.profileId}`} {...props} />
}

function DevicesForProfile({ userId, profileId }: { userId: string; profileId: string }) {
  const [grants, setGrants] = useState<Grant[] | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const [changed, setChanged] = useState(false)
  const [error, setError] = useState<ReturnType<typeof continuityFailure> | null>(null)
  const [notice, setNotice] = useState('')
  const pending = useRef<AbortController | null>(null),
    ended = useRef(false),
    uncertain = useRef(false)
  const capture = useLearningRequestInstance(`own-study-devices:${userId}:${profileId}`, () => {
    ended.current = true
    pending.current?.abort()
    setGrants(null)
    setCursor(null)
    setError(null)
    setNotice('')
    setBusy(false)
    setChanged(true)
  })
  useEffect(
    () => () => {
      pending.current?.abort()
    },
    [],
  )

  async function load(append = false) {
    if (ended.current || pending.current || (append && (uncertain.current || !cursor))) return
    const controller = new AbortController(),
      current = capture(),
      anchor = append ? cursor : null
    pending.current = controller
    setBusy(true)
    setError(null)
    try {
      const query = new URLSearchParams({ profileId, limit: '20' })
      if (anchor) query.set('cursor', anchor)
      const page = AdultLearnerStudyGrantsPageSchema.parse(
        await apiGet<unknown>(`${PATH}?${query}`, undefined, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        }),
      )
      if (!current()) return
      if (
        page.profileId !== profileId ||
        Date.parse(page.checkedAt) > Date.now() ||
        Date.parse(page.validUntil) <= Date.now() ||
        page.grants.length > 20 ||
        (anchor && page.grants.some((row) => row.id <= anchor)) ||
        (append && page.grants.some((row) => grants?.some((old) => old.id === row.id)))
      )
        throw new Error('Página de acessos inconsistente.')
      setGrants(append ? [...(grants ?? []), ...page.grants] : page.grants)
      setCursor(page.nextCursor)
      uncertain.current = false
      setNeedsReload(false)
      setNotice('Acessos conferidos.')
    } catch (cause) {
      if (current() && !controller.signal.aborted) setError(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }

  async function revoke(grantId: string) {
    if (ended.current || pending.current || uncertain.current) return
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      const receipt = AdultLearnerRevokeStudyGrantReceiptSchema.parse(
        await apiSend<unknown>(PATH, 'DELETE', { profileId, grantId }, undefined, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        }),
      )
      if (!current()) return
      if (receipt.profileId !== profileId || receipt.grantId !== grantId)
        throw new Error('Recibo de outro acesso.')
      setGrants((previous) => previous?.filter((row) => row.id !== grantId) ?? null)
      setNotice('Acesso encerrado. Seu histórico de aprendizagem foi preservado.')
    } catch (cause) {
      if (current() && !controller.signal.aborted) {
        uncertain.current = true
        setNeedsReload(true)
        setError(continuityFailure(cause))
        setNotice('Confira os acessos atuais antes de encerrar outro aparelho.')
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }

  if (changed)
    return <p role="alert">A conta mudou em outra aba. Reabra esta página na sua própria conta.</p>
  return (
    <section className="space-y-4" aria-busy={busy}>
      <h2 className="font-bold text-xl">Meus aparelhos de estudo</h2>
      <p>
        Você pode encerrar os acessos que autorizou pelo seu código de estudo, inclusive depois dos
        25 anos.
      </p>
      <LiveMessage message={notice} />
      {error ? <AuthAlert tone="error">{error.message}</AuthAlert> : null}
      {error?.reauthenticate ? (
        <ConfirmIdentityForm
          next="/minha-familia/continuidade"
          onConfirmed={() => {
            void load()
          }}
        />
      ) : null}
      <button type="button" className="sz-btn-outline" disabled={busy} onClick={() => void load()}>
        Conferir meus aparelhos
      </button>
      {grants?.length === 0 ? <p>Nenhum acesso de estudo aberto por você.</p> : null}
      {grants ? (
        <ul className="space-y-3">
          {grants.map((grant) => (
            <li key={grant.id} className="sz-card p-4">
              <p className="font-bold">{grant.label}</p>
              <p>
                Prazo do acesso:{' '}
                {new Intl.DateTimeFormat('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                  dateStyle: 'short',
                  timeStyle: 'short',
                }).format(new Date(grant.expiresAt))}
                , no horário de Brasília.
              </p>
              <button
                type="button"
                className="sz-btn-outline"
                disabled={busy || needsReload}
                onClick={() => void revoke(grant.id)}
              >
                Encerrar acesso de {grant.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {cursor ? (
        <button
          type="button"
          className="sz-btn-outline"
          disabled={busy || needsReload}
          onClick={() => void load(true)}
        >
          Ver mais aparelhos
        </button>
      ) : null}
    </section>
  )
}
