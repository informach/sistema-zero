// Registro executável dos LABORATÓRIOS do intermediário de Educação financeira do Realizador (revisão de
// 22/12/2026). Mesmo molde do Visionário (docs/aulas-interativas/visionario/educacao-financeira/
// producao-flat2d/jogos_laboratorios_20261222.ts).
//
// Os 48 laboratórios eram os do Visionário de antes da revisão (e, fora o jogo 4, os do Arquiteto), com as
// mesmas mesas, os mesmos números e as mesmas calculadoras no player (arquiteto-intermediario-calculos.js).
// Agora o dinheiro de cada jogo do Realizador tem uma escala própria (`ESCALA_INTERMEDIARIO` em
// packages/core/src/activity-games/realizador-laboratorios.ts), diferente da do Visionário no mesmo jogo:
// os controles guardam os mesmos valores (o gabarito e a avaliação não mudam) e cada R$ da tela, do Ouvir e
// do retorno vale k vezes o do Arquiteto (escala-do-dinheiro.js no player, arquiteto-retorno.ts no core).
// Percentuais, prazos e quantidades não mudam; os jogos de `SEM_ESCALA_INTERMEDIARIO` mantêm os números.
//
// Parte do RETRATO tirado antes da revisão (laboratorios_base_intermediario_20261222.json) e, em ordem:
// 1. ANTES_DA_ESCALA e CAMINHOS (jogos_laboratorios_textos_intermediario_20261222.ts): as dicas que davam a
//    resposta e os caminhos do Ver exemplo que passavam pela combinação aceita; a última fala de todo
//    laboratório devolve a vez ("Agora é a sua vez.");
// 2. todo texto da rodada e do gabarito com cada R$ multiplicado pela escala;
// 3. a situação própria de adulto (TEXTOS), já com os números na escala;
// 4. o Ouvir (`speech`) refeito pela calculadora na escala, na posição inicial (o que a tela lê).
// Confere que nenhum passo do exemplo deixa a mesa numa combinação aceita e que a previsão do gabarito está
// nas opções. Idempotente: parte sempre do retrato. `--dry` só mostra; `--capturar` tira o retrato (só se
// ele não existe).
//
// Rodar da raiz:
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_laboratorios_intermediario_20261222.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { escalaDoLaboratorioDoRealizador } from '../../../../../packages/core/src/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '../../../../../packages/core/src/activity-games/visionario-laboratorios'
import {
  readData as lerIntermediario,
  model as modelIntermediario,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import {
  ANTES_DA_ESCALA,
  CAMINHOS,
  TEXTOS,
} from './jogos_laboratorios_textos_intermediario_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const retrato = fileURLToPath(
  new URL('./laboratorios_base_intermediario_20261222.json', import.meta.url),
)
const dry = process.argv.includes('--dry')
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  init?: number[]
  example?: (string | number)[][]
  lines?: string[]
  training?: { init?: number[] }
  speech: string[]
  forecast?: string[]
  visual: Json & { controls?: { values: unknown[] }[] }
}
type Game = { rounds: Round[] }
type Answer = Json & { accepted: number[][]; prediction?: string }
const CENAS = 'realizador-intermediario-cenas'
const GABARITO = 'realizador-intermediario-gabarito'
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const cenas: Game[] = read(CENAS)
const gabaritos: { rounds: Answer[] }[] = read(GABARITO)

// ---------- O retrato de antes da revisão
type Retrato = Record<string, { cena: Round; gabarito: Answer }>
if (process.argv.includes('--capturar')) {
  if (existsSync(retrato)) throw new Error('O retrato já existe: o registro parte dele.')
  const base: Retrato = {}
  cenas.forEach((jogo, g) => {
    jogo.rounds.forEach((cena, r) => {
      if (cena.kind === 'lab')
        base[`${g + 1}.${r + 1}`] = { cena, gabarito: gabaritos[g].rounds[r] }
    })
  })
  writeFileSync(retrato, `${JSON.stringify(base, null, 1)}\n`)
  console.log(`Retrato gravado: ${Object.keys(base).length} laboratórios.`)
  process.exit(0)
}
const base: Retrato = JSON.parse(readFileSync(retrato, 'utf8'))

// Todo texto (em qualquer profundidade) com os R$ na escala; números e chaves ficam.
const naEscala = <T>(valor: T, k: number): T =>
  (typeof valor === 'string'
    ? reaisNaEscala(valor, k)
    : Array.isArray(valor)
      ? valor.map((v) => naEscala(v, k))
      : valor && typeof valor === 'object'
        ? Object.fromEntries(Object.entries(valor).map(([c, v]) => [c, naEscala(v, k)]))
        : valor) as T

