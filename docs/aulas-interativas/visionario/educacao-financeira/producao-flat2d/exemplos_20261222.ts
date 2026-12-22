// Registro da revisão de 22/12/2026 do "Ver exemplo" dos jogos de finanças do Visionário (motor fin_visionario:
// arquiteto.js no modo Visionário no básico e arquiteto-intermediario.js no modo Visionário no intermediário e
// no avançado, no member-shell). Mesmo critério do Arquiteto (registro irmão em
// docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/exemplos_20261222.ts). Antes, ver o
// exemplo resolvia parte do exercício:
// - bilhetes (70 rodadas): o exemplo encaixava no primeiro bilhete a ficha certa e dizia "Escolhi a ficha X";
// - fichas em linhas (70): o exemplo terminava com as duas linhas preenchidas e, no intermediário e no
//   avançado, dizia "A primeira escolha não combina com o caso" e a ficha de cada linha de um treino que era a
//   própria rodada com as linhas trocadas;
// - relatórios (144): o treino repetia as frases da rodada com outras palavras ("Um kit vale dois cartazes" e
//   "Dois cartazes custam o mesmo que um kit") e o exemplo dizia qual frase tinha apoio nos dados;
// - laboratórios: em 14 rodadas, o caminho do exemplo passava pela combinação aceita da própria mesa, e
//   nenhum laboratório devolvia a vez na última fala.
//
// Regra: o exemplo ensina o gesto, nunca a resposta. Nenhum passo deixa a mesa numa combinação aceita, nem de
// passagem, e a última fala devolve a vez (packages/core/tests/activity-games-exemplos-visionario.test.ts
// confere tudo contra os gabaritos). Formas:
// 1. Bilhetes e fichas em linhas: o gesto sem decisão, como no Arquiteto (encaixar e tirar uma ficha que não
//    é a do primeiro bilhete; marcar, trocar e voltar numa linha só, com a outra vazia).
// 2. Relatórios: no modo Visionário o player marca o treino como uma troca (a frase B fica em dúvida e, no
//    último passo, sai B e entra C; no intermediário e no avançado a tela escreve "A e C combinam com o caso").
//    Por isso os três níveis usam seis treinos próprios, que não são rodada de nenhuma faixa, com A e C
//    verdadeiras e B falsa, e a fala acompanha a tela.
// 3. Laboratórios: os 14 caminhos refeitos do Arquiteto e "Agora é a sua vez." no fim dos outros.
//
// Idempotente: aplica o estado final. Uso, na raiz (depois de jogos_dicas_20261222.ts):
//   bun docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/exemplos_20261222.ts [--dry]
// Depois regere os jogos com bibliotecas/gerar-jogos.ts e rode o teste acima.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = `${root}packages/core/src/activity-games/`
const dry = process.argv.includes('--dry')
type Tier = 'b' | 'i' | 'a'
type Step = (string | number)[]
type Control = { label: string; values: number[]; labels: string[] }
type Round = Record<string, unknown> & {
  kind: string
  q: string
  init: number[]
  example: Step[]
  lines: string[]
  visual: Record<string, unknown> & {
    controls?: Control[]
    cards?: string[][]
    items?: string[]
    rows?: string[]
  }
  facts?: string[]
  rows?: string[][]
  training?: Record<string, unknown> & {
    q?: string
    items?: string[]
    init?: number[]
    rows?: string[]
  }
}
type Game = { rounds: Round[] }
const names: Record<Tier, [string, string]> = {
  b: ['visionario-cenas', 'visionario-gabarito'],
  i: ['visionario-intermediario-cenas', 'visionario-intermediario-gabarito'],
  a: ['visionario-avancado-cenas', 'visionario-avancado-gabarito'],
}
const read = (name: string) => JSON.parse(readFileSync(`${dir + name}.json`, 'utf8'))
const scenes = {} as Record<Tier, Game[]>
const accepted = {} as Record<Tier, number[][][][]>
for (const t of ['b', 'i', 'a'] as Tier[]) {
  scenes[t] = read(names[t][0])
  accepted[t] = (read(names[t][1]) as { rounds: { accepted: number[][] }[] }[]).map((g) =>
    g.rounds.map((r) => r.accepted),
  )
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const log: string[] = []
const count: Record<string, number> = {}
function set(t: Tier, g: number, r: number, m: Round, key: string, value: unknown, kind: string) {
  count[`${t} ${kind}`] = (count[`${t} ${kind}`] ?? 0) + (key === 'lines' ? 1 : 0)
  if (same(m[key], value)) return
  m[key] = value
  log.push(`${t} #${g + 1} R${r + 1} ${key} | ${kind}`)
}

// ---------- Treinos próprios dos relatórios (A e C têm apoio nos dados; B não tem)
export const TREINOS = [
  {
    q: 'O primeiro salário de estágio de Rafa é R$ 900. Ele separa R$ 180 para a faculdade.',
    items: [
      'Ele separa 20% do salário.',
      'Sobram R$ 820 para o mês.',
      'Ficam R$ 720 para os outros gastos.',
    ],
  },
  {
    q: 'Uma fatura de cartão de R$ 400 vence no dia 10. Bia paga R$ 150 nessa data.',
    items: [
      'Ficam R$ 250 sem pagar.',
      'A fatura foi quitada.',
      'O que ficou em aberto pode gerar juros.',
    ],
  },
  {
    q: 'O curso preparatório custa R$ 1.200 à vista ou 6 parcelas de R$ 220.',
    items: [
      'As parcelas somam R$ 1.320.',
      'Parcelar sai R$ 60 mais caro.',
      'À vista sai R$ 120 mais barato.',
    ],
  },
  {
    q: 'Uma mensagem diz que a conta de Davi será bloqueada e pede a senha por um link.',
    items: [
      'O pedido de senha é um sinal de golpe.',
      'Responder rápido evita o bloqueio.',
      'Davi deve procurar o canal oficial do banco.',
    ],
  },
  {
    q: 'Nina recebe R$ 1.500 de salário na carteira assinada e paga R$ 120 de contribuição ao INSS.',
    items: [
      'A contribuição é 8% do salário.',
      'O salário líquido é R$ 1.500.',
      'Antes de outros descontos, sobram R$ 1.380.',
    ],
  },
  {
    q: 'Léo aplicou R$ 2.000 e, um ano depois, tem R$ 2.100 antes do imposto.',
    items: [
      'O rendimento bruto foi de R$ 100.',
      'Ele ganhou 10% no ano.',
      'O ganho bruto foi de 5% no ano.',
    ],
  },
]
const reviewLines = (q: string) => [
  `Um exemplo separado, que não é o seu caso. ${q}`,
  'A frase A tem apoio nos dados do exemplo. Marquei a A.',
  'Marquei a B para conferir. Ela não tem apoio nos dados do exemplo.',
  'Tirei a B e marquei a C, que tem apoio nos dados. Agora é a sua vez, com o seu caso.',
]

// ---------- Laboratórios cujo caminho passava pela resposta (os mesmos 14 do Arquiteto: as mesas, os números
// e as calculadoras do player são os mesmos, então as falas valem para os dois)
const LABS: {
  tier: Tier
  game: number
  round: number
  old: Step[]
  example: Step[]
  lines: string[]
}[] = [
  {
    tier: 'b',
    game: 5,
    round: 1,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 1, 1],
      ['inc', 1, 1],
    ],
    lines: [
      'Este é o ponto de partida. A · R$ 0   /   B · R$ 0.',
      'Ajustei pacotes b para 1. A · R$ 0   /   B · R$ 25.',
      'Ajustei pacotes b para 2. A · R$ 0   /   B · R$ 50.',
      'Ajustei pacotes b para 3. A · R$ 0   /   B · R$ 75. Agora é a sua vez.',
    ],
  },
  {
    tier: 'b',
    game: 10,
    round: 1,
    old: [
      ['inc', 0, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    example: [
      ['inc', 0, 1],
      ['inc', 0, -1],
      ['inc', 0, 1],
    ],
    lines: [
      'Este é o ponto de partida. Juro do mês · R$ 0.',
      'Ajustei meses para 1. Juro do mês · R$ 20.',
      'Reduzi meses para 0. Juro do mês · R$ 0.',
      'Ajustei meses para 1 de novo. Juro do mês · R$ 20. Agora é a sua vez.',
    ],
  },
  {
    tier: 'b',
    game: 42,
    round: 2,
    old: [
      ['inc', 0, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    example: [
      ['inc', 0, 1],
      ['inc', 0, -1],
      ['inc', 0, 1],
    ],
    lines: [
      'Este é o ponto de partida. Fora da cobertura · R$ 0.',
      'Ajustei segundo CDB para R$ 10 mil. Fora da cobertura · R$ 0.',
      'Reduzi segundo CDB para R$ 0. Fora da cobertura · R$ 0.',
      'Ajustei segundo CDB para R$ 10 mil de novo. Fora da cobertura · R$ 0. Agora é a sua vez.',
    ],
  },
  ...(
    [
      [9, 1, ['R$ 105', 'R$ 110', 'R$ 105', 'R$ 110']],
      [9, 2, ['R$ 210', 'R$ 220', 'R$ 210', 'R$ 220']],
      [10, 1, ['R$ 105', 'R$ 110,25', 'R$ 105', 'R$ 110']],
      [10, 2, ['R$ 210', 'R$ 220,50', 'R$ 210', 'R$ 220']],
    ] as const
  ).map(([game, round, m]) => ({
    tier: 'i' as Tier,
    game,
    round,
    old: [
      ['inc', 1, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 1, -1],
      ['inc', 0, 1],
    ],
    lines: [
      `Veja os valores deste teste. Montante · ${m[0]}.`,
      `Meses · 2. Montante · ${m[1]}.`,
      `Meses · 1. Montante · ${m[2]}.`,
      `Taxa mensal · 10%. Montante · ${m[3]}. Agora é a sua vez.`,
    ],
  })),
  ...(
    [
      [1, ['R$ 210 mil', 'R$ 240 mil', 'R$ 210 mil', 'R$ 240 mil']],
      [2, ['R$ 200 mil', 'R$ 200 mil', 'R$ 200 mil', 'R$ 200 mil']],
    ] as const
  ).map(([round, d]) => ({
    tier: 'i' as Tier,
    game: 42,
    round,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 0, 1],
      ['inc', 0, -1],
      ['inc', 1, 1],
    ],
    lines: [
      `Veja os valores deste teste. Dentro dos limites · ${d[0]}.`,
      `CDB · R$ 180 mil. Dentro dos limites · ${d[1]}.`,
      `CDB · R$ 150 mil. Dentro dos limites · ${d[2]}.`,
      `RDB · R$ 90 mil. Dentro dos limites · ${d[3]}. Agora é a sua vez.`,
    ],
  })),
  {
    tier: 'a',
    game: 5,
    round: 1,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 1, -1],
      ['inc', 0, 1],
    ],
    lines: [
      'Veja a montagem inicial. Pacote por peça · R$ 30.',
      'Duas peças · R$ 69. Pacote por peça · R$ 34,50.',
      'Voltei um passo. Duas peças · R$ 60. Pacote por peça · R$ 30.',
      'Uma peça · R$ 35. Gasto extra · R$ 25. Agora é a sua vez.',
    ],
  },
  ...(
    [
      [1, [60, 100, 60, 80]],
      [2, [90, 150, 90, 120]],
    ] as const
  ).map(([round, p]) => ({
    tier: 'a' as Tier,
    game: 7,
    round,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 1, -1],
      ['inc', 0, 1],
    ],
    lines: [
      `Veja a montagem inicial. Peças separadas · ${p[0]}.`,
      `Coleção B · 50%. Peças separadas · ${p[1]}.`,
      `Voltei um passo. Coleção B · 25%. Peças separadas · ${p[2]}.`,
      `Coleção A · 50%. Peças separadas · ${p[3]}. Agora é a sua vez.`,
    ],
  })),
  {
    tier: 'a',
    game: 43,
    round: 1,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 0, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    lines: [
      'Veja a montagem inicial. Livre no mês · R$ 200.',
      'Lazer · R$ 150. Livre no mês · R$ 150.',
      'Lazer · R$ 200. Livre no mês · R$ 100.',
      'Voltei um passo. Lazer · R$ 150. Livre no mês · R$ 150. Agora é a sua vez.',
    ],
  },
  {
    tier: 'a',
    game: 48,
    round: 1,
    old: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    lines: [
      'Veja a montagem inicial. Retorno · -0,25%.',
      'Queda · 10%. Retorno · -5,5%.',
      'Alta · 10%. Retorno · -1%.',
      'Voltei um passo. Alta · 5%. Retorno · -5,5%. Agora é a sua vez.',
    ],
  },
]

