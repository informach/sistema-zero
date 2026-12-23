import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { createFaiscaGameState, type FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import {
  type FaiscaGameActivity,
  isInteractiveBlock,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  avancouNaAula,
  FaiscaGameStage,
} from '../src/components/activity-library/games/faisca-game-stage'
import { reverFalaAoAbrir } from '../src/components/faisca-game-lesson'
import { InteractiveLessonBlock } from '../src/components/learning-activity'

/**
 * O Faça você das aulas de todas as faixas (revisão de 22/12/2026, a régua da Faísca levada às
 * outras): a história escrita, o Rever que fala, o avanço parcial e o título repetido.
 */
const AULAS = `${import.meta.dir}/../../../docs/aulas-interativas`

function manifesto(caminho: string) {
  return JSON.parse(readFileSync(`${AULAS}/${caminho}`, 'utf8')) as {
    blocks: { content?: unknown }[]
  }
}
function facaVoce(caminho: string) {
  const bloco = manifesto(caminho).blocks.find(
    (b) =>
      isInteractiveBlock(b.content) &&
      (b.content.activity as { type?: string }).type === 'faisca-game',
  )?.content
  if (!isInteractiveBlock(bloco)) throw new Error(`${caminho} sem Faça você`)
  return bloco
}
function marcacao(caminho: string) {
  return renderToStaticMarkup(
    <InteractiveLessonBlock
      block={{
        id: 'faca',
        blockRevision: 'r1',
        kind: 'interactive',
        sortOrder: 0,
        content: publicInteractiveBlock(facaVoce(caminho)),
      }}
    />,
  )
}

describe('a história escrita na tela do Faça você', () => {
  test.each([
    ['faisca/computacao/nativo/aula-1.manifesto.json'],
    ['explorador/computacao/nativo/aula-3.manifesto.json'],
    ['construtor/computacao/nativo/aula-4.manifesto.json'],
    ['inventor/computacao/nativo/aula-4.manifesto.json'],
    ['arquiteto/computacao/nativo/aula-4.manifesto.json'],
    ['visionario/computacao/nativo/aula-4.manifesto.json'],
  ])('%s: sem a fala inteira do vídeo, com o Rever', (caminho) => {
    const html = marcacao(caminho)
    expect(html).not.toContain('Ouvir ou ler')
    expect(html).not.toContain('Orientação')
    expect(html).toContain('Rever')
    // O texto da história não chega à tela (nem escondido).
    const atividade = facaVoce(caminho).activity as FaiscaGameActivity
    const historia = (atividade.momentos[0]?.interaction.config as { historia?: string }).historia
    expect(historia?.length).toBeGreaterThan(100)
    expect(html).not.toContain(historia?.slice(0, 60) ?? '')
  })

  test('o Realizador e as formações dos pais e educadores (sem vídeo) mantêm a orientação', () => {
    for (const caminho of [
      'realizador/computacao/nativo/aula-4.manifesto.json',
      'pais/computacao/nativo/aula-1.manifesto.json',
      'professores/computacao/nativo/aula-1.manifesto.json',
    ]) {
      const html = marcacao(caminho)
      // Um botão na linha dos momentos, ao lado do Rever; o texto só abre com ele.
      expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*?Orientação<\/span><\/button>/)
      expect(html).not.toContain('data-orientacao')
    }
  })

  test('só a Faísca fica com a tela dela (a régua do tablet não a alcança)', () => {
    expect(marcacao('faisca/computacao/nativo/aula-1.manifesto.json')).toContain(
      'data-faca-da-faisca=""',
    )
    for (const caminho of [
      'explorador/computacao/nativo/aula-3.manifesto.json',
      'inventor/educacao-financeira/nativo/aula-3.manifesto.json',
      'realizador/computacao/nativo/aula-4.manifesto.json',
    ])
      expect(marcacao(caminho)).not.toContain('data-faca-da-faisca')
  })
})

