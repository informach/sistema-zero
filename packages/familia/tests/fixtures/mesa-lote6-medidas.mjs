import assert from 'node:assert/strict'

// As medidas das provas do lote 6 da Mesa da família (Recados e Ajuda), as mesmas das provas dos
// lotes anteriores (`mesa-comunidade-browser.mjs`): sem rolagem lateral, alvos de 44 px e letra de
// no mínimo 15 px no conteúdo.

/** A página não rola para o lado; se rolar, diz quem passou da janela. */
export async function semRolagemLateral(page, onde) {
  const { cabe, largura, quem } = await page.evaluate(() => {
    const janela = window.innerWidth
    const quem = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.right > janela + 1 && quem.length < 5) {
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          pai = pai.parentElement
        }
        if (!rola)
          quem.push(
            `${el.tagName.toLowerCase()}.${el.className} ${Math.round(rect.right)}`.slice(0, 160),
          )
      }
    }
    return {
      cabe: document.documentElement.scrollWidth <= janela,
      largura: document.documentElement.scrollWidth,
      quem,
    }
  })
  assert.equal(cabe, true, `${onde}: a página rola para o lado (${largura}px): ${quem.join(' | ')}`)
}

/**
 * Nenhum alvo de toque menor que 44 px de altura (botões e links fora do texto corrido). A caixa
 * de marcar vale pelo rótulo inteiro, que é o alvo.
 */
export async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-btn-quiet, main a.sz-filtro, main a.sz-aba, main input, main select, main textarea',
      ),
    ]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        const alvo = el.type === 'checkbox' ? (el.closest('label') ?? el) : el
        return alvo.getBoundingClientRect().height < 43.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.ariaLabel || '').trim()}"`)
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px no conteúdo (`main`), fora das peças da moldura que são menores por
 * desenho: `sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`.
 */
export async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const fora = (el) =>
      el.closest('.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"]')
    const achadas = []
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const texto = walker.currentNode
      const el = texto.parentElement
      if (!el || !texto.textContent.trim() || fora(el)) continue
      const rect = el.getBoundingClientRect()
      if (!rect.width) continue
      const tamanho = Number.parseFloat(getComputedStyle(el).fontSize)
      if (tamanho < 14.9) achadas.push(`${tamanho}px "${texto.textContent.trim().slice(0, 40)}"`)
    }
    return achadas.slice(0, 5)
  })
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}
