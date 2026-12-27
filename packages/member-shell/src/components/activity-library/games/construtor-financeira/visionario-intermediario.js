import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { M, mil, num, pct } from './arquiteto-intermediario-calculos'
import { nomeDoDiario, tituloDoDiario } from './edicoes'
import { chaveDoRegistro } from './guardado'
import { EXPERIMENTOS_VI, GRAFICOS_VI, OUTROS_TESTES_VI } from './visionario-intermediario-casos'
import defaultPractice from './visionario-pratica.json'
export const stylesVI = `.endActions{display:grid;grid-template-columns:1fr 1fr;gap:9px}#play .endActions button{font-size:15px;padding:7px;min-height:45px;width:100%;margin:0}#work .goods .goodsRemove{padding:0;background:none;border:0;box-shadow:none;min-width:0;min-height:0}#work .goods .goodsRemove:hover{transform:translateY(-3px)}
#library.vision .viWarn{background:#fff0d6!important;color:#8a3300!important}
#previewNote{overflow-wrap:anywhere}
#previewNote:empty{display:none}
#library.vision .related{line-height:1.35}
#library.vision .vTest .vTip{flex:1}
#library.vision #vSaved button{margin:4px}
#vLedger>div:last-child{border-top:1px dashed var(--edge);font-size:18px;color:var(--dark)}
#play .side .endActions:has([data-do=other]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
#play .side .endActions:has([data-do=other]) button{white-space:normal}
#library .wordActions:has([data-do=memoVI]){grid-template-columns:1.25fr 1fr 1fr}
#library .wordActions:has([data-do=memoVI]) button{white-space:normal;padding-inline:5px}
#library .trialKeys:has([data-do=readTestVI]){display:grid;grid-template-columns:44px 1fr 1fr 1fr;gap:8px}
#library .trialKeys:has([data-do=readTestVI]) button{min-width:0;padding-inline:4px;white-space:normal}
#library .trialKeys [data-do=readTestVI] svg{width:21px;height:21px}
@media(max-width:740px){
 #play[data-state=why] .evidenceFile{gap:5px;padding:9px}
 #play[data-state=why] .evidenceFile>div{gap:7px}
 #play[data-state=why] .evidenceFile p{margin:3px 0}
 #play[data-state=why] .evidenceFile img.pic{height:36px;width:36px}
 #play[data-state=why] .evidenceFile strong{font-size:16px}
 #play[data-state=why] .side .meta{display:none}
 #play[data-state=why] #inside{gap:9px}
 #play[data-state=why] .choices button{min-height:45px}
 #library .trialKeys:has([data-do=readTestVI]){grid-template-columns:1fr 1fr}
 #library .trialKeys [data-do=readTestVI]::after{content:'Ouvir'}
}
#library .trialKeys:has([data-do=readTestVI]){grid-template-columns:1.17fr 44px 1fr 1fr}
#library .trialKeys:has([data-do=readTestVI]) button{font-size:15px}
#library .trialKeys [data-do=readTestVI] svg{flex-shrink:0}
#library.vision .vGrid .vSheet{justify-content:space-between}
@media(max-width:740px){#library .trialKeys:has([data-do=readTestVI]){grid-template-columns:1fr 1fr}}
#play .deltaDemo{display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap;border:1px solid var(--edge);background:var(--paper);border-radius:13px;padding:6px 9px;color:#20325c;font-size:16px;font-weight:800}
#play .deltaDemo small{font-size:14px;color:var(--dark);margin-right:auto}
#play .deltaDemo b{color:#05644d;background:#dff7ed;border-radius:8px;padding:4px 7px}
#play .deltaDemo svg{width:18px;height:18px}
#play .choices .revisit,#play .pairlist button.revisit{background:#fff0d5;color:#7e3300;border-color:#b64900;box-shadow:0 3px #ae5714}
#library .notefilter,#library .fairBottom,#library .lossAdjust,#library #viCompare>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
#library .fairBottom small{flex:1}
#library .foundRow span{min-width:0;overflow-wrap:anywhere}
#library .foundRow svg{width:24px;height:24px}
#library .lossAdjust{flex:1;min-width:0}
#library .lossAdjust button{min-width:44px;min-height:44px;padding:8px}
#library .lossAdjust input{min-width:0}
#library .lossAdjust svg{width:20px;height:20px}
#lossLabel{display:none}
#library .vTest .lossV{margin-top:-3px}
#library .vTest small[id^=req]{font-size:14px}
#library .vTest small[id^=stocks]{font-weight:900}
#library #viCompare{border-radius:12px;padding:10px;background:white;display:grid;gap:6px}
#library #viCompare:empty{display:none}
#viCompare span{flex:0 0 100px;text-align:left;font-size:14px;color:#193663;font-weight:850}
#viCompare i{flex:1;background:#e9effa;border-radius:8px;display:block;overflow:hidden}
#viCompare i b{height:10px;background:#2259dc;display:block;border-radius:8px}
#viCompare div+div i b{background:#087b60}
#viCompare strong{min-width:93px;font-size:15px;text-align:right}
#library #viCompare small{font-size:14px}
#library .trial:has(#viCompare){gap:9px;padding:12px}
#library .trial:has(#viCompare) p{font-size:15px;line-height:1.33;margin:0}
#library .trial:has(#viCompare) section>div{padding:7px}
#library .trial:has(#viCompare) section b{font-size:19px}
#library .trial:has(#viCompare) section span{font-size:16px}
#library.vision .vTest .vTip{padding:8px 10px}
#library.vision.project .vTest{padding:13px}
#library.vision .fairBottom button{font-size:14px}
@media(min-width:741px) and (max-height:800px){
 #library.vision.project[open]{padding:16px;gap:10px}
 #library.vision.project .vTest{gap:6px}
 #library.vision.project .vTip{font-size:15px}
}
@media(max-width:740px){
 #library .lossAdjust{grid-column:1/-1;grid-row:2}
 #lossLabel{display:block;grid-column:1/-1;text-align:center;color:#173878;font-size:16px}
 #library .lossRow output{grid-row:1;grid-column:2}
 #library.vision .fairBottom{flex-wrap:wrap}
 #library .fairBottom small{flex:1 1 100%}
 #library .notefilter button{font-size:14px;padding:6px}
 #library #viCompare>div{gap:5px}
 #viCompare span{flex:0 0 78px;font-size:13px}
 #viCompare strong{min-width:72px;font-size:13px}
 #play .deltaDemo{font-size:14px;padding:4px 6px}
 #play .deltaDemo small{font-size:13px}
 #library.vision .lossRow{position:sticky;top:57px;z-index:5;box-shadow:0 3px 0 #ccddf8}
}
@media(max-width:355px),(max-height:600px){#library.vision .lossRow{position:static}}
@media(prefers-reduced-motion:no-preference){#play .deltaDemo b,#viCompare i b{animation:viGrow .24s ease-out;transform-origin:left center}}
@keyframes viGrow{from{transform:scaleX(.7);opacity:.45}to{transform:scaleX(1);opacity:1}}
#library #previewNote p{white-space:pre-wrap}
#library .otherNote,#library #previewNote:not(:empty){border:1px solid var(--edge);background:var(--paper);border-radius:12px;padding:10px;overflow-wrap:anywhere;font-size:15px}
#library .otherNote summary,#library #previewNote summary{cursor:pointer;font-weight:950;color:var(--dark);min-height:26px}
#library .otherNote[open] summary,#library #previewNote[open] summary{margin-bottom:9px}
#library .planVI{display:flex;gap:9px;margin-top:auto}
#library .planVI button{flex:1;min-width:0;padding:6px 3px;font-size:15px}
#library .planVI button+button{background:var(--paper);color:var(--dark);border-color:var(--edge)}
#library .trial{grid-template-columns:minmax(0,1fr)}
#library .trial section{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}
#library .trial section>div{overflow-wrap:anywhere;grid-template-columns:minmax(0,1fr)}
@media(max-width:500px){
#library .trial:has(#viCompare) section b{font-size:15px}
#library .trial:has(#viCompare) section span{font-size:14px}
#library .trial:has(#viCompare) section>div{padding:7px 3px}
#library .trial output{font-size:15px;overflow-wrap:anywhere}
#library .trial .adjust{grid-template-columns:44px minmax(0,1fr) 44px}
#library .trial:has(#viCompare){padding:7px}
#library .trial input[type=range]{min-width:0}
#library.vision.project .vHead{top:-12px}
#library.vision.project .lossRow{top:60px}
}
@media(max-width:740px){#play .demoBox .deltaDemo{min-height:32px}#play .demoBox .demoKeys{gap:5px}}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
 #play[data-state=win] #inside{gap:10px;padding:12px}
 #play[data-state=win] .side{gap:9px}
 #play[data-state=win] .controlA,#play[data-state=demo] #inside:has(.controlsA) .controlA{padding:9px 14px}
 #play[data-state=win] .controlA .headline .pic{height:44px}
 #play[data-state=demo] #inside:has(.controlsA) .controlA .headline .pic{height:44px}
 #play[data-state=demo] #inside .demoBox{gap:8px;padding:10px}
}
`
export function calcV([q, p, d], lost = 0) {
  const unit = q >= 60 ? 4.5 : 6,
    cost = 60 + q * unit,
    sold = Math.min(q, d - lost),
    net = sold * p - cost,
    min = Math.ceil((100 + cost) / p)
  const issues = [
    cost > 390 ? 'A impressão excede o caixa em ' + M(cost - 390) + '.' : '',
    p > 10 ? 'Reduza o preço em pelo menos ' + M(p - 10) + '.' : '',
    net < 100 ? 'Faltam ' + M(100 - net) + ' para a meta.' : '',
  ].filter(Boolean)
  return {
    unit,
    cost,
    sold,
    net,
    min,
    issues,
    revenue: sold * p,
    rest: q - sold,
    missed: d - lost - sold,
  }
}
const readings = [
  'Planeje a feira. Mude a tiragem, o preço e a procura. Confira quanto é preciso pagar antes de vender. Guarde duas propostas diferentes.',
  'Compare as propostas. Simule uma queda na procura. Confira a sobra de livros, a margem e o resultado de cada plano.',
  'Escolha uma proposta. Defenda sua decisão com um número e explique quando mudaria de plano. O texto fica no seu navegador.',
  'A partir de sessenta exemplares, o desconto vale para todo o pedido. O custo de preparação é cobrado uma vez.',
  'Use os dados do caso. Mude apenas uma condição e registre o resultado para comparar.',
  'Explique qual dado sustenta sua escolha e o que faria você rever a decisão.',
]

