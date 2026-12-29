// Registro executável dos LABORATÓRIOS dos jogos de Educação financeira do Visionário (revisão de 22/12/2026).
//
// Os 142 laboratórios repetiam os números do Arquiteto: as contas moram nas calculadoras do player
// (member-shell, arquiteto-calculos.js, arquiteto-intermediario-calculos.js, arquiteto-avancado-calculos.js).
// Agora o dinheiro de cada jogo do Visionário tem uma escala própria (`ESCALA_DOS_LABORATORIOS`, em
// packages/core/src/activity-games/visionario-laboratorios.ts): os controles guardam os mesmos valores (o
// gabarito e a avaliação não mudam) e cada R$ da tela, do Ouvir e do retorno vale k vezes o do Arquiteto.
// O `M` das calculadoras lê a escala do jogo aberto (escala-do-dinheiro.js); o retorno do core usa
// `reaisNaEscala`. Percentuais, prazos e quantidades não mudam; os jogos de `SEM_ESCALA` (limites do FGC,
// laboratórios só de percentuais, meses ou peças) mantêm os números, com o motivo.
//
// Este registro reescreve o conteúdo de cada laboratório a partir do RETRATO tirado antes da escala
// (laboratorios_base_20261222.json, o estado depois de jogos_dicas_20261222.ts e exemplos_20261222.ts):
// 1. todo texto da rodada e do gabarito (enunciado, meta, dica, pergunta, provas, previsão, Ver exemplo,
//    rótulos dos controles, lição, detalhe) com cada R$ multiplicado pela escala;
// 2. a situação própria de 15 a 17 anos (jogos_laboratorios_textos_20261222.ts): o enunciado e o que
//    mais precisou de outra redação, já com os números na escala;
// 3. o Ouvir (`speech`) refeito pela calculadora na escala, na posição inicial (o que a tela lê).
// Idempotente: parte sempre do retrato. `--dry` só mostra; `--capturar` tira o retrato (só se não existe).
//
// Rodar da raiz: bun docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_laboratorios_20261222.ts
// Depois: bun docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/gerar-jogos.ts (jogos-03 e vozes).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  escalaDoLaboratorio,
  type NivelDoVisionario,
  reaisNaEscala,
} from '../../../../../packages/core/src/activity-games/visionario-laboratorios'
import { calculateAdvanced } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  readData as lerBasico,
  model as modelBasico,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-calculos'
import {
  readData as lerIntermediario,
  model as modelIntermediario,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/arquiteto-intermediario-calculos'
import { comEscala } from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/escala-do-dinheiro'
import { TEXTOS_DOS_LABORATORIOS } from './jogos_laboratorios_textos_20261222'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const retrato = fileURLToPath(new URL('./laboratorios_base_20261222.json', import.meta.url))
const dry = process.argv.includes('--dry')
type Json = Record<string, unknown>
type Round = Json & {
  kind: string
  init?: number[]
  speech: string[]
  forecast?: string[]
  visual: Json & { controls?: { values: unknown[] }[]; opening?: unknown }
}
type Game = { rounds: Round[] }
type Answer = Json & { prediction?: string }
const NIVEIS: [NivelDoVisionario, string, string][] = [
  ['basico', 'visionario-cenas', 'visionario-gabarito'],
  ['intermediario', 'visionario-intermediario-cenas', 'visionario-intermediario-gabarito'],
  ['avancado', 'visionario-avancado-cenas', 'visionario-avancado-gabarito'],
]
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

// O Ouvir da posição inicial, montado como o player do Visionário monta (arquiteto.js e
// arquiteto-intermediario.js).
function ouvir(nivel: NivelDoVisionario, jogos: Game[], n: number, r: number, k: number) {
  const cena = jogos[n - 1].rounds[r]
  const inicio = cena.init ?? (cena.visual.controls ?? []).map(() => 0)
  return comEscala(k, () => {
    if (nivel === 'basico') return lerBasico(modelBasico(cena, n, r), inicio)
    const m =
      nivel === 'intermediario'
        ? modelIntermediario(cena, n, r, undefined, true)
        : modelIntermediario(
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

const cenas = {} as Record<NivelDoVisionario, Game[]>
const gabaritos = {} as Record<NivelDoVisionario, { rounds: Answer[] }[]>
for (const [nivel, c, g] of NIVEIS) {
  cenas[nivel] = read(c)
  gabaritos[nivel] = read(g)
}

// ---------- O retrato de antes da escala
type Retrato = Record<NivelDoVisionario, Record<string, { cena: Round; gabarito: Answer }>>
if (process.argv.includes('--capturar')) {
  if (existsSync(retrato)) throw new Error('O retrato já existe: o registro parte dele.')
  const base = {} as Retrato
  for (const [nivel] of NIVEIS) {
    base[nivel] = {}
    cenas[nivel].forEach((jogo, g) => {
      jogo.rounds.forEach((cena, r) => {
        if (cena.kind === 'lab')
          base[nivel][`${g + 1}.${r + 1}`] = { cena, gabarito: gabaritos[nivel][g].rounds[r] }
      })
    })
  }
  writeFileSync(retrato, `${JSON.stringify(base, null, 1)}\n`)
  console.log('Retrato gravado.')
  process.exit(0)
}
const base: Retrato = JSON.parse(readFileSync(retrato, 'utf8'))

// ---------- A escala, a situação própria e o Ouvir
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
const log: string[] = []
const usados = new Set<string>()
let laboratorios = 0
for (const [nivel] of NIVEIS)
  cenas[nivel].forEach((jogo, g) => {
    jogo.rounds.forEach((atual, r) => {
      if (atual.kind !== 'lab') return
      const id = `${g + 1}.${r + 1}`,
        antes = base[nivel][id]
      if (!antes) throw new Error(`${nivel} #${id}: laboratório fora do retrato`)
      const k = escalaDoLaboratorio(nivel, g + 1)
      const cena = naEscala(antes.cena, k),
        gabarito = naEscala(antes.gabarito, k)
      const proprio = TEXTOS_DOS_LABORATORIOS[nivel][id]
      if (proprio) {
        usados.add(`${nivel} ${id}`)
        trocar(cena, proprio.cena, `${nivel} #${id}`)
        trocar(gabarito, proprio.gabarito, `${nivel} #${id} gabarito`)
      }
      jogo.rounds[r] = cena
      cena.speech = ouvir(nivel, cenas[nivel], g + 1, r, k)
      if (cena.forecast && !cena.forecast.slice(1).includes(gabarito.prediction as string))
        throw new Error(`${nivel} #${id}: a previsão do gabarito não está nas opções`)
      gabaritos[nivel][g].rounds[r] = gabarito
      if (!same(atual, cena)) log.push(`${nivel} #${id} | escala ${k}`)
      laboratorios++
    })
  })
for (const [nivel] of NIVEIS)
  for (const id of Object.keys(TEXTOS_DOS_LABORATORIOS[nivel]))
    if (!usados.has(`${nivel} ${id}`))
      throw new Error(`${nivel} #${id}: texto próprio sem laboratório`)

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
for (const [nivel, c, g] of NIVEIS) {
  if (save(c, cenas[nivel])) gravados.push(c)
  if (save(g, gabaritos[nivel])) gravados.push(g)
}
console.log(log.join('\n'))
console.log(
  `${laboratorios} laboratórios; ${gravados.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${gravados.join(', ')}`,
)
