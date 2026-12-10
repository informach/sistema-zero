import { z } from 'zod'

/** Protocolo comum de código; geração aleatória e resgate pertencem ao Auth. */
export const STUDY_CODE_TTL_MS = 10 * 60 * 1000
export const STUDY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const StudyCodeSchema = z.string().regex(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/)

export function normalizeStudyCode(value: string): string | null {
  const normalized = value.replace(/[\s-]/g, '').toUpperCase()
  return /^[A-HJ-NP-Z2-9]{10}$/.test(normalized) ? normalized : null
}
