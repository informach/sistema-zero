import { cn } from '../../../lib/cn'

/**
 * A mãozinha das demonstrações: a silhueta inteira pintada e o contorno por cima. O ícone de traço
 * (`Pointer`, `Hand`) é feito de linhas soltas, e pintado ficava com buracos entre os dedos.
 */
export function MaoDaDemonstracao({ className }: Readonly<{ className?: string }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-mao-demo=""
      className={cn('text-[var(--sz-ink)]', className)}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        fill="#ffce88"
        d="M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14Z"
      />
      <path fill="none" d="M10 9v2M14 10v1M18 11v1" />
    </svg>
  )
}
