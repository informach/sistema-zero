import type { SchoolStaffRole } from '@sistemazero/core/institutions'
import { type EscolaSection, sectionSummary, sectionTitle } from '@/lib/escola-menu'

/**
 * A página de uma área enquanto a tela de verdade não chega (A2 para a gestão, A3 para o
 * professor): o título real e, numa frase, o que a área vai mostrar.
 */
export function EscolaPlaceholder({
  section,
  staffRole,
}: {
  section: EscolaSection
  /** A função na escola (o nome `role` é do ARIA no JSX). */
  staffRole: SchoolStaffRole
}) {
  const title = sectionTitle(section, staffRole)
  return (
    <>
      <header className="escola-head">
        <h1>{title}</h1>
      </header>
      <section className="escola-card" aria-label={title}>
        <p className="escola-sub">{sectionSummary(section, staffRole)}</p>
      </section>
    </>
  )
}
