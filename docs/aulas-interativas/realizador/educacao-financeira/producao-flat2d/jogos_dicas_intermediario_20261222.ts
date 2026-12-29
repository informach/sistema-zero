// Registro da revisão de 22/12/2026 do INTERMEDIÁRIO dos jogos de Educação financeira do Realizador
// (motor fin_realizador, tier intermediario: 48 jogos × 3 rodadas, arquiteto-intermediario.js no modo
// Realizador). Faz no Realizador o que jogos_dicas_20261222.ts do Visionário fez em relação ao Arquiteto:
// o que aparece antes ou durante a tentativa pode dar a pista, o dado e o caminho, nunca o resultado, a
// combinação aceita, a alternativa certa da justificativa nem a conta pronta. Mecânica, accepted, reason,
// bounds, init, controles, chaves e ordem não mudam. O gabarito privado (explanation, lesson, detail)
// aparece só depois de acertar.
//
// Quando cada texto aparece (o mesmo do intermediário do Visionário): h é a 1ª lâmpada da montagem;
// a lâmpada da justificativa é words[3] nos laboratórios e nas fichas em linhas e cue no relatório;
// q, goal, ask, facts, forecast e evidence estão na tela ou no Ouvir; words[0..2] é o caderno; `sources` é
// o "Investigar o caso" do relatório nos jogos sem teste numérico.
//
// Quatro partes:
// 1. CASOS (jogos_casos_intermediario.ts, _2.ts, _3.ts e _4.ts): as 96 rodadas de bilhetes, fichas em linhas
//    e relatórios eram as do Visionário de antes da revisão (iguais às do Arquiteto; 15.3 e 24.2 só trocavam
//    "turma" por "coletivo" e "equipe"). Cada uma ganhou situação e números próprios de adulto. O Ouvir
//    (speech) é refeito do caso novo; a evidência e o detalhe "linha → ficha" das fichas em linhas vêm das
//    linhas novas; a lição do gabarito segue a regra do nível (relatório: alternativa certa + cue; fichas
//    em linhas: cue).
// 2. FONTES: o "Investigar o caso" dos jogos sem teste numérico, refeito pelo relatório novo.
// 3. CADERNO: as trocas de words (PALAVRAS_I1 a I4 e PALAVRAS_DOS_LABORATORIOS de
//    jogos_textos_intermediario_20261222.ts).
// 4. REGRAS: as dicas geradas por modelo dos bilhetes e das fichas em linhas, que diziam a ficha certa.
// Os laboratórios ficam com o registro deles (jogos_laboratorios_intermediario_20261222.ts).
//
// Idempotente: rodar de novo só confirma ("já aplicado"). Uso, na raiz:
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_dicas_intermediario_20261222.ts [--dry]
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CASOS_I1, FONTES_I1, PALAVRAS_I1 } from './jogos_casos_intermediario'
import { CASOS_I2, FONTES_I2, PALAVRAS_I2 } from './jogos_casos_intermediario_2'
import { CASOS_I3, FONTES_I3, PALAVRAS_I3 } from './jogos_casos_intermediario_3'
import { CASOS_I4, FONTES_I4, PALAVRAS_I4 } from './jogos_casos_intermediario_4'
import type { Caso, Palavra } from './jogos_casos_intermediario_tipos'
import { PALAVRAS_DOS_LABORATORIOS } from './jogos_textos_intermediario_20261222'

export const CASOS_I: Caso[] = [...CASOS_I1, ...CASOS_I2, ...CASOS_I3, ...CASOS_I4]
export const FONTES_I: Record<number, string[]> = {
  ...FONTES_I1,
  ...FONTES_I2,
  ...FONTES_I3,
  ...FONTES_I4,
}
export const PALAVRAS_I: Palavra[] = [
  ...PALAVRAS_I1,
  ...PALAVRAS_I2,
  ...PALAVRAS_I3,
  ...PALAVRAS_I4,
  ...PALAVRAS_DOS_LABORATORIOS,
]

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
const CENAS = 'realizador-intermediario-cenas'
const GABARITO = 'realizador-intermediario-gabarito'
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
type Game = { title: string; words: string[]; sources?: string[]; rounds: Round[] }
type Answer = Json & { accepted: number[][]; reason: number; lesson: string; prediction?: string }
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes: Game[] = read(CENAS)
const answers: { rounds: Answer[] }[] = read(GABARITO)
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

// A lição do gabarito, pela regra do intermediário (conferida no gabarito de antes da revisão).
function lesson(m: Round, s: Answer) {
  if (m.kind === 'pair') return m.cue as string
  if (m.kind === 'review') return `${m.proof?.[s.reason]} ${m.cue}`
  return s.lesson
}

const set = (o: Json, k: string, v: unknown) => {
  if (same(o[k], v)) return false
  o[k] = v
  return true
}

