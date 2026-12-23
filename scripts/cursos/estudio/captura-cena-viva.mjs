/**
 * Lê o Estúdio da Cena Viva aberto no navegador e guarda cada peça da tela como desenho: a base, as
 * gavetas, os blocos, os menus e o palco. Quem vira SVG do acervo é o `arte_cena_viva.py`.
 *
 *   cd packages/studio && bun run dev -- --port 5193 --host 127.0.0.1 --strictPort
 *   node scripts/cursos/estudio/captura-cena-viva.mjs .cache/estudio-aulas/cena-viva.json
 *
 * Nada aqui é imitação: posições, cores, contornos e ícones são os que o editor desenhou. Mudou o
 * editor, rode de novo.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const base = process.env.PLAYGROUND ?? 'http://127.0.0.1:5193'
// Com nomes de curso no fim, refaz só esses e mantém os outros como estavam.
const [saida, ...so] = process.argv.slice(2)

/** Roda dentro da página: devolve os desenhos de uma raiz, em coordenadas da janela. */
function desenhar({ seletor, fora = [], indice = 0, naoEntrar = [] }) {
  const saida = []
  const num = (v) => Number.parseFloat(v) || 0
  const tinteiro = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  /** Qualquer cor do CSS (rgb, oklab, color-mix já resolvido) em hexadecimal e opacidade. */
  const cor = (c) => {
    if (!c || c === 'none' || c.startsWith('url')) return null
    let v = /rgba?\(([^)]+)\)/
      .exec(c)?.[1]
      .split(/[ ,/]+/)
      .map(Number)
    if (!v) {
      tinteiro.clearRect(0, 0, 1, 1)
      tinteiro.fillStyle = c
      tinteiro.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = tinteiro.getImageData(0, 0, 1, 1).data
      v = [r, g, b, a / 255]
    }
    const [r, g, b, a = 1] = v
    return a
      ? { c: `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`, a }
      : null
  }
  const FORMAS = {
    path: ['d'],
    rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
    circle: ['cx', 'cy', 'r'],
    ellipse: ['cx', 'cy', 'rx', 'ry'],
    line: ['x1', 'y1', 'x2', 'y2'],
    polyline: ['points'],
    polygon: ['points'],
  }
  const ehFora = (el) => fora.some((s) => el.matches?.(s))
  const herdado = (el, nome, padrao) => {
    for (let e = el; e?.getAttribute; e = e.parentElement) {
      const v = e.style?.getPropertyValue(nome) || e.getAttribute(nome)
      if (v && v !== 'inherit') return v
    }
    return padrao
  }
  const alfa = (el) => {
    let a = 1
    for (let e = el; e?.getAttribute; e = e.parentElement)
      a *= Number(e.getAttribute('opacity') ?? 1)
    return a
  }
  /** Um SVG fora da página (o endereço data: de um ícone), com a matriz de quem o mostra. */
  function deTexto(texto, x, y, w, h, matriz) {
    const doc = new DOMParser().parseFromString(texto, 'image/svg+xml')
    const visitar = (el, m) => {
      const t = el.getAttribute('transform')
      if (t) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        g.setAttribute('transform', t)
        const c = g.transform.baseVal.consolidate()
        if (c) m = m.multiply(DOMMatrix.fromMatrix(c.matrix))
      }
      if (el.localName === 'svg') {
        const vb = (
          el.getAttribute('viewBox') ??
          `0 0 ${num(el.getAttribute('width')) || w} ${num(el.getAttribute('height')) || h}`
        )
          .split(/[ ,]+/)
          .map(Number)
        const raiz = el === doc.documentElement
        const [ex, ey] = raiz ? [x, y] : [num(el.getAttribute('x')), num(el.getAttribute('y'))]
        const [ew, eh] = raiz
          ? [w, h]
          : [num(el.getAttribute('width')) || vb[2], num(el.getAttribute('height')) || vb[3]]
        const k = Math.min(ew / vb[2], eh / vb[3])
        m = m
          .translate(ex + (ew - vb[2] * k) / 2, ey + (eh - vb[3] * k) / 2)
          .scale(k)
          .translate(-vb[0], -vb[1])
      }
      if (['defs', 'clipPath', 'mask', 'title'].includes(el.localName)) return
      if (el.localName === 'text') {
        saida.push({
          t: 'text',
          texto: el.textContent,
          x: num(el.getAttribute('x')),
          y: num(el.getAttribute('y')),
          tam: num(herdado(el, 'font-size', '16')),
          peso: herdado(el, 'font-weight', '700'),
          familia: herdado(el, 'font-family', ''),
          base: herdado(el, 'dominant-baseline', null),
          ancora: herdado(el, 'text-anchor', 'start'),
          fill: herdado(el, 'fill', '#000'),
          m: [m.a, m.b, m.c, m.d, m.e, m.f],
        })
        return
      }
      if (el.localName === 'image') {
        const href =
          el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
        if (href?.startsWith('data:image/svg'))
          deTexto(
            dados(href),
            num(el.getAttribute('x')),
            num(el.getAttribute('y')),
            num(el.getAttribute('width')),
            num(el.getAttribute('height')),
            m,
          )
      }
      if (FORMAS[el.localName]) {
        const fill = herdado(el, 'fill', '#000')
        const stroke = herdado(el, 'stroke', 'none')
        saida.push({
          t: el.localName,
          a: Object.fromEntries(
            FORMAS[el.localName]
              .filter((n) => el.hasAttribute(n))
              .map((n) => [n, el.getAttribute(n)]),
          ),
          fill,
          stroke,
          sw: num(herdado(el, 'stroke-width', '1')),
          cap: herdado(el, 'stroke-linecap', 'butt'),
          join: herdado(el, 'stroke-linejoin', 'miter'),
          dash: herdado(el, 'stroke-dasharray', null),
          regra: herdado(el, 'fill-rule', null),
          op: alfa(el) * num(herdado(el, 'fill-opacity', '1')),
          m: [m.a, m.b, m.c, m.d, m.e, m.f],
        })
      }
      for (const f of el.children) visitar(f, m)
    }
    visitar(doc.documentElement, matriz)
  }
  const dados = (href) => {
    const [cab, corpo] = [href.slice(0, href.indexOf(',')), href.slice(href.indexOf(',') + 1)]
    return cab.includes('base64')
      ? new TextDecoder().decode(Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0)))
      : decodeURIComponent(corpo)
  }
  const deUrl = (v) =>
    /url\("?(data:image\/svg(?:\\"|[^"])*)"?\)/.exec(v ?? '')?.[1]?.replace(/\\"/g, '"')
  function letras(no, c, svg) {
    const faixa = document.createRange()
    faixa.selectNodeContents(no)
    const r = faixa.getBoundingClientRect()
    const dono = no.nodeType === 1 ? no : no.parentElement
    // Nome só para o leitor de tela: a caixa dele tem um pixel.
    if (!r.width || !no.textContent.trim() || (!svg && dono.getBoundingClientRect().height <= 2))
      return
    let texto = no.textContent.trim()
    if (c.textTransform === 'capitalize') texto = texto.replace(/(^|\s)\S/g, (l) => l.toUpperCase())
    const tinta = cor(svg ? c.fill : c.color)
    if (tinta)
      saida.push({
        t: 'letras',
        texto,
        sombra: svg && c.filter.includes('drop-shadow'),
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        tam: num(c.fontSize),
        peso: c.fontWeight,
        familia: c.fontFamily,
        fill: tinta.c,
        op: tinta.a,
      })
  }
  function caixaDe(r, c) {
    const f = cor(c.backgroundColor)
    const raio = Math.min(
      num(c.borderTopLeftRadius) + (c.borderTopLeftRadius.endsWith('%') ? r.width : 0),
      r.width / 2,
      r.height / 2,
    )
    const lado = (v) => Math.min(num(v), r.width / 2, r.height / 2)
    const quatro = [
      c.borderTopLeftRadius,
      c.borderTopRightRadius,
      c.borderBottomRightRadius,
      c.borderBottomLeftRadius,
    ].map(lado)
    const cantos = new Set(quatro).size > 1 ? quatro : null
    const inicio = saida.length
    if (f)
      saida.push({
        t: 'caixa',
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        r: raio,
        cantos,
        fill: f.c,
        op: f.a,
      })
    for (const s of c.boxShadow.matchAll(
      /(rgba?\([^)]+\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px( inset)?/g,
    )) {
      const t = cor(s[1])
      if (!t || num(s[4]) > 0) continue
      if (s[6] && num(s[5]))
        saida.push({
          t: 'borda',
          x: r.x,
          y: r.y,
          w: r.width,
          h: r.height,
          r: raio,
          sw: num(s[5]),
          stroke: t.c,
          op: t.a,
          tracejada: false,
        })
      else if (s[6])
        saida.push({
          t: 'degrau',
          x: r.x,
          y: r.y,
          w: r.width,
          h: r.height,
          r: raio,
          dy: num(s[3]),
          fill: t.c,
          op: t.a,
        })
      else
        saida.splice(inicio, 0, {
          t: 'caixa',
          x: r.x + num(s[2]) - num(s[5]),
          y: r.y + num(s[3]) - num(s[5]),
          w: r.width + 2 * num(s[5]),
          h: r.height + 2 * num(s[5]),
          r: raio + num(s[5]),
          fill: t.c,
          op: t.a,
        })
    }
    const lados = ['Top', 'Right', 'Bottom', 'Left'].map((l) =>
      c[`border${l}Style`] === 'none' ? 0 : num(c[`border${l}Width`]),
    )
    const b = cor(c.borderTopColor)
    if (lados.every((l) => l > 0) && b)
      saida.push({
        t: 'borda',
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        r: raio,
        sw: lados[0],
        cantos,
        stroke: b.c,
        op: b.a,
        tracejada: c.borderTopStyle === 'dashed',
      })
    else
      for (const [i, l] of ['Top', 'Right', 'Bottom', 'Left'].entries()) {
        const cl = cor(c[`border${l}Color`])
        if (!lados[i] || !cl) continue
        const w = lados[i]
        saida.push({
          t: 'caixa',
          x: i === 1 ? r.right - w : r.x,
          y: i === 2 ? r.bottom - w : r.y,
          w: i % 2 ? w : r.width,
          h: i % 2 ? r.height : w,
          r: 0,
          fill: cl.c,
          op: cl.a,
        })
      }
    const fundo = deUrl(c.backgroundImage)
    if (fundo) {
      const [bw, alto] = c.backgroundSize.split(',')[0].split(' ').map(num)
      const bh = alto || bw
      const [w, h] = bw ? [bw, bh] : [r.width, r.height]
      deTexto(
        dados(fundo),
        r.x + (r.width - w) / 2,
        r.y + (r.height - h) / 2,
        w,
        h,
        new DOMMatrix(),
      )
    }
  }
  function andar(el) {
    if (ehFora(el)) return
    const c = getComputedStyle(el)
    if (c.display === 'none' || c.visibility === 'hidden' || num(c.opacity) === 0) return
    const inicio = saida.length
    if (el instanceof SVGElement) {
      if (['defs', 'clipPath', 'mask', 'title', 'pattern'].includes(el.localName)) return
      const m = el.getScreenCTM?.()
      const matriz = m && [m.a, m.b, m.c, m.d, m.e, m.f]
      if (FORMAS[el.localName]) {
        const b = el.getBBox()
        const f = cor(c.fill)
        const s = cor(c.stroke)
        if ((b.width || b.height) && (f || s) && !c.fill.startsWith('url'))
          saida.push({
            t: el.localName,
            a: {
              ...Object.fromEntries(
                FORMAS[el.localName]
                  .filter((n) => el.hasAttribute(n))
                  .map((n) => [n, el.getAttribute(n)]),
              ),
              ...(el.localName === 'rect'
                ? {
                    x: String(b.x),
                    y: String(b.y),
                    width: String(b.width),
                    height: String(b.height),
                    rx: c.rx === 'auto' ? el.getAttribute('rx') : String(num(c.rx)),
                    ry: c.ry === 'auto' ? el.getAttribute('ry') : String(num(c.ry)),
                  }
                : {}),
            },
            fill: f?.c ?? 'none',
            stroke: s?.c ?? 'none',
            sw: num(c.strokeWidth),
            cap: c.strokeLinecap,
            join: c.strokeLinejoin,
            dash: c.strokeDasharray === 'none' ? null : c.strokeDasharray,
            regra: c.fillRule,
            op: f ? f.a * num(c.fillOpacity) : s.a * num(c.strokeOpacity),
            m: matriz,
            degrau: c.filter.includes('sz-cv-fundo'),
          })
      } else if (el.localName === 'image') {
        const href =
          el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href')
        if (href?.startsWith('data:image/svg'))
          deTexto(
            dados(href),
            num(el.getAttribute('x')),
            num(el.getAttribute('y')),
            num(el.getAttribute('width')),
            num(el.getAttribute('height')),
            DOMMatrix.fromMatrix(m),
          )
      } else if (el.localName === 'text') {
        for (const no of el.childNodes)
          letras(no, no.nodeType === 1 ? getComputedStyle(no) : c, true)
        return
      }
    } else {
      const r = el.getBoundingClientRect()
      if (r.width && r.height) caixaDe(r, c)
      if (el.localName === 'img') {
        const src = el.currentSrc || el.src
        if (src.startsWith('data:image/svg')) {
          const canto = num(c.borderTopLeftRadius)
          if (canto) saida.push({ t: 'recorte', x: r.x, y: r.y, w: r.width, h: r.height, r: canto })
          // A miniatura de cenário mostra o meio do desenho (object-fit: cover).
          const cobre =
            c.objectFit === 'cover' && el.naturalWidth
              ? Math.max(r.width / el.naturalWidth, r.height / el.naturalHeight)
              : 0
          const [w, h] = cobre
            ? [el.naturalWidth * cobre, el.naturalHeight * cobre]
            : [r.width, r.height]
          deTexto(
            dados(src),
            r.x + (r.width - w) / 2,
            r.y + (r.height - h) / 2,
            w,
            h,
            new DOMMatrix(),
          )
          if (canto) saida.push({ t: 'fim-do-recorte' })
        } else saida.push({ t: 'falta', o: src.slice(0, 80) })
      }
      for (const p of ['::before', '::after']) {
        const pc = getComputedStyle(el, p)
        if (pc.content === 'none' || pc.content === 'normal' || pc.display === 'none') continue
        const [w, h] = [num(pc.width), num(pc.height)]
        const seta = cor(pc.borderLeftColor)
        if (!cor(pc.borderTopColor) && num(pc.borderTopWidth) && num(pc.borderLeftWidth) && seta) {
          const [l, a] = [num(pc.borderLeftWidth), num(pc.borderTopWidth)]
          const [x, y] = [
            r.right - num(c.borderRightWidth) - num(c.paddingRight) - l,
            r.y + r.height / 2,
          ]
          saida.push({
            t: 'path',
            a: { d: `M${x} ${y - a}L${x + l} ${y}L${x} ${y + a}Z` },
            fill: seta.c,
            stroke: 'none',
            op: num(pc.opacity),
            m: [1, 0, 0, 1, 0, 0],
          })
        }
        const bola = cor(pc.backgroundColor)
        if (bola && w && w === h && num(pc.borderTopLeftRadius) && pc.maskImage === 'none') {
          const x = r.x + num(c.paddingLeft) + num(c.borderLeftWidth)
          saida.push({
            t: 'caixa',
            x,
            y: r.y + (r.height - h) / 2,
            w,
            h,
            r: w / 2,
            fill: bola.c,
            op: bola.a,
          })
        }
        const url = deUrl(pc.backgroundImage) ?? deUrl(pc.maskImage)
        if (url && w && h) {
          const antes = saida.length
          deTexto(
            dados(url),
            r.x + (r.width - w) / 2,
            r.y + (r.height - h) / 2,
            w,
            h,
            new DOMMatrix(),
          )
          if (!deUrl(pc.backgroundImage)) {
            const t = cor(pc.backgroundColor)
            for (const s of saida.slice(antes)) {
              if (s.fill !== 'none') s.fill = t.c
              if (s.stroke && s.stroke !== 'none') s.stroke = t.c
            }
          }
        }
      }
    }
    if (naoEntrar.some((s) => el.matches(s))) return
    for (const no of el.childNodes) {
      if (no.nodeType === 1) andar(no)
      else if (no.nodeType === 3 && !(el instanceof SVGElement)) letras(no, c, false)
    }
    if (num(c.opacity) < 1) for (const s of saida.slice(inicio)) s.op = (s.op ?? 1) * num(c.opacity)
  }
  const raiz = typeof seletor === 'string' ? document.querySelectorAll(seletor)[indice] : seletor
  if (!raiz) return null
  const r = raiz.getBoundingClientRect()
  andar(raiz)
  return { x: r.x, y: r.y, w: r.width, h: r.height, d: saida }
}

const AULAS = [
  {
    slug: 'oi-gato',
    gavetas: ['Quando', 'Mover'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_andar', 0, 'setas'],
    ],
  },
  {
    slug: 'toca-que-eu-pulo',
    gavetas: ['Quando', 'Mover', 'Jeito', 'Som'],
    menus: [
      ['sz_cv_som', 0, 'sons'],
      ['sz_cv_cara', 0, 'carinhas'],
    ],
  },
  {
    slug: 'o-caminho-da-estrela',
    gavetas: ['Mover', 'Quando', 'Som', 'Jeito'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_andar', 0, 'setas'],
    ],
  },
  {
    slug: 'de-novo-de-novo',
    gavetas: ['Mover', 'Som', 'Repetir e decidir'],
    menus: [['sz_cv_repetir', 0, 'vezes']],
    // O Repetir muda de número e cresce com o que está dentro: [nome, vezes, blocos de dentro, bloco de fora].
    variacoes: [
      ['vazio', '2', [], null],
      ['dois', '2', ['sz_cv_pular'], null],
      ['tres', '3', ['sz_cv_pular'], 'sz_cv_nota'],
      ['sempre', 'sempre', ['sz_cv_pular'], null],
      ['cheio', '3', ['sz_cv_pular', 'sz_cv_nota'], null],
    ],
  },
  {
    slug: 'acende-e-apaga',
    gavetas: ['Quando', 'Mover', 'Jeito'],
    menus: [
      ['sz_cv_luz', 0, 'luz'],
      ['sz_cv_cara', 0, 'caras'],
    ],
  },
  {
    slug: 'pega-tres-estrelas',
    gavetas: ['Quando', 'Mover', 'Som', 'Repetir e decidir', 'Cena'],
    menus: [['sz_frame_cv_juntar', 1, 'juntar']],
  },
  {
    slug: 'meu-jogo-na-mesa-3d',
    gavetas: ['Quando', 'Mover', 'Jeito', 'Som', 'Cena'],
    menus: [
      ['sz_cv_andar', 1, 'casas'],
      ['sz_cv_som', 0, 'sons'],
    ],
  },
]
const MESA = '.blocklyWorkspace .blocklyBlockCanvas'
const FORA_DA_BASE = [
  '.blocklyBlockCanvas',
  '.blocklyBubbleCanvas',
  '.blocklyFlyout',
  '.blocklyScrollbarHorizontal',
  '.blocklyScrollbarVertical',
  '.blocklyMainWorkspaceScrollbar',
  '.blocklyWidgetDiv',
  '.blocklyDropDownDiv',
  '.blocklyTooltipDiv',
  'iframe',
]

const navegador = await chromium.launch()
async function capturar({ slug, gavetas, menus, variacoes = [] }) {
  const p = await navegador.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  const abrir = async () => {
    await p.goto(`${base}/aula?faixa=faisca&aula=${slug}/aula-1`, { timeout: 60000 })
    await p.getByRole('treeitem').first().waitFor({ timeout: 60000 })
    await p.waitForTimeout(1800)
  }
  const ler = (o) => p.evaluate(desenhar, o)
  const quadroDoJogo = () =>
    p.frames().find((f) => f !== p.mainFrame() && f.url() !== 'about:blank') ?? p.frames().at(-1)
  /** Com o jogo parado, nenhum bloco fica aceso. */
  const parar = async () => {
    await quadroDoJogo().locator('button').nth(1).click()
    await p.waitForTimeout(500)
  }
  const pecas = {}
  await abrir()
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
  pecas['selo-rodando'] = await ler({ seletor: '.sz-pro-pill' })
  await parar()
  pecas['selo-parado'] = await ler({ seletor: '.sz-pro-pill' })
  pecas.base = await ler({
    seletor: 'body',
    fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
  })
  pecas.fantasma = await ler({ seletor: '.sz-cv-fantasma', fora: ['.sz-cv-fantasma__mao'] })
  if (slug === 'acende-e-apaga') {
    await p.getByRole('button', { name: 'gato', exact: true }).tap()
    await p.waitForTimeout(450)
    pecas['base-gato'] = await ler({
      seletor: 'body',
      fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
    })
    await p.getByRole('treeitem', { name: 'Quando', exact: true }).tap()
    await p.waitForTimeout(450)
    const indice = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((el) => el.getBoundingClientRect().width > 0))
    pecas['gaveta-gato'] = await ler({ seletor: '.blocklyFlyout', indice })
    await p.touchscreen.tap(560, 740)
    await p.touchscreen.tap(757, 603)
    await p.waitForTimeout(450)
  }
  if (slug === 'pega-tres-estrelas') {
    const estado = async (nome) => {
      await p.waitForTimeout(450)
      pecas['base-' + nome] = await ler({
        seletor: 'body',
        fora: [...FORA_DA_BASE, '.sz-cv-fantasma', '.sz-pro-pill', '.blocklyTrash'],
      })
    }
    await p.getByRole('button', { name: 'estrela', exact: true }).tap()
    await estado('estrela')
    await p.getByRole('treeitem', { name: 'Quando', exact: true }).tap()
    await p.waitForTimeout(450)
    const indice = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((el) => el.getBoundingClientRect().width > 0))
    pecas['gaveta-estrela'] = await ler({ seletor: '.blocklyFlyout', indice })
    await p.touchscreen.tap(560, 740)
    await p.getByRole('button', { name: 'gato', exact: true }).tap()
    await p.touchscreen.tap(1098, 600)
    await estado('praia')
    await p.touchscreen.tap(1165, 600)
    await p.waitForTimeout(450)
  }
  const quadro = quadroDoJogo()
  const moldura = await p.locator('iframe').first().boundingBox()
  pecas.palco = await quadro.evaluate(desenhar, { seletor: 'body' })
  if (pecas.palco) Object.assign(pecas.palco, { dx: moldura.x, dy: moldura.y })
  for (const g of gavetas) {
    await p.getByRole('treeitem', { name: g, exact: true }).tap()
    await p.waitForTimeout(450)
    const botao = await p
      .locator('.blocklyToolboxSelected .sz-cv-gaveta, .sz-cv-gaveta.blocklyToolboxSelected')
      .first()
      .boundingBox()
    pecas[`escolhida-${g}`] = { x: botao.x, y: botao.y, w: botao.width, h: botao.height, d: [] }
    const aberta = await p
      .locator('.blocklyFlyout')
      .evaluateAll((l) => l.findIndex((e) => e.getBoundingClientRect().width > 0))
    pecas[`gaveta-${g}`] = await ler({ seletor: '.blocklyFlyout', indice: aberta })
    await p.touchscreen.tap(560, 740)
    await p.waitForTimeout(250)
  }
  // A segunda leitura abre o mesmo manifesto com o jogo já montado: de lá saem os blocos e os menus.
  const pasta = resolve('docs/aulas-interativas/faisca/criacao-de-jogos', slug)
  const manifesto = JSON.parse(readFileSync(resolve(pasta, 'aula-1.manifesto.json'), 'utf8'))
  manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject = JSON.parse(
    readFileSync(resolve(pasta, `${slug}.szproject.json`), 'utf8'),
  )
  await p.route(`**/${slug}/aula-1.manifesto.json*`, (rota) =>
    rota.fulfill({
      contentType: 'text/javascript',
      body: `export default ${JSON.stringify(manifesto)}`,
    }),
  )
  await abrir()
  await parar()
  const blocos = await p
    .locator(`${MESA} .blocklyDraggable`)
    .evaluateAll((l) =>
      l.map((e, i) => [
        i,
        [...e.classList].find((c) => c.startsWith('sz_')),
        e.closest('.blocklyFlyout') ? 1 : 0,
      ]),
    )
  let vez = 0
  for (const [i, tipo, gaveta] of blocos) {
    if (gaveta) continue
    // Cada bloco sozinho: os encaixados embaixo e dentro são outros blocos.
    pecas[`bloco-${String(vez++).padStart(2, '0')}-${tipo}`] = await p.evaluate(
      ({ fonte, seletor, i }) => {
        const el = document.querySelectorAll(seletor)[i]
        el.setAttribute('data-captura', '')
        const o = new Function(`return (${fonte})`)()({
          seletor: '[data-captura]',
          fora: ['[data-captura] .blocklyDraggable'],
        })
        el.removeAttribute('data-captura')
        return o
      },
      { fonte: desenhar.toString(), seletor: `${MESA} .blocklyDraggable`, i },
    )
  }
  if (slug === 'pega-tres-estrelas') {
    // Na terceira aula, o Juntar entra ao lado dos dois grupos já montados.
    const grupo = manifesto.blocks
      .find((b) => b.key === 'projeto')
      .content.initialProject.blocksState.blocks.blocks.find((b) => b.type === 'sz_frame_cv_juntar')
    Object.assign(grupo, { x: 252, y: 65 })
    grupo.fields.N = '1'
    await abrir()
    await parar()
    const alvo = p.locator(MESA + ' g.sz_frame_cv_juntar').first()
    await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
    pecas['variacao-um-juntar'] = await ler({
      seletor: '[data-captura]',
      fora: ['[data-captura] .blocklyDraggable'],
    })
  }
  if (slug === 'meu-jogo-na-mesa-3d') {
    // O Andar sai da gaveta com uma casa, e na mesa 3D a seta dele é inclinada.
    const projeto = manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject
    const andar = projeto.blocksState.blocks.blocks
      .flatMap((b) => [b, b.next?.block])
      .find((b) => b?.type === 'sz_cv_andar')
    const casas = andar.fields.CASAS
    andar.fields.CASAS = '1'
    await abrir()
    await parar()
    const alvo = p.locator(`${MESA} g.sz_cv_andar`).first()
    await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
    pecas['variacao-um-andar'] = await ler({
      seletor: '[data-captura]',
      fora: ['[data-captura] .blocklyDraggable'],
    })
    andar.fields.CASAS = casas
    await abrir()
    await parar()
  }
  for (const [tipo, campo, nome] of menus) {
    // O bloco de baixo mora dentro do de cima: vale só o campo que é do próprio bloco.
    const bloco = p.locator(`${MESA} g.${tipo}`).first()
    const campos = bloco.locator('.blocklyDropdownField')
    const doBloco = await campos.evaluateAll(
      (l, t) =>
        l.flatMap((e, i) => (e.closest('.blocklyDraggable')?.classList.contains(t) ? [i] : [])),
      tipo,
    )
    await campos.nth(doBloco[campo]).tap()
    await p.waitForTimeout(450)
    pecas[`menu-${nome}`] = await ler({ seletor: '.blocklyDropDownDiv' })
    await p.keyboard.press('Escape')
    await p.waitForTimeout(250)
  }
  const projeto = manifesto.blocks.find((b) => b.key === 'projeto').content.initialProject
  for (const [nome, vezes, dentro, fora] of variacoes) {
    const fila = (tipos) =>
      tipos.reduceRight(
        (next, type) => ({
          block: {
            type,
            ...(type === 'sz_cv_nota' && { fields: { NOTA: 'do' } }),
            ...(next && { next }),
          },
        }),
        undefined,
      )
    const comecar = projeto.blocksState.blocks.blocks[0]
    comecar.next = {
      block: {
        type: 'sz_cv_repetir',
        fields: { VEZES: vezes },
        ...(dentro.length && { inputs: { FAZER: fila(dentro) } }),
        ...(fora && { next: fila([fora]) }),
      },
    }
    await abrir()
    await parar()
    const tipos = ['sz_cv_repetir', ...(nome === 'dois' ? ['sz_cv_pular'] : []), 'sz_cv_nota']
    for (const tipo of tipos) {
      const alvo = p.locator(`${MESA} g.${tipo}`).first()
      if (!(await alvo.count())) continue
      await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
      pecas[`variacao-${nome}-${tipo}`] = await ler({
        seletor: '[data-captura]',
        fora: ['[data-captura] .blocklyDraggable'],
      })
      await alvo.evaluate((el) => el.removeAttribute('data-captura'))
    }
  }
  await p.close()
  return [slug, pecas]
}
const tudo = so.length ? JSON.parse(readFileSync(saida, 'utf8')) : {}
const fila = AULAS.filter((a) => !so.length || so.includes(a.slug))
for (let i = 0; i < fila.length; i += 4)
  for (const [slug, pecas] of await Promise.all(fila.slice(i, i + 4).map(capturar)))
    tudo[slug] = pecas
await navegador.close()
mkdirSync(dirname(resolve(saida)), { recursive: true })
writeFileSync(saida, JSON.stringify(tudo))
for (const [slug, pecas] of Object.entries(tudo))
  console.log(
    slug,
    Object.entries(pecas)
      .map(([n, v]) => `${n}:${v ? v.d.length : 'nada'}`)
      .join(' '),
  )
