// Arrasta as peças de todos os jogos das bibliotecas na prévia local, como uma criança: pega cada
// peça por três pontos, com o mouse ou com o dedo, passa pelo palco até um lugar acender e solta ali.
// Diz o jogo em que nada acende, em que soltar no lugar aceso não faz nada, em que o lugar muda
// conforme o ponto em que a peça foi pega, e os erros da página.
//   node tests/visual/arrastar-atividades.mjs --so=<nivel>[:<jogo>] [--toque] [--parte=1/2]
import { chromium } from '@playwright/test'

const opcao = (nome) =>
  process.argv.find((a) => a.startsWith(`--${nome}=`))?.slice(nome.length + 3) ?? ''
const toque = process.argv.includes('--toque')
const base = process.env.ACTIVITY_PREVIEW_URL ?? 'http://127.0.0.1:4328'
const [so, soJogo] = opcao('so').split(':')
const NIVEIS = {
  basico: ['', 13],
  intermediario: ['nivel=intermediario', 13],
  avancado: ['nivel=avancado', 13],
  'financas-basico': ['nivel=financas-basico', 13],
  'financas-intermediario': ['nivel=financas-intermediario', 13],
  'financas-avancado': ['nivel=financas-avancado', 13],
  explorador: ['perfil=explorador', 32],
  'explorador-intermediario': ['perfil=explorador&nivel=intermediario', 32],
  'explorador-avancado': ['perfil=explorador&nivel=avancado', 32],
}
const [query, total] = NIVEIS[so]
const [parte, partes] = (opcao('parte') || '1/1').split('/').map(Number)
let fila = []
for (let jogo = 1; jogo <= total; jogo++)
  if (!soJogo || Number(soJogo) === jogo)
    for (let rodada = 1; rodada <= 3; rodada++) fila.push({ jogo, rodada })

fila = fila.filter((_, i) => i % partes === parte - 1)

const PEGAS = [
  [0.5, 0.5],
  [0.2, 0.25],
  [0.8, 0.75],
]
let quebras = 0

/** As peças que se arrastam agora: caixa, nome e a chave para achá-las de novo. */
const pecas = (page) =>
  page.evaluate(() => {
    const palco = document.querySelector('[data-fg-palco], .fp-decision, .fp-stage')
    if (!palco) return []
    return [
      ...palco.querySelectorAll(
        '[data-fg-item], [style*="touch-action"], .touch-none, [data-drag]',
      ),
    ]
      .filter((el) => !el.disabled && getComputedStyle(el).touchAction === 'none')
      .map((el) => {
        const r = el.getBoundingClientRect()
        return {
          x: r.left,
          y: r.top,
          w: r.width,
          h: r.height,
          nome: el.dataset.fgItem ?? el.getAttribute('aria-label') ?? el.tagName,
        }
      })
      .filter((r) => r.w > 6 && r.h > 6 && r.y + r.h / 2 < innerHeight && r.y > 0)
  })
const estado = (page) =>
  page.evaluate(() => {
    const limpo = document
      .querySelector('[data-fg-palco], .fp-decision, .fp-stage')
      ?.cloneNode(true)
    for (const el of limpo?.querySelectorAll('[data-fg-alvo]') ?? [])
      el.removeAttribute('data-fg-alvo')
    return `${limpo?.innerHTML ?? ''}${document.querySelector('.fg-balloon')?.textContent ?? ''}`
  })
const aceso = (page) =>
  page.evaluate(() => {
    const els = [...document.querySelectorAll('[data-fg-alvo], [data-piece-landing]')]
    if (!els.length) return null
    return els
      .map((el) => {
        const r = el.getBoundingClientRect()
        return `${Math.round(r.left / 4)},${Math.round(r.top / 4)}`
      })
      .join(' ')
  })

async function abrir(page, t) {
  await page.goto(`${base}/?${query}&jogo=${t.jogo}&rodada=${t.rodada}`)
  await page
    .waitForSelector('[data-fg-palco], .fp-decision, .fp-stage', { timeout: 6000 })
    .catch(() => null)
  await page.waitForTimeout(80)
  // No cartão, a peça que se arrasta mora no brinquedo.
  const testar = page.getByRole('button', { name: 'Testar no brinquedo' })
  if (await testar.count()) {
    await testar.click()
    await page.waitForTimeout(150)
  }
}
function dedo(page, cdp) {
  if (!toque)
    return {
      desce: (x, y) => page.mouse.move(x, y).then(() => page.mouse.down()),
      anda: (x, y) => page.mouse.move(x, y),
      solta: () => page.mouse.up(),
    }
  // O toque não aceita ponto fora da tela.
  const manda = (type, pontos) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pontos.map((p) => ({ x: Math.max(1, p.x), y: Math.max(1, p.y) })),
    })
  // O navegador só entrega o movimento do dedo no quadro seguinte.
  const quadro = () =>
    page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))))
  return {
    desce: (x, y) => manda('touchStart', [{ x, y }]),
    anda: (x, y) => manda('touchMove', [{ x, y }]).then(quadro),
    solta: () => manda('touchEnd', []),
  }
}