// ---------- 1. CASOS
const vistos = new Set<string>()
for (const c of CASOS_I) {
  const id = `#${c.g} R${c.r}`
  if (vistos.has(id)) throw new Error(`${id}: caso repetido no registro`)
  vistos.add(id)
  const m = scenes[c.g - 1]?.rounds[c.r - 1]
  const s = answers[c.g - 1]?.rounds[c.r - 1]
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
  // Fichas em linhas: evidência e detalhe "linha → ficha", das linhas novas.
  const cards = m.visual.cards ?? []
  const rows = m.visual.rows ?? []
  if (m.kind === 'pair') {
    const ev = rows.map((r, i) => `${r} → ${cards[acc[i] ?? 0]?.[1]}.`)
    changed = set(m, 'evidence', ev.join(' ')) || changed
    changed = set(s, 'detail', ev[0]) || changed
    if (m.forecast?.[0] !== 'Qual ficha corresponde à situação A?')
      throw new Error(`${id}: previsão fora do modelo`)
  } else if (c.evidence) changed = set(m, 'evidence', c.evidence) || changed
  if (c.pred) changed = set(s, 'prediction', c.pred) || changed
  if (c.detail) changed = set(s, 'detail', c.detail) || changed
  changed = set(m, 'speech', speech(m)) || changed
  changed = set(s, 'lesson', c.lesson ?? lesson(m, s)) || changed
  if (m.forecast && s.prediction && !m.forecast.slice(1).includes(s.prediction))
    throw new Error(`${id}: a previsão do gabarito não está nas opções`)
  if (m.proof && s.reason >= 0 && !m.proof[s.reason]) throw new Error(`${id}: alternativa certa`)
  tally(`caso ${m.kind}`)
  log.push(`${id} | ${changed ? `caso novo: ${m.q}` : 'já aplicado'}`)
}
scenes.forEach((game, g) => {
  game.rounds.forEach((m, r) => {
    if (m.kind !== 'lab' && !vistos.has(`#${g + 1} R${r + 1}`))
      throw new Error(`#${g + 1} R${r + 1}: rodada de texto sem caso próprio`)
  })
})

// ---------- 2. FONTES
for (const [g, fontes] of Object.entries(FONTES_I)) {
  const game = scenes[Number(g) - 1]
  if (!game?.sources) throw new Error(`#${g}: o jogo não tem Investigar o caso`)
  if (fontes.length !== 9 || fontes.some((f) => typeof f !== 'string' || !f.trim()))
    throw new Error(`#${g}: fontes fora do formato`)
  tally('fontes')
  log.push(`#${g} fontes | ${same(game.sources, fontes) ? 'já aplicado' : fontes[0]}`)
  game.sources = fontes
}

// ---------- 3. CADERNO
const posicoes = new Set<string>()
for (const [g, i, antes, depois] of PALAVRAS_I) {
  const id = `#${g}.words.${i}`
  if (posicoes.has(id)) throw new Error(`${id}: posição repetida no registro`)
  posicoes.add(id)
  const words = scenes[g - 1]?.words
  if (!words) throw new Error(`${id}: jogo inexistente`)
  tally('caderno')
  if (words[i] === depois) {
    log.push(`${id} | já aplicado`)
    continue
  }
  if (words[i] !== antes) throw new Error(`${id}: esperava "${antes}", achei "${words[i]}"`)
  words[i] = depois
  log.push(`${id} | ${antes} -> ${depois}`)
}

// ---------- 4. REGRAS: as duas dicas geradas por modelo (as do Arquiteto e do Visionário)
// Bilhetes: "Bilhete 1 · <descrição>" era a descrição da ficha certa do primeiro bilhete.
// Fichas em linhas: "Compare as duas pistas. X / Y" listava as descrições na ordem das linhas.
const LINK_H =
  'Leia um bilhete de cada vez e pergunte do que ele fala. Depois procure a ficha com essa descrição.'
const PAIR_H = 'Leia a pergunta de cada linha e confira qual ficha responde a ela.'
for (const [g, game] of scenes.entries())
  for (const [r, m] of game.rounds.entries()) {
    const accepted = answers[g]?.rounds[r]?.accepted[0] ?? []
    const id = `#${g + 1} R${r + 1} h`
    if (m.kind === 'link') {
      tally('regra do bilhete')
      if (m.h === LINK_H) continue
      const old = `Bilhete 1 · ${m.rows?.[accepted[0] ?? 0]?.[2]}.`
      if (m.h !== old) throw new Error(`${id}: esperava "${old}", achei "${m.h}"`)
      m.h = LINK_H
      log.push(`${id} | ${old} -> ${LINK_H}`)
    }
    if (m.kind === 'pair') {
      tally('regra das fichas')
      if (m.h === PAIR_H) continue
      if (!/^Compare as duas pistas\./.test(m.h))
        throw new Error(`${id}: dica fora do modelo: "${m.h}"`)
      log.push(`${id} | ${m.h} -> ${PAIR_H}`)
      m.h = PAIR_H
    }
  }

// Grava (JSON do jeito do Biome, LF).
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
if (import.meta.main) {
  const written: string[] = []
  if (save(CENAS, scenes)) written.push(CENAS)
  if (save(GABARITO, answers)) written.push(GABARITO)
  console.log(log.join('\n'))
  console.log('\nPor tipo:', JSON.stringify(count))
  console.log(
    `${CASOS_I.length} casos, ${Object.keys(FONTES_I).length} fontes e ${PALAVRAS_I.length} trocas do caderno; ${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
  )
}
