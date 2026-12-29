import { createRequire } from 'node:module'
import { expect, type Locator, type Page, test } from '@playwright/test'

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

/**
 * As violações sérias e críticas. `escopo`: só um pedaço da página (a janela aberta; a página por
 * trás já foi conferida no teste da aba, e o véu escuro da janela muda o contraste dela).
 */
async function violacoesSerias(
  page: Page,
  escopo?: string,
): Promise<{ id: string; alvos: unknown[] }[]> {
  await page.addScriptTag({ path: AXE })
  const violations = await page.evaluate(async (seletor) => {
    const axe = (
      window as unknown as {
        axe: {
          run(
            context: Document | Element,
            options: unknown,
          ): Promise<{
            violations: { id: string; impact: string | null; nodes: { target: unknown }[] }[]
          }>
        }
      }
    ).axe
    const alvo = seletor ? document.querySelector(seletor) : null
    if (seletor && !alvo) throw new Error(`Sem ${seletor} para o Axe.`)
    const result = await axe.run(alvo ?? document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    })
    return result.violations
  }, escopo ?? null)
  return (violations as Violacao[])
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({ id: violation.id, alvos: violation.nodes.map((node) => node.target) }))
}

/**
 * A janela aberta e PARADA: só uma no documento e sem animação de entrada correndo (o véu e a
 * janela entram com um esmaecer; no meio dele o texto ainda está translúcido e o contraste
 * medido não é o da tela). Animação sem fim (um ícone que pulsa) não conta, e a cancelada já parou.
 */
async function janelaParada(page: Page): Promise<void> {
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animacao) => animacao.effect?.getComputedTiming().iterations !== Infinity)
        // Animação cancelada (a da janela que acabou de sair) rejeita com AbortError: já parou.
        .map((animacao) => animacao.finished.catch(() => undefined)),
    ),
  )
}

/** Cada aba e o que diz que ela terminou de carregar (texto da tela, nunca de um `<option>`). */
const ABAS: readonly { caminho: string; pronto: (page: Page) => Locator }[] = [
  {
    caminho: '/admin/salas',
    pronto: (page) => page.getByRole('cell', { name: /Corrida no espaço/ }),
  },
  // Duda encerrou "Labirinto" no começo do ensaio: a aba tem uma linha com a causa.
  {
    caminho: '/admin/encerradas',
    pronto: (page) => page.getByRole('cell', { name: 'Quem hospedava a partida encerrou a sala' }),
  },
  {
    caminho: '/admin/publicacoes',
    pronto: (page) => page.getByRole('cell', { name: /Pulo do sapo/ }),
  },
  {
    caminho: '/admin/denuncias',
    pronto: (page) => page.getByRole('heading', { name: 'Tem alguém aqui que eu não conheço' }),
  },
  {
    caminho: '/admin/uso',
    pronto: (page) => page.getByText('Salas abertas agora', { exact: true }).first(),
  },
]

for (const aba of ABAS)
  test(`Axe sem violação séria: ${aba.caminho}`, async ({ page }) => {
    await page.goto(aba.caminho)
    await expect(aba.pronto(page)).toBeVisible()
    expect(await violacoesSerias(page)).toEqual([])
  })

test('Axe sem violação séria nas janelas: o direito de quem abriu e o motivo', async ({ page }) => {
  await page.goto('/admin/salas')
  await expect(page.getByRole('cell', { name: /Corrida no espaço/ })).toBeVisible()
  await page
    .getByRole('button', { name: /^Ver o direito de quem abriu a sala / })
    .first()
    .click()
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: 'O que a sala gravou' }),
  ).toBeVisible()
  await janelaParada(page)
  expect(await violacoesSerias(page, '[role="dialog"]')).toEqual([])
  // A janela tem o X e o botão do rodapé com o mesmo nome; qualquer um fecha.
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page
    .getByRole('button', { name: /^Encerrar a sala / })
    .first()
    .click()
  await expect(page.getByRole('dialog').getByLabel('Motivo (vai para a Auditoria)')).toBeVisible()
  await janelaParada(page)
  expect(await violacoesSerias(page, '[role="dialog"]')).toEqual([])
})
