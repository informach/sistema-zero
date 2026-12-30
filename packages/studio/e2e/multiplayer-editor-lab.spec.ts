import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'

/**
 * O laboratório do Multiplayer no editor de verdade (Etapa 2, decisão de 06/12/2026): com o host
 * liberando (`?multiplayer-lab=1`, o papel da equipe nos apps), a aba "Quatro jogadores" abre as
 * quatro telas do projeto SALVO, com o kernel versionado servido em `/multiplayer/`, as regras
 * compiladas no navegador e uma sala local num Worker. Sem a liberação, nada muda para o aluno.
 */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
let project = ''
let advancedProject = ''
let threeDProject = ''
let threeDAdvancedProject = ''
let worldProject = ''

const fixture = (name: string) =>
  execFileSync('bun', ['--no-env-file', `packages/studio/e2e/fixtures/${name}/project.ts`], {
    cwd: repo,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  })

test.beforeAll(() => {
  project = fixture('multiplayer-editor-lab')
  advancedProject = fixture('multiplayer-editor-lab-advanced')
  threeDProject = fixture('multiplayer-editor-lab-3d')
  threeDAdvancedProject = fixture('multiplayer-editor-lab-3d-advanced')
  worldProject = fixture('multiplayer-editor-lab-world-3d')
})

async function importProject(page: Page, source = project) {
  await page.locator('input[name="project-import-file"]').setInputFiles({
    name: 'coleta.szproject.json',
    mimeType: 'application/json',
    buffer: Buffer.from(source),
  })
  await expect(page).toHaveURL(/\/editor\//, { timeout: 30_000 })
}

const phase = (page: Page) => page.getByRole('dialog').locator('[role="status"][data-phase]')

test('a equipe abre as quatro telas, pausa, recomeça e encerra', async ({ page }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1')
  await importProject(page)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(page.getByRole('dialog', { name: 'Testar com quatro jogadores' })).toBeVisible()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 90_000 })

  const frames = page.getByRole('dialog').locator('iframe[data-player]')
  await expect(frames).toHaveCount(4)
  for (const slot of [1, 2, 3, 4])
    await expect(
      page.frameLocator(`iframe[data-player="${slot}"]`).locator('body'),
    ).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })

  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'paused')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing')

  const before = await frames.first().evaluate((frame) => (frame as HTMLIFrameElement).srcdoc)
  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 60_000 })
  await expect(frames).toHaveCount(4)
  const after = await frames.first().evaluate((frame) => (frame as HTMLIFrameElement).srcdoc)
  // Cada participação nova tem a sua identidade de execução: o documento não é o mesmo.
  expect(after).not.toBe(before)
  await expect(page.frameLocator('iframe[data-player="1"]').locator('body')).toHaveAttribute(
    'data-partida',
    'pronta',
    { timeout: 30_000 },
  )

  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
})

test('sem a liberação do host, o aluno não vê a aba das quatro telas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await importProject(page)
  // O projeto que já declara o Multiplayer abre como antes; só a aba do laboratório não existe.
  await expect(page.getByRole('tab', { name: 'Problemas' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Quatro jogadores' })).toHaveCount(0)
})

test('Jogo 2D Avançado: o personagem da criança vira o jogador nas quatro telas', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1')
  await importProject(page, advancedProject)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 90_000 })
  for (const slot of [1, 2, 3, 4]) {
    const body = page.frameLocator(`iframe[data-player="${slot}"]`).locator('body')
    await expect(body).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
    await expect(body).toHaveAttribute('data-vinculo', 'ok')
  }

  const element = await page.locator('iframe[data-player="1"]').elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error('A tela do Jogador 1 não abriu.')
  const heroX = () => frame.evaluate(() => (window as unknown as { heroi: { x: number } }).heroi.x)
  const before = await heroX()
  // A escrita local da criança no personagem vinculado não move nada: a partida decide.
  await frame.evaluate(() => {
    ;(window as unknown as { heroi: { x: number } }).heroi.x = -500
  })
  expect(await heroX()).toBe(before)
  // O teclado vira entrada da partida; o kernel move e a pose volta ao personagem nativo.
  await page.locator('iframe[data-player="1"]').click()
  await page.keyboard.down('ArrowRight')
  await expect.poll(heroX, { timeout: 15_000 }).toBeGreaterThan(before)
  await page.keyboard.up('ArrowRight')

  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
})

/** Um motor 3D com o vínculo nativo: como ler e escrever o `x` do personagem da criança. */
interface NativeEngine {
  readonly global: string
  readonly heroX: () => number
  readonly writeHeroX: (value: number) => void
}

/**
 * As quatro telas de um motor 3D com o vínculo nativo: o personagem da criança vira o jogador, a
 * escrita local não o move e o teclado move pela partida. Os erros e avisos das telas e o detalhe
 * do laboratório entram na falha: o motor 3D carrega em módulo, e sem eles a falha diria só que a
 * fase não chegou a "playing".
 */
