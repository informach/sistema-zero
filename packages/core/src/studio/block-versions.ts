import { z } from 'zod'

/**
 * As versões nomeadas DENTRO do projeto de blocos (Construtor e Explorador, proposta visual de
 * 11/12/2026): "Guardar esta versão" guarda o estado dos blocos com um nome e a data, e "Voltar a
 * esta versão" troca os blocos de agora pelos dela, depois de guardar os de agora como uma versão
 * nova (nada se perde). Ficam no documento (`blockVersions`, só no clássico em JavaScript) e viajam
 * com ele para a conta e para o arquivo baixado; a publicação no Mural NÃO as leva.
 *
 * Os tetos existem porque as versões moram no registro leve do projeto (o que a lista lê): até 10
 * versões e até 256 KB de JSON somados. Guardar além disso tira as mais antigas primeiro; uma versão
 * sozinha maior que o teto não é guardada.
 *
 * Aqui só a forma; o estado dos blocos de cada versão passa pelo MESMO saneamento dos blocos do
 * projeto (a lista de blocos conhecidos do Estúdio), feito por quem lê o documento.
 */
export const STUDIO_BLOCK_VERSIONS_MAX = 10
export const STUDIO_BLOCK_VERSION_NAME_MAX = 60
export const STUDIO_BLOCK_VERSIONS_MAX_CHARS = 256 * 1024

export const StudioBlockVersionIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)

export const StudioBlockVersionSchema = z.strictObject({
  id: StudioBlockVersionIdSchema,
  name: z.string().trim().min(1).max(STUDIO_BLOCK_VERSION_NAME_MAX),
  createdAt: z.number().int().nonnegative(),
  blocksState: z.record(z.string(), z.unknown()),
})
export type StudioBlockVersion = z.infer<typeof StudioBlockVersionSchema>

/** O tamanho das versões como ficam no documento (JSON). */
export function studioBlockVersionsChars(versions: readonly StudioBlockVersion[]): number {
  return JSON.stringify(versions).length
}

export const StudioBlockVersionsSchema = z
  .array(StudioBlockVersionSchema)
  .max(STUDIO_BLOCK_VERSIONS_MAX)
  .superRefine((versions, context) => {
    if (new Set(versions.map((version) => version.id)).size !== versions.length)
      context.addIssue({ code: 'custom', message: 'Duas versões com o mesmo id.' })
    if (studioBlockVersionsChars(versions) > STUDIO_BLOCK_VERSIONS_MAX_CHARS)
      context.addIssue({ code: 'custom', message: 'As versões passaram do tamanho guardado.' })
  })

/**
 * Acrescenta uma versão no fim, tirando as mais antigas até caber nos tetos. `null` quando a versão
 * sozinha não cabe.
 */
export function appendStudioBlockVersion(
  versions: readonly StudioBlockVersion[],
  version: StudioBlockVersion,
): StudioBlockVersion[] | null {
  if (studioBlockVersionsChars([version]) > STUDIO_BLOCK_VERSIONS_MAX_CHARS) return null
  const next = [...versions, version]
  while (
    next.length > STUDIO_BLOCK_VERSIONS_MAX ||
    studioBlockVersionsChars(next) > STUDIO_BLOCK_VERSIONS_MAX_CHARS
  )
    next.shift()
  return next
}