/** O manifesto da aula N de Matemática da faixa (o arquivo começa pelo número). */
function matematica(faixa: string, n: number) {
  const pasta = `${faixa}/matematica-olimpica/aulas`
  const prefixo = `${String(n).padStart(2, '0')}-`
  const nome = readdirSync(`${AULAS}/${pasta}`).find(
    (f) => f.startsWith(prefixo) && f.endsWith('.manifesto.json'),
  )
  if (!nome) throw new Error(`${pasta} sem a aula ${n}`)
  return `${pasta}/${nome}`
}

describe('o título "Faça você" aparece uma vez só (o chip)', () => {
  test.each([
    'explorador/educacao-financeira/nativo/aula-2.manifesto.json',
    matematica('construtor', 4),
    matematica('arquiteto', 9),
    'inventor/educacao-financeira/nativo/aula-3.manifesto.json',
    'realizador/educacao-financeira/nativo/aula-3.manifesto.json',
  ])('%s', (caminho) => {
    const html = marcacao(caminho)
    expect(html).toContain('data-chip="faisca-game"')
    expect(html).toMatch(/<h3[^>]*class="sr-only"[^>]*>Faça você<\/h3>/)
  })
})

test('o Rever fala ao abrir só na Faísca e no Explorador', () => {
  for (const m of ['aula_computacao', 'aula_financas', 'aula_lugares', 'aula_pares'])
    expect(reverFalaAoAbrir(m)).toBe(true)
  for (const m of ['aula_exp_computacao', 'aula_exp_financas', 'aula_exp_casas', 'aula_exp_area'])
    expect(reverFalaAoAbrir(m)).toBe(true)
  for (const m of [
    'aula_ct_computacao',
    'aula_ct_financas',
    'aula_con_casas',
    'aula_iv_computacao',
    'aula_inv_restos',
    'aula_rl_computacao',
  ])
    expect(reverFalaAoAbrir(m)).toBe(false)
})

