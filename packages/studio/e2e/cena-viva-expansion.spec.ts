import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, type FrameLocator, type Page, test } from '@playwright/test'
import { OrthographicCamera, Vector3 } from 'three'
import {
  BEHAVIOR_AREAS_STATE_KEY,
  BEHAVIOR_AREAS_STATE_VERSION,
} from '../src/blockly/blocksStateVersion'
import type { Project } from '../src/core/project'
import { buildClassicFileMap } from '../src/export/fileMap'
import { defaultMinifiers } from '../src/export/minify'
import { CENA_SIGNAL_ICONS, CENA_STAR_COUNTS } from '../src/official-extensions/cena-viva/icons'
import { projectBlocksKey, projectFilesKey } from '../src/state/projectStorageKeys'
import { hasCompositedCanvasPixels } from './helpers/canvasPixels'
import { readProjectStorageRecord } from './projectStorageInspection'

type Palco = '2d' | '3d'
type Surface = Page | FrameLocator
interface CenaState {
  palco: Palco
  estrelas: number
  estrelasIniciais: number
  luz: boolean
  rodando: number
  fim: boolean
  sinal: string
  condicao: { id: string; resultado: boolean } | null
  personagens: { quem: string; cara: string }[]
}

const repo = fileURLToPath(new URL('../../../', import.meta.url))
const ORIGIN = 'https://cena-viva-exportada.test'
let projects: Record<Palco, Project>

