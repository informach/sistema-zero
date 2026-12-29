import type { Page } from '@playwright/test'
import { COPY } from '../src/core/copy'

/** O botão de começar da galeria original: no alto, no cartão tracejado ou no recado da primeira vez. */
export const criarNovo = (page: Page) =>
  page.getByRole('button', { name: 'Criar novo', exact: true }).first()

const continuar = (page: Page) =>
  page.getByRole('button', { name: 'Continuar', exact: true }).click()

/** Um modelo vazio, do jeito mais curto: "Modelo" já vem escolhido e a oficina abre na hora. */
export async function criarModelo(page: Page): Promise<void> {
  await criarNovo(page).click()
  await continuar(page)
}

/** Um modelo com nome e, se pedido, com mais pixels por unidade. */
export async function criarModeloComNome(
  page: Page,
  nome: string,
  aoConfigurar?: () => Promise<void>,
): Promise<void> {
  await criarNovo(page).click()
  await page.getByRole('button', { name: 'Mais opções para começar', exact: true }).click()
  await aoConfigurar?.()
  await continuar(page)
  await darNome(page, nome, 'Começar a montar')
}

/** No Explorador, o modelo vazio com o nome que já vem sugerido. */
export async function criarModeloNoExplorador(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Começar do zero/ }).click()
  await continuar(page)
  await page.getByRole('button', { name: 'Começar a montar', exact: true }).click()
}

/** Uma textura ou um céu, com o tamanho ou o jeito que já vêm escolhidos. */
export async function criarFolha(page: Page, tipo: 'texture' | 'sky', nome: string): Promise<void> {
  await criarNovo(page).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: new RegExp(`^${COPY.kinds[tipo].title}`) })
    .click()
  await continuar(page)
  await continuar(page)
  await darNome(page, nome, tipo === 'texture' ? 'Começar a pintar' : 'Fazer o céu')
}

async function darNome(page: Page, nome: string, botao: string): Promise<void> {
  // Pelo RÓTULO: se o campo perder a associação, a prova reprova junto.
  await page.getByRole('dialog').getByRole('textbox').fill(nome)
  await page.getByRole('button', { name: botao, exact: true }).click()
}
