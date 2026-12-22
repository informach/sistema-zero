// Registro da revisão de 22/12/2026 do "Ver exemplo" dos jogos de finanças do Inventor e do Construtor
// (board.js do member-shell, que os dois cursos dividem). Antes, o exemplo rodava sobre a mesa da própria
// rodada e, em muitas rodadas, passava pela combinação aceita: ver o exemplo resolvia o exercício.
//
// Regra: o exemplo ensina o gesto e o procedimento, nunca a resposta. Nenhum passo deixa a mesa numa
// combinação aceita, nem de passagem (packages/core/tests/activity-games-exemplos-financas.test.ts confere
// tudo contra os gabaritos). Três formas, escolhidas pelo tipo de rodada:
// 1. Caso próprio, do mesmo tipo e com outros números ou outra situação, quando a mesa não deixa mostrar o
//    gesto sem passar pela resposta: bilhetes, bases dos juros, planos e prazo, menor saldo e, no básico
//    do Construtor, partes e recibos. Ficam em packages/core/src/activity-games/exemplos-financas.ts e o
//    board.js troca a mesa só durante o exemplo; este script não mexe nessas rodadas.
// 2. Gesto sem decisão, igual em todas as rodadas do tipo: marcar e desmarcar uma frase (relatório),
//    percorrer as opções do primeiro quadro (quadros e linhas), abrir as duas pistas e parar antes da
//    escolha (pistas, cenários, regras e finais), aplicar só a primeira mudança (desconto), vender e
//    desfazer a venda (troca), marcar e desmarcar uma parte ou um recibo.
// 3. Nas rodadas em que o controle é um número só (teste, laboratório, livros), um caminho que não passa
//    pela resposta, com as falas refeitas pelos valores que a mesa mostra.
// O exemplo pode ter menos de três passos: o board.js conta os passos pelo exemplo, e cada rodada (ou o
// tipo, nas demonstrações) tem uma fala a mais que os passos.
//
// Idempotente: aplica o estado final. Uso, na raiz:
//   bun docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/exemplos_20261222.ts [--dry]
// Depois, regere os jogos com os dois gerar-jogos.ts (Inventor e Construtor) e rode o teste acima.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../../', import.meta.url))
const dir = root + 'packages/core/src/activity-games/'
const dry = process.argv.includes('--dry')
type Step = (string | number)[]
type Round = {
  kind: string
  bounds: number[][]
  example: Step[]
  lines?: string[]
  demoInit?: number[]
  visual: Record<string, unknown>
}
type Game = { rounds: Round[] }
type Change = { example: Step[]; lines?: string[] | null; demoInit?: number[] }

const flip = (i: number): Step => ['flip', i]
const set = (i: number, v: number): Step => ['set', i, v]
const see = (i: number): Step => ['see', i]
const inc = (i: number, v: number): Step => ['inc', i, v]

