// Registro da revisão de 22/12/2026 do "Ver exemplo" do BÁSICO dos jogos de finanças do Realizador (motor
// fin_realizador: arquiteto.js no modo `realizador`, no member-shell). Mesmo critério do Visionário
// (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/exemplos_20261222.ts). Antes, ver o
// exemplo resolvia parte do exercício:
// - bilhetes (26 rodadas): o exemplo encaixava no primeiro bilhete a ficha certa e dizia "Escolhi a ficha X";
// - fichas em linhas (26): no Realizador o exemplo rodava num treino com as fichas de conceito do jogo e, como
//   linhas, os bilhetes da 1ª rodada ("Restaram R$ 72."), e terminava com as duas linhas certas ("Corrigi a
//   primeira para Saldo"): resolvia parte da rodada anterior;
// - relatórios (48): o treino repetia o caso da rodada com números menores ("Lia enviou R$ 8 por Pix") e
//   terminava em "Troquei B por C";
// - laboratórios: ficam no registro deles (jogos_laboratorios_basico_20261222.ts), que parte do retrato.
//
// Regra: o exemplo ensina o gesto, nunca a resposta. Nenhum passo deixa a mesa numa combinação aceita, nem de
// passagem, e a última fala devolve a vez (packages/core/tests/activity-games-exemplos-realizador-basico.test.ts
// confere contra o gabarito). Formas:
// 1. Bilhetes: encaixar e tirar uma ficha que não é a do primeiro bilhete.
// 2. Fichas em linhas: o player do Realizador monta o exemplo a partir do `training` (fichas e linhas). O
//    treino passa a ser a própria mesa da rodada, com o gesto numa linha só (marcar, trocar e voltar), a
//    outra vazia, sem decidir nada.
// 3. Relatórios: o player marca o treino como uma troca (a frase B fica em dúvida e, no último passo, sai B e
//    entra C). Seis treinos próprios de adulto, que não são rodada de nenhuma faixa nem os do Visionário, com
//    A e C verdadeiras e B falsa, e a fala acompanha a tela.
//
// Idempotente: aplica o estado final. Uso, na raiz (depois de jogos_dicas_basico_20261222.ts):
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/exemplos_basico_20261222.ts [--dry]
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
type Step = (string | number)[]
type Round = Record<string, unknown> & {
  kind: string
  q: string
  init: number[]
  example: Step[]
  lines: string[]
  visual: Record<string, unknown> & { cards?: string[][]; items?: string[]; rows?: string[] }
  facts?: string[]
  rows?: string[][]
  training?: Record<string, unknown>
}
type Game = { rounds: Round[] }
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes: Game[] = read('realizador-cenas')
const accepted = (read('realizador-gabarito') as { rounds: { accepted: number[][] }[] }[]).map(
  (g) => g.rounds.map((r) => r.accepted),
)
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const log: string[] = []
const count: Record<string, number> = {}
function set(g: number, r: number, m: Round, key: string, value: unknown, kind: string) {
  if (key === 'lines') count[kind] = (count[kind] ?? 0) + 1
  if (same(m[key], value)) return
  m[key] = value
  log.push(`#${g + 1} R${r + 1} ${key} | ${kind}`)
}

// ---------- Treinos próprios dos relatórios (A e C têm apoio nos dados; B não tem)
export const TREINOS_REALIZADOR_BASICO = [
  {
    // 500 ÷ 2.000 = 25%; 2.000 − 500 = 1.500.
    q: 'Mirela recebe R$ 2.000 de salário e paga R$ 500 de aluguel.',
    items: [
      'O aluguel leva 25% do salário.',
      'Sobram R$ 1.600 depois do aluguel.',
      'Ficam R$ 1.500 para os outros gastos.',
    ],
  },
  {
    // 1.200 − 180 = 1.020.
    q: 'A fatura do cartão de Otávio é de R$ 1.200. Ele paga o mínimo de R$ 180 no vencimento.',
    items: [
      'Ficam R$ 1.020 em aberto.',
      'A fatura foi quitada.',
      'O valor em aberto pode entrar no rotativo, com juros.',
    ],
  },
  {
    // 12 × 165 = 1.980; 1.980 − 1.800 = 180.
    q: 'Um celular custa R$ 1.800 à vista ou 12 parcelas de R$ 165.',
    items: [
      'As parcelas somam R$ 1.980.',
      'Parcelar sai R$ 165 mais caro.',
      'À vista sai R$ 180 mais barato.',
    ],
  },
  {
    q: 'Um SMS diz que a encomenda de Rui está retida e pede um Pix de R$ 37 por um link.',
    items: [
      'O pedido de Pix por um link é sinal de golpe.',
      'Pagar rápido libera a encomenda com segurança.',
      'Rui deve conferir no site oficial da transportadora.',
    ],
  },
  {
    q: 'Na declaração do imposto de renda, Ivo tem R$ 900 a restituir. Ele espera o lote da restituição.',
    items: [
      'Ivo vai receber dinheiro de volta.',
      'Ivo precisa pagar R$ 900 ao governo.',
      'A data do pagamento depende do lote.',
    ],
  },
  {
    // 5.600 − 5.000 = 600; 600 ÷ 5.000 = 12%.
    q: 'Joice aplicou R$ 5.000 num CDB e, um ano depois, tem R$ 5.600 antes do imposto.',
    items: [
      'O rendimento bruto foi de R$ 600.',
      'Ela ganhou 6% no ano.',
      'O ganho bruto foi de 12% no ano.',
    ],
  },
]
const reviewLines = (q: string) => [
  `Um exemplo separado, que não é o seu caso. ${q}`,
  'A frase A tem apoio nos dados do exemplo. Marquei a A.',
  'Marquei a B para conferir. Ela não tem apoio nos dados do exemplo.',
  'Tirei a B e marquei a C, que tem apoio nos dados. Agora é a sua vez, com o seu caso.',
]

