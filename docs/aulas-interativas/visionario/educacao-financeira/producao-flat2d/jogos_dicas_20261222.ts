// Registro da revisão de 22/12/2026 dos jogos de Educação financeira do Visionário (motor fin_visionario:
// básico, intermediário e avançado, 48 jogos × 3 rodadas cada). Mesmo critério do Arquiteto, do Inventor e do
// Construtor: o que aparece antes ou durante a tentativa pode dar a pista, o dado e o caminho, nunca o
// resultado, a combinação aceita, a alternativa certa da justificativa nem a conta pronta. Mecânica, accepted,
// reason, bounds, init, controles, chaves e ordem não mudam. O gabarito privado (explanation, lesson, detail)
// aparece só depois de acertar.
//
// Quando cada texto aparece no Visionário (arquiteto.js no modo Visionário no básico, arquiteto-intermediario.js
// no modo Visionário no intermediário e no avançado; evaluate.ts e arquiteto-retorno.ts no core):
// - h: a 1ª lâmpada da montagem e o retorno de vários erros;
// - a lâmpada da justificativa: no básico, cue (quando existe) ou words[3]; no intermediário, words[3] nas
//   fichas em linhas e cue no relatório; no avançado, words[3] em todas as rodadas;
// - q, goal, ask, evidence, facts, forecast, training.q e speech: na tela ou no Ouvir durante a tentativa;
// - words[0..2]: o caderno (palavra, definição e exemplo).
// As falas do Ver exemplo (lines) ficam no outro registro, exemplos_20261222.ts, que roda depois deste.
//
// Três partes:
// 1. CASOS (jogos_casos_basico.ts, jogos_casos_intermediario.ts e jogos_casos_avancado.ts): as rodadas de
//    bilhetes, fichas em linhas e relatórios que repetiam, com a mesma situação e os mesmos números, as do
//    Arquiteto (o intermediário e o avançado eram cópias quase inteiras dos do Arquiteto) ou do avançado do
//    Inventor. Cada uma ganhou situação e números próprios de 15 a 17 anos. O Ouvir (speech) é refeito do
//    caso novo; a evidência e o detalhe "linha → ficha" do intermediário e do avançado são refeitos pelas linhas
//    novas; a lição do gabarito segue a regra de cada nível (relatório: alternativa certa + lâmpada; fichas em
//    linhas: a lâmpada).
// 2. TEXTOS (jogos_textos_20261222.ts): os textos dos laboratórios e do caderno iguais aos do Arquiteto que a
//    revisão do Arquiteto já tinha trocado, e os textos próprios do Visionário que davam a resposta.
// 3. REGRAS: as dicas geradas por modelo dos bilhetes e das fichas em linhas, que diziam a ficha certa.
//
// Os laboratórios mantêm os números: eles moram nas calculadoras do player (arquiteto-calculos.js e
// arquiteto-intermediario-calculos.js), comuns ao Arquiteto (ver REVIEW.md do curso).
//
// Idempotente: rodar de novo só confirma ("já aplicado"). Uso, na raiz:
//   bun docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts [--dry]
// Depois rode exemplos_20261222.ts, bibliotecas/gerar-jogos.ts e os testes
// packages/core/tests/activity-games-visionario.test.ts e activity-games-exemplos-visionario.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CASOS_A } from './jogos_casos_avancado'
import { CASOS_B } from './jogos_casos_basico'
import { CASOS_I } from './jogos_casos_intermediario'
import type { Caso } from './jogos_casos_tipos'
import { GABARITO, PORTADOS, PROPRIOS, type Troca } from './jogos_textos_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
type Tier = 'b' | 'i' | 'a'
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  q: string
  h: string
  speech: string[]
  visual: Json & { cards?: string[][]; rows?: string[]; items?: string[] }
  facts?: string[]
  rows?: string[][]
  ids?: number[]
  proof?: string[]
  forecast?: string[]
}
type Game = { title: string; words: string[]; rounds: Round[] }
type Answer = Json & { accepted: number[][]; reason: number; lesson: string; prediction?: string }
const names: Record<Tier, [string, string]> = {
  b: ['visionario-cenas', 'visionario-gabarito'],
  i: ['visionario-intermediario-cenas', 'visionario-intermediario-gabarito'],
  a: ['visionario-avancado-cenas', 'visionario-avancado-gabarito'],
}
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes = {} as Record<Tier, Game[]>
const answers = {} as Record<Tier, { rounds: Answer[] }[]>
for (const t of ['b', 'i', 'a'] as Tier[]) {
  scenes[t] = read(names[t][0])
  answers[t] = read(names[t][1])
}
const log: string[] = []
const count: Record<string, number> = {}
const tally = (key: string) => {
  count[key] = (count[key] ?? 0) + 1
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// O Ouvir das rodadas de texto: bilhetes e fichas, as duas fichas e as perguntas, ou as três frases.
function speech(m: Round) {
  if (m.kind === 'link')
    return [
      ...(m.facts ?? []),
      ...(m.ids ?? []).map((k) => `${m.rows?.[k]?.[1]}. ${m.rows?.[k]?.[2]}`),
    ]
  if (m.kind === 'pair')
    return [...(m.visual.cards ?? []).map((c) => `${c[1]}. ${c[2]}`), ...(m.visual.rows ?? [])]
  if (m.kind === 'review') return [...(m.visual.items ?? [])]
  return m.speech
}

// A lição do gabarito, pela regra de cada nível (conferida nos gabaritos de antes da revisão).
function lesson(t: Tier, m: Round, s: Answer) {
  if (m.kind === 'pair') return m.cue as string
  if (m.kind === 'review') return `${m.proof?.[s.reason]} ${t === 'i' ? m.cue : m.h}`
  return s.lesson
}

// ---------- 1. CASOS
const set = (o: Json, k: string, v: unknown) => {
  if (same(o[k], v)) return false
  o[k] = v
  return true
}
for (const [t, lista] of [
  ['b', CASOS_B],
  ['i', CASOS_I],
  ['a', CASOS_A],
] as [Tier, Caso[]][])
  for (const c of lista) {
    const id = `${t} #${c.g} R${c.r}`
    const m = scenes[t][c.g - 1]?.rounds[c.r - 1]
    const s = answers[t][c.g - 1]?.rounds[c.r - 1]
    if (!m || !s) throw new Error(`${id}: rodada inexistente`)
    if (m.q !== c.antes && m.q !== c.q)
      throw new Error(`${id}: esperava "${c.antes}", achei "${m.q}"`)
    if (m.kind === 'lab') throw new Error(`${id}: laboratório não entra nos casos`)
    const acc = s.accepted[0] ?? []
    if (m.kind === 'link' && c.facts?.length !== m.facts?.length) throw new Error(`${id}: bilhetes`)
    if (m.kind === 'pair' && c.rows?.length !== 2) throw new Error(`${id}: linhas`)
    if (m.kind === 'review' && c.items?.length !== 3) throw new Error(`${id}: frases`)
    if (c.proof && c.proof.length !== m.proof?.length) throw new Error(`${id}: alternativas`)
    if (c.cards && c.cards.length !== m.visual.cards?.length) throw new Error(`${id}: fichas`)
    let changed = false
    changed = set(m, 'q', c.q) || changed
    if (c.facts) changed = set(m, 'facts', c.facts) || changed
    if (c.cards)
      changed =
        set(
          m.visual,
          'cards',
          c.cards.map((cc, i) => [m.visual.cards?.[i]?.[0], ...cc]),
        ) || changed
    if (c.rows) changed = set(m.visual, 'rows', c.rows) || changed
    if (c.items) changed = set(m.visual, 'items', c.items) || changed
    for (const k of ['ask', 'proof', 'cue', 'forecast'] as const)
      if (c[k]) changed = set(m, k, c[k]) || changed
    if (c.h) {
      if (m.kind !== 'review')
        throw new Error(`${id}: a dica dos bilhetes e das fichas segue a regra`)
      changed = set(m, 'h', c.h) || changed
    }
    // Fichas em linhas do intermediário e do avançado: evidência e detalhe "linha → ficha", das linhas novas.
    const cards = m.visual.cards ?? []
    const rows = m.visual.rows ?? []
    if (m.kind === 'pair' && t !== 'b') {
      const ev = rows.map((r, i) => `${r} → ${cards[acc[i] ?? 0]?.[1]}.`)
      changed = set(m, 'evidence', ev.join(' ')) || changed
      changed = set(s, 'detail', ev[0]) || changed
      if (m.forecast?.[0] !== 'Qual ficha corresponde à situação A?')
        throw new Error(`${id}: previsão fora do modelo`)
    } else if (c.evidence) changed = set(m, 'evidence', c.evidence) || changed
    if (c.pred) changed = set(s, 'prediction', c.pred) || changed
    if (c.detail) changed = set(s, 'detail', c.detail) || changed
    changed = set(m, 'speech', speech(m)) || changed
    changed = set(s, 'lesson', c.lesson ?? lesson(t, m, s)) || changed
    if (m.forecast && s.prediction && !m.forecast.slice(1).includes(s.prediction))
      throw new Error(`${id}: a previsão do gabarito não está nas opções`)
    tally(`${t} caso ${m.kind}`)
    log.push(`${id} | ${changed ? `caso novo: ${m.q}` : 'já aplicado'}`)
  }

// ---------- 2. TEXTOS
const at = (doc: unknown, path: (string | number)[]) =>
  path.reduce<unknown>((v, k) => (v as Record<string | number, unknown>)?.[k], doc)
const seen = new Set<string>()
const kindOf = (campo: string) =>
  ['h', 'cue', 'words'].includes(campo) ? 'dica' : campo === 'forecast' ? 'previsão' : 'fato'
for (const [origem, lista] of [
  ['portado', PORTADOS],
  ['próprio', PROPRIOS],
] as [string, Troca[]][])
  for (const [t, pos, old, neu] of lista) {
    const [g, r, campo] = pos.split('.') as [string, string, string]
    const path =
      r === 'words'
        ? [Number(g) - 1, 'words', Number(campo)]
        : [Number(g) - 1, 'rounds', Number(r) - 1, campo]
    const id = `${t} #${pos}`
    const key = `${t} ${path.join('/')}`
    if (seen.has(key)) throw new Error(`${id}: posição repetida no registro`)
    seen.add(key)
    tally(`${t} ${origem} ${kindOf(r === 'words' ? 'words' : campo)}`)
    const doc = scenes[t as Tier]
    // Os laboratórios passaram ao registro deles (jogos_laboratorios_20261222.ts), que parte do retrato
    // tirado depois desta troca (laboratorios_base_20261222.json) e põe o dinheiro na escala do Visionário.
    if (r !== 'words' && doc[Number(g) - 1]?.rounds[Number(r) - 1]?.kind === 'lab') {
      log.push(`${id} | laboratório: no registro dos laboratórios`)
      continue
    }
    const now = at(doc, path)
    if (same(now, neu)) {
      log.push(`${id} | já aplicado`)
      continue
    }
    if (!same(now, old))
      throw new Error(`${id}: esperava ${JSON.stringify(old)}, achei ${JSON.stringify(now)}`)
    const parent = at(doc, path.slice(0, -1)) as Record<string | number, unknown>
    parent[path.at(-1) as string | number] = neu
    log.push(`${id} | ${JSON.stringify(old)} -> ${JSON.stringify(neu)}`)
    // A lição do relatório repete a lâmpada: acompanha a troca.
    if (r !== 'words' && ['h', 'cue'].includes(campo)) {
      const m = doc[Number(g) - 1]?.rounds[Number(r) - 1]
      const s = answers[t as Tier][Number(g) - 1]?.rounds[Number(r) - 1]
      if (m?.kind === 'review' && s) s.lesson = lesson(t as Tier, m, s)
    }
  }
for (const [t, pos, campos] of GABARITO) {
  const [g, r] = pos.split('.').map(Number) as [number, number]
  const s = answers[t][g - 1]?.rounds[r - 1]
  if (!s) throw new Error(`${t} #${pos}: sem gabarito`)
  // Gabarito de laboratório: já está no retrato do registro dos laboratórios, que põe a escala.
  if (scenes[t][g - 1]?.rounds[r - 1]?.kind === 'lab') {
    log.push(`${t} #${pos} | laboratório: no registro dos laboratórios`)
    continue
  }
  for (const [k, v] of Object.entries(campos)) s[k] = v
  const m = scenes[t][g - 1]?.rounds[r - 1]
  if (m?.forecast && !m.forecast.slice(1).includes(s.prediction as string))
    throw new Error(`${t} #${pos}: a previsão do gabarito não está nas opções`)
}

// ---------- 3. REGRAS: duas dicas geradas por modelo, iguais em todos os níveis (as do Arquiteto)
// Bilhetes: "Bilhete 1 · <descrição>" era a descrição da ficha certa do primeiro bilhete.
// Fichas em linhas: "Compare as duas pistas. X / Y" (básico e intermediário) e "Procure nas fichas estes
// critérios. X e Y" (avançado) listavam as descrições na ordem das linhas.
const LINK_H =
  'Leia um bilhete de cada vez e pergunte do que ele fala. Depois procure a ficha com essa descrição.'
const PAIR_H = 'Leia a pergunta de cada linha e confira qual ficha responde a ela.'
for (const t of ['b', 'i', 'a'] as Tier[])
  for (const [g, game] of scenes[t].entries())
    for (const [r, m] of game.rounds.entries()) {
      const accepted = answers[t][g]?.rounds[r]?.accepted[0] ?? []
      const id = `${t} #${g + 1} R${r + 1} h`
      if (m.kind === 'link') {
        tally(`${t} regra do bilhete`)
        if (m.h === LINK_H) continue
        const old = `Bilhete 1 · ${m.rows?.[accepted[0] ?? 0]?.[2]}.`
        if (m.h !== old) throw new Error(`${id}: esperava "${old}", achei "${m.h}"`)
        m.h = LINK_H
        log.push(`${id} | ${old} -> ${LINK_H}`)
      }
      if (m.kind === 'pair') {
        tally(`${t} regra das fichas`)
        if (m.h === PAIR_H) continue
        if (!/^(Compare as duas pistas\.|Procure nas fichas estes critérios\.)/.test(m.h))
          throw new Error(`${id}: dica fora do modelo: "${m.h}"`)
        log.push(`${id} | ${m.h} -> ${PAIR_H}`)
        m.h = PAIR_H
      }
    }

// Grava (JSON do jeito do Biome).
const biome = `${root}node_modules/@biomejs/biome/bin/biome`
function save(name: string, doc: unknown) {
  const path = `${dir + name}.json`
  const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(doc, null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (out.exitCode) throw new Error(out.stderr.toString())
  const text = out.stdout.toString()
  if (text !== readFileSync(path, 'utf8')) {
    if (!dry) writeFileSync(path, text)
    return true
  }
  return false
}
const written: string[] = []
for (const t of ['b', 'i', 'a'] as Tier[]) {
  if (save(names[t][0], scenes[t])) written.push(names[t][0])
  if (save(names[t][1], answers[t])) written.push(names[t][1])
}
console.log(log.join('\n'))
console.log('\nPor nível e tipo:', JSON.stringify(count))
console.log(
  `${CASOS_B.length + CASOS_I.length + CASOS_A.length} casos e ${PORTADOS.length + PROPRIOS.length} trocas de texto; ${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
)
