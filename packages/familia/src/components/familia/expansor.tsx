import type { ReactNode, Ref } from 'react'

/** O navegador guarda o estado aberto desde o primeiro toque. O painel irmão
 * usa peer-open para também poder ficar sempre à vista em telas maiores. */
export function Expansor({
  painel,
  classe,
  children,
  ref,
  visibilidade = '',
}: {
  painel: string
  classe: string
  children: ReactNode
  ref?: Ref<HTMLDetailsElement>
  visibilidade?: string
}) {
  return (
    <details ref={ref} suppressHydrationWarning className={`group peer ${visibilidade}`}>
      <summary
        role="button"
        aria-controls={painel}
        className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${classe}`}
      >
        {children}
      </summary>
    </details>
  )
}
