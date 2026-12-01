import { expect, type Page, test } from '@playwright/test'
import type { AtalhosDoEnsaio } from './fixtures/client'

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

// Os atalhos da página do ensaio (`fixtures/client.tsx`), no banco local do navegador.
function ensaio<K extends keyof AtalhosDoEnsaio>(
  page: Page,
  nome: K,
  ...args: Parameters<AtalhosDoEnsaio[K]>
): Promise<Awaited<ReturnType<AtalhosDoEnsaio[K]>>> {
  return page.evaluate(
    ([nome, args]) => {
      const atalhos = (window as unknown as { __ensaio: AtalhosDoEnsaio }).__ensaio
      return (atalhos[nome] as (...a: unknown[]) => Promise<never>)(...args)
    },
    [nome, args] as const,
  ) as never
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

// O extra do Construtor "Minha primeira peça": a peça nasce na oficina 3D de verdade (Aula 1, o
// bloco de Molda) e chega ao jogo do Estúdio da Aula 2 como modelo 3D, convertido em GLB no
// navegador pelo exportador do Molda para o Estúdio (o worker de verdade).
test('a peça do Molda da aula entra no jogo do Estúdio', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })

  // 1. A Aula 1: a oficina abre (o palco 3D em WebGL), a criança junta uma caixa e um cone e envia.
  await page.goto('/?curso=peca&aula=1')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /^Conhecer o Molda e fazer a peça\s*,\s*Faça a sua peça$/,
    }),
  ).toBeVisible()

  const triangulos = page.getByText(/^\d+ de 2000 triângulos$/)
  await expect(triangulos).toHaveText('0 de 2000 triângulos', { timeout: 60_000 })
  await expect(page.locator('[data-molda-block] canvas').first()).toBeVisible()
  await page.getByRole('button', { name: 'Expandir' }).click()
  // A contagem acompanha o SALVO (o autosave é adiado): cada leitura só vale depois de assentar.
  const lerTriangulos = async () => Number((await triangulos.textContent())?.split(' ')[0])
  await page.getByRole('button', { name: 'Caixa', exact: true }).click()
  await expect(triangulos).not.toHaveText('0 de 2000 triângulos')
  const soCaixa = await lerTriangulos()
  await page.getByRole('button', { name: 'Cone', exact: true }).click()
  await expect.poll(lerTriangulos, { timeout: 30_000 }).toBeGreaterThan(soCaixa)
  // E parou de mudar: duas leituras seguidas iguais.
  let anterior = -1
  await expect
    .poll(
      async () => {
        const agora = await lerTriangulos()
        const assentou = agora === anterior
        anterior = agora
        return assentou
      },
      { timeout: 30_000, intervals: [250] },
    )
    .toBe(true)
  const naTela = await lerTriangulos()
  await page.screenshot({ path: '.cache/art-slots-09.png' })
  await page.getByRole('button', { name: 'Reduzir' }).click()
  // O envio grava a oficina (`flush`), mede o GLB da vaga e só então manda o modelo.
  const envio = page.waitForResponse(
    (r) => r.url().includes('/molda-submission') && r.request().method() === 'POST',
    { timeout: 60_000 },
  )
  await page.getByRole('button', { name: 'Enviar meu modelo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  expect((await envio).ok()).toBe(true)
  await expect(page.getByText(/^Modelo enviado!/)).toBeVisible({ timeout: 30_000 })
  // O members guardou um modelo que o leitor estrito do Molda abre, com as duas peças.
  expect(await ensaio(page, 'entregaDoMolda')).toEqual({
    status: 'valid',
    name: 'minha-peca',
    meshes: 2,
    triangles: naTela,
    submitted: true,
  })

  // 2. A Aula 2: a peça chegou aos materiais do jogo como modelo 3D, em GLB.
  await page.goto('/?curso=peca&aula=2')
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('menuitem', { name: 'Modelos 3D' }).click()
  const materiais = page.getByRole('dialog')
  await expect(materiais.getByText('minha-peca.glb', { exact: true })).toBeVisible()
  await page.screenshot({ path: '.cache/art-slots-10.png' })
  await materiais.getByRole('button', { name: 'Fechar' }).click()
  await expect(materiais).toHaveCount(0)
  const pecaNoProjeto = async () =>
    (await ensaio(page, 'materiaisDoEstudio', 'aula-2')).find((a) => a.name === 'minha-peca')
  await expect.poll(async () => (await pecaNoProjeto())?.kind, { timeout: 30_000 }).toBe('model3d')
  const peca = await pecaNoProjeto()
  expect(peca).toMatchObject({
    source: 'lesson-art',
    originalFileName: 'minha-peca.glb',
    glb: { magic: 'glTF' },
  })
  // Duas formas simples: alguns KB, longe do teto da aula (600 KB).
  expect(peca?.glb?.bytes).toBeGreaterThan(1_000)
  expect(peca?.glb?.bytes).toBeLessThan(600 * 1024)
  // É o modelo da criança, não o foguete de exemplo do gabarito.
  const gabarito = (await (await page.request.get('/gabarito-peca.json')).json()) as {
    assets: { name: string; dataUrl: string }[]
  }
  const foguete = gabarito.assets.find((a) => a.name === 'minha-peca')?.dataUrl
  expect(foguete).toMatch(/^data:model\/gltf-binary;base64,/)
  expect(peca?.dataUrl).not.toBe(foguete)

  // 3. O projeto de entrada não cria a peça: o executor reprova o objetivo de execução.
  const objetivo = (texto: string) => page.getByRole('listitem').filter({ hasText: texto })
  const pecaCarregada = objetivo('No jogo, a peca aparece com a forma que você fez no Molda.')
  await page.getByRole('button', { name: 'Verificar projeto' }).click()
  // O "0 de 4" já aparece antes de verificar: quem diz que o executor respondeu é a lista.
  await expect(pecaCarregada).toHaveAttribute('data-state', 'failed', { timeout: 180_000 })
  await expect(page.getByText('0 de 4 cumpridos')).toBeVisible()

  // 4. Os blocos do gabarito (a peça criada acima da base, caindo nela com a gravidade), com os
  // materiais da criança. Numa página sem o Estúdio montado, para o salvamento dele não gravar por cima.
  await page.goto('/?curso=peca&aula=1')
  await expect(triangulos).toBeVisible({ timeout: 60_000 })
  await ensaio(page, 'blocosDoGabarito', 'aula-2')
  await page.goto('/?curso=peca&aula=2')
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await expect(
    page
      .locator('.blocklyEditableField')
      .filter({ hasText: /^peca$/ })
      .first(),
  ).toBeVisible()

  // 5. O executor de verdade roda o jogo: a peca nasce com o modelo minha-peca CARREGADO. E o
  // desafio extra passa com a peça da criança: a Caixa e o Cone lado a lado formam uma peça larga
  // e baixa, que parada em y 1 flutuava acima da base, fora do alcance do herói; com a gravidade
  // ela pousa na base e o herói encosta nela.
  await page.getByRole('button', { name: 'Verificar projeto' }).click()
  await expect(page.getByText('4 de 4 cumpridos')).toBeVisible({ timeout: 180_000 })
  // Com tudo cumprido, inclusive o extra (+35 XP), o cartão se recolhe: abre-se para ler a lista.
  await expect(page.getByText('+35 XP')).toBeVisible()
  await page.getByRole('button', { name: 'Objetivos do projeto 4 de 4 cumpridos' }).click()
  await expect(pecaCarregada).toHaveAttribute('data-state', 'passed')
  await expect(
    objetivo('Extra: quando o herói encosta na peça, a mensagem do canto muda.'),
  ).toHaveAttribute('data-state', 'passed')
  await page.screenshot({ path: '.cache/art-slots-11.png' })

  // 6. O envio leva o modelo da criança dentro do projeto.
  const envioDoProjeto = page.waitForRequest(
    (r) => r.url().includes('/studio-submission') && r.method() === 'POST',
    { timeout: 30_000 },
  )
  await page.getByRole('button', { name: 'Enviar meu projeto' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  const enviado = (await envioDoProjeto).postDataJSON() as {
    project: { assets: { name: string; kind: string; dataUrl: string }[] }
  }
  expect(enviado.project.assets.find((a) => a.name === 'minha-peca')).toMatchObject({
    kind: 'model3d',
    dataUrl: peca?.dataUrl,
  })
  await expect(page.getByText(/^Projeto enviado!/)).toBeVisible({ timeout: 30_000 })
  expect(errors).toEqual([])
})
