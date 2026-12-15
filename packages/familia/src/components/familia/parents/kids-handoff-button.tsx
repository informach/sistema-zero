'use client'

import {
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@sistemazero/member-shell/lib/study-request'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { announceFamilyLock } from '@/lib/family-lock'
import { DIALOG_ACTIONS } from './study-access-dialogs'

/** As frases das recusas da entrega que o cliente comum não conhece. */
const HANDOFF_MESSAGES: Record<string, string> = {
  KIDS_UNAVAILABLE: 'O Sistema Zero Kids não está disponível por aqui agora. Tente mais tarde.',
  SESSION_REVOKE_FAILED: 'Não foi possível fechar a sua área neste aparelho. Tente novamente.',
  PROFILE_NOT_FOUND: 'Não encontramos essa criança na sua família. Abra a página de novo.',
  IMPERSONATION_FORBIDDEN: 'No acesso da equipe não dá para entregar o aparelho.',
}

function handoffErrorMessage(error: unknown): string {
  return (
    (error instanceof StudyRequestError ? HANDOFF_MESSAGES[error.code] : undefined) ??
    studyErrorMessage(error)
  )
}

/**
 * "Abrir o Kids de <nome>" (proposta Família, 1.7): entrega ESTE aparelho à criança. Antes de ir,
 * o responsável confirma; o servidor confere a guarda, fecha a sessão adulta deste navegador e
 * devolve a entrada do Sistema Zero Kids (com o perfil, que não é credencial). As outras abas do
 * Família saem na hora (`announceFamilyLock`) e voltar é entrar de novo. A criança entra com a
 * autorização deste aparelho ou com o código que o responsável gerou em Aparelhos.
 */
export function KidsHandoffButton({
  profileId,
  childName,
  next,
  className,
  disabled = false,
  shortLabel,
}: {
  /** A criança escolhida; sem ela, a entrada do Kids mostra os perfis deste aparelho. */
  profileId?: string
  childName?: string
  /** A aula do link que trouxe o responsável (`?aluno=`), aberta depois que a criança entra. */
  next?: string
  className?: string
  disabled?: boolean
  /** Rótulo curto para telas estreitas. */
  shortLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = childName ? `Abrir o Kids de ${childName}` : 'Ir para a área da criança'
  const buttonClass = cn(
    className ?? 'sz-btn-outline min-h-11 gap-2 px-5 text-sm',
    'min-w-0 max-w-full whitespace-normal py-2 [overflow-wrap:anywhere]',
  )
  if (disabled)
    return (
      <span aria-disabled="true" className={cn(buttonClass, 'opacity-60')}>
        <Sparkles className="size-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    )
  async function handOff() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await studyRequest<{ kidsUrl?: unknown }>('/api/familia/entregar-aparelho', {
        ...(profileId ? { profileId } : {}),
        ...(next ? { next } : {}),
      })
      if (typeof result.kidsUrl !== 'string') throw new Error('Resposta sem a entrada do Kids.')
      announceFamilyLock()
      window.location.assign(result.kidsUrl)
    } catch (err) {
      setError(handoffErrorMessage(err))
      setBusy(false)
    }
  }
  return (
    <>
      <button
        type="button"
        aria-label={shortLabel ? label : undefined}
        className={buttonClass}
        onClick={() => {
          setError('')
          setOpen(true)
        }}
      >
        {/* As estrelinhas da entrada da criança ("Eu sou criador(a)"), não o chapéu de formatura. */}
        <Sparkles className="size-4 shrink-0" aria-hidden="true" />
        {shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
      </button>
      <Dialog
        open={open}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        title={childName ? `Entregar este aparelho a ${childName}?` : 'Entregar este aparelho?'}
        footer={
          <div className={DIALOG_ACTIONS}>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={() => void handOff()}>
              {busy ? 'Abrindo…' : 'Abrir o Kids'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 text-sm">
          <p>
            A sua área do Sistema Zero Família fecha neste navegador, também nas outras abas. A
            criança entra no Sistema Zero Kids com o acesso deste aparelho ou com o código que você
            gerou em Aparelhos.
          </p>
          <p className="text-muted-foreground">
            Para voltar à sua área, você entra de novo com o seu e-mail.
          </p>
          {error ? (
            <p role="alert" className="font-bold text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </Dialog>
    </>
  )
}
