'use client'

import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useEffect, useState } from 'react'
import { continuityInvitation } from '@/lib/continuity-invitation'
import { CONTINUITY_CLAIM_PATH, loginHref, signupHref } from '@/lib/login-next'

/** Entrada pública preparada: captura o fragmento antes de qualquer passagem pelo login. */
export function ContinuityEntry() {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'unavailable'>('loading')
  useEffect(() => {
    const hash = window.location.hash
    window.history.replaceState(null, '', window.location.pathname)
    try {
      setState(continuityInvitation.capture(window.sessionStorage, hash) ? 'ready' : 'missing')
    } catch {
      setState('unavailable')
    }
  }, [])
  return (
    <section className="flex flex-col gap-5">
      <h1 className="sz-h2">Continue com seu acesso próprio</h1>
      {state === 'loading' ? (
        <p role="status">Preparando seu convite…</p>
      ) : state === 'missing' ? (
        <p role="status">
          Abra novamente o link enviado pelo seu responsável. Não encontramos um convite válido
          nesta aba.
        </p>
      ) : state === 'unavailable' ? (
        <p role="alert">
          Não conseguimos guardar o convite nesta aba. Permita o armazenamento da sessão deste site
          e abra o link novamente.
        </p>
      ) : (
        <>
          <p>
            Entre na sua própria conta com o e-mail informado ao responsável. Depois você confere o
            perfil e confirma se o histórico é seu.
          </p>
          <Link href={loginHref(CONTINUITY_CLAIM_PATH)} className="sz-btn self-start">
            Continuar com minha conta
          </Link>
          <p className="text-muted-foreground text-sm">
            Se ainda não tem uma conta própria, crie seu acesso. Esta confirmação não contrata um
            plano nem cobra uma assinatura.
          </p>
          <Link href={signupHref(CONTINUITY_CLAIM_PATH)} className="sz-btn-outline self-start">
            Criar meu acesso
          </Link>
        </>
      )}
    </section>
  )
}
