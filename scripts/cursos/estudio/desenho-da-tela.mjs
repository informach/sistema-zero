/** A leitura da tela em desenhos, comum às capturas do Estúdio (Faísca e Explorador). */

/** Roda dentro da página: devolve os desenhos de uma raiz, em coordenadas da janela. */
export function desenhar({
  seletor,
  fora = [],
  indice = 0,
  naoEntrar = [],
  recortar = [],
  original = null,
}) {
  // O Estúdio apresenta uma miniatura rasterizada do desenho enviado. Só restaure o
  // SVG editorial quando for exatamente a mesma miniatura do personagem indicado.
  const miniatura =
    original && document.querySelector('.sz-cena-arrumacao [aria-label="meu-heroi"] img')?.src
  const vetor = (href) => (miniatura && href === miniatura ? original : href)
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
        const href = vetor(
          el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
        )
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
    const naTela = (texto) => {
      if (c.textTransform === 'uppercase') return texto.toUpperCase()
      if (c.textTransform === 'capitalize')
        return texto.replace(/(^|\s)\S/g, (l) => l.toUpperCase())
      return texto
    }
    const tinta = cor(svg ? c.fill : c.color)
    if (!tinta) return
    const linhas = [{ texto: no.textContent, r }]
    // Frase em mais de uma linha: cada linha vira um texto, no lugar em que a tela a quebrou.
    if (
      !svg &&
      no.nodeType === 3 &&
      (faixa.getClientRects().length > 1 || /^\s|\s$/.test(no.data))
    ) {
      linhas.length = 0
      for (let i = 0; i < no.length; i++) {
        faixa.setStart(no, i)
        faixa.setEnd(no, i + 1)
        const l = faixa.getBoundingClientRect()
        if (!l.width) continue
        const ultima = linhas.at(-1)
        if (ultima && Math.abs(ultima.r.y - l.y) < l.height / 2) {
          ultima.texto += no.data[i]
          if (no.data[i].trim()) ultima.r.width = l.right - ultima.r.x
        } else if (no.data[i].trim())
          linhas.push({ texto: no.data[i], r: new DOMRect(l.x, l.y, l.width, l.height) })
      }
    }
    for (const linha of linhas)
      saida.push({
        t: 'letras',
        texto: naTela(linha.texto.trim()),
        sombra: svg && c.filter.includes('drop-shadow'),
        x: linha.r.x,
        y: linha.r.y,
        w: linha.r.width,
        h: linha.r.height,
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
  /** Num botão com figura e palavra na mesma linha, a figura vem logo antes da palavra. */
  function aoLadoDaPalavra(el, c, p, w) {
    if (p !== '::before' || !c.display.endsWith('flex') || c.flexDirection !== 'row') return null
    const no = [...el.childNodes].find((f) => f.textContent.trim())
    if (!no) return null
    const faixa = document.createRange()
    faixa.selectNodeContents(no)
    const palavra = faixa.getBoundingClientRect()
    return palavra.width > 2 ? palavra.x - num(c.columnGap) - w : null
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
        const href = vetor(
          el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
        )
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
        const src = vetor(el.currentSrc || el.src)
        if (src.startsWith('data:image/svg')) {
          // Os cantos redondos são da figura ou da moldura que a corta.
          const pai = getComputedStyle(el.parentElement)
          const daMoldura = !num(c.borderTopLeftRadius) && pai.overflow !== 'visible'
          const canto = num((daMoldura ? pai : c).borderTopLeftRadius)
          const corte = daMoldura ? el.parentElement.getBoundingClientRect() : r
          if (canto)
            saida.push({
              t: 'recorte',
              x: corte.x,
              y: corte.y,
              w: corte.width,
              h: corte.height,
              r: canto,
            })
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
        // Numa coluna, o desenho fica no alto e a palavra embaixo dele (a gaveta com nome).
        const alto =
          p === '::before' &&
          c.display === 'flex' &&
          c.flexDirection === 'column' &&
          el.childElementCount
            ? r.y + num(c.borderTopWidth) + num(c.paddingTop)
            : r.y + (r.height - h) / 2
        const bola = cor(pc.backgroundColor)
        if (bola && w && w === h && num(pc.borderTopLeftRadius) && pc.maskImage === 'none') {
          const canto = Math.min(num(pc.borderTopLeftRadius), w / 2)
          const x =
            canto < w / 2
              ? r.x + (r.width - w) / 2
              : r.x + num(c.paddingLeft) + num(c.borderLeftWidth)
          const caixa = { x, y: alto, w, h, r: canto }
          saida.push({ t: 'caixa', ...caixa, fill: bola.c, op: bola.a })
          const degrau = /^(rgba?\([^)]+\)) 0px (-?[\d.]+)px 0px 0px inset$/.exec(pc.boxShadow)
          const tom = degrau && cor(degrau[1])
          if (tom) saida.push({ t: 'degrau', ...caixa, dy: num(degrau[2]), fill: tom.c, op: tom.a })
        }
        const url = deUrl(pc.backgroundImage) ?? deUrl(pc.maskImage)
        if (url && w && h) {
          const antes = saida.length
          // O desenho pode ser menor que a caixa dele (background-size em px ou em %).
          const [medida] = pc.backgroundSize.split(/[ ,]/)
          const lado = medida.endsWith('%') ? (w * num(medida)) / 100 : num(medida)
          const [dw, dh] = lado && deUrl(pc.backgroundImage) ? [lado, (lado * h) / w] : [w, h]
          const dx = aoLadoDaPalavra(el, c, p, dw) ?? r.x + (r.width - dw) / 2
          deTexto(dados(url), dx, alto + (h - dh) / 2, dw, dh, new DOMMatrix())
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
    // A lista que rola: o que passa da borda não aparece.
    const janela = recortar.some((s) => el.matches(s)) && el.getBoundingClientRect()
    if (janela) {
      const fio = num(c.borderTopWidth)
      saida.push({
        t: 'recorte',
        x: janela.x + fio,
        y: janela.y + fio,
        w: janela.width - 2 * fio,
        h: janela.height - 2 * fio,
        r: Math.max(num(c.borderTopLeftRadius) - fio, 0),
      })
    }
    for (const no of el.childNodes) {
      if (no.nodeType === 1) andar(no)
      else if (no.nodeType === 3 && !(el instanceof SVGElement)) letras(no, c, false)
    }
    if (janela) saida.push({ t: 'fim-do-recorte' })
    if (num(c.opacity) < 1) for (const s of saida.slice(inicio)) s.op = (s.op ?? 1) * num(c.opacity)
  }
  const raiz = typeof seletor === 'string' ? document.querySelectorAll(seletor)[indice] : seletor
  if (!raiz) return null
  const r = raiz.getBoundingClientRect()
  andar(raiz)
  return { x: r.x, y: r.y, w: r.width, h: r.height, d: saida }
}
