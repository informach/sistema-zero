import { PDFDocument, rgb, StandardFonts } from '@cantoo/pdf-lib'
import { avaliar } from './contas'
import type { Arquivo } from './modelo'
import { baixar } from './saida'

/** Gera localmente, sem incluir comentários, versões anteriores ou notas do apresentador. */
export async function imprimir(
  arquivos: Arquivo[],
  acervo: Arquivo[],
  imagem: (f: Arquivo) => Promise<string>,
  nome: string,
) {
  const doc = await PDFDocument.create()
  const fonte = await doc.embedFont(StandardFonts.Helvetica)
  const forte = await doc.embedFont(StandardFonts.HelveticaBold)
  const aceitos = new Set(fonte.getCharacterSet())
  const limpar = (s: string) =>
    Array.from(s, (x) => (aceitos.has(x.codePointAt(0)!) ? x : ' ')).join('')
  for (const f of arquivos) {
    const d = f.dados
    const paginas =
      f.tipo === 'Slides'
        ? (d.paginas ?? [])
        : [
            {
              titulo: d.titulo || f.nome,
              texto: d.texto ?? '',
              imagem: f.tipo === 'Desenho' ? f.id : d.imagem,
              grafico: f.tipo === 'Planilha' ? f.id : undefined,
            },
          ]
    for (const quadro of paginas) {
      const slide = f.tipo === 'Slides'
      const nova = () => doc.addPage(slide ? [842, 595] : [595, 842])
      let p = nova()
      if (slide && d.acento) {
        const canal = (i: number) => parseInt(d.acento!.slice(i, i + 2), 16) / 255
        p.drawRectangle({
          x: 0,
          y: p.getHeight() - 12,
          width: p.getWidth(),
          height: 12,
          color: rgb(canal(1), canal(3), canal(5)),
        })
      }
      const largura = p.getWidth() - 80
      let y = p.getHeight() - 50
      function escrever(s: string, tam = 13, b = false) {
        if (!s) return
        const letra = b ? forte : fonte
        for (const linha of s.split('\n')) {
          const partes = limpar(linha).match(/\S{1,35}\s*|\s+/g) ?? ['']
          let atual = ''
          const render = () => {
            if (y < 48) {
              p = nova()
              y = p.getHeight() - 50
            }
            p.drawText(atual, { x: 40, y, font: letra, size: tam, color: rgb(0.08, 0.16, 0.23) })
            y -= tam * 1.45
          }
          for (const t of partes) {
            if (atual && letra.widthOfTextAtSize(atual + t, tam) > largura) {
              render()
              atual = ''
            }
            atual += t
          }
          render()
        }
        y -= 8
      }
      escrever(d.cabecalho ?? '', 10)
      escrever(quadro.titulo, slide ? 26 : 20, true)
      escrever(quadro.texto, slide ? 17 : 13, !!d.negrito)
      const desenho = acervo.find((a) => a.id === quadro.imagem)
      if (desenho) {
        const img = await doc.embedPng(await imagem(desenho))
        const tamanho = img.scaleToFit(largura, slide ? 220 : 300)
        if (y < tamanho.height + 45) {
          p = nova()
          y = p.getHeight() - 50
        }
        y -= tamanho.height
        p.drawImage(img, { x: 40, y, ...tamanho })
        y -= 18
      }
      escrever(d.legenda ?? '', 11)
      const grade = acervo.find((a) => a.id === quadro.grafico)
      if (grade?.dados.grade) {
        const dados = avaliar(grade.dados.grade)
        const col = grade.dados.coluna ?? 1
        const max = Math.max(0.01, ...dados.map((l) => Math.abs(l[col]?.valor ?? 0)))
        for (const l of dados) {
          escrever(l.map((c) => c.texto).join('   |   '), 11)
          if (slide && l[col]?.valor)
            p.drawRectangle({
              x: 40,
              y: y + 12,
              width: (largura * Math.abs(l[col]!.valor!)) / max,
              height: 7,
              color: rgb(0.05, 0.45, 0.38),
            })
        }
      }
      escrever(d.tabela ?? '', 12)
      escrever(d.fonte ?? '', 10)
    }
  }
  const paginas = doc.getPages()
  paginas.forEach((p, i) => {
    p.drawText(`${i + 1} / ${paginas.length}`, { x: 40, y: 20, font: fonte, size: 9 })
  })
  const bytes = await doc.save()
  baixar(nome + '.pdf', new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
}
