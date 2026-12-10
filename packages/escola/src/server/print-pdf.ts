import 'server-only'
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from '@cantoo/pdf-lib'
import { formatSchoolBadgeCode, formatSchoolTicketCode } from '@sistemazero/core/institutions'
import { toBuffer as qrToBuffer } from 'qrcode'
import { formatLongDay } from '@/lib/escola-format'
import { TICKET_USE_ONCE, ticketSteps } from '@/lib/ticket-copy'

/**
 * G10: o PDF dos bilhetes (4 por folha A4) e dos crachás (8 por folha), com QR, montado no próprio
 * pedido que emitiu os códigos (`/api/escola/impressos`). Os códigos existem só aqui, em memória: o
 * serviço das escolas e o Auth guardam o hash, e o app nunca grava o PDF. Texto vetorial com as
 * fontes de série do PDF (como o certificado do member-shell): nítido e sem fonte do servidor.
 *
 * O bilhete não traz oferta nem preço (nota do canvas): o que a escola sabe do aluno nunca é usado
 * para vender. O crachá traz só o apelido e não abre o Sistema Zero fora dos tablets da escola.
 */

export interface TicketPrintItem {
  studentName: string
  className: string
  code: string
  expiresAt: string
}

export interface BadgePrintItem {
  nickname: string
  className: string
  code: string
  qr: string
  validThrough: string
}

export interface PrintInput {
  schoolName: string
  /**
   * A base do Família (o QR e o endereço do bilhete). Revisão da A2: sem ela (o padrão até o
   * `/bilhete` do lote F), o bilhete sai sem QR e diz o caminho da Conta no app.
   */
  familiaUrl: string | null
  tickets: readonly TicketPrintItem[]
  badges: readonly BadgePrintItem[]
}

const A4_W = 595.28
const A4_H = 841.89
const MARGIN = 24
const INK = rgb(0.06, 0.1, 0.2)
const MUTED = rgb(0.27, 0.33, 0.43)
const LINE = rgb(0.75, 0.8, 0.87)
const GREEN = rgb(0.043, 0.478, 0.243)
const WHITE = rgb(1, 1, 1)
const YELLOW = rgb(1, 0.753, 0.18)

interface Fonts {
  regular: PDFFont
  bold: PDFFont
  mono: PDFFont
}

/** Os caracteres que cada fonte de série escreve (o conjunto do WinAnsi, lido uma vez). */
const charsets = new WeakMap<PDFFont, Set<number>>()

function charsetOf(font: PDFFont): Set<number> {
  let set = charsets.get(font)
  if (!set) {
    set = new Set(font.getCharacterSet())
    charsets.set(font, set)
  }
  return set
}

/**
 * O texto que a fonte de série consegue escrever (WinAnsi): a letra fora dela vira a letra sem o
 * acento, ou `?`. Os nomes do cadastro podem vir de qualquer alfabeto (e trazer emoji).
 */
export function printable(font: PDFFont, text: string): string {
  const set = charsetOf(font)
  return [...text]
    .map((char) => {
      if (set.has(char.codePointAt(0) ?? 0) || char === ' ') return char
      const base = char.normalize('NFD').replace(/\p{M}/gu, '')
      return base && [...base].every((c) => set.has(c.codePointAt(0) ?? 0)) ? base : '?'
    })
    .join('')
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const words = printable(font, text).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (current && font.widthOfTextAtSize(test, size) > width) {
      lines.push(current)
      current = word
    } else current = test
  }
  if (current) lines.push(current)
  return lines
}

/** O maior tamanho (até `ideal`) em que o texto cabe numa linha. */
function fit(font: PDFFont, text: string, ideal: number, width: number, min = 7): number {
  let size = ideal
  while (size > min && font.widthOfTextAtSize(text, size) > width) size -= 0.5
  return size
}

function draw(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  color = INK,
) {
  page.drawText(printable(font, text), { x, y, size, font, color })
}

