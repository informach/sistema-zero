import { z } from 'zod'
import { ActivityLibrarySlugSchema } from '../activity-library/materials'

const capacity = z.number().int().min(0).max(100_000)

/** Unidade por licença: quantidade comprada não altera silenciosamente sua cobertura. */
export const FamilyOfferBenefitsSchema = z
  .strictObject({
    familyProfileCapacity: capacity,
    libraryProfileCapacity: capacity,
    additionalProfileCapacity: capacity,
    journey: z.boolean(),
    globalCommunity: z.boolean(),
    freeTools: z.boolean(),
    game: z.boolean(),
    library: ActivityLibrarySlugSchema.nullable(),
    includesNewLibraryPublications: z.boolean(),
    /**
     * Todo o catálogo digital da família (cursos e bibliotecas, atuais e futuros) durante a vigência.
     * Ausente nos documentos anteriores à proposta Família: lido como `false`.
     */
    digitalCatalog: z.boolean().default(false),
  })
  .superRefine((benefits, ctx) => {
    if (
      (benefits.library === null) !== (benefits.libraryProfileCapacity === 0) ||
      benefits.includesNewLibraryPublications !== (benefits.library !== null)
    )
      ctx.addIssue({ code: 'custom', message: 'Cobertura de biblioteca inconsistente.' })
    if (
      benefits.additionalProfileCapacity > 0 &&
      (benefits.familyProfileCapacity > 0 ||
        benefits.libraryProfileCapacity > 0 ||
        benefits.journey ||
        benefits.globalCommunity ||
        benefits.freeTools ||
        benefits.game ||
        benefits.digitalCatalog ||
        benefits.library !== null)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Perfil extra amplia o plano vinculado, sem vender outra licença.',
      })
    if (
      benefits.library !== null &&
      (benefits.familyProfileCapacity > 0 ||
        benefits.additionalProfileCapacity > 0 ||
        benefits.journey ||
        benefits.globalCommunity ||
        benefits.freeTools ||
        benefits.game ||
        benefits.digitalCatalog)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Biblioteca tem cobertura independente do plano familiar.',
      })
    if (benefits.familyProfileCapacity > 0 && !benefits.journey && !benefits.digitalCatalog)
      ctx.addIssue({ code: 'custom', message: 'Plano familiar exige cobertura do catálogo.' })
    if (
      benefits.digitalCatalog &&
      (benefits.familyProfileCapacity === 0 ||
        !benefits.globalCommunity ||
        !benefits.freeTools ||
        !benefits.game)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'O catálogo digital vem só no pacote familiar completo.',
      })
  })
  .readonly()
export type FamilyOfferBenefits = z.infer<typeof FamilyOfferBenefitsSchema>
