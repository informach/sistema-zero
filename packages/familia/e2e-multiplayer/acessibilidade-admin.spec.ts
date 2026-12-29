import { createRequire } from 'node:module'
import { expect, type Page, test } from '@playwright/test'

/**
 * MP-48 (28/12/2026): o Axe no navegador do Admin › Conteúdo › Multiplayer, nos três navegadores
 * (Chromium, Firefox e WebKit), com as telas de verdade, a folha de estilos de verdade do Admin e
 * o BFF, a borda e o serviço de salas de verdade (`multiplayer/tests/e2e/supervision-stack.ts`).
 * Só lê: nenhuma sala muda, então os três navegadores dividem o mesmo ensaio.
 *
 * A régua: nenhuma violação SÉRIA ou CRÍTICA das regras WCAG 2.1 A e AA (e as boas práticas do
 * Axe) em cada aba e nas janelas que a área abre.
 */

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

interface Violacao {
  id: string
  impact: string | null
  nodes: { target: unknown }[]
}

async function violacoesSerias(page: Page): Promise<{ id: string; alvos: unknown[] }[]> {
  await page.addScriptTag({ path: AXE })
  const violations = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run(
            context: Document,
            options: unknown,
          ): Promise<{
            violations: { id: string; impact: string | null; nodes: { target: unknown }[] }[]
          }>
        }
      }
    ).axe
    const result = await axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    })
    return result.violations
  })
  return (violations as Violacao[])
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({ id: violation.id, alvos: violation.nodes.map((node) => node.target) }))
}

const ABAS = [
  { caminho: '/admin/salas', pronto: 'Corrida no espaço' },
  // Duda encerrou "Labirinto" no começo do ensaio: a aba tem uma linha com a causa.
  { caminho: '/admin/encerradas', pronto: 'Quem hospedava a partida encerrou a sala' },
  { caminho: '/admin/publicacoes', pronto: 'Pulo do sapo' },
  { caminho: '/admin/denuncias', pronto: 'Tem alguém aqui que eu não conheço' },
  { caminho: '/admin/uso', pronto: 'Salas abertas agora' },
] as const

for (const aba of ABAS)
  test(`Axe sem violação séria: ${aba.caminho}`, async ({ page }) => {
    await page.goto(aba.caminho)
    await expect(page.getByText(aba.pronto).first()).toBeVisible()
    expect(await violacoesSerias(page)).toEqual([])
  })

test('Axe sem violação séria nas janelas: o direito de quem abriu e o motivo', async ({ page }) => {
  await page.goto('/admin/salas')
  await expect(page.getByText('Corrida no espaço')).toBeVisible()
  await page
    .getByRole('button', { name: /^Ver o direito de quem abriu a sala / })
    .first()
    .click()
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: 'O que a sala gravou' }),
  ).toBeVisible()
  expect(await violacoesSerias(page)).toEqual([])
  // A janela tem o X e o botão do rodapé com o mesmo nome; qualquer um fecha.
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).first().click()
  await page
    .getByRole('button', { name: /^Encerrar a sala / })
    .first()
    .click()
  await expect(page.getByRole('dialog').getByLabel('Motivo (vai para a Auditoria)')).toBeVisible()
  expect(await violacoesSerias(page)).toEqual([])
})
