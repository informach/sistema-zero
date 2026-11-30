'use client'

import {
  type AgeAssessmentReview,
  AgeAssessmentReviewSchema,
  ASSURANCE_PURPOSES,
  AssuranceAgeBandSchema,
  type RecordAgeAssessmentCommand,
  RecordAgeAssessmentCommandSchema,
  type RevokeAgeAssessmentCommand,
  RevokeAgeAssessmentCommandSchema,
} from '@sistemazero/core/assurance'
import {
  type AgeAssuranceDecision,
  AgeAssuranceDecisionSchema,
} from '@sistemazero/core/family-identity'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import {
  ASSURANCE_BAND_LABELS,
  ASSURANCE_PURPOSE_LABELS,
  assuranceErrorCode,
  assuranceValidity,
} from '@/lib/assurance-policies'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatDate } from '@/lib/format'

type Operation =
  | { kind: 'record'; command: RecordAgeAssessmentCommand; purpose: string; policyVersion: string }
  | { kind: 'revoke'; command: RevokeAgeAssessmentCommand }
const revokeReasons = {
  incorrect_evidence: 'Correção da avaliação',
  subject_request: 'Solicitação da pessoa responsável',
  policy_review: 'Revisão da política',
}
function sameSubject(
  left: AgeAssuranceDecision['subject'],
  right: AgeAssuranceDecision['subject'],
) {
  return JSON.stringify(left) === JSON.stringify(right)
}
function assessmentError(cause: unknown) {
  switch (assuranceErrorCode(cause)) {
    case 'AGE_ASSESSMENT_CONFLICT':
      return 'O cadastro, a regra ou a avaliação mudou. Consulte o caso e revise novamente.'
    case 'AGE_ASSESSMENT_SUBJECT_NOT_FOUND':
      return 'A pessoa não está disponível para avaliação. Confira a ficha.'
    case 'FORBIDDEN':
      return 'Seu acesso administrativo mudou. Reabra a ficha para continuar.'
    case 'VALIDATION_ERROR':
      return 'Revise o resultado, a faixa, a validade e o resumo da avaliação.'
    default:
      return 'Não conseguimos confirmar a operação. Confira o mesmo pedido antes de iniciar outro.'
  }
}
function knownRejection(cause: unknown) {
  return [
    'AGE_ASSESSMENT_CONFLICT',
    'AGE_ASSESSMENT_SUBJECT_NOT_FOUND',
    'FORBIDDEN',
    'VALIDATION_ERROR',
    'PAYLOAD_TOO_LARGE',
  ].includes(assuranceErrorCode(cause) ?? '')
}
function qualificationLabel(review: AgeAssessmentReview) {
  const value = review.qualification
  if (value.status === 'confirmed') return 'Avaliação suficiente na última consulta'
  if (value.status === 'restricted_education')
    return 'Somente aprendizagem restrita na última consulta'
  if (value.status === 'temporarily_unavailable')
    return value.reason === 'policy_unavailable'
      ? 'Sem regra vigente para esta finalidade'
      : 'Não foi possível qualificar a avaliação agora'
  const labels = {
    missing: 'Sem avaliação registrada',
    inconclusive: 'Avaliação inconclusiva',
    expired: 'Avaliação expirada',
    revoked: 'Avaliação retirada',
    subject_changed: 'Cadastro alterado: regularização necessária',
    policy_changed: 'Regra alterada: regularização necessária',
    age_band_not_covered: 'Faixa fora da regra desta finalidade',
  }
  return labels[value.reason]
}