// O PWA não tem servidor de verdade nesta origem; interceptamos todos os arquivos public/.
test.use({ serviceWorkers: 'block', trace: 'retain-on-failure' })
test.beforeAll(() => {
  projects = JSON.parse(
    execFileSync(
      'bun',
      ['--no-env-file', 'packages/studio/e2e/fixtures/cena-viva-expansion/project.ts'],
      { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
    ),
  ) as Record<Palco, Project>
})

/** Mantém a origem e linha/coluna do stack sem despejar o script inteiro em base64 no CI. */
function compactDiagnosticUrls(text: string): string {
  return text.replace(/data:[^,\s]*;base64,([a-z\d+/=]{120,})/gi, (url, payload: string) =>
    url.replace(
      payload,
      `${payload.slice(0, 24)}…[${payload.length} caracteres]…${payload.slice(-16)}`,
    ),
  )
}

async function state(surface: Surface): Promise<CenaState> {
  const read = () =>
    (window as unknown as { SZCenaViva: { estado(): CenaState } }).SZCenaViva.estado()
  // Na exportação a página já identifica o documento: ler window não exige resolver/adotar body.
  // A prévia mantém a resolução do FrameLocator, que acompanha o iframe atual do editor.
  return 'evaluate' in surface ? surface.evaluate(read) : surface.locator('body').evaluate(read)
}

async function expectPicture(surface: Surface, kind: string, label: string) {
  const chip = surface.locator(`[data-sz-cena-observation="${kind}"]`)
  await expect(chip).toHaveAttribute('aria-label', label)
  await expect(chip).toBeVisible()
  await expect
    .poll(() =>
      chip.locator('img').evaluate((image) => {
        const picture = image as HTMLImageElement
        return picture.complete && picture.naturalWidth > 0
      }),
    )
    .toBe(true)
}

async function expectStage(page: Page, surface: Surface, palco: Palco) {
  await expect(surface.locator(`[data-sz-cena-viva="${palco}"]`)).toBeVisible({ timeout: 30_000 })
  const canvas = surface.locator('canvas#tela')
  await expect(canvas).toBeVisible()
  await expect.poll(() => hasCompositedCanvasPixels(page, canvas)).toBe(true)
  await expect(surface.getByRole('alert')).toHaveCount(0)
  await expect
    .poll(() => state(surface))
    .toMatchObject({
      palco,
      estrelas: 1,
      estrelasIniciais: 1,
      luz: false,
      fim: false,
      condicao: { id: 'luz-acesa', resultado: false },
    })
  await expectPicture(surface, 'initial', 'Início da contagem: 1 estrelas')
  await expectPicture(surface, 'condition', 'Último teste: luz acesa? Não.')
}

/** Clique de verdade na casa do personagem; a mesa usa a câmera fixa do contrato visual. */
async function touchActor(surface: Surface, palco: Palco, coluna: number, linha: number) {
  const canvas = surface.locator('canvas#tela')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('O palco da Cena Viva não está visível')
  let x = (60 + 176 * coluna + 88) / 1180
  let y = (40 + 130 * linha + 65) / 600
  if (palco === '3d') {
    const viewHeight = 4.9
    const viewWidth = (viewHeight * 1180) / 600
    const camera = new OrthographicCamera(
      -viewWidth / 2,
      viewWidth / 2,
      viewHeight / 2,
      -viewHeight / 2,
      0.1,
      100,
    )
    const elevation = Math.PI / 6
    const azimuth = Math.PI / 4
    camera.position.set(
      30 * Math.cos(elevation) * Math.sin(azimuth),
      30 * Math.sin(elevation),
      30 * Math.cos(elevation) * Math.cos(azimuth),
    )
    camera.lookAt(0, 0.35, 0)
    camera.updateMatrixWorld(true)
    const point = new Vector3(coluna - 2.5, 0.55, linha - 1.5).project(camera)
    x = (point.x + 1) / 2
    y = (1 - point.y) / 2
  }
  await canvas.click({ position: { x: x * box.width, y: y * box.height } })
}

async function expectStars(surface: Surface, count: number) {
  await expect(
    surface.getByRole('img', { name: `Placar: ${count} de 3 estrelas`, exact: true }),
  ).toBeVisible()
  await expect.poll(async () => (await state(surface)).estrelas).toBe(count)
}

async function restartStage(surface: Surface) {
  await surface.getByRole('button', { name: 'Rodar', exact: true }).click()
  await expect
    .poll(() => state(surface))
    .toMatchObject({
      estrelas: 1,
      estrelasIniciais: 1,
      luz: false,
      fim: false,
      condicao: { id: 'luz-acesa', resultado: false },
    })
}

async function exerciseStage(surface: Surface, palco: Palco) {
  // Use a partida desde o início, sem incluir o tempo de abertura do editor.
  await restartStage(surface)
  await touchActor(surface, palco, 1, 2)
  await expectStars(surface, 2)
  // O laço continua até a criança mudar a luz; só o destinatário de sol reage.
  await expect.poll(async () => (await state(surface)).rodando).toBeGreaterThan(0)
  await touchActor(surface, palco, 4, 0)
  await expect
    .poll(() => state(surface))
    .toMatchObject({
      luz: true,
      estrelas: 2,
      estrelasIniciais: 1,
      sinal: 'sol',
      rodando: 0,
      condicao: { id: 'estrelas-2', resultado: true },
    })
  await expect
    .poll(async () => (await state(surface)).personagens)
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ quem: 'pronta:peixe', cara: 'feliz' }),
        expect.objectContaining({ quem: 'pronta:estrela', cara: '' }),
      ]),
    )
  await expectPicture(surface, 'signal', 'Sinal enviado: sol')
  await expectPicture(surface, 'condition', 'Último teste: 2 estrelas? Sim.')
  // Com a luz acesa, a repetição já terminou. Os demais toques do placar
  // não competem com o limite de 60 s da espera, mesmo em WebGL por software.
  await touchActor(surface, palco, 3, 2)
  await expectStars(surface, 1)
  await touchActor(surface, palco, 3, 2)
  await expectStars(surface, 0)
  for (const count of [1, 2, 3]) {
    await touchActor(surface, palco, 1, 2)
    await expectStars(surface, count)
  }
  await touchActor(surface, palco, 5, 2)
  await expectStars(surface, 1)
  // Rodar limpa também o sinal. Parar cancela inclusive um Repetir até pendente.
  await restartStage(surface)
  await expect(surface.locator('[data-sz-cena-observation="signal"]')).toHaveCount(0)
  await surface.getByRole('button', { name: 'Parar', exact: true }).click()
  await expect.poll(() => state(surface)).toMatchObject({ rodando: 0, fim: true })
}