describe('avanço parcial: a primeira parte certa aparece como avanço', () => {
  test('a regra por mecânica', () => {
    // Em duas partes: falta a segunda (sem `ajustar`).
    for (const m of [
      'aula_computacao',
      'aula_financas',
      'aula_exp_computacao',
      'aula_exp_financas',
      'aula_ct_financas',
    ]) {
      expect(avancouNaAula(m, ['etapa-2'])).toBe(true)
      expect(avancouNaAula(m, ['etapa-2', 'ajustar'])).toBe(false)
      expect(avancouNaAula(m, ['ajustar'])).toBe(false)
      expect(avancouNaAula(m, [])).toBe(false)
    }
    // Plano em escolhas: a recusa veio depois da primeira escolha.
    for (const m of [
      'aula_ct_computacao',
      'aula_iv_computacao',
      'aula_aq_computacao',
      'aula_vs_computacao',
      'aula_rl_computacao',
    ]) {
      expect(avancouNaAula(m, ['ajustar', 'passo-1'])).toBe(true)
      expect(avancouNaAula(m, ['ajustar', 'passo-2'])).toBe(true)
      expect(avancouNaAula(m, ['ajustar', 'passo-0'])).toBe(false)
      expect(avancouNaAula(m, ['ajustar'])).toBe(false)
    }
    expect(avancouNaAula('aula_rl_computacao', ['ajustar', 'passo-3', 'avancou'])).toBe(true)
    // As outras mecânicas não mudam.
    expect(avancouNaAula('aula_con_casas', ['etapa-2'])).toBe(false)
    expect(avancouNaAula('aula_lugares', ['etapa-2'])).toBe(false)
  })

  /** O primeiro momento de uma aula, conferido com o plano dado pelo avaliador do servidor. */
  function conferido(caminho: string, passos: (plano: readonly number[]) => number[]) {
    const atividade = facaVoce(caminho).activity as FaiscaGameActivity
    const { config, solution } = atividade.momentos[0]?.interaction ?? {}
    if (!config || !solution) throw new Error('Momento sem config')
    const plano = 'planos' in solution ? solution.planos[0] : undefined
    if (!plano || plano.length < 2) throw new Error('O teste exige ao menos duas escolhas.')
    const inicial = createFaiscaGameState(config)
    const estado = {
      ...inicial,
      play: { ...inicial.play, passos: passos(plano) },
    }
    return { config, estado, avaliado: evaluateFaiscaGame(config, solution, estado) }
  }

  test.each([
    ['construtor/computacao/nativo/aula-4.manifesto.json'],
    ['inventor/computacao/nativo/aula-4.manifesto.json'],
    ['arquiteto/computacao/nativo/aula-4.manifesto.json'],
    ['visionario/computacao/nativo/aula-4.manifesto.json'],
    ['realizador/computacao/nativo/aula-4.manifesto.json'],
  ])('%s: a segunda escolha errada é avanço; a primeira errada, não', (caminho) => {
    // A primeira escolha certa e a segunda trocada (o grupo tem pelo menos duas opções).
    const segunda = conferido(caminho, (p) => p.map((v, i) => (i === 1 ? (v === 0 ? 1 : 0) : v)))
    expect(segunda.avaliado.result).toBe('not_yet')
    expect(avancouNaAula(segunda.config.mechanic, segunda.avaliado.marks ?? [])).toBe(true)
    const primeira = conferido(caminho, (p) => p.map((v, i) => (i === 0 ? (v === 0 ? 1 : 0) : v)))
    expect(primeira.avaliado.result).toBe('not_yet')
    expect(avancouNaAula(primeira.config.mechanic, primeira.avaliado.marks ?? [])).toBe(false)
  })

  /** O palco com a última conferência: a borda do balão diz se foi avanço. */
  function balao(config: FaiscaGameConfig, marks: string[]) {
    const html = renderToStaticMarkup(
      <FaiscaGameStage
        stepId="m1"
        prompt="Faça o pedido."
        hints={['Uma dica.']}
        config={config}
        state={createFaiscaGameState(config)}
        result={{
          stepId: 'm1',
          state: createFaiscaGameState(config),
          result: 'not_yet',
          feedback: 'Agora a segunda parte.',
          summary: '',
          withSupport: false,
          recordedAt: new Date(0).toISOString(),
          marks,
        }}
        disabled={false}
        readOnly={false}
        canCheck
        delayed={false}
        hintCount={0}
        onHint={() => {}}
        onChange={() => {}}
        onReset={() => {}}
        onCheck={() => {}}
        onDecide={() => {}}
      />,
    )
    const classe = html.match(/class="fg-balloon[^"]*"/)?.[0] ?? ''
    return classe.includes('border-emerald-300')
      ? 'verde'
      : classe.includes('border-amber-300')
        ? 'amarela'
        : classe
  }

  test.each([
    ['explorador/computacao/nativo/aula-3.manifesto.json', ['etapa-2'], 'verde'],
    ['explorador/computacao/nativo/aula-3.manifesto.json', ['etapa-2', 'ajustar'], 'amarela'],
    ['explorador/educacao-financeira/nativo/aula-2.manifesto.json', ['etapa-2'], 'verde'],
    ['construtor/educacao-financeira/nativo/aula-3.manifesto.json', ['etapa-2'], 'verde'],
    ['inventor/computacao/nativo/aula-4.manifesto.json', ['ajustar', 'passo-1'], 'verde'],
    ['inventor/computacao/nativo/aula-4.manifesto.json', ['ajustar', 'passo-0'], 'amarela'],
    ['faisca/computacao/nativo/aula-1.manifesto.json', ['etapa-2'], 'verde'],
  ] as const)('%s com %j: borda %s', (caminho, marks, borda) => {
    const atividade = facaVoce(caminho).activity as FaiscaGameActivity
    const config = atividade.momentos[0]?.interaction.config
    if (!config) throw new Error('Momento sem config')
    expect(balao(config, [...marks])).toBe(borda)
  })
})