export function AgeAssessmentDialog({
  open,
  subject,
  operatorId,
  onClose,
  onPendingChange,
}: {
  open: boolean
  subject: AgeAssuranceDecision['subject']
  operatorId: string
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}) {
  const { get, send } = useCommunityRequests('kids'),
    id = useId()
  const [purpose, setPurpose] = useState(''),
    [review, setReview] = useState<AgeAssessmentReview | null>(null)
  const [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null),
    [notice, setNotice] = useState<string | null>(null)
  const [outcome, setOutcome] = useState(''),
    [band, setBand] = useState(''),
    [minutes, setMinutes] = useState(''),
    [note, setNote] = useState(''),
    [confirmed, setConfirmed] = useState(false),
    [reason, setReason] = useState('')
  const operation = useRef<Operation | null>(null),
    writing = useRef(false),
    generation = useRef(0)
  const callbacks = useRef(onPendingChange)
  useEffect(() => {
    callbacks.current = onPendingChange
  }, [onPendingChange])
  const subjectKey = subject.kind === 'profile' ? subject.profileId : subject.accountId
  const load = useCallback(
    async (clearError = true) => {
      if (!purpose) return
      const revision = ++generation.current
      setLoading(true)
      setReview(null)
      setConfirmed(false)
      if (clearError) setError(null)
      try {
        const query = new URLSearchParams({
          subjectKind: subject.kind,
          subjectId: subjectKey,
          purpose,
        })
        const result = AgeAssessmentReviewSchema.parse(
          await get<unknown>(`/api/age-assessments/review?${query}`),
        )
        if (!sameSubject(result.subject, subject) || result.purpose !== purpose)
          throw new Error('Caso divergente.')
        if (revision !== generation.current) return
        setReview(result)
        const attempt = operation.current
        if (
          attempt &&
          ((attempt.kind === 'record' &&
            result.latest?.recordedBy === operatorId &&
            result.latest.requestId === attempt.command.requestId &&
            result.latest.policyId === attempt.command.policyId &&
            result.latest.assessment.methodRef === attempt.command.methodRef) ||
            (attempt.kind === 'revoke' &&
              result.latest?.assessment.id === attempt.command.assessmentId &&
              result.latest.assessment.state === 'revoked'))
        ) {
          operation.current = null
          setPending(false)
          callbacks.current(false)
          setNotice('O registro foi localizado. Confira a situação atual abaixo.')
        }
      } catch (cause) {
        if (!isCanceledCommunityRequest(cause) && revision === generation.current)
          setError(assessmentError(cause))
      } finally {
        if (revision === generation.current) setLoading(false)
      }
    },
    [get, purpose, subject.kind, subjectKey, operatorId, subject],
  )
  useEffect(() => {
    if (open && purpose) void load()
  }, [open, purpose, load])

  async function act(kind: Operation['kind']) {
    if (writing.current || loading || (operation.current && operation.current.kind !== kind)) return
    if (!operation.current) {
      if (!review) return
      if (kind === 'record') {
        const policy = review.policy,
          method = policy?.methods.find((value) => value.kind === 'manual_age_review')
        if (!policy || !method || !confirmed) return
        const duration = Number(minutes)
        if (
          !Number.isInteger(duration) ||
          duration < 1 ||
          duration * 60 > policy.rules.maxValiditySeconds
        ) {
          setError('Informe uma validade em minutos dentro do limite da regra.')
          return
        }
        const command = RecordAgeAssessmentCommandSchema.safeParse({
          requestId: crypto.randomUUID(),
          subject: review.subject,
          expectedProfileAgeVersion: review.profileAgeVersion,
          policyId: policy.id,
          methodRef: method.id,
          outcome,
          ageBand: subject.kind === 'profile' ? review.declaredAgeBand : band || null,
          expiresAt: new Date(Date.parse(review.readAt) + duration * 60_000).toISOString(),
          reviewNote: note,
        })
        if (
          !command.success ||
          !Number.isInteger(Number(minutes)) ||
          Number(minutes) < 1 ||
          Number(minutes) * 60 > policy.rules.maxValiditySeconds ||
          command.data.outcome === 'declared'
        ) {
          setError(
            'Escolha o resultado, informe a faixa, a validade dentro da regra e um resumo de 20 a 2.000 caracteres.',
          )
          return
        }
        operation.current = {
          kind,
          command: command.data,
          purpose,
          policyVersion: policy.policyVersion,
        }
      } else {
        if (!review.latest || review.latest.assessment.state === 'revoked' || !reason) return
        const command = RevokeAgeAssessmentCommandSchema.safeParse({
          requestId: crypto.randomUUID(),
          assessmentId: review.latest.assessment.id,
          reason,
        })
        if (!command.success) return
        operation.current = { kind, command: command.data }
      }
    }
    const attempt = operation.current
    writing.current = true
    setSaving(true)
    setPending(true)
    onPendingChange(true)
    setError(null)
    setNotice(null)
    try {
      const result = AgeAssuranceDecisionSchema.parse(
        await send<unknown>(
          attempt.kind === 'record'
            ? '/api/age-assessments'
            : `/api/age-assessments/${attempt.command.assessmentId}/revoke`,
          'POST',
          attempt.command,
        ),
      )
      if (
        !sameSubject(result.subject, subject) ||
        (attempt.kind === 'record'
          ? result.methodRef !== attempt.command.methodRef ||
            result.ageBand !== attempt.command.ageBand ||
            result.expiresAt !== attempt.command.expiresAt ||
            result.purpose !== attempt.purpose ||
            result.policyVersion !== attempt.policyVersion ||
            result.confidence !==
              (attempt.command.outcome === 'verified' ? 'sufficient' : 'insufficient')
          : result.id !== attempt.command.assessmentId || result.state !== 'revoked')
      )
        throw new Error('Resposta divergente.')
      operation.current = null
      setPending(false)
      onPendingChange(false)
      setConfirmed(false)
      setNote('')
      setReason('')
      setNotice(
        attempt.kind === 'revoke'
          ? 'Retirada confirmada. O histórico foi preservado.'
          : result.state === 'revoked' || result.state === 'expired'
            ? 'Registro confirmado. Esta avaliação já não está vigente; confira a situação atual.'
            : 'Registro confirmado. Confira a situação atual para esta finalidade.',
      )
      await load(false)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(assessmentError(cause))
        if (knownRejection(cause)) {
          operation.current = null
          setPending(false)
          onPendingChange(false)
          setConfirmed(false)
          await load(false)
        }
      }
    } finally {
      writing.current = false
      setSaving(false)
    }
  }
  const manual = review?.policy?.methods.some((method) => method.kind === 'manual_age_review')
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Verificação de idade"
      description="Avalie a pessoa e a finalidade conforme a política aprovada. Idade não comprova responsabilidade sobre uma criança."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button
            variant="outline"
            disabled={!purpose || loading || saving}
            onClick={() => void load()}
          >
            Atualizar caso
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {pending && operation.current ? (
          <div
            role="status"
            className="space-y-3 rounded-lg border border-border bg-muted/50 p-4 text-sm"
          >
            <p>
              Há um pedido sem confirmação. A conferência preserva a pessoa e o comando originais,
              mesmo se a regra vigente mudar.
            </p>
            <Button
              disabled={loading || saving}
              onClick={() => {
                const attempt = operation.current
                if (attempt) void act(attempt.kind)
              }}
            >
              {saving ? <Spinner /> : null}
              {operation.current.kind === 'record' ? 'Conferir registro' : 'Conferir retirada'}
            </Button>
          </div>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            {notice}
          </p>
        ) : null}
        <div className="space-y-2 text-sm font-medium">
          <label className="block" htmlFor={`${id}-purpose`}>
            Finalidade da avaliação
          </label>
          <Select
            id={`${id}-purpose`}
            value={purpose}
            disabled={pending || saving}
            onChange={(event) => {
              generation.current++
              setPurpose(event.target.value)
              setReview(null)
              setOutcome('')
              setBand('')
              setMinutes('')
              setNote('')
              setConfirmed(false)
              setReason('')
              setNotice(null)
              setError(null)
            }}
          >
            <option value="">Selecione a finalidade</option>
            {ASSURANCE_PURPOSES.map((value) => (
              <option key={value} value={value}>
                {ASSURANCE_PURPOSE_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner />
            Consultando o caso…
          </p>
        ) : null}
        {review ? (
          <>
            <section className="space-y-2 rounded-lg bg-muted/50 p-4 text-sm">
              <h3 className="font-semibold">{review.label}</h3>
              <p>
                {subject.kind === 'profile' ? 'Perfil da criança' : 'Pessoa com conta'} ·{' '}
                {ASSURANCE_PURPOSE_LABELS[review.purpose]}
              </p>
              <p className="font-medium">{qualificationLabel(review)}</p>
              <p className="text-muted-foreground">
                Consulta de {formatDate(review.readAt)}. Cada ação consulta novamente os requisitos
                no servidor.
              </p>
              {subject.kind === 'profile' ? (
                <p>
                  Faixa informada no cadastro:{' '}
                  <strong>
                    {review.declaredAgeBand
                      ? ASSURANCE_BAND_LABELS[review.declaredAgeBand]
                      : 'Nascimento pendente'}
                  </strong>
                  . Esta informação não é uma verificação confirmada.
                </p>
              ) : null}
            </section>
            {review.policy ? (
              <details className="rounded-lg border border-border p-4 text-sm">
                <summary className="cursor-pointer font-semibold">
                  Regra vigente · {review.policy.policyVersion}
                </summary>
                <div className="mt-3 space-y-2">
                  <p>
                    Validade máxima: {assuranceValidity(review.policy.rules.maxValiditySeconds)}.
                  </p>
                  <p>
                    Faixas admitidas:{' '}
                    {review.policy.rules.allowedAgeBands
                      .map((value) => ASSURANCE_BAND_LABELS[value])
                      .join(' · ')}
                    .
                  </p>
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {review.policy.rules.rationale}
                  </p>
                </div>
              </details>
            ) : (
              <p className="text-sm text-muted-foreground">
                Não registre avaliações sem regra publicada. A administração deve revisar a política
                desta finalidade primeiro.
              </p>
            )}
            {manual ? (
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  void act('record')
                }}
              >
                <h3 className="font-semibold">Registrar revisão humana</h3>
                <p className="text-sm text-muted-foreground">
                  Uma nova revisão substitui as avaliações anteriores desta pessoa e finalidade,
                  inclusive se o resultado for inconclusivo. Não envie documentos brutos neste
                  formulário.
                </p>
                <fieldset disabled={pending || saving} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 text-sm font-medium">
                      <label className="block" htmlFor={`${id}-outcome`}>
                        Resultado da revisão
                      </label>
                      <Select
                        id={`${id}-outcome`}
                        value={outcome}
                        onChange={(event) => setOutcome(event.target.value)}
                        required
                      >
                        <option value="">Selecione o resultado</option>
                        <option value="verified">Verificação confirmada</option>
                        <option value="inconclusive">Inconclusiva</option>
                      </Select>
                    </div>
                    <div className="space-y-2 text-sm font-medium">
                      <label className="block" htmlFor={`${id}-minutes`}>
                        Validade em minutos
                      </label>
                      <Input
                        id={`${id}-minutes`}
                        type="number"
                        min={1}
                        step={1}
                        max={Math.floor((review.policy?.rules.maxValiditySeconds ?? 0) / 60)}
                        value={minutes}
                        onChange={(event) => setMinutes(event.target.value)}
                        required
                      />
                    </div>
                  </div>
                  {subject.kind === 'account' ? (
                    <div className="space-y-2 text-sm font-medium">
                      <label className="block" htmlFor={`${id}-band`}>
                        Faixa apurada
                      </label>
                      <Select
                        id={`${id}-band`}
                        value={band}
                        onChange={(event) => setBand(event.target.value)}
                      >
                        <option value="">Não foi possível apurar</option>
                        {AssuranceAgeBandSchema.options.map((value) => (
                          <option key={value} value={value}>
                            {ASSURANCE_BAND_LABELS[value]}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                  <div className="space-y-2 text-sm font-medium">
                    <label className="block" htmlFor={`${id}-note`}>
                      Resumo privado da revisão
                    </label>
                    <Textarea
                      id={`${id}-note`}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={4}
                      minLength={20}
                      maxLength={2000}
                      required
                      placeholder="Registre o procedimento utilizado e o resultado, sem copiar documento bruto ou dados desnecessários."
                    />
                  </div>
                  <label className="flex items-start gap-3 rounded-lg border border-border p-4 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                      checked={confirmed}
                      onChange={(event) => setConfirmed(event.target.checked)}
                    />
                    Conferi a pessoa, a finalidade e a regra vigente e realizei a revisão descrita.
                  </label>
                </fieldset>
                {!pending ? (
                  <Button type="submit" disabled={saving || !confirmed}>
                    {saving ? <Spinner /> : null}Registrar avaliação
                  </Button>
                ) : null}
              </form>
            ) : review.policy ? (
              <p className="text-sm text-muted-foreground">
                A regra vigente não inclui revisão humana. Nenhuma avaliação manual pode ser
                registrada aqui.
              </p>
            ) : null}
            {review.latest ? (
              <section className="space-y-3 border-t border-border pt-5 text-sm">
                <h3 className="font-semibold">Último registro para esta finalidade</h3>
                <p>
                  Avaliação de {formatDate(review.latest.assessment.assessedAt)} · Validade até{' '}
                  {formatDate(review.latest.assessment.expiresAt)}.
                </p>
                <p>
                  Regra {review.latest.assessment.policyVersion} ·{' '}
                  {review.latest.assessment.state === 'confirmed'
                    ? 'Fato confirmado'
                    : review.latest.assessment.state === 'revoked'
                      ? 'Retirada'
                      : review.latest.assessment.state === 'expired'
                        ? 'Expirada'
                        : 'Inconclusiva'}
                  .
                </p>
                {review.latest.assessment.state !== 'revoked' ? (
                  <>
                    <p className="text-muted-foreground">
                      Retirar impede usar esta avaliação para novas ações e pode exigir
                      regularização. O histórico será preservado.
                    </p>
                    <label className="block font-medium" htmlFor={`${id}-reason`}>
                      Motivo da retirada
                    </label>
                    <Select
                      id={`${id}-reason`}
                      value={reason}
                      disabled={pending || saving}
                      onChange={(event) => setReason(event.target.value)}
                    >
                      <option value="">Selecione o motivo</option>
                      {Object.entries(revokeReasons).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                    {!pending ? (
                      <Button
                        variant="destructive"
                        disabled={saving || !reason}
                        onClick={() => void act('revoke')}
                      >
                        Retirar avaliação
                      </Button>
                    ) : null}
                  </>
                ) : null}
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
