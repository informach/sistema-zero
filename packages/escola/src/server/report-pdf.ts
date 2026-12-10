import 'server-only'
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from '@cantoo/pdf-lib'
import { formatDay } from '@/lib/escola-format'
import { reportNotice, type SchoolReport } from '@/lib/school-report'
import { printable } from './print-pdf'

/** G12: o relatório da turma em PDF (A4 em pé), com as referências da BNCC e o uso. */
const W = 595.28
const H = 841.89
const M = 40
const INK = rgb(0.06, 0.1, 0.2)
const MUTED = rgb(0.27, 0.33, 0.43)
const LINE = rgb(0.85, 0.88, 0.93)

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
  return lines.length ? lines : ['']
}

export async function buildReportPdf(report: SchoolReport): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Relatório · ${report.className}`)
  doc.setCreator('Sistema Zero Escola')
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  let page: PDFPage = doc.addPage([W, H])
  let y = H - M
  const ensure = (height: number) => {
    if (y - height < M) {
      page = doc.addPage([W, H])
      y = H - M
    }
  }
  const text = (t: string, x: number, size: number, font = regular, color = INK) =>
    page.drawText(printable(font, t), { x, y, size, font, color })

  text('Relatório da turma', M, 20, bold)
  y -= 22
  text(`${report.schoolName} · ${report.className}`, M, 11, bold, MUTED)
  y -= 15
  text(
    `De ${formatDay(report.from)} a ${formatDay(report.to)} · Sistema Zero Escola`,
    M,
    10,
    regular,
    MUTED,
  )
  // Revisão da A2: o período com mais atividades do que cabem diz que mostra só as mais recentes.
  const notice = reportNotice(report)
  if (notice) {
    y -= 16
    text(notice, M, 10, bold)
  }
  y -= 24
  for (const [label, value] of [
    ['Alunos na turma', String(report.students)],
    ['Itens atribuídos à turma', String(report.activities.length)],
    ['Habilidades da BNCC praticadas', String(report.refs.length)],
    ['Alunos com pelo menos um item concluído', `${report.concluded} de ${report.students}`],
    [
      'Alunos que fizeram desafio',
      report.challengeStudents === null ? 'Sem leitura agora' : String(report.challengeStudents),
    ],
  ] as const) {
    text(label, M, 10)
    text(value, W - M - bold.widthOfTextAtSize(value, 10), 10, bold)
    y -= 15
  }
  y -= 10
  text('Habilidades praticadas', M, 13, bold)
  y -= 18
  if (report.refsUnavailable) {
    text('As referências da BNCC não puderam ser lidas agora.', M, 10, regular, MUTED)
    y -= 16
  } else if (!report.refs.length) {
    text('Nenhuma habilidade da BNCC nos itens atribuídos no período.', M, 10, regular, MUTED)
    y -= 16
  }
  const cols = { code: M, text: M + 92, count: W - M - 150 }
  for (const ref of report.refs) {
    const lines = wrap(regular, ref.text, 9, cols.count - cols.text - 12)
    const where = wrap(
      regular,
      `${ref.component} · onde: ${ref.where.join(' · ')}`,
      8,
      cols.count - cols.text - 12,
    )
    ensure(14 + (lines.length + where.length) * 11)
    page.drawLine({
      start: { x: M, y: y + 10 },
      end: { x: W - M, y: y + 10 },
      thickness: 0.6,
      color: LINE,
    })
    text(ref.code, cols.code, 9, bold)
    // Itens, quem concluiu sozinho e quem concluiu com apoio (prática, não nota).
    text(
      `${ref.items} itens · ${ref.alone} sozinhos · ${ref.withSupport} com apoio`,
      cols.count,
      8,
      bold,
    )
    for (const line of lines) {
      text(line, cols.text, 9)
      y -= 11
    }
    for (const line of where) {
      text(line, cols.text, 8, regular, MUTED)
      y -= 10
    }
    y -= 6
  }
  for (const item of report.socio) {
    ensure(26)
    page.drawLine({
      start: { x: M, y: y + 10 },
      end: { x: W - M, y: y + 10 },
      thickness: 0.6,
      color: LINE,
    })
    text('Socioemocional', cols.code, 9, bold)
    text(`${item.items} itens · registrado como prática, sem nota`, cols.count, 8, bold)
    text(item.label, cols.text, 9)
    y -= 17
  }
  y -= 8
  ensure(40)
  text('Atividades da escola no período', M, 13, bold)
  y -= 18
  if (!report.activities.length) {
    text('Nenhuma atividade atribuída no período.', M, 10, regular, MUTED)
    y -= 16
  }
  for (const activity of report.activities) {
    const lines = wrap(regular, activity.label, 9, W - M * 2 - 160)
    ensure(lines.length * 11 + 8)
    const count = activity.unread
      ? 'Sem leitura agora'
      : `${activity.withRecord} de ${activity.received} com registro`
    text(count, W - M - regular.widthOfTextAtSize(printable(regular, count), 9), 9)
    for (const line of lines) {
      text(line, M, 9)
      y -= 11
    }
    y -= 4
  }
  y -= 10
  ensure(30)
  for (const line of wrap(
    regular,
    'Mostra o que a turma praticou nas atividades da escola, não é nota nem prova de domínio. As referências de cada aula vêm marcadas pelo Sistema Zero. O que o aluno faz em casa fica com a família.',
    8,
    W - M * 2,
  )) {
    text(line, M, 8, regular, MUTED)
    y -= 10
  }
  return doc.save()
}
