import { z } from 'zod'
import { StudioCatalogIdSchema } from '../studio/project-environment'

/**
 * Os degraus da paleta do Estúdio (CÓPIA de `BLOCK_LEVELS` do `@sistemazero/studio`: o core não
 * importa o Estúdio). O teste `studio/src/core/activityStudioLevels.test.ts` confere que são iguais.
 */
export const ACTIVITY_STUDIO_LEVELS = [
  'iniciante-2d',
  'iniciante-3d',
  'intermediario-2d',
  'intermediario-3d',
  'avancado-2d',
  'avancado-3d',
] as const
export type ActivityStudioLevel = (typeof ACTIVITY_STUDIO_LEVELS)[number]

export const ACTIVITY_STUDIO_ALLOW_BLOCKS_MAX = 2_000
export const ACTIVITY_STUDIO_ALLOW_EXTENSIONS_MAX = 16

const unique = (values: readonly string[]) => new Set(values).size === values.length

/**
 * O Estúdio da variante (Jogo de Treino, estudo "Jogos que a criança constrói", passo do player):
 * o degrau da paleta, os blocos que ficam à vista além dele, as extensões que a criança pode usar
 * (com `jogo-de-treino`) e o montador por cartões. Tudo opcional: sem o campo, o Estúdio abre como
 * antes (paleta inteira, só as extensões que o projeto base já traz). Não é gabarito: a criança
 * recebe a configuração para montar a tela; quem decide conclusão continua sendo o servidor.
 * ⚠️ `allowExtensions` presente restringe: um projeto base com extensão fora da lista não abre.
 */
export const ActivityVariantStudioSchema = z
  .strictObject({
    level: z.enum(ACTIVITY_STUDIO_LEVELS).optional(),
    allowBlocks: z
      .array(z.string().trim().min(1).max(128))
      .min(1)
      .max(ACTIVITY_STUDIO_ALLOW_BLOCKS_MAX)
      .refine(unique, 'Bloco repetido.')
      .readonly()
      .optional(),
    allowExtensions: z
      .array(StudioCatalogIdSchema)
      .min(1)
      .max(ACTIVITY_STUDIO_ALLOW_EXTENSIONS_MAX)
      .refine(unique, 'Extensão repetida.')
      .readonly()
      .optional(),
    assembler: z.boolean().optional(),
  })
  .readonly()
export type ActivityVariantStudio = z.infer<typeof ActivityVariantStudioSchema>
