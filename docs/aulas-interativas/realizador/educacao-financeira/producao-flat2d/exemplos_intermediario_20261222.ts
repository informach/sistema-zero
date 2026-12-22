// Registro da revisão de 22/12/2026 do "Ver exemplo" do INTERMEDIÁRIO dos jogos de finanças do Realizador
// (arquiteto-intermediario.js no modo Realizador, tier realizador-intermediario). Mesmo critério do
// Visionário (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/exemplos_20261222.ts).
// Antes, ver o exemplo resolvia parte do exercício:
// - bilhetes (24 rodadas): o exemplo encaixava no primeiro bilhete a ficha certa e dizia "Escolhi a ficha X";
// - fichas em linhas (24): o exemplo dizia "A primeira escolha não combina com o caso" e a ficha de cada
//   linha de um treino que era a própria rodada com as linhas trocadas;
// - relatórios (48): o treino repetia as frases da rodada com outras palavras e dizia qual tinha apoio nos
//   dados ("Troquei B por C").
// Os laboratórios (48) ficam com o registro deles (jogos_laboratorios_intermediario_20261222.ts), que refaz
// os caminhos que passavam pela resposta e devolve a vez na última fala.
//
// Regra: o exemplo ensina o gesto, nunca a resposta. Nenhum passo deixa a mesa numa combinação aceita, nem de
// passagem, e a última fala devolve a vez (packages/core/tests/activity-games-exemplos-realizador-intermediario.test.ts
// confere contra o gabarito). Formas:
// 1. Bilhetes e fichas em linhas: o gesto sem decisão (encaixar e tirar uma ficha que não é a do primeiro
//    bilhete; marcar, trocar e voltar numa linha só, com a outra vazia).
// 2. Relatórios: o player marca o treino como uma troca (a frase B fica em dúvida e, no último passo, sai B e
//    entra C). Seis treinos próprios de adulto, que não são rodada de nenhuma faixa nem os do Visionário,
//    com A e C verdadeiras e B falsa; a fala acompanha a tela.
//
// Idempotente: aplica o estado final. Uso, na raiz (depois de jogos_dicas_intermediario_20261222.ts):
//   bun docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/exemplos_intermediario_20261222.ts [--dry]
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
  visual: Record<string, unknown> & { cards?: string[][]; items?: string[]; img?: string }
  facts?: string[]
  rows?: string[][]
  training?: Record<string, unknown> & { img?: string }
}
const CENAS = 'realizador-intermediario-cenas'
const scenes: { rounds: Round[] }[] = JSON.parse(readFileSync(`${dir + CENAS}.json`, 'utf8'))
const accepted: number[][][][] = (
  JSON.parse(readFileSync(`${dir}realizador-intermediario-gabarito.json`, 'utf8')) as {
    rounds: { accepted: number[][] }[]
  }[]
).map((g) => g.rounds.map((r) => r.accepted))
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const log: string[] = []
const count: Record<string, number> = {}

// ---------- Treinos próprios dos relatórios (A e C têm apoio nos dados; B não tem)
export const TREINOS_RI = [
  {
    // 270 ÷ 3.000 = 9%; 3.000 − 270 = 2.730.
    q: 'O salário bruto de Edson é R$ 3.000 e o INSS descontado é R$ 270.',
    items: [
      'O desconto é 9% do bruto.',
      'O líquido antes de outros descontos é R$ 2.830.',
      'Antes de outros descontos, sobram R$ 2.730.',
    ],
  },
  {
    // 2% de 240 = 4,80; 240 + 4,80 = 244,80.
    q: 'Uma conta de luz de R$ 240 vence no dia 15. Marina paga no dia 18, com multa de 2%.',
    items: [
      'A multa é de R$ 4,80.',
      'A conta foi paga no prazo.',
      'O total pago fica em R$ 244,80.',
    ],
  },
  {
    // 10 × 264 = 2.640; 2.640 − 2.400 = 240.
    q: 'Uma geladeira custa R$ 2.400 à vista ou 10 parcelas de R$ 264.',
    items: [
      'As parcelas somam R$ 2.640.',
      'Parcelar sai R$ 24 mais caro.',
      'À vista sai R$ 240 mais barato.',
    ],
  },
  {
    q: 'Uma mensagem diz que Joel ganhou um prêmio e pede um Pix de R$ 50 para liberar o valor.',
    items: [
      'Pagar para receber um prêmio é sinal de golpe.',
      'Fazer o Pix rápido garante o prêmio.',
      'Joel pode confirmar a promoção no canal oficial da empresa.',
    ],
  },
  {
    // 1.800 ÷ 3 = 600.
    q: 'Sueli divide com duas amigas o aluguel de R$ 1.800 de um apartamento, em partes iguais.',
    items: [
      'Cada uma paga R$ 600.',
      'Sueli paga metade do aluguel.',
      'Juntas, as três pagam R$ 1.800.',
    ],
  },
  {
    // 4.320 − 4.000 = 320; 320 ÷ 4.000 = 8%.
    q: 'Tiago investiu R$ 4.000 e, um ano depois, tem R$ 4.320 antes do imposto.',
    items: [
      'O rendimento bruto foi de R$ 320.',
      'Ele ganhou 32% no ano.',
      'O ganho bruto foi de 8% no ano.',
    ],
  },
]
const reviewLines = (q: string) => [
  `Um exemplo separado, que não é o seu caso. ${q}`,
  'A frase A tem apoio nos dados do exemplo. Marquei a A.',
  'Marquei a B para conferir. Ela não tem apoio nos dados do exemplo.',
  'Tirei a B e marquei a C, que tem apoio nos dados. Agora é a sua vez, com o seu caso.',
]

function set(g: number, r: number, m: Round, key: string, value: unknown, kind: string) {
  if (key === 'lines') count[kind] = (count[kind] ?? 0) + 1
  if (same(m[key], value)) return
  m[key] = value
  log.push(`#${g + 1} R${r + 1} ${key} | ${kind}`)
}

// O estado da mesa a cada passo (as mesmas ações do player), para conferir.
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
      // O treino repetia a rodada com as linhas trocadas: o gesto passa a ser mostrado na própria mesa,
      // numa linha só, sem decidir nada.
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
      const tr = TREINOS_RI[treino++ % TREINOS_RI.length] as (typeof TREINOS_RI)[number]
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
    if (m.kind === 'lab') continue
    for (const s of states(m))
      if (m.kind !== 'review' && acc.some((a) => same(a, s)))
        throw new Error(`#${g + 1} R${r + 1}: o exemplo passa pela resposta (${s})`)
  }

if (import.meta.main) {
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
  console.log(log.join('\n'))
  console.log('\nExemplos por tipo:', JSON.stringify(count))
  console.log(mudou ? `${CENAS} ${dry ? 'a mudar (simulação)' : 'gravado'}` : 'Já aplicado.')
}
