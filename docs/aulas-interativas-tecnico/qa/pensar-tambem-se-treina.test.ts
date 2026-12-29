import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PASTA_CURSOS } from './caminhos'
import { extrairPartesElevenLabs, montarTextoElevenLabs } from './roteiro-elevenlabs'

const curso = 'pensar-tambem-se-treina'
const ler = (nome: string) => readFileSync(resolve(PASTA_CURSOS, 'pais', curso, nome), 'utf8')

test('a apostila acompanha a primeira aula e os exercícios não travam a conclusão', () => {
  expect(ler('apostila.pdf').startsWith('%PDF-')).toBe(true)
  const leitura = ler('leitura.md')
  const clipes = new Set<string>()
  for (let n = 1; n <= 8; n++) {
    const aula = `${curso}-aula-${n}`
    const manifesto = JSON.parse(ler(`${aula}.manifesto.json`))
    const partes = extrairPartesElevenLabs(ler(`${aula}.roteiro.md`))
    const edicao = JSON.parse(ler(`${aula}.edicao.json`))
    const ids = partes.map((p) => p.clipe)
    expect(montarTextoElevenLabs(partes)).toBe(ler(`${aula}.elevenlabs.txt`))
    expect(edicao.clipes).toEqual(ids)
    expect(leitura).toContain(`## Aula ${n} · ${manifesto.title}`)
    expect(manifesto.sections).toHaveLength(n <= 6 ? 3 : 2)
    for (const [i, parte] of manifesto.sections.entries()) {
      const video = ids[i]
      expect(video).toBeDefined()
      expect(parte.blockKeys[0]).toBe(video)
      const fim = n === 8 && i === 1
      expect(parte.completion.blockIds).toEqual(fim ? [video, 'certificado'] : [video])
      if (video) clipes.add(video)
    }
    const chaves = manifesto.blocks.map((b: { key: string }) => b.key)
    expect(chaves.includes('apostila')).toBe(n === 1)
    expect(chaves.includes('certificado')).toBe(n === 8)
    expect(chaves.includes(`quiz-a${n}`)).toBe(n >= 2 && n <= 7)
    for (const bloco of manifesto.blocks) {
      if (bloco.content?.kind !== 'quiz') continue
      expect(bloco.content.questions).toHaveLength(2)
      for (const q of bloco.content.questions) {
        expect(q.correctChoiceIds).toHaveLength(1)
        expect(q.choices.map((c: { id: string }) => c.id)).toContain(q.correctChoiceIds[0])
        expect(q.explanation.trim().length).toBeGreaterThan(0)
        expect(leitura).toContain(q.explanation)
      }
    }
  }
  expect(clipes.size).toBe(22)
})
