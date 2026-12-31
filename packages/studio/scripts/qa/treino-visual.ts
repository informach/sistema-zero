import { mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { chromium, expect } from '@playwright/test'
import { FONTE } from '../../src/official-extensions/gameUiFonts/baloo2'
import { trainingGameRuntime } from '../../src/official-extensions/training-game/runtime'

const dir = 'fotos-treino'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1013, height: 720 }, offline: true })
const session = await page.context().newCDPSession(page)
await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
const errors: string[] = []
page.on('pageerror', (err) => errors.push(err.message))
const times: Record<string, number> = {}
const rules: Record<string, string> = {
  tocar: 'g.certa(12);g.mostrar("grupos",3,4)',
  sequencia: 'g.sequencia(2,2)',
  ordenar: 'g.ordenarNumeros(4,1,25)',
  caixas:
    'g.separar(2,"mochila grande,mala pequena,mochila pequena,mala grande");g.caixa("A",g.itemTem("grande"));g.resto("B")',
  reta: 'g.certa(7)',
  montar: 'g.certa(8);g.pecasParaMontar("1,2,5,10")',
  caminho:
    'g.malha(3,5);g.roboInicio(1,1);g.tesouro(3,4);g.parede(1,4);g.parede(2,1);g.parede(2,2)',
  vf: 'g.certa(42);g.mostrar("numero","6 × 7","")',
  digitar: 'g.certa(42);g.perguntar("Quanto dá 7 vezes 6?")',
  historia:
    'g.cena("1","Você é a Nina. Treinou muito e perdeu a corrida. Que raiva!");g.escolha("Jogar o tênis longe","2","repensar");g.escolha("Contar pra alguém","3","boa");g.cena("2","O tênis voou longe, e a raiva continuou.");g.cena("3","Você contou tudo. A raiva foi ficando menor.");g.escolha("Pensar no próximo treino","fim","boa")',
}
const scenes: Record<string, string> = { caixas: 'aeroporto', caminho: 'espaco', historia: 'pista' }
async function openGame(type: string, rule = rules[type]) {
  await page.goto('about:blank')
  await page.setContent(
    `<!doctype html><html lang="pt-BR"><style>@font-face{font-family:Baloo; font-weight:400 800;src:url(data:font/woff2;base64,${FONTE.base64})}</style><body></body></html>`,
  )
  await page.addScriptTag({
    content: `window.SZGameUIFont={family:'Baloo'};performance.mark('engine');${trainingGameRuntime}
SZTreino.runProject(function(){var g=SZTreino;g.jogo({visual:function(){g.cenario('pronta:${scenes[type] || 'feira'}');g.personagem('pronta:${type === 'caixas' ? 'aviao' : type === 'historia' ? 'gata' : 'robo'}')},regra:function(){${rule}},rodadas:function(){g.responder('${type}',4);g.rodadas(${type === 'historia' ? 2 : 3})}})})`,
  })
  times[type] = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return performance.measure('paint', 'engine').duration
  })
  await expect(page.locator('.szt')).toBeVisible()
  await expect(page.locator('.szt-warn')).toHaveCount(0)
}
async function photo(key: string) {
  await page.screenshot({ path: dir + '/' + key + '.png' })
}
try {
  for (const type of Object.keys(rules)) {
    await openGame(type)
    await photo(type)
  }
  const pieces: Record<string, (number | string)[]> = {
    grupos: [3, 4],
    quadroDez: [7, 10],
    reta: [3, 8],
    contas: [24, 3],
    baseDez: [134, 0],
    dinheiro: [17, 0],
    relogio: [8, 30],
    fracao: [3, 8],
    balanca: [12, 7],
    malha: [4, 5],
    plano: [3, 2],
    formas: [5, 3],
    grafico: ['3,5,2', 0],
    roleta: [6, 0],
    binario: [13, 4],
    numero: [42, 0],
  }
  for (const [name, [a, b]] of Object.entries(pieces)) {
    await openGame('tocar', `g.mostrar("${name}",${JSON.stringify(a)},${b});g.certa(12)`)
    await photo('peca-' + name)
  }
  const touch = await page.evaluate(async () => {
    const t = performance.now()
    document.querySelector<HTMLButtonElement>('.szt-answers button')?.click()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return performance.now() - t
  })
  const metrics = {
    bytes: Buffer.byteLength(trainingGameRuntime),
    gzip: gzipSync(trainingGameRuntime).length,
    ms4x: times,
    touch,
    errors,
  }
  console.log(metrics)
  await writeFile(dir + '/medidas.json', JSON.stringify(metrics, null, 2))
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
