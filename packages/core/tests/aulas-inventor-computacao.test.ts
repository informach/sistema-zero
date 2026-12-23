import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createFaiscaGameState } from '../src/activity-games'
import { effectiveCourseBncc } from '../src/band-authoring'
import { BNCC_CATALOG_ROWS } from '../src/bncc/catalog.generated'
import { isInteractiveBlock, isLearningManifest, publicInteractiveBlock } from '../src/learning'
import { parseLessonCurriculumRefs } from '../src/learning/curriculum-refs'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

const planos = [
  ['102', '10'],
  ['0011 1100', '11'],
  ['10', '10'],
  ['11', '20'],
  ['11', '01'],
  ['120', '01 10'],
  ['00 21', '22'],
  ['120', '111'],
  ['21', '111'],
  ['12', '011'],
  ['10', '101'],
  ['101', '11'],
  ['11', '101'],
  ['001', '002'],
  ['000 001 010 011 100 101 110 111', '101'],
]
const pasta = import.meta.dir + '/../../../docs/aulas-interativas/inventor/computacao/nativo/'
const curso = JSON.parse(readFileSync(pasta + 'curso.json', 'utf8'))
test('Computação · Inventor · o percurso cadastra as quinze aulas na ordem dos vídeos', () => {
  expect(curso.lessonFiles).toEqual(planos.map((_, i) => 'aula-' + (i + 1) + '.manifesto.json'))
  expect(curso.learner).toBe('child')
})
for (const [i, par] of planos.entries()) {
  test(
    'Computação · Inventor · aula ' +
      (i + 1) +
      ' · valida todas as combinações, inclusive rotas alternativas',
    () => {
      const manifesto = JSON.parse(readFileSync(pasta + curso.lessonFiles[i], 'utf8'))
      expect(isLearningManifest(manifesto)).toBe(true)
      expect(manifesto.lessonSlug).toBe('computacao-inventor-aula-' + (i + 1))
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
      expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('"solution"')
      expect(block.activity.momentos).toHaveLength(2)
      const anteriores: Record<string, string> = {}
      for (const [j, m] of block.activity.momentos.entries()) {
        const c = m.interaction.config
        if (c.mechanic !== 'aula_iv_computacao') throw Error('Cena inválida')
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
        const certa = boas[0]!.split('').map(Number)
        for (const palpite of [0, 1, 2, 3]) {
          const valor = evaluateLearningNoServidor(block, {
            ...anteriores,
            momento: j,
            ['estado' + j]: JSON.stringify({
              ...state,
              play: { ...state.play, passos: certa, palpite },
            }),
          })
          expect(valor.momento?.result === 'passed').toBe(
            palpite < (c.previsao?.opcoes.length ?? 0),
          )
        }
        for (let t = 0; t < certa.length; t++)
          expect(avaliar(certa.slice(0, t)).momento?.result).not.toBe('passed')
        expect(avaliar(certa, 'outra').passed).toBe(false)
        expect(avaliar([...certa, 0]).momento?.result).not.toBe('passed')
        expect(avaliar(certa.map(() => -1)).momento?.result).not.toBe('passed')
        expect(avaliar(certa.map(() => 9)).momento?.result).not.toBe('passed')
        const todas = c.grupos.reduce<string[]>(
          (lista, g) => lista.flatMap((k) => g.opcoes.map((_, i) => k + i)),
          [''],
        )
        for (const codigo of todas) {
          const r = avaliar(codigo.split('').map(Number))
          expect(r.momento?.result === 'passed').toBe(boas.includes(codigo))
          expect(r.passed).toBe(j === 1 && boas.includes(codigo))
        }
        if (boas.length > 1) {
          const copia = structuredClone(block.activity)
          const sol = copia.momentos[j]?.interaction.solution
          if (sol?.mechanic !== 'aula_iv_computacao') throw Error('Plano ausente')
          Object.assign(sol, { planos: sol.planos.slice(1) })
          expect(isFaiscaGameActivityCompleta(copia)).toBe(false)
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
test('A matriz referencia todas as habilidades anuais do catálogo e os respectivos roteiros', () => {
  const matriz = readFileSync(pasta + '../roteiros/BNCC.md', 'utf8')
  const linhas = [...matriz.matchAll(/^## (EF\d+CO\d+) · Aula (\d+) · /gm)]
  const catalogo = BNCC_CATALOG_ROWS.filter(([codigo]) => /^EF0[67]CO/.test(codigo)).map(
    ([codigo]) => codigo,
  )
  expect(linhas.map((m) => m[1]).sort()).toEqual([...catalogo].sort())
  for (const [, codigo, n] of linhas) {
    const roteiro = readFileSync(pasta + '../roteiros/aula-' + n + '.md', 'utf8')
    expect(roteiro).toContain(codigo!)
    expect(curso.lessonFiles).toContain('aula-' + n + '.manifesto.json')
  }
})

test('As aulas entregam as 21 referências ao mapa do professor, com as posições em que aparecem', () => {
  const porAula = JSON.parse(readFileSync(pasta + 'referencias-bncc.json', 'utf8'))
  const aulas = curso.lessonFiles as string[]
  const referencias = aulas.flatMap((file, i) => {
    const { lessonSlug } = JSON.parse(readFileSync(pasta + file, 'utf8'))
    const lista = parseLessonCurriculumRefs(porAula[lessonSlug])
    if ('error' in lista) throw Error(lista.error)
    expect(lista.refs.length).toBeGreaterThan(0)
    const roteiro = readFileSync(pasta + '../roteiros/aula-' + (i + 1) + '.md', 'utf8')
    for (const ref of lista.refs) expect(roteiro).toContain(ref.code)
    return lista.refs.map((r) => ({ ...r, lessonPosition: i + 1 }))
  })
  expect(Object.keys(porAula)).toHaveLength(aulas.length)
  const efetivas = effectiveCourseBncc([], referencias)
  expect(efetivas).toHaveLength(21)
  for (const [code, text] of BNCC_CATALOG_ROWS.filter(([c]) => /^EF0[67]CO/.test(c))) {
    expect(efetivas.find((r) => r.code === code)).toMatchObject({ code, text, from: 'lessons' })
  }
})

test('Computação · Inventor · o Ver exemplo de cada momento mostra o gesto sem passar por uma escolha aceita', () => {
  for (const arquivo of curso.lessonFiles as string[]) {
    const block = JSON.parse(readFileSync(pasta + arquivo, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(block) || block.activity.type !== 'faisca-game') throw Error(arquivo)
    expect(isFaiscaGameActivityCompleta(block.activity)).toBe(true)
    for (const [j, m] of block.activity.momentos.entries()) {
      const c = m.interaction.config
      const s = m.interaction.solution
      if (c.mechanic !== 'aula_iv_computacao' || s?.mechanic !== 'aula_iv_computacao')
        throw Error(arquivo)
      expect(c.exemplo, arquivo + ' · ' + j).toBeDefined()
      // Sem o exemplo (manifesto de antes da revisão), o momento continua válido.
      const sem = structuredClone(block.activity)
      delete (sem.momentos[j]!.interaction.config as { exemplo?: unknown }).exemplo
      expect(isFaiscaGameActivityCompleta(sem)).toBe(true)
      // Um exemplo igual à resposta é recusado, menos quando toda combinação é aceita.
      const todas = s.planos.length === c.grupos.reduce((t, g) => t * g.opcoes.length, 1)
      const resposta = structuredClone(block.activity)
      Object.assign(resposta.momentos[j]!.interaction.config, { exemplo: s.planos[0] })
      expect(isFaiscaGameActivityCompleta(resposta)).toBe(todas)
    }
  }
})
