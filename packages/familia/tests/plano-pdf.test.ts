import { expect, test } from 'bun:test'
import { PDFDocument } from '@cantoo/pdf-lib'
import { buildSheet } from '../src/components/familia/course-tools/plan/plan-pdf'

test('a folha tem uma página A4, acentos e só o primeiro nome no título', async () => {
  for (const size of [5, 7]) {
    const bytes = await buildSheet({
      title: 'O que já fizeram',
      first: 'Ana da Silva',
      rows: Array.from({ length: size }, (_, i) => ({
        heading: 'Sábado · Conversar · Aviões ' + i,
        text: 'Onde isso ajuda? “Mostrou como pensou.” '.repeat(7).slice(0, 240),
        hint: 'Repare se ela explicou a escolha.',
      })),
    })
    const pdf = await PDFDocument.load(bytes)
    expect(pdf.getPages()).toHaveLength(1)
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28)
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(841.89)
    expect(pdf.getTitle()).toBe('O que já fizeram · Ana')
  }
})