async function importProject(page: Page, project: Project) {
  await page.goto('/')
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'cena-viva.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
}

test('Faísca mantém cada nome comprido dentro da própria opção no seletor de personagens', async ({
  page,
}) => {
  test.setTimeout(180_000)
  const name = 'm'.repeat(48)
  const names = ['minha-moita-grande-na-floresta', name, 'flor']
  const dataUrl = await page.evaluate(() => {
    const image = document.createElement('canvas')
    image.width = image.height = 60
    image.getContext('2d')!.fillRect(0, 0, 60, 60)
    return image.toDataURL()
  })
  await importProject(page, {
    ...projects['2d'],
    assets: names.map((name) => ({
      id: name,
      name,
      source: 'library',
      kind: 'image',
      width: 60,
      height: 60,
      dataUrl,
    })),
  })
  const url = new URL(page.url())
  url.searchParams.set('faixa', 'faisca')
  await page.goto(url.toString())
  await page
    .locator('.blocklyBlockCanvas [class*="sz_frame_cv_comecar"] > .blocklyEditableField')
    .first()
    .click()
  const item = page
    .locator('.sz-cv-menu .blocklyMenuItem')
    .filter({ has: page.locator(`img[alt="${name}"]`) })
  await expect(item).toHaveAttribute('title', `M${name.slice(1)}`)
  await item.scrollIntoViewIfNeeded()
  const sizes = await item.evaluate((el) => {
    const option = el.getBoundingClientRect()
    const label = el.querySelector('.sz-cv-menu-palavra')!
    const box = label.getBoundingClientRect()
    return {
      inside: box.left >= option.left && box.right <= option.right && box.bottom <= option.bottom,
      wraps: box.height > parseFloat(getComputedStyle(label).lineHeight),
      fits: label.scrollWidth <= label.clientWidth,
    }
  })
  expect(sizes).toEqual({ inside: true, wraps: true, fits: true })
})

async function showPreview(page: Page) {
  const tab = page.getByRole('tab', { name: 'Jogo', exact: true })
  if (await tab.isVisible()) await tab.click()
  return page.frameLocator('iframe[title="Pré-visualização"]')
}

async function nativeDownload(page: Page): Promise<Project> {
  await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'Baixar o projeto', exact: true }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/\.szproject\.json$/)
  const path = await download.path()
  if (!path) throw new Error('O download do projeto não produziu um arquivo')
  return JSON.parse(readFileSync(path, 'utf8')) as Project
}

async function openExport(page: Page, project: Project) {
  const { files } = await buildClassicFileMap(project, await defaultMinifiers())
  const contentTypes: Record<string, string> = {
    html: 'text/html',
    js: 'text/javascript',
    css: 'text/css',
    json: 'application/json',
    webmanifest: 'application/manifest+json',
    svg: 'image/svg+xml',
  }
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\//, '') || 'index.html'
    const body = files[`public/${path}`]
    if (body === undefined) return route.fulfill({ status: 404, body: 'não existe' })
    return route.fulfill({
      status: 200,
      contentType:
        contentTypes[path.slice(path.lastIndexOf('.') + 1)] ?? 'application/octet-stream',
      body: typeof body === 'string' ? body : Buffer.from(body),
    })
  })
  await page.goto(`${ORIGIN}/index.html`)
}

