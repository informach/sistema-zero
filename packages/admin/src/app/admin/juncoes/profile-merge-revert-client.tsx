'use client'

import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type PrepareProfileMergeStaffCase,
  PrepareProfileMergeStaffCaseSchema,
  type ProfileMergeStaffCaseView,
  ProfileMergeStaffCaseViewSchema,
  type ProfileMergeState,
} from '@sistemazero/core/profile-merge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { useCallback, useId, useRef, useState } from 'react'
import { z } from 'zod'
import { AdminStepUpPanel } from '@/components/admin/session-step-up-panel'
import { useAdminDocumentOperation } from '@/lib/use-admin-document-operation'

const ReplySchema = z.strictObject({ case: ProfileMergeStaffCaseViewSchema })
const buttonClass = 'h-auto min-h-11 max-w-full whitespace-normal py-2'
const date = (value: string) =>
  new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
const stateLabels: Record<ProfileMergeState, string> = {
  previewing: 'Preparando prévia',
  preview: 'Aguardando confirmação',
  unavailable: 'Indisponível',
  expired: 'Prévia vencida',
  consented: 'Confirmada pelos responsáveis',
  running: 'Junção em andamento',
  done: 'Junção concluída',
  reverting: 'Reversão em andamento',
  reverted: 'Reversão concluída',
  failed: 'Precisa de recuperação',
}
const peerLabels = {
  members: 'Trabalhos e aprendizado',
  hub: 'Publicações e comunidade',
  institutions: 'Atividades da escola',
}
const stepLabels: Record<ProfileMergeStaffCaseView['current']['steps'][number]['step'], string> = {
  auth_fence: 'Proteção do perfil de origem',
  members: 'Trabalhos e aprendizado',
  hub: 'Publicações e comunidade',
  auth_link: 'Vínculo do aluno e acesso escolar',
  institutions: 'Atividades da escola',
}
const stepStates = {
  pending: 'Pendente',
  done: 'Concluída',
  reverted: 'Desfeita',
  failed: 'Precisa de recuperação',
}