async function nativeLab(
  page: Page,
  source: string,
  engine: NativeEngine,
  input: 'keyboard' | 'touch' = 'keyboard',
) {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1')
  await importProject(page, source)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', /playing|failed/, { timeout: 90_000 })
  if ((await phase(page).getAttribute('data-phase')) !== 'playing') {
    const detail = await page
      .getByRole('dialog')
      .locator('details pre')
      .textContent()
      .catch(() => null)
    throw new Error(
      `O laboratório parou: ${detail ?? '(sem detalhe)'}\n${errors.slice(-12).join('\n')}`,
    )
  }
  for (const slot of [1, 2, 3, 4]) {
    const body = page.frameLocator(`iframe[data-player="${slot}"]`).locator('body')
    try {
      await expect(body).toHaveAttribute('data-partida', 'pronta', { timeout: 30_000 })
      await expect(body).toHaveAttribute('data-vinculo', 'ok')
    } catch (error) {
      // O estado da tela (motor, `mp`, vínculo) e os erros vão junto com a falha.
      const handle = await page.locator(`iframe[data-player="${slot}"]`).elementHandle()
      const state = await (await handle?.contentFrame())
        ?.evaluate((name) => {
          const scope = window as unknown as Record<string, unknown>
          return JSON.stringify({
            engine: typeof scope[name],
            mp: typeof scope.mp,
            heroi: typeof scope.heroi,
            dataset: { ...document.body.dataset },
            readyState: document.readyState,
          })
        }, engine.global)
        .catch((reason: unknown) => String(reason))
      throw new Error(
        `Jogador ${slot}: ${String(error)}\n${state}\n${errors.slice(-12).join('\n')}`,
      )
    }
  }

  const element = await page.locator('iframe[data-player="1"]').elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error('A tela do Jogador 1 não abriu.')
  const heroX = () => frame.evaluate(engine.heroX)
  const before = await heroX()
  // A escrita local da criança no personagem vinculado não move nada: a partida decide.
  await frame.evaluate(engine.writeHeroX, -500)
  expect(await heroX()).toBe(before)
  if (input === 'touch') {
    // MP-36 a MP-38: no tablet, o direcional de toque da partida (alvos grandes) move pelo kernel.
    const right = page
      .frameLocator('iframe[data-player="1"]')
      .getByRole('button', { name: 'Andar para a direita', exact: true })
    await expect(right).toBeVisible({ timeout: 15_000 })
    const box = await right.boundingBox()
    if (!box) throw new Error('O direcional de toque ficou fora da tela.')
    expect(box.width).toBeGreaterThanOrEqual(56)
    expect(box.height).toBeGreaterThanOrEqual(56)
    // A API de toque do Playwright só toca (tap); o dedo segurado é o ponteiro de verdade.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    try {
      await expect.poll(heroX, { timeout: 15_000 }).toBeGreaterThan(before)
    } finally {
      await page.mouse.up()
    }
  } else {
    // O teclado vira entrada da partida; o kernel move e a pose volta ao objeto nativo.
    await page.locator('iframe[data-player="1"]').click()
    await page.keyboard.down('ArrowRight')
    await expect.poll(heroX, { timeout: 15_000 }).toBeGreaterThan(before)
    await page.keyboard.up('ArrowRight')
  }

  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
}

type Hero3d = { heroi: { position: { x: number } } }
const GAME_3D_HERO: NativeEngine = {
  global: 'SZGame3D',
  heroX: () => (window as unknown as Hero3d).heroi.position.x,
  writeHeroX: (value) => {
    ;(window as unknown as Hero3d).heroi.position.x = value
  },
}
type HeroKit3d = { heroi: { mesh: { position: { x: number } } } }
type World3d = {
  SZWorld3D: {
    playerPos(axis: string): number
    personPlace(x: number, z: number, deg: number): void
  }
}

// `@webgl`: no Firefox do CI, roda com janela sob o xvfb (ver o job `studio-e2e-firefox`).
test('Jogo 3D: o objeto da criança vira o jogador nas quatro telas', { tag: '@webgl' }, async ({
  page,
}) => {
  await nativeLab(page, threeDProject, {
    global: 'SZGame3D',
    heroX: () => (window as unknown as Hero3d).heroi.position.x,
    writeHeroX: (value) => {
      ;(window as unknown as Hero3d).heroi.position.x = value
    },
  })
})

test('Jogo 3D Avançado: o personagem que nasce em "jogando" vira o jogador nas quatro telas', {
  tag: '@webgl',
}, async ({ page }) => {
  await nativeLab(page, threeDAdvancedProject, {
    global: 'SZGameKit3D',
    heroX: () => (window as unknown as HeroKit3d).heroi.mesh.position.x,
    writeHeroX: (value) => {
      ;(window as unknown as HeroKit3d).heroi.mesh.position.x = value
    },
  })
})

