import { expect, test } from 'bun:test'
import { BNCC_SKILLS } from '@sistemazero/core/bncc'
import aulas from '../src/components/familia/learn/libraries/acompanhamento/aulas.json'
import {
  ficha,
  normalizar,
} from '../src/components/familia/learn/libraries/acompanhamento/habilidades'
import fontes from './fixtures/habilidades-bibliotecas.json'

test('todas as chaves de atividades e questões do levantamento de staging têm fichas completas', () => {
  let total = 0
  for (const [ns, chaves] of Object.entries(fontes))
    for (const chave of chaves) {
      const item = ficha(ns, chave)
      expect(item.identificada).toBe(true)
      expect(item.titulo).not.toMatch(/^(?:EF|EM|EI)\d|^[a-z0-9-]+$|[—–]/)
      expect(item.explicacao.length).toBeGreaterThan(15)
      expect(item.casa.length).toBeGreaterThan(24)
      expect(item.casa + item.explicacao).not.toMatch(/[—–]|\*\*|[{}]/)
      total++
    }
  expect(total).toBe(655)
})
test('todas as referências de Computação conferem com o catálogo oficial, inclusive EF05CO011', () => {
  for (const x of BNCC_SKILLS.filter((r) => r.document === 'computacao')) {
    const item = ficha('sistemazero.computacao.avaliacoes', x.code)
    expect(item.bncc).toMatchObject({ codigo: x.code, pagina: x.page, texto: x.text })
    expect(item.identificada).toBe(true)
  }
})
test('as aulas das seis faixas usam o assunto da apostila e não se confundem com outra fonte', () => {
  for (const k of Object.keys(aulas)) {
    const item = ficha('sistemazero.matematica.olimpica', k)
    expect(item.aula).toContain('Aula ')
    expect(item.identificada).toBe(true)
  }
  expect(normalizar('Sequência')).toBe('sequencia')
  for (const k of ['EF99CO99', 'constructor', '__proto__', 'f-forma']) {
    const item = ficha('outra', k)
    expect(item.titulo).not.toContain(k)
    expect(item.identificada).toBe(false)
  }
})
