'use client'

import { comunidadeContinuarUrl } from '@sistemazero/member-shell/lib/kids-links'
import { useLearningRouter as useRouter } from '@sistemazero/member-shell/lib/use-learning-router'
import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

/** O cartão de recado de "Minha família", dentro da moldura do app (menu, Conta e Ajuda à mão). */
function FamilyNotice({
  title,
  children,
  actions,
}: {
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <div className="sz-page pt-6 pb-16 md:pt-8">
      <section
        role="status"
        aria-labelledby="family-notice-title"
        className="sz-card mx-auto flex max-w-xl flex-col gap-4 p-6 sm:p-8"
      >
        <h1 id="family-notice-title" className="sz-h1-sm">
          {title}
        </h1>
        <div className="sz-lead text-muted-foreground">{children}</div>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      </section>
    </div>
  )
}

/**
 * A lista de crianças (ou o limite de perfis) não pôde ser lida. Diferente de uma família sem
 * crianças: orientar a criação aqui poderia gerar um perfil repetido quando o serviço voltar.
 */
export function ProfilesUnavailable({
  reason = 'profiles',
}: {
  reason?: 'profiles' | 'allowance'
}) {
  const router = useRouter()
  const allowance = reason === 'allowance'
  return (
    <FamilyNotice
      title={
        allowance ? 'Não foi possível verificar o acesso' : 'Não foi possível carregar as crianças'
      }
      actions={
        <button type="button" className="sz-btn" onClick={() => router.refresh()}>
          <RefreshCw className="size-4" aria-hidden="true" /> Tentar de novo
        </button>
      }
    >
      <p>
        {allowance
          ? 'Pode ser uma instabilidade momentânea. Tente de novo antes de adicionar a primeira criança.'
          : 'Pode ser uma instabilidade momentânea. Tente de novo para ver as crianças da sua família.'}
      </p>
    </FamilyNotice>
  )
}

/** Conta válida, mas o acesso atual não libera nenhum perfil de criança. */
export function ProfilesNotIncluded() {
  const router = useRouter()
  return (
    <FamilyNotice
      title="Nenhum perfil de criança liberado ainda"
      actions={
        <>
          <a
            href={comunidadeContinuarUrl('perfis-nao-incluidos')}
            target="_blank"
            rel="noopener noreferrer"
            className="sz-btn"
          >
            Conhecer a Comunidade dos Criadores
          </a>
          <button type="button" className="sz-btn-outline" onClick={() => router.refresh()}>
            <RefreshCw className="size-4" aria-hidden="true" /> Já comprei
          </button>
        </>
      }
    >
      <p>
        O seu acesso atual ainda não libera perfis para as crianças. Se você acabou de comprar,
        toque em "Já comprei".
      </p>
    </FamilyNotice>
  )
}
