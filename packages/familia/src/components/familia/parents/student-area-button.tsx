import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/cn'
import { kidsHref } from '@/lib/kids-bridge'

/**
 * "Ir para a área da criança": abre a entrada do Sistema Zero Kids, onde a criança escolhe o
 * perfil (ou usa o código de acesso). `destination` é o endereço da ponte (`/kids/...`, de
 * `studentEntryFor`), com a aula do link quando houver. A sessão do responsável no Família não vai
 * junto: o Kids tem a sua. A entrega do aparelho que encerra a sessão adulta é do 1.7.
 */
export function StudentAreaButton({
  destination = kidsHref('perfis'),
  className,
  disabled = false,
  shortLabel,
}: {
  destination?: string
  className?: string
  disabled?: boolean
  /** Rótulo curto para telas estreitas. */
  shortLabel?: string
}) {
  const label = 'Ir para a área da criança'
  if (disabled)
    return (
      <span
        aria-disabled="true"
        className={cn(className ?? 'sz-btn-outline min-h-11', 'opacity-60')}
      >
        <Sparkles className="size-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    )
  return (
    <a
      href={destination}
      aria-label={shortLabel ? label : undefined}
      className={className ?? 'sz-btn-outline min-h-11 gap-2 px-5 text-sm'}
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
    </a>
  )
}
