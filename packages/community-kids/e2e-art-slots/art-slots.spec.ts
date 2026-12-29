import { resolve } from 'node:path'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { createPinnedThreeModuleResolver } from '../../studio-runtime/runtime/check-javascript-modules.mjs'
import runtime from '../../studio-runtime/runtime/package.json' with { type: 'json' }
import type { AtalhosDoEnsaio } from './fixtures/client'

// A confirmação ocupa o lugar do editor. O aviso permanente continua no editor oculto.
async function conferirEnvioDoProjeto(page: Page) {
  const painel = page.getByRole('region', { name: 'Projeto enviado!', exact: true })
  await expect(painel.getByRole('heading', { name: 'Projeto enviado!', exact: true })).toBeVisible({
    timeout: 30_000,
  })
  await painel.getByRole('button', { name: 'Voltar ao editor' }).click()
  await expect(painel).toHaveCount(0)
  await expect(page.getByText(/^Projeto enviado!/)).toBeVisible({ timeout: 30_000 })
}

async function abrirOPinta(page: Page) {
  await expect(page.getByRole('button', { name: 'Enviar meu desenho' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(page.getByRole('button', { name: 'Entendi!' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Expandir' }).click()
  await expect(page.getByRole('img', { name: 'Área de desenho' })).toBeVisible()
}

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
  await abrirOPinta(page)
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
  await page.getByRole('button', { name: 'Imagens', exact: true }).click()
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
  await page.getByRole('button', { name: 'Mostrar o jogo', exact: true }).click()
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
  await conferirEnvioDoProjeto(page)
  await page.screenshot({ path: '.cache/art-slots-05.png' })

  // 6. Redesenhar: um dente a mais, Enviar de novo, e o jogo traz a chave nova ao abrir a aula.
  await page.getByRole('button', { name: 'Anterior' }).click()
  // O editor também tem um título acessível com o nome do arquivo. Aguarde o da parte da aula.
  const tituloDoDesenho = page.getByRole('heading', { level: 1, name: 'Desenhe a sua chave' })
  await expect(tituloDoDesenho).toBeVisible()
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
  await expect(tituloDoDesenho).toBeVisible()
  await proxima.click()
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('button', { name: 'Imagens', exact: true }).click()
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
  await page.getByRole('button', { name: 'Mostrar o jogo', exact: true }).click()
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
  const falha = page.getByRole('region', { name: 'Não foi possível enviar o projeto', exact: true })
  await expect(falha.getByRole('button', { name: 'Tentar de novo' })).toBeVisible({
    timeout: 30_000,
  })
  await falha.getByRole('button', { name: 'Voltar ao editor' }).click()
  await expect(page.getByText(/^Não foi possível enviar o projeto\./)).toBeVisible({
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
  await conferirEnvioDoProjeto(page)
  await expect(page.getByText(/^Não foi possível enviar o projeto\./)).toHaveCount(0)

  // 6. Recomeçar: o projeto inicial volta, e o desenho da vaga continua nos materiais.
  await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  const recomecar = page.getByRole('dialog').filter({ hasText: 'Recomeçar do projeto inicial?' })
  await recomecar.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  await expect(recomecar).toHaveCount(0)
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('button', { name: 'Imagens', exact: true }).click()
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
  await confirmar.getByRole('button', { name: 'Agora não' }).click()
  expect(errors).toEqual([])
})

// O extra do Construtor "Minha primeira peça": a peça nasce na oficina 3D de verdade (Aula 1, o
// bloco de Molda) e chega ao jogo do Estúdio da Aula 2 como modelo 3D, convertido em GLB no
// navegador pelo exportador do Molda para o Estúdio (o worker de verdade).
test('a peça do Molda da aula entra no jogo do Estúdio', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })

  // A prévia e o verificador precisam da mesma versão do Three, mesmo sem acesso ao CDN.
  const three = await createPinnedThreeModuleResolver(
    resolve(import.meta.dirname, '../../studio/node_modules/three'),
    runtime.dependencies.three,
  )
  await page.route('https://esm.sh/three@**', async (route) => {
    const module = await three(new URL(route.request().url()))
    if (!module) return route.abort()
    await route.fulfill({
      body: module.bytes,
      contentType: module.type,
      headers: { 'access-control-allow-origin': '*' },
    })
  })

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
  await page.getByRole('button', { name: 'Mais formas', exact: true }).click()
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
  await page.getByRole('button', { name: 'Modelos 3D', exact: true }).click()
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
  await expect(pecaCarregada).toHaveAttribute('data-estado', 'quase', { timeout: 180_000 })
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
  await expect(pecaCarregada).toHaveAttribute('data-estado', 'feito')
  await expect(
    objetivo('Extra: quando o herói encosta na peça, a mensagem do canto muda.'),
  ).toHaveAttribute('data-estado', 'feito')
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
  await conferirEnvioDoProjeto(page)
  expect(errors).toEqual([])
})

// ── O extra do Construtor "O Jogo do Meu Jeito" (reescrito em 29/11/2026) ─────────────────────
// A nave nasce no Pinta da Aula 2 (pixel art, quadro 32 × 32, dois quadros na animação `voando`),
// a Aula 3 continua o mesmo desenho pela cadeia `meu-jeito-nave` e preenche a vaga `minha-nave`,
// e o Estúdio da Aula 6 recebe a nave como folha de quadros (vaga em `add`) e a anima no jogo.

/** O jogo pronto da parte de abertura: uma entrada de verdade no jogo conta a participação. */
async function jogarOJogoPronto(page: Page) {
  const proxima = page.getByRole('button', { name: 'Próxima parte' })
  await page.frameLocator('iframe').first().locator('canvas').first().click()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await expect(proxima).toBeEnabled({ timeout: 30_000 })
  await proxima.click()
}

/**
 * A experiência da aula ("O Zappy te mostra o que testar"): segue o gesto em destaque, o que a fala
 * do Zappy pede, até as descobertas liberarem a próxima parte.
 */
async function fazerAsDescobertas(page: Page) {
  const proxima = page.getByRole('button', { name: 'Próxima parte' })
  const gesto = page.locator('[data-tom="gesto"]')
  await expect(page.getByText(/^0 de \d+ descobertas$/)).toBeVisible({ timeout: 30_000 })
  for (let i = 0; i < 20 && !(await proxima.isEnabled()); i++) {
    if (await gesto.count()) await gesto.first().click()
    await page.waitForTimeout(400)
  }
  await expect(page.getByText(/^(\d+) de \1 descobertas$/)).toBeVisible()
  await expect(proxima).toBeEnabled({ timeout: 30_000 })
  await proxima.click()
}

/** Quantos pixels de um quadro (as camadas juntas, como o resumo do ensaio as traz) têm tinta. */
const pintados = (quadro: string | undefined) =>
  (quadro ?? '').split(/[|,]/).filter((v) => v !== '' && v !== '0').length

test('a nave desenhada no Pinta da aula entra animada no jogo', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  const enviarODesenho = async () => {
    const envio = page.waitForResponse(
      (r) => r.url().includes('/pinta-document-delivery') && r.request().method() === 'POST',
      { timeout: 30_000 },
    )
    await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
    expect((await envio).ok()).toBe(true)
    await expect(page.getByText(/^Desenho enviado!/)).toBeVisible({ timeout: 30_000 })
  }

  // 1. A Aula 2: o jogo pronto, a grade de pixels e a nave desenhada a Lápis no quadro 1.
  await page.goto('/?curso=jeito&aula=02')
  await jogarOJogoPronto(page)
  await fazerAsDescobertas(page)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Confira e envie a nave' }),
  ).toBeVisible()
  await abrirOPinta(page)
  await expect(page.getByRole('button', { name: 'voando: quadro 2' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'voando: quadro 1' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Lápis', exact: true }).click()
  await arrastar(page, [0.3, 0.2], [0.5, 0.8])
  await arrastar(page, [0.5, 0.8], [0.7, 0.2])
  await page.screenshot({ path: '.cache/art-slots-12.png' })
  await page.getByRole('button', { name: 'Reduzir' }).click()
  await enviarODesenho()
  const aula2 = await ensaio(page, 'entregaDoPinta', 'aula-02')
  expect(aula2).toMatchObject({ name: 'minha-nave', kind: 'pixel-sprite', frameWidth: 32 })
  expect(aula2?.animations.map((a) => [a.name, a.frames.length])).toEqual([['voando', 2]])
  const [quadro1, quadro2] = aula2?.animations[0]?.frames ?? []
  expect(pintados(quadro1)).toBeGreaterThan(10)
  expect(pintados(quadro2)).toBe(0)

  // 2. A Aula 3: o Pinta continua a nave da Aula 2 (a cadeia), e a criança desenha o quadro 2.
  await page.goto('/?curso=jeito&aula=03')
  await jogarOJogoPronto(page)
  await fazerAsDescobertas(page)
  await expect(page.getByRole('heading', { level: 1, name: 'O ritmo do motor' })).toBeVisible()
  await abrirOPinta(page)
  await page.getByRole('button', { name: 'voando: quadro 2' }).click()
  await expect(page.getByRole('button', { name: 'voando: quadro 2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Lápis', exact: true }).click()
  await arrastar(page, [0.2, 0.6], [0.8, 0.6])
  await page.screenshot({ path: '.cache/art-slots-13.png' })
  await page.getByRole('button', { name: 'Reduzir' }).click()
  await enviarODesenho()
  const aula3 = await ensaio(page, 'entregaDoPinta', 'aula-03')
  expect(aula3?.animations.map((a) => [a.name, a.frames.length])).toEqual([['voando', 2]])
  const [fogo1, fogo2] = aula3?.animations[0]?.frames ?? []
  // O quadro 1 é o da Aula 2, pixel a pixel (a criança não mexeu nele nesta aula): a cadeia trouxe.
  expect(fogo1).toBe(quadro1)
  expect(pintados(fogo2)).toBeGreaterThan(10)
  expect(fogo2).not.toBe(fogo1)

  // 3. A Aula 6: a nave chega aos materiais do jogo como folha de dois quadros, com a animação.
  await page.goto('/?curso=jeito&aula=06')
  await jogarOJogoPronto(page)
  await fazerAsDescobertas(page)
  await expect(page.getByRole('heading', { level: 1, name: 'A nave animada' })).toBeVisible()
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await page.getByRole('button', { name: 'Imagens', exact: true }).click()
  const materiais = page.getByRole('dialog')
  await expect(materiais.getByText('Seu desenho da aula')).toBeVisible()
  await expect(materiais.getByText('minha-nave', { exact: true })).toBeVisible()
  await page.screenshot({ path: '.cache/art-slots-14.png' })
  await materiais.getByRole('button', { name: 'Fechar' }).click()
  await expect(materiais).toHaveCount(0)
  const naveNoProjeto = async () =>
    (await ensaio(page, 'materiaisDoEstudio', 'aula-06')).find((a) => a.name === 'minha-nave')
  await expect.poll(async () => (await naveNoProjeto())?.kind, { timeout: 30_000 }).toBe('image')
  const nave = await naveNoProjeto()
  expect(nave).toMatchObject({
    source: 'lesson-art',
    width: 64,
    height: 32,
    sprite: {
      frameW: 32,
      frameH: 32,
      animations: [{ name: 'voando', from: 0, to: 1, fps: 8, loop: true }],
    },
  })
  expect(nave?.dataUrl).toMatch(/^data:image\//)

  // 4. O projeto de entrada ainda cria a nave com a imagem do jogo, sem folha nem animação: o
  // executor reprova a nave animada, e os objetivos de blocos reprovam a troca, a folha e a animação.
  const objetivo = (texto: string) => page.getByRole('listitem').filter({ hasText: texto })
  const OBJETIVOS_DA_NAVE = [
    'Crie a nave com a imagem minha-nave, do mesmo tamanho: 56 por 64.',
    'Conserve a área de colisão de 75% da nave.',
    'Carregue a folha folhaNave da imagem minha-nave, com quadros de 32 por 32.',
    'Depois de carregar a folha, anime a nave com folhaNave, do quadro 0 ao 1 (ou mais).',
    'No jogo, a nave anima com a folha do seu desenho e conserva a caixa de 75%.',
    'O desenho da nave chega ao jogo com os dois quadros.',
  ]
  const [usaANave, caixa, folha, anima, naveAnimada, doisQuadros] = OBJETIVOS_DA_NAVE.map(
    objetivo,
  ) as [Locator, Locator, Locator, Locator, Locator, Locator]
  await page.getByRole('button', { name: 'Verificar projeto' }).click()
  // O "0 de 10" já aparece antes de verificar: quem diz que o executor respondeu é a lista.
  await expect(naveAnimada).toHaveAttribute('data-estado', 'quase', { timeout: 180_000 })
  for (const item of [usaANave, folha, anima, doisQuadros])
    await expect(item).toHaveAttribute('data-estado', 'quase')
  // A caixa de 75% já vem do jogo base, e o resto do jogo (abertura, borda, laser e pedra) roda.
  await expect(caixa).toHaveAttribute('data-estado', 'feito')
  await expect(page.getByText('5 de 10 cumpridos')).toBeVisible()

  // 5. Os blocos do gabarito com os materiais da criança, numa página sem o Estúdio montado.
  await page.goto('/?curso=jeito&aula=03')
  await expect(page.getByRole('heading', { level: 1, name: 'O ritmo do motor' })).toBeVisible({
    timeout: 30_000,
  })
  await ensaio(page, 'blocosDoGabarito', 'aula-06')
  await page.goto('/?curso=jeito&aula=06')
  await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Verificar projeto' }).click()
  await expect(page.getByText('10 de 10 cumpridos')).toBeVisible({ timeout: 180_000 })
  // Com tudo cumprido, o cartão se recolhe: abre-se para ler a lista.
  await page.getByRole('button', { name: 'Objetivos do projeto 10 de 10 cumpridos' }).click()
  for (const item of [usaANave, caixa, folha, anima, naveAnimada, doisQuadros])
    await expect(item).toHaveAttribute('data-estado', 'feito')
  await page.screenshot({ path: '.cache/art-slots-15.png' })

  // 6. O envio leva a folha da criança (a mesma da vaga) dentro do projeto.
  const envioDoProjeto = page.waitForRequest(
    (r) => r.url().includes('/studio-submission') && r.method() === 'POST',
    { timeout: 30_000 },
  )
  await page.getByRole('button', { name: 'Enviar meu projeto' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
  const enviado = (await envioDoProjeto).postDataJSON() as {
    project: { assets: { name: string; kind: string; dataUrl: string; sprite?: unknown }[] }
  }
  expect(enviado.project.assets.find((a) => a.name === 'minha-nave')).toMatchObject({
    kind: 'image',
    dataUrl: nave?.dataUrl,
    sprite: nave?.sprite,
  })
  await conferirEnvioDoProjeto(page)
  expect(errors).toEqual([])
})
