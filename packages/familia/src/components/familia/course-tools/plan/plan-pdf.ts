import { PDFDocument, type PDFFont, rgb, StandardFonts } from '@cantoo/pdf-lib'

export interface Sheet {
  title: string
  first: string
  rows: { heading: string; text: string; hint?: string; comparison?: [string, string] }[]
}
function lines(font: PDFFont, raw: string, size: number, width = 510) {
  const text = Array.from(raw.normalize('NFC').replace(/\s+/gu, ' ').trim())
    .map((c) => (font.getCharacterSet().includes(c.codePointAt(0) ?? 0) ? c : '?'))
    .join('')
  const rows: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (font.widthOfTextAtSize(next, size) <= width) {
      line = next
      continue
    }
    if (line) rows.push(line)
    line = ''
    for (const ch of word) {
      if (font.widthOfTextAtSize(line + ch, size) > width) {
        rows.push(line)
        line = ''
      }
      line += ch
    }
  }
  if (line) rows.push(line)
  return rows
}
export async function buildSheet(input: Sheet) {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595.28, 841.89])
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const name = input.first.trim().split(/\s+/u)[0] ?? ''
  const ink = rgb(0.035, 0.135, 0.305),
    blue = rgb(0, 0.31, 0.74)
  const heading = input.title + (name ? ' · ' + name : '')
  const titleSize = Math.min(
    23,
    510 / bold.widthOfTextAtSize(lines(bold, heading, 1, 10000).join(' '), 1),
  )
  const title = lines(bold, heading, titleSize).join(' ')
  doc.setTitle(title)
  page.drawRectangle({ x: 0, y: 746, width: 596, height: 96, color: ink })
  page.drawText('Plano Telas Aliadas', {
    x: 36,
    y: 805,
    font: bold,
    size: 15,
    color: rgb(0.64, 0.86, 1),
  })
  page.drawText(title, { x: 36, y: 765, font: bold, size: titleSize, color: rgb(1, 1, 1) })
  let size = 16
  function layout(scale: number, includeHint: boolean) {
    return input.rows.map((row) => {
      const header = lines(bold, row.heading, scale)
      const body = row.text.split('\n').flatMap((text) => lines(regular, text, scale))
      const hint = includeHint && row.hint ? lines(regular, row.hint, scale - 1) : []
      const columns = row.comparison?.map((value) => lines(regular, value, scale, 242))
      const depth = columns ? Math.max(...columns.map((col) => col.length)) + 1 : body.length
      return {
        columns,
        header,
        body,
        hint,
        height: (header.length + depth + hint.length) * scale * 1.25 + 20,
      }
    })
  }
  let cards = layout(size, true)
  const total = () => cards.reduce((n, c) => n + c.height, 0)
  while (total() > 690 && size > 12) {
    size -= 0.5
    cards = layout(size, true)
  }
  if (total() > 690) {
    size = 15
    cards = layout(size, false)
  }
  while (total() > 690 && size > 6) {
    size -= 0.5
    cards = layout(size, false)
  }
  let y = 717
  const step = Math.min(10, Math.max(0, (690 - total()) / Math.max(1, cards.length)))
  for (const [i, card] of cards.entries()) {
    page.drawRectangle({
      x: 24,
      y: y - card.height + 5,
      width: 547,
      height: card.height,
      borderWidth: 0,
      color: i % 2 ? rgb(0.94, 0.96, 1) : rgb(1, 0.975, 0.89),
    })
    y -= size
    for (const [rows, font, color] of [
      [card.header, bold, blue],
      [card.body, regular, ink],
      [card.hint, regular, ink],
    ] as const) {
      if (rows === card.body && card.columns) {
        let bottom = y
        for (const [col, values] of card.columns.entries()) {
          const x = 40 + col * 262
          page.drawText(col === 0 ? 'Na primeira aula' : 'Hoje', {
            x,
            y,
            font: bold,
            size,
            color: ink,
          })
          let cursor = y
          for (const text of values) {
            cursor -= size * 1.25
            page.drawText(text, { x, y: cursor, font: regular, size, color: ink })
          }
          bottom = Math.min(bottom, cursor - size * 1.25)
        }
        y = bottom
        continue
      }
      for (const text of rows) {
        page.drawText(text, { x: 40, y, font, size: rows === card.hint ? size - 1 : size, color })
        y -= size * 1.25
      }
    }
    y -= 20 + step - size
  }
  return await doc.save()
}
