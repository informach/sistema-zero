import assert from 'node:assert/strict'

async function botoes(p, seletor) {
  return p.locator(seletor).evaluateAll((botoes) =>
    botoes.flatMap((b) => {
      const r = b.getBoundingClientRect()
      const rotulo = b.dataset.id
      if (r.width === 0 || r.height === 0) return []
      const px = 1
      const fora = (a) =>
        a.width &&
        (a.left < r.left + 3 - px ||
          a.right > r.right - 3 + px ||
          a.top < r.top - px ||
          a.bottom > r.bottom + px)
      const excede = [
        r.left < -px,
        r.right > innerWidth + px,
        r.height < 44 - px,
        b.scrollWidth > b.clientWidth + px,
      ].some(Boolean)
      const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT)
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (!t.textContent.trim() || t.parentElement.closest('svg')) continue
        const recorte = document.createRange()
        recorte.selectNodeContents(t)
        if (Array.from(recorte.getClientRects()).some(fora)) return [rotulo]
      }
      return excede ||
        [...b.querySelectorAll('svg')].some((svg) => fora(svg.getBoundingClientRect()))
        ? [rotulo]
        : []
    }),
  )
}

export async function verificarPorto(p, seq, shot, faixa) {
  const problemas = []
  const zonas = [
    [1120, 790, false],
    [844, 390, true],
    [768, 1024, false],
    [390, 844, false],
    [390, 844, true],
    [320, 720, true],
  ]
  await seq('map place:5')
  await p.locator('#dial [data-id="oficinaNico:cais"]').waitFor()
  for (const [width, height, grandes] of zonas) {
    await p.setViewportSize({ width, height })
    await p.evaluate((a) => {
      document.documentElement.dataset.szLargeControls = String(a)
    }, grandes)
    const nome = `${faixa}-${width}x${height}${grandes ? '-grande' : ''}`
    await shot(`porto-${nome}`)
    problemas.push(...(await botoes(p, '#dial .buttons button')).map((id) => [nome, id]))
    await seq('oficinaNico:cais')
    await shot(`cais-${nome}`)
    const painel = p.locator('dialog[open] .oficinaNico')
    await painel.waitFor()
    problemas.push(...(await botoes(p, 'dialog[open] .oficinaNico button')).map((id) => [nome, id]))
    const espaco = await painel.evaluate(
      (el) =>
        el.querySelector('.primary').getBoundingClientRect().top -
        el.querySelector('.placasNico').getBoundingClientRect().bottom,
    )
    if (espaco < 13) problemas.push([nome, 'margem antes de Testar', espaco])
    await seq('close')
  }
  if (process.env.PORTO_REFERENCIA)
    console.log('Conferência da versão anterior', JSON.stringify(problemas))
  else assert.deepEqual(problemas, [])
  console.log('OK layout do Porto', faixa)
}
