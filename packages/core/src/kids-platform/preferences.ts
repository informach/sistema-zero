import { z } from 'zod'

export const KidsPlatformPreferencesSchema = z.strictObject({
  version: z.literal(1),
  trackView: z.enum(['path', 'list']).optional(),
  largeControls: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  /** Compatibilidade de dados: esta preferência antiga não autoriza participação. */
  ranking: z.boolean().optional(),
  goal: z.enum(['guided', 'explore']).optional(),
  age25NoticeDismissed: z.boolean().optional(),
})
export type KidsPlatformPreferences = Readonly<z.infer<typeof KidsPlatformPreferencesSchema>>

/** Nenhum corpo escolhe identidade, idade ou permissões. PUT atualiza somente os campos enviados; null remove o namespace. */
export const KidsPlatformPreferencePatchSchema = z.strictObject({
  platform: KidsPlatformPreferencesSchema.nullable(),
})
export type KidsPlatformPreferencePatch = z.infer<typeof KidsPlatformPreferencePatchSchema>

/** O namespace é independente dos editores; leitura tolerante nunca grava defaults. */
export function readKidsPlatformPreferences(
  envelope: unknown,
): KidsPlatformPreferences | undefined {
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    !('version' in envelope) ||
    envelope.version !== 1
  )
    return undefined
  const value = 'platform' in envelope ? envelope.platform : undefined
  const parsed = KidsPlatformPreferencesSchema.strip().safeParse(value)
  return parsed.success ? parsed.data : undefined
}
