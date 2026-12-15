import type { AnchorHTMLAttributes, ReactNode } from 'react'

/** Ensaio visual: o next/link vira um <a> comum fora do Next. */
export default function Link({
  href,
  children,
  prefetch: _prefetch,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  children: ReactNode
  prefetch?: boolean
}) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}
