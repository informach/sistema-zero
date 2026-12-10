'use client'

import {
  type AdultLearnerPreferences,
  type FamilyContinuityStudyCodeReceipt,
  FamilyContinuityStudyCodeReceiptSchema,
} from '@sistemazero/core/family-continuity'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useEffect, useRef, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { apiSend } from '@/lib/api'
import { publicKidsOrigin, useKidsOrigin } from '../parents/kids-origin'
import { continuityFailure } from './continuity-errors'
import { ContinuityStudyDevices } from './continuity-study-devices'

export function ContinuityStudyAccess({
  userId,
  view,
}: {
  userId: string
  view: AdultLearnerPreferences
}) {
  if (view.ownership.userId !== userId) return null
  return (
    <OwnStudyArea
      key={`${userId}:${view.ownership.profileId}:${view.ownership.version}`}
      userId={userId}
      view={view}
    />
  )
}

function OwnStudyArea({ userId, view }: { userId: string; view: AdultLearnerPreferences }) {
  const [changed, setChanged] = useState(false)
  useLearningRequestInstance(`continuity-study-area:${userId}:${view.ownership.profileId}`, () =>
    setChanged(true),
  )
  if (changed)
    return <p role="alert">A conta mudou em outra aba. Reabra esta página na sua própria conta.</p>
  const access =
    view.stage !== 'adult_dependent' || !view.dependentUntil ? (
      <p>
        {view.stage === 'independent'
          ? 'A partir dos 25 anos, o estudo passa para a área Família, preservando seu perfil e seu histórico.'
          : 'Seu cadastro precisa de conferência antes de emitir um código de estudo.'}
      </p>
    ) : (
      <StudyAccessForProfile
        key={`${userId}:${view.ownership.profileId}:${view.ownership.version}:${view.dependentUntil}`}
        userId={userId}
        profileId={view.ownership.profileId}
        dependentUntil={view.dependentUntil}
      />
    )
  return (
    <div className="space-y-6">
      {access}
      <ContinuityStudyDevices
        key={view.ownership.version}
        userId={userId}
        profileId={view.ownership.profileId}
      />
    </div>
  )
}

function StudyAccessForProfile({
  userId,
  profileId,
  dependentUntil,
}: {
  userId: string
  profileId: string
  dependentUntil: string
}) {
  const [receipt, setReceipt] = useState<FamilyContinuityStudyCodeReceipt | null>(null)
  const [error, setError] = useState<ReturnType<typeof continuityFailure> | null>(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [changed, setChanged] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const ended = useRef(false),
    revision = useRef(0)
  const origin = publicKidsOrigin(useKidsOrigin())
  const capture = useLearningRequestInstance(`continuity-study:${userId}:${profileId}`, () => {
    ended.current = true
    revision.current++
    pending.current?.abort()
    setReceipt(null)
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
  useEffect(() => {
    if (!receipt) return
    const current = capture()
    const version = revision.current
    function expire() {
      if (
        current() &&
        version === revision.current &&
        receipt &&
        Date.now() >= Date.parse(receipt.codeExpiresAt)
      ) {
        revision.current++
        setReceipt(null)
        setNotice('Esse código venceu. Gere outro para entrar em um aparelho.')
      }
    }
    const timer = setTimeout(expire, Math.max(0, Date.parse(receipt.codeExpiresAt) - Date.now()))
    window.addEventListener('focus', expire)
    document.addEventListener('visibilitychange', expire)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', expire)
      document.removeEventListener('visibilitychange', expire)
    }
  }, [receipt, capture])

  async function issue() {
    if (pending.current || ended.current) return
    if (Date.now() >= Date.parse(dependentUntil)) {
      revision.current++
      setError(null)
      setReceipt(null)
      setNotice('O acesso ao Kids terminou. Confira seu perfil na área Família.')
      return
    }
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    revision.current++
    setBusy(true)
    setError(null)
    setNotice('')
    setReceipt(null)
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
      const value = FamilyContinuityStudyCodeReceiptSchema.parse(
        await apiSend<unknown>(
          '/api/familia/continuidade/codigo-estudo',
          'POST',
          { profileId },
          undefined,
          { signal },
        ),
      )
      signal.throwIfAborted()
      if (!current()) return
      if (
        value.profileId !== profileId ||
        Date.parse(value.issuedAt) > Date.now() ||
        Date.parse(value.codeExpiresAt) <= Date.now() ||
        Date.parse(value.codeExpiresAt) > Date.parse(dependentUntil)
      )
        throw new Error('Código fora do perfil ou do prazo atual.')
      setReceipt(value)
    } catch (cause) {
      if (current() && !controller.signal.aborted) setError(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }
  async function copy() {
    if (!receipt || Date.parse(receipt.codeExpiresAt) <= Date.now()) return
    const current = capture(),
      version = revision.current
    try {
      await navigator.clipboard.writeText(receipt.code)
      if (current() && version === revision.current) setNotice('Código copiado.')
    } catch {
      if (current() && version === revision.current)
        setNotice('Não foi possível copiar. Selecione o código e copie manualmente.')
    }
  }
  if (changed)
    return <p role="alert">A conta mudou em outra aba. Reabra esta página na sua própria conta.</p>
  return (
    <section className="space-y-4" aria-busy={busy}>
      <h2 className="font-bold text-xl">Meu acesso de estudo</h2>
      <p>
        Você gera o próprio código para entrar no seu perfil do Sistema Zero Kids. O acesso do
        aparelho dura até 30 dias, respeitando o encerramento do Kids aos 25 anos.
      </p>
      <LiveMessage message={notice} />
      {error ? <AuthAlert tone="error">{error.message}</AuthAlert> : null}
      {error?.reauthenticate ? (
        <ConfirmIdentityForm
          next="/minha-familia/continuidade"
          onConfirmed={() => {
            setError(null)
            setNotice('Acesso confirmado. Você já pode pedir o código de estudo.')
          }}
        />
      ) : null}
      <button type="button" className="sz-btn" disabled={busy} onClick={() => void issue()}>
        {busy ? 'Gerando código…' : receipt ? 'Gerar outro código' : 'Gerar meu código de estudo'}
      </button>
      {receipt ? (
        <div className="sz-card space-y-3 p-5">
          <input
            aria-label="Seu código de estudo"
            className="sz-display w-full text-2xl tracking-widest"
            value={receipt.code}
            readOnly
            onFocus={(event) => event.target.select()}
          />
          <p>
            Válido até{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              timeZone: 'America/Sao_Paulo',
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(receipt.codeExpiresAt))}
            , no horário de Brasília.
          </p>
          <button type="button" className="sz-btn-outline" onClick={() => void copy()}>
            Copiar código
          </button>
          <p>
            Na entrada do Sistema Zero Kids, escolha Eu sou criador(a) e digite o código no aparelho
            de estudo.
          </p>
          {origin ? (
            <a href={origin} target="_blank" rel="noreferrer" className="sz-btn-outline">
              Abrir Sistema Zero Kids
            </a>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