function MergeReview({ view }: { view: ProfileMergeStaffCaseView }) {
  return (
    <div className="space-y-4 text-sm">
      <p className="space-y-1">
        <span className="block text-muted-foreground">Referência conferida</span>
        <code className="block break-all text-xs">{view.reviewed.runId}</code>
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {[
          { label: 'Perfil de origem', profile: view.reviewed.source },
          { label: 'Perfil de destino', profile: view.reviewed.target },
        ].map(({ label, profile }) => (
          <div key={profile.profileId} className="min-w-0 space-y-1 rounded-xl border p-4">
            <p className="text-muted-foreground">{label}</p>
            <p className="font-semibold">{profile.name}</p>
            <p className="break-all font-mono text-xs">{profile.profileId}</p>
          </div>
        ))}
      </div>
      <p>Escola: {view.reviewed.institutionName ?? 'Nome não disponível'}</p>
      <p>
        Estado atual: <strong>{stateLabels[view.current.state]}</strong>
      </p>
      <dl className="space-y-2">
        {view.reviewed.inventory.map(({ peer, moves, kept }) => (
          <div
            key={peer}
            className="flex flex-wrap justify-between gap-x-4 gap-y-1 rounded-lg bg-muted p-3"
          >
            <dt>{peerLabels[peer]}</dt>
            <dd>
              {Object.values(moves).reduce((sum, count) => sum + count, 0)} itens previstos para
              mover; {Object.values(kept).reduce((sum, count) => sum + count, 0)} preservados
            </dd>
          </div>
        ))}
      </dl>
      <section className="space-y-2" aria-label="Etapas atuais da junção">
        <h3 className="font-semibold">Etapas atuais da junção</h3>
        <ul className="space-y-1">
          {view.current.steps.map(({ step, state }) => (
            <li key={step} className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <span>{stepLabels[step]}</span>
              <span className="text-muted-foreground">{stepStates[state]}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="break-words">
        <strong>{view.reason === 'dispute' ? 'Disputa' : 'Recuperação'}:</strong> {view.note}
      </p>
      <p>
        Conferência aberta em {date(view.preparedAt)}. Válida até {date(view.expiresAt)}.
      </p>
      <p className="space-y-1 text-xs text-muted-foreground">
        <span className="block">Caso</span>
        <code className="block break-all">{view.caseId}</code>
      </p>
    </div>
  )
}

/** Operação excepcional: primeiro conferir; depois confirmar. Acompanhar nunca repete o efeito. */
export function ProfileMergeRevertClient({ documentSessionId }: { documentSessionId: string }) {
  const [runId, setRunId] = useState(''),
    [reason, setReason] = useState<'dispute' | 'recovery'>('recovery'),
    [note, setNote] = useState(''),
    [view, setView] = useState<ProfileMergeStaffCaseView | null>(null),
    [acknowledged, setAcknowledged] = useState(false),
    [busy, setBusy] = useState(false),
    [uncertain, setUncertain] = useState(false),
    [closed, setClosed] = useState(false),
    [message, setMessage] = useState(''),
    [stepUp, setStepUp] = useState(false)
  const pending = useRef<PrepareProfileMergeStaffCase | null>(null),
    inFlight = useRef(false),
    id = useId()
  const close = useCallback(() => {
    setClosed(true)
    setView(null)
    setNote('')
    setAcknowledged(false)
    setStepUp(false)
    pending.current = null
  }, [])
  const run = useAdminDocumentOperation(documentSessionId, close)
  function clearReview() {
    setView(null)
    setAcknowledged(false)
    setUncertain(false)
    setMessage('')
    pending.current = null
  }
  async function act(action: 'prepare' | 'read' | 'confirm') {
    if (inFlight.current || closed) return
    const selected = IdentityUuidSchema.safeParse(runId.trim())
    if (!selected.success) {
      setMessage('Informe a referência completa da junção.')
      return
    }
    let body: unknown
    if (action === 'prepare') {
      const parsed = PrepareProfileMergeStaffCaseSchema.safeParse(
        pending.current ?? { requestId: crypto.randomUUID(), reason, note },
      )
      if (!parsed.success) {
        setMessage('Descreva a disputa ou recuperação com pelo menos 10 caracteres.')
        return
      }
      pending.current = parsed.data
      body = { runId: selected.data, ...parsed.data }
    } else {
      if (!view) return
      if (action === 'confirm' && (!acknowledged || uncertain || view.state !== 'prepared')) return
      body =
        action === 'read'
          ? { runId: selected.data, caseId: view.caseId }
          : {
              runId: selected.data,
              caseId: view.caseId,
              nonce: view.nonce,
              inspectionHash: view.inspectionHash,
              acknowledged: true,
            }
    }
    inFlight.current = true
    setBusy(true)
    setMessage('')
    const result = await run(`/api/profile-merge-reverts/${action}`, body, ReplySchema)
    inFlight.current = false
    if (!result) return
    setBusy(false)
    if (result.state === 'ready') {
      const received = result.data.case
      if (
        received.current.runId !== selected.data ||
        received.operator.sessionId !== documentSessionId ||
        (action === 'prepare' && received.requestId !== pending.current?.requestId) ||
        (action !== 'prepare' && received.caseId !== view?.caseId)
      ) {
        if (action === 'confirm') setUncertain(true)
        setMessage('A resposta não corresponde a esta conferência. Consulte o estado atual.')
        return
      }
      setView(received)
      setAcknowledged(false)
      setUncertain(false)
      if (received.state === 'confirmed')
        setMessage('Confirmação registrada. Acompanhe o processamento abaixo.')
    } else {
      setMessage(result.message)
      if (result.code === 'PARENT_REAUTH_REQUIRED') {
        setStepUp(true)
        setAcknowledged(false)
      } else if (action === 'confirm') {
        setUncertain(true)
        setAcknowledged(false)
      }
    }
  }
  if (closed)
    return (
      <Card className="p-5">
        <p role="alert">A sessão mudou. Reabra esta página para continuar.</p>
      </Card>
    )
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-bold">Conferir reversão de junção</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Use esta operação em uma disputa ou recuperação de perfis. Confira a referência do
          atendimento e os dois perfis antes de pedir a reversão.
        </p>
      </header>
      <Card className="space-y-4 p-4 md:p-6" aria-busy={busy}>
        <div className="space-y-2">
          <label htmlFor={`${id}-run`} className="text-sm font-medium">
            Referência da junção
          </label>
          <Input
            id={`${id}-run`}
            value={runId}
            disabled={busy || view !== null}
            onChange={(event) => {
              setRunId(event.target.value)
              clearReview()
            }}
            autoComplete="off"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-reason`} className="text-sm font-medium">
            Motivo
          </label>
          <select
            id={`${id}-reason`}
            value={reason}
            disabled={busy || view !== null}
            className="min-h-11 w-full rounded-lg border bg-background px-3"
            onChange={(event) => {
              if (event.target.value === 'dispute' || event.target.value === 'recovery') {
                setReason(event.target.value)
                clearReview()
              }
            }}
          >
            <option value="recovery">Recuperação</option>
            <option value="dispute">Disputa</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-note`} className="text-sm font-medium">
            Justificativa da conferência
          </label>
          <textarea
            id={`${id}-note`}
            value={note}
            maxLength={2000}
            rows={3}
            disabled={busy || view !== null}
            className="w-full rounded-lg border bg-background p-3"
            onChange={(event) => {
              setNote(event.target.value)
              clearReview()
            }}
          />
        </div>
        {!view && (
          <Button className={buttonClass} disabled={busy} onClick={() => void act('prepare')}>
            {busy ? 'Conferindo…' : 'Conferir os perfis'}
          </Button>
        )}
        {message && (
          <p role="alert" className="break-words text-sm">
            {message}
          </p>
        )}
        {stepUp && (
          <AdminStepUpPanel
            documentSessionId={documentSessionId}
            onDone={() => setStepUp(false)}
            onConfirmed={() => {
              setStepUp(false)
              setAcknowledged(false)
              setMessage('Identidade confirmada. Confira os dados e tente a ação novamente.')
            }}
          />
        )}
      </Card>
      {view && (
        <Card className="space-y-4 p-4 md:p-6" aria-busy={busy}>
          <h2 className="font-display text-lg font-bold">Dados conferidos</h2>
          <MergeReview view={view} />
          {view.state === 'prepared' && (
            <label className="flex items-start gap-3 text-sm" htmlFor={`${id}-ack`}>
              <input
                id={`${id}-ack`}
                type="checkbox"
                className="mt-1 size-5 shrink-0"
                checked={acknowledged}
                disabled={busy || uncertain}
                onChange={(event) => setAcknowledged(event.target.checked)}
              />
              <span>
                Conferi os dois perfis e a justificativa. Confirmo o pedido de reversão desta
                junção.
              </span>
            </label>
          )}
          {uncertain && (
            <p role="status" className="text-sm">
              A confirmação pode ter sido registrada. Consulte o estado antes de tentar de novo.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {view.state === 'prepared' && (
              <Button
                className={buttonClass}
                disabled={busy || !acknowledged || uncertain}
                onClick={() => void act('confirm')}
              >
                Confirmar reversão
              </Button>
            )}
            <Button
              className={buttonClass}
              variant="outline"
              disabled={busy}
              onClick={() => void act('read')}
            >
              Consultar estado atual
            </Button>
            <Button
              className={buttonClass}
              variant="outline"
              disabled={busy || uncertain}
              onClick={clearReview}
            >
              Nova conferência
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