// O estado da mesa a cada passo (as mesmas ações do player), para conferir e mostrar no registro.
function states(m: Round, t: Tier) {
  let s = [
    ...(m.kind === 'link'
      ? [-1]
      : t !== 'b' && m.training?.init && m.kind !== 'review'
        ? m.training.init
        : m.init),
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

const labs = new Map(LABS.map((l) => [`${l.tier} ${l.game} ${l.round}`, l]))
let treino = 0
for (const t of ['b', 'i', 'a'] as Tier[])
  for (const [g, game] of scenes[t].entries())
    for (const [r, m] of game.rounds.entries()) {
      const acc = accepted[t][g]?.[r] ?? []
      if (m.kind === 'link') {
        // Uma ficha que não é a do primeiro bilhete, só para mostrar o gesto.
        const k = ((acc[0]?.[0] ?? 0) + 1) % (m.rows?.length ?? 3)
        const label = m.rows?.[k]?.[1]
        set(
          t,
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
          t,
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
        // No básico a primeira fala lê a primeira linha da mesa; no intermediário e no avançado o exemplo
        // roda num treino com as linhas da rodada trocadas, e a fala só anuncia o teste.
        const first =
          t === 'b'
            ? `Observe a primeira situação. ${m.visual.rows?.[0]}`
            : 'Vou testar uma ficha no primeiro caso.'
        if (t !== 'b' && m.training)
          // O treino repetia a rodada com as linhas trocadas: o gesto passa a ser mostrado na própria mesa,
          // numa linha só, sem decidir nada.
          set(
            t,
            g,
            r,
            m,
            'training',
            {
              q: 'Exemplo · o gesto de colocar e trocar uma ficha na primeira linha.',
              init: [-1, -1],
            },
            'fichas',
          )
        set(
          t,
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
          t,
          g,
          r,
          m,
          'lines',
          [
            first,
            `Coloquei a ficha ${cards[0]?.[1]} na primeira linha. Agora vou trocar pela outra.`,
            `Agora está a ficha ${cards[1]?.[1]}. Para trocar, toque na outra ficha.`,
            `Voltei à ficha ${cards[0]?.[1]} só para mostrar o gesto. Agora decida você as duas linhas.`,
          ],
          'fichas',
        )
      }
      if (m.kind === 'review') {
        const tr = TREINOS[treino++ % TREINOS.length] as (typeof TREINOS)[number]
        set(
          t,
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
          t,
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
        set(t, g, r, m, 'lines', reviewLines(tr.q), 'relatório')
      }
      if (m.kind === 'lab') {
        const fix = labs.get(`${t} ${g + 1} ${r + 1}`)
        // As falas dos laboratórios passaram ao registro deles (jogos_laboratorios_20261222.ts), com o
        // dinheiro na escala do Visionário; aqui só o caminho do exemplo.
        if (fix) {
          if (!same(m.example, fix.old) && !same(m.example, fix.example))
            throw new Error(`${t} #${g + 1} R${r + 1}: exemplo fora do esperado`)
          set(t, g, r, m, 'example', fix.example, 'laboratório')
          const controls = m.visual.controls ?? []
          log.push(
            `   mesa: ${states(m, t)
              .map((s) => s.map((x, i) => controls[i]?.labels[x] ?? x).join(' / '))
              .join(' → ')}`,
          )
        } else if (!/vez/.test(m.lines[3] ?? ''))
          throw new Error(`${t} #${g + 1} R${r + 1}: o laboratório não devolve a vez`)
        else count[`${t} laboratório`] = (count[`${t} laboratório`] ?? 0) + 1
      }
      for (const s of states(m, t))
        if (m.kind !== 'review' && acc.some((a) => same(a, s)))
          throw new Error(`${t} #${g + 1} R${r + 1}: o exemplo passa pela resposta (${s})`)
    }

const biome = `${root}node_modules/@biomejs/biome/bin/biome`
const written: string[] = []
for (const t of ['b', 'i', 'a'] as Tier[]) {
  const path = `${dir + names[t][0]}.json`
  const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(scenes[t], null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (out.exitCode) throw new Error(out.stderr.toString())
  if (out.stdout.toString() !== readFileSync(path, 'utf8')) {
    written.push(names[t][0])
    if (!dry) writeFileSync(path, out.stdout.toString())
  }
}
if (import.meta.main) {
  console.log(log.join('\n'))
  console.log('\nExemplos por nível e tipo:', JSON.stringify(count))
  console.log(
    `${written.length} arquivo(s) ${dry ? 'a mudar (simulação)' : 'gravado(s)'}: ${written.join(', ')}`,
  )
}
