import { z } from 'zod'

/**
 * A autoria do projeto publicado no Mural (proposta visual do Arquiteto, 11/12/2026): o que a
 * criança decidiu e por quê, o que ainda quer testar, os créditos e se teve ajuda do Zappy. Vai do
 * Estúdio ao hub, que saneia de novo.
 */
export const ShowcaseAuthorshipSchema = z.strictObject({
  decision: z.string().max(400).optional(),
  nextTest: z.string().max(400).optional(),
  credits: z.string().max(400).optional(),
  zappy: z.enum(['nenhuma', 'ideias', 'codigo']).optional(),
})
export type ShowcaseAuthorship = z.infer<typeof ShowcaseAuthorshipSchema>

/** O campo `authorship` do formulário de publicar (JSON); inválido ou ausente = sem autoria. */
export function parseShowcaseAuthorship(
  raw: FormDataEntryValue | null,
): ShowcaseAuthorship | null | undefined {
  if (typeof raw !== 'string' || !raw) return undefined
  // `null`: a criança apagou a autoria de um post que tinha (o hub tira o quadro).
  if (raw === 'null') return null
  try {
    const parsed = ShowcaseAuthorshipSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}
