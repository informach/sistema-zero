import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import type { ProjectAsset } from '../src/core/projectAssets'
import { cenaActorPoseArt } from '../src/official-extensions/cena-viva/assetPicture'
import {
  CENA_VIVA_FAISCA_HINT,
  CENA_VIVA_HOLD_HINT,
} from '../src/official-extensions/cena-viva/stageHint'
import { buildInputBridgeRuntime } from '../src/preview/inputBridge'

function runtimeFaisca() {
  return execFileSync(
    'bun',
    [
      '--no-env-file',
      '-e',
      'import { cenaVivaRuntime } from "./src/official-extensions/cena-viva/runtime"; process.stdout.write(cenaVivaRuntime)',
    ],
    { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8' },
  )
}

/** "Onde vai ser o seu jogo?" já abre no palco; no Explorador a criança ainda confere o nome. */
async function comecarNoPalco(page: Page, band: 'faisca' | 'explorador'): Promise<void> {
  const onde = page.getByRole('dialog', { name: 'Onde vai ser o seu jogo?' })
  await expect(onde.getByRole('button', { name: /^No palco/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  if (band === 'faisca') return onde.getByRole('button', { name: 'Começar', exact: true }).click()
  await onde.getByRole('button', { name: 'Continuar', exact: true }).click()
  await page.getByRole('button', { name: 'Criar e abrir' }).click()
}

for (const [band, start] of [
  ['faisca', /^Criar um jogo/],
  ['explorador', /^Começar do zero/],
] as const) {
  test(`${band}: mantém a faixa ao reabrir o palco e voltar à galeria`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(`/?faixa=${band}`)
    const create = page.getByRole('button', { name: start })
    await create.click()
    await comecarNoPalco(page, band)
    const back = page.locator('[title="Voltar à lista de projetos"]')
    await back.waitFor()
    expect(new URL(page.url()).searchParams.get('faixa')).toBe(band)
    await page.reload()
    await back.click()
    await expect(create).toBeVisible({ timeout: 15_000 })
    expect(new URL(page.url()).searchParams.get('faixa')).toBe(band)
  })
}

test('a escolha do palco e da mesa mostra o que está escolhido', async ({ page }) => {
  await page.goto('/?faixa=faisca')
  await page.getByRole('button', { name: /^Criar um jogo/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Onde vai ser o seu jogo?' })
  for (const name of [/^No palco/, /^Na mesa 3D/]) {
    const choice = dialog.getByRole('button', { name })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(choice).toHaveCSS('background-color', 'rgb(238, 243, 255)')
  }
})

test('Trocar pose mantém a tinta perto da borda nas duas opções de um desenho do Pinta', async ({
  page,
}) => {
  // O desenho fica embaixo do antigo selo "2" depois de girar. Testamos a tinta
  // renderizada pelo navegador, pois o SVG carregava e o <image> existia mesmo assim.
  const drawing: ProjectAsset = {
    id: 'cereja',
    source: 'library',
    name: 'cereja',
    kind: 'image',
    width: 128,
    height: 128,
    dataUrl:
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><circle cx="117" cy="90" r="9" fill="red"/></svg>',
      ),
    sprite: {
      frameW: 128,
      frameH: 128,
      animations: [{ name: 'parado', from: 0, to: 0, fps: 8, loop: true }],
    },
  }
  for (const pose of [1, 2] as const) {
    const src = cenaActorPoseArt(drawing.name, pose, [drawing])
    await page.setContent(`<img alt="opção ${pose}" src="${src}">`)
    // O Firefox pode terminar de decodificar o SVG externo antes da figura de dentro.
    const red = () =>
      page.locator('img').evaluate((img: HTMLImageElement) => {
        const ctx = document.createElement('canvas').getContext('2d')!
        ctx.drawImage(img, 0, 0)
        const rgba = ctx.getImageData(0, 0, 48, 48).data
        let ink = 0
        for (let i = 0; i < rgba.length; i += 4) {
          if ((rgba[i] ?? 0) > 200 && (rgba[i + 1] ?? 255) < 80 && (rgba[i + 3] ?? 0) > 100) ink++
        }
        return ink
      })
    await expect.poll(red, { message: `tinta na opção ${pose}` }).toBeGreaterThan(8)
  }
})

// O quadro do jogo pode ser bem menor que a tela do Estúdio. Exercita o motor entregue à
// prévia com a largura do próprio quadro, inclusive ao redimensionar uma partida aberta.
test('Faísca mantém as três estrelas à vista e limpa a festa ao voltar ao começo', async ({
  page,
}) => {
  const runtime = runtimeFaisca()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addScriptTag({ content: `${CENA_VIVA_FAISCA_HINT}\n${runtime}` })
  await page.addScriptTag({
    content: `SZCenaViva.cena({
    palco:"2d", inicio:"pronta:lagoa",
    elenco:[{quem:"pronta:sapo",coluna:1,linha:2}],
    roteiros:[{quando:"comecar",quem:"pronta:sapo",com:[],fazer:function(eu){eu.estrela();eu.fim()}}]
  });`,
  })
  const party = page.locator('[data-sz-cena-festa]')
  await expect(party).toBeVisible()
  await expect(page.locator('[data-sz-cena-voo]')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.getByRole('button', { name: 'Voltar ao começo' }).click()
  await expect(party).toHaveCount(0)
  const score = page.getByRole('img', { name: 'Placar: 0 de 3 estrelas' })
  await expect(score.locator('svg')).toHaveCount(3)
  for (const width of [320, 360, 440, 820]) {
    await page.setViewportSize({ width, height: 500 })
    await expect(score.locator('svg').last()).toBeInViewport({ ratio: 1 })
    const buttons = await page
      .getByRole('button')
      .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().width))
    expect(buttons).toHaveLength(3)
    expect(Math.min(...buttons)).toBeGreaterThanOrEqual(44)
  }
})

// O navegador sintetiza o áudio de cada bloco, sem depender de placa de som no CI.
// A energia mede a onda resultante, inclusive quando a API existe mas o efeito sai mudo.
for (const comando of ['som("palma")', 'som("sino")', 'som("bicho")', 'nota("do")']) {
  test(`Faísca produz áudio ao tocar em Rodar com ${comando}`, async ({ page }) => {
    await page.addScriptTag({
      content: `
        const render = new OfflineAudioContext(1, 19200, 48000)
        window.AudioContext = function () {
          // O relógio offline só roda depois de o bloco agendar suas fontes.
          render.resume = async () => {}
          return render
        }
        window.medirSom = async () => {
          const buffer = await render.startRendering()
          const samples = buffer.getChannelData(0)
          return Math.sqrt(samples.reduce((s, x) => s + x*x, 0) / samples.length)
        }
        ${CENA_VIVA_HOLD_HINT}
        ${CENA_VIVA_FAISCA_HINT}
        ${runtimeFaisca()}
        SZCenaViva.cena({
          palco:"2d", inicio:"pronta:lagoa",
          elenco:[{quem:"pronta:sapo",coluna:1,linha:2}],
          roteiros:[{quando:"comecar",quem:"pronta:sapo",com:[],fazer:function(eu){
            eu.${comando}; eu.andar('direita', 1)
          }}]
        });`,
    })
    await page.getByRole('button', { name: 'Rodar' }).click()
    // A caminhada marca o fim do bloco sem produzir outro som.
    await page.waitForFunction('SZCenaViva.estado().personagens[0].coluna === 2')
    const rms = await page.evaluate<number>('window.medirSom()')
    expect(rms).toBeGreaterThan(0.015)
    expect(rms).toBeLessThan(0.1)
  })
}

test('na mesma casa, tocar na moita revela o bichinho e só o próximo toque conta o ponto', async ({
  page,
}) => {
  await page.addScriptTag({
    content: `
      ${CENA_VIVA_FAISCA_HINT}
      const tile = document.createElement('canvas')
      tile.width = tile.height = 64
      const paint = tile.getContext('2d')
      function figura(cor) {
        paint.fillStyle = cor
        paint.fillRect(0,0,64,64)
        return tile.toDataURL()
      }
      window.__SZGAME_ASSETS = { bichinho: figura('red'), moita: figura('lime') };
      ${runtimeFaisca()}
      SZCenaViva.cena({
        palco:"2d", inicio:"pronta:praia", escolhido:"bichinho",
        elenco:[{quem:"bichinho",coluna:1,linha:2},{quem:"moita",coluna:1,linha:2}],
        roteiros:[
          {quando:"tocar",quem:"bichinho",com:[],fazer:function(eu){ eu.estrela() }},
          {quando:"tocar",quem:"moita",com:[],fazer:function(eu){ eu.mostrar("sumir") }}
        ]
      });`,
  })
  const canvas = page.locator('canvas#tela')
  const center = () =>
    canvas.evaluate((node: HTMLCanvasElement) =>
      Array.from(node.getContext('2d')!.getImageData(295, 375, 1, 1).data),
    )
  await expect.poll(center).toEqual([0, 255, 0, 255])
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('O palco não abriu')
  const touch = () =>
    canvas.click({ position: { x: bounds.width / 4, y: (bounds.height * 5) / 8 } })
  await touch()
  await expect.poll(center).toEqual([255, 0, 0, 255])
  const stars = () => page.evaluate('SZCenaViva.estado().estrelas')
  expect(await stars()).toBe(0)
  await touch()
  await expect.poll(stars).toBe(1)
})

test('Ao tocar em 2D esconde a imagem, ignora o lugar vazio e faz reaparecer na mesma casa', async ({
  page,
}) => {
  await page.addScriptTag({
    content: `
      ${CENA_VIVA_FAISCA_HINT}
      const tile = document.createElement('canvas')
      const paint = tile.getContext('2d')
      paint.fillStyle = '#ff00ff'
      paint.fillRect(0,0,tile.width,tile.height)
      window.__SZGAME_ASSETS = { flor: tile.toDataURL() };
      ${runtimeFaisca()}
      SZCenaViva.cena({
        palco:"2d", inicio:"pronta:praia",
        elenco:[{quem:"flor",coluna:1,linha:2}],
        roteiros:[{quando:"tocar",quem:"flor",com:[],fazer:function(eu){
          eu.mostrar("sumir"); eu.estrela(); eu.esperar(3); eu.mostrar("aparecer")
        }}]
      });`,
  })
  const canvas = page.locator('canvas#tela')
  const hasFlower = () =>
    canvas.evaluate((node: HTMLCanvasElement) => {
      const pixel = node.getContext('2d')?.getImageData(295, 375, 1, 1).data
      return pixel?.[0] === 255 && pixel[1] === 0 && pixel[2] === 255
    })
  await expect.poll(hasFlower).toBe(true)
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('O palco 2D não abriu')
  const click = () =>
    canvas.click({ position: { x: bounds.width / 4, y: (bounds.height * 5) / 8 } })
  await click()
  await expect.poll(hasFlower).toBe(false)
  await click()
  await expect.poll(hasFlower).toBe(true)
  expect(await page.evaluate('SZCenaViva.estado().estrelas')).toBe(1)
})

test('as duas poses de um desenho único aparecem em sequência e a primeira volta sem inclinação', async ({
  page,
}) => {
  await page.addScriptTag({
    content: `
      ${CENA_VIVA_FAISCA_HINT}
      ${CENA_VIVA_HOLD_HINT}
      const tile = document.createElement('canvas')
      tile.getContext('2d').fillRect(0, 0, 300, 150)
      window.__SZGAME_ASSETS = { estrela: tile.toDataURL() }
      window.poses = []
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function(img, ...args) {
        if (img.src === window.__SZGAME_ASSETS.estrela) {
          const m = this.getTransform()
          const angle = Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI)
          if (window.poses.at(-1) !== angle) window.poses.push(angle)
        }
        return draw.call(this, img, ...args)
      }
      ;
      ${runtimeFaisca()}
      SZCenaViva.cena({
        palco:"2d", inicio:"pronta:lagoa",
        elenco:[{quem:"estrela",coluna:1,linha:2}],
        roteiros:[{quando:"comecar",quem:"estrela",com:[],fazer:function(eu){
          eu.desenho(2); eu.desenho(1)
        }}]
      })`,
  })
  await page.waitForFunction('window.poses.length > 0')
  await page.getByRole('button', { name: 'Rodar' }).click()
  await expect.poll(() => page.evaluate('window.poses')).toEqual([0, 24, 0])
})

test.describe('Cena Viva no Explorador', () => {
  test.use({ hasTouch: true, viewport: { width: 1366, height: 840 } })
  test('o toque encaixa Sumir no personagem escolhido e revela quem está atrás', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    page.setDefaultTimeout(60_000)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const drawer = (name: string) => page.getByRole('treeitem', { name, exact: true })
    const add = async (category: string, label: RegExp) => {
      await drawer(category).tap()
      await page
        .locator('.blocklyFlyout g.blocklyDraggable:visible')
        .filter({ hasText: label })
        .first()
        .tap({ position: { x: 36, y: 32 } })
      await expect(page.locator('svg.blocklySvg .blocklyBlockCanvas').first()).toContainText(label)
    }
    await page.goto('/?faixa=explorador')
    await page.getByRole('button', { name: /^Começar do zero/ }).tap()
    await comecarNoPalco(page, 'explorador')
    await button('Pôr um personagem').waitFor()
    // As gavetas direto na coluna, sem a linha Cena Viva, e sem a barra de baixo (24/12/2026).
    await expect(page.locator('.blocklyToolbox').getByRole('treeitem')).toHaveText([
      'Quando',
      'Mover',
      'Jeito',
      'Som',
      'Repetir e decidir',
      'Cena',
    ])
    await expect(page.locator('.sz-classic-dock')).toHaveCount(0)
    // O passeio abre depois da paleta. Em um perfil novo ele pode cobrir o primeiro bloco.
    const tour = page.getByRole('dialog', { name: 'Primeiros passos' })
    await tour.getByRole('button', { name: 'Pular', exact: true }).tap()
    await expect(tour).toBeHidden()
    await button('Pôr um personagem').tap()
    await button('sapo').tap()
    const stage = page.frameLocator('iframe').locator('#tela')
    const actors = () =>
      stage
        .evaluate('window.SZCenaViva?.estado().personagens.map(p => [p.quem, p.aparece])')
        .catch(() => null)
    await expect.poll(actors).toEqual([
      ['zappy', true],
      ['pronta:sapo', true],
    ])
    await page.frameLocator('iframe').getByRole('button', { name: 'Voltar ao começo' }).tap()
    const rect = await stage.boundingBox()
    if (!rect) throw new Error('O palco não abriu')
    await page.mouse.move(rect.x + rect.width * 0.75, rect.y + (rect.height * 3) / 8)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width / 4, rect.y + (rect.height * 5) / 8, { steps: 5 })
    await page.mouse.up()
    await button('Pôr atrás').tap()
    await expect(button('Pôr na frente')).toBeInViewport({ ratio: 0.99 })
    await button('Pôr na frente').tap()
    await expect(button('Pôr atrás')).toBeVisible()
    await add('Quando', /Ao\s*tocar/)
    await add('Jeito', /Sumir/)
    await expect(button('gato')).toHaveCount(0)
    // Montar não roda o jogo (26/12/2026): parado, o toque no personagem não faz nada.
    const selo = page.locator('[data-sz-selo-do-jogo]')
    await expect(selo).toHaveText('Parado')
    // O Rodar em destaque pulsa: o toque do Playwright esperaria ele parar. O jogo que abre é o novo.
    await expect(page.frameLocator('iframe').locator('html[data-sz-testar]')).toHaveCount(1)
    await page.waitForTimeout(1500)
    await page
      .frameLocator('iframe')
      .getByRole('button', { name: 'Rodar', exact: true })
      .tap({ force: true })
    await expect(selo).toHaveText('Rodando')
    await expect
      .poll(() => stage.evaluate('window.SZCenaViva?.estado().fim').catch(() => null))
      .toBe(false)
    await stage.tap({ position: { x: rect.width / 4, y: (rect.height * 5) / 8 } })
    await expect.poll(actors).toEqual([
      ['zappy', true],
      ['pronta:sapo', false],
    ])
    // O personagem que entra pelo menu do bloco também precisa aparecer na bandeja.
    const actor = page
      .locator('.blocklyBlockCanvas .sz_frame_cv_tocar > .blocklyEditableField:visible')
      .first()
    await actor.tap()
    await page.locator('.sz-cv-menu .blocklyMenuItem').filter({ hasText: 'Peixe' }).tap()
    await expect(button('peixe')).toBeVisible()
    await actor.tap()
    await page.locator('.sz-cv-menu .blocklyMenuItem').filter({ hasText: 'Sapo' }).tap()
    await expect(button('peixe')).toHaveCount(0)
    await expect(button('sapo')).toBeVisible()
  })
})

test.describe('primeiro toque na bancada', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 800 } })
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60_000)
    await page.goto('/?faixa=faisca')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await page.getByRole('button', { name: /^Criar um jogo/ }).tap()
    await comecarNoPalco(page, 'faisca')
    const ghost = button('Começar: toque para pôr o primeiro bloco')
    await expect(ghost).toBeVisible({ timeout: 15000 })
  })

  async function add(page: Page, category: string, label: RegExp) {
    await page.getByRole('treeitem', { name: category, exact: true }).tap()
    await page
      .locator('.blocklyFlyout g.blocklyDraggable:visible')
      .filter({ hasText: label })
      .first()
      .tap({ position: { x: 36, y: 32 } })
  }

  function checkGame(page: Page, expression: string, value: number | boolean) {
    return expect
      .poll(
        () =>
          Promise.all(
            page
              .frames()
              .filter((frame) => frame.parentFrame())
              .map((frame) =>
                frame
                  .evaluate(
                    `window.SZCenaViva?.estado().rodando === 0 ? window.SZCenaViva.estado().${expression} : null`,
                  )
                  .catch(() => null),
              ),
          ),
        { timeout: 15000 },
      )
      .toContain(value)
  }

  test('Mudar cena deixa a criança continuar com Sumir e Aparecer', async ({ page }) => {
    await add(page, 'Cena', /Mudar\s*cena/)
    await add(page, 'Jeito', /Sumir/)
    await checkGame(page, 'personagens[0]?.aparece', false)
    await add(page, 'Jeito', /Aparecer/)
    await checkGame(page, 'personagens[0]?.aparece', true)
  })

  test('tocar em Trocar pose antes da bandeira cria uma pilha e um único Desfazer a remove', async ({
    page,
  }) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const ghost = button('Começar: toque para pôr o primeiro bloco')
    await add(page, 'Jeito', /Trocar\s*pose/)
    await expect(ghost).toBeHidden()
    const checkPose = () => checkGame(page, 'personagens[0]?.desenho', 2)
    await checkPose()
    await button('Desfazer').tap()
    await expect(ghost).toBeVisible()
    await button('Refazer').tap()
    await expect(ghost).toBeHidden()
    await checkPose()
  })

  test('o comando ainda encaixa se o quadro da criação demorar um segundo', async ({ page }) => {
    await page.getByRole('treeitem', { name: 'Jeito', exact: true }).tap()
    const pose = page
      .locator('.blocklyFlyout g.blocklyDraggable:visible')
      .filter({ hasText: /Trocar\s*pose/ })
      .first()
    // O toque é registrado na captura. Avance o relógio antes de o Blockly
    // entregar a criação no próximo quadro, sem bloquear a thread do navegador.
    await page.evaluate(() => {
      window.addEventListener(
        'pointerup',
        () => {
          const now = Date.now
          Date.now = () => now() + 1000
        },
        { once: true },
      )
    })
    await pose.tap({ position: { x: 36, y: 32 } })
    await checkGame(page, 'personagens[0]?.desenho', 2)
  })

  test('a bandeja curta revela a confirmação de retirada e as opções do +', async ({ page }) => {
    await add(page, 'Jeito', /Trocar\s*pose/)
    await checkGame(page, 'personagens[0]?.desenho', 2)
    await page.addStyleTag({
      content: '.sz-cena-arrumacao-slot { flex: none; height: 140px; width: 530px; }',
    })
    const panel = page.locator('.sz-cena-arrumacao-slot')
    const remove = panel.getByRole('button', { name: /^Tirar .* da cena$/ })
    await expect(remove).toBeInViewport({ ratio: 0.98 })
    await remove.tap()
    await expect(panel.getByRole('button', { name: 'Tirar tudo' })).toBeInViewport({ ratio: 0.98 })
    await panel.getByRole('button', { name: 'Ver os blocos' }).tap()
    await panel.getByRole('button', { name: 'Pôr um personagem' }).tap()
    await expect(panel.getByRole('group', { name: 'Quem vai entrar' })).toBeInViewport()
  })

  test('o cenário do plano e outro fundo do Pinta cabem com o + e o cartão no tablet', async ({
    page,
  }) => {
    await page.addStyleTag({
      content: '.sz-cena-arrumacao-slot { flex: none; height: 168px; width: 560px; }',
    })
    const panel = page.locator('.sz-cena-arrumacao-slot')
    const scene = panel.locator('.sz-cena-scene').first()
    // Reproduz a largura de duas miniaturas extras sem depender da biblioteca de outra conta.
    await scene.evaluate((item) => item.after(item.cloneNode(true), item.cloneNode(true)))
    await expect(panel.getByRole('button', { name: 'Trazer um cenário' })).toBeInViewport({
      ratio: 0.98,
    })
    await expect(panel.getByRole('button', { name: /^Tirar .* da cena$/ })).toBeInViewport({
      ratio: 0.98,
    })
  })

  test('Repetir recebe a primeira ação dentro e a seguinte continua depois da repetição', async ({
    page,
  }) => {
    await add(page, 'Repetir e decidir', /Repetir/)
    await add(page, 'Cena', /Mais\s*estrelas/)
    await checkGame(page, 'estrelas', 2)
    await add(page, 'Cena', /Menos\s*estrelas/)
    await checkGame(page, 'estrelas', 1)
    await page.getByRole('button', { name: 'Desfazer', exact: true }).tap()
    await checkGame(page, 'estrelas', 2)
  })
})