// Falas por tipo e coleção (uma por passo e a última devolve a vez).
const REVIEW: Record<string, string[]> = {
  'inventor-cenas': [
    'Vou marcar uma evidência.',
    'A marca entrou. Vou tocar de novo para retirar.',
    'A marca saiu. Agora vou marcar outra frase.',
    'Uma marca sozinha não basta. Na sua vez, marque as que o caso sustenta.',
  ],
  'inventor-intermediario-cenas': [
    'Vou marcar a primeira frase.',
    'Ela entrou no relatório. Vou tocar de novo para retirar.',
    'Agora vou marcar a segunda frase.',
    'Antes de conferir, procure as frases sustentadas pelo caso.',
  ],
  'inventor-avancado-cenas': [
    'Vou testar uma conclusão. Veja a letra que vai entrar no relatório.',
    'Entrou. Para revisar, toco nela de novo e ela sai.',
    'Agora vou marcar outra conclusão.',
    'Uma marca sozinha não basta. Na sua vez, confirme as conclusões usando os dados do caso.',
  ],
  'construtor-avancado-cenas': [
    'Vamos montar um relatório com frases do caso.',
    'O primeiro toque incluiu uma frase. Outro toque retira.',
    'A frase saiu. Agora vou incluir outra.',
    'Na sua vez, escolha as frases que fazem sentido.',
  ],
}
const COMPARE: Record<string, string[]> = {
  inventor: [
    'Vou testar uma opção no primeiro quadro.',
    'Posso trocar. Vou marcar outra no mesmo quadro.',
    'E a terceira. Só vale a que estiver marcada quando você conferir.',
    'O segundo quadro continua vazio. Faça as contas e escolha nos dois quadros.',
  ],
  'construtor-avancado-cenas': [
    'Vou testar um valor no primeiro quadro.',
    'A barra mostra o valor escolhido. Vou trocar por outro.',
    'E pelo terceiro. A barra acompanha a escolha.',
    'O outro quadro continua vazio. Agora teste seus próprios cálculos.',
  ],
}
const PAIR: Record<string, string[]> = {
  inventor: [
    'Vou testar uma opção no primeiro quadro.',
    'Posso mudar de ideia. Vou marcar a outra.',
    'O segundo quadro continua vazio. Confira as pistas e escolha nos dois.',
  ],
  'construtor-avancado-cenas': [
    'Veja os dois cartões e a primeira linha.',
    'Marquei uma opção na primeira linha. Posso trocar.',
    'Troquei a escolha. Cada linha tem seu próprio pedido: decida as duas.',
  ],
}
const INSPECT = [
  'Abra a primeira pista.',
  'Abra a segunda para comparar.',
  'As duas pistas estão abertas. Compare e marque a sua escolha.',
]
const FRACTION = [
  'Marque uma parte.',
  'Toque de novo para desmarcar.',
  'Agora marque outra parte.',
  'Observe quanto ficou marcado.',
]
const LEDGER = [
  'Marque um recibo.',
  'Toque de novo para retirar.',
  'Agora marque outro movimento.',
  'Veja como cada recibo muda a conta.',
]
const LEDGER_INTERMEDIARIO = [
  'Vou marcar o primeiro valor. Observe a soma.',
  'Vou tocar de novo para retirar o valor.',
  'Agora vou marcar o segundo valor.',
  'Só o segundo valor ficou na conta. Veja o sinal dele.',
]
const discountLines = (first: string, reverse: boolean) => [
  first,
  reverse
    ? 'O preço caiu. Agora escolha sobre qual preço calcular o aumento.'
    : 'O preço subiu. Agora escolha sobre qual preço calcular o desconto.',
]
const POWER = [
  'Acrescente um livro.',
  'Retire o livro e veja o total voltar.',
  'Acrescente um livro de novo.',
  'Confira quanto ainda pode gastar.',
]
const TRADE_UMA = [
  'Toque na banca para vender a pipa.',
  'O dinheiro entrou na carteira. Veja como desfazer a venda.',
  'A pipa voltou. Venda de novo.',
  'O que falta para Lia ficar com a bola?',
]
const TRADE_DUAS = [
  'Toque numa proposta para vender a pipa.',
  'O dinheiro entrou na carteira. Veja como desfazer a venda.',
  'Agora teste a outra proposta.',
  'Compare a carteira nas duas vendas com o preço da bola.',
]

