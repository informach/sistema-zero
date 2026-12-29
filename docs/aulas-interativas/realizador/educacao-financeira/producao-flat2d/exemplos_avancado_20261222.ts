// Registro da revisão de 22/12/2026 do "Ver exemplo" do AVANÇADO dos jogos de finanças do Realizador
// (arquiteto-intermediario.js com host.tier 'realizador-avancado', no member-shell). Mesmo critério do
// Visionário (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/exemplos_20261222.ts).
// Antes, ver o exemplo resolvia parte do exercício:
// - bilhetes (20 rodadas): o exemplo encaixava no primeiro bilhete a ficha certa e dizia "Escolhi a ficha X";
// - fichas em linhas (20): o exemplo treinava com a própria rodada de linhas trocadas e dizia a ficha de cada
//   linha ("A primeira escolha não combina com o caso");
// - relatórios (48): o treino repetia as frases da rodada com outras palavras e terminava em "Troquei B por C";
// - laboratórios: no registro deles (jogos_laboratorios_avancado_20261222.ts), com o dinheiro na escala.
//
// Regra: o exemplo ensina o gesto, nunca a resposta. Nenhum passo deixa a mesa numa combinação aceita, nem de
// passagem, e a última fala devolve a vez (packages/core/tests/activity-games-exemplos-realizador-avancado.test.ts).
// 1. Bilhetes e fichas em linhas: o gesto sem decisão (encaixar e tirar uma ficha que não é a do primeiro
//    bilhete; marcar, trocar e voltar numa linha só, com a outra vazia, na própria mesa).
// 2. Relatórios: o player marca o treino como uma troca (a frase B fica em dúvida e, no último passo, sai B e
//    entra C). Seis treinos próprios de adulto, que não são rodada de nenhuma faixa nem os do Visionário, com
//    A e C verdadeiras e B falsa (cada conta abaixo), e a fala acompanha a tela.
//
// Idempotente: aplica o estado final. Uso, na raiz (depois de jogos_dicas_avancado_20261222.ts):
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/exemplos_avancado_20261222.ts [--dry]
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
const CENAS = 'realizador-avancado-cenas'
type Step = (string | number)[]
type Round = Record<string, unknown> & {
  kind: string
  q: string
  example: Step[]
  lines: string[]
  visual: Record<string, unknown> & { cards?: string[][]; items?: string[] }
  facts?: string[]
  rows?: string[][]
  training?: Record<string, unknown> & { img?: string }
}
type Game = { rounds: Round[] }
const scenes: Game[] = JSON.parse(readFileSync(`${dir + CENAS}.json`, 'utf8'))
const accepted = (
  JSON.parse(readFileSync(`${dir}realizador-avancado-gabarito.json`, 'utf8')) as {
    rounds: { accepted: number[][] }[]
  }[]
).map((g) => g.rounds.map((r) => r.accepted))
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
export const TREINOS_DO_REALIZADOR = [
  {
    // 6% de 3.200 = 192; 3.200 − 192 = 3.008. B: o bruto continua R$ 3.200.
    q: 'Valéria tem salário bruto de R$ 3.200 e 6% descontados para o vale-transporte.',
    items: [
      'O desconto do vale-transporte é de R$ 192.',
      'O salário bruto cai para R$ 3.000.',
      'Sem outros descontos, sobram R$ 3.008.',
    ],
  },
  {
    // 1.800 − 270 = 1.530 em aberto. B: pagar o mínimo não quita.
    q: 'A fatura do cartão de Roberto é de R$ 1.800. Ele paga o mínimo, R$ 270, no vencimento.',
    items: [
      'Ficam R$ 1.530 em aberto.',
      'A fatura foi quitada.',
      'O valor em aberto pode ir para o rotativo, com juros.',
    ],
  },
  {
    // 12 × 330 = 3.960; 3.960 − 3.600 = 360. B: a diferença não é R$ 300.
    q: 'Um notebook custa R$ 3.600 à vista ou 12 parcelas de R$ 330.',
    items: [
      'As parcelas somam R$ 3.960.',
      'Parcelar sai R$ 300 mais caro.',
      'À vista sai R$ 360 mais barato.',
    ],
  },
  {
    q: 'Hugo recebe um Pix de R$ 150 de um desconhecido e, logo depois, uma mensagem pedindo a devolução para outra chave.',
    items: [
      'Pedir a devolução para outra chave é um sinal de golpe.',
      'A devolução precisa ser feita na hora, pela mensagem.',
      'Hugo pode conferir o Pix no aplicativo do banco antes de qualquer devolução.',
    ],
  },
  {
    // 450 ÷ 2.500 = 0,18; 2.500 − 450 = 2.050. B: R$ 2.150 erra a conta em R$ 100.
    q: 'O consignado de Neusa desconta R$ 450 por mês de uma aposentadoria de R$ 2.500.',
    items: [
      'A parcela é 18% da aposentadoria.',
      'Sobram R$ 2.150 por mês.',
      'Depois da parcela, sobram R$ 2.050.',
    ],
  },
  {
    // 5.450 − 5.000 = 450; 450 ÷ 5.000 = 9%. B: 4,5% é metade do ganho.
    q: 'Marcos aplicou R$ 5.000 num CDB e, um ano depois, tem R$ 5.450 antes do imposto.',
    items: [
      'O rendimento bruto foi de R$ 450.',
      'O ganho bruto foi de 4,5% no ano.',
      'Ele ganhou 9% no ano, antes do imposto.',
    ],
  },
]
const reviewLines = (q: string) => [
  `Um exemplo separado, que não é o seu caso. ${q}`,
  'A frase A tem apoio nos dados do exemplo. Marquei a A.',
  'Marquei a B para conferir. Ela não tem apoio nos dados do exemplo.',
  'Tirei a B e marquei a C, que tem apoio nos dados. Agora é a sua vez, com o seu caso.',
]

