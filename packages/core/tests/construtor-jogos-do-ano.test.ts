import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR_ANO } from '../src/activity-games/aulas-construtor-ano'
import type { FaiscaCatalogActivity, FaiscaCatalogRound } from '../src/activity-games/catalog'
import { CONSTRUTOR_ANO_AVANCADO_ACTIVITIES } from '../src/activity-games/catalog-construtor-ano-avancado'
import { CONSTRUTOR_ANO_BASICO_ACTIVITIES } from '../src/activity-games/catalog-construtor-ano-basico'
import { CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES } from '../src/activity-games/catalog-construtor-ano-intermediario'
import {
  CONSTRUTOR_ANO_ISLANDS,
  type NivelDoConstrutor,
  paginasDoConstrutor,
  paradasDoConstrutor,
} from '../src/activity-games/construtor-biblioteca'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  type ConfigDoCon,
  etapaDoCon,
  etapasDoCon,
  type JogadaDoCon,
  jogadaCertaDoCon,
  type SolucaoDoCon,
} from '../src/activity-games/explorador/aula-con-ano'
import { regraDoCon } from '../src/activity-games/explorador/con-ano-regras'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { JOGOS_DE_MATEMATICA } from '../src/activity-games/jogos-de-matematica'
import { atividadesDoAnoDoConstrutor } from '../src/activity-games/manifests-construtor-ano'
import {
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import { FAISCA_TRAILS } from '../src/activity-games/trilhas'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * Os 42 jogos das paradas 26 a 39 do Construtor, nos três níveis (plano aprovado em 27/12/2026):
 * cada rodada é válida, começa por resolver, tem uma jogada certa, e cada engano previsto recebe a
 * fala dele. Os casos são outros nas aulas e nos demais níveis.
 */
const NIVEIS: readonly (readonly [NivelDoConstrutor, readonly FaiscaCatalogActivity[]])[] = [
  ['basico', CONSTRUTOR_ANO_BASICO_ACTIVITIES],
  ['intermediario', CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES],
  ['avancado', CONSTRUTOR_ANO_AVANCADO_ACTIVITIES],
]
type Rodada = Readonly<{ onde: string; parada: number }> & FaiscaCatalogRound
type Nova = Omit<Rodada, 'config' | 'solution'> & { config: ConfigDoCon; solution: SolucaoDoCon }
const TODAS: Rodada[] = NIVEIS.flatMap(([nivel, jogos]) =>
  jogos.flatMap((jogo) =>
    jogo.rounds.map((r, i) => ({
      onde: `${nivel} ${jogo.number}.${i + 1}`,
      parada: jogo.number,
      ...r,
    })),
  ),
)
const DO_QUADRO = TODAS.filter((r) => r.config.mechanic === 'aula_con_ano') as unknown as Nova[]

const jogar = (r: Rodada | Nova, play: Record<string, unknown>) => {
  const config = r.config as Rodada['config']
  const start = createFaiscaGameState(config)
  const state = { ...start, play: { ...start.play, ...play } as FaiscaGamePlay }
  return evaluateFaiscaGame(
    config,
    r.solution as Rodada['solution'],
    parseFaiscaGameState(config, state),
  )
}
const certa = (r: Nova): JogadaDoCon => {
  const jogada = jogadaCertaDoCon(r.config, r.solution)
  if (!jogada) throw new Error(`${r.onde}: sem jogada certa`)
  return jogada
}
type Lacunas = {
  registro: readonly { certo: number; erros?: readonly { valor: number; fala: string }[] }[]
}
/** A jogada certa da divisão em etapas e da régua no mapa. */
function certaDaAula(r: Rodada): Record<string, unknown> {
  const { config } = r
  const solution = r.solution as unknown as Lacunas & { porque?: { certo: number } }
  const fim = {
    registro: solution.registro.map((l) => l.certo),
    ...(solution.porque ? { porque: solution.porque.certo } : {}),
  }
  if (config.mechanic === 'aula_con_divisao')
    return { tiradas: aulaDivisaoEtapas(config.dividendo, config.divisor), ...fim }
  if (config.mechanic === 'aula_con_escala')
    return {
      regua: true,
      medida: config.cm,
      tocados: Array.from({ length: config.cm }, (_, i) => i),
      ...fim,
    }
  throw new Error(`${r.onde}: ${config.mechanic} não é deste catálogo`)
}

describe('Construtor: os 42 jogos do conteúdo do ano', () => {
  test('cada nível tem 14 jogos de três rodadas, na ordem das paradas 26 a 39', () => {
    for (const [nivel, jogos] of NIVEIS) {
      const paradas = paradasDoConstrutor(nivel)
      expect(jogos.map((j) => j.number)).toEqual(Array.from({ length: 14 }, (_, i) => 26 + i))
      expect(jogos.map((j) => j.title)).toEqual(paradas.map((p) => p.title))
      expect(jogos.map((j) => j.island)).toEqual(paradas.map((p) => p.island))
      for (const jogo of jogos) {
        expect(jogo.rounds).toHaveLength(3)
        const pagina = paginasDoConstrutor(nivel)[jogo.number]
        expect(pagina?.rodadas.every((nome) => nome.length > 3 && nome.length <= 34)).toBe(true)
        expect(CONSTRUTOR_ANO_ISLANDS.some((lugar) => lugar.number === jogo.island)).toBe(true)
      }
    }
    const enderecos = NIVEIS.flatMap(([, jogos]) => jogos.map((j) => j.slug))
    expect(new Set(enderecos).size).toBe(42)
  })

  test('a lista pública de cada nível tem os 39 jogos, com os novos no fim', () => {
    for (const [nivel, jogos] of NIVEIS) {
      const nomes = JOGOS_DE_MATEMATICA.construtor[nivel]
      expect(nomes).toHaveLength(39)
      expect(nomes.slice(25)).toEqual(jogos.map((j) => j.title))
    }
  })

  test('o nome e a tela de cada rodada dizem de qual biblioteca é o jogo', () => {
    const paradas = FAISCA_TRAILS.flatMap((trail) => trail.stops.map((stop) => ({ trail, stop })))
    for (const [nivel, jogos] of NIVEIS)
      for (const jogo of jogos)
        for (const { config } of jogo.rounds) {
          const doNome = paradas.filter(({ stop }) => stop.title === jogo.title)
          const daTela = doNome.filter(({ stop }) => stop.mechanic === config.mechanic)
          // Um nome que outra faixa também usa só se reconhece pela tela.
          const achada = daTela[0] ?? (doNome.length === 1 ? doNome[0] : undefined)
          expect([
            jogo.title,
            achada?.trail.perfil,
            achada?.trail.level,
            achada?.stop.number,
          ]).toEqual([jogo.title, 'construtor', nivel, jogo.number])
        }
  })

  test('toda rodada é válida, começa por resolver e não leva a resposta para a criança', () => {
    const problemas: string[] = []
    for (const r of TODAS) {
      const config = FaiscaGameConfigSchema.safeParse(r.config)
      const solution = FaiscaGameSolutionSchema.safeParse(r.solution)
      if (!config.success || !solution.success) {
        problemas.push(`${r.onde}: ${config.error?.message ?? solution.error?.message}`)
        continue
      }
      const issue = faiscaGameSolutionIssue(config.data, solution.data)
      if (issue) problemas.push(`${r.onde}: ${issue}`)
      const definicao = ActivityInteractionDefinitionSchema.safeParse({
        version: 1,
        kind: 'faisca_game',
        prompt: r.prompt,
        hints: r.hints,
        config: r.config,
        solution: r.solution,
      })
      if (!definicao.success) {
        problemas.push(`${r.onde}: ${definicao.error.message}`)
        continue
      }
      const daCrianca = JSON.stringify(toLearnerActivityInteraction(definicao.data))
      if (daCrianca.includes(r.solution.explanation))
        problemas.push(`${r.onde}: a solução foi para a criança`)
      if (jogar(r, {}).result !== 'not_yet') problemas.push(`${r.onde}: já começa certa`)
    }
    expect(problemas).toEqual([])
  })

  test('a jogada certa passa por todas as etapas e termina', () => {
    const problemas: string[] = []
    for (const r of TODAS.filter((x) => x.config.mechanic !== 'aula_con_ano')) {
      const fim = jogar(r, certaDaAula(r))
      if (fim.result !== 'passed') problemas.push(`${r.onde}: ${fim.feedback}`)
    }
    for (const r of DO_QUADRO) {
      const tudo = certa(r)
      if (jogar(r, tudo).result !== 'passed') problemas.push(`${r.onde}: a jogada certa não passa`)
      const etapas = etapasDoCon(r.config)
      let jogada = createFaiscaGameState(r.config as Rodada['config'])
        .play as unknown as JogadaDoCon
      let marks = new Set<string>()
      for (const [i, etapa] of etapas.entries()) {
        const agora = etapaDoCon(r.config, jogada, marks)
        if (agora !== etapa) problemas.push(`${r.onde}: etapa ${i + 1} é ${agora}, e não ${etapa}`)
        jogada =
          etapa === 'antes'
            ? { ...jogada, antes: tudo.antes }
            : etapa === 'quadro'
              ? { ...jogada, valores: tudo.valores }
              : etapa === 'registro'
                ? { ...jogada, registro: tudo.registro }
                : { ...jogada, resposta: tudo.resposta }
        const saiu = jogar(r, jogada)
        const ultima = i === etapas.length - 1
        if ((saiu.result === 'passed') !== ultima)
          problemas.push(`${r.onde}: ${etapa} → ${saiu.result}`)
        marks = new Set(saiu.marks ?? [])
      }
    }
    expect(problemas).toEqual([])
  })

  test('cada engano previsto cabe na lacuna e recebe a fala dele', () => {
    const problemas: string[] = []
    for (const r of DO_QUADRO) {
      const tudo = certa(r)
      for (const [i, lacuna] of (r.solution.registro ?? []).entries())
        for (const e of lacuna.erros ?? []) {
          if (String(e.valor).length > (r.config.lacunas?.[i]?.max ?? 0)) {
            problemas.push(`${r.onde}: ${e.valor} não cabe na lacuna ${i + 1}`)
            continue
          }
          const registro = tudo.registro.map((n, k) => (k < i ? n : k === i ? e.valor : null))
          const saiu = jogar(r, { ...tudo, registro, resposta: null })
          if (saiu.feedback !== e.fala || !saiu.marks?.includes(`lacuna-${i}`))
            problemas.push(`${r.onde}: ${e.valor} → ${saiu.feedback}`)
        }
      for (const [k, recado] of (r.solution.depois?.porques ?? []).entries()) {
        if (k === r.solution.depois?.certa) continue
        const saiu = jogar(r, { ...tudo, resposta: k })
        if (!recado || saiu.feedback !== recado)
          problemas.push(`${r.onde}: carta ${k + 1} → ${saiu.feedback}`)
      }
      for (const [k, recado] of (r.solution.antes?.porques ?? []).entries()) {
        const zerado = regraDoCon(r.config.quadro).inicial(r.config.quadro)
        const saiu = jogar(r, { antes: k, valores: zerado })
        if (saiu.feedback !== recado) problemas.push(`${r.onde}: antes ${k + 1} → ${saiu.feedback}`)
      }
    }
    for (const r of TODAS.filter((x) => x.config.mechanic !== 'aula_con_ano')) {
      const tudo = certaDaAula(r) as { registro: number[]; porque?: number }
      const solution = r.solution as unknown as Lacunas & {
        porque?: { certo: number; falas: readonly string[] }
      }
      const max = (r.config as unknown as { lacunas: readonly (number | { max: number })[] })
        .lacunas
      for (const [i, lacuna] of solution.registro.entries())
        for (const e of lacuna.erros ?? []) {
          const cabe = max[i]
          if (String(e.valor).length > (typeof cabe === 'number' ? cabe : (cabe?.max ?? 0))) {
            problemas.push(`${r.onde}: ${e.valor} não cabe na lacuna ${i + 1}`)
            continue
          }
          const registro = tudo.registro.map((n, k) => (k < i ? n : k === i ? e.valor : null))
          const { porque: _, ...semPorque } = tudo
          const saiu = jogar(r, { ...semPorque, registro })
          if (saiu.feedback !== e.fala) problemas.push(`${r.onde}: ${e.valor} → ${saiu.feedback}`)
        }
      for (const [k, fala] of (solution.porque?.falas ?? []).entries()) {
        if (k === solution.porque?.certo) continue
        const saiu = jogar(r, { ...tudo, porque: k })
        if (saiu.feedback !== fala) problemas.push(`${r.onde}: porquê ${k + 1} → ${saiu.feedback}`)
      }
    }
    expect(problemas).toEqual([])
  })

  test('cada jogo vira uma atividade do Construtor, com a orientação da equipe', () => {
    for (const [nivel, jogos] of NIVEIS) {
      const atividades = atividadesDoAnoDoConstrutor(nivel)
      expect(atividades.map((a) => a.content.title)).toEqual(jogos.map((j) => j.title))
      for (const { key, content } of atividades) {
        expect(key.startsWith('mo.construtor.jogo.')).toBe(true)
        expect(content.record?.ageBand).toBe('construtor')
        expect(content.startingInstructions).not.toBe('Ouça o Zappy e brinque.')
        expect((content.professionalGuidance ?? []).join(' ')).not.toContain('undefined')
      }
    }
  })

  test('nenhuma frase passa da medida da tela', () => {
    const longas: string[] = []
    for (const r of TODAS) {
      if (r.prompt.length > 100) longas.push(`${r.onde}: enunciado ${r.prompt.length}`)
      for (const d of r.hints) if (d.length > 110) longas.push(`${r.onde}: dica "${d}"`)
      if (r.solution.explanation.length > 130) longas.push(`${r.onde}: explicação`)
    }
    for (const r of DO_QUADRO) {
      for (const l of r.config.painel.linhas) if (l.length > 40) longas.push(`${r.onde}: "${l}"`)
      if ((r.config.pede?.length ?? 0) > 100) longas.push(`${r.onde}: pede`)
      for (const c of [...(r.config.antes?.cartas ?? []), ...(r.config.depois?.cartas ?? [])])
        if (c.length > 60) longas.push(`${r.onde}: carta "${c}"`)
    }
    expect(longas).toEqual([])
  })

  test('nenhuma rodada repete o caso de uma aula nem o de outro nível', () => {
    const caso = (config: Rodada['config']) =>
      config.mechanic === 'aula_con_ano'
        ? JSON.stringify((config as unknown as ConfigDoCon).quadro)
        : config.mechanic === 'aula_con_divisao'
          ? `${config.dividendo}÷${config.divisor}`
          : config.mechanic === 'aula_con_escala'
            ? `1:${config.escala} ${config.cm}`
            : JSON.stringify(config)
    const dasAulas = new Set(
      Object.values(AULAS_CONSTRUTOR_ANO).flatMap((ms) => ms.map((m) => caso(m.config))),
    )
    const vistos = new Map<string, string>()
    const repetidas: string[] = []
    for (const r of TODAS) {
      const este = caso(r.config)
      if (dasAulas.has(este)) repetidas.push(`${r.onde}: igual a uma aula`)
      const outro = vistos.get(este)
      if (outro) repetidas.push(`${r.onde}: igual a ${outro}`)
      vistos.set(este, r.onde)
    }
    expect(repetidas).toEqual([])
  })
})
