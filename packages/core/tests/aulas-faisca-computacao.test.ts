import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { BNCC_CATALOG_ROWS } from '../src/bncc/catalog.generated'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

const planos = [
  ['10', '01'],
  ['10', '01'],
  ['120', '201'],
  ['01 10', '001 010 100'],
  ['10', '001 010'],
  ['10', '01'],
  ['00', '10'],
  ['00 11', '01 10'],
  ['01', '10 11'],
]
const pasta = import.meta.dir + '/../../../docs/aulas-interativas/faisca/computacao/nativo/'
const curso = JSON.parse(readFileSync(pasta + 'curso.json', 'utf8'))
test('Computação · Faísca · o percurso cadastra as nove aulas na ordem dos vídeos', () => {
  expect(curso.lessonFiles).toEqual(planos.map((_, i) => 'aula-' + (i + 1) + '.manifesto.json'))
  expect(curso.learner).toBe('child')
})
for (const [i, par] of planos.entries()) {
  test(
    'Computação · Faísca · aula ' +
      (i + 1) +
      ' · valida todas as combinações, inclusive rotas alternativas',
    () => {
      const manifesto = JSON.parse(readFileSync(pasta + curso.lessonFiles[i], 'utf8'))
      expect(isLearningManifest(manifesto)).toBe(true)
      expect(manifesto.lessonSlug).toBe('computacao-faisca-aula-' + (i + 1))
      expect(
        manifesto.sections.map(
          (s: { completion: { blockIds: string[] } }) => s.completion.blockIds,
        ),
      ).toEqual([['video-1'], ['video-2'], ['faca-voce']])
      const block = manifesto.blocks.at(-1).content
      if (!isInteractiveBlock(block) || block.activity.type !== 'faisca-game')
        throw Error('Prática ausente')
      expect(block.required).toBe(true)
      expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
      if (i === 3) {
        const incompleta = structuredClone(block.activity)
        const sol = incompleta.momentos[0]?.interaction.solution
        if (sol?.mechanic !== 'aula_computacao') throw Error('Plano ausente')
        Object.assign(sol, { planos: [[0, 1]] })
        expect(isFaiscaGameActivityCompleta(incompleta)).toBe(false)
      }
      expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('"solution"')
      expect(block.activity.momentos).toHaveLength(2)
      const anteriores: Record<string, string> = {}
      for (const [j, m] of block.activity.momentos.entries()) {
        const c = m.interaction.config
        if (c.mechanic !== 'aula_computacao') throw Error('Cena inválida')
        const state = createFaiscaGameState(c)
        const boas = par[j]!.split(' ')
        const resposta = (p: number[], cena: string = c.cena) =>
          JSON.stringify({ ...state, play: { ...state.play, passos: p, cena } })
        const avaliar = (p: number[], cena: string = c.cena) =>
          evaluateLearningNoServidor(block, {
            ...anteriores,
            momento: j,
            ['estado' + j]: resposta(p, cena),
          })
        const n = boas[0]!.length
        const certa = boas[0]!.split('').map(Number)
        expect(avaliar(certa, 'outra').passed).toBe(false)
        expect(avaliar([0, 0, 0, 0]).passed).toBe(false)
        expect(avaliar(Array(n).fill(-1)).momento?.result).not.toBe('passed')
        if (c.depois) {
          expect(avaliar([certa[0]!, -1]).momento?.feedback).toBe(c.depois)
          expect(avaliar([-1, certa[1]!]).momento?.result).not.toBe('passed')
        }
        for (let k = 0; k < 3 ** n; k++) {
          const codigo = k.toString(3).padStart(n, '0')
          const r = avaliar(codigo.split('').map(Number))
          expect(r.momento?.result === 'passed').toBe(boas.includes(codigo))
          expect(r.passed).toBe(j === 1 && boas.includes(codigo))
        }
        if (j === 1)
          expect(
            evaluateLearningNoServidor(block, { momento: 1, estado1: resposta(certa) }).passed,
          ).toBe(false)
        anteriores['estado' + j] = resposta(certa)
      }
    },
  )
}

test('A Faísca articula os objetivos da Educação Infantil e as habilidades do 1º ano em cada roteiro', () => {
  const ler = (nome: string) => readFileSync(pasta + '../roteiros/' + nome + '.md', 'utf8')
  const linhas = [...ler('BNCC').matchAll(/^## ((?:EI03|EF01)CO\d+) · Aulas? (.+)$/gm)]
  const catalogo = BNCC_CATALOG_ROWS.map(([c]) => c).filter((c) => /^(EI03|EF01)CO/.test(c))
  expect(linhas.map((m) => m[1]).sort()).toEqual(catalogo.sort())
  for (const [, codigo, ids] of linhas) {
    for (const i of ids!.split(' e ')) {
      expect(curso.lessonFiles).toContain('aula-' + i + '.manifesto.json')
      expect(ler('aula-' + i)).toContain(codigo!)
    }
  }
  expect(ler('aula-4')).toContain('algoritmo')
})
