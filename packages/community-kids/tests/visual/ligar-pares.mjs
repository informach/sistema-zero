// O jogo "Mostre do seu jeito" (12 do Básico da Faísca) com a mão da criança: a linha que começa em
// cima do bichinho, perto dele, rápida ou comprida, o toque num e depois no outro, o segundo dedo e as
// rodinhas. Precisa da prévia no ar (`serve-activity-interactive-preview.ts`).
//   node tests/visual/ligar-pares.mjs [--toque] [--fotos=<pasta>]
import { chromium } from '@playwright/test'

const toque = process.argv.includes('--toque')
const fotos = process.argv.find((a) => a.startsWith('--fotos='))?.slice(8)
const base = process.env.ACTIVITY_PREVIEW_URL ?? 'http://127.0.0.1:4328'
const navegador = await chromium.launch()
let quebras = 0

async function abrir(rodada, tela = { width: 1298, height: 929 }) {
  const contexto = await navegador.newContext({ viewport: tela, hasTouch: toque })
  const page = await contexto.newPage()
  page.on('pageerror', (erro) => {
    quebras++
    console.log(`ERRO DA PÁGINA: ${erro.message}`)
  })
  await page.goto(`${base}/?jogo=12&rodada=${rodada}`)
  const folha = page.locator('svg[role="img"]').first()
  await folha.waitFor()
  await page.waitForTimeout(500)
  const cdp = await contexto.newCDPSession(page)
  const dedo = async (type, pontos) =>
    toque
      ? cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: pontos.map(([x, y], id) => ({ x, y, id })),
        })
      : type === 'touchStart'
        ? page.mouse.move(...pontos[0]).then(() => page.mouse.down())
        : type === 'touchMove'
          ? page.mouse.move(...pontos[0])
          : page.mouse.up()
  const figuras = async () => {
    const caixas = []
    for (const botao of await folha.locator('button').all()) {
      const c = await botao.boundingBox()
      caixas.push([c.x + c.width / 2, c.y + c.height / 2, c.width])
    }
    return caixas
  }
  /** Passa o dedo pelos pontos. `passos`: quantos avisos o navegador dá entre um ponto e outro. */
  const passa = async (pontos, passos = 14) => {
    await dedo('touchStart', [pontos[0]])
    for (let i = 1; i < pontos.length; i++)
      for (let n = 1; n <= passos; n++) {
        const [a, b] = [pontos[i - 1], pontos[i]]
        await dedo('touchMove', [
          [a[0] + ((b[0] - a[0]) * n) / passos, a[1] + ((b[1] - a[1]) * n) / passos],
        ])
      }
    await dedo('touchEnd', [])
    await page.waitForTimeout(60)
  }
  const tracos = (certo = true) =>
    folha
      .locator('polyline, polygon')
      .evaluateAll(
        (els, bom) =>
          els.filter((el) =>
            (bom ? ['#2563eb', '#16a34a'] : ['#e11d48']).includes(el.getAttribute('stroke')),
          ).length,
        certo,
      )
  const fala = () => page.locator('.kz-balao, .fg-balloon').first().innerText()
  return {
    page,
    dedo,
    figuras: await figuras(),
    medir: figuras,
    passa,
    tracos,
    fala,
    fecha: () => contexto.close(),
  }
}
const confere = (nome, ok, extra = '') => {
  if (!ok) quebras++
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome}${extra ? ` · ${extra}` : ''}`)
}
const foto = async (page, nome) => fotos && page.screenshot({ path: `${fotos}/${nome}.png` })

// Os pares: 5 gatinhos em cima (0 a 4) e 4 peixinhos embaixo (5 a 8).
{
  const j = await abrir(3)
  const [g0, g1, g2, g3, g4, p0, p1, p2, p3] = j.figuras
  await j.passa([g0, p0])
  confere('começa em cima do gatinho e termina em cima do peixinho', (await j.tracos()) === 1)
  await j.passa([p1, g1], 2)
  confere('traço rápido, de baixo para cima', (await j.tracos()) === 2)
  await j.passa(
    [
      [g2[0] + 30, g2[1] + 55],
      ...Array.from({ length: 30 }, (_, i) => [g2[0] + (i % 2 ? 150 : -150), g2[1] + 60 + i * 3]),
      p2,
    ],
    8,
  )
  confere('traço comprido, com muitas voltas', (await j.tracos()) === 3)
  await j.passa([g3], 1)
  confere(
    'um toque só escolhe o bichinho',
    (await j.page.locator('svg button[aria-pressed="true"]').count()) === 1,
  )
  await j.passa([p3], 1)
  confere('o toque no outro liga os dois', (await j.tracos()) === 4, await j.fala())
  await foto(j.page, 'pares-completos')
  const mais = await j.page.locator('[aria-label="Quem tem mais?"]').count()
  confere('com todos os peixinhos ligados, a pergunta aparece', mais === 1)
  // Com a pergunta na tela a folha encolhe: mede as figuras de novo.
  const agora = await j.medir()
  await j.passa([agora[4], agora[5]])
  confere(
    'quem já tem par não ganha outro',
    (await j.tracos()) === 4 && (await j.fala()).includes('Esse já tem par'),
    await j.fala(),
  )
  await j.fecha()
}
{
  const j = await abrir(3)
  const [g0, g1, , , , p0] = j.figuras
  for (const [nome, dx, dy] of [
    ['à esquerda', -45, 0],
    ['à direita', 45, 0],
    ['embaixo', 0, 52],
    ['em cima', 0, -52],
    ['na orelha', 18, -20],
  ]) {
    await j.passa([[g0[0] + dx, g0[1] + dy], p0])
    confere(`começa ${nome} do gatinho`, (await j.tracos()) === 1)
    const apaga = j.page.getByRole('button', { name: 'Apagar tudo' })
    if (await apaga.isEnabled()) await apaga.click()
  }
  await j.passa([g0, g1])
  confere(
    'gatinho com gatinho não vale e o Zappy explica',
    (await j.tracos()) === 0,
    await j.fala(),
  )
  await j.passa([g0, [g0[0] + 60, (g0[1] + p0[1]) / 2]])
  confere(
    'linha solta no meio não vale e o Zappy explica',
    (await j.tracos()) === 0,
    await j.fala(),
  )
  await j.dedo('touchStart', [g0])
  await j.dedo('touchMove', [[g0[0] - 20, g0[1] + 60]])
  await j.dedo('touchMove', [p0])
  await j.page.waitForTimeout(60)
  confere(
    'os dois acendem enquanto a linha passa',
    (await j.page.locator('svg [data-fg-alvo]').count()) === 2,
  )
  await foto(j.page, 'linha-na-mao')
  if (toque) {
    // A palma encosta e sai: a linha continua com o primeiro dedo.
    await j.dedo('touchStart', [p0, [g1[0] + 200, g1[1] + 120]])
    await j.dedo('touchMove', [p0, [g1[0] + 210, g1[1] + 140]])
    await j.dedo('touchEnd', [p0])
    await j.page.waitForTimeout(60)
  }
  await j.dedo('touchEnd', [])
  await j.page.waitForTimeout(60)
  confere('a linha chega ao peixinho', (await j.tracos()) === 1)
  await j.fecha()
}
// As rodinhas de 2 maçãs: (140,190), (290,230), (520,170), (700,250), (220,440), (600,450).
{
  const j = await abrir(1)
  const [a, b, c, d] = j.figuras
  const raio = a[2] * 0.62
  const roda = (x, y, rx, ry, n, giro = 0) =>
    Array.from({ length: n + 1 }, (_, i) => [
      x + rx * Math.cos(giro + (i * 2 * Math.PI) / n),
      y + ry * Math.sin(giro + (i * 2 * Math.PI) / n),
    ])
  const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const larga = Math.abs(b[0] - a[0]) / 2 + raio
  await j.passa(roda(...meio, larga, raio * 1.5, 16), 2)
  confere('rodinha em volta de duas maçãs', (await j.tracos()) === 1, await j.fala())
  const outra = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]
  const volta = roda(...outra, Math.abs(d[0] - c[0]) / 2 + raio, raio * 1.7, 14)
  // Sai de cima da maçã, como a mão da criança costuma fazer.
  await j.passa([c, ...volta.slice(7), ...volta.slice(1, 8)], 2)
  confere('rodinha que começa em cima da maçã', (await j.tracos()) === 2, await j.fala())
  await foto(j.page, 'rodinhas')
  const antes = (await j.tracos()) + (await j.tracos(false))
  await j.passa(
    [
      [outra[0], outra[1] + 150],
      [outra[0] + 60, outra[1] + 160],
    ],
    6,
  )
  confere(
    'risco sem maçã dentro não fica na folha',
    (await j.tracos()) + (await j.tracos(false)) === antes,
    await j.fala(),
  )
  await j.fecha()
}
// No celular em pé a folha fica de pé.
{
  const j = await abrir(3, { width: 390, height: 844 })
  const [g0, , , , , p0] = j.figuras
  await j.passa([g0, p0])
  confere('no celular em pé, de cima de um até o outro', (await j.tracos()) === 1)
  await foto(j.page, 'celular')
  await j.fecha()
}
await navegador.close()
console.log(quebras ? `${quebras} falhas` : 'tudo certo')
process.exit(quebras ? 1 : 0)
