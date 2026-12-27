'use client'

import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import Link from 'next/link'
import { type ComponentPropsWithoutRef, forwardRef } from 'react'

/** O Next só chama onNavigate quando realmente vai trocar de página na mesma aba.
 * Não antecipa uma aula por foco, toque cancelado, clique com Ctrl ou rolagem. */
export default forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<typeof Link>>(
  function LearningLink({ href, onNavigate, ...props }, ref) {
    const entry = useLearningEntry()
    return (
      <Link
        {...props}
        ref={ref}
        href={href}
        onNavigate={
          onNavigate ??
          (() => {
            if (typeof href === 'string') entry?.navigate(href)
          })
        }
      />
    )
  },
)