// O estado da mesa a cada passo (as mesmas ações do player).
function states(m: Round) {
  let s = [...(m.kind === 'link' ? [-1] : m.init)]
  let chosen = -1
  const out: number[][] = []
  for (const [a, i, j] of m.example as [string, number, number?][]) {
    s = [...s]
    if (a === 'pick') chosen = chosen === i ? -1 : i
    if (a === 'place' && (chosen >= 0 || (s[i] ?? -1) >= 0)) {
      s[i] = chosen
      chosen = -1
    }
    if (a === 'set') s[i] = j ?? -1
    if (a === 'flip') s[i] = s[i] ? 0 : 1
    out.push(s)
  }
  return out
}

let treino = 0
for (const [g, game] of scenes.entries())
  for (const [r, m] of game.rounds.entries()) {
    const acc = accepted[g]?.[r] ?? []
    if (m.kind === 'link') {
      // Uma ficha que não é a do primeiro bilhete, só para mostrar o gesto.
      const k = ((acc[0]?.[0] ?? 0) + 1) % (m.rows?.length ?? 3)
      set(
        g,
        r,
        m,
        'example',
        [
          ['pick', k],
          ['place', 0],
          ['place', 0],
        ],
        'bilhete',
      )
      set(
        g,
        r,
        m,
        'lines',
        [
          `Leia o primeiro bilhete. ${m.facts?.[0]}`,
          `Para mostrar o gesto, escolhi a ficha ${m.rows?.[k]?.[1]}. Ainda não é uma resposta.`,
          'A ficha entrou no bilhete. Para tirar, toque no bilhete de novo.',
          'A ficha voltou ao lugar. Agora leia cada bilhete e decida você.',
        ],
        'bilhete',
      )
    }
    if (m.kind === 'pair') {
      const cards = m.visual.cards ?? []
      // O treino é a própria mesa (o player do Realizador desenha o exemplo pelas fichas e linhas do treino).
      set(
        g,
        r,
        m,
        'training',
        {
          q: 'Exemplo · o gesto de colocar e trocar uma ficha na primeira linha.',
          cards,
          rows: m.visual.rows,
        },
        'fichas',
      )
      set(
        g,
        r,
        m,
        'example',
        [
          ['set', 0, 0],
          ['set', 0, 1],
          ['set', 0, 0],
        ],
        'fichas',
      )
      set(
        g,
        r,
        m,
        'lines',
        [
          `Observe a primeira situação. ${m.visual.rows?.[0]}`,
          `Coloquei a ficha ${cards[0]?.[1]} na primeira linha. Agora vou trocar pela outra.`,
          `Agora está a ficha ${cards[1]?.[1]}. Para trocar, toque na outra ficha.`,
          `Voltei à ficha ${cards[0]?.[1]} só para mostrar o gesto. Agora decida você as duas linhas.`,
        ],
        'fichas',
      )
    }
    if (m.kind === 'review') {
      const tr = TREINOS_REALIZADOR_BASICO[
        treino++ % TREINOS_REALIZADOR_BASICO.length
      ] as (typeof TREINOS_REALIZADOR_BASICO)[number]
      set(
        g,
        r,
        m,
        'training',
        {
          q: `Exemplo de treino · ${tr.q}`,
          items: tr.items,
          img: m.training?.img ?? m.visual.img,
        },
        'relatório',
      )
      set(
        g,
        r,
        m,
        'example',
        [
          ['flip', 0],
          ['flip', 1],
          ['flip', 1],
        ],
        'relatório',
      )
      set(g, r, m, 'lines', reviewLines(tr.q), 'relatório')
    }
    // Os laboratórios ficam com o registro deles; aqui só bilhetes, fichas e relatórios.
    if (m.kind === 'lab' || m.kind === 'review') continue
    for (const s of states(m))
      if (acc.some((a) => same(a, s)))
        throw new Error(`#${g + 1} R${r + 1}: o exemplo passa pela resposta (${s})`)
  }

const biome = `${root}node_modules/@biomejs/biome/bin/biome`
const path = `${dir}realizador-cenas.json`
const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
  stdin: new TextEncoder().encode(`${JSON.stringify(scenes, null, 2)}\n`),
  stdout: 'pipe',
  stderr: 'pipe',
})
if (out.exitCode) throw new Error(out.stderr.toString())
const muda = out.stdout.toString() !== readFileSync(path, 'utf8')
if (import.meta.main) {
  if (muda && !dry) writeFileSync(path, out.stdout.toString())
  console.log(log.join('\n'))
  console.log('\nExemplos por tipo:', JSON.stringify(count))
  console.log(
    `${muda ? 1 : 0} arquivo ${dry ? 'a mudar (simulação)' : 'gravado'}: ${muda ? 'realizador-cenas' : ''}`,
  )
}
