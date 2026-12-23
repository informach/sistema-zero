// Registro executável dos LABORATÓRIOS do básico dos jogos de Educação financeira do Realizador (revisão de
// 22/12/2026, no molde do registro do Visionário,
// docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_laboratorios_20261222.ts).
//
// Os 44 laboratórios do básico do Realizador eram os do Visionário de antes da revisão, iguais aos do
// Arquiteto: mesmas mesas, mesmos números e as calculadoras comuns do player (member-shell,
// arquiteto-calculos.js). Agora o dinheiro de cada jogo tem uma escala própria de adulto (`ESCALA_BASICO`,
// em packages/core/src/activity-games/realizador-laboratorios.ts), diferente da do Visionário no mesmo
// jogo: os controles guardam os mesmos valores (o gabarito e a avaliação não mudam) e cada R$ da tela, do
// Ouvir e do retorno vale k vezes o do Arquiteto. O `M` das calculadoras lê a escala do jogo aberto
// (escala-do-dinheiro.js); o retorno do core usa `reaisNaEscala`. Percentuais, prazos e quantidades não
// mudam; os jogos de `SEM_ESCALA_BASICO` (limites do FGC, meses) mantêm os números, com o motivo.
//
// Este registro reescreve cada laboratório a partir do RETRATO tirado antes de qualquer mudança
// (laboratorios_base_basico_20261222.json):
// 1. todo texto da rodada e do gabarito com cada R$ multiplicado pela escala;
// 2. a situação própria de adulto (jogos_laboratorios_textos_basico_20261222.ts): o enunciado, os
//    textos que davam a resposta (lâmpadas, previsões), os caminhos do Ver exemplo que passavam pela
//    resposta e as falas que mudaram com a situação, já com os números na escala;
// 3. a última fala do Ver exemplo devolve a vez ("Agora é a sua vez.");
// 4. o Ouvir (`speech`) refeito pela calculadora na escala, na posição inicial (o que a tela lê).
// Recusa gravar se algum passo do exemplo deixa a mesa numa combinação aceita.
// Idempotente: parte sempre do retrato. `--dry` só mostra; `--ver` imprime os textos de cada laboratório;
// `--capturar` tira o retrato (só se não existe).
//
// Rodar da raiz (depois de jogos_dicas_basico_20261222.ts e exemplos_basico_20261222.ts, que não mexem nos
// laboratórios):
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_laboratorios_basico_20261222.ts
// Depois: bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  escalaDoLaboratorioDoRealizador,
  SEM_ESCALA_DO_REALIZADOR,
} from '../../../../../packages/core/src/activity-games/realizador-laboratorios'
import { reaisNaEscala } from '../../../../../packages/core/src/activity-games/visionario-laboratorios'
import {
  readData as lerBasico,
  model as modelBasico,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-calculos'
import { comEscala } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import { TEXTOS_DOS_LABORATORIOS_BASICO } from './jogos_laboratorios_textos_basico_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const retrato = fileURLToPath(new URL('./laboratorios_base_basico_20261222.json', import.meta.url))
const dry = process.argv.includes('--dry')
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  init?: number[]
  example: [string, number, number?][]
  lines: string[]
  speech: string[]
  forecast?: string[]
  visual: Json & { controls?: { label: string; values: unknown[]; labels: string[] }[] }
}
type Game = { rounds: Round[] }
type Answer = Json & { prediction?: string; accepted: number[][] }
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

// O Ouvir da posição inicial, montado como o player monta no Realizador (arquiteto.js, com as contas na
// escala também nos números sem R$).
function ouvir(cena: Round, n: number, r: number, k: number) {
  const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
  return comEscala(k, () => lerBasico(modelBasico(cena, n, r), inicio) as string[], true)
}

// O estado da mesa a cada passo do exemplo (as mesmas ações do player).
function passos(m: Round) {
  let s = [...(m.init ?? [])]
  const out: number[][] = []
  for (const [a, i, j = 0] of m.example) {
    s = [...s]
    if (a === 'inc') s[i] = (s[i] ?? 0) + j
    if (a === 'set') s[i] = j
    out.push(s)
  }
  return out
}

const cenas: Game[] = read('realizador-cenas')
const gabaritos: { rounds: Answer[] }[] = read('realizador-gabarito')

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
const VEZ = 'Agora é a sua vez.'
const log: string[] = []
const usados = new Set<string>()
let laboratorios = 0
cenas.forEach((jogo, g) => {
  jogo.rounds.forEach((atual, r) => {
    if (atual.kind !== 'lab') return
    const id = `${g + 1}.${r + 1}`,
      antes = base[id]
    if (!antes) throw new Error(`#${id}: laboratório fora do retrato`)
    const k = escalaDoLaboratorioDoRealizador('basico', g + 1)
    if (k === 1 && !SEM_ESCALA_DO_REALIZADOR.basico[g + 1])
      throw new Error(`#${id}: sem escala e sem motivo em SEM_ESCALA_BASICO`)
    const cena = naEscala(antes.cena, k),
      gabarito = naEscala(antes.gabarito, k)
    const proprio = TEXTOS_DOS_LABORATORIOS_BASICO[id]
    if (!proprio?.cena?.q) throw new Error(`#${id}: falta o enunciado próprio`)
    usados.add(id)
    // A lição que repetia a lâmpada da justificativa acompanha a lâmpada nova.
    const licaoEraLampada = gabarito.lesson === cena.cue
    trocar(cena, proprio.cena, `#${id}`)
    trocar(gabarito, proprio.gabarito, `#${id} gabarito`)
    if (licaoEraLampada && proprio.cena?.cue && !proprio.gabarito?.lesson)
      gabarito.lesson = cena.cue as string
    if (!cena.lines[3]?.includes('sua vez')) cena.lines[3] = `${cena.lines[3]} ${VEZ}`
    for (const s of passos(cena))
      if (gabarito.accepted.some((a) => same(a, s)))
        throw new Error(`#${id}: o exemplo passa pela resposta (${s})`)
    cena.speech = ouvir(cena, g + 1, r, k)
    if (cena.forecast && !cena.forecast.slice(1).includes(gabarito.prediction as string))
      throw new Error(`#${id}: a previsão do gabarito não está nas opções`)
    jogo.rounds[r] = cena
    gabaritos[g].rounds[r] = gabarito
    if (!same(atual, cena)) log.push(`#${id} | escala ${k}`)
    if (process.argv.includes('--ver'))
      console.log(
        `\n## ${id} (×${k})\n${JSON.stringify(
          {
            q: cena.q,
            goal: cena.goal,
            h: cena.h,
            ctl: cena.visual.controls?.map((c) => `${c.label} [${c.labels.join(', ')}]`),
            ask: cena.ask,
            proof: cena.proof,
            evidence: cena.evidence,
            cue: cena.cue,
            forecast: cena.forecast,
            lines: cena.lines,
            speech: cena.speech,
            lesson: gabarito.lesson,
            detail: gabarito.detail,
            prediction: gabarito.prediction,
            accepted: gabarito.accepted,
            reason: gabarito.reason,
            example: cena.example,
          },
          null,
          1,
        )}`,
      )
    laboratorios++
  })
})
for (const id of Object.keys(TEXTOS_DOS_LABORATORIOS_BASICO))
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
if (save('realizador-cenas', cenas)) gravados.push('realizador-cenas')
if (save('realizador-gabarito', gabaritos)) gravados.push('realizador-gabarito')
console.log(log.join('\n'))
console.log(
  `${laboratorios} laboratórios; ${gravados.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${gravados.join(', ')}`,
)
