import { expect, test } from '@playwright/test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'

// A Faísca tem o quadro dos cinco lugares (teste próprio abaixo); as outras, o quadro livre.
for (const band of AGE_BANDS.filter((band) => band !== 'faisca'))
  test(`quadro livre: ${band}`, async ({ page }, info) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`/?faixa=${band}&shell=0`)
    // O Explorador começa pelo plano do jogo
    // (Começo, Acontece, Final, Do que preciso, O que eu quero fazer e Meus passos: 15 lugares).
    // O Construtor começa pelo projeto em A fazer/Fazendo/Feito, o mapa das fases, a ficha do
    // herói e "De onde veio" (14 lugares). O Inventor começa pelo projeto, as quatro partes e os
    // cartões Dúvida, Hipótese, Verifiquei e Fonte (9 lugares).
    const inicio =
      band === 'explorador' ? 15 : band === 'construtor' ? 14 : band === 'inventor' ? 9 : 0
    // Na primeira visita, o Explorador começa pelos três quadros da ideia.
    const novo =
      band === 'explorador'
        ? 'Pensar a minha ideia'
        : band === 'construtor' || band === 'inventor'
          ? 'Novo projeto'
          : 'Nova ideia'
    // A galeria comum junta a frase ao nome do cartão: só o botão grande da faixa é exato.
    await page
      .getByRole('button', { name: novo, exact: novo !== 'Nova ideia' })
      .first()
      .click()
    const saved = page.getByRole('status').filter({ hasText: 'Guardado na conta' })
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Ideia', exact: true }).click()
    const text = page.getByLabel('O que você está pensando?')
    await text.fill('Minha floresta')
    await expect(page.getByRole('button', { name: 'Desenhar', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Ideia', exact: true })).toBeDisabled()
    await expect(text).toHaveValue('Minha floresta')
    await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Refazer', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Desenhar', exact: true }).click()
    const canvas = page.locator('svg.pz-board__canvas')
    await canvas.scrollIntoViewIfNeeded()
    const rect = await canvas.boundingBox()
    if (!rect) throw Error('Quadro ausente')
    await page.mouse.move(rect.x + 200, rect.y + 200)
    await page.mouse.down()
    await page.mouse.move(rect.x + 300, rect.y + 260, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('[data-node-id]')).toHaveCount(inicio + 2)
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
    await page.getByRole('button', { name: 'Ver lista', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Minha floresta', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Minha floresta', exact: true }).click()
    await expect(page.getByText('Pedir uma ideia ao Zappy', { exact: true })).toHaveCount(
      band === 'explorador' ? 0 : 1,
    )
    await page.getByRole('button', { name: 'Ver quadro', exact: true }).click()
    await page.screenshot({ path: info.outputPath(`${band}-desktop.png`) })
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.screenshot({ path: info.outputPath(`${band}-tablet.png`) })
    expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)
    await page.reload()
    await page
      .getByRole('button', { name: band === 'explorador' ? /^Continuar / : /^Abrir quadro/ })
      .first()
      .click()
    await expect(page.locator('[data-node-id]')).toHaveCount(inicio + 2)
    await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
    await page.getByRole('button', { name: 'Versões', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Versões guardadas' })).toBeVisible()
  })

