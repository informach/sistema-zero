import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { refresh } from './catalogo'
import { margemDeEdicao } from './faisca'
import { art, read } from './kit'
import { inspect, recipe } from './receita'

test('Estação Aberta mantém a pergunta completa, a resposta em espera e as duas partes editáveis', () => {
  const old = process.env.EDISVG_SOMENTE_ARQUITETO
  try {
    process.env.EDISVG_SOMENTE_ARQUITETO = '1'
    const entries = refresh()
    expect(entries).toHaveLength(30)
    for (const [i, entry] of entries.entries()) {
      expect(entry.faixa).toBe('arquiteto')
      expect(entry.c.aula).toBe(1 + Math.floor(i / 2))
      expect(entry.id.endsWith('-p0' + (1 + (i % 2)))).toBe(true)
      expect(margemDeEdicao(entry)).toBe(1.5)
      const r = recipe.parse(JSON.parse(read(entry.file)))
      inspect(entry, r)
      for (const piece of r.pecas) {
        expect(existsSync(join(art, '../estudio', piece.arte + '.svg'))).toBe(true)
      }
      const questions = entry.texto.split('[short pause]').slice(0, -1)
      const stops = entry.c.eventos.filter((e: { pausaS?: number }) => e.pausaS)
      expect(stops.length).toBe(questions.length)
      for (const [j, sentence] of questions.entries()) {
        const spoken = sentence
          .replace(/\[[^\]]*\]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
        expect(spoken.endsWith(stops[j].ancora)).toBe(true)
      }
      const lines = entry.c.eventos.filter((e: { pose?: string }) => e.pose === 'falando')
      expect(r.dialogos.map((d) => [d.ator, d.fala])).toEqual(
        lines.map((e: { alvo: string; ancora: string }) => [e.alvo, e.ancora]),
      )
    }
  } finally {
    if (old === undefined) delete process.env.EDISVG_SOMENTE_ARQUITETO
    else process.env.EDISVG_SOMENTE_ARQUITETO = old
  }
})