test('Rodar respeita o mudo antes do primeiro toque e depois de tocar som e nota', async ({
  page,
}) => {
  await page.addScriptTag({
    content: `
    ${buildInputBridgeRuntime()}
    window.fontes = 0
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      window.fontes++
      return start.apply(this, args)
    }
    ${CENA_VIVA_HOLD_HINT}
    ${CENA_VIVA_FAISCA_HINT}
    ${runtimeFaisca()}
    SZCenaViva.cena({
      palco:"2d", inicio:"pronta:lagoa",
      elenco:[{quem:"pronta:sapo",coluna:1,linha:2}],
      roteiros:[{quando:"comecar",quem:"pronta:sapo",com:[],fazer:function(eu){
        eu.som("sino"); eu.nota("do"); eu.andar("direita", 1)
      }}]
    });`,
  })
  const run = async (muted: boolean) => {
    await page.evaluate((muted) => window.postMessage({ type: 'sz:audio', muted }, '*'), muted)
    await page.waitForFunction(`window.__szAudioMuted === ${muted}`)
    await page.getByRole('button', { name: 'Rodar' }).click()
    await page.waitForFunction('SZCenaViva.estado().personagens[0].coluna === 1')
    await page.waitForFunction('SZCenaViva.estado().personagens[0].coluna === 2')
    return page.evaluate<number>('window.fontes')
  }
  expect(await run(true)).toBe(0)
  const heard = await run(false)
  expect(heard).toBeGreaterThan(1)
  expect(await run(true)).toBe(heard)
  expect(await run(false)).toBe(2 * heard)
})
