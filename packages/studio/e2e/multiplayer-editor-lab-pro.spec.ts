import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'

/**
 * MP-50 (a ponte do Pro com o host): o laboratório do Multiplayer no editor de verdade com um
 * projeto do modo PROFISSIONAL, convertido do jogo da família pela conversão real. A prévia do Pro
 * entrega o documento da partida: o build da prévia (montado aqui no navegador, sem o compilador
 * do servidor) com a cópia do motor trocada pelo carregador (bootstrap oficial + variante com a
 * porta nativa) e a cópia do Multiplayer vazia; os dados de cada vaga vão no nome do quadro. As
 * quatro telas jogam com o kernel versionado numa sala local.
 *
 * Onde continua recusado, a recusa é a certa: a cópia do motor alterada. Desde a MP-44 o Mundo 3D
 * do Pro abre, com a foto do mundo da árvore do Pro.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const fixture = (variant: string) =>
  execFileSync(
    'bun',
    [
      '--no-env-file',
      'packages/studio/e2e/fixtures/multiplayer-editor-lab-pro/project.ts',
      variant,
    ],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 32 * 1024 * 1024 },
  )

let ok = ''
let altered = ''
let world = ''
test.beforeAll(() => {
  test.setTimeout(120_000)
  ok = fixture('ok')
  altered = fixture('alterada')
  world = fixture('mundo')
})

async function importProject(page: Page, source: string) {
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta-pro.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(source),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
}

const phase = (page: Page) => page.getByRole('dialog').locator('[role="status"][data-phase]')

test('Pro: a equipe abre as quatro telas, joga, recomeça e encerra', async ({ page }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  try {
    await fourScreens(page)
  } catch (error) {
    // O estado do laboratório e os erros das telas vão junto com a falha (o motor de cada
    // navegador falha de um jeito).
    const state = await page
      .getByRole('dialog')
      .textContent({ timeout: 2_000 })
      .catch(() => '(sem janela)')
    throw new Error(
      `${String(error)}\n--- laboratório: ${state}\n--- erros: ${errors.slice(-20).join('\n')}`,
    )
  }
})

async function fourScreens(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1&pro-local=1')
  await importProject(page, ok)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(page.getByRole('dialog', { name: 'Testar com quatro jogadores' })).toBeVisible()
  await expect(phase(page)).toHaveAttribute('data-phase', /playing|failed/, { timeout: 90_000 })
  expect(await phase(page).getAttribute('data-phase')).toBe('playing')

  const frames = page.getByRole('dialog').locator('iframe[data-player]')
  await expect(frames).toHaveCount(4)
  for (const slot of [1, 2, 3, 4]) {
    const frame = page.locator(`iframe[data-player="${slot}"]`)
    // O quadro protegido de sempre: só scripts, numa origem opaca.
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts')
    await expect(
      page.frameLocator(`iframe[data-player="${slot}"]`).locator('body'),
    ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
  }
  // O documento é o build do Pro com o carregador no lugar da cópia (o mesmo nas quatro telas);
  // os dados da vaga foram lidos do nome do quadro e apagados antes do código da criança.
  // Lido dentro da página (o documento passa de 1 MB; trazê-lo inteiro pelo protocolo é lento).
  const documents = await frames.evaluateAll((list) =>
    list.map((frame) => {
      const text = (frame as HTMLIFrameElement).srcdoc
      let sum = 0
      for (let index = 0; index < text.length; index++)
        sum = (sum * 31 + text.charCodeAt(index)) | 0
      return {
        fingerprint: `${text.length}:${sum}`,
        install: text.includes('__szInstallMultiplayer'),
        policy: text.includes("default-src 'none'"),
      }
    }),
  )
  expect(new Set(documents.map((item) => item.fingerprint)).size).toBe(1)
  expect(documents[0]).toMatchObject({ install: true, policy: true })
  const handle = await page.locator('iframe[data-player="2"]').elementHandle()
  const second = await handle?.contentFrame()
  if (!second) throw new Error('A tela do Jogador 2 não abriu.')
  expect(await second.evaluate(() => window.name)).toBe('')
  expect(await second.evaluate(() => typeof (window as unknown as { mp?: unknown }).mp)).toBe(
    'object',
  )
  // O `mp` é o do bootstrap: a criança não o troca.
  expect(
    await second.evaluate(() => {
      const scope = window as unknown as { mp: unknown }
      const before = scope.mp
      try {
        scope.mp = null
      } catch {
        // modo estrito: a escrita falha
      }
      return scope.mp === before
    }),
  ).toBe(true)

  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'paused')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing')

  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 90_000 })
  await expect(frames).toHaveCount(4)
  for (const slot of [1, 2, 3, 4])
    await expect(
      page.frameLocator(`iframe[data-player="${slot}"]`).locator('body'),
    ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })

  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
}

test('Pro: a cópia do motor alterada continua recusada, com a frase das cópias', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1&pro-local=1')
  await importProject(page, altered)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await expect(
    page.getByText(
      'No modo Profissional, as quatro telas e a sala online só abrem com as cópias do motor e do Multiplayer que o Estúdio escreveu. Seu projeto foi preservado.',
    ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Abrir as quatro telas' })).toBeDisabled()
})

// MP-44 (29/12/2026): o Mundo 3D do Pro abre as quatro telas. A foto do mundo sai da árvore do Pro
// (a cópia do motor com o script da foto e o `mp` local) e o jogo da partida e a foto montam pela
// execução leve com o three oficial. `@webgl`: no Firefox do CI, com janela sob o xvfb.
test('Pro: o Mundo 3D tira a foto da árvore do Pro e o personagem a pé vira o jogador nas quatro telas', {
  tag: '@webgl',
}, async ({ page }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  // A foto do mundo: o quadro escondido abre a árvore da foto (o script da foto e o mp local).
  const photos: { fingerprint: string; capture: boolean; three: boolean }[] = []
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1&pro-local=1')
  await importProject(page, world)
  await page.exposeFunction('__szPhotoSeen', (seen: (typeof photos)[number]) => photos.push(seen))
  await page.evaluate(() => {
    new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          const frame = node as HTMLIFrameElement
          if (frame.tagName !== 'IFRAME' || !('labWorldPhoto' in frame.dataset)) continue
          const text = frame.srcdoc
          void (window as unknown as { __szPhotoSeen: (value: unknown) => void }).__szPhotoSeen({
            fingerprint: String(text.length),
            capture: text.includes('sz-multiplayer-lab-world-photo'),
            // O three oficial pelo mapa de importação, como no Clássico.
            three: text.includes('"three/addons/":"https://esm.sh/three@'),
          })
        }
    }).observe(document.body, { childList: true })
  })
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', /playing|failed/, { timeout: 120_000 })
  if ((await phase(page).getAttribute('data-phase')) !== 'playing') {
    const detail = await page
      .getByRole('dialog')
      .textContent()
      .catch(() => null)
    throw new Error(`O laboratório parou: ${detail}\n${errors.slice(-12).join('\n')}`)
  }
  // A foto foi tirada da árvore do Pro (o script da foto e o three oficial no documento dela).
  expect(photos).toHaveLength(1)
  expect(photos[0]).toMatchObject({ capture: true, three: true })
  await expect(page.locator('iframe[data-lab-world-photo]')).toHaveCount(0)
  for (const slot of [1, 2, 3, 4]) {
    const body = page.frameLocator(`iframe[data-player="${slot}"]`).locator('body')
    await expect(body).toHaveAttribute('data-partida', 'pronta', { timeout: 60_000 })
    await expect(body).toHaveAttribute('data-vinculo', 'ok')
  }
  const element = await page.locator('iframe[data-player="1"]').elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error('A tela do Jogador 1 não abriu.')
  type World = { SZWorld3D: { playerPos(axis: string): number } }
  const heroX = () => frame.evaluate(() => (window as unknown as World).SZWorld3D.playerPos('x'))
  const before = await heroX()
  // O teclado vira entrada da partida; o kernel move e a pose volta ao personagem nativo.
  await page.locator('iframe[data-player="1"]').click()
  await page.keyboard.down('ArrowRight')
  await expect.poll(heroX, { timeout: 15_000 }).toBeGreaterThan(before)
  await page.keyboard.up('ArrowRight')
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
})
