'use client'

import { captureGuardianInvitation } from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { GUARDIAN_INVITATION_ACCEPT, loginHref, signupHref } from '@/lib/login-next'

/**
 * Guarda o convite na aba (sessionStorage, até uma hora) e tira o fragmento da barra. Quem já tem
 * conta entra; quem não tem cria a conta de adulto do Família. Nenhum dos dois aceita nada: o aceite
 * é o passo seguinte, com a criança e as permissões à vista.
 */
export function GuardianInvitationEntry() {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'storage-unavailable'>(
    'loading',
  )
  useEffect(() => {
    const hash = window.location.hash
    // O fragmento sai da barra mesmo sem armazenamento; nunca vira parâmetro de URL.
    window.history.replaceState(null, '', window.location.pathname)
    try {
      setState(captureGuardianInvitation(window.sessionStorage, hash) ? 'ready' : 'missing')
    } catch {
      setState('storage-unavailable')
    }
  }, [])
  return (
    <section className="flex flex-col gap-5">
      <ShieldCheck className="size-8 text-(--link)" aria-hidden />
      <h1 className="sz-h2">Convite para acompanhar</h1>
      {state === 'loading' ? (
        <p role="status">Preparando o seu convite…</p>
      ) : state === 'missing' ? (
        <div className="flex flex-col gap-3">
          <p>Não encontramos um convite válido nesta aba.</p>
          <p className="text-muted-foreground text-sm">
            Abra de novo o link enviado pelo responsável. Se o convite venceu ou foi retirado, peça
            um novo link.
          </p>
          <Link href="/login" className="sz-btn-outline self-start">
            Entrar na minha conta
          </Link>
        </div>
      ) : state === 'storage-unavailable' ? (
        <div role="alert" className="flex flex-col gap-3">
          <p>Este navegador não conseguiu guardar o convite durante a entrada.</p>
          <p className="text-muted-foreground text-sm">
            Permita o armazenamento da sessão para este site e abra o link de novo. O convite não
            foi aceito.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground">
            Entre com o e-mail que recebeu o convite. Depois você vê a criança e as permissões antes
            de aceitar.
          </p>
          <Link href={loginHref(GUARDIAN_INVITATION_ACCEPT)} className="sz-btn self-start">
            Continuar com a minha conta
          </Link>
          <p className="text-muted-foreground text-sm">
            Ainda não tem conta? Crie a sua para acompanhar esta criança. Não é preciso assinar
            nada.
          </p>
          <Link href={signupHref(GUARDIAN_INVITATION_ACCEPT)} className="sz-btn-outline self-start">
            Criar a minha conta
          </Link>
        </div>
      )}
    </section>
  )
}