const viSounds = [
  'Compare as duas propostas. Mude a procura uma pessoa por vez. Descubra quando cada proposta deixa de atingir a meta.',
  'Mude a condição e confira se a conclusão continua válida.',
  'Teste as duas opções de cada ficha. Registre a evidência que sustenta sua decisão.',
  'Confira a decisão, a evidência e o que faria você mudar de ideia.',
  'O que Debinha aceita',
  'Só dinheiro',
  'O jogo',
  'Como obter o livro',
  'Troca direta',
  'Vender e pagar',
  'Momento do saque',
  'Antes',
  'Depois',
  'Saldo que completa o ciclo',
  'Escolha uma alternativa antes de conferir.',
  'Retome a decisão e explique qual dado mudou a sua resposta.',
  'O que mudou neste passo?',
  'A compra exige um meio de pagamento aceito pelos dois lados.',
]

const changedTests = {
  1: [
    'O que Debinha aceita',
    ['Só dinheiro', 'O jogo'],
    0,
    String,
    'Como obter o livro',
    (a) => (a === 'O jogo' ? 'Troca direta' : 'Vender e pagar'),
    'Compare os caminhos antes de vender. Se Dedé entregar o jogo a Debinha, não poderá vendê-lo ao vizinho.',
  ],
  19: [
    'Momento do saque',
    ['Antes', 'Depois'],
    0,
    String,
    'Saldo que completa o ciclo',
    (a) => (a === 'Antes' ? M(200) : M(300)),
    'O saque é de R$ 100. Mude o momento do saque em relação ao crédito de juros e confira a base do rendimento.',
  ],
}