async function trabalhar() {
  // Um navegador por poucas rodadas: a mesma página pesada aberta centenas de vezes cai por memória.
  while (fila.length) {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      for (let n = 0; n < 5 && fila.length; n++) {
        const t = fila.shift()
        try {
          await rodada(browser, t)
        } catch (falha) {
          if (!/crashed|closed/i.test(String(falha)) || quebras++ > 12) throw falha
          fila.push(t)
          break
        }
      }
    } finally {
      await browser.close().catch(() => {})
    }
  }
}
async function rodada(browser, t) {
  const contexto = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    hasTouch: toque,
    reducedMotion: 'reduce',
  })
  {
    const page = await contexto.newPage()
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message.slice(0, 140)))
    const mao = dedo(page, toque ? await contexto.newCDPSession(page) : null)
    await abrir(page, t)
    const todas = await pecas(page)
    const passo = Math.max(1, Math.floor(todas.length / 3))
    const amostra = todas.filter((_, i) => i % passo === 0).slice(0, 3)
    const problemas = []
    let acendeu = 0
    for (const peca of amostra) {
      let vetor = null
      const lugares = []
      for (const [px, py] of PEGAS) {
        await abrir(page, t)
        const x = peca.x + peca.w * px
        const y = peca.y + peca.h * py
        const antes = await estado(page)
        await mao.desce(x, y)
        if (!vetor) {
          // Passa pelo palco, do mais perto ao mais longe, até um lugar acender.
          const caixa = await page.evaluate(() => {
            const r = (
              document.querySelector('[data-fg-palco], .fp-decision, .fp-stage') ?? document.body
            ).getBoundingClientRect()
            return [r.left, r.top, r.width, Math.min(r.height, innerHeight - r.top - 4)]
          })
          const cx = peca.x + peca.w / 2
          const cy = peca.y + peca.h / 2
          const pontos = []
          for (let i = 0.5; i < 12; i++)
            for (let j = 0.5; j < 9; j++)
              pontos.push([caixa[0] + (caixa[2] * i) / 12 - cx, caixa[1] + (caixa[3] * j) / 9 - cy])
          pontos.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
          await mao.anda(x + 12, y + 2)
          for (const [dx, dy] of pontos) {
            await mao.anda(x + dx, y + dy)
            if (await aceso(page)) {
              // Leva a peça até o meio do lugar que acendeu, como a criança faz.
              const meio = await page.evaluate(() => {
                const r = [
                  ...document.querySelectorAll('[data-fg-alvo], [data-piece-landing]'),
                ].map((el) => el.getBoundingClientRect())
                const e = Math.min(...r.map((q) => q.left))
                const c = Math.min(...r.map((q) => q.top))
                const d = Math.max(...r.map((q) => q.right))
                const b = Math.max(...r.map((q) => q.bottom))
                return [(e + d) / 2, (c + b) / 2]
              })
              vetor = [meio[0] - cx, meio[1] - cy]
              await mao.anda(x + vetor[0], y + vetor[1])
              if (!(await aceso(page))) {
                vetor = [dx, dy]
                await mao.anda(x + dx, y + dy)
              }
              break
            }
          }
        } else {
          await mao.anda(x + vetor[0] / 2, y + vetor[1] / 2)
          await mao.anda(x + vetor[0], y + vetor[1])
        }
        const lugar = await aceso(page)
        await mao.solta()
        await page.waitForTimeout(60)
        if (!vetor) break
        lugares.push(lugar)
        if (lugar && (await estado(page)) === antes)
          problemas.push(`${peca.nome}: soltou no aceso e nada mudou`)
      }
      if (!vetor) problemas.push(`${peca.nome}: nada acendeu`)
      else {
        acendeu++
        if (new Set(lugares).size > 1)
          problemas.push(`${peca.nome}: muda com a pega ${JSON.stringify(lugares).slice(0, 90)}`)
      }
    }
    if (amostra.length || erros.length)
      console.log(
        problemas.length || erros.length ? '!' : ' ',
        `${so} ${t.jogo} r${t.rodada}: ${acendeu}/${amostra.length} peças`,
        [...new Set(problemas)].join(' ; '),
        erros.join(' | '),
      )
    await contexto.close()
  }
}
await Promise.all(Array.from({ length: 2 }, trabalhar))
console.log('fim')
