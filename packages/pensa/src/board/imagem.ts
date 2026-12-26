export const IMAGENS_QUE_ABREM = ['image/png', 'image/jpeg', 'image/webp']
const MAIOR_ARQUIVO = 8_000_000
/** O lado maior da imagem no quadro, e o que ela pode ocupar no documento. */
const MAIOR_LADO = 1000
const MAIOR_TEXTO = 350_000

export const IMAGEM_NAO_SERVE = 'Escolha uma imagem PNG, JPEG ou WebP de até 8 MB.'
export const IMAGEM_NAO_ABRIU = 'A imagem não abriu ou ficou grande. Tente uma imagem menor.'

export const imagemServe = ({ type, size }: File) =>
  IMAGENS_QUE_ABREM.includes(type) && size <= MAIOR_ARQUIVO

/** A imagem escolhida no aparelho, menor, do jeito que o quadro a guarda. */
export async function abrirImagem(arquivo: File): Promise<string> {
  const imagem = await createImageBitmap(arquivo)
  try {
    const escala = Math.min(1, MAIOR_LADO / Math.max(imagem.width, imagem.height))
    const tela = document.createElement('canvas')
    tela.width = Math.max(1, Math.round(imagem.width * escala))
    tela.height = Math.max(1, Math.round(imagem.height * escala))
    const ctx = tela.getContext('2d')
    if (!ctx) throw new Error('Sem canvas')
    ctx.drawImage(imagem, 0, 0, tela.width, tela.height)
    const url = tela.toDataURL('image/webp', 0.72)
    if (url.length > MAIOR_TEXTO) throw new Error('Imagem grande')
    return url
  } finally {
    imagem.close()
  }
}
