import { expect, type Page, test } from '@playwright/test'

async function arrastar(page: Page, de: [number, number], ate: [number, number]) {
  const palco = page.getByRole('img', { name: 'Área de desenho' })
  const box = await palco.boundingBox()
  if (!box) throw new Error('Palco do Pinta sem tamanho')
  const ponto = ([x, y]: [number, number]) =>
    [box.x + box.width * x, box.y + box.height * y] as const
  const [x0, y0] = ponto(de)
  const [x1, y1] = ponto(ate)
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  await page.mouse.move(x1, y1, { steps: 8 })
  await page.mouse.up()
}

// O campo de imagem do "Criar sprite chave" com aquele nome.
function campoDoSprite(page: Page, nome: string) {
  return page
    .locator('.sz_g2d_create_image_sprite .blocklyEditableField')
    .filter({ hasText: new RegExp(`^${nome}$`) })
}

// O segundo caso continua a aula do primeiro (o members em memória é o mesmo servidor).
test.describe.configure({ mode: 'serial' })

test('o desenho do Pinta da aula entra no jogo do Estúdio', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const proxima = page.getByRole('button', { name: 'Próxima parte' })

  // 1. O jogo pronto: uma entrada de verdade no jogo conta a participação.
  const jogo = page.frameLocator('iframe[title="A Chave do Farol"]')
  await jogo.locator('canvas').first().click()
  await page.keyboard.press('ArrowRight')
  await expect(proxima).toBeEnabled({ timeout: 30_000 })
  await proxima.click()

  // 2. O Pinta: argola com Círculo, haste com Retângulo, e o envio.
  await expect(page.getByRole('button', { name: 'Enviar meu desenho' })).toBeVisible({
    timeout: 30_000,
  })
  await page.getByRole('button', { name: 'Entendi!' }).click()
  await page.getByRole('button', { name: 'Expandir' }).click()
  await expect(page.getByRole('img', { name: 'Área de desenho' })).toBeVisible()
  await page.getByRole('button', { name: 'Círculo', exact: true }).click()
  await arrastar(page, [0.08, 0.3], [0.45, 0.7])
  await page.getByRole('button', { name: 'Retângulo', exact: true }).click()
  await arrastar(page, [0.4, 0.44], [0.95, 0.56])
  await page.screenshot({ path: '.cache/art-slots-02.png' })
  await page.getByRole('button', { name: 'Reduzir' }).click()
  await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.getByText(/^Desenho enviado!/)).toBeVisible({ timeout: 30_000 })
  await expect(proxima).toBeEnabled()
  await proxima.click()

  // 3. O Estúdio: o desenho chegou aos materiais com o nome da vaga.
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Imagens' }).click()
  const materiais = page.getByRole('dialog')
  await expect(materiais.getByText('Seu desenho da aula')).toBeVisible()
  await expect(materiais.getByText('minha-chave', { exact: true })).toBeVisible()
  const desenhoNoJogo = () =>
    page.getByRole('dialog').getByRole('img', { name: 'minha-chave' }).getAttribute('src')
  const primeiro = await desenhoNoJogo()
  expect(primeiro).toMatch(/^data:image\//)
  await page.screenshot({ path: '.cache/art-slots-03.png' })
  await materiais.getByRole('button', { name: 'Fechar' }).click()
  await expect(materiais).toHaveCount(0)

  // 4. A troca: no Criar sprite chave, a imagem passa de chave-dourada a minha-chave.
  await page.getByRole('button', { name: 'Expandir' }).click()
  // Com a prévia ao lado, o fim do bloco fica atrás dela: a criança esconde o jogo pelo menu.
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Mostrar o jogo' }).click()
  const campo = (nome: string) => campoDoSprite(page, nome)
  await campo('chave-dourada').click()
  await page.getByRole('button', { name: 'minha-chave', exact: true }).click()
  await expect(campo('minha-chave')).toHaveCount(1)
  await expect(campo('chave-dourada')).toHaveCount(0)
  await page.screenshot({ path: '.cache/art-slots-04.png' })
  await page.getByRole('button', { name: 'Reduzir' }).click()

  // 5. Verificar (o executor de verdade roda o jogo) e enviar.
  await page.getByRole('button', { name: 'Verificar projeto' }).click()
  await expect(page.getByText('2 de 2 cumpridos')).toBeVisible({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Enviar meu projeto' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  // O aviso do envio COMEÇA com a frase; o texto da aula também a cita (sem âncora o
  // localizador acha os dois e reprova no modo estrito). Vale também para "Desenho enviado!".
  await expect(page.getByText(/^Projeto enviado!/)).toBeVisible({ timeout: 30_000 })
  await page.screenshot({ path: '.cache/art-slots-05.png' })

  // 6. Redesenhar: um dente a mais, Enviar de novo, e o jogo traz a chave nova ao abrir a aula.
  await page.getByRole('button', { name: 'Anterior' }).click()
  // Navigation first saves the current editor; wait for the new part before targeting its button.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Desenhe a sua chave')
  await expect(page.getByRole('img', { name: 'Área de desenho' })).toBeVisible()
  await page.getByRole('button', { name: 'Expandir' }).click()
  await page.getByRole('button', { name: 'Retângulo', exact: true }).click()
  await arrastar(page, [0.7, 0.55], [0.8, 0.8])
  await page.getByRole('button', { name: 'Reduzir' }).click()
  await page.getByRole('button', { name: 'Enviar de novo' }).click()
  // O "Desenho enviado!" do primeiro envio continua na tela, então ele não prova o reenvio: o
  // envio guarda o desenho e espera a nuvem do rascunho antes do POST, e recarregar antes disso
  // perdia o reenvio (a imagem do jogo voltava igual à primeira).
  const reenvio = page.waitForResponse(
    (r) => r.url().includes('/pinta-document-delivery') && r.request().method() === 'POST',
    { timeout: 30_000 },
  )
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  expect((await reenvio).ok()).toBe(true)
  await expect(page.getByText(/^Desenho enviado!/)).toBeVisible({ timeout: 30_000 })
  await page.reload()
  // A aula reabre onde a criança estava (a parte do desenho).
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Desenhe a sua chave')
  await proxima.click()
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Imagens' }).click()
  const segundo = await desenhoNoJogo()
  expect(segundo).toMatch(/^data:image\//)
  expect(segundo).not.toBe(primeiro)
  await page.screenshot({ path: '.cache/art-slots-06.png' })
  expect(errors).toEqual([])
})

test('o envio que cai não perde nada, o reenvio entra e recomeçar avisa antes de mandar o projeto inicial', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  const campo = (nome: string) => campoDoSprite(page, nome)
  const abrirOEstudio = async () => {
    await page.goto('/')
    const titulo = page.getByRole('heading', { level: 1 })
    await expect(titulo).toBeVisible({ timeout: 30_000 })
    if ((await titulo.textContent())?.includes('Desenhe a sua chave'))
      await page.getByRole('button', { name: 'Próxima parte' }).click()
    await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  }
  const envioDoProjeto = (url: string, metodo: string) =>
    url.includes('/studio-submission') && metodo === 'POST'

  // 1. Navegador novo: o editor abre com o que foi enviado no caso anterior (a minha-chave).
  await abrirOEstudio()
  await expect(campo('minha-chave')).toHaveCount(1, { timeout: 30_000 })

  // 2. Uma edição que ainda não foi enviada: o sprite volta para a chave do curso.
  await page.getByRole('button', { name: 'Expandir' }).click()
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Mostrar o jogo' }).click()
  await campo('minha-chave').click()
  await page.getByRole('button', { name: 'chave-dourada', exact: true }).click()
  await expect(campo('chave-dourada')).toHaveCount(1)
  await page.getByRole('button', { name: 'Reduzir' }).click()

  // 3. O envio cai no caminho: a criança lê o recado e o editor fica como estava.
  await page.route('**/studio-submission', (route) =>
    route.request().method() === 'POST' ? route.abort('failed') : route.continue(),
  )
  await page.getByRole('button', { name: 'Enviar de novo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reenviar', exact: true }).click()
  await expect(page.getByText('Não foi possível enviar o projeto. Tente de novo.')).toBeVisible({
    timeout: 30_000,
  })
  await expect(campo('chave-dourada')).toHaveCount(1)
  await page.unroute('**/studio-submission')

  // 4. Recarregar: o rascunho deste navegador vence o envio guardado, então a edição continua.
  await abrirOEstudio()
  await expect(campo('chave-dourada')).toHaveCount(1, { timeout: 30_000 })
  await expect(campo('minha-chave')).toHaveCount(0)
  await page.screenshot({ path: '.cache/art-slots-07.png' })

  // 5. O reenvio entra.
  const reenvio = page.waitForResponse((r) => envioDoProjeto(r.url(), r.request().method()), {
    timeout: 30_000,
  })
  await page.getByRole('button', { name: 'Enviar de novo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reenviar', exact: true }).click()
  expect((await reenvio).ok()).toBe(true)
  await expect(page.getByText('Não foi possível enviar o projeto. Tente de novo.')).toHaveCount(0)

  // 6. Recomeçar: o projeto inicial volta, e o desenho da vaga continua nos materiais.
  await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  const recomecar = page.getByRole('dialog').filter({ hasText: 'Recomeçar do projeto inicial?' })
  await recomecar.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  await expect(recomecar).toHaveCount(0)
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Imagens' }).click()
  const materiais = page.getByRole('dialog')
  await expect(materiais.getByText('Seu desenho da aula')).toBeVisible()
  await expect(materiais.getByText('minha-chave', { exact: true })).toBeVisible()
  await materiais.getByRole('button', { name: 'Fechar' }).click()
  await expect(materiais).toHaveCount(0)

  // 7. Enviar agora levaria o projeto inicial por cima do envio: a confirmação avisa.
  await page.getByRole('button', { name: 'Enviar de novo' }).click()
  const confirmar = page.getByRole('dialog')
  await expect(confirmar.getByText(/você está enviando o projeto inicial da aula/)).toBeVisible()
  await page.screenshot({ path: '.cache/art-slots-08.png' })
  await confirmar.getByRole('button', { name: 'Cancelar' }).click()
  expect(errors).toEqual([])
})