// Rodadas com controle numérico: caminho e falas próprios (jogo, rodada).
const PROPRIAS: Record<string, Record<string, Change>> = {
  'inventor-intermediario-cenas': {
    '42.1': {
      example: [inc(0, 1), inc(0, -1), inc(0, 1)],
      lines: [
        'Começamos com dois saldos iguais. Vou avançar um mês.',
        'Cada saldo ganhou R$ 10. Vou voltar ao começo.',
        'Os saldos voltaram a R$ 1.000. Vou avançar um mês de novo.',
        'No primeiro mês, os saldos são iguais. Avance e descubra quando começam a se separar.',
      ],
    },
    '43.1': {
      example: [inc(0, 1), inc(0, -1), inc(0, 1)],
      lines: [
        'O saldo e a cesta começam em R$ 100. Vou avançar um mês.',
        'O saldo foi a R$ 101 e a cesta a R$ 100,50. Vou voltar ao começo.',
        'De volta ao mês 0. Vou avançar um mês de novo.',
        'Compare o saldo e a cesta sempre no mesmo mês.',
      ],
    },
    '45.1': {
      example: [inc(0, 1), inc(0, -1), inc(0, 1)],
      lines: [
        'Vou incluir um pacote de 750 g.',
        'Após a perda, sobraram 675 g úteis. Vou retirar o pacote.',
        'Sem pacote, não há massa útil. Vou incluir um de novo.',
        'O frete continua em R$ 4, mesmo quando muda a quantidade.',
      ],
    },
    '46.2': {
      example: [inc(0, 1), inc(0, -1), inc(0, 1)],
      lines: [
        'Vou subir o preço de venda em R$ 50.',
        'A venda por R$ 850 ainda dá perda. Vou voltar ao preço inicial.',
        'Com a venda por R$ 800, a perda é maior. Vou subir R$ 50 de novo.',
        'Observe o sinal do retorno quando a venda fica abaixo do que foi pago.',
      ],
    },
  },
  'inventor-avancado-cenas': {
    '3.1': {
      example: [set(0, 2), set(1, 1), set(1, 0)],
      lines: [
        'Observe o ponto de partida. Sobram R$ 40.',
        'Oferta · Kit + estojo · R$ 44. Faltam R$ 4.',
        'Estojo avulso · Sim · R$ 12. Faltam R$ 16.',
        'Retirei o estojo avulso. Veja quanto ainda falta para Lu.',
      ],
    },
    '4.2': {
      demoInit: [4],
      example: [inc(0, -1), inc(0, 1), inc(0, -1)],
      lines: [
        'No exemplo, o desconto começa em R$ 20. Sobram R$ 15.',
        'Desconto · R$ 15. Sobram R$ 10.',
        'Desconto · R$ 20. Sobram R$ 15.',
        'Voltei um passo. Confira o saldo disponível sem mexer na reserva.',
      ],
    },
    '5.1': {
      example: [inc(1, 1), inc(1, 1), inc(1, -1)],
      lines: [
        'Observe o ponto de partida. R$ 0 · 0 un..',
        'Pares · 1. R$ 69 · 2 un..',
        'Pares · 2. R$ 138 · 4 un..',
        'Desfiz a inclusão de um par. Quantas canecas ainda têm uso?',
      ],
    },
    '11.2': {
      example: [set(0, 1), set(0, 3), set(0, 1)],
      lines: [
        'Observe o ponto de partida. No fim · R$ 95.',
        'Escolha · À vista. No fim · R$ 10.',
        'Escolha · Adiar. No fim · R$ 95.',
        'Voltei ao pagamento à vista. Confira a despesa de amanhã.',
      ],
    },
    '40.1': {
      example: [inc(0, 1), inc(0, -1), inc(0, 1)],
      lines: [
        'Observe o ponto de partida. Na janela · R$ 900 mil.',
        'Novo pagamento · R$ 50 mil. Na janela · R$ 950 mil.',
        'Novo pagamento · R$ 0. Na janela · R$ 900 mil.',
        'Voltei a R$ 50 mil. Observe o espaço que ainda fica livre.',
      ],
    },
  },
  'construtor-intermediario-cenas': {
    '1.2': { example: [set(0, 1), set(0, 0), set(0, 2)], lines: TRADE_DUAS },
    '1.3': { example: [set(0, 1), set(0, 0), set(0, 2)], lines: TRADE_DUAS },
    '12.1': { example: [inc(0, 1), inc(0, -1), inc(0, 1)], lines: POWER },
  },
  'construtor-avancado-cenas': {
    '12.1': { example: [inc(0, 1), inc(0, -1), inc(0, 1)], lines: POWER },
  },
}

