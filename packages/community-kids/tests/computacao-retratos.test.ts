import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROSTOS } from '../src/components/kids/computacao/tela'

// Em 25/12/2026 a fila do Arquiteto mostrava "B" na Debinha e "R" no Júlio: eram as iniciais dos
// nomes antigos. Quem aparece com nome aparece com o próprio retrato.
const publico = resolve(import.meta.dirname, '../public')
const ler = (pasta: string) => readFileSync(resolve(publico, pasta, 'jogos.js'), 'utf8')
const lista = (texto: string | undefined) =>
  [...(texto ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1])
const chave = (nome = '') => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const entregues = (nivel: keyof typeof ROSTOS) =>
  (ROSTOS[nivel] ?? []).map((arquivo) => arquivo.split('-')[0] ?? '')

test('os retratos que a tela entrega aos jogos existem', () => {
  for (const arquivos of Object.values(ROSTOS))
    for (const arquivo of arquivos ?? [])
      expect({
        arquivo,
        existe: existsSync(resolve(publico, `ilustra/cenas/rosto-${arquivo}.webp`)),
      }).toEqual({ arquivo, existe: true })
})

/** Cada nome vira o retrato dele por `rosto(nome)`, da tela comum: o arquivo tem o nome sem acento. */
const semRetrato = (nivel: keyof typeof ROSTOS, nomes: (string | undefined)[]) =>
  nomes.filter((nome) => !entregues(nivel).includes(chave(nome)))

test('na fila do Festival em Código, cada pessoa tem o próprio retrato', () => {
  const js = ler('computacao-arquiteto/basico')
  const pessoas = lista(js.match(/const people = \[([^\]]+)\]/)?.[1])
  expect(pessoas).toHaveLength(4)
  expect(js).toContain('rosto(people[')
  expect(semRetrato('arquiteto-basico', pessoas)).toEqual([])
})

test('no mural da Cidade em Movimento, cada autor tem o próprio retrato', () => {
  const js = ler('computacao-visionario/intermediario')
  const autores = ['names', 'rotation'].flatMap((nome) =>
    lista(js.match(new RegExp(`  ${nome} = \\[('[^\\]]+)\\]`))?.[1]),
  )
  expect(autores).toHaveLength(12)
  expect(js).toContain('rosto(')
  expect(semRetrato('visionario-intermediario', autores)).toEqual([])
})
