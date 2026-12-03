import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { FAMILY_COMMERCE_AUTHORITY_WINDOW_MS } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { FamilyQuoteCoverageSchema, FamilyQuoteLibrarySelectionSchema } from './family-quote'

/** Consulta interna: conta atestada pelo BFF; não é um corpo público do navegador. */
export const FamilyCommerceCoverageRequestSchema = z
  .strictObject({
    accountId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    libraries: FamilyQuoteLibrarySelectionSchema.default([]),
  })
  .readonly()
export type FamilyCommerceCoverageRequest = z.infer<typeof FamilyCommerceCoverageRequestSchema>

export const FamilyCommerceCoverageResultSchema = z
  .strictObject({
    accountId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    libraries: FamilyQuoteLibrarySelectionSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    coverage: FamilyQuoteCoverageSchema,
  })
  .superRefine((value, ctx) => {
    const elapsed = Date.parse(value.validUntil) - Date.parse(value.checkedAt)
    if (
      elapsed <= 0 ||
      elapsed > FAMILY_COMMERCE_AUTHORITY_WINDOW_MS ||
      value.coverage.asOf !== value.checkedAt ||
      JSON.stringify([...value.libraries].sort()) !==
        JSON.stringify(value.coverage.libraries.map((l) => l.library).sort())
    )
      ctx.addIssue({ code: 'custom', message: 'Janela original da cobertura comercial inválida.' })
  })
  .readonly()
export type FamilyCommerceCoverageResult = z.infer<typeof FamilyCommerceCoverageResultSchema>

/** O tempo do RPC conta na janela; o consumidor nunca renova o atestado ao recebê-lo. */
export function isCurrentFamilyCommerceProof(
  proof: Readonly<{ checkedAt: string; validUntil: string }>,
  startedAt: Date,
  now: Date,
): boolean {
  const start = startedAt.getTime(),
    current = now.getTime(),
    checked = Date.parse(proof.checkedAt),
    until = Date.parse(proof.validUntil)
  return (
    [start, current, checked, until].every(Number.isFinite) &&
    current >= start &&
    current - start < FAMILY_COMMERCE_AUTHORITY_WINDOW_MS &&
    checked <= current &&
    until > current &&
    until > checked &&
    until - checked <= FAMILY_COMMERCE_AUTHORITY_WINDOW_MS
  )
}