for (const palco of ['2d', '3d'] as const) {
  test(`Cena Viva ${palco}: importar, editar, reabrir e jogar a exportação${palco === '3d' ? ' @webgl' : ''}`, async ({
    page,
  }) => {
    test.setTimeout(120_000)
    let phase = 'preparação'
    const errors: {
      phase: string
      pageUrl: string
      message: string
      stack: string | undefined
    }[] = []
    const diagnosticContext = () => ({ phase, pageUrl: compactDiagnosticUrls(page.url()) })
    page.on('pageerror', (error) => {
      const entry = {
        ...diagnosticContext(),
        message: compactDiagnosticUrls(error.message),
        stack: error.stack === undefined ? undefined : compactDiagnosticUrls(error.stack),
      }
      errors.push(entry)
      // O log sobrevive mesmo quando a tentativa seguinte passa e o CI não envia artefatos.
      console.error('[Cena Viva pageerror]', JSON.stringify(entry))
    })
    page.on('requestfailed', (request) => {
      if (request.resourceType() !== 'script') return
      console.error(
        '[Cena Viva requestfailed]',
        JSON.stringify({
          ...diagnosticContext(),
          resourceUrl: compactDiagnosticUrls(request.url()),
          failure: request.failure()?.errorText,
        }),
      )
    })
    page.on('console', (message) => {
      if (message.type() !== 'error') return
      const location = message.location()
      console.error(
        '[Cena Viva console.error]',
        JSON.stringify({
          ...diagnosticContext(),
          message: compactDiagnosticUrls(message.text()),
          location: { ...location, url: compactDiagnosticUrls(location.url) },
        }),
      )
    })
    // Rede e console são contexto; a exigência continua sendo nenhum pageerror, sem limpar a lista.
    const expectCleanRuntime = () => expect(errors, `Erros acumulados até ${phase}`).toEqual([])
    await page.addInitScript(() => {
      // Só observação. Capturamos o console nativo antes do interceptor, sem enviar ao jogo.
      const report = console.error.bind(console)
      const compactUrl = (value: string) =>
        value.replace(/data:([^,\s]*);base64,[a-z\d+/=]+/gi, 'data:$1;base64,[abreviado]')
      window.addEventListener('error', (event) => {
        if (!(event instanceof ErrorEvent)) return
        report(
          '[Cena Viva frame error]',
          JSON.stringify({
            frameUrl: compactUrl(location.href),
            filename: compactUrl(event.filename),
            line: event.lineno,
            column: event.colno,
            readyState: document.readyState,
            runtime: typeof (window as unknown as { SZCenaViva?: unknown }).SZCenaViva,
          }),
        )
      })
    })
    await page.setViewportSize({ width: 1440, height: 1000 })
    phase = 'importação inicial'
    await importProject(page, projects[palco])
    await expect(page.locator('.blocklyMainBackground').first()).toBeVisible()
    expectCleanRuntime()
    const id = decodeURIComponent(new URL(page.url()).pathname.split('/').at(-1)!)
    // Editar pela Ponte atravessa Monaco, parser, codec e as duas partições duráveis.
    // O destinatário de lua passa a esperar coração; sol continua sendo outro sinal.
    const originalSource = projects[palco].files['script.js'].replace(/\r\n/g, '\n')
    const editedSource = originalSource.replace('"lua"', '"coracao"')
    expect(editedSource).not.toBe(originalSource)
    const sourceLines = originalSource.split('\n')
    const signalLines = sourceLines.flatMap((line, index) =>
      line.includes('"lua"') ? [index] : [],
    )
    expect(signalLines).toHaveLength(1)
    const signalLineIndex = signalLines[0]!
    const signalLine = sourceLines[signalLineIndex]!
    const signalEnd = signalLine.indexOf('"lua"') + 1 + 'lua'.length
    phase = 'abertura da Ponte'
    await page.getByRole('button', { name: 'Ponte', exact: true }).click()
    await page.getByRole('button', { name: 'Programa · script.js', exact: true }).first().click()
    const editor = page.locator('.monaco-editor').first()
    await expect(editor).toBeVisible()
    expectCleanRuntime()
    phase = 'edição e salvamento na Ponte'
    const input = editor.locator('textarea.inputarea')
    await input.focus()
    // A Ponte carrega o editor básico, sem a busca do Pro. Vamos do fim à linha curta do sinal
    // com teclas reais; não há paste multilinha, salto pela indentação nem API do model.
    const modifier = await page.evaluate(() =>
      navigator.userAgent.includes('Macintosh') ? 'Meta' : 'Control',
    )
    await input.press(`${modifier}+A`)
    await input.press('ArrowRight')
    for (let line = sourceLines.length - 1; line > signalLineIndex; line--)
      await input.press('ArrowUp')
    await input.press(modifier === 'Meta' ? 'Meta+ArrowRight' : 'End')
    for (let char = signalLine.length; char > signalEnd; char--) await input.press('ArrowLeft')
    for (const _ of 'lua') await input.press('Shift+ArrowLeft')
    await expect(input).toBeFocused()
    // O textarea é observação DOM do trecho selecionado, nunca uma escrita no Monaco/store.
    await expect
      .poll(() =>
        input.evaluate((node) => {
          const field = node as HTMLTextAreaElement
          return field.value.slice(field.selectionStart, field.selectionEnd)
        }),
      )
      .toBe('lua')
    await page.keyboard.insertText('coracao')
    // Conferir o arquivo completo impede que um texto inválido com a palavra certa seja aceito.
    await expect
      .poll(async () => {
        const saved = (await readProjectStorageRecord(page, projectFilesKey(id))) as
          | { files?: Record<string, string> }
          | undefined
        return saved?.files?.['script.js']?.replace(/\r\n/g, '\n')
      })
      .toBe(editedSource.replace(/\r\n/g, '\n'))
    expectCleanRuntime()
    phase = 'retorno aos blocos'
    await page.getByRole('button', { name: 'Blocos', exact: true }).click()
    await expect(page.locator('.blocklyMainBackground').first()).toBeVisible()
    await expect
      .poll(async () => JSON.stringify(await readProjectStorageRecord(page, projectBlocksKey(id))))
      .toContain('"SINAL":"coracao"')
    // A Ponte grava o programa antes de o Blockly atribuir os ids e marcar a
    // versão do layout. Compare os dois registros depois dessa segunda gravação.
    const readBlocks = () => readProjectStorageRecord(page, projectBlocksKey(id))
    await expect.poll(readBlocks, { timeout: 30_000 }).toMatchObject({
      id,
      blocksState: { [BEHAVIOR_AREAS_STATE_KEY]: BEHAVIOR_AREAS_STATE_VERSION },
    })
    const saved = await readBlocks()
    expect(JSON.stringify(saved)).toContain('coracao')
    expectCleanRuntime()
    phase = 'reabertura do projeto'
    await page.reload()
    await expect(page.locator('.blocklyMainBackground').first()).toBeVisible()
    expect(await readProjectStorageRecord(page, projectBlocksKey(id))).toEqual(saved)
    // Os campos dos blocos continuam desenhados por figuras depois da reabertura.
    const pictures = await page
      .locator('.blocklyBlockCanvas image')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('href') ?? node.getAttribute('xlink:href')),
      )
    expect(pictures).toEqual(
      expect.arrayContaining([CENA_SIGNAL_ICONS.coracao, CENA_STAR_COUNTS[2]]),
    )
    expectCleanRuntime()
    phase = 'abertura da prévia reaberta'
    const preview = await showPreview(page)
    await expectStage(page, preview, palco)
    expectCleanRuntime()
    phase = 'interação com a prévia'
    await exerciseStage(preview, palco)
    expectCleanRuntime()
    phase = 'download do projeto editado'
    const downloaded = await nativeDownload(page)
    expect(downloaded.files['script.js']).toContain('coracao')
    expect(JSON.stringify(downloaded.blocksState)).toContain('sz_cv_repetir_ate')
    expectCleanRuntime()
    // A importação do arquivo baixado recebe outra identidade e conserva o programa editado.
    phase = 'reimportação do projeto baixado'
    await importProject(page, downloaded)
    expect(new URL(page.url()).pathname.split('/').at(-1)).not.toBe(id)
    expectCleanRuntime()
    phase = 'abertura da prévia reimportada'
    await expectStage(page, await showPreview(page), palco)
    expectCleanRuntime()
    // Fora do editor: os mesmos arquivos minificados que entram no ZIP de publicação.
    phase = 'abertura da exportação'
    await openExport(page, downloaded)
    await expect(page.locator('iframe')).toHaveCount(0)
    await expectStage(page, page, palco)
    expectCleanRuntime()
    phase = 'interação com a exportação'
    await exerciseStage(page, palco)
    expectCleanRuntime()
  })
}
