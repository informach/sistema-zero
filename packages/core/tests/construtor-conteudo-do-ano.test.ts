import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_CONSTRUTOR_ANO } from '../src/activity-games/aulas-construtor-ano'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  type ConfigDoCon,
  etapaDoCon,
  etapasDoCon,
  type JogadaDoCon,
  jogadaCertaDoCon,
  type SolucaoDoCon,
} from '../src/activity-games/explorador/aula-con-ano'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { regraDoCon } from '../src/activity-games/explorador/con-ano-regras'
import {
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * O "Faça você" das 45 aulas de matemática do Construtor (plano aprovado em 27/12/2026): cada momento
 * é válido, começa por resolver, tem uma jogada certa e anda uma etapa por passo do plano.
 */
type Item = Readonly<{ onde: string; aula: number }> & AulaFaiscaMomento
const TODOS: Item[] = Object.entries(AULAS_CONSTRUTOR_ANO).flatMap(([aula, momentos]) =>
  momentos.map((m, i) => ({ onde: `aula ${aula}.${i + 1}`, aula: Number(aula), ...m })),
)
type Novo = Omit<Item, 'config' | 'solution'> & { config: ConfigDoCon; solution: SolucaoDoCon }
const NOVOS = TODOS.filter((m) => m.config.mechanic === 'aula_con_ano') as unknown as Novo[]

const jogar = (m: Item | Novo, play: Record<string, unknown>) => {
  const config = m.config as Item['config']
  const start = createFaiscaGameState(config)
  const state = { ...start, play: { ...start.play, ...play } as FaiscaGamePlay }
  return evaluateFaiscaGame(
    config,
    m.solution as Item['solution'],
    parseFaiscaGameState(config, state),
  )
}
const certa = (m: Novo): JogadaDoCon => {
  const jogada = jogadaCertaDoCon(m.config, m.solution)
  if (!jogada) throw new Error(`${m.onde}: sem jogada certa`)
  return jogada
}

describe('Construtor: o "Faça você" das 45 aulas', () => {
  test('são 45 aulas, com dois ou três momentos em cada', () => {
    expect(Object.keys(AULAS_CONSTRUTOR_ANO).map(Number)).toEqual(
      Array.from({ length: 45 }, (_, i) => i + 1),
    )
    for (const [aula, momentos] of Object.entries(AULAS_CONSTRUTOR_ANO))
      expect([aula, momentos.length >= 2 && momentos.length <= 3]).toEqual([aula, true])
  })

  test('todo momento é válido e o que a criança recebe não leva a resposta', () => {
    const problemas: string[] = []
    for (const m of TODOS) {
      const config = FaiscaGameConfigSchema.safeParse(m.config)
      const solution = FaiscaGameSolutionSchema.safeParse(m.solution)
      if (!config.success || !solution.success) {
        problemas.push(`${m.onde}: ${config.error?.message ?? solution.error?.message}`)
        continue
      }
      const issue = faiscaGameSolutionIssue(config.data, solution.data)
      if (issue) problemas.push(`${m.onde}: ${issue}`)
      const definicao = ActivityInteractionDefinitionSchema.safeParse({
        version: 1,
        kind: 'faisca_game',
        prompt: m.prompt,
        hints: m.hints,
        config: m.config,
        solution: m.solution,
      })
      if (!definicao.success) {
        problemas.push(`${m.onde}: ${definicao.error.message}`)
        continue
      }
      const daCrianca = JSON.stringify(toLearnerActivityInteraction(definicao.data))
      if (daCrianca.includes(m.solution.explanation))
        problemas.push(`${m.onde}: a solução foi para a criança`)
      if (jogar(m, {}).result !== 'not_yet') problemas.push(`${m.onde}: já começa certa`)
    }
    expect(problemas).toEqual([])
  })

  test('cada momento começa com "No vídeo: ", tem dica e um nome a partir do terceiro', () => {
    const problemas: string[] = []
    for (const momentos of Object.values(AULAS_CONSTRUTOR_ANO))
      for (const [i, m] of momentos.entries()) {
        const onde = `${m.prompt.slice(0, 40)}…`
        if (!m.rever.startsWith('No vídeo: ')) problemas.push(`${onde}: rever`)
        if (!m.hints.length) problemas.push(`${onde}: sem dica`)
        if (i >= 2 !== Boolean(m.nome)) problemas.push(`${onde}: nome do momento ${i + 1}`)
      }
    expect(problemas).toEqual([])
  })

  test('nas telas novas, a jogada certa passa por todas as etapas e termina', () => {
    const problemas: string[] = []
    for (const m of NOVOS) {
      const tudo = certa(m)
      const fim = jogar(m, tudo)
      if (fim.result !== 'passed') problemas.push(`${m.onde}: ${fim.feedback}`)
      const etapas = etapasDoCon(m.config)
      const zerada = createFaiscaGameState(m.config as Item['config'])
        .play as unknown as JogadaDoCon
      // Uma etapa por vez, na ordem do plano.
      let jogada: JogadaDoCon = zerada
      let marks = new Set<string>()
      for (const [i, etapa] of etapas.entries()) {
        const agora = etapaDoCon(m.config, jogada, marks)
        if (agora !== etapa) problemas.push(`${m.onde}: etapa ${i + 1} é ${agora}, e não ${etapa}`)
        jogada =
          etapa === 'antes'
            ? { ...jogada, antes: tudo.antes }
            : etapa === 'quadro'
              ? { ...jogada, valores: tudo.valores }
              : etapa === 'registro'
                ? { ...jogada, registro: tudo.registro }
                : { ...jogada, resposta: tudo.resposta }
        const r = jogar(m, jogada)
        const ultima = i === etapas.length - 1
        if ((r.result === 'passed') !== ultima) problemas.push(`${m.onde}: ${etapa} → ${r.result}`)
        if (!ultima && !r.marks?.includes('avancou'))
          problemas.push(`${m.onde}: ${etapa} não avançou`)
        marks = new Set(r.marks ?? [])
      }
    }
    expect(problemas).toEqual([])
  })

  test('cada engano previsto recebe a fala dele e volta à etapa certa', () => {
    const problemas: string[] = []
    for (const m of NOVOS) {
      const tudo = certa(m)
      for (const [i, r] of (m.solution.registro ?? []).entries()) {
        for (const e of [...(r.erros ?? []), { valor: 7, fala: r.outro }]) {
          if (e.valor === tudo.registro[i] || r.erros?.some((x) => x.valor === 7)) continue
          if (String(e.valor).length > (m.config.lacunas?.[i]?.max ?? 0)) {
            problemas.push(`${m.onde}: ${e.valor} não cabe na lacuna ${i + 1}`)
            continue
          }
          const registro = tudo.registro.map((n, k) => (k < i ? n : k === i ? e.valor : null))
          const saiu = jogar(m, { ...tudo, registro, resposta: null })
          if (saiu.feedback !== e.fala || !saiu.marks?.includes(`lacuna-${i}`))
            problemas.push(`${m.onde}: ${e.valor} → ${saiu.feedback}`)
        }
      }
      for (const [k, porque] of (m.solution.depois?.porques ?? []).entries()) {
        if (k === m.solution.depois?.certa) continue
        const saiu = jogar(m, { ...tudo, resposta: k })
        if (saiu.feedback !== porque) problemas.push(`${m.onde}: carta ${k + 1} → ${saiu.feedback}`)
      }
      for (const [k, porque] of (m.solution.antes?.porques ?? []).entries()) {
        const zerado = regraDoCon(m.config.quadro).inicial(m.config.quadro)
        const saiu = jogar(m, { antes: k, valores: zerado })
        if (saiu.feedback !== porque) problemas.push(`${m.onde}: antes ${k + 1} → ${saiu.feedback}`)
      }
    }
    expect(problemas).toEqual([])
  })

  test('nenhuma frase passa da medida da tela', () => {
    const longas: string[] = []
    for (const m of NOVOS) {
      if (m.prompt.length > 100) longas.push(`${m.onde}: enunciado ${m.prompt.length}`)
      if ((m.config.pede?.length ?? 0) > 100) longas.push(`${m.onde}: pede`)
      for (const l of m.config.painel.linhas) if (l.length > 40) longas.push(`${m.onde}: "${l}"`)
      for (const d of m.hints) if (d.length > 110) longas.push(`${m.onde}: dica "${d}"`)
      if (m.solution.explanation.length > 130) longas.push(`${m.onde}: explicação`)
    }
    expect(longas).toEqual([])
  })

  test('a história inventada aceita qualquer escolha e calcula a resposta dela', () => {
    for (const m of NOVOS.filter((x) => x.config.quadro.tipo === 'inventar')) {
      const q = m.config.quadro
      const tudo = certa(m)
      expect([m.onde, m.config.lacunas?.some((l) => l.daConta)]).toEqual([m.onde, true])
      expect([m.onde, regraDoCon(q).falta(q, tudo.valores, m.solution)]).toEqual([m.onde, null])
    }
  })

  test('os momentos que vêm das 25 aulas continuam com os mesmos números', () => {
    const daBase = new Set(
      Object.values(AULAS_CONSTRUTOR).flatMap((par) => par.map((m) => m.config.mechanic as string)),
    )
    const antigos = TODOS.filter((m) => m.config.mechanic !== 'aula_con_ano')
    expect(antigos.length).toBeGreaterThan(25)
    for (const m of antigos) expect(daBase.has(m.config.mechanic)).toBe(true)
  })
})

describe('o ponto dos milhares, que a aula 2 ensina', () => {
  const textos = (valor: unknown, campo = ''): string[] => {
    if (typeof valor === 'string') return campo === 'tema' ? [] : [valor]
    if (Array.isArray(valor)) return valor.flatMap((v) => textos(v, campo))
    if (valor && typeof valor === 'object')
      return Object.entries(valor).flatMap(([c, v]) => textos(v, c))
    return []
  }

  test('nenhum texto da criança escreve um número de mil em diante sem o ponto', () => {
    const semPonto = TODOS.flatMap((m) =>
      textos(m)
        .filter((texto) => /(?<![\d.,#])\d{4,}(?![\d]|[.,]\d)/.test(texto))
        .map((texto) => `${m.onde}: ${texto}`),
    )
    expect(semPonto).toEqual([])
  })

  test('as telas da escala e da balança ligam o ponto', () => {
    const telas = TODOS.filter((m) =>
      ['aula_con_escala', 'aula_con_unidade'].includes(m.config.mechanic),
    )
    expect(telas.length).toBeGreaterThan(0)
    expect(telas.filter((m) => !(m.config as { ponto?: true }).ponto).map((m) => m.onde)).toEqual(
      [],
    )
  })
})