/** Escreve um parágrafo quebrado e devolve o `y` de baixo. */
function paragraph(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  color = INK,
): number {
  let cursor = y
  for (const line of wrap(font, text, size, width)) {
    draw(page, font, line, x, cursor, size, color)
    cursor -= size * 1.3
  }
  return cursor
}

async function qrImage(doc: PDFDocument, content: string) {
  const png = await qrToBuffer(content, {
    type: 'png',
    margin: 1,
    width: 320,
    errorCorrectionLevel: 'M',
  })
  return doc.embedPng(png)
}

/** O endereço do bilhete no Família: `familia.exemplo.com/bilhete`, sem o protocolo. */
export function ticketAddress(familiaUrl: string | null): { shown: string; base: string } | null {
  if (!familiaUrl) return null
  try {
    const url = new URL(familiaUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    const base = `${url.origin}${url.pathname.replace(/\/+$/, '')}/bilhete`
    return { base, shown: base.replace(/^https?:\/\//, '') }
  } catch {
    return null
  }
}

/** A linha do prazo do bilhete: até quando vale e quando usar (revisão final, numa linha só). */
export function ticketValidityLine(expiresAt: string): string {
  return `Vale até ${formatLongDay(expiresAt)}. ${TICKET_USE_ONCE}`
}

/** O conteúdo do QR do bilhete: o endereço com o código depois de `#`, que não vai ao servidor. */
export function ticketQrContent(familiaUrl: string | null, code: string): string | null {
  const address = ticketAddress(familiaUrl)
  return address ? `${address.base}#codigo=${encodeURIComponent(code)}` : null
}

function dashedRect(page: PDFPage, x: number, y: number, w: number, h: number) {
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    borderColor: LINE,
    borderWidth: 0.8,
    borderDashArray: [4, 3],
  })
}

async function drawTicket(
  doc: PDFDocument,
  page: PDFPage,
  fonts: Fonts,
  input: PrintInput,
  ticket: TicketPrintItem,
  x: number,
  top: number,
  w: number,
  h: number,
) {
  dashedRect(page, x, top - h, w, h)
  const pad = 16
  const qrSize = 104
  const first = ticket.studentName.trim().split(/\s+/)[0] ?? ticket.studentName
  const address = ticketAddress(input.familiaUrl)
  const qrContent = ticketQrContent(input.familiaUrl, ticket.code)
  const textW = w - pad * 2 - (qrContent ? qrSize + 14 : 0)
  let y = top - pad - 9
  draw(page, fonts.bold, 'Sistema Zero Família', x + pad, y, 10, GREEN)
  const school = printable(fonts.bold, input.schoolName)
  const schoolSize = fit(fonts.bold, school, 9, w / 2)
  draw(
    page,
    fonts.bold,
    school,
    x + w - pad - fonts.bold.widthOfTextAtSize(school, schoolSize),
    y,
    schoolSize,
  )
  y -= 18
  const title = `Bilhete para a família de ${ticket.studentName} · ${ticket.className}`
  y = paragraph(page, fonts.bold, title, x + pad, y, 11, textW) - 1
  y = paragraph(
    page,
    fonts.regular,
    `A escola usa o Sistema Zero nas aulas, e ${first} já estuda com ele na escola. Com este bilhete você faz o primeiro acesso: acompanha o que ${first} faz, vê os recados da professora e pode deixar ${first} usar em casa.`,
    x + pad,
    y,
    8.5,
    textW,
  )
  y -= 2
  for (const step of ticketSteps(address?.shown ?? null, `de ${first}`))
    y = paragraph(page, fonts.regular, step, x + pad, y, 8.5, textW)
  y -= 16
  draw(page, fonts.mono, formatSchoolTicketCode(ticket.code), x + pad, y, 20)
  y -= 13
  draw(page, fonts.regular, ticketValidityLine(ticket.expiresAt), x + pad, y, 8, MUTED)
  paragraph(
    page,
    fonts.regular,
    `O acesso de ${first} na escola já está pago pela escola. Ninguém precisa comprar nada. Dúvidas sobre o bilhete: secretaria da ${input.schoolName}.`,
    x + pad,
    top - h + pad + 9,
    7.5,
    w - pad * 2,
    MUTED,
  )
  if (qrContent) {
    const image = await qrImage(doc, qrContent)
    page.drawImage(image, {
      x: x + w - pad - qrSize,
      y: top - h / 2 - qrSize / 2 + 6,
      width: qrSize,
      height: qrSize,
    })
  }
}

async function drawBadge(
  doc: PDFDocument,
  page: PDFPage,
  fonts: Fonts,
  input: PrintInput,
  badge: BadgePrintItem,
  x: number,
  top: number,
  w: number,
  h: number,
) {
  dashedRect(page, x, top - h, w, h)
  const band = 24
  page.drawRectangle({ x, y: top - band, width: w, height: band, color: GREEN })
  const header = printable(fonts.bold, `${input.schoolName} · ${badge.className}`)
  draw(page, fonts.bold, header, x + 12, top - 16, fit(fonts.bold, header, 9.5, w - 24), WHITE)
  const qrSize = 96
  const leftW = w - qrSize - 36
  const midY = top - band - 14
  // O círculo com a inicial do apelido.
  page.drawCircle({ x: x + 12 + 18, y: midY - 18, size: 18, color: YELLOW })
  const initial = printable(fonts.bold, (badge.nickname.trim().charAt(0) || '?').toUpperCase())
  draw(
    page,
    fonts.bold,
    initial,
    x + 30 - fonts.bold.widthOfTextAtSize(initial, 16) / 2,
    midY - 24,
    16,
  )
  const nick = printable(fonts.bold, badge.nickname)
  draw(page, fonts.bold, nick, x + 12, midY - 58, fit(fonts.bold, nick, 18, leftW))
  draw(page, fonts.mono, formatSchoolBadgeCode(badge.code), x + 12, midY - 84, 18)
  const image = await qrImage(doc, badge.qr)
  page.drawImage(image, {
    x: x + w - qrSize - 12,
    y: midY - qrSize,
    width: qrSize,
    height: qrSize,
  })
  paragraph(
    page,
    fonts.regular,
    `Para entrar nos tablets da escola. Vale o ano de ${badge.validThrough.slice(0, 4)}. Não abre o Sistema Zero fora da escola.`,
    x + 12,
    top - h + 22,
    7.5,
    w - 24,
    MUTED,
  )
}

/** Monta o PDF: as folhas dos bilhetes (4 por folha) e depois as dos crachás (8 por folha). */
export async function buildPrintPdf(input: PrintInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Bilhetes e crachás · ${input.schoolName}`)
  doc.setCreator('Sistema Zero Escola')
  doc.setProducer('Sistema Zero Escola')
  const fonts: Fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    mono: await doc.embedFont(StandardFonts.CourierBold),
  }
  const ticketH = (A4_H - MARGIN * 2) / 4
  for (let i = 0; i < input.tickets.length; i += 4) {
    const page = doc.addPage([A4_W, A4_H])
    for (const [j, ticket] of input.tickets.slice(i, i + 4).entries())
      await drawTicket(
        doc,
        page,
        fonts,
        input,
        ticket,
        MARGIN,
        A4_H - MARGIN - j * ticketH,
        A4_W - MARGIN * 2,
        ticketH,
      )
  }
  const badgeW = (A4_W - MARGIN * 2) / 2
  const badgeH = (A4_H - MARGIN * 2) / 4
  for (let i = 0; i < input.badges.length; i += 8) {
    const page = doc.addPage([A4_W, A4_H])
    for (const [j, badge] of input.badges.slice(i, i + 8).entries())
      await drawBadge(
        doc,
        page,
        fonts,
        input,
        badge,
        MARGIN + (j % 2) * badgeW,
        A4_H - MARGIN - Math.floor(j / 2) * badgeH,
        badgeW,
        badgeH,
      )
  }
  return doc.save()
}