// O estado da mesa a cada passo (as mesmas ações do player), para conferir.
function states(m: Round) {
  let s = [
    ...(m.kind === 'link'
      ? [-1]
      : m.training?.init && m.kind !== 'review'
        ? (m.training.init as number[])
        : (m.init as number[])),
  ]
  let chosen = -1
  const out: number[][] = []
  for (const [a, i, j] of m.example as [string, number, number?][]) {
    s = [...s]
    if (a === 'pick') chosen = chosen === i ? -1 : i
    if (a === 'place' && (chosen >= 0 || (s[i] ?? -1) >= 0)) {
      s[i] = chosen
      chosen = -1
    }
    if (a === 'inc') s[i] = (s[i] ?? 0) + (j ?? 0)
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
      const label = m.rows?.[k]?.[1]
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
          `Para mostrar o gesto, escolhi a ficha ${label}. Ainda não é uma resposta.`,
          'A ficha entrou no bilhete. Para tirar, toque no bilhete de novo.',
          'A ficha voltou ao lugar. Agora leia cada bilhete e decida você.',
        ],
        'bilhete',
      )
    }
    if (m.kind === 'pair') {
      const cards = m.visual.cards ?? []
      // O treino repetia a rodada com as linhas trocadas: o gesto passa a ser mostrado na própria mesa, numa
      // linha só, sem decidir nada.
      set(
        g,
        r,
        m,
        'training',
        { q: 'Exemplo · o gesto de colocar e trocar uma ficha na primeira linha.', init: [-1, -1] },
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
          'Vou testar uma ficha no primeiro caso.',
          `Coloquei a ficha ${cards[0]?.[1]} na primeira linha. Agora vou trocar pela outra.`,
          `Agora está a ficha ${cards[1]?.[1]}. Para trocar, toque na outra ficha.`,
          `Voltei à ficha ${cards[0]?.[1]} só para mostrar o gesto. Agora decida você as duas linhas.`,
        ],
        'fichas',
      )
    }
    if (m.kind === 'review') {
      const tr = TREINOS_DO_REALIZADOR[
        treino++ % TREINOS_DO_REALIZADOR.length
      ] as (typeof TREINOS_DO_REALIZADOR)[number]
      set(
        g,
        r,
        m,
        'training',
        { q: `Exemplo de treino · ${tr.q}`, items: tr.items, img: m.training?.img ?? m.visual.img },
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
    if (m.kind !== 'review' && m.kind !== 'lab')
      for (const s of states(m))
        if (acc.some((a) => same(a, s)))
          throw new Error(`#${g + 1} R${r + 1}: o exemplo passa pela resposta (${s})`)
  }

const biome = `${root}node_modules/@biomejs/biome/bin/biome`
const path = `${dir + CENAS}.json`
const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
  stdin: new TextEncoder().encode(`${JSON.stringify(scenes, null, 2)}\n`),
  stdout: 'pipe',
  stderr: 'pipe',
})
if (out.exitCode) throw new Error(out.stderr.toString())
const mudou = out.stdout.toString() !== readFileSync(path, 'utf8')
if (mudou && !dry) writeFileSync(path, out.stdout.toString())
if (import.meta.main) {
  console.log(log.join('\n'))
  console.log('\nExemplos por tipo:', JSON.stringify(count))
  console.log(mudou ? `${CENAS} ${dry ? 'a mudar (simulação)' : 'gravado'}` : 'Já aplicado.')
}
