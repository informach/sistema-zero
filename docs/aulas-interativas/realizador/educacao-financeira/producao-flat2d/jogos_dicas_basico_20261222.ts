// Registro da revisão de 22/12/2026 do BÁSICO dos jogos de Educação financeira do Realizador (motor
// fin_realizador, realizador-cenas.json e realizador-gabarito.json, 48 jogos × 3 rodadas). É o que a revisão
// do Visionário fez em relação ao Arquiteto
// (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts), agora do
// Realizador em relação ao Visionário: o básico do Realizador era uma cópia do básico do Visionário de antes
// da revisão (136 das 144 rodadas com o mesmo enunciado, as outras com uma palavra trocada), e quem chega do
// Visionário ou do Arquiteto já tinha resolvido esses casos. Mesmo critério: o que aparece antes ou durante
// a tentativa pode dar a pista, o dado e o caminho, nunca o resultado, a combinação aceita, a alternativa
// certa da justificativa nem a conta pronta. Mecânica, accepted, reason, investigation, testLimit, bounds,
// init, controles, chaves e ordem não mudam. O gabarito privado (explanation, lesson, detail) aparece só
// depois de acertar.
//
// Quando cada texto aparece no Realizador básico (arquiteto.js no modo `realizador`, com realizador.js):
// - h: a 1ª lâmpada da montagem e o retorno de vários erros;
// - a lâmpada da justificativa: cue (fichas em linhas e laboratórios) ou words[3] (relatórios, que não têm
//   cue); words[3] é igual ao h do relatório (a lição do relatório é a alternativa certa + h);
// - q, goal, ask, evidence, facts, forecast e speech: na tela ou no Ouvir durante a tentativa;
// - words[0..2]: o caderno (palavra, definição e exemplo).
// O Ver exemplo fica no registro exemplos_basico_20261222.ts e os laboratórios, inteiros, no
// jogos_laboratorios_basico_20261222.ts (que parte do retrato e não depende deste).
//
// Três partes:
// 1. CASOS (jogos_casos_basico.ts, _2.ts e _3.ts): as 100 rodadas de bilhetes, fichas em linhas e relatórios
//    ganharam situação e números próprios de adulto, com a mesma mecânica. O Ouvir (speech) é refeito do caso
//    novo, a lição segue a regra (fichas: a lâmpada; relatório: alternativa certa + lâmpada) e o caderno
//    words[3] acompanha a lâmpada do relatório. Quando um bilhete troca a descrição de uma ficha de conceito
//    (`fichas`), o caderno words[2] e a lição do bilhete, que listam as fichas, acompanham.
// 2. TEXTOS (jogos_textos_basico_20261222.ts): o caderno que dava a conta pronta de um laboratório.
// 3. REGRAS: as dicas geradas por modelo dos bilhetes ("Bilhete 1 · <descrição da ficha certa>") e das
//    fichas em linhas ("Compare as duas pistas. X / Y"), que diziam a ficha certa.
//
// A prova da 3ª rodada (o teste ou as fontes da investigação, que realizador.js monta) acompanha os casos
// novos dos relatórios em packages/member-shell/.../construtor-financeira/realizador-casos.js.
//
// Idempotente: rodar de novo só confirma ("já aplicado"). Uso, na raiz:
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_dicas_basico_20261222.ts [--dry]
// Depois: exemplos_basico_20261222.ts, jogos_laboratorios_basico_20261222.ts e bibliotecas/gerar-jogos.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CASOS_B } from './jogos_casos_basico'
import { CASOS_B2 } from './jogos_casos_basico_2'
import { CASOS_B3 } from './jogos_casos_basico_3'
import type { Caso } from './jogos_casos_basico_tipos'
import { TEXTOS_BASICO, type Troca } from './jogos_textos_basico_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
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
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes: Game[] = read('realizador-cenas')
const answers: { rounds: Answer[] }[] = read('realizador-gabarito')
const log: string[] = []
const count: Record<string, number> = {}
const tally = (key: string) => {
  count[key] = (count[key] ?? 0) + 1
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const set = (o: Json, k: string, v: unknown) => {
  if (same(o[k], v)) return false
  o[k] = v
  return true
}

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
// A lista das fichas do bilhete, como o caderno e a lição escrevem ("Saldo · Valor disponível. Pix · …").
const listaDasFichas = (rows: string[][]) => rows.map((r) => `${r[1]} · ${r[2]}`).join('. ')

// ---------- 1. CASOS
const casos: Caso[] = [...CASOS_B, ...CASOS_B2, ...CASOS_B3]
const vistos = new Set<string>()
for (const c of casos) {
  const id = `#${c.g} R${c.r}`
  if (vistos.has(id)) throw new Error(`${id}: caso repetido no registro`)
  vistos.add(id)
  const game = scenes[c.g - 1]
  const m = game?.rounds[c.r - 1]
  const s = answers[c.g - 1]?.rounds[c.r - 1]
  if (!game || !m || !s) throw new Error(`${id}: rodada inexistente`)
  if (m.q !== c.antes && m.q !== c.q)
    throw new Error(`${id}: esperava "${c.antes}", achei "${m.q}"`)
  if (m.kind === 'lab') throw new Error(`${id}: laboratório não entra nos casos`)
  if (m.kind === 'link' && c.facts?.length !== m.facts?.length) throw new Error(`${id}: bilhetes`)
  if (m.kind === 'pair' && c.rows?.length !== 2) throw new Error(`${id}: linhas`)
  if (m.kind === 'review' && (c.items?.length !== 3 || !c.h))
    throw new Error(`${id}: frases e dica`)
  if (c.proof && c.proof.length !== m.proof?.length) throw new Error(`${id}: alternativas`)
  if (c.cards && c.cards.length !== m.visual.cards?.length) throw new Error(`${id}: fichas`)
  if (c.fichas && (m.kind !== 'link' || c.fichas.length !== m.rows?.length))
    throw new Error(`${id}: fichas de conceito`)
  let changed = false
  changed = set(m, 'q', c.q) || changed
  if (c.facts) changed = set(m, 'facts', c.facts) || changed
  if (c.fichas) {
    // A lista que o caderno e a lição escreviam, antes da troca (ou já trocada, numa segunda rodada).
    const antes = listaDasFichas(m.rows ?? [])
    const rows = c.fichas.map((f, i) => [m.rows?.[i]?.[0] as string, ...f])
    const depois = listaDasFichas(rows)
    changed = set(m, 'rows', rows) || changed
    if (game.words[2] === antes) changed = set(game.words, '2', depois) || changed
    if (s.lesson === `${antes}.`) changed = set(s, 'lesson', `${depois}.`) || changed
    if (game.words[2] !== depois) throw new Error(`${id}: o caderno não lista as fichas`)
  }
  if (c.cards)
    changed =
      set(
        m.visual,
        'cards',
        c.cards.map((cc, i) => [m.visual.cards?.[i]?.[0], ...cc]),
      ) || changed
  if (c.rows) changed = set(m.visual, 'rows', c.rows) || changed
  if (c.items) changed = set(m.visual, 'items', c.items) || changed
  for (const k of ['ask', 'proof', 'cue', 'forecast', 'evidence'] as const)
    if (c[k]) changed = set(m, k, c[k]) || changed
  if (c.h) {
    if (m.kind !== 'review')
      throw new Error(`${id}: a dica dos bilhetes e das fichas segue a regra`)
    changed = set(m, 'h', c.h) || changed
    // A lâmpada da justificativa do relatório é o caderno words[3].
    changed = set(game.words, '3', c.h) || changed
  }
  if (c.pred) changed = set(s, 'prediction', c.pred) || changed
  if (c.detail) changed = set(s, 'detail', c.detail) || changed
  changed = set(m, 'speech', speech(m)) || changed
  if (m.kind === 'pair') changed = set(s, 'lesson', m.cue) || changed
  if (m.kind === 'review') changed = set(s, 'lesson', `${m.proof?.[s.reason]} ${m.h}`) || changed
  if (m.forecast && s.prediction && !m.forecast.slice(1).includes(s.prediction))
    throw new Error(`${id}: a previsão do gabarito não está nas opções`)
  tally(`caso ${m.kind}`)
  log.push(`${id} | ${changed ? `caso novo: ${m.q}` : 'já aplicado'}`)
}
for (const [g, game] of scenes.entries())
  for (const [r, m] of game.rounds.entries())
    if (m.kind !== 'lab' && !vistos.has(`#${g + 1} R${r + 1}`))
      throw new Error(`#${g + 1} R${r + 1}: ${m.kind} sem caso próprio`)

// ---------- 2. TEXTOS
const seen = new Set<string>()
for (const [pos, old, neu] of TEXTOS_BASICO as Troca[]) {
  const [g, w, i] = pos.split('.') as [string, string, string]
  if (w !== 'words') throw new Error(`#${pos}: só o caderno passa por aqui`)
  if (seen.has(pos)) throw new Error(`#${pos}: posição repetida no registro`)
  seen.add(pos)
  const words = scenes[Number(g) - 1]?.words
  if (!words) throw new Error(`#${pos}: jogo inexistente`)
  tally('caderno')
  if (words[Number(i)] === neu) {
    log.push(`#${pos} | já aplicado`)
    continue
  }
  if (words[Number(i)] !== old)
    throw new Error(`#${pos}: esperava "${old}", achei "${words[Number(i)]}"`)
  words[Number(i)] = neu
  log.push(`#${pos} | "${old}" -> "${neu}"`)
}

// ---------- 3. REGRAS: duas dicas geradas por modelo (as mesmas do Arquiteto e do Visionário)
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
      if (!m.h.startsWith('Bilhete 1 · ')) throw new Error(`${id}: dica fora do modelo: "${m.h}"`)
      log.push(`${id} | ${m.h} -> ${LINK_H}`)
      m.h = LINK_H
      void accepted
    }
    if (m.kind === 'pair') {
      tally('regra das fichas')
      if (m.h === PAIR_H) continue
      if (!m.h.startsWith('Compare as duas pistas.'))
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
if (save('realizador-cenas', scenes)) written.push('realizador-cenas')
if (save('realizador-gabarito', answers)) written.push('realizador-gabarito')
console.log(log.join('\n'))
console.log('\nPor tipo:', JSON.stringify(count))
console.log(
  `${casos.length} casos e ${TEXTOS_BASICO.length} trocas de caderno; ${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
)
