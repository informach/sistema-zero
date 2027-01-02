import { expect, type Page } from '@playwright/test'

/** Abre o projeto padrão na galeria já visitada pelo ensaio. */
export async function abrirProjetoPadrao(page: Page): Promise<void> {
  // Ative pelo teclado para que o preparo não dependa da posição do
  // botão enquanto a galeria termina de carregar.
  const novo = page.getByRole('button', { name: 'Novo projeto', exact: true }).first()
  await expect(novo).toBeVisible()
  await novo.press('Enter')
  const janela = page.getByRole('dialog', { name: 'Novo projeto' })
  // A janela é carregada por importação dinâmica. Aguarde a montagem real.
  await janela.waitFor({ state: 'visible' })
  await janela.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
}
