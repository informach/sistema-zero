// Registro da revisão de 22/12/2026 do AVANÇADO dos jogos de Educação financeira do Realizador (motor
// fin_realizador, tier avancado, 48 jogos × 3 rodadas; 18 anos ou mais). Mesmo critério da revisão do
// Visionário (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts):
// o que aparece antes ou durante a tentativa pode dar a pista, o dado e o caminho, nunca o resultado, a
// combinação aceita, a alternativa certa da justificativa nem a conta pronta. Mecânica, accepted, reason,
// bounds, init, controles, chaves e ordem não mudam. O gabarito privado (explanation, lesson, detail) aparece
// só depois de acertar.
//
// O avançado do Realizador roda no player do Arquiteto (arquiteto-intermediario.js com host.tier
// 'realizador-avancado', com os extras de realizador-avancado.js). Quando cada texto aparece:
// - h: a 1ª lâmpada da montagem e o retorno de vários erros;
// - words[3]: a lâmpada das justificativas do jogo todo; words[0..2]: o caderno;
// - q, goal, ask, evidence, facts, forecast, training.q e speech: na tela ou no Ouvir durante a tentativa.
// As falas do Ver exemplo ficam em exemplos_avancado_20261222.ts e os laboratórios em
// jogos_laboratorios_avancado_20261222.ts, que rodam depois deste.
//
// Três partes:
// 1. CASOS (jogos_casos_avancado.ts e jogos_casos_avancado_2.ts): as 88 rodadas de bilhetes, fichas em linhas e
//    relatórios. 85 repetiam, com a mesma situação e os mesmos números, as do Visionário de antes da revisão e
//    as do avançado do Arquiteto; 4.3, 7.3 e 11.3 só tinham trocado "turma" por "grupo" ou somado R$ 1.000.
//    Cada uma ganhou situação e números próprios de adulto. O Ouvir (speech) é refeito do caso novo; a
//    evidência e o detalhe "linha → ficha" das fichas em linhas são refeitos pelas linhas novas; a lição do
//    gabarito segue a regra do avançado (relatório: alternativa certa + dica; fichas em linhas: a pista).
// 2. CADERNO (jogos_textos_avancado_20261222.ts): os textos do caderno que davam a conta ou a resposta.
// 3. REGRAS: as dicas geradas por modelo dos bilhetes e das fichas em linhas, que diziam a ficha certa.
//
// Idempotente: rodar de novo só confirma ("já aplicado"). Uso, na raiz:
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_dicas_avancado_20261222.ts [--dry]
// Depois: exemplos_avancado_20261222.ts, jogos_laboratorios_avancado_20261222.ts, jogos_pratica_ra_20261222.py e
// bibliotecas/gerar-jogos.ts. Testes: packages/core/tests/activity-games-exemplos-realizador-avancado.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Caso } from '../../../visionario/educacao-financeira/producao-flat2d/jogos_casos_tipos'
import { CASOS_A } from './jogos_casos_avancado'
import { PORTADOS, PROPRIOS, type TrocaDoCaderno } from './jogos_textos_avancado_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
const CENAS = 'realizador-avancado-cenas'
const GABARITO = 'realizador-avancado-gabarito'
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

// A lição do gabarito, pela regra do avançado (conferida no gabarito de antes da revisão).
function lesson(m: Round, s: Answer) {
  if (m.kind === 'pair') return m.cue as string
  if (m.kind === 'review') return `${m.proof?.[s.reason]} ${m.h}`
  return s.lesson
}

// ---------- 1. CASOS
const set = (o: Json, k: string, v: unknown) => {
  if (same(o[k], v)) return false
  o[k] = v
  return true
}
const vistos = new Set<string>()
for (const c of CASOS_A as Caso[]) {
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
  tally(`caso ${m.kind}`)
  log.push(`${id} | ${changed ? `caso novo: ${m.q}` : 'já aplicado'}`)
}
for (const [g, game] of scenes.entries())
  for (const [r, m] of game.rounds.entries())
    if (m.kind !== 'lab' && !vistos.has(`#${g + 1} R${r + 1}`))
      throw new Error(`#${g + 1} R${r + 1}: rodada sem caso próprio`)

// ---------- 2. CADERNO
const posicoes = new Set<string>()
for (const [origem, lista] of [
  ['portado', PORTADOS],
  ['próprio', PROPRIOS],
] as [string, TrocaDoCaderno[]][])
  for (const [pos, old, neu] of lista) {
    const [g, campo, i] = pos.split('.')
    if (campo !== 'words') throw new Error(`#${pos}: só o caderno entra aqui`)
    if (posicoes.has(pos)) throw new Error(`#${pos}: posição repetida no registro`)
    posicoes.add(pos)
    const words = scenes[Number(g) - 1]?.words
    if (!words) throw new Error(`#${pos}: jogo inexistente`)
    tally(`caderno ${origem}`)
    const now = words[Number(i)]
    if (now === neu) {
      log.push(`#${pos} | já aplicado`)
      continue
    }
    if (now !== old)
      throw new Error(`#${pos}: esperava ${JSON.stringify(old)}, achei ${JSON.stringify(now)}`)
    words[Number(i)] = neu
    log.push(`#${pos} | ${JSON.stringify(old)} -> ${JSON.stringify(neu)}`)
  }

// ---------- 3. REGRAS: as dicas geradas por modelo (as mesmas do Arquiteto e do Visionário)
// Bilhetes: "Bilhete 1 · <descrição>" era a descrição da ficha certa do primeiro bilhete.
// Fichas em linhas: "Procure nas fichas estes critérios. X e Y" listava as descrições na ordem das linhas.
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
if (save(CENAS, scenes)) written.push(CENAS)
if (save(GABARITO, answers)) written.push(GABARITO)
console.log(log.join('\n'))
console.log('\nPor tipo:', JSON.stringify(count))
console.log(
  `${CASOS_A.length} casos e ${PORTADOS.length + PROPRIOS.length} trocas no caderno; ${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
)