test('quadro da Faísca: figura, ação, balão, apagar e desfazer, história e galeria', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/?faixa=faisca&shell=0')
  await page.screenshot({ path: info.outputPath('faisca-galeria-vazia-1180.png') })
  await page.getByRole('button', { name: 'Nova ideia', exact: true }).first().click()
  const saved = page.getByRole('status').filter({ hasText: /^Guardado$/ })
  for (const name of ['Quem?', 'Onde?', 'Primeiro', 'Depois', 'No final'])
    await expect(page.getByRole('region', { name, exact: true })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-vazio-1180.png') })
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)

  await page.getByRole('button', { name: 'Pôr algo em Quem?' }).click()
  await page.screenshot({ path: info.outputPath('faisca-escolher-1180.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'Escolher figura' }).click()
  await page.screenshot({ path: info.outputPath('faisca-figuras-1180.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'sapo', exact: true }).click()
  await page.getByRole('button', { name: 'Pôr algo em Onde?' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Escolher figura' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'lagoa', exact: true }).click()
  await page.getByRole('button', { name: 'Pôr algo em Primeiro' }).click()
  await page.screenshot({ path: info.outputPath('faisca-escolher-passo-1180.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'O que faz' }).click()
  await expect(page.getByRole('dialog', { name: 'O que o sapo faz primeiro?' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-acoes-1180.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'Pular', exact: true }).click()
  await expect(page.getByText('O sapo pula', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Pôr algo em Depois' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'O que faz' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Ficar feliz', exact: true }).click()
  await page.getByRole('button', { name: /^Mudar o que você contou: O sapo fica feliz/ }).click()
  await page.screenshot({ path: info.outputPath('faisca-balao-1180.png') })
  await page.getByPlaceholder('Fale ou peça a um adulto').fill('Ele acha um peixe')
  await page.getByRole('button', { name: 'Pronto', exact: true }).click()
  await page.getByRole('button', { name: 'Pôr algo em No final' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Desenhar uma ideia', exact: true })
    .click()
  const pad = page.getByRole('img', { name: 'Folha para desenhar' })
  const box = await pad.boundingBox()
  if (!box) throw Error('Folha ausente')
  await page.mouse.move(box.x + 60, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + 300, box.y + 220, { steps: 12 })
  await page.mouse.move(box.x + 420, box.y + 90, { steps: 8 })
  await page.mouse.up()
  await page.screenshot({ path: info.outputPath('faisca-desenhar-1180.png') })
  await page.getByRole('button', { name: 'Pronto', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-1180.png') })
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)

  await page.getByRole('button', { name: 'Quem?: o sapo. Toque para mudar.' }).click()
  const bar = page.getByRole('toolbar', { name: 'O que fazer com o sapo' })
  await expect(bar).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-selecionado-1180.png') })
  await bar.getByRole('button', { name: 'Apagar' }).click()
  await expect(page.getByText('Apagou o sapo')).toBeVisible()
  await expect(page.getByText('Alguém pula', { exact: true })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-apagado-1180.png') })
  await page.locator('.pz-fx-toast').getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByText('O sapo pula', { exact: true })).toBeVisible()
  await expect(saved).toBeVisible()

  // Ver minha história: as páginas em ordem, com a figura e a frase.
  await page.getByRole('button', { name: 'Ver minha história' }).click()
  const story = page.getByRole('dialog')
  await expect(story.getByRole('list', { name: 'Página 1 de 4' })).toBeVisible()
  await story.getByRole('button', { name: 'Próximo' }).click()
  await expect(story.getByText('Primeiro: O sapo pula.')).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-historia-1180.png') })
  await page.keyboard.press('Escape')
  await expect(story).toHaveCount(0)

  // A ponte com o Estúdio: o palco pronto e os blocos.
  await page.getByRole('button', { name: 'Fazer no Estúdio' }).click()
  await expect(page.getByRole('img', { name: 'Bloco Pular, na gaveta Mover' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-ponte-1180.png') })
  await page.getByRole('button', { name: 'Agora não' }).click()

  await page.setViewportSize({ width: 820, height: 1180 })
  await page.screenshot({ path: info.outputPath('faisca-820.png'), fullPage: true })
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)

  await page.setViewportSize({ width: 1180, height: 820 })
  await page.reload()
  // Minhas ideias: o nome nasceu da história e os cinco pontinhos estão cheios.
  const ideia = page.locator('[data-pz-faisca-ideia]').first()
  await expect(ideia.getByText('O sapo na lagoa', { exact: true })).toBeVisible()
  await expect(ideia.getByRole('img', { name: '5 de 5 partes da história prontas' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-galeria-1180.png') })
  // O "⋯" do ladrilho tem só "Fazer uma cópia" e "Tirar daqui"; tirar tem Desfazer.
  const opcoes = 'Mais coisas para O sapo na lagoa'
  const mais = ideia.getByRole('button', { name: opcoes })
  await mais.click()
  const menu = ideia.getByRole('group', { name: opcoes })
  await expect(menu.getByRole('button')).toHaveText(['Fazer uma cópia', 'Tirar daqui'])
  await expect(menu.getByRole('button', { name: 'Fazer uma cópia' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(mais).toBeFocused()
  await expect(menu).toHaveCount(0)
  await mais.click()
  await page.screenshot({ path: info.outputPath('faisca-galeria-menu-1180.png') })
  await menu.getByRole('button', { name: 'Tirar daqui' }).click()
  await expect(page.locator('[data-pz-faisca-ideia]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('[data-pz-faisca-ideia]')).toHaveCount(1)
  // Saíram o Importar, o Procurar e o "Como o Pensa ajuda a criança" (são do adulto).
  await expect(page.getByRole('button', { name: /Importar|Procurar/ })).toHaveCount(0)
  // Começar de uma história: a janela com as quatro, também na tela pequena.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByRole('button', { name: 'Começar de uma história' }).click()
  await expect(page.getByRole('dialog').locator('.pz-fxg-modelo')).toHaveCount(4)
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('faisca-historias-320.png'), fullPage: true })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.screenshot({ path: info.outputPath('faisca-galeria-820.png'), fullPage: true })
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByText('O sapo pula', { exact: true })).toBeVisible()
  await expect(page.getByText('Ele acha um peixe', { exact: true })).toBeVisible()
  // O quadro livre do mesmo documento, pelo menu do adulto: os cinco lugares e as cinco coisas.
  await page.getByRole('button', { name: 'Mais coisas, para um adulto' }).click()
  await page.getByRole('menuitem', { name: 'Abrir o quadro livre' }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(10)
  await page.getByRole('button', { name: 'Voltar ao quadro da história' }).click()
  await expect(page.getByRole('region', { name: 'No final', exact: true })).toBeVisible()
})

test('quadro da Faísca: "Meus desenhos" põe o desenho do Pinta e a galeria marca o que falta', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/?faixa=faisca&shell=0')
  await page.getByRole('button', { name: 'Nova ideia', exact: true }).first().click()
  const saved = page.getByRole('status').filter({ hasText: /^Guardado$/ })
  await page.getByRole('button', { name: 'Pôr algo em Quem?' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Do Pinta' }).click()
  const mine = page.getByRole('dialog').getByRole('region', { name: 'Meus desenhos' })
  await expect(mine.getByRole('button', { name: 'Meu barco' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-meus-desenhos-1180.png') })
  await mine.getByRole('button', { name: 'Sol sorridente' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const quem = page.getByRole('region', { name: 'Quem?', exact: true })
  await expect(quem.locator('img.pz-fx-art__pinta')).toBeVisible()
  await page.getByRole('button', { name: 'Pôr algo em Primeiro' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'O que faz' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pular', exact: true }).click()
  await expect(page.getByText('O desenho pula', { exact: true })).toBeVisible()
  await expect(saved).toBeVisible()
  await page.screenshot({ path: info.outputPath('faisca-desenho-1180.png') })

  await page.setViewportSize({ width: 820, height: 1180 })
  expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)
  await page.reload()
  // A galeria lê o resumo salvo: dois lugares cheios, três marcas vazias.
  const ideia = page.locator('[data-pz-faisca-ideia]').first()
  const marks = ideia.getByRole('img', { name: '2 de 5 partes da história prontas' })
  await expect(marks).toBeVisible()
  await expect(marks.locator('.pz-fxg-ponto.is-cheio')).toHaveCount(2)
  await page.screenshot({ path: info.outputPath('faisca-galeria-marcas-820.png'), fullPage: true })
})

test('quadro completo: grupos, referências, imagem privada, versões e cópia recuperável', async ({
  page,
}) => {
  await page.goto('/?faixa=visionario&shell=0')
  const saved = page.getByRole('status').filter({ hasText: 'Guardado na conta' })
  await page.getByRole('button', { name: 'Nova ideia' }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Ideia', exact: true }).click()
  await page.getByLabel('O que você está pensando?').fill('Minha floresta')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
  await page.getByRole('button', { name: 'Novo grupo', exact: true }).click()
  await page.getByLabel('O que você está pensando?').fill('Seres vivos')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Minha floresta', exact: true }).click()
  await page.getByText('Mover e organizar', { exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Grupo', exact: true })
    .selectOption({ label: 'Seres vivos' })
  await expect(saved).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Tipo de registro', exact: true })
    .selectOption('decision')
  await page.getByLabel('Etiquetas, separadas por vírgula').fill('natureza, escolha')
  await page.getByLabel('Referência (https://)').fill('https://example.org/referencia')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByText('Ligar a outra ideia', { exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Ideia', exact: true })
    .selectOption({ label: 'Seres vivos' })
  await page.getByLabel('O que liga as duas?').fill('Faz parte de')
  await page.getByRole('button', { name: 'Ligar ideias', exact: true }).click()
  await expect(saved).toBeVisible()
  await expect(page.locator('.pz-board__link')).toHaveCount(1)
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 32
    canvas.getContext('2d')!.fillRect(0, 0, 32, 32)
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  await page.locator('input[type=file][accept^="image/"]').setInputFiles({
    name: 'desenho.png',
    mimeType: 'image/png',
    buffer: Buffer.from(encoded, 'base64'),
  })
  await expect(page.locator('svg image')).toHaveCount(1)
  await expect(saved).toBeVisible()
  await page.getByLabel('Descrição da imagem').fill('Minha imagem de referência')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar quadro', exact: true }).click(),
  ])
  const downloaded = await download.path()
  if (!downloaded) throw Error('Cópia ausente')
  await page.getByRole('button', { name: 'Versões', exact: true }).click()
  await page.getByRole('button', { name: 'Versão 1', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Voltar a esta versão', exact: true }),
  ).toBeVisible()
  await expect(page.locator('[data-node-id]')).toHaveCount(3)
  await page.getByRole('button', { name: 'Voltar a esta versão', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(0)
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Voltar aos quadros', exact: true }).click()
  await page.locator('input[type=file][accept="application/json,.json"]').setInputFiles(downloaded)
  await expect(page.locator('[data-node-id]')).toHaveCount(3)
  await expect(saved).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir quadro', exact: true }).first().click()
  await expect(page.locator('svg image')).toHaveCount(1)
  await expect(page.locator('.pz-board__link')).toHaveCount(1)
})

test('o limite de registros cabe no quadro e retoma sem perder ideias', async ({ page }) => {
  await page.goto('/?faixa=visionario&shell=0')
  await page.getByRole('button', { name: 'Nova ideia' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Guardado na conta' })).toBeVisible()
  for (let i = 0; i < 100; i++)
    await page.getByRole('button', { name: 'Ideia', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(100)
  await expect(page.getByRole('status').filter({ hasText: 'Guardado na conta' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir quadro', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(100)
})

test.describe('Faísca no celular', () => {
  test.use({ hasTouch: true })
  test('Sumir e Aparecer chegam ao Estúdio sem cortes na história', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/?faixa=faisca&shell=0')
    const dialog = page.getByRole('dialog')
    const checkDialog = async () => {
      await expect(dialog).toBeVisible()
      const cortes = await dialog.evaluate((el) =>
        [el, ...el.querySelectorAll('h2, button, .pz-fx-dot, .pz-fx-bridge__caption')]
          .filter((item) => item.scrollWidth > item.clientWidth + 1)
          .map((item) => item.className),
      )
      expect(cortes).toEqual([])
    }
    const choose = async (name: string) => {
      await checkDialog()
      await dialog.getByRole('button', { name, exact: true }).tap()
    }
    await page.getByRole('button', { name: 'Nova ideia', exact: true }).first().tap()
    await page.getByRole('button', { name: 'Pôr algo em Quem?' }).tap()
    await choose('Escolher figura')
    await choose('sapo')
    await page.getByRole('button', { name: 'Pôr algo em Onde?' }).tap()
    await choose('Escolher figura')
    await choose('lagoa')
    for (const [step, action] of [
      ['Primeiro', 'Sumir'],
      ['Depois', 'Aparecer'],
      ['No final', 'Aparecer'],
    ] as const) {
      await page.getByRole('button', { name: `Pôr algo em ${step}` }).tap()
      await checkDialog()
      await dialog.getByRole('button', { name: 'O que faz' }).tap()
      await choose(action)
    }
    await page.getByRole('button', { name: 'Ver minha história' }).tap()
    for (const verb of ['some', 'aparece', 'aparece']) {
      await choose('Próximo')
      await expect(dialog.getByText(`O sapo ${verb}.`)).toBeVisible()
    }
    await choose('Contar de novo')
    await choose('Voltar ao quadro')
    await page.getByRole('button', { name: 'Fazer no Estúdio' }).tap()
    await checkDialog()
    await expect(dialog.getByRole('img', { name: 'Bloco Aparecer, na gaveta Jeito' })).toHaveCount(
      2,
    )
    await expect(dialog.getByRole('img', { name: 'Bloco Sumir, na gaveta Jeito' })).toHaveCount(1)
  })
})
