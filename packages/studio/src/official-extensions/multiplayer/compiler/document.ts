/**
 * O documento que o compilador das regras lê (24/12/2026). O Estúdio grava o JavaScript no formato
 * 2 (`STUDIO_PROJECT_FORMAT_VERSION`, no `createBlankProjectSnapshot`: o escritor do JavaScript só
 * muda depois do leitor), e é nele que a criança põe o Multiplayer pela loja. O formato 3 é o do
 * Python e o dos documentos novos.
 *
 * O compilador lê só o código, o tipo, a linguagem e as extensões. Por isso o JavaScript do formato
 * 2 é lido como está, sem conversão: a conversão oficial para o formato 3
 * (`project-migrations/multiplayer.ts`) exige a release JavaScript de um catálogo aprovado, que não
 * existe (os catálogos só têm o Python), e recusaria o motor instalado numa versão que a release não
 * liste. Nada é convertido nem gravado: quem compila devolve o jogo como foi guardado.
 *
 * O formato 2 lido aqui é o mesmo que a conversão oficial aceita: JavaScript, sem ambiente nem
 * configuração Python; a linguagem e o tipo ausentes valem `javascript` e `classic`, como no leitor
 * do editor e na conversão. Os campos que o compilador não lê seguem como vieram (a foto do Mundo 3D
 * roda o documento inteiro).
 */
import {
  type StudioProjectDocument,
  StudioProjectDocumentSchema,
  StudioProjectTreeSchema,
} from '@sistemazero/core/studio/project-document'
import { z } from 'zod'

/** O formato do documento JavaScript que o Estúdio grava hoje (e que os jogos guardados mantêm). */
const FORMAT_TWO = 2

const formatTwoJavaScriptSchema = z
  .looseObject({
    formatVersion: z.literal(FORMAT_TWO),
    id: z.string(),
    name: z.string(),
    programmingLanguage: z.literal('javascript').optional(),
    runtime: z.never().optional(),
    python: z.never().optional(),
    kind: z.enum(['classic', 'pro']).optional(),
    files: z.strictObject({
      'index.html': z.string(),
      'style.css': z.string(),
      'script.js': z.string(),
    }),
    extraFiles: z
      .array(
        z.strictObject({
          name: z.string(),
          language: z.enum(['html', 'css', 'javascript', 'typescript']),
          content: z.string(),
        }),
      )
      .optional(),
    tree: StudioProjectTreeSchema.optional(),
    installedExtensions: z
      .array(
        z.strictObject({
          id: z.string(),
          version: z.string(),
          installedAt: z.number().int().nonnegative(),
        }),
      )
      .max(100),
  })
  .superRefine((project, context) => {
    if (
      new Set(project.installedExtensions.map((extension) => extension.id)).size !==
      project.installedExtensions.length
    )
      context.addIssue({
        code: 'custom',
        path: ['installedExtensions'],
        message: 'Há extensões repetidas.',
      })
  })
  .transform((project, context) => {
    if (project.kind !== 'pro')
      return { ...project, programmingLanguage: 'javascript' as const, kind: 'classic' as const }
    if (!project.tree) {
      context.addIssue({
        code: 'custom',
        path: ['tree'],
        message: 'O projeto de Código precisa da árvore de arquivos.',
      })
      return z.NEVER
    }
    return {
      ...project,
      programmingLanguage: 'javascript' as const,
      kind: 'pro' as const,
      tree: project.tree,
    }
  })

/** O jogo JavaScript do formato 2, com a linguagem e o tipo explícitos. */
export type FormatTwoJavaScriptDocument = z.infer<typeof formatTwoJavaScriptSchema>
export type CompilerDocument = StudioProjectDocument | FormatTwoJavaScriptDocument

/** Lê o documento já copiado pelo orçamento do JSON. Outro formato é recusado pelo esquema. */
export function readCompilerDocument(raw: unknown): CompilerDocument {
  return typeof raw === 'object' &&
    raw !== null &&
    'formatVersion' in raw &&
    raw.formatVersion === FORMAT_TWO
    ? formatTwoJavaScriptSchema.parse(raw)
    : StudioProjectDocumentSchema.parse(raw)
}