// `visionario`: `true` = os testes dos casos próprios do Visionário (revisão de 22/12/2026); um objeto
// `{ experimentos, outros, graficos }` = os de outra faixa com casos próprios (o intermediário do
// Realizador, realizador-intermediario-casos.js), sem cair nos testes antigos.
/** @typedef {boolean | typeof import('./realizador-intermediario-casos').CASOS_DO_REALIZADOR} SelecaoDeCasos */
/** @param {SelecaoDeCasos} [visionario] */
export function experimentVI(n, experiments, other, visionario = false) {
  if (visionario && typeof visionario === 'object')
    return (other && visionario.outros[n]) || visionario.experimentos[n]
  if (visionario) {
    const proprio = (other && OUTROS_TESTES_VI[n]) || EXPERIMENTOS_VI[n]
    if (proprio) return proprio
  }
  if (other) return changedTests[n] || experiments[n]
  return (
    {
      10: [
        'Saque no fim do mês 1',
        [0, 5, 10, 15, 20],
        0,
        M,
        'Saldo ao fim do mês 2',
        (v) => M((220 - v) * 1.1),
        'Retire o saque dos R$ 220. Multiplique o que restou por 1,10.',
      ],
      23: [
        'Repasse',
        [0, 2, 4, 6, 8, 10],
        4,
        M,
        'Resultado bruto e retorno',
        (v) => M(56 + v - 60) + ' · ' + pct(((56 + v - 60) / 60) * 100),
        'Some o repasse aos R$ 56 da venda e desconte o preço de compra. Compare o resultado com os R$ 60 investidos.',
      ],
      28: [
        'Montante',
        [300, 312, 324, 336, 348],
        3,
        M,
        'Juros e taxa do período',
        (v) => M(v - 300) + ' · ' + pct(((v - 300) / 300) * 100),
        'Subtraia o capital de R$ 300. Para obter a taxa, divida o ganho pelo capital. Confira a unidade pedida.',
      ],
      42: [
        'Limite global restante',
        [180, 200, 220, 240, 250, 270, 300],
        5,
        (v) => M(v) + ' mil',
        'Fora da cobertura',
        (v) => (v >= 270 ? 'R$ 0' : M(270 - v) + ' mil'),
        'Em grupos independentes, cada depósito respeita seu teto. Compare os R$ 270 mil somados com o limite global ainda livre.',
      ],
      44: [
        'Base dos juros',
        ['Inicial', 'Atualizada'],
        1,
        String,
        'Saldo em seis meses',
        (v) => M(v === 'Inicial' ? 1060 : 1000 * 1.01 ** 6),
        'R$ 1.000 a 1% ao mês, sem novos movimentos. Subtraia os saldos para comparar.',
      ],
      46: [
        'Atraso em meses',
        [0, 1, 2, 3, 4],
        0,
        num,
        'Crédito disponível',
        (v) => 'Mês ' + (8 + v),
        'A conta vence no fim do mês 9. Compare o mês de chegada com o vencimento e com a folga de um mês.',
      ],
      47: [
        'Perda por pacote',
        [0, 2, 5, 10, 15, 20],
        0,
        pct,
        'Pacotes e custo com frete',
        (v) => {
          const q = Math.ceil(2200 / (750 * (1 - v / 100)))
          return q + ' × 750 g · ' + M(q * 15 + 4)
        },
        'Desconte a perda de cada pacote. Divida 2.200 g pelo peso útil e arredonde para cima. Some R$ 4 uma vez, além dos R$ 15 por pacote.',
      ],
    }[n] || experiments[n]
  )
}
/** @param {SelecaoDeCasos} [visionario] */
export function chartVi(n, v, other, cash = 270, visionario = false) {
  const money = M
  let rows, tip
  if (visionario && typeof visionario === 'object') {
    if (other && visionario.outros[n]) return ''
    const g = visionario.graficos[n]?.(v)
    return g ? barrasVi(g.rows, g.tip, g.fmt ?? money) : ''
  }
  if (other && [1, 19].includes(n)) return ''
  if (visionario && GRAFICOS_VI[n]) {
    const g = GRAFICOS_VI[n](v)
    return barrasVi(g.rows, g.tip, g.fmt ?? money)
  }
  switch (n) {
    case 1:
      rows = [
        ['Receita', 32],
        ['Preço', v],
      ]
      tip = v > 32 ? 'Faltam ' + M(v - 32) : v === 32 ? 'Sem troco' : 'Troco de ' + M(32 - v)
      break
    case 4:
      rows = [
        ['Hoje', cash],
        ['Amanhã', cash + v],
      ]
      break
    case 5:
      rows = [
        ['Loja A', 40 + v],
        ['Loja B', 52],
      ]
      break
    case 6:
      rows = [
        ['Poupança', 95 + v],
        ['Meta', 110],
      ]
      break
    case 8:
      rows = [
        ['Início', 200],
        ['Agora', 220 - v],
      ]
      break
    case 10:
      rows = [
        ['Após saque', 220 - v],
        ['Mês 2', (220 - v) * 1.1],
      ]
      break
    case 11:
      rows = [
        ['Juros', v],
        ['Amortização', 60 - v],
      ]
      tip = 'Parcela de R$ 60'
      break
    case 12:
      rows = [
        ['Saldo', 112],
        ['Cesta', 100 + v],
      ]
      break
    case 15:
      rows = [
        ['Juros', v],
        ['Aporte', 5 - v],
      ]
      break
    case 19:
      rows = [
        ['Retirada', v],
        ['Na conta', 300 - v],
      ]
      break
    case 23:
      rows = [
        ['Compra', 60],
        ['Recebido', 56 + v],
      ]
      break
    case 25:
      rows = [
        ['Líquido', 112 - v],
        ['Cesta', 106],
      ]
      break
    case 26:
      rows = [
        ['Hoje', 242 / 1.1 ** v],
        ['Na data', 242],
      ]
      break
    case 27:
      rows = [
        ['Oferta A', 48 + 6 * v],
        ['Oferta B', 62],
      ]
      break
    case 28:
      rows = [
        ['Capital', 300],
        ['Saldo', v],
      ]
      break
    case 33:
      rows = [
        ['Educa+', Math.max(0, 60 - v)],
        ['RendA+', 240 - v],
      ]
      tip = 'Parcelas restantes'
      break
    case 40:
      rows = [
        ['Compra', 80],
        ['Recebido', 74 + v],
      ]
      break
    case 42:
      rows = [
        ['Total', 270],
        ['Coberto', typeof v === 'number' ? (v > 270 ? 270 : v) : v === 'Mesmo grupo' ? 250 : 270],
      ]
      break
    case 43:
      rows = [
        ['Aportes', (Math.ceil(100000 / v) * v) / 100],
        ['Faltava', 1000],
      ]
      tip = 'Total de ' + v + ' aportes, com arredondamento para cima'
      break
    case 44:
      rows = [
        ['Simples', 60],
        ['Compostos', 1000 * 1.01 ** 6 - 1000],
      ]
      tip = 'Juros acumulados em seis meses'
      break
    case 45:
      rows = [
        ['Saldo', 110],
        ['Preços', 100 + v],
      ]
      tip = 'Índices com base 100'
      break
    case 46:
      rows = [
        ['Crédito', 8 + v],
        ['Vencimento', 9],
      ]
      break
    case 47:
      rows = [
        ['3 pacotes', 2250 * (1 - v / 100)],
        ['Pedido', 2200],
      ]
      tip = 'Peso útil após as perdas'
      break
    case 48:
      rows = [
        ['Início', 1500],
        ['Após alta', 1200 * (1 + v / 100)],
      ]
      break
    default:
      return ''
  }
  const fmt =
    n === 33 || n === 45
      ? num
      : n === 46
        ? (x) => 'Mês ' + x
        : n === 47
          ? (x) => num(x) + ' g'
          : n === 42
            ? mil
            : money
  return barrasVi(rows, tip, fmt)
}
function barrasVi(rows, tip, fmt) {
  const top = Math.max(1, ...rows.map((row) => row[1]))
  return (
    rows
      .map(
        ([k, x]) =>
          '<div><span>' +
          k +
          '</span><i><b style="width:' +
          (x / top) * 100 +
          '%"></b></i><strong>' +
          fmt(x) +
          '</strong></div>',
      )
      .join('') + (tip ? '<small>' + tip + '</small>' : '')
  )
}