// A mudança de cada rodada (undefined = fica como está).
function plan(file: string, key: string, m: Round): Change | undefined {
  const own = PROPRIAS[file]?.[key]
  if (own) return own
  const inventor = file.startsWith('inventor')
  const kindLevel = (lines: string[]) => (m.lines ? lines : undefined)
  switch (m.kind) {
    case 'review':
      return { example: [flip(0), flip(0), flip(1)], lines: REVIEW[file] }
    case 'compare':
      if (m.bounds.some(([, hi]) => hi !== 2))
        throw new Error(file + ' ' + key + ': quadro sem três')
      return {
        example: [set(0, 0), set(0, 1), set(0, 2)],
        lines: inventor ? COMPARE.inventor : COMPARE[file],
      }
    case 'pair':
      return {
        example: [set(0, 0), set(0, 1)],
        lines:
          file === 'inventor-avancado-cenas'
            ? [
                m.lines?.[0] ?? '',
                'Marquei uma possibilidade. Vou trocar pela outra.',
                'A segunda linha continua vazia. Confira as pistas para decidir cada linha por conta própria.',
              ]
            : inventor
              ? PAIR.inventor
              : PAIR[file],
      }
    case 'inspect':
    case 'maturity':
      return { example: [see(1), see(2)], lines: kindLevel(INSPECT) }
    case 'plans':
    case 'result':
      return file === 'construtor-cenas' ? { example: [see(1), see(2)] } : undefined
    case 'discount':
      return {
        example: [set(0, 1)],
        lines: m.lines ? discountLines(m.lines[0] ?? '', Boolean(m.visual.reverse)) : undefined,
      }
    case 'trade':
      return m.bounds[0]?.[1] === 2
        ? {
            example: [set(0, 1), set(0, 0), set(0, 2)],
            lines: inventor
              ? [
                  'Há R$ 1 na carteira. Vou testar uma das propostas.',
                  'Veja a carteira. Vou desfazer a venda.',
                  'Agora vou testar a outra proposta.',
                  'Compare a carteira nas duas vendas com o preço da bola.',
                ]
              : TRADE_DUAS,
          }
        : {
            example: [set(0, 1), set(0, 0), set(0, 1)],
            lines: inventor
              ? [
                  'Leo não quer a pipa. Vou vendê-la na banca.',
                  'Entraram R$ 6 na carteira. Vou desfazer a venda.',
                  'A pipa voltou para Lia. Vou vender de novo.',
                  'O dinheiro da venda está na carteira. O que falta para Lia ficar com a bola?',
                ]
              : undefined,
          }
    case 'fraction':
      return file === 'construtor-cenas' || file === 'construtor-avancado-cenas'
        ? undefined
        : { example: [flip(0), flip(0), flip(1)], lines: kindLevel(FRACTION) }
    case 'ledger':
      return [
        'inventor-cenas',
        'inventor-intermediario-cenas',
        'construtor-avancado-cenas',
      ].includes(file)
        ? {
            example: [flip(0), flip(0), flip(1)],
            lines: m.lines ? LEDGER_INTERMEDIARIO : undefined,
          }
        : undefined
  }
  return undefined
}

// As demonstrações por tipo (rodadas sem falas próprias).
const DEMOS: Record<string, Record<string, string[]>> = {
  'inventor-demonstracoes': {
    inspect: INSPECT,
    fraction: FRACTION,
    ledger: LEDGER,
    discount: discountLines('Aplique o aumento primeiro.', false),
  },
  'construtor-intermediario-demonstracoes': {
    inspect: INSPECT,
    maturity: [
      'Veja os valores no primeiro cenário.',
      'Abra o segundo cenário.',
      'Compare os dois valores de cada coluna e marque o título.',
    ],
    fraction: FRACTION,
    discount: discountLines('Aplique o aumento primeiro.', false),
    trade: TRADE_UMA,
  },
  'construtor-avancado-demonstracoes': {
    inspect: INSPECT,
    ledger: LEDGER,
    discount: discountLines('Aplique o aumento primeiro.', false),
  },
  'construtor-demonstracoes': {
    plans: [
      'Abra a primeira regra.',
      'Agora abra a segunda regra.',
      'Compare a liberação de cada regra com o dia do pagamento antes de escolher.',
    ],
    result: [
      'Abra o primeiro final.',
      'Agora abra o segundo.',
      'Use + ou − para anotar o resultado. O sinal de menos mostra uma perda.',
    ],
  },
}

