import assert from 'node:assert/strict'

// A mesma sinalização da plataforma sem gravar as preferências de quem está testando.
export async function comApoiosAmpliados(page, conferir) {
  const aplicar = async (valores) =>
    page.evaluate(async (valores) => {
      const { dataset } = document.documentElement
      const antes = {}
      for (const [nome, valor] of Object.entries(valores)) {
        antes[nome] = dataset[nome] ?? null
        if (valor === null) delete dataset[nome]
        else dataset[nome] = valor
      }
      window.dispatchEvent(new Event('sz-platform-supports'))
      await document.fonts.ready
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return antes
    }, valores)
  const antes = await aplicar({
    szLargeControls: 'true',
    szPalavras: 'true',
    szOuvir: 'true',
    szReducedMotion: 'true',
  })
  try {
    await conferir()
  } finally {
    await aplicar(antes)
  }
}

export async function conferirOuvirNaJanela(page) {
  const janela = page.locator('dialog[open]')
  const ouvir = janela.locator('.kz-janela__titulo > .kz-ouvir')
  await ouvir.waitFor()
  const a = await ouvir.boundingBox()
  const b = await janela.locator('.kz-janela__fechar').boundingBox()
  assert.ok(
    a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
    'Ouvir e Fechar se sobrepõem',
  )
}
