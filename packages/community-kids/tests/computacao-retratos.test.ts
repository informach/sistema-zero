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

test('na fila do Festival em Código, cada pessoa tem o próprio retrato', () => {
  const js = ler('computacao-arquiteto/basico')
  const pessoas = lista(js.match(/const people = \[([^\]]+)\]/)?.[1])
  const rostos = lista(js.match(/images\[\[([^\]]+)\]/)?.[1])
  expect(pessoas).toHaveLength(4)
  expect(rostos).toEqual(pessoas.map(chave))
  for (const rosto of rostos) expect(entregues('arquiteto-basico')).toContain(rosto ?? '')
})

test('no mural da Cidade em Movimento, cada autor tem o próprio retrato', () => {
  const js = ler('computacao-visionario/intermediario')
  const mapa = Object.fromEntries(
    [...(js.match(/images\[\{([^}]+)\}\[nome\]\]/)?.[1] ?? '').matchAll(/(\S+): '([^']+)'/g)].map(
      (m) => [m[1], m[2]],
    ),
  )
  const autores = ['names', 'rotation'].flatMap((nome) =>
    lista(js.match(new RegExp(`  ${nome} = \\[('[^\\]]+)\\]`))?.[1]),
  )
  expect(autores).toHaveLength(12)
  for (const autor of autores) {
    expect(mapa[autor ?? '']).toBe(chave(autor))
    expect(entregues('visionario-intermediario')).toContain(chave(autor))
  }
})
