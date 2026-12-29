import assert from 'node:assert/strict'

// A largura das letras varia entre os sistemas. Conferir o ícone, a letra, o
// espaço e o ajuste ao texto renderizado em vez de fixar a soma em pixels.
export async function conferirAtalho(link, nome, fonte, icone, intervalo, borda) {
  const medidas = await link.evaluate((a) => {
    const palavra = a.querySelector('span')
    const texto = palavra.getBoundingClientRect()
    const svg = a.querySelector('svg').getBoundingClientRect()
    const trecho = document.createRange()
    trecho.selectNodeContents(palavra)
    return {
      familia: getComputedStyle(palavra).fontFamily,
      peso: getComputedStyle(palavra).fontWeight,
      alturaIcone: svg.height,
      inicio: svg.left - a.getBoundingClientRect().left,
      linhas: trecho.getClientRects().length,
      largura: a.getBoundingClientRect().width,
      texto: trecho.getBoundingClientRect().width,
      transborda: a.scrollWidth > a.clientWidth,
      palavra: palavra.textContent.trim(),
      fonte: getComputedStyle(palavra).fontSize,
      icone: svg.width,
      intervalo: Math.max(texto.left - svg.right, svg.left - texto.right),
      livre: a.getBoundingClientRect().width - texto.width - svg.width,
      cortado: palavra.scrollWidth > palavra.clientWidth,
    }
  })
  assert.equal(medidas.palavra, nome)
  assert.equal(medidas.fonte, fonte)
  assert.equal(medidas.icone, icone)
  assert.ok(Math.abs(medidas.intervalo - intervalo) < 0.1, JSON.stringify(medidas))
  assert.ok(Math.abs(medidas.livre - intervalo - 2 * borda) < 0.1, JSON.stringify(medidas))
  assert.equal(medidas.cortado, false)
  return medidas
}

export async function conferirBotaoGrande(alvo, nome, fonte, icone, intervalo, borda) {
  const m = await conferirAtalho(alvo, nome, fonte, icone, intervalo, borda)
  assert.match(m.familia, /^"?Nunito"?[, ]/)
  assert.equal(m.peso, '900')
  assert.equal(m.alturaIcone, icone)
  assert.equal(m.linhas, 1)
  assert.equal(m.transborda, false)
  assert.ok(Math.abs(m.inicio - borda) < 0.1, JSON.stringify(m))
  assert.ok(Math.abs(m.largura - (m.texto + icone + intervalo + 2 * borda)) < 1, JSON.stringify(m))
}
