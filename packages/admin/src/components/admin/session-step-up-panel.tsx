'use client'

import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useEffect, useId, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import {
  isStepUpProofRefusal,
  STEP_UP_PROOF_REFUSAL_CODES,
  STEP_UP_PROOF_REFUSAL_MESSAGES,
} from '@/lib/session-step-up'

/** Uma mesma confirmação para decisões sensíveis; a decisão continua sendo uma ação explícita. */
export function AdminStepUpPanel({
  onDone,
  onConfirmed,
  description = 'Digite a senha da sua conta ou peça um código por e-mail. Depois, tente a ação de novo.',
  documentSessionId,
  idPrefix,
}: {
  onDone: () => void
  onConfirmed?: () => void
  description?: string
  documentSessionId?: string
  idPrefix?: string
}) {
  const [password, setPassword] = useState(''),
    [code, setCode] = useState(''),
    [message, setMessage] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    generatedId = useId(),
    id = idPrefix ?? generatedId,
    anchor = useRef<HTMLDivElement>(null),
    mounted = useRef(true),
    inFlight = useRef(false)
  useEffect(() => {
    mounted.current = true
    anchor.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit(kind: 'confirm' | 'request') {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setMessage(null)
    try {
      const options = { documentSessionId, refusalCodesOn401: STEP_UP_PROOF_REFUSAL_CODES }
      if (kind === 'confirm') {
        await apiSend(
          '/api/session/step-up',
          'POST',
          code.trim() ? { code: code.trim() } : { password },
          options,
        )
        if (!mounted.current) return
        setPassword('')
        setCode('')
        ;(onConfirmed ?? onDone)()
      } else {
        const result = await apiSend<unknown>(
          '/api/session/step-up/request',
          'POST',
          undefined,
          options,
        )
        if (!mounted.current) return
        setMessage(
          result && typeof result === 'object' && 'sent' in result && result.sent === true
            ? 'Mandamos um código para o e-mail da sua conta.'
            : 'O envio do código não foi confirmado. Tente novamente ou use sua senha.',
        )
      }
    } catch (cause) {
      if (mounted.current)
        setMessage(
          cause && typeof cause === 'object' && 'code' in cause && isStepUpProofRefusal(cause.code)
            ? STEP_UP_PROOF_REFUSAL_MESSAGES[cause.code]
            : cause &&
                typeof cause === 'object' &&
                'message' in cause &&
                typeof cause.message === 'string'
              ? cause.message
              : 'Não conseguimos confirmar sua identidade agora. Tente novamente.',
        )
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <div ref={anchor}>
      <Card className="space-y-3 p-4 sm:p-6" data-step-up>
        <h2 className="text-lg font-semibold">Confirme a sua identidade</h2>
        <p className="text-sm">{description}</p>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit('confirm')
          }}
        >
          <Field label="Senha da sua conta" htmlFor={`${id}-password`}>
            <Input
              id={`${id}-password`}
              type="password"
              value={password}
              maxLength={200}
              autoComplete="current-password"
              disabled={busy}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Field label="Ou o código do e-mail" htmlFor={`${id}-code`}>
            <Input
              id={`${id}-code`}
              value={code}
              maxLength={12}
              autoComplete="one-time-code"
              disabled={busy}
              onChange={(event) => setCode(event.target.value)}
            />
          </Field>
          {message ? (
            <p role="status" className="text-sm">
              {message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || (!password && !code.trim())}>
              Confirmar
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal py-2"
              onClick={() => void submit('request')}
              disabled={busy}
            >
              Pedir um código por e-mail
            </Button>
            <Button variant="ghost" onClick={onDone} disabled={busy}>
              Fechar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