test('Mundo 3D: o personagem a pé da criança vira o jogador nas quatro telas', {
  tag: '@webgl',
}, async ({ page }) => {
  await nativeLab(page, worldProject, {
    global: 'SZWorld3D',
    heroX: () => (window as unknown as World3d).SZWorld3D.playerPos('x'),
    // "Levar o personagem" da criança não vale com o vínculo: a partida decide onde ele fica.
    writeHeroX: (value) => {
      ;(window as unknown as World3d).SZWorld3D.personPlace(value, 0, 0)
    },
  })
  // A foto do mundo saiu: o quadro escondido não fica na página.
  await expect(page.locator('iframe[data-lab-world-photo]')).toHaveCount(0)
})

test('Mundo 3D sem WebGL: o laboratório para na foto do mundo e explica em português', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (/webgl/i.test(type)) return null
      return Reflect.apply(original, this, [type, ...rest])
    } as typeof original
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?multiplayer-lab=1')
  await importProject(page, worldProject)
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'failed', { timeout: 90_000 })
  // Antes das telas, a foto do mundo já não abre: a frase é a do mundo, e o motivo fica em "Detalhes".
  await expect(phase(page)).toHaveText(
    'O laboratório não conseguiu abrir o mundo do projeto para conferir o mapa da partida. Confira se o navegador está com o WebGL ligado. Seu projeto foi preservado.',
  )
  await expect(page.getByRole('dialog').locator('details pre')).toContainText('WebGL')
  await expect(page.getByRole('dialog').locator('details:has(pre)')).not.toHaveAttribute('open', '')
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  await expect(page.locator('iframe[data-lab-world-photo]')).toHaveCount(0)
})

for (const [label, source] of [
  ['Jogo 3D', () => threeDProject],
  ['Jogo 3D Avançado', () => threeDAdvancedProject],
] as const)
  test(`${label} sem WebGL: o laboratório para na hora e explica em português`, async ({
    page,
  }) => {
    test.setTimeout(180_000)
    // Sem WebGL (desligado ou driver bloqueado), o motor não cria a cena: o navegador devolve
    // `null` em vez do contexto, em todas as telas e na prévia do editor.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (/webgl/i.test(type)) return null
        return Reflect.apply(original, this, [type, ...rest])
      } as typeof original
    })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/?multiplayer-lab=1')
    await importProject(page, source())
    await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
    await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
    await expect(phase(page)).toHaveAttribute('data-phase', 'failed', { timeout: 90_000 })
    // A criança vê a frase combinada; o motivo técnico fica só em "Detalhes".
    await expect(phase(page)).toHaveText(
      'Uma das quatro telas não conseguiu abrir o jogo, e a partida de teste parou. Num jogo 3D, confira se o navegador está com o WebGL ligado. Seu projeto foi preservado.',
    )
    await expect(page.getByRole('dialog').locator('details pre')).toContainText('Jogador')
    await expect(page.getByRole('dialog').locator('details:has(pre)')).not.toHaveAttribute(
      'open',
      '',
    )
    await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  })

// MP-36 a MP-38: o toque nos motores 3D. Num aparelho de toque, a tela de cada jogador mostra o
// direcional da partida enquanto a criança controla o próprio personagem, e ele anda pelo kernel.
test.describe('toque nos motores 3D', () => {
  test.use({ hasTouch: true })

  test('Jogo 3D: o direcional de toque move o jogador pela partida', { tag: '@webgl' }, async ({
    page,
  }) => {
    await nativeLab(page, threeDProject, GAME_3D_HERO, 'touch')
  })

  test('Jogo 3D Avançado: o direcional de toque move o jogador pela partida', {
    tag: '@webgl',
  }, async ({ page }) => {
    await nativeLab(
      page,
      threeDAdvancedProject,
      {
        global: 'SZGameKit3D',
        heroX: () => (window as unknown as HeroKit3d).heroi.mesh.position.x,
        writeHeroX: (value) => {
          ;(window as unknown as HeroKit3d).heroi.mesh.position.x = value
        },
      },
      'touch',
    )
  })

  test('Mundo 3D: o direcional de toque move o jogador pela partida', { tag: '@webgl' }, async ({
    page,
  }) => {
    await nativeLab(
      page,
      worldProject,
      {
        global: 'SZWorld3D',
        heroX: () => (window as unknown as World3d).SZWorld3D.playerPos('x'),
        writeHeroX: (value) => {
          ;(window as unknown as World3d).SZWorld3D.personPlace(value, 0, 0)
        },
      },
      'touch',
    )
  })
})
