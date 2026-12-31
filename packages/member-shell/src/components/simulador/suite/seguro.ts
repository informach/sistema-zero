import DOMPurify from 'dompurify'

/** O disco pode ter vindo de outro dispositivo. O HTML colado, exibido e exportado
 * passa pela mesma lista de elementos, sem recursos remotos nem CSS executável. */
function fragmento(html: string) {
  const doc = DOMPurify.sanitize(html, {
    RETURN_DOM: true,
    ALLOWED_TAGS: [
      'p',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'br',
      'hr',
      'blockquote',
      'pre',
      'code',
      'ol',
      'ul',
      'li',
      'span',
      'em',
      'strong',
      's',
      'u',
      'mark',
      'a',
      'img',
      'table',
      'tbody',
      'tr',
      'th',
      'td',
      'b',
      'i',
    ],
    ALLOWED_ATTR: [
      'style',
      'href',
      'title',
      'alt',
      'src',
      'colspan',
      'rowspan',
      'start',
      'data-color',
    ],
    ALLOW_DATA_ATTR: false,
  })
  if (!doc) return document.createElement('div')
  for (const el of doc.querySelectorAll<HTMLElement>('[style]')) {
    const { color, backgroundColor, textAlign, fontSize, fontFamily } = el.style
    el.removeAttribute('style')
    if (color) el.style.color = color
    if (backgroundColor) el.style.backgroundColor = backgroundColor
    if (textAlign) el.style.textAlign = textAlign
    if (/^\d{1,2}px$/.test(fontSize)) el.style.fontSize = fontSize
    if (fontFamily) el.style.fontFamily = fontFamily
  }
  for (const im of doc.querySelectorAll('img'))
    if (!/^data:image\/(?:jpeg|png|gif|webp|svg\+xml);/i.test(im.src)) im.remove()
  for (const link of doc.querySelectorAll('a')) {
    if (!/^https?:\/\//i.test(link.getAttribute('href') ?? '')) link.removeAttribute('href')
    link.rel = 'noopener noreferrer'
  }
  return doc
}
export const seguro = (html: string) => fragmento(html).innerHTML
export const plainText = (html: string) => {
  const node = fragmento(html)
  for (const child of node.querySelectorAll('br,p,h1,h2,h3,tr')) child.after('\n')
  return node.textContent?.trimEnd() ?? ''
}