// O Ouvir da posição inicial, montado como o player monta (arquiteto-intermediario.js no modo Realizador).
function ouvir(cena: Round, n: number, r: number, k: number) {
  const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
  return comEscala(k, () =>
    lerIntermediario(modelIntermediario(cena, n, r, undefined, true), inicio),
  )
}

// As mesmas ações do player no Ver exemplo (começa do treino quando ele traz outra mesa).
function estados(m: Round) {
  let s = [...(m.training?.init ?? m.init ?? [])]
  const out: number[][] = []
  for (const [a, i, j] of (m.example ?? []) as [string, number, number][]) {
    s = [...s]
    if (a === 'inc') s[i] = (s[i] ?? 0) + j
    if (a === 'set') s[i] = j
    out.push(s)
  }
  return out
}

// "proof.1" troca um item de uma lista; o campo precisa existir (nada nasce por engano).
function trocar(doc: Json, campos: Record<string, unknown> | undefined, id: string) {
  for (const [caminho, valor] of Object.entries(campos ?? {})) {
    const partes = caminho.split('.'),
      ultimo = partes.pop() as string
    const pai = partes.reduce<Json | undefined>((v, c) => v?.[c] as Json | undefined, doc)
    if (!pai || !(ultimo in pai)) throw new Error(`${id}: não tem ${caminho}`)
    pai[ultimo] = valor
  }
}

const caminhos = new Map(CAMINHOS.map((c) => [c.id, c]))
const usados = new Set<string>()
const log: string[] = []
let laboratorios = 0
cenas.forEach((jogo, g) => {
  jogo.rounds.forEach((atual, r) => {
    if (atual.kind !== 'lab') return
    const id = `${g + 1}.${r + 1}`,
      foto = base[id]
    if (!foto) throw new Error(`#${id}: laboratório fora do retrato`)
    const k = escalaDoLaboratorioDoRealizador('intermediario', g + 1)
    const cena = structuredClone(foto.cena),
      gab = structuredClone(foto.gabarito)
    // 1. Antes da escala: dicas, caminhos e a fala que devolve a vez.
    for (const [pos, velho, novo] of ANTES_DA_ESCALA) {
      const [pg, pr, campo] = pos.split('.')
      if (`${pg}.${pr}` !== id) continue
      if (cena[campo as string] !== velho)
        throw new Error(`#${pos}: esperava "${velho}", achei "${String(cena[campo as string])}"`)
      cena[campo as string] = novo
      usados.add(pos)
    }
    const caminho = caminhos.get(id)
    if (caminho) {
      if (!same(cena.example, caminho.antes)) throw new Error(`#${id}: exemplo fora do esperado`)
      cena.example = caminho.example
      cena.lines = caminho.lines
      usados.add(`caminho ${id}`)
    }
    const fim = cena.lines?.[3] ?? ''
    if (cena.lines && !/vez/.test(fim)) cena.lines[3] = `${fim} Agora é a sua vez.`
    // 2. A escala.
    const escalada = naEscala(cena, k),
      gabarito = naEscala(gab, k)
    // 3. A situação própria.
    const proprio = TEXTOS[id]
    if (!proprio) throw new Error(`#${id}: laboratório sem enunciado próprio`)
    usados.add(`texto ${id}`)
    trocar(escalada, proprio.cena, `#${id}`)
    trocar(gabarito, proprio.gabarito, `#${id} gabarito`)
    // 4. O Ouvir.
    escalada.speech = ouvir(escalada, g + 1, r, k)
    if (escalada.forecast && !escalada.forecast.slice(1).includes(gabarito.prediction as string))
      throw new Error(`#${id}: a previsão do gabarito não está nas opções`)
    for (const s of estados(escalada))
      if (gabarito.accepted.some((a) => same(a, s)))
        throw new Error(`#${id}: o exemplo passa pela resposta (${s})`)
    jogo.rounds[r] = escalada
    gabaritos[g].rounds[r] = gabarito
    if (!same(atual, escalada)) log.push(`#${id} | escala ${k} | ${escalada.q}`)
    laboratorios++
  })
})
for (const [pos] of ANTES_DA_ESCALA)
  if (!usados.has(pos)) throw new Error(`#${pos}: troca sem laboratório`)
for (const id of Object.keys(TEXTOS))
  if (!usados.has(`texto ${id}`)) throw new Error(`#${id}: texto próprio sem laboratório`)
for (const id of caminhos.keys())
  if (!usados.has(`caminho ${id}`)) throw new Error(`#${id}: caminho sem laboratório`)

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
const gravados: string[] = []
if (save(CENAS, cenas)) gravados.push(CENAS)
if (save(GABARITO, gabaritos)) gravados.push(GABARITO)
console.log(log.join('\n'))
console.log(
  `${laboratorios} laboratórios; ${gravados.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${gravados.join(', ')}`,
)
