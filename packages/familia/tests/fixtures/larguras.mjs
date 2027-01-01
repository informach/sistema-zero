import { join } from 'node:path'

/**
 * Celular, tablet e computador (regra de 01/01/2027): cada tela que uma prova fotografa inteira em
 * 1440 px é aberta também nestas larguras. Liga com `FAMILIA_LARGURAS=1` (fluxo `familia-larguras`).
 */
export const LARGURAS = [320, 360, 390, 768, 1024, 1280]

/** Roda na página. Devolve os defeitos que a pessoa vê ou sente no dedo. */
export function medirLargura() {
  const defeitos = new Set()
  const largura = window.innerWidth
  const visivel = (el) => {
    const estilo = getComputedStyle(el)
    const caixa = el.getBoundingClientRect()
    return (
      el.checkVisibility() &&
      estilo.visibility !== 'hidden' &&
      caixa.width > 1 &&
      caixa.height > 1 &&
      !el.closest('.sr-only, [aria-hidden="true"], [inert]')
    )
  }
  const todos = (seletor) => [...document.querySelectorAll(seletor)].filter(visivel)
  const nome = (el) =>
    (el.getAttribute('aria-label') || el.innerText || String(el.className))
      .trim()
      .slice(0, 44)
      .replace(/\s+/g, ' ')
  const rolaPorDentro = (el) => {
    for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement)
      if (getComputedStyle(pai).overflowX !== 'visible') return true
    return false
  }

  if (document.documentElement.scrollWidth > largura + 1)
    defeitos.add(`a página rola de lado (${document.documentElement.scrollWidth})`)
  for (const el of todos('body *')) {
    const caixa = el.getBoundingClientRect()
    if (caixa.right > largura + 1 && caixa.left < largura && !rolaPorDentro(el))
      defeitos.add(`passa da largura: ${nome(el)}`)
  }

  // O dedo alcança o que está debaixo do ponto: a borda invisível da peça (`::before`) conta.
  const alcanca = (el) => {
    const dono = el.closest('label') ?? el
    el.scrollIntoView({ block: 'center', inline: 'nearest' })
    const caixa = el.getBoundingClientRect()
    const x = caixa.left + caixa.width / 2
    const y = caixa.top + caixa.height / 2
    const toca = (dx, dy) => {
      const achado = document.elementFromPoint(x + dx, y + dy)
      return !!achado && dono.contains(achado)
    }
    const alto = caixa.height >= 43.5 || (toca(0, -21) && toca(0, 21))
    const largo = caixa.width >= 43.5 || (toca(-21, 0) && toca(21, 0))
    return alto && largo
  }
  const controles = 'a, button, input, select, textarea, summary, [role="button"], [role="tab"]'
  for (const el of todos(controles)) {
    const estilo = getComputedStyle(el)
    // Link no meio de uma frase acompanha a linha do texto.
    if (estilo.display === 'inline' && el.parentElement?.innerText.trim() !== el.innerText.trim())
      continue
    const marcador = el.matches('input[type="checkbox"], input[type="radio"]')
    const alvo = ((marcador && el.closest('label')) || el).getBoundingClientRect()
    if ((alvo.height < 43.5 || alvo.width < 43.5) && !alcanca(el))
      defeitos.add(`alvo de ${Math.round(alvo.width)} × ${Math.round(alvo.height)}: ${nome(el)}`)
    const escreve =
      el.matches('textarea, select') ||
      (el.matches('input') && !marcador && !/^(range|file|color|hidden)$/.test(el.type))
    if (escreve && Number.parseFloat(estilo.fontSize) < 16)
      defeitos.add(`campo com letra de ${estilo.fontSize}: ${nome(el)}`)
  }

  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let no = textos.nextNode(); no; no = textos.nextNode()) {
    const pai = no.parentElement
    if (!pai || pai.closest('script, style, svg, code, .font-mono') || !visivel(pai)) continue
    for (const palavra of no.data.matchAll(/[\p{L}\d]{2,}/gu)) {
      const trecho = document.createRange()
      trecho.setStart(no, palavra.index)
      trecho.setEnd(no, palavra.index + palavra[0].length)
      const linhas = [...trecho.getClientRects()].filter((caixa) => caixa.width > 1)
      if (new Set(linhas.map((caixa) => Math.round(caixa.top))).size > 1)
        defeitos.add(`palavra partida: ${palavra[0]}`)
    }
  }
  return [...defeitos]
}

/** Troca `page.screenshot`: a foto inteira em 1440 também mede as outras larguras. */
export function varrerLarguras(page, artifacts) {
  const achados = []
  const fotografar = page.screenshot.bind(page)
  page.screenshot = async (opcoes = {}) => {
    const foto = await fotografar(opcoes)
    const tela = page.viewportSize()
    if (!opcoes.fullPage || tela?.width !== 1440) return foto
    const nome = String(opcoes.path ?? 'tela')
      .split(/[\\/]/)
      .pop()
      .replace(/(-1440)?\.png$/, '')
    const rolagem = await page.evaluate(() => window.scrollY)
    for (const width of LARGURAS) {
      await page.setViewportSize({ width, height: width < 700 ? 740 : 1000 })
      await page.evaluate(() => new Promise((ok) => setTimeout(ok, 120)))
      const defeitos = await page.evaluate(medirLargura)
      if (defeitos.length) {
        achados.push({ nome, width, defeitos })
        for (const defeito of defeitos) console.log(`LARGURA ${nome} ${width}: ${defeito}`)
        await fotografar({ path: join(artifacts, `largura-${nome}-${width}.png`), fullPage: true })
      }
    }
    await page.setViewportSize(tela)
    await page.evaluate((topo) => window.scrollTo(0, topo), rolagem)
    await page.evaluate(() => new Promise((ok) => setTimeout(ok, 120)))
    return foto
  }
  return achados
}
