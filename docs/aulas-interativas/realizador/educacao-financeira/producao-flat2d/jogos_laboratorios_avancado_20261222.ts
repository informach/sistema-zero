// Registro executável dos LABORATÓRIOS do AVANÇADO dos jogos de Educação financeira do Realizador (revisão de
// 22/12/2026), no molde do registro do Visionário
// (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_laboratorios_20261222.ts).
//
// Os 56 laboratórios do avançado eram os do Visionário de antes da revisão, com os números do Arquiteto: as
// contas moram nas calculadoras do player (member-shell, arquiteto-avancado-calculos.js e
// arquiteto-intermediario-calculos.js). Agora o dinheiro de cada jogo do avançado do Realizador tem uma escala
// própria (`ESCALA_AVANCADO` em packages/core/src/activity-games/realizador-laboratorios.ts), escolhida para
// não dar os reais do Visionário no mesmo jogo: os controles guardam os mesmos valores (o gabarito e a
// avaliação não mudam) e cada R$ da tela, do Ouvir e do retorno vale k vezes o do Arquiteto. O `M` das
// calculadoras lê a escala do jogo aberto (escala-do-dinheiro.js); o retorno do core usa `reaisNaEscala`.
// Percentuais, prazos e quantidades não mudam; os jogos de `SEM_ESCALA_AVANCADO` (limites do FGC, laboratórios
// só de percentuais, de taxas, de pesos ou de peças) mantêm os números, com o motivo.
//
// Este registro reescreve cada laboratório a partir do RETRATO tirado antes da revisão
// (laboratorios_base_avancado_20261222.json):
// 1. todo texto da rodada e do gabarito com cada R$ multiplicado pela escala;
// 2. a situação própria de adulto (jogos_laboratorios_textos_avancado_20261222.ts): o enunciado, as dicas que
//    davam a resposta (as mesmas que a revisão do Arquiteto e do Visionário trocou) e os caminhos do Ver
//    exemplo que passavam pela combinação aceita (5.1, 7.1, 7.2, 43.1 e 48.1);
// 3. a última fala do Ver exemplo devolve a vez ("Agora é a sua vez.");
// 4. o Ouvir (`speech`) refeito pela calculadora na escala, na posição inicial (o que a tela lê).
// Recusa gravar se um passo do exemplo deixa a mesa numa combinação aceita.
// Idempotente: parte sempre do retrato. `--dry` só mostra; `--capturar` tira o retrato (só se não existe).
//
// Ordem: jogos_dicas_avancado_20261222.ts, exemplos_avancado_20261222.ts e este. Rodar da raiz:
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_laboratorios_avancado_20261222.ts
// Depois: bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts (jogos-03 e vozes).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { escalaDoLaboratorioDoRealizador } from '../../../../../packages/core/src/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '../../../../../packages/core/src/activity-games/visionario-laboratorios'
import { calculateAdvanced } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  readData as lerIntermediario,
  model as modelIntermediario,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import { TEXTOS_DOS_LABORATORIOS_AVANCADO } from './jogos_laboratorios_textos_avancado_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const retrato = fileURLToPath(
  new URL('./laboratorios_base_avancado_20261222.json', import.meta.url),
)
const dry = process.argv.includes('--dry')
const CENAS = 'realizador-avancado-cenas'
const GABARITO = 'realizador-avancado-gabarito'
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  init?: number[]
  speech: string[]
  example: [string, number, number?][]
  lines: string[]
  forecast?: string[]
  training?: { init?: number[] }
  visual: Json & { controls?: { values: unknown[] }[]; opening?: unknown }
}
type Game = { rounds: Round[] }
type Answer = Json & { accepted: number[][]; prediction?: string }
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// Todo texto (em qualquer profundidade) com os R$ na escala; números e chaves ficam.
const naEscala = <T>(valor: T, k: number): T =>
  (typeof valor === 'string'
    ? reaisNaEscala(valor, k)
    : Array.isArray(valor)
      ? valor.map((v) => naEscala(v, k))
      : valor && typeof valor === 'object'
        ? Object.fromEntries(Object.entries(valor).map(([c, v]) => [c, naEscala(v, k)]))
        : valor) as T