// Troca no texto (o formato do arquivo fica), confere pelo JSON e formata com o Biome.
const biome = root + 'node_modules/@biomejs/biome/bin/biome'
function format(path: string, text: string) {
  const out = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(text),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (out.exitCode) throw new Error(out.stderr.toString())
  return out.stdout.toString()
}
// Os objetos com a chave "example" (as rodadas), na ordem do texto, com o lugar de cada chave direta.
type Entry = { key: number; end: number }
function roundsInText(text: string) {
  const found: Map<string, Entry>[] = []
  const stack: { keys: Map<string, Entry>; pending?: { name: string; key: number } }[] = []
  let i = 0
  const close = (end: number) => {
    const top = stack.at(-1)
    if (top?.pending) {
      top.keys.set(top.pending.name, { key: top.pending.key, end })
      top.pending = undefined
    }
  }
  while (i < text.length) {
    const c = text[i]
    if (c === '"') {
      const from = i
      i++
      while (text[i] !== '"') i += text[i] === '\\' ? 2 : 1
      i++
      const top = stack.at(-1)
      // Uma string seguida de dois-pontos é chave do objeto de cima.
      if (top && !top.pending && /^\s*:/.test(text.slice(i, i + 4)))
        top.pending = { name: JSON.parse(text.slice(from, i)), key: from }
      else close(i)
      continue
    }
    if (c === '{' || c === '[') stack.push({ keys: new Map() })
    else if (c === '}' || c === ']') {
      const done = stack.pop()
      if (c === '}' && done?.keys.has('example')) found.push(done.keys)
      close(i + 1)
    } else if (/[-0-9tfn]/.test(c ?? '') && stack.at(-1)?.pending) {
      let j = i
      while (/[-+.0-9eEtruefalsn]/.test(text[j] ?? '')) j++
      close(j)
      i = j
      continue
    }
    i++
  }
  return found
}
let total = 0
for (const file of [
  'inventor-cenas',
  'inventor-intermediario-cenas',
  'inventor-avancado-cenas',
  'construtor-cenas',
  'construtor-intermediario-cenas',
  'construtor-avancado-cenas',
]) {
  const path = dir + file + '.json'
  let text = readFileSync(path, 'utf8')
  const games: Game[] = JSON.parse(text)
  const expected: Game[] = JSON.parse(text)
  const spots = roundsInText(text)
  const rounds = games.flatMap((g, gi) =>
    g.rounds.map((m, ri) => ({ m, key: gi + 1 + '.' + (ri + 1) })),
  )
  if (spots.length !== rounds.length) throw new Error(file + ': rodadas fora da ordem')
  const edits: { from: number; to: number; text: string }[] = []
  const entry = (from: number, to: number) => {
    // Tira a chave com o espaço antes dela e a vírgula que a separa da seguinte.
    let start = from
    while (/\s/.test(text[start - 1] ?? '')) start--
    const comma = text.slice(to).match(/^\s*,/)?.[0].length ?? 0
    edits.push({ from: start, to: to + comma, text: '' })
  }
  rounds.forEach(({ m, key }, k) => {
    const change = plan(file, key, m)
    if (!change) return
    const [gi = 0, ri = 0] = key.split('.').map((x) => Number(x) - 1)
    const target = expected[gi]?.rounds[ri]
    const keys = spots[k]
    const example = keys?.get('example')
    if (!target || !keys || !example) throw new Error(key)
    target.example = change.example
    if (change.lines === null) delete target.lines
    else if (change.lines) target.lines = change.lines
    if (change.demoInit) target.demoInit = change.demoInit
    let replacement = '"example": ' + JSON.stringify(change.example)
    // As falas trocam no lugar delas; quando a rodada não tinha, entram depois do exemplo.
    const lines = keys.get('lines')
    if (change.lines === null && lines) entry(lines.key, lines.end)
    else if (change.lines && lines)
      edits.push({
        from: lines.key,
        to: lines.end,
        text: '"lines": ' + JSON.stringify(change.lines),
      })
    else if (change.lines) replacement += ', "lines": ' + JSON.stringify(change.lines)
    const demoInit = keys.get('demoInit')
    if (change.demoInit) {
      if (demoInit) entry(demoInit.key, demoInit.end)
      replacement += ', "demoInit": ' + JSON.stringify(change.demoInit)
    }
    edits.push({ from: example.key, to: example.end, text: replacement })
    total++
  })
  for (const e of edits.sort((a, b) => b.from - a.from))
    text = text.slice(0, e.from) + e.text + text.slice(e.to)
  text = format(path, text.replace(/,(\s*[}\]])/g, '$1'))
  // Confere campo a campo (as falas novas entram depois do exemplo, fora da ordem do objeto).
  const written = JSON.parse(text) as Game[]
  for (const [gi, g] of written.entries())
    for (const [ri, m] of g.rounds.entries()) {
      const a = m as unknown as Record<string, unknown>
      const b = expected[gi]?.rounds[ri] as unknown as Record<string, unknown>
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
        if (JSON.stringify(a[k]) !== JSON.stringify(b[k]))
          throw new Error(`${file} ${gi + 1}.${ri + 1} ${k}: troca fora do lugar`)
    }
  if (!dry) writeFileSync(path, text)
}
for (const [file, kinds] of Object.entries(DEMOS)) {
  const path = dir + file + '.json'
  const demos = JSON.parse(readFileSync(path, 'utf8')) as Record<string, string[]>
  for (const [kind, lines] of Object.entries(kinds)) {
    if (!demos[kind]) throw new Error(file + ': sem ' + kind)
    demos[kind] = lines
  }
  if (!dry) writeFileSync(path, format(path, JSON.stringify(demos)))
}
console.log(total, 'rodadas com exemplo revisto', dry ? '(simulação)' : '')
