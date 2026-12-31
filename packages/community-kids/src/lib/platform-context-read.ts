import {
  type KidsPlatformContext,
  KidsPlatformContextSchema,
} from '@sistemazero/core/kids-platform'
import { KIDS_REQUIRED_READ_TIMEOUT_MS } from './required-read'

export async function readKidsPlatformContext(
  fetchReadonly: (
    path: string,
    options: { timeoutMs: number },
  ) => Promise<{ status: number; body?: unknown }>,
): Promise<KidsPlatformContext> {
  try {
    const result = await fetchReadonly('/members/kids/platform-context', {
      timeoutMs: KIDS_REQUIRED_READ_TIMEOUT_MS,
    })
    const parsed = KidsPlatformContextSchema.safeParse(result.status === 200 ? result.body : null)
    if (parsed.success) return parsed.data
  } catch {
    /* O transporte aplica o prazo; queda não muda a idade para Faísca. */
  }
  return { presentationBand: null, state: 'unavailable' }
}
