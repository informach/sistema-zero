import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, expect, firefox, webkit } from '@playwright/test'
import { generateProjectFiles } from '../../src/generators/project'
import { normalizeSZIR, SZIRV2Schema } from '../../src/ir'
import { trainingGameExamples } from '../../src/official-extensions/training-game/examples'
import { trainingGameRuntime } from '../../src/official-extensions/training-game/runtime'
import { parseJS } from '../../src/parsers/js'

const name = process.env.TRAINING_BROWSER ?? 'chromium'
if (!['chromium', 'firefox', 'webkit'].includes(name)) throw Error('Navegador desconhecido')
const engine = name === 'webkit' ? webkit : name === 'firefox' ? firefox : chromium
const output = join(process.env.RUNNER_TEMP ?? '/tmp', 'training-game', name)
await mkdir(output, { recursive: true })
const browser = await engine.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
const errors: string[] = []
page.on('pageerror', (error) => errors.push(error.message))
const results: { scenario: string; viewport?: string }[] = []
async function mount(source: string) {
  const ir = SZIRV2Schema.parse(
    normalizeSZIR({
      html: [],
      css: [],
      js: parseJS(source),
      extensions: [{ extensionId: 'jogo-de-treino' }],
    }),
  )
  await page.goto('about:blank')
  await page.setContent(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"></head><body></body></html>',
  )
  await page.addScriptTag({ content: trainingGameRuntime })
  await page.addScriptTag({
    content: generateProjectFiles({ ir, projectName: 'Qualificação do treino' })['script.js'],
  })
  await expect(page.locator('.szt')).toBeVisible()
  await expect(page.locator('.szt-warn')).toHaveCount(0)
}
const game = (rule: string, mechanic: string, size = 4) =>
  `SZTreino.jogo({ regra: function () { ${rule} }, rodadas: function () { SZTreino.responder(${JSON.stringify(mechanic)}, ${size}); SZTreino.rodadas(1); } });`
async function passed(scenario: string, message = 'Isso!') {
  await expect(page.locator('.szt-msg[role="status"]')).toContainText(message)
  results.push({ scenario })
}

