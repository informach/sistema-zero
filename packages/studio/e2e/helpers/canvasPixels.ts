import type { Locator, Page } from '@playwright/test'

/** O compositor conserva o quadro WebGL mesmo quando o navegador já descartou o back buffer. */
export async function hasCompositedCanvasPixels(page: Page, canvas: Locator): Promise<boolean> {
  // O Firefox não implementa omitBackground. Dois fundos opacos também reconhecem um
  // programa que desenhe somente preto ou somente branco, sem aceitar o fundo como desenho.
  for (const background of [0, 255]) {
    const png = await canvas.screenshot({
      // Fundo CSS, borda, sombra e barras de rolagem sobrepostas não são desenho do canvas.
      // O estilo temporário alcança ancestrais e iframes sem desativar sua rolagem.
      style: `* { background: transparent !important; background-image: none !important; box-shadow: none !important; scrollbar-width: none !important; } *::-webkit-scrollbar { display: none !important; } html { background: rgb(${background}, ${background}, ${background}) !important; } canvas { border: none !important; outline: none !important; }`,
    })
    const drawn = await page.evaluate(
      async ({ src, background }) => {
        const image = new Image()
        image.src = src
        await image.decode()
        const copy = document.createElement('canvas')
        copy.width = image.width
        copy.height = image.height
        const context = copy.getContext('2d')
        if (!context) return false
        context.drawImage(image, 0, 0)
        const pixels = context.getImageData(0, 0, copy.width, copy.height).data
        for (let index = 0; index < pixels.length; index += 4) {
          if (
            pixels[index + 3]! > 0 &&
            (pixels[index] !== background ||
              pixels[index + 1] !== background ||
              pixels[index + 2] !== background)
          )
            return true
        }
        return false
      },
      { src: `data:image/png;base64,${png.toString('base64')}`, background },
    )
    if (drawn) return true
  }
  return false
}