// As propostas e textos livres ficam na aba do estudante, separados das respostas avaliadas.
export function mountNotebook({
  practice = defaultPractice,
  mountStudy,
  current,
  $,
  btn,
  pic,
  ico,
  title,
  pr,
  levels,
  games,
  progress,
  count,
  host,
  open,
  silence,
  speak,
  notice,
}) {
  const DIARIO = nomeDoDiario(host)
  const TITULO_DO_DIARIO = tituloDoDiario(host)
  const adult = !!mountStudy
  const DATA = games.map((g) => [g.title, g.img, null, g.original, g.skill])
  const forecasts = games.map((g) => g.rounds[1].forecast)
  const safeKey = (k) => /^(?:[1-9]|[12]\d|3\d|4[0-8])-[012]$/.test(k)
  const same = (a, b) => a.join() === b.join()
  const range3 = [0, 1, 2]
  const storage = chaveDoRegistro(host.tier, host.projectKey)
  let localOK = !!storage
  const book = { entries: {}, done: progress.done, draft: progress.draft }
  if (storage)
    try {
      const data = JSON.parse(sessionStorage.getItem(storage) || '{}')
      book.fair = data.fair
      if (adult) {
        if (Number.isInteger(data.route) && data.route >= 0 && data.route < 4)
          book.route = data.route
        // A tentativa traz só a atividade aberta. O mapa recompõe a lista a partir do servidor.
        if (host.screen === 'attempt' && Array.isArray(data.completed))
          for (const k of data.completed)
            if (typeof k === 'string' && safeKey(k) && !k.startsWith(host.game + '-'))
              book.done[k] = 1
        book.returnGoal = data.returnGoal === true
        if (Number.isInteger(data.reviewAt)) book.reviewAt = data.reviewAt
        book.practice = Object.fromEntries(
          Object.entries(data.practice || {}).filter(
            ([k, v]) => /^(r[0-9]{1,2}|[0-9]{1,2}-[01])$/.test(k) && v && typeof v === 'object',
          ),
        )
      }
      for (const [k, e] of Object.entries(data.entries || {})) {
        if (!safeKey(k) || !e) continue
        book.entries[k] = copy(e)
      }
    } catch {
      localOK = false
    }
  function copy(e) {
    const text = (t) => (typeof t === 'string' ? t.slice(0, 700) : '')
    return {
      ...(adult
        ? {
            pairs: [0, 1].map((i) =>
              Array.isArray(e.pairs?.[i]) ? e.pairs[i].slice(-2).map(text) : [],
            ),
          }
        : {}),
      text: text(e.text),
      alternateText: text(e.alternateText),
      tests: Array.isArray(e.tests) ? e.tests.slice(-2).map(text) : [],
      audit: Array.isArray(e.audit) ? e.audit.slice(0, 4).map(Boolean) : [],
      guess: [1, 2].includes(e.guess) ? e.guess : 0,
      savedCase: text(e.savedCase),
      previousCase: text(e.previousCase),
      savedOn: e.savedOn === true,
      previousOn: e.previousOn === true,
    }
  }
  function persist() {
    if (!storage) return
    try {
      sessionStorage.setItem(
        storage,
        JSON.stringify({
          entries: book.entries,
          fair: book.fair,
          completed: adult ? Object.keys(book.done) : undefined,
          route: book.route,
          returnGoal: book.returnGoal,
          practice: book.practice,
          reviewAt: book.reviewAt,
        }),
      )
      localOK = true
    } catch {
      localOK = false
      notice('Guarde uma cópia antes de sair. Não foi possível salvar nesta aba.')
    }
  }
  function sync(k, entry) {
    book.entries[k] = copy(entry)
    persist()
  }
  const vd = $('library')
  const cleanV = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const safeV = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  function vOpen(kind, label, html) {
    silence()
    vd.className = 'vision ' + kind
    vd.setAttribute('aria-label', label)
    vd.innerHTML = html
    if (!vd.open) vd.showModal()
    vd.scrollTop = 0
    vd.querySelector('input[type=search],h2')?.focus({ preventScroll: true })
  }
  vd.addEventListener('cancel', () => (vd.className = ''))
  vd.addEventListener('close', () => {
    if (!vd.open) vd.className = ''
  })
  const xclose = () => btn('close', ico('X'), 'cross', title('Fechar'))
  function finder() {
    // O Realizador e o Visionário têm jogos próprios (25/12/2026), então cada um tem a sua lista de temas.
    const temas = adult
      ? {
          variavel: [23, 24, 38, 39, 40, 48],
          // no Realizador, os jogos 31, 37 e 42 falam de dívida e de rescisão: são finanças básicas
          fixa: [15, 16, 17, 18, 19, 20, 21, 22, 30, 32, 33, 34, 35, 36, 41],
        }
      : {
          variavel: [23, 24, 38, 39],
          fixa: [16, 17, 18, 19, 20, 21, 22, 25, 30, 32, 34, 35, 36, 41],
        }
    const macro = (i) => (temas.variavel.includes(i) ? 3 : temas.fixa.includes(i) ? 2 : 1)
    vOpen(
      'finder',
      'Buscar no percurso',
      `<div class="vHead"><div><small>MEU PERCURSO · ${Object.keys(book.done).length} DE 144 ESTRELAS</small><h2 tabindex="-1">Buscar atividades</h2></div>${xclose()}</div>
 <div class="vFilters"><input type="search" id="queryV" aria-label="Buscar tema ou número" placeholder="Ex. juros, Pix, FGC ou 43"><select id="macroV" aria-label="Filtrar por tema"><option value="0">Todos os temas</option><option value="1">Finanças básicas</option><option value="2">Renda fixa</option><option value="3">Renda variável</option></select><select id="progressV" aria-label="Progresso"><option value="0">Todo o percurso</option><option value="1">Para começar</option><option value="2">Em andamento</option><option value="3">Concluídas</option></select></div>
 <div class="notefilter"><span id="foundV" role="status"></span>${btn('notesVI', ico('BookOpen') + ' Meus registros · ' + recordKeys().length)}</div><section id="findV"></section>`,
    )
    const q = $('queryV'),
      area = $('findV')
    let list = []
    function filter() {
      const terms = cleanV(q.value.trim()),
        k = +$('macroV').value,
        z = +$('progressV').value
      list = DATA.flatMap(([name, img, , original, skill], idx) => {
        const id = idx + 1,
          done = count(id),
          active = done || range3.some((l) => book.draft[id + '-' + l])
        if ((k && macro(id) !== k) || (z && (done === 3 ? 3 : active ? 2 : 1) !== z)) return []
        const words = cleanV(
          [
            name,
            original,
            skill,
            ...games[idx].words,
            ...(study?.questions(id) ?? []),
            ...games[idx].rounds.flatMap((t) => [t.q, t.ask, ...(t.proof || [])]),
          ].join(' '),
        )
        if (
          terms &&
          (/^\d+$/.test(terms)
            ? +terms !== id
            : !terms.split(/\s+/).every((t) => words.includes(t)))
        )
          return []
        return [
          btn(
            'goV:' + id,
            pic(img) +
              '<span><strong>' +
              id +
              ' · ' +
              name +
              '</strong><small>' +
              original +
              '</small></span><b>★ ' +
              done +
              '/3</b>',
            'foundRow',
          ),
        ]
      })
      $('foundV').textContent =
        list.length === 1
          ? '1 atividade'
          : list.length
            ? list.length + ' atividades'
            : 'Nenhum resultado. Tente outro termo ou remova um filtro.'
      area.innerHTML = list.join('')
      area.scrollTop = 0
    }
    q.oninput = filter
    q.onkeydown = (e) => {
      if (e.key === 'Enter') area.querySelector('button')?.click()
    }
    $('macroV').onchange = $('progressV').onchange = filter
    filter()
    q.focus()
  }
  const knobs = [
    ['Tiragem', 30, 80, 5],
    ['Preço por livro', 7, 12, 1],
    ['Procura prevista', 30, 80, 5],
  ]
  const types = adult
    ? ['Coletivo editorial', 'Equipe da gráfica', 'Associação do bairro']
    : ['Grêmio estudantil', 'Equipe da gráfica', 'Conselho da escola']
  const baseVI = [40, 10, 50]
  const vInfo = (t) => '<div class="vTip">' + t + '</div>'
  function getFair() {
    const valid = (x) =>
      Array.isArray(x) &&
      x.length === 3 &&
      knobs.every(
        ([, a, b, d], i) => Number.isInteger(x[i]) && x[i] >= a && x[i] <= b && x[i] % d === a % d,
      )
    let f = book.fair
    if (
      !f ||
      !valid(f.params) ||
      !Array.isArray(f.tests) ||
      !f.tests.every(valid) ||
      f.tests.length > 2 ||
      !Number.isInteger(f.lost) ||
      f.lost < 0 ||
      f.lost > 25 ||
      !Number.isInteger(f.recipient) ||
      !types[f.recipient] ||
      ![0, 1].includes(f.selected) ||
      typeof f.text !== 'string'
    )
      f = book.fair = {
        params: baseVI.slice(),
        tests: [],
        lost: 10,
        recipient: 0,
        selected: 0,
        text: '',
        source: '',
      }
    return f
  }
  const labelV = (a, i) =>
    'Proposta ' +
    'AB'[i] +
    ' · ' +
    a[0] +
    ' livros a ' +
    M(a[1]) +
    ' para ' +
    a[2] +
    ' interessados'
  function compareV(f) {
    const [a, b] = f.tests.map((v) => calcV(v, f.lost))
    const diff =
      f.tests[0][2] !== f.tests[1][2]
        ? 'As previsões de procura são diferentes. Para isolar o efeito da tiragem, iguale a procura e o preço. '
        : f.tests[0][1] !== f.tests[1][1]
          ? 'Confira se a procura se manteria com preços diferentes. '
          : ''
    const allowed = [a, b].flatMap((c, i) => (c.issues.length ? [] : ['AB'[i]]))
    const eligible =
      allowed.length === 2
        ? 'As duas propostas atendem às regras. '
        : allowed.length === 1
          ? 'Só ' + allowed[0] + ' atende às regras. '
          : 'Revise as duas propostas. '
    return (
      eligible +
      diff +
      (a.net === b.net
        ? 'Os saldos empatam. Compare estoques e custo inicial.'
        : (a.net > b.net ? 'A' : 'B') +
          ' deixa ' +
          M(Math.abs(a.net - b.net)) +
          ' a mais neste teste.')
    )
  }
  function drawV() {
    const f = getFair(),
      [q, p, d] = f.params,
      a = calcV(f.params)
    ;[q + ' livros', M(p), d + ' pessoas'].forEach((v, i) => {
      $('vOut' + i).textContent = v
      $('knob' + i).setAttribute('aria-valuetext', v)
    })
    $('vLedger').innerHTML = [
      ['R$ 60 + ' + q + ' × ' + M(a.unit), M(a.cost)],
      ['Livros vendidos', a.sold + ' de ' + q],
      [a.missed ? 'Pessoas sem livro' : 'Livros restantes', a.missed || a.rest],
      ['Receita · ' + a.sold + ' × ' + M(p), M(a.revenue)],
      ['Saldo após custos', M(a.net)],
    ]
      .map(([k, v]) => '<div><span>' + k + '</span><strong>' + v + '</strong></div>')
      .join('')
    $('liveBalanceV').textContent = 'Custo ' + M(a.cost) + ' · Saldo ' + M(a.net)
    vd.querySelectorAll('.vGauge i').forEach((el, i) => {
      el.style.width = ((i ? a.cost : a.revenue) / Math.max(a.revenue, a.cost)) * 100 + '%'
    })
    $('vStatus').textContent =
      (a.issues.join(' ') || 'Plano dentro dos limites.') +
      ' ' +
      (a.min > q
        ? 'Mesmo vendendo tudo, essa tiragem não cobre a meta.'
        : 'Para atingir a meta, venda ao menos ' + a.min + ' livros.')
    $('vStatus').classList.toggle('viWarn', !!a.issues.length)
    $('vSaved').innerHTML = f.tests.length
      ? f.tests.map(labelV).join('<br>')
      : 'Guarde duas propostas diferentes para preparar o parecer.'
    if (adult)
      knobs.forEach(([, lo, hi], i) => {
        vd.querySelector('[data-do="knobRI:' + i + ':-1"]').disabled = f.params[i] <= lo
        vd.querySelector('[data-do="knobRI:' + i + ':1"]').disabled = f.params[i] >= hi
      })
    const sameAs = f.tests.findIndex((t) => same(t, f.params))
    const button = vd.querySelector('[data-do=saveV]')
    button.disabled = sameAs !== -1
    button.innerHTML =
      ico('BookOpen') +
      ' ' +
      (sameAs !== -1
        ? 'Proposta ' + 'AB'[sameAs] + ' salva'
        : f.tests.length === 2
          ? 'Substituir proposta…'
          : 'Guardar proposta ' + 'AB'[f.tests.length])
    vd.querySelector('[data-do="sheet:2"]').disabled = f.tests.length < 2
  }
  function proofV(e, k) {
    const [j, r] = k.split('-').map(Number)
    const a = games[j - 1].rounds[r]
    const scope = a.q
    const withContext = (value, when) =>
      !value
        ? ''
        : r !== 2 || typeof when !== 'boolean'
          ? value
          : (when ? practice[j - 1] : a).ask + '\n' + value
    return [
      j + ' · ' + DATA[j - 1][0] + ' · Estrela ' + (r + 1),
      scope,
      e.guess ? 'Minha previsão · ' + forecasts[j - 1][0] + ' ' + forecasts[j - 1][e.guess] : '',
      ...(e.tests || []),
      ...(e.pairs ?? []).map((lines, i) =>
        lines.length ? withContext(lines.join('\n'), !!i) : '',
      ),
      withContext(e.previousCase, e.previousOn),
      withContext(e.savedCase, e.savedOn),
      withContext(e.text, false),
      withContext(e.alternateText, true),
      e.audit?.some(Boolean)
        ? 'Conferi · ' +
          ['responsável', 'produto', 'limite', 'prazo'].filter((_, i) => e.audit[i]).join(', ')
        : '',
    ]
      .filter(Boolean)
      .join('\n')
  }
  function saveTextVI(name, t) {
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob(['\uFEFF' + t], { type: 'text/plain;charset=utf-8' }))
    a.download = name + '.txt'
    a.href = url
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  function noteV(f, i = f.selected) {
    const v = f.tests[i],
      a = calcV(v),
      b = calcV(v, f.lost)
    return (
      labelV(v, i) +
      '. Custo inicial de ' +
      M(a.cost) +
      '. Saldo previsto de ' +
      M(a.net) +
      '. Com ' +
      f.lost +
      (f.lost === 1 ? ' interessado a menos' : ' interessados a menos') +
      ', vende ' +
      b.sold +
      ' e sobram ' +
      b.rest +
      ' exemplares. Saldo de ' +
      M(b.net) +
      '. ' +
      limitVI(v)
    )
  }
  function project(step = 0) {
    const f = getFair()
    if (adult) {
      f.step = step
      persist()
    }
    const intro = `<div class="vHead">${pic('book')}<div><small>MEU PROJETO · ${adult ? 'FEIRA DO BAIRRO' : 'FEIRA DA ESCOLA'}</small><h2 tabindex="-1">Quantos livros imprimir?</h2></div>${btn('speakProject:' + step, ico('Volume2'), 'cross', title('Ouvir instrução'))}${xclose()}</div>
 <div class="vSteps" role="group" aria-label="Etapas do projeto">${['Simular', 'Comparar', 'Comunicar'].map((a, i) => btn('sheet:' + i, i + 1 + ' · ' + a, step === i ? 'primary' : '', pr(step === i) + (i === 2 && f.tests.length < 2 ? ' disabled title="Guarde duas propostas antes de comunicar"' : ''))).join('')}</div>`
    if (!step) {
      vOpen(
        'project painelMapa',
        adult ? 'Feira do bairro' : 'Feira da escola',
        intro +
          `<p class="vPrompt">A ${adult ? 'equipe' : 'turma'} vai vender uma coletânea de contos. Há <b>R$ 390</b> para imprimir. Cada livro deve custar até <b>R$ 10</b> ao leitor. A meta é sobrar <b>R$ 100</b> após os custos.</p>
 <div class="vGrid"><section class="vControls">${knobs
   .map(([l, a, b, d], i) =>
     adult
       ? `<div class="vKnob"><label for="knob${i}">${l}<output id="vOut${i}" for="knob${i}"></output></label><div class="adjustRI">${btn('knobRI:' + i + ':-1', ico('Minus'), '', title('Diminuir ' + l.toLowerCase()))}<input type="range" id="knob${i}" aria-label="${l}" min="${a}" max="${b}" step="${d}" value="${f.params[i]}">${btn('knobRI:' + i + ':1', ico('Plus'), '', title('Aumentar ' + l.toLowerCase()))}</div></div>
`
       : `<label>${l}<output id="vOut${i}" for="knob${i}"></output><input type="range" id="knob${i}" min="${a}" max="${b}" step="${d}" value="${f.params[i]}"></label>`,
   )
   .join(
     '',
   )}<div id="liveBalanceV"></div><div class="related">A gráfica cobra R$ 60 de preparação e R$ 6 por livro. A partir de 60, <b>todos</b> saem por R$ 4,50 cada. ${btn('presetVI', 'Testar 60 livros ' + ico('ArrowRight'), 'textBtn')}</div></section>
 <section class="vSheet"><h3>Planilha da feira</h3><div id="vLedger"></div><div class="vGauge" aria-hidden="true"><span>Receita</span><div><i></i></div><span>Custos</span><div><i></i></div></div><div id="vStatus" role="status"></div></section></div>
 <div class="vFoot">${btn('initialV', ico('RotateCcw') + ' Valores iniciais', '')}${btn('saveV', 'Guardar proposta', 'primary')}${btn('sheet:1', 'Comparar ' + ico('ArrowRight'), '')}</div><div class="fairBottom"><small id="vSaved" role="status"></small>${btn('clearVI', 'Reiniciar projeto', 'textBtn')}</div>`,
      )
      knobs.forEach((_x, i) => {
        $('knob' + i).oninput = () => {
          if (adult) silence()
          f.params[i] = +$('knob' + i).value
          persist()
          drawV()
        }
      })
      drawV()
    } else if (step === 1) {
      const views = f.tests.map((v, i) => {
        const a = calcV(v)
        return `<div class="vTest"><h3>Proposta ${'AB'[i]}</h3><p>${v[0]} livros a ${M(v[1])} · procura de ${v[2]}</p><p>Custo inicial de ${M(a.cost)} · saldo de ${M(a.net)}</p><strong id="after${i}"></strong><small id="stocks${i}"></small><div class="lossV" aria-hidden="true"><i></i></div><small id="req${i}"></small><div class="vTip" role="status" id="stress${i}"></div><div class="planVI">${btn('restoreV:' + i, 'Ajustar ' + 'AB'[i], '') + (!a.issues.length && v[2] - a.min <= 25 ? btn('limitTest:' + i, 'Testar limite ' + 'AB'[i], '', title('Testar limite ' + 'AB'[i] + ' · Simular a maior queda permitida')) : '')}</div></div>`
      })
      vOpen(
        'project painelMapa',
        'Comparar propostas',
        intro +
          `<p class="vPrompt">O limite de impressão é R$ 390 e o preço máximo é R$ 10. Que proposta ainda deixa R$ 100 se a procura cair?</p>${views.length ? '<div class="lossRow"><label for="loss">Queda na procura</label><div class="lossAdjust">' + btn('lossVI:-1', ico('Minus'), '', title('Diminuir a queda em uma pessoa')) + '<input id="loss" type="range" min="0" max="25" step="1" value="' + f.lost + '">' + btn('lossVI:1', ico('Plus'), '', title('Aumentar a queda em uma pessoa')) + '</div><output for="loss" id="lostAmount"></output><strong id="lossLabel" role="status"></strong></div>' : ''}<div class="vGrid">${views.join('')}${views.length < 2 ? '<div class="vTest blank">' + pic('graph') + '<b>' + (!views.length ? 'Guarde duas propostas.' : 'Mude um dado e guarde outra proposta.') + '</b>' + btn('sheet:0', 'Voltar à simulação', 'primary') + '</div>' : ''}</div>${views.length === 2 ? '<div id="deltaVI" class="vTip" role="status"></div>' : ''}<div class="vFoot">${btn('sheet:0', 'Voltar à planilha', '')}${views.length === 2 ? (adult ? btn('csvRI', 'Baixar planilha') : '') + btn('sheet:2', 'Escrever parecer ' + ico('ArrowRight'), 'primary') : ''}</div>`,
      )
      if (!views.length) return
      const input = $('loss'),
        updateCurve = f.tests.length === 2 ? study?.demandCurve(f) : null
      function stress() {
        fairOverview(f)
        vd.querySelector('[data-do="lossVI:-1"]').disabled = !f.lost
        vd.querySelector('[data-do="lossVI:1"]').disabled = f.lost === 25
        $('lostAmount').textContent = f.lost + (f.lost === 1 ? ' pessoa' : ' pessoas')
        input.setAttribute(
          'aria-valuetext',
          f.lost + (f.lost === 1 ? ' pessoa a menos' : ' pessoas a menos'),
        )
        f.tests.forEach((v, j) => {
          const a = calcV(v, f.lost)
          $('after' + j).textContent = 'Saldo no teste · ' + M(a.net)
          $('stocks' + j).textContent =
            'Vendas · ' + a.sold + '   /   Estoque · ' + a.rest + '   /   Sem livro · ' + a.missed
          const track = vd.querySelectorAll('.lossV i')[j]
          track.style.width = (a.sold / v[0]) * 100 + '%'
          track.style.background = a.issues.length ? '#ad4721' : '#007654'
          $('stress' + j).textContent =
            a.issues.join(' ') ||
            (a.net === 100
              ? 'Atinge a meta no limite.'
              : 'Passa da meta em ' + M(a.net - 100) + '.')
          $('stress' + j).classList.toggle('viWarn', !!a.issues.length)
        })
        if ($('deltaVI')) $('deltaVI').textContent = compareV(f)
        updateCurve?.()
      }
      input.oninput = () => {
        if (adult) silence()
        if (f.lost !== +input.value) f.final = false
        f.lost = +input.value
        stress()
        persist()
      }
      stress()
    } else {
      if (f.tests.length !== 2) return project(1)
      const notes = recordKeys().map((k) => [k, book.entries[k]])
      vOpen(
        'project painelMapa',
        adult ? 'Parecer para o coletivo' : 'Parecer para a escola',
        intro +
          `<div class="vChoose"><label>Para quem?<select id="recV">${types.map((a, i) => '<option value="' + i + '">' + a + '</option>').join('')}</select></label><label>Qual proposta defender?<select id="selV"><option value="0">Proposta A</option><option value="1">Proposta B</option></select></label></div><div id="vProof"></div>
 <label class="vWriting">Meu parecer<textarea maxlength="750" rows="3" id="textV" placeholder="Recomendo… A outra proposta… Se a procura cair… Eu mudaria de plano se…"></textarea></label>
 ${notes.length ? `<label>Incluir registro do ${DIARIO}<select id="srcVI"><option value="">Sem anexo</option>` + notes.map(([k, e]) => '<option value="' + k + '">' + proofV(e, k).split('\n')[0] + '</option>').join('') + '</select></label><details id="previewNote"></details>' : `<small>Registre um teste no ${DIARIO} de uma atividade para poder anexá-lo aqui.</small>`}
 <small>Use dados fictícios. Você também pode apresentar oralmente. ${adult ? 'O arquivo fica no seu dispositivo.' : 'O arquivo não é enviado à escola.'}</small>
 <div class="vFoot">${btn('sheet:1', 'Rever propostas', '')}${btn('reviewV', 'Conferir plano', 'primary')}${btn('docV', 'Salvar parecer (.txt)', '')}</div><div id="vCheck" role="status"></div>`,
      )
      $('recV').value = f.recipient
      $('selV').value = f.selected
      $('textV').value = f.text
      if ($('srcVI')) $('srcVI').value = notes.some(([k]) => k === f.source) ? f.source : ''
      const refresh = () => {
        $('vProof').innerHTML = vInfo(
          safeV(noteV(f)) +
            '<br><b>' +
            [
              adult
                ? 'Como equilibrar acesso ao livro e sobra para o coletivo?'
                : 'Como equilibrar acesso ao livro e sobra para o grêmio?',
              'Qual tiragem confirmar e que dado conferir antes de imprimir?',
              'Qual é o risco para o caixa se a procura cair?',
            ][f.recipient] +
            '</b>',
        )
        if ($('previewNote')) {
          const k = $('srcVI').value
          $('previewNote').innerHTML = k
            ? '<summary>Conferir anexo</summary><p>' + safeV(proofV(book.entries[k], k)) + '</p>'
            : ''
        }
        $('vCheck').classList.remove('viWarn')
        $('vCheck').textContent = f.final
          ? 'Plano conferido. Discuta com a equipe se as evidências sustentam a conclusão.'
          : f.text
            ? localOK
              ? 'Rascunho salvo nesta aba.'
              : 'Guarde uma cópia antes de sair.'
            : ''
      }
      function edit() {
        f.source = $('srcVI')?.value || ''
        f.text = $('textV').value
        f.recipient = +$('recV').value
        f.selected = +$('selV').value
        f.final = false
        persist()
        refresh()
      }
      if ($('srcVI')) $('srcVI').onchange = edit
      $('recV').onchange = $('selV').onchange = $('textV').oninput = edit
      refresh()
    }
  }

  function projectAction(str) {
    if (study?.actRI(str)) return true
    const [k, arg] = str.split(':'),
      i = +arg
    if (adult && k === 'knobRI') {
      const el = $('knob' + i)
      if (+str.split(':')[2] > 0) el.stepUp()
      else el.stepDown()
      el.oninput()
      if (+el.value === +el.max || +el.value === +el.min) el.focus({ preventScroll: true })
      return true
    }
    if (k === 'limitTest') {
      const f = getFair(),
        v = f.tests[i],
        input = $('loss')
      input.value = Math.min(25, Math.max(0, v[2] - calcV(v).min))
      input.oninput()
      input.focus({ preventScroll: true })
      if (innerWidth <= 740) input.scrollIntoView({ block: 'center' })
      return true
    }
    if (k === 'finder') {
      finder()
      return true
    }
    if (k === 'notesVI') {
      noteListVI()
      return true
    }
    if (k === 'noteVI' && safeKey(arg)) {
      const [j] = arg.split('-').map(Number)
      vOpen(
        'finder',
        `Registro do ${DIARIO}`,
        '<div class="vHead"><h2 tabindex="-1">Meu registro</h2>' +
          xclose() +
          '</div><p style="white-space:pre-line;overflow-wrap:anywhere">' +
          safeV(proofV(book.entries[arg], arg)) +
          '</p><div class="vFoot">' +
          btn('notesVI', 'Voltar') +
          btn('goV:' + j, 'Abrir atividade', 'primary') +
          '</div>',
      )
      return true
    }
    if (k === 'exportVI') {
      totalVI()
      return true
    }
    if (k === 'clearVI') {
      fairResetVI()
      return true
    }
    if (k === 'draftVI') {
      saveTextVI('rascunho-feira', checkProjectNotes(getFair()))
      return true
    }
    if (k === 'confirmResetVI') {
      book.fair = null
      getFair()
      persist()
      project()
      return true
    }
    if (k === 'lossVI') {
      const slot = $('loss')
      slot.value = +slot.value + i
      slot.oninput()
      return true
    }
    if (k === 'goV') {
      vd.close()
      open(i)
      return true
    }
    if (
      ![
        'projects',
        'speakProject',
        'sheet',
        'initialV',
        'presetVI',
        'saveV',
        'replaceVI',
        'restoreV',
        'reviewV',
        'docV',
      ].includes(k)
    )
      return false
    const f = getFair()
    if (k === 'speakProject') {
      speak(i === 0 ? [readings[0], readings[3]] : i === 1 ? viSounds[0] : readings[i])
      return true
    }
    if (k === 'projects')
      project(
        adult && ((f.step === 1 && f.tests.length) || (f.step === 2 && f.tests.length === 2))
          ? f.step
          : 0,
      )
    if (k === 'sheet') {
      if (
        adult &&
        i > 0 &&
        f.tests.length &&
        !f.tests.some((t) => same(t, f.params)) &&
        $('vSaved')
      ) {
        $('vSaved').innerHTML =
          'Guarde a alteração ou retome uma proposta antes de comparar.' +
          f.tests.map((v, j) => btn('restoreV:' + j, labelV(v, j))).join(' ')
        $('vSaved').scrollIntoView({ block: 'nearest' })
        return true
      }
      project(i)
    }
    if (adult && (k === 'saveV' || k === 'replaceVI') && f.tests.some((t) => same(t, f.params))) {
      drawV()
      return true
    }
    if (k === 'initialV' || k === 'presetVI') {
      if (k === 'initialV') f.params = baseVI.slice()
      else f.params[0] = 60
      f.params.forEach((v, i) => {
        $('knob' + i).value = v
      })
      persist()
      drawV()
    }
    if (k === 'saveV' && f.tests.length === 2) {
      $('vSaved').innerHTML =
        '<span>Qual proposta substituir? O texto do parecer será mantido.</span>' +
        f.tests.map((a, i) => btn('replaceVI:' + i, labelV(a, i))).join(' ')
      $('vSaved').querySelector('button').focus()
      $('vSaved').scrollIntoView({ block: 'nearest' })
    } else if (k === 'saveV' || k === 'replaceVI') {
      f.tests[k === 'saveV' ? f.tests.length : i] = f.params.slice()
      f.final = false
      persist()
      drawV()
      if (f.tests.length === 2) project(1)
    }
    if (k === 'restoreV') {
      f.params = f.tests[i].slice()
      persist()
      project()
    }
    if (k === 'reviewV') {
      const a = calcV(f.tests[f.selected], f.lost),
        ok = !a.issues.length
      f.final = ok
      persist()
      $('vCheck').textContent = ok
        ? 'A proposta atende aos limites e à meta no teste. Explique com um número quando mudaria de plano. A justificativa fica para discussão.'
        : a.issues.join(' ') + ' Ajuste a proposta ou defenda uma alternativa.'
      $('vCheck').classList.toggle('viWarn', !ok)
      $('vCheck').scrollIntoView({ block: 'nearest' })
    }
    if (k === 'docV') {
      const source = $('srcVI')?.value
      saveTextVI(
        'parecer-feira-de-livros',
        [
          types[f.recipient] + ' · Feira de livros',
          'Caixa de R$ 390. Teto de R$ 10 por exemplar. Meta de R$ 100 após os custos. Impressão a R$ 6 por livro ou R$ 4,50 em pedidos de 60 ou mais, além de R$ 60 de preparação.',
          noteV(f, 0),
          noteV(f, 1),
          compareV(f),
          'Escolha · Proposta ' + 'AB'[f.selected],
          calcV(f.tests[f.selected], f.lost).issues.join(' ') || 'Dentro dos limites no teste.',
          f.text.trim() || 'Parecer oral',
          source ? TITULO_DO_DIARIO + '\n' + proofV(book.entries[source], source) : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
      )
    }
    return true
  }

  function recordKeys() {
    return Object.keys(book.entries)
      .filter((k) => {
        const e = book.entries[k]
        return (
          e.text?.trim() ||
          e.alternateText?.trim() ||
          e.tests?.length ||
          e.pairs?.some((row) => row.length) ||
          e.savedCase ||
          e.guess ||
          e.audit?.some(Boolean)
        )
      })
      .sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b))
  }
  function noteListVI() {
    const ids = recordKeys()
    vOpen(
      'finder listaMapa',
      'Meus registros',
      `<div class="vHead">${pic('book')}<div><small>${host.screen === 'field' ? 'CADERNO DE INVESTIGAÇÃO' : 'Diário de testes'}</small><h2 tabindex="-1">Meus registros</h2></div>${xclose()}</div>
 <p>${ids.length ? 'Escolha uma anotação para rever a estrela e seus testes.' : `Abra uma atividade e use o ${TITULO_DO_DIARIO} para registrar um teste, uma previsão ou uma explicação.`}</p>
 ${
   ids.length
     ? '<section id="findV">' +
       ids
         .map((k) => {
           const [j, r] = k.split('-').map(Number),
             e = book.entries[k],
             desc =
               e.text?.trim() ||
               e.alternateText?.trim() ||
               e.pairs?.flat().at(-1) ||
               e.savedCase ||
               e.tests?.at(-1) ||
               (e.guess
                 ? 'Minha previsão · ' + forecasts[j - 1][e.guess]
                 : 'Verificações da oferta')
           return btn(
             'noteVI:' + k,
             pic(DATA[j - 1][1]) +
               '<span><strong>' +
               j +
               ' · ' +
               DATA[j - 1][0] +
               ' · ' +
               levels[r] +
               '</strong><small>' +
               safeV(desc.slice(0, 115)) +
               (desc.length > 115 ? '…' : '') +
               '</small></span>' +
               ico('ArrowRight'),
             'foundRow',
           )
         })
         .join('') +
       '</section>'
     : ''
}
 <div class="vFoot">${btn('finder', 'Buscar atividades') + (ids.length ? btn('exportVI', `Salvar ${DIARIO} (.txt)`, 'primary') : '') + btn('projects', 'Meu projeto') + (adult && host.screen === 'janela' ? btn('clearRI', 'Limpar dados locais') : '')}</div>`,
    )
  }
  function totalVI() {
    saveTextVI(
      'caderno-visionario-intermediario',
      [
        adult
          ? libraryLearnerName('educacao-financeira-realizador-intermediario').title
          : libraryLearnerName('educacao-financeira-visionario-intermediario').title,
        ...recordKeys().map((k) => proofV(book.entries[k], k)),
      ].join('\n\n'),
    )
  }
  function limitVI(v) {
    const a = calcV(v),
      [q, p, d] = v
    if (a.cost > 390 || p > 10)
      return (
        'Revise ' +
        [a.cost > 390 ? 'o custo de impressão' : '', p > 10 ? 'o preço ao leitor' : '']
          .filter(Boolean)
          .join(' e ') +
        '.'
      )
    if (a.min > q) return 'Seriam necessárias ' + a.min + ' vendas, acima da tiragem.'
    if (a.min > d) return 'Faltam ' + (a.min - d) + ' compradores já na previsão inicial.'
    const margin = d - a.min
    return (
      'Mínimo de ' +
      a.min +
      ' vendas. ' +
      (margin
        ? 'A procura pode cair em até ' + margin + (margin === 1 ? ' pessoa.' : ' pessoas.')
        : 'Não há folga para queda na procura.')
    )
  }
  function fairOverview(f) {
    const threshold = f.tests.map((v) => limitVI(v))
    const labels = f.tests.map((v, i) => {
      const a = calcV(v, f.lost)
      return 'AB'[i] + ' · ' + M(a.net)
    })
    $('lossLabel').textContent = labels.join('   /   ')
    for (let i = 0; i < threshold.length; i++) $('req' + i).textContent = threshold[i]
  }
  function fairResetVI() {
    const f = getFair()
    vOpen(
      'project confirmacaoMapa',
      'Reiniciar projeto',
      '<div class="vHead">' +
        pic('book') +
        '<div><small>FEIRA DE LIVROS</small><h2 tabindex="-1">Reiniciar o projeto?</h2></div>' +
        xclose() +
        `</div><p>Você vai excluir as propostas e o parecer da feira nesta aba. O ${DIARIO} e as estrelas serão mantidos.</p><div class="vFoot">` +
        btn('sheet:0', 'Cancelar', 'primary') +
        (f.text || f.tests.length ? btn('draftVI', 'Salvar uma cópia') : '') +
        btn('confirmResetVI', 'Excluir e reiniciar') +
        '</div>',
    )
  }
  function checkProjectNotes(f) {
    return [
      'Feira de livros · ' + types[f.recipient],
      ...f.tests.map((_v, i) => noteV(f, i)),
      f.text,
    ].join('\n\n')
  }

  const study = mountStudy?.({
    DIARIO,
    $,
    btn,
    pic,
    ico,
    title,
    pr,
    games,
    book,
    count,
    open,
    speak,
    silence,
    vOpen,
    xclose,
    cleanV,
    safeV,
    persist,
    saveTextVI,
    getFair,
    calcV,
    localOK: () => localOK,
    current,
  })
  return {
    study,
    projectAction,
    sync,
    read: (k) => book.entries[k],
    download: (k, e) => saveTextVI('caderno-atividade-' + k, proofV(e, k)),
  }
}
