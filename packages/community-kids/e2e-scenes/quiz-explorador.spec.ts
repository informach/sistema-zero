import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

/**
 * O quiz ilustrado da trilha de jogos do Explorador, com o manifesto, as figuras servidas e o CSS de
 * verdade: o programa desenhado em blocos, uma figura por resposta, o Ouvir e a cena rodando depois.
 */
const QUIZZES = [
  ['o-robo-explorador', 1],
  ['cade-o-passaro', 1],
  ['o-peixe-vai-e-volta', 1],
  ['guarda-estrelas', 2],
  ['decola-foguete', 2],
  ['o-resgate-do-sapo', 1],
] as const

interface Questao {
  id: string
  choices: { id: string; label: string }[]
  correctChoiceIds: string[]
  explanation: string
}

for (const [curso, aula] of QUIZZES)
  test(`o quiz de ${curso} é todo desenhado e mostra o que aconteceu`, async ({ page }) => {
    const manifesto = JSON.parse(
      readFileSync(
        resolve(
          import.meta.dirname,
          `../../../docs/aulas-interativas/explorador/criacao-de-jogos/${curso}/aula-${aula}.manifesto.json`,
        ),
        'utf8',
      ),
    ) as { blocks: { content?: { kind?: string; questions?: Questao[] } }[] }
    const questao = manifesto.blocks.find((b) => b.content?.kind === 'quiz')!.content!
      .questions![0]!
    const certa = questao.choices.findIndex((c) => questao.correctChoiceIds.includes(c.id))
    const errada = questao.choices.findIndex((c) => !questao.correctChoiceIds.includes(c.id))
    await page.route('**/quiz-attempts', async (route) => {
      const { answers } = route.request().postDataJSON() as { answers: Record<string, string[]> }
      const correct = answers[questao.id]?.[0] === questao.choices[certa]!.id
      await route.fulfill({
        json: {
          score: correct ? 100 : 0,
          passed: correct,
          passingScore: 100,
          attemptsCount: 1,
          retryAvailableAt: null,
          questions: [
            {
              questionId: questao.id,
              correct,
              correctChoiceIds: questao.correctChoiceIds,
              explanation: questao.explanation,
            },
          ],
        },
      })
    })
    await page.goto(`/quiz-zappy?explorador=${curso}/${aula}`)
    const quiz = page.locator('[data-sz-previsao="explorador"]')
    await expect(quiz.getByRole('radio')).toHaveCount(questao.choices.length)
    const figuras = quiz.locator('img[src^="/api/lesson-visuals/"]')
    await expect(figuras).toHaveCount(questao.choices.length + 1)
    await expect
      .poll(() =>
        figuras.evaluateAll((todas) =>
          (todas as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0),
        ),
      )
      .toBe(true)
    await expect(quiz.getByRole('button', { name: /ouvir/i }).first()).toBeVisible()
    expect(await quiz.evaluate((q) => q.scrollWidth - q.clientWidth)).toBeLessThanOrEqual(0)

    const ver = quiz.getByRole('button', { name: /^Ver o que acontece/ })
    await expect(quiz.getByText('Depois de rodar')).toHaveCount(0)
    await quiz.getByRole('radio').nth(errada).click()
    await ver.click()
    await expect(quiz.getByText('Depois de rodar')).toBeVisible()
    await page
      .getByRole('button', { name: /de novo/i })
      .first()
      .click()
    await quiz.getByRole('radio').nth(certa).click()
    await ver.click()
    await expect(quiz.getByText('Depois de rodar')).toBeVisible()
    await expect(quiz.getByText(questao.explanation).first()).toBeVisible()
    if (process.env.QUIZ_FOTOS)
      await page.screenshot({ path: `${process.env.QUIZ_FOTOS}/${curso}.png`, fullPage: true })
  })
