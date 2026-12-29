/** Só a miniatura que o members guardaria: imagem em data URL, até 20 mil caracteres. */
export function creationThumb(thumb: string | null | undefined): string | null {
  return typeof thumb === 'string' && thumb.startsWith('data:image/') && thumb.length <= 20_000
    ? thumb
    : null
}