try {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport)
    for (const example of trainingGameExamples) {
      await page.goto('about:blank')
      await page.setContent('<!doctype html><html lang="pt-BR"><head></head><body></body></html>')
      await page.addScriptTag({ content: trainingGameRuntime })
      await page.addScriptTag({
        content: generateProjectFiles({ ir: example.ir, projectName: example.name })['script.js'],
      })
      await expect(page.locator('.szt')).toBeVisible()
      await expect(page.locator('.szt-warn')).toHaveCount(0)
      const fits = await page
        .locator('.szt')
        .evaluate((root) => root.scrollWidth <= root.clientWidth + 1)
      expect(fits, `${example.name}: sem corte horizontal`).toBe(true)
      results.push({
        scenario: `Exemplo: ${example.name}`,
        viewport: `${viewport.width}x${viewport.height}`,
      })
      if (example === trainingGameExamples[0])
        await page.screenshot({
          path: join(output, `grupos-${viewport.width}.png`),
          fullPage: true,
        })
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await mount(
    'SZTreino.jogo({ visual: function () { SZTreino.cenario("pronta:espaco"); }, regra: function () { SZTreino.mostrar("numero", 25, ""); SZTreino.certa(25); } });',
  )
  await expect(page.locator('.szp-number')).toHaveCSS('color', 'rgb(20, 45, 83)')
  await page.screenshot({ path: join(output, 'cenario-escuro.png'), fullPage: true })
  results.push({ scenario: 'Contraste da peça numérica em cenário escuro' })
  await mount(
    'SZTreino.jogo({ visual: function () { SZTreino.cenario("pronta:espaco"); }, regra: function () { SZTreino.cena("1", "Uma situação para pensar"); SZTreino.escolha("Pedir ajuda", "fim", "boa"); }, rodadas: function () { SZTreino.responder("historia", 2); } });',
  )
  for (const selector of ['.szm-story', '.szm-choice'])
    await expect(page.locator(selector)).toHaveCSS('color', 'rgb(20, 45, 83)')
  results.push({ scenario: 'Contraste da história em cenário escuro' })
  await mount(game('SZTreino.certa(2);', 'tocar'))
  const wrong = page.locator('.szt-answers button').filter({ hasNotText: /^2$/ }).first()
  await wrong.focus()
  await wrong.click()
  expect(await page.locator('.szt').evaluate((root) => root.contains(document.activeElement))).toBe(
    true,
  )
  await page.getByRole('button', { name: '2', exact: true }).click()
  await passed('Tocar e manter foco após erro')

  await mount(game('SZTreino.sequencia(1, 1);', 'sequencia'))
  await page.getByRole('button', { name: '6', exact: true }).click()
  await passed('Sequência', 'Encaixou! Lá vai o trem!')
  await mount(game('SZTreino.ordenarNumeros(3, 1, 3);', 'ordenar'))
  for (const number of ['1', '2', '3'])
    await page.getByRole('button', { name: number, exact: true }).click()
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await passed('Ordenar', 'Isso! Na ordem certa.')
  await mount(
    game(
      'SZTreino.separar(2, "vermelho, azul"); SZTreino.caixa("A", SZTreino.itemTem("vermelho")); SZTreino.resto("B");',
      'caixas',
    ),
  )
  for (const [item, box] of [
    ['vermelho', 'A'],
    ['azul', 'B'],
  ]) {
    await page.getByRole('button', { name: `Item ${item}`, exact: true }).click()
    await page.getByRole('button', { name: `Cesto ${box}`, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await passed('Caixas por toque')
  await mount(game('SZTreino.certa(-2.5);', 'reta'))
  await page.getByRole('button', { name: '−2,5', exact: true }).click()
  await passed('Reta com valor negativo e decimal')
  await mount(game('SZTreino.certa(0.3); SZTreino.pecasParaMontar("0.1,0.2");', 'montar'))
  await page.getByRole('button', { name: 'Pôr uma peça de 0,10', exact: true }).click()
  await page.getByRole('button', { name: 'Pôr uma peça de 0,20', exact: true }).click()
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await passed('Montar soma decimal')
  await mount(
    game(
      'SZTreino.malha(2,2); SZTreino.roboInicio(1,1); SZTreino.tesouro(2,1); SZTreino.parede(1,2); SZTreino.comandosRobo("se");',
      'caminho',
    ),
  )
  await page
    .getByRole('button', { name: 'Se houver parede à direita, andar para baixo', exact: true })
    .click()
  await page.getByRole('button', { name: 'Andar', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('O robô chegou ao tesouro')
  results.push({ scenario: 'Robô com condição' })
  await mount(game('SZTreino.certa(false);', 'vf'))
  await page.getByRole('button', { name: 'Falso', exact: true }).click()
  await passed('Verdadeiro ou falso')
  await mount(
    game(
      'SZTreino.cena("constructor", "O que fazer?"); SZTreino.escolha("Pedir ajuda", "fim", "boa");',
      'historia',
    ),
  )
  await page.getByRole('button', { name: 'Pedir ajuda', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Boa escolha')
  results.push({ scenario: 'História com nome livre' })

  await mount(game('SZTreino.certa(-2.5);', 'digitar'))
  for (const label of ['Trocar o sinal', '2', 'Vírgula decimal', '5'])
    await page.getByRole('button', { name: label, exact: true }).click()
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await passed('Digitar pelo teclado de toque')
  await page.getByRole('button', { name: 'Pausar o jogo', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Em pausa' })
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    expect(await dialog.evaluate((root) => root.contains(document.activeElement))).toBe(true)
  }
  await page.getByRole('button', { name: 'Som: ligado', exact: true }).click()
  await page.getByRole('button', { name: 'Modo calmo: desligado', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Jogar de novo', exact: true })).toBeVisible({
    timeout: 6000,
  })
  await page.getByRole('button', { name: 'Jogar de novo', exact: true }).click()
  await page.getByRole('button', { name: 'Pausar o jogo', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Som: desligado', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Modo calmo: ligado', exact: true })).toBeVisible()
  await page.screenshot({ path: join(output, 'pausa.png'), fullPage: true })
  results.push({ scenario: 'Pausa por teclado, retorno e preferências no reinício' })
  // Jogos normais e lotados. Cada primeiro toque é feito com o teclado,
  // sem depender de imagens ou fontes externas.
  const tasks: Record<string, [string, string?]> = {
    tocar: ['SZTreino.certa(12); SZTreino.mostrar("grupos",3,4);'],
    sequencia: ['SZTreino.sequencia(2,2);', 'SZTreino.padrao("azul,verde,rosa,amarelo");'],
    ordenar: ['SZTreino.ordenarNumeros(3,1,3);', 'SZTreino.ordenarNumeros(8,1,40);'],
    reta: ['SZTreino.certa(7);', 'SZTreino.certa(-1.1);'],
    digitar: ['SZTreino.certa(42);', 'SZTreino.certa(-15.75);'],
    montar: ['SZTreino.certa(8); SZTreino.pecasParaMontar("1,2,5,10");'],
    vf: [
      'SZTreino.certa(true);',
      'SZTreino.perguntar("Quando a gente junta seis grupos com sete em cada um, encontramos o mesmo resultado que sete grupos com seis?"); SZTreino.certa(true);',
    ],
    caixas: [
      'SZTreino.separar(2,"laranja, uva"); SZTreino.caixa("A",SZTreino.itemTem("uva")); SZTreino.resto("B");',
      'SZTreino.separar(8,"mochila pequena, mochila grande, mala grande, mala pequena, mala verde, mala azul, mochila amarela, mochila vermelha"); SZTreino.caixa("A",SZTreino.itemTem("grande")); SZTreino.caixa("B",SZTreino.itemTem("pequena")); SZTreino.resto("C");',
    ],
    caminho: [
      'SZTreino.malha(3,4); SZTreino.roboInicio(1,1); SZTreino.tesouro(3,4);',
      'SZTreino.malha(6,6); SZTreino.roboInicio(1,1); SZTreino.tesouro(6,6); SZTreino.comandosRobo("repetir");',
    ],
    historia: [
      'SZTreino.cena("1","O que fazer?"); SZTreino.escolha("Pedir ajuda","fim","boa");',
      'SZTreino.cena("1","Ela está em dúvida. Como ajudar?",{cara:"duvida",junto:"pronta:coruja"}); SZTreino.escolha("Conversar","fim","boa"); SZTreino.escolha("Chamar alguém","fim","boa"); SZTreino.escolha("Pedir ajuda","fim","boa"); SZTreino.escolha("Ouvir","fim","boa");',
    ],
  }
  await page.context().setOffline(true)
  for (const [width, height] of [
    [320, 640],
    [390, 640],
    [560, 700],
    [1024, 768],
    [1013, 720],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    for (const full of [false, true]) {
      await page.emulateMedia({ reducedMotion: full ? 'reduce' : 'no-preference' })
      for (const [id, [intro, dense]] of Object.entries(tasks)) {
        const scenario = id + (full ? ' cheio' : ' normal')
        await mount(game(full ? (dense ?? intro) : intro, id, full ? 8 : 4))
        const board = page.locator('.szt')
        const outside = await board.evaluate((el) =>
          [...el.querySelectorAll('button:not([disabled])')]
            .filter((b) => {
              const r = b.getBoundingClientRect()
              return (
                r.width &&
                r.height &&
                (r.left < -1 ||
                  r.right > innerWidth + 1 ||
                  r.top < -1 ||
                  r.bottom > innerHeight + 1)
              )
            })
            .map((b) => b.getAttribute('aria-label') || b.textContent),
        )
        if (outside.length) errors.push([scenario, width, height, ...outside].join(' '))
        const target = board.locator('button:visible:enabled').last()
        await target.focus()
        await page.keyboard.press('Enter')
        await expect(board).toBeVisible()
        results.push({ scenario, viewport: width + 'x' + height })
      }
    }
  }
  expect(errors).toEqual([])
  console.log(JSON.stringify({ browser: name, scenarios: results.length, errors, results }))
} finally {
  await writeFile(
    join(output, 'result.json'),
    JSON.stringify({ browser: name, results, errors }, null, 2),
  )
  await browser.close()
}
