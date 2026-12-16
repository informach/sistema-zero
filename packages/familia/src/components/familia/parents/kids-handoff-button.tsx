'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@sistemazero/member-shell/lib/study-request'
import { Clock, KeyRound, LockKeyhole, Sparkles } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { ChildAvatar, useChildTone } from '@/components/familia/child-tone'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { cn } from '@/lib/cn'
import { announceFamilyLock } from '@/lib/family-lock'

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
  band = null,
  photoUrl = null,
  restante = null,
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
  /** A faixa da criança: a bolinha do diálogo na cor dela (Mesa da família, lote 3). */
  band?: AgeBand | null
  photoUrl?: string | null
  /**
   * O que resta do tempo de hoje ("hoje ainda tem 36 min"), da leitura do uso e do limite; sem a
   * leitura, a linha diz só que os limites continuam valendo (nunca inventa um número).
   */
  restante?: string | null
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const tone = useChildTone(band)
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
      <MesaDialogo
        open={open}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        style={tone}
        icon={
          childName ? (
            <ChildAvatar name={childName} band={band} photoUrl={photoUrl} size="lg" />
          ) : undefined
        }
        title={childName ? `Entregar este aparelho para ${childName}?` : 'Entregar este aparelho?'}
        footer={
          <>
            <button
              type="button"
              className="sz-btn-outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Agora não
            </button>
            <button type="button" className="sz-btn" disabled={busy} onClick={() => void handOff()}>
              {busy
                ? 'Abrindo…'
                : childName
                  ? `Entregar e abrir o Kids de ${childName}`
                  : 'Entregar e abrir o Kids'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground">
            {childName
              ? `O Kids de ${childName} abre aqui. Antes, a sua área se fecha para nada seu ficar à vista.`
              : 'O Kids abre aqui. Antes, a sua área se fecha para nada seu ficar à vista.'}
          </p>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            <Linha icon={<LockKeyhole aria-hidden />}>
              A sua área fecha <b>neste aparelho</b> e em todas as abas abertas nele.
            </Linha>
            <Linha icon={<KeyRound aria-hidden />}>
              Para voltar, você entra de novo com a sua senha ou com um código no seu e-mail.
            </Linha>
            {childName ? (
              <Linha icon={<Clock aria-hidden />}>
                {restante
                  ? `Os limites de ${childName} continuam valendo: ${restante}.`
                  : `Os limites de ${childName} continuam valendo.`}
              </Linha>
            ) : null}
          </ul>
          {error ? (
            <p role="alert" className="font-bold text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </MesaDialogo>
    </>
  )
}

function Linha({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.8rem_minmax(0,1fr)] items-start gap-2.5">
      <span className="sz-ico size-[1.8rem] rounded-[9px] [&_svg]:size-4">{icon}</span>
      <p>{children}</p>
    </li>
  )
}
