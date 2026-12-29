import { z } from 'zod'

/**
 * O último resultado dos casos de teste de um projeto (proposta visual do Arquiteto, 11/12/2026):
 * quantos passaram e o primeiro que falhou. Alimenta o "Para retomar" do Início e o resumo no
 * envio. Fica fora do documento do projeto: rodar os testes não muda o projeto (nem o "envio em
 * dia"). Só o resumo, sem o que o teste confere.
 */
export const StudentTestRunInputSchema = z
  .strictObject({
    projectId: z.string().trim().min(1).max(80),
    projectName: z.string().trim().min(1).max(120),
    total: z.number().int().min(1).max(20),
    passed: z.number().int().min(0).max(20),
    firstFailed: z.string().trim().min(1).max(60).nullable(),
  })
  .refine((run) => run.passed <= run.total, 'Mais testes passaram do que existem.')
  .refine(
    (run) => run.passed < run.total === (run.firstFailed !== null),
    'O primeiro teste que falhou vem só quando algum falhou.',
  )
export type StudentTestRunInput = z.infer<typeof StudentTestRunInputSchema>

export const StudentTestRunViewSchema = z.strictObject({
  projectId: z.string(),
  projectName: z.string(),
  total: z.number().int(),
  passed: z.number().int(),
  firstFailed: z.string().nullable(),
  ranAt: z.iso.datetime(),
})
export type StudentTestRunView = z.infer<typeof StudentTestRunViewSchema>

/** Quanto tempo um teste que falhou fica no "Para retomar". */
export const STUDENT_TEST_RUN_RECENT_DAYS = 14
