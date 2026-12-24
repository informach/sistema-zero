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
  ['01 10', '02 20', '10'],
  ['001 010 100', '100'],
  ['01', '10', '10'],
  ['12', '10'],
  ['01', '10', '10'],
  ['10', '01'],
  ['00', '11', '01'],
  ['01', '10', '11'],
  ['10', '01', '10'],
  ['01 10', '01 11', '213'],
  ['11', '00', '10'],
  ['01', '10', '11'],
]
// Só a aula 3 tem um terceiro momento sem vídeo próprio.
const comTerceiroVideo = [1, 5, 7, 8, 9, 10, 11, 12]
const pasta = import.meta.dir + '/../../../docs/aulas-interativas/explorador/computacao/nativo/'
const curso = JSON.parse(readFileSync(pasta + 'curso.json', 'utf8'))
test('Computação · Explorador · o percurso cadastra as doze aulas na ordem dos vídeos', () => {
  expect(curso.lessonFiles).toEqual(planos.map((_, i) => 'aula-' + (i + 1) + '.manifesto.json'))
  expect(curso.learner).toBe('child')
})
for (const [i, par] of planos.entries()) {
  test(
    'Computação · Explorador · aula ' +
      (i + 1) +
      ' · valida todas as combinações, inclusive rotas alternativas',
    () => {
      const manifesto = JSON.parse(readFileSync(pasta + curso.lessonFiles[i], 'utf8'))
      expect(isLearningManifest(manifesto)).toBe(true)
      expect(manifesto.lessonSlug).toBe('computacao-explorador-aula-' + (i + 1))
      expect(
        manifesto.sections.map(
          (s: { completion: { blockIds: string[] } }) => s.completion.blockIds,
        ),
      ).toEqual([
        ['video-1'],
        ['video-2'],
        ...(comTerceiroVideo.includes(i + 1) ? [['video-3']] : []),
        ['faca-voce'],
      ])
      const block = manifesto.blocks.at(-1).content
      if (!isInteractiveBlock(block) || block.activity.type !== 'faisca-game')
        throw Error('Prática ausente')
      expect(block.required).toBe(true)
      expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
      if (i === 1) {
        const incompleta = structuredClone(block.activity)
        const sol = incompleta.momentos[0]?.interaction.solution
        if (sol?.mechanic !== 'aula_exp_computacao') throw Error('Plano ausente')
        Object.assign(sol, { planos: [[0, 0, 1]] })
        expect(isFaiscaGameActivityCompleta(incompleta)).toBe(false)
      }
      expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('"solution"')
      expect(block.activity.momentos).toHaveLength(par.length)
      const anteriores: Record<string, string> = {}
      for (const [j, m] of block.activity.momentos.entries()) {
        const c = m.interaction.config
        if (c.mechanic !== 'aula_exp_computacao') throw Error('Cena inválida')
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
        if (state.play.mechanic === 'aula_exp_computacao') {
          const estado = { ...state, play: { ...state.play, passos: certa, cartaz: 3 } }
          const r = evaluateLearningNoServidor(block, {
            ...anteriores,
            momento: j,
            ['estado' + j]: JSON.stringify(estado),
          })
          expect(r.momento?.result === 'passed').toBe(c.cena === 'capa' || c.cena === 'formatos')
        }
        expect(avaliar(certa, 'outra').passed).toBe(false)
        expect(avaliar([0, 0, 0, 0]).passed).toBe(false)
        expect(avaliar(Array(n).fill(-1)).momento?.result).not.toBe('passed')
        if (c.depois) {
          expect(avaliar([certa[0]!, -1]).momento?.feedback).toBe(c.depois)
          expect(avaliar([-1, certa[1]!]).momento?.result).not.toBe('passed')
        }
        const opcoes = i === 3 || c.cena === 'formatos' ? 4 : 3
        for (let k = 0; k < opcoes ** n; k++) {
          const codigo = k.toString(opcoes).padStart(n, '0')
          const r = avaliar(codigo.split('').map(Number))
          expect(r.momento?.result === 'passed').toBe(boas.includes(codigo))
          expect(r.passed).toBe(j === par.length - 1 && boas.includes(codigo))
        }
        if (j)
          expect(
            evaluateLearningNoServidor(block, { momento: j, ['estado' + j]: resposta(certa) })
              .passed,
          ).toBe(false)
        anteriores['estado' + j] = resposta(certa)
      }
    },
  )
}
test('A matriz referencia todas as habilidades anuais do catálogo e os respectivos roteiros', () => {
  const matriz = readFileSync(pasta + '../roteiros/BNCC.md', 'utf8')
  const linhas = [...matriz.matchAll(/^## (EF\d+CO\d+) · Aula (\d+) · /gm)]
  const catalogo = BNCC_CATALOG_ROWS.filter(([codigo]) => /^EF0[23]CO/.test(codigo)).map(
    ([codigo]) => codigo,
  )
  expect(linhas.map((m) => m[1]).sort()).toEqual([...catalogo].sort())
  for (const [, codigo, n] of linhas) {
    const roteiro = readFileSync(pasta + '../roteiros/aula-' + n + '.md', 'utf8')
    expect(roteiro).toContain(codigo!)
    expect(curso.lessonFiles).toContain('aula-' + n + '.manifesto.json')
  }
})