// O Ouvir da posição inicial, montado como o player monta o avançado (arquiteto-intermediario.js).
function ouvir(jogos: Game[], n: number, r: number, k: number) {
  const cena = jogos[n - 1].rounds[r]
  const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
  return comEscala(k, () => {
    const m = modelIntermediario(
      cena,
      n,
      r,
      (id: number, level: number, x: number, y: number) =>
        calculateAdvanced(id, level, x, y, true, jogos[id - 1].rounds[level].visual.opening),
      false,
    )
    return lerIntermediario(m, inicio) as string[]
  })
}

// A mesa a cada passo do exemplo (as mesmas ações do player; o avançado começa do treino quando ele traz mesa).
function passos(m: Round) {
  let s = [...(m.training?.init ?? m.init ?? [])]
  const out: number[][] = []
  for (const [a, i, j = 0] of m.example) {
    s = [...s]
    if (a === 'inc') s[i] = (s[i] ?? 0) + j
    if (a === 'set') s[i] = j
    out.push(s)
  }
  return out
}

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
        base[`${g + 1}.${r + 1}`] = { cena, gabarito: gabaritos[g].rounds[r] as Answer }
    })
  })
  writeFileSync(retrato, `${JSON.stringify(base, null, 1)}\n`)
  console.log('Retrato gravado.')
  process.exit(0)
}
const base: Retrato = JSON.parse(readFileSync(retrato, 'utf8'))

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
const textos = TEXTOS_DOS_LABORATORIOS_AVANCADO.avancado ?? {}
const log: string[] = []
const usados = new Set<string>()
let laboratorios = 0
cenas.forEach((jogo, g) => {
  jogo.rounds.forEach((atual, r) => {
    if (atual.kind !== 'lab') return
    const id = `${g + 1}.${r + 1}`,
      antes = base[id]
    if (!antes) throw new Error(`#${id}: laboratório fora do retrato`)
    const k = escalaDoLaboratorioDoRealizador('avancado', g + 1)
    const cena = naEscala(antes.cena, k),
      gabarito = naEscala(antes.gabarito, k)
    const proprio = textos[id]
    if (!proprio) throw new Error(`#${id}: laboratório sem enunciado próprio`)
    usados.add(id)
    trocar(cena, proprio.cena, `#${id}`)
    trocar(cena, naEscala(proprio.escalar, k), `#${id} escalar`)
    trocar(gabarito, proprio.gabarito, `#${id} gabarito`)
    const ultima = cena.lines[3] ?? ''
    if (!/sua vez/.test(ultima)) cena.lines[3] = `${ultima} Agora é a sua vez.`
    jogo.rounds[r] = cena
    cena.speech = ouvir(cenas, g + 1, r, k)
    if (cena.forecast && !cena.forecast.slice(1).includes(gabarito.prediction as string))
      throw new Error(`#${id}: a previsão do gabarito não está nas opções`)
    for (const s of passos(cena))
      if (gabarito.accepted.some((a) => same(a, s)))
        throw new Error(`#${id}: o exemplo passa pela resposta (${s})`)
    gabaritos[g].rounds[r] = gabarito
    if (!same(atual, cena)) log.push(`#${id} | escala ${k} | ${cena.q}`)
    laboratorios++
  })
})
for (const id of Object.keys(textos))
  if (!usados.has(id)) throw new Error(`#${id}: texto próprio sem laboratório`)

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
const gravados: string[] = []
if (save(CENAS, cenas)) gravados.push(CENAS)
if (save(GABARITO, gabaritos)) gravados.push(GABARITO)
console.log(log.join('\n'))
console.log(
  `${laboratorios} laboratórios; ${gravados.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${gravados.join(', ')}`,
)
