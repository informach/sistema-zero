import { M, mil, num } from './arquiteto-intermediario-calculos'
import { EXPERIMENTOS_RA, FONTES_RA, METAS_RA } from './realizador-avancado-casos'
import { EXPERIMENTOS_VA, METAS_VA } from './visionario-avancado-casos'
import practice from './visionario-avancado-pratica.json'

const { filmLines, quizVA } = practice
const roundVA = (x) => Math.round(x * 100) / 100
export const stylesVA = `
@media(max-width:740px){#library .trialKeys [data-do=readTestVI][aria-pressed=true]::after{content:"Parar"}}
#library #testNotice,#library #quizReply{padding:10px 12px;border-radius:13px;background:#e8effe;color:#164398;line-height:1.3;font-size:16px;font-weight:850}
#library .good,#library #testNotice.good,#library #quizReply.good{background:#ddf9ee;color:#045d42}
#library #viCompare .vaGraph svg{width:100%;height:51px;overflow:visible}
#library #viCompare .axisVA,.filmLoss,.rooms,.late{display:flex;align-items:center;justify-content:space-between;gap:10px}
#library .axisVA b{color:#2253ce}
#library .quizVA{display:grid;gap:10px}
#library.vision .quizVA button{justify-content:start;text-align:left}
#library .quizVA input{font:900 20px Nunito;border:2px solid #a4bceb;border-radius:12px;width:9em;max-width:100%;padding:10px;color:#16345c}
#library.vision .active{background:#2055dc;color:white;border-color:#1543b4;box-shadow:0 3px #1543b4}
#library.vision .rooms button{flex:1}
#library.vision .filmLoss{background:#eaf1ff;border-radius:13px;font-weight:900;padding:10px 14px;flex-wrap:wrap}
#library.vision .filmLoss input{accent-color:var(--berry);flex:1;min-width:90px;min-height:30px}
#library.vision .late{justify-content:start;cursor:pointer}
#library.vision .late input{width:22px;height:22px;flex-shrink:0}
#library.vision .theater{text-align:center;background:#152a52;padding:8px 10px;color:white;border-radius:15px;line-height:1.2;font-size:14px}
#library.vision .theater small{color:#dde9ff;letter-spacing:3px;font-size:11px;border-top:2px solid #c2dafd;width:62%;margin:auto;display:block}
.places{display:grid;grid-template-columns:repeat(10,1fr) 6px repeat(10,1fr);gap:3px;margin:7px auto;max-width:324px}
.places i{border-radius:3px 3px 1px 1px;height:9px;background:#4d6890}
.places i:nth-child(20n+11){grid-column:12}
.places .full{background:#ffce56;box-shadow:inset 0 -2px #c38809}
#library .vTest .theater{margin-bottom:9px}
#library .vTest .vTip{margin-top:8px}
#library .vTest button{margin-top:auto}
#library .vControls{justify-content:space-between}
#library #vSaved button{margin:6px}
#library .trial:has(#viCompare){gap:8px}
#library.vision .vGrid>*{min-width:0}
#play .endActions button{white-space:normal}
@media(max-width:740px){#library .filmLoss input{order:3;flex-basis:100%}#library .trialKeys{display:grid;grid-template-columns:1fr 1fr}#library .trialKeys button{width:100%}#library.vision .vGrid{grid-template-columns:1fr}}

#library .notefilter{flex-wrap:wrap;gap:7px}
#library .groupVA>div{display:flex;gap:8px;flex-wrap:wrap}
#library.vision .groupVA button{padding:5px;min-width:52px;flex:0 1 auto}
#library .groupVA .good{border-color:#53b9a5;box-shadow:0 3px #288268}
#library .groupVA .revised{color:#873907;border-color:#f0ad3f;background:#fff5dd;box-shadow:0 3px #c18212}
#library.vision .groupVA{padding:10px 14px;gap:9px}
@media(max-width:740px){#library .notefilter #foundV{width:100%}#library .notefilter button{flex:1}#library .trialKeys:has([data-do=readTestVI]){display:grid!important;grid-template-columns:1fr 1fr!important}}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
#play[data-state=win] #inside{padding:10px;gap:8px}#play[data-state=win] .side{gap:7px}
#play[data-state=win] .controlA{padding:8px 11px}#play[data-state=win] .endActions{gap:6px}
}

#trail .tabs .goReview svg{color:currentColor}
@media(min-width:921px) and (max-width:1120px){#trail .tabs button{font-size:16px;padding-inline:14px}}
@media(min-width:741px) and (max-width:850px){#trail .tabs button{padding-inline:8px;font-size:14px}#trail .tabs button svg{display:none}}
@media(max-width:740px){
 #trail .tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
 #trail .tabs button{grid-column:span 2;font-size:clamp(12px,3.55vw,15px);padding:5px 1px}
 #trail .tabs button:nth-child(-n+2){grid-column:span 3}
 #library .sourcesLab .filePick button{font-size:14px;overflow-wrap:anywhere}
 #library .sourcesLab section{padding:11px}
 #library .sourcesLab p{font-size:15px}
}
#library .axisVA{font-variant-numeric:tabular-nums}
#library .trial section>div:first-child{border-bottom:4px solid #08a481}
#library .trial section>div:last-child{border-bottom:4px solid #245dfa}
#library .revList,#library .annexVA{background:#f2f6ff;border:1px solid #cadbfb;border-radius:14px;padding:4px 12px}
#library summary{cursor:pointer;font-size:16px;line-height:1.3;font-weight:900;color:#1f4cad;padding:11px 3px}
#library .revList button{margin:5px;text-align:left}
#library .annexVA p{white-space:pre-line;overflow-wrap:anywhere;font-size:16px;line-height:1.35;margin-bottom:10px}
#library .filmCompare .vTest{display:flex;gap:7px;padding:12px;justify-content:flex-start}
#library.vision .filmCompare h3{font-size:19px}
#library.vision .filmCompare strong{font-size:18px}
#library .filmCompare .theater{margin-bottom:6px}
#library .cashVA{display:grid;grid-template-columns:1fr auto;gap:4px 6px;text-align:left;margin:6px 0;font-size:15px;line-height:1.2;font-variant-numeric:tabular-nums}
#library .cashVA b{text-align:right}
#library .cashVA .shortVA{color:#a23017}
#library .stressActions{margin-top:auto;display:flex;gap:8px;flex-wrap:wrap}
#library .stressActions button{padding:6px 10px;font-size:15px;flex:1 0 auto}
#library .filmCompare .vTip{font-size:15px;padding:8px;margin:6px 0 0}
#library .limitVA{font-size:15px;line-height:1.24;margin-top:7px;color:#263f68}
#library .revList summary:focus-visible,#library summary:focus-visible{outline:3px solid #2055dc;outline-offset:1px;border-radius:8px}
#library .filmLoss #loss{min-height:42px}
#library #quizReply.viWarn{background:#fff0da;color:#76380c}
#library #proofVA{font-size:16px;line-height:1.3}
#library .trial section>div:first-child{background:#e8faf4;color:#104f42}
#library .trial section>div:last-child{background:#ebf2ff;color:#1747bc}
#library .trial section>div:last-child b,#library .trial section>div:last-child span{color:#173974}
#library.vision:has(.filmCompare) .vFoot{position:sticky;bottom:-1px;background:white;padding:8px 0;border-top:1px solid #d7e2f6;z-index:2}
#library .filmCompare .stressActions button{min-height:44px}
#library.vision:has(.filmCompare){padding-bottom:3px;scroll-padding-bottom:72px}
#library .filmCompare .theater{margin:2px 0}
#library.vision:has(.filmCompare) .late{min-height:36px}
#library .filmLoss output{font-variant-numeric:tabular-nums;min-width:90px}
#library.vision .filmLoss button{min-width:42px;padding:6px;display:grid;place-items:center}
#library .filmLoss button svg{width:18px}
@media(min-width:741px){
#library.vision:has(.filmCompare){width:min(995px,96vw);gap:9px;padding:15px 18px 2px;max-height:96dvh}
#library.vision:has(.filmCompare) .filmLoss{padding-block:2px}
#library.vision:has(.filmCompare) .filmCompare{gap:12px}
#library.vision:has(.filmCompare) .vTest{padding:10px;gap:5px}
#library.vision:has(.filmCompare) .vTest h3{display:inline;font-size:17px;margin-right:8px}
#library.vision .filmCompare .cashVA{font-size:15px;margin:5px 0}
#library.vision:has(.filmCompare) .theater{line-height:1.14;padding:6px 10px}
#library.vision:has(.filmCompare) .places{margin:4px auto}
#library.vision:has(.filmCompare) .places i{height:7px}
#library .filmCompare .limitVA{margin-top:4px}
#library.vision .filmCompare .vTip{padding:6px}
#library.vision:has(.filmCompare) .vFoot button{flex:1}
}
@media(max-width:740px){
#library.vision:has(.filmCompare) .vFoot{position:static}
#library.vision:has(.filmCompare){padding-bottom:14px}
#library.vision .filmLoss #loss{flex-basis:48%;order:2}
#library.vision .filmLoss button{order:2}
#library.vision .filmLoss label{flex:1 1 50%}
#library.vision .filmLoss{gap:6px;padding-inline:10px}
}
@media(max-width:355px){#library.vision .filmLoss #loss{flex-basis:35%}}
`
const same = (a, b) => a.join() === b.join()
const range = (n) => Array.from({ length: n }, (_, i) => i)
const range3 = range(3)
const safeKey = (k) => /^(?:[1-9]|[12]\d|3\d|4[0-8])-[012]$/.test(k)
const goalsArquiteto = {
  1: 6,
  3: 1,
  4: 15,
  5: 2,
  6: 28.75,
  7: 25,
  8: 25,
  9: 4,
  10: 2,
  11: 40,
  12: 12,
  14: -10,
  18: 8,
  22: 60,
  23: 89,
  25: 6,
  26: 110,
  30: 5,
  31: 35,
  37: 2,
  41: 12,
  42: 700,
  43: 8,
  44: 2,
  45: 60,
  46: 10,
  47: 18,
  48: 15,
}
const setVA = [1, 3, 4, 5, 8, 9, 10, 11, 12, 27, 15, 16, 17, 19, 21, 32, 22, 36, 23, 39]
const filmRoles = ['Grêmio estudantil', 'Direção da escola', 'Equipe da mostra']
const filmBase = [60, 10, 90]
export function filmData(book) {
  const ok = (v) =>
    Array.isArray(v) &&
    v.length === 3 &&
    [60, 100].includes(v[0]) &&
    Number.isInteger(v[1]) &&
    v[1] >= 6 &&
    v[1] <= 12 &&
    Number.isInteger(v[2]) &&
    v[2] >= 40 &&
    v[2] <= 120 &&
    !(v[2] % 5)
  let f = book.film
  if (
    !f ||
    !ok(f.v) ||
    !Array.isArray(f.plans) ||
    f.plans.length > 2 ||
    !f.plans.every(ok) ||
    ![0, 1, 2].includes(f.who) ||
    ![0, 1].includes(f.plan) ||
    !Number.isInteger(f.loss) ||
    f.loss < 0 ||
    f.loss > 120 ||
    typeof f.note !== 'string' ||
    typeof f.late !== 'boolean'
  )
    f = book.film = {
      v: filmBase.slice(),
      plans: [],
      loss: 0,
      late: false,
      note: '',
      plan: 0,
      who: 0,
      src: '',
    }
  return f
}
export function calculateFilm([cap, price, demand], loss = 0, late = false) {
  const rent = cap === 60 ? 260 : 400,
    remaining = Math.max(0, demand - loss),
    people = Math.min(cap, remaining),
    sales = price * people,
    cost = rent + 2 * people,
    net = sales - cost,
    min = Math.ceil((rent + 150) / (price - 2)),
    waiting = remaining - people,
    short = Math.max(0, rent - 300 - (late ? 0 : sales)),
    issues = []
  if (price > 10) issues.push('Ingresso acima do teto em ' + M(price - 10) + '.')
  if (short) issues.push('Faltam ' + M(short) + ' no dia do aluguel.')
  if (net < 150) issues.push('Faltam ' + M(150 - net) + ' para a reserva.')
  return { rent, people, sales, cost, net, min, waiting, short, issues }
}
export function filmCash(v, t, late) {
  const before = 300 + (late ? 0 : t.sales),
    available = before - t.rent
  return {
    before,
    available,
    final: 300 + t.net,
    limit: v[2] - t.min,
    possible: t.min <= v[0] && v[2] >= t.min,
  }
}
function filmCSV(f, saveTextVI) {
  const rows = [
    [
      'Plano',
      'Cenário',
      'Lugares',
      'Ingresso (R$)',
      'Procura',
      'Desistências',
      'Espectadores',
      'Sem vaga',
      'Receita (R$)',
      'Aluguel (R$)',
      'Custo variável (R$)',
      'Resultado (R$)',
      'Reserva exigida (R$)',
      'Público mínimo para a reserva',
      'Repasse',
      'Caixa inicial (R$)',
      'Antes do aluguel (R$)',
      'Falta no vencimento (R$)',
      'Caixa final projetado (R$)',
      'Cumpre os três critérios',
    ],
  ]
  for (const [j, v] of f.plans.entries())
    for (const base of [true, false]) {
      const loss = base ? 0 : f.loss,
        late = !base && f.late
      const t = calculateFilm(v, loss, late),
        c = filmCash(v, t, late)
      rows.push([
        'AB'[j],
        base ? 'Previsto' : 'Teste',
        ...v,
        Math.min(loss, v[2]),
        t.people,
        t.waiting,
        t.sales,
        t.rent,
        2 * t.people,
        t.net,
        150,
        t.min,
        late ? 'Depois do aluguel' : 'Antes do aluguel',
        300,
        c.before,
        t.short,
        c.final,
        t.issues.length ? 'Não' : 'Sim',
      ])
    }
  saveTextVI('comparacao-mostra-de-cinema', rows.map((row) => row.join(';')).join('\r\n'), 'csv')
}
function breakdownVA(v, t, late) {
  const c = filmCash(v, t, late)
  const lines = [
    ['Antes do aluguel', c.before],
    [t.short ? 'Falta no vencimento' : 'Após pagar o aluguel', t.short || c.available],
    ['Caixa final projetado', c.final],
  ]
  return (
    '<div class="cashVA">' +
    lines
      .map(
        ([name, value], i) =>
          '<span>' +
          name +
          '</span><b class="' +
          (i === 1 && t.short ? 'shortVA' : '') +
          '">' +
          M(value) +
          '</b>',
      )
      .join('') +
    '</div><div class="limitVA">' +
    (c.possible
      ? 'Para reservar R$ 150, são necessários ' +
        t.min +
        ' ingressos. ' +
        (c.limit
          ? 'A procura pode cair em até ' + c.limit + '.'
          : 'Não há margem para desistências.')
      : 'São necessários ' +
        t.min +
        ' ingressos. ' +
        (v[0] < t.min ? 'A sala é pequena demais.' : 'A procura inicial é insuficiente.')) +
    '</div>'
  )
}

function filmLabel(v, i) {
  return 'Plano ' + 'AB'[i] + ' · ' + v[0] + ' lugares · ' + M(v[1]) + ' · procura de ' + v[2]
}
function filmNote(f, i) {
  const v = f.plans[i],
    a = calculateFilm(v),
    b = calculateFilm(v, f.loss, f.late)
  return (
    filmLabel(v, i) +
    '. Aluguel de ' +
    M(a.rent) +
    '. Saldo previsto de ' +
    M(a.net) +
    '. No teste, ' +
    b.people +
    ' ingressos, receita de ' +
    M(b.sales) +
    ', custos de ' +
    M(b.cost) +
    ' e saldo de ' +
    M(b.net) +
    '. Pessoas sem lugar · ' +
    b.waiting +
    '. Repasse ' +
    (f.late ? 'após' : 'antes de') +
    ' pagar a sala. Caixa antes do aluguel de ' +
    M(filmCash(v, b, f.late).before) +
    '. Caixa final projetado de ' +
    M(300 + b.net) +
    '. ' +
    (b.issues.join(' ') || 'Atende aos três critérios.')
  )
}
function theater(v, a) {
  return (
    '<div class="theater"><small>TELA</small><div class="places" aria-hidden="true">' +
    range(v[0])
      .map((i) => '<i class="' + (i < a.people ? 'full' : '') + '"></i>')
      .join('') +
    '</div><b>' +
    a.people +
    ' de ' +
    v[0] +
    ' lugares ocupados · ' +
    a.waiting +
    ' sem lugar</b></div>'
  )
}

// O caderno e a prática livre são locais. Só o índice da investigação acompanha a resposta avaliada.
export function investigationIndex(n) {
  // Só o Visionário avalia a investigação: os testes e as metas dos casos próprios (revisão de 22/12/2026).
  return EXPERIMENTOS_VA[n] ? EXPERIMENTOS_VA[n][1].indexOf(METAS_VA[n]) : 3
}

// Os recados do teste usam os números do caso de cada faixa: a meta e o cálculo vêm do próprio teste.
export function pedidoDoTeste(n, testes, metas) {
  if (!testes[n]) return 'Compare as condições. Escolha a fonte que esclarece a mudança e registre.'
  const proprio = testes[n][7]?.pedido
  if (proprio) return proprio
  const naMeta = testes[n][5](metas[n])
  return (
    {
      6: 'Procure o menor aporte que leva a ' + naMeta + ' ou mais.',
      7: 'Procure a porcentagem de B que dá ' + naMeta + ', a mesma quantidade de A.',
      26: 'Procure a diferença de R$ 0.',
      44: 'Procure o primeiro mês em que a diferença é positiva.',
    }[n] || 'Ajuste o teste para a condição da pergunta e registre.'
  )
}
export function recadoDoTeste(n, testes, metas, x) {
  const [, , , fmt, , fn, , textos] = testes[n],
    meta = metas[n]
  if (textos?.pedido) return x < meta ? textos.antes : textos.depois
  if (n === 6)
    return x < meta
      ? 'Os quatro aportes ainda não cobrem a meta.'
      : 'A meta foi atingida. Teste se um aporte menor também funciona.'
  if (n === 7)
    return 'B ficou com ' + fn(x) + '. Compare com ' + fn(meta) + ' de A e ajuste a porcentagem.'
  if (n === 26)
    return x < meta
      ? 'O pagamento ficou abaixo do valor de hoje atualizado.'
      : 'O pagamento superou o valor equivalente. Procure o ponto de igualdade.'
  if (n === 44)
    return x < meta
      ? 'Os saldos ainda coincidem. Avance um mês.'
      : 'Já existe diferença. Volte até encontrar o primeiro mês em que ela aparece.'
  return 'Você testou ' + fmt(x) + '. Confira a condição pedida na pergunta e ajuste o valor.'
}
export function legendaDaLiberacao(teste, mes) {
  const limite = Math.max(...teste[1].filter((m) => teste[5](m) === 'A tempo'))
  return mes <= limite
    ? 'Liberação até o mês ' + limite + '.'
    : 'Atraso em meses · ' + (mes - limite)
}
export function mountAdvanced({
  $,
  btn,
  pic,
  ico,
  title,
  levels,
  games,
  progress,
  count,
  host,
  open,
  silence,
  speak,
  notice,
  pr,
  current,
  logbook,
  keepCase,
  save,
  syncProof,
  announceRead,
  tryIt,
  mountAdultAdvanced,
  mountStudy,
  menu,
  resetReason,
  ART,
}) {
  const DATA = games.map((g) => [g.title, g.img, null, g.original, g.skill])
  // Cada faixa usa os testes e as metas dos casos próprios dela (revisão de 22/12/2026): o Realizador os de
  // realizador-avancado-casos.js e o Visionário os de visionario-avancado-casos.js.
  const experiments = mountAdultAdvanced ? EXPERIMENTOS_RA : EXPERIMENTOS_VA
  const goalsVA = mountAdultAdvanced
    ? { ...goalsArquiteto, ...METAS_RA }
    : { ...goalsArquiteto, ...METAS_VA }
  const fontesVA = mountAdultAdvanced ? { ...practice.fontesVA, ...FONTES_RA } : practice.fontesVA
  const forecasts = games.map((g) => g.rounds[1].forecast)
  const vocab = [null, ...games.map((g) => g.words)]
  const evidenceSets = [null, ...games.map((g) => g.sources)]
  const storage = host.projectKey
    ? (mountAdultAdvanced ? 'zero.realizador.avancado.' : 'zero.visionario.avancado.') +
      host.projectKey
    : null
  const book = { entries: {}, done: progress.done, draft: progress.draft }
  function copy(e) {
    const text = (t) => (typeof t === 'string' ? t.slice(0, 700) : '')
    return {
      text: text(e.text),
      tests: Array.isArray(e.tests) ? e.tests.slice(-2).map(text) : [],
      audit: Array.isArray(e.audit) ? e.audit.slice(0, 4).map(Boolean) : [],
      guess: [1, 2].includes(e.guess) ? e.guess : 0,
      savedCase: text(e.savedCase),
      previousCase: text(e.previousCase),
      lastVerified: e.lastVerified === true,
      previousVerified: e.previousVerified === true,
    }
  }
  if (storage)
    try {
      const o = JSON.parse(sessionStorage.getItem(storage) || '{}')
      book.positionVA = setVA.includes(o.positionVA) ? o.positionVA : null
      book.answersVA = Object.fromEntries(
        Object.entries(o.answersVA || {}).filter(
          ([k, v]) =>
            setVA.includes(+k) &&
            String(+k) === k &&
            ((Number.isInteger(v) && v >= 0 && v <= 2) ||
              (typeof v === 'string' && v.length <= 16)),
        ),
      )
      book.retry = Object.fromEntries(
        Object.entries(o.retry || {}).filter(
          ([k, v]) => setVA.includes(+k) && String(+k) === k && v === 1,
        ),
      )
      book.review = Object.fromEntries(
        Object.entries(o.review || {}).filter(
          ([k, v]) => setVA.includes(+k) && String(+k) === k && [1, 2].includes(v),
        ),
      )
      book.film = o.film
      if (mountAdultAdvanced) {
        // O mapa lê todas as estrelas do servidor. A tentativa só informa as da atividade atual.
        if (host.screen === 'attempt' && Array.isArray(o.completed))
          for (const key of o.completed)
            if (typeof key === 'string' && safeKey(key) && !key.startsWith(host.game + '-'))
              book.done[key] = 1
        if (Number.isInteger(o.route) && o.route >= 0 && o.route < 4) book.route = o.route
        book.returnGoal = o.returnGoal === true
        if (Number.isInteger(o.reviewAt)) book.reviewAt = o.reviewAt
        book.practice = Object.fromEntries(
          Object.entries(o.practice || {}).filter(
            ([k, v]) => /^(?:r[0-9]{1,2}|[0-9]{1,2}-[01])$/.test(k) && v && typeof v === 'object',
          ),
        )
        book.application = Object.fromEntries(
          Object.entries(o.application || {}).filter(
            ([k, v]) =>
              Number.isInteger(+k) &&
              +k >= 1 &&
              +k <= 48 &&
              ((typeof v === 'string' && v.length <= 15) || [0, 1, 2].includes(v)),
          ),
        )
      }
      book.extra = Object.fromEntries(
        Object.entries(o.extra || {}).filter(
          ([k, val]) => /^(?:[1-9]|[1-3]\d|4[0-8])$/.test(k) && val === 1,
        ),
      )

      for (const [k, e] of Object.entries(o.entries || {}))
        if (safeKey(k) && e) book.entries[k] = copy(e)
    } catch {
      notice('Não foi possível ler o caderno nesta aba.')
    }
  function persist() {
    if (!storage) return
    const {
      entries,
      film,
      review,
      retry,
      answersVA,
      positionVA,
      extra,
      application,
      practice,
      reviewAt,
      route,
      returnGoal,
    } = book
    try {
      sessionStorage.setItem(
        storage,
        JSON.stringify({
          completed: mountAdultAdvanced ? Object.keys(book.done) : undefined,
          entries,
          film,
          review,
          retry,
          answersVA,
          positionVA,
          extra,
          application,
          practice,
          reviewAt,
          route,
          returnGoal,
        }),
      )
    } catch {
      notice('Não foi possível salvar nesta aba. Exporte os registros antes de sair.')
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
  const adult = mountAdultAdvanced?.({
    $,
    games,
    btn,
    ico,
    pic,
    title,
    pr,
    vOpen,
    xclose,
    vd,
    book,
    persist,
    speak,
    silence,
    cleanV,
    safeV,
    calculateFilm,
    logbook,
    save,
    resetReason,
    current,
    experiments,
    goalsVA,
    fontesVA,
    announceRead,
    createStudy: (advanced) =>
      mountStudy({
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
        localOK: () => !!storage,
        menu,
        current,
        advanced,
      }),
  })
  function finder() {
    // O Visionário tem jogos próprios (25/12/2026), então o tema de alguns números muda por faixa.
    const variavel = adult ? [23, 24, 38, 39, 40, 48] : [23, 24, 30, 38, 39, 40],
      fixa = [15, 16, 17, 18, 19, 20, 21, 22, 31, 32, 33, 34, 35, 36, 41, 46]
    if (adult) fixa.push(30, 37, 42)
    const macro = (i) => (variavel.includes(i) ? 3 : fixa.includes(i) ? 2 : 1)
    vOpen(
      'finder',
      'Buscar no percurso',
      `<div class="vHead"><div><small>MEU PERCURSO · ${Object.keys(book.done).length} DE 144 ESTRELAS</small><h2 tabindex="-1">Buscar atividades</h2></div>${xclose()}</div>
 <div class="vFilters"><input type="search" id="queryV" aria-label="Buscar tema ou número" placeholder="Ex. juros, Pix, FGC ou 43"><select id="macroV" aria-label="Filtrar por tema"><option value="0">Todos os temas</option><option value="1">Finanças básicas</option><option value="2">Renda fixa</option><option value="3">Renda variável</option></select><select id="progressV" aria-label="Progresso"><option value="0">Todo o percurso</option><option value="1">Para começar</option><option value="2">Em andamento</option><option value="3">Concluídas</option></select></div>
 <div class="notefilter"><span id="foundV" role="status"></span>${btn('reviewVA', 'Revisão · 20 questões') + btn('notesVI', ico('BookOpen') + ' Meus registros · ' + recordKeys().length)}</div><section id="findV"></section>`,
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
            ...vocab[id],
            ...(adult?.quizVA ?? quizVA)[idx],
            ...(adult?.study.questions(id) ?? []),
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
      if (e.key === 'Enter') {
        e.preventDefault()
        if (!e.repeat) area.querySelector('button')?.click()
      }
    }
    $('macroV').onchange = $('progressV').onchange = filter
    filter()
    q.focus()
  }
  function saveTextVI(name, t, ext = 'txt') {
    const a = document.createElement('a'),
      url = URL.createObjectURL(
        new Blob(['\uFEFF' + t], {
          type: ext === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8',
        }),
      )
    a.download = name + '.' + ext
    a.href = url
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  function recordKeys() {
    return Object.keys(book.entries)
      .filter((k) => {
        const e = book.entries[k]
        return e.text?.trim() || e.tests?.length || e.savedCase || e.guess || e.audit?.some(Boolean)
      })
      .sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b))
  }
  function noteListVI() {
    const ids = recordKeys()
    vOpen(
      'finder',
      'Meus registros',
      `<div class="vHead">${pic('book')}<div><small>CADERNO DE INVESTIGAÇÃO</small><h2 tabindex="-1">Meus registros</h2></div>${xclose()}</div>
 <p>${ids.length ? 'Escolha uma anotação para rever a estrela e seus testes.' : 'Abra uma atividade e use o Caderno para registrar um teste, uma previsão ou uma explicação.'}</p>
 ${
   ids.length
     ? '<section id="findV">' +
       ids
         .map((k) => {
           const [j, r] = k.split('-').map(Number),
             e = book.entries[k],
             desc =
               e.text?.trim() ||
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
 <div class="vFoot">${btn('finder', 'Buscar atividades') + (ids.length ? btn('exportVI', 'Salvar caderno (.txt)', 'primary') : '') + btn('projects', 'Meu projeto')}</div>`,
    )
  }
  function totalVI() {
    saveTextVI(
      'caderno-visionario-avancado',
      [
        'Educação Financeira · Visionário · Avançado',
        ...recordKeys().map((k) => proofV(book.entries[k], k)),
      ].join('\n\n'),
    )
  }

  function reviewVA() {
    const state = reviewState(),
      seen = Object.keys(state).length
    const resumeAt =
      book.positionVA && !state[book.positionVA] ? book.positionVA : setVA.find((j) => !state[j])
    const retry = setVA.filter((j) => state[j] === 2 || (!state[j] && book.retry?.[j]))
    const list = [
      ['Educação financeira básica', 0, 10],
      ['Renda fixa', 10, 18],
      ['Renda variável', 18, 20],
    ]
    vOpen(
      'project',
      'Revisão em 20 questões',
      `<div class="vHead">${pic('book')}<div><small>REVISÃO · ${seen} DE 20 RESOLVIDAS</small><h2 tabindex="-1">Qual tema praticar?</h2></div>${xclose()}</div><p class="vPrompt">Esta seleção usa as questões extras da biblioteca e a distribuição de temas do Nível 3 da OLITEF. É um treino livre, sem tempo ou nota oficial.</p>
 ${list
   .map(([title, first, end]) => {
     const ids = setVA.slice(first, end),
       finished = ids.filter((x) => state[x]),
       right = finished.filter((x) => state[x] === 1).length
     return `<section class="vTest groupVA"><h3>${title}</h3><div>${ids.map((j, k) => btn('revVA:' + j, first + k + 1 + (state[j] === 1 ? ' ✓' : state[j] === 2 ? ' ↻' : ''), state[j] === 1 ? 'good' : state[j] === 2 ? 'revised' : '', `aria-label="Questão ${first + k + 1} · ${DATA[j - 1][0]} · ${state[j] === 1 ? 'acerto direto' : state[j] === 2 ? 'resolvida após revisão' : 'para resolver'}"`)).join('')}</div><small>${right} na primeira tentativa · ${finished.length - right} após revisão · ${ids.length - finished.length} para resolver</small></section>`
   })
   .join('')}
 ${retry.length ? `<details class="revList"><summary>Para retomar · ${retry.length} ${retry.length === 1 ? 'tema' : 'temas'}</summary><p>Estas questões exigiram uma nova tentativa. Abra a atividade para investigar o motivo.</p>${retry.map((j) => btn('goV:' + j, 'Questão ' + (setVA.indexOf(j) + 1) + ' · ' + DATA[j - 1][0])).join('')}</details>` : ''}
 <div class="vFoot">${btn('finder', 'Buscar') + (seen || retry.length ? btn('newRound', 'Refazer revisão') : '') + btn('revVA:' + (resumeAt || 1), seen === 20 ? 'Rever questões' : seen || book.positionVA ? 'Continuar · ' + (setVA.indexOf(resumeAt) + 1) : 'Começar', 'primary')}</div>`,
    )
  }
  function reviewState() {
    if (!book.review) book.review = {}
    return book.review
  }
  function showNextVA(j) {
    const k = setVA.indexOf(j),
      state = reviewState()
    const next = setVA
      .slice(k + 1)
      .concat(setVA.slice(0, k))
      .find((id) => !state[id])
    const b = vd.querySelector('[data-do=verifyVA]')
    b.hidden = false
    b.textContent = next ? 'Próxima questão' : 'Ver revisão'
    b.onclick = () => (next ? extraVA(next, true) : reviewVA())
  }

  function proofV(e, k) {
    const [j, l] = k.split('-').map(Number),
      g = games[j - 1].rounds[l]
    return [
      j + ' · ' + DATA[j - 1][0] + ' · Estrela ' + (l + 1),
      g.q,
      e.guess ? 'Previsão · ' + forecasts[j - 1][0] + ' ' + forecasts[j - 1][e.guess] : '',
      ...(e.tests || []),
      g.ask || '',
      e.previousCase,
      e.savedCase,
      e.text,
      e.audit?.some(Boolean)
        ? 'Conferi · ' +
          ['titular', 'elegibilidade', 'grupo', 'margem global']
            .filter((_, i) => e.audit[i])
            .join(', ')
        : '',
    ]
      .filter(Boolean)
      .join('\n')
  }
  function extraVA(j, review = false) {
    if (review) {
      reviewState()
      book.positionVA = j
      book.answersVA ??= {}
      persist()
    }
    let revised = !!(review && book.retry?.[j])
    const remember = (x) => {
      if (review) {
        book.answersVA[j] = x
        persist()
      }
    }
    const [q, a, b, c, why, dica] = quizVA[j - 1],
      numeric = typeof a === 'number',
      choices = [a, b, c],
      offset = (j + Math.floor(j / 4)) % 3
    choices.push(...choices.splice(0, offset))
    const unit = [12, 25].includes(j) ? '%' : 'R$'
    vOpen(
      'project',
      review ? 'Revisão em 20 questões' : 'Outro cenário',
      `<div class="vHead">${pic(DATA[j - 1][1])}<div><small>${review ? 'REVISÃO · ' + (setVA.indexOf(j) + 1) + ' DE 20' : 'PRÁTICA EXTRA · ' + j + ' DE 48'}</small><h2 tabindex="-1">${review ? (setVA.indexOf(j) < 10 ? 'Finanças básicas' : setVA.indexOf(j) < 18 ? 'Renda fixa' : 'Renda variável') : 'Outro cenário'}</h2></div>${btn('hearQuiz', ico('Volume2'), 'cross', title('Ouvir questão')) + xclose()}</div>
 <p class="vPrompt">${safeV(q)}</p><div class="quizVA">${numeric ? '<label>Resposta em ' + unit + ' <input id="valueVA" inputmode="decimal" placeholder="0,00" maxlength="12"></label>' : choices.map((x, i) => btn('ansVA:' + i, safeV(x), '', pr(false))).join('')}</div>
 <p id="quizReply" role="status">Teste o que aprendeu. Esta prática não altera as estrelas.</p>
 <div class="vFoot">${(review ? btn('reviewVA', 'Ver revisão') : btn('close', 'Voltar')) + btn('verifyVA', 'Conferir', 'primary')}</div>`,
    )
    let pick = null
    const reply = $('quizReply'),
      buttons = [...vd.querySelectorAll('.quizVA button')]
    buttons.forEach((el, i) => {
      el.onclick = () => {
        pick = choices[i]
        remember(i)
        buttons.forEach((b, j) => {
          b.classList.toggle('active', i === j)
          b.setAttribute('aria-pressed', i === j)
        })
        reply.textContent = 'Confira sua escolha.'
        reply.className = ''
      }
    })
    if (review) {
      const last = book.answersVA[j]
      if (numeric && typeof last === 'string') $('valueVA').value = last
      if (!numeric && Number.isInteger(last)) buttons[last]?.click()
    }
    if (numeric)
      $('valueVA').oninput = () => {
        remember($('valueVA').value)
        reply.textContent = 'Confira o valor e a unidade.'
        reply.className = ''
      }
    if (numeric)
      $('valueVA').onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          if (!e.repeat) vd.querySelector('[data-do=verifyVA]').click()
        }
      }
    vd.querySelector('[data-do=hearQuiz]').onclick = () => speak([q, ...(numeric ? [] : choices)])
    vd.querySelector('[data-do=verifyVA]').onclick = () => {
      if (numeric) {
        const raw = $('valueVA').value.trim().replace(/\s/g, '')
        const t = unit === '%' ? raw.replace(/%$/, '') : raw.replace(/^R\$/i, '')
        const part = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(t) ? t.replaceAll('.', '') : t
        pick = /^\d+(?:[,.]\d{1,2})?$/.test(part) ? Number(part.replace(',', '.')) : null
        $('valueVA').setAttribute('aria-invalid', String(pick === null))
      }
      const right = pick === a
      reply.className = right ? 'good' : 'viWarn'
      reply.textContent = right
        ? 'Correto. ' + why
        : pick === null
          ? numeric
            ? 'Use um número com até duas casas decimais. Confira a unidade.'
            : 'Escolha uma opção.'
          : 'Tente de novo. ' +
            (dica ??
              (numeric
                ? {
                    8:
                      pick === 500
                        ? 'O desconto incide sobre o novo preço. Quanto são 20% de R$ 600?'
                        : 'Primeiro aumente o valor em 20%. Depois multiplique por 0,80.',
                    10: 'O saldo cresceu por três multiplicações. Desfaça uma por vez, dividindo por 1,10.',
                    12: 'Divida 1,10 por 1,05. Subtraia 1 e converta o resultado em porcentagem.',
                  }[j]
                : vocab[j][2]))
      if (!right && pick !== null) {
        revised = true
        if (review) {
          book.retry ??= {}
          book.retry[j] = 1
          persist()
        }
      }
      if (right) {
        if (review) delete book.answersVA[j]
        book.extra ??= {}
        book.extra[j] = 1
        persist()
        reply.textContent +=
          '  •  ' + Object.keys(book.extra).length + ' de 48 cenários resolvidos.'
        vd.querySelector('[data-do=verifyVA]').hidden = true
        buttons.forEach((b) => {
          b.disabled = true
        })
        if (numeric) $('valueVA').disabled = true
        if (review) {
          book.review[j] ??= revised ? 2 : 1
          persist()
          reply.textContent = 'Correto. ' + why
          showNextVA(j)
        }
        const next = vd.querySelector(review ? '[data-do=verifyVA]' : '.vFoot [data-do=close]')
        next.focus({ preventScroll: true })
      }
      ;(right ? vd.querySelector('.vFoot') : reply).scrollIntoView({ block: 'nearest' })
    }
  }
  function actionVA(str) {
    if (adult?.handle(str)) return true
    const [a, b] = str.split(':'),
      i = +b
    if (a === 'reviewVA') reviewVA()
    else if (a === 'revVA' && setVA.includes(i)) extraVA(i, true)
    else if (a === 'newRound')
      vOpen(
        'project',
        'Refazer revisão',
        '<h2 tabindex="-1">Refazer as 20 questões?</h2><p>Apenas o resultado da revisão será apagado. O mapa, o caderno e o projeto continuam salvos.</p><div class="vFoot">' +
          btn('reviewVA', 'Manter') +
          btn('resetRound', 'Refazer', 'primary') +
          '</div>',
      )
    else if (a === 'resetRound') {
      book.review = {}
      book.retry = {}
      book.positionVA = null
      book.answersVA = {}
      persist()
      reviewVA()
    } else if (a === 'finder') finder()
    else if (a === 'goV') {
      vd.close()
      open(i)
    } else if (a === 'notesVI') noteListVI()
    else if (a === 'exportVI') totalVI()
    else if (a === 'noteVI' && safeKey(b)) {
      const j = +b.split('-')[0]
      vOpen(
        'finder',
        'Registro do caderno',
        '<div class="vHead"><h2 tabindex="-1">Meu registro</h2>' +
          xclose() +
          '</div><p style="white-space:pre-line;overflow-wrap:anywhere">' +
          safeV(proofV(book.entries[b], b)) +
          '</p><div class="vFoot">' +
          btn('notesVI', 'Meus registros') +
          btn('goV:' + j, 'Abrir atividade', 'primary') +
          '</div>',
      )
    } else if (a === 'other') extraVA(current().n)
    else if (a === 'projects') film(adult && [1, 2].includes(book.film?.page) ? book.film.page : 0)
    else if (a === 'tryIt') {
      silence()
      const { n, m } = current()
      investigate(n, m)
    } else if (a === 'readTestVI') {
      const { n, m } = current(),
        t = experiments[n]
      speak([
        m.ask,
        t[6],
        'Mude uma condição e registre o resultado antes de defender sua decisão.',
      ])
    } else if (['verifyVA', 'ansVA', 'hearQuiz', 'hearFilm'].includes(a)) return true
    else return false
    return true
  }

  function film(step = 0) {
    const f = filmData(book)
    if (f.plans.length < 2) step = 0
    if (adult) {
      f.page = step
      persist()
    }
    const intro = `<div class="vHead">${pic(adult ? 'cinemaRA' : 'ticket' in ART ? 'ticket' : 'graph')}<div><small>MEU PROJETO · MOSTRA DE CINEMA</small><h2 tabindex="-1">${['Qual sala reservar?', 'E se o público cair?', 'Parecer para a escola'][step]}</h2></div>${btn('hearFilm', ico('Volume2'), 'cross', title('Ouvir instruções')) + xclose()}</div>
 <div class="vSteps">${['Planejar', 'Comparar', 'Defender'].map((x, i) => btn('film:' + i, i + 1 + ' · ' + x, i === step ? 'primary' : '', pr(i === step) + (i && f.plans.length < 2 ? ' disabled' : ''))).join('')}</div>`
    const open = (body) => {
      vOpen('project', 'Mostra de cinema', intro + body)
      vd.querySelectorAll('[data-do^="film:"]').forEach((b, i) => {
        b.onclick = () => film(i)
      })
      vd.querySelector('[data-do=hearFilm]').onclick = () => speak(filmLines[step])
    }
    if (step === 0) {
      open(`<p class="vPrompt">O grêmio tem <b>R$ 300</b> em caixa. O ingresso pode custar até <b>R$ 10</b>. Depois dos custos, a mostra deve render ao menos <b>R$ 150</b>.</p>
 <div class="vGrid"><div class="vControls">
 <strong>Aluguel da sala</strong><div class="rooms">${[60, 100].map((v, i) => btn('room:' + v, v + ' lugares<br>' + M(i ? 400 : 260), '', pr(f.v[0] === v))).join('')}</div>
 ${['Preço do ingresso', 'Procura prevista'].map((x, i) => `<label>${x}<output id="filmOut${i}"></output><input type="range" id="filmRange${i}" min="${i ? 40 : 6}" max="${i ? 120 : 12}" step="${i ? 5 : 1}" value="${f.v[i + 1]}"></label>`).join('')}
 <small>O dinheiro da venda entra antes do aluguel. Ao fim da sessão, a escola paga R$ 2 por espectador.</small></div>
 <div class="vSheet"><div id="seats"></div><div id="vLedger"></div><div id="vStatus" role="status"></div></div></div>
 <div id="vSaved"></div><div class="vFoot">${btn('clearFilm', 'Reiniciar') + btn('keepFilm', 'Guardar plano A', 'primary') + btn('compareFilm', 'Comparar')}</div>`)
      const save = vd.querySelector('[data-do=keepFilm]'),
        compare = vd.querySelector('[data-do=compareFilm]'),
        rooms = vd.querySelectorAll('.rooms button')
      const draw = () => {
        const v = f.v,
          a = calculateFilm(v)
        rooms.forEach((b, i) => {
          b.classList.toggle('active', v[0] === [60, 100][i])
          b.setAttribute('aria-pressed', v[0] === [60, 100][i])
        })
        ;[M(v[1]), v[2] + ' pessoas'].forEach((t, i) => {
          $('filmOut' + i).textContent = t
          $('filmRange' + i).setAttribute('aria-valuetext', t)
        })
        $('seats').innerHTML = theater(v, a)
        $('vLedger').innerHTML = [
          ['Receita · ' + a.people + ' × ' + M(v[1]), a.sales],
          ['Custo · ' + M(a.rent) + ' + ' + a.people + ' × R$ 2', a.cost],
          ['Saldo da mostra', a.net],
        ]
          .map(([l, x]) => '<div><span>' + l + '</span><b>' + M(x) + '</b></div>')
          .join('')
        $('vStatus').textContent =
          (a.issues.join(' ') || 'Plano viável.') +
          ' ' +
          (a.min > v[0]
            ? 'A sala cheia não cobre a meta.'
            : 'Público mínimo para a meta · ' + a.min + '.')
        $('vStatus').classList.toggle('viWarn', !!a.issues.length)
        $('vSaved').innerHTML =
          f.plans.map(filmLabel).join('<br>') || 'Guarde dois planos diferentes para comparar.'
        const j = f.plans.findIndex((p) => same(p, v))
        save.disabled = j >= 0
        save.textContent =
          j >= 0
            ? 'Plano ' + 'AB'[j] + ' guardado'
            : f.plans.length === 2
              ? 'Substituir plano…'
              : 'Guardar plano ' + 'AB'[f.plans.length]
        compare.disabled = f.plans.length < 2
        persist()
      }
      rooms.forEach((b, i) => {
        b.onclick = () => {
          f.v[0] = [60, 100][i]
          draw()
        }
      })
      for (let i = 0; i < 2; i++)
        $('filmRange' + i).oninput = () => {
          f.v[i + 1] = +$('filmRange' + i).value
          draw()
        }
      const keep = (i) => {
        f.plans[i] = f.v.slice()
        f.loss = Math.min(f.loss, Math.max(...f.plans.map((v) => v[2])))
        persist()
        if (f.plans.length === 2) film(1)
        else draw()
      }
      save.onclick = () => {
        if (f.plans.length < 2) return keep(f.plans.length)
        $('vSaved').innerHTML =
          'Qual plano substituir? ' +
          [0, 1].map((j) => btn('replaceFilm:' + j, 'Plano ' + 'AB'[j])).join(' ')
        $('vSaved')
          .querySelectorAll('button')
          .forEach((b, j) => {
            b.onclick = () => keep(j)
          })
      }
      compare.onclick = () => film(1)
      vd.querySelector('[data-do=clearFilm]').onclick = () => {
        vOpen(
          'project',
          'Reiniciar a mostra',
          '<h2 tabindex="-1">Excluir os planos e o parecer?</h2><p>Seu caderno e suas estrelas serão mantidos.</p><div class="vFoot">' +
            btn('cancelFilm', 'Cancelar', 'primary') +
            btn('resetFilm', 'Excluir e reiniciar') +
            '</div>',
        )
        vd.querySelector('[data-do=cancelFilm]').onclick = () => film()
        vd.querySelector('[data-do=resetFilm]').onclick = () => {
          book.film = null
          persist()
          film()
        }
      }
      draw()
    } else if (step === 1) {
      open(`<p>Reserva mínima de <b>R$ 150</b>, ingresso até <b>R$ 10</b> e <b>R$ 300</b> em caixa. O que muda se as vendas entrarem mais tarde?</p>
 <div class="filmLoss"><label for="loss">Queda na procura</label>${btn('lessLoss', ico('Minus'), '', title('Uma desistência a menos'))}<input id="loss" type="range" min="0" max="${Math.max(...f.plans.map((v) => v[2]))}" value="${f.loss}">${btn('moreLoss', ico('Plus'), '', title('Uma desistência a mais'))}<output id="lost"></output></div>
 <label class="late"><input id="late" type="checkbox" ${f.late ? 'checked' : ''}> O repasse das vendas só chega depois do aluguel.</label>
 <div class="vGrid filmCompare">${f.plans.map((v, i) => `<div class="vTest"><div><h3>Plano ${'AB'[i]}</h3><b>${filmLabel(v, i).split(' · ').slice(1).join(' · ')}</b></div><div id="sim${i}"></div><div class="stressActions">${btn('fixFilm:' + i, 'Ajustar ' + 'AB'[i]) + (filmCash(v, calculateFilm(v), false).possible ? btn('limit:' + i, 'Testar limite', '', title('Testar a maior queda compatível com a reserva do plano ' + 'AB'[i])) : '')}</div></div>`).join('')}</div><div id="deltaVA" role="status" class="vTip"></div><details class="annexVA"><summary>Como conferir o caixa e a reserva?</summary><p id="howVA"></p></details><div class="vFoot">${btn('backFilm', 'Voltar') + btn('csvFilm', 'Salvar dados (.csv)') + btn('nextFilm', 'Escrever parecer', 'primary')}</div>`)
      function stress() {
        f.loss = +$('loss').value
        f.late = $('late').checked
        vd.querySelector('[data-do=lessLoss]').disabled = !f.loss
        vd.querySelector('[data-do=moreLoss]').disabled = f.loss === +$('loss').max
        $('lost').textContent = f.loss + (f.loss === 1 ? ' pessoa' : ' pessoas')
        const [a, b] = f.plans.map((v, i) => {
          const t = calculateFilm(v, f.loss, f.late)
          $('sim' + i).innerHTML =
            theater(v, t) +
            '<div>Resultado previsto · ' +
            M(calculateFilm(v).net) +
            '</div><strong>Após a queda · ' +
            M(t.net) +
            '</strong>' +
            breakdownVA(v, t, f.late) +
            '<div class="vTip ' +
            (t.issues.length ? 'viWarn' : '') +
            '">' +
            (t.issues.join(' ') || 'Atende aos três critérios.') +
            '</div>'
          return t
        })
        $('loss').setAttribute('aria-valuetext', $('lost').textContent)
        $('howVA').textContent =
          'O teste reduz a procura dos dois planos até o mínimo de zero. Quem estava sem vaga pode ocupar um lugar liberado. A reserva vem apenas do resultado da mostra. O caixa final projetado supõe que foi possível realizar a sessão.' +
          '\n\n' +
          [a, b]
            .map(
              (t, i) =>
                'Plano ' +
                'AB'[i] +
                ' · ' +
                t.people +
                ' × ' +
                M(f.plans[i][1] - 2) +
                ' após o custo por pessoa, menos ' +
                M(t.rent) +
                ' de aluguel = ' +
                M(t.net) +
                '. Caixa final = R$ 300 + (' +
                M(t.net) +
                ') = ' +
                M(300 + t.net) +
                '.',
            )
            .join('\n')
        updateCurve?.()
        $('deltaVA').textContent =
          (a.net === b.net
            ? 'Os saldos empatam.'
            : 'O plano ' +
              (a.net > b.net ? 'A' : 'B') +
              ' deixa ' +
              M(Math.abs(a.net - b.net)) +
              ' a mais.') +
          ' ' +
          (a.issues.length && b.issues.length
            ? 'Nenhum dos planos cumpre os três critérios. Ajuste um deles.'
            : a.issues.length || b.issues.length
              ? 'Só o plano ' + (a.issues.length ? 'B' : 'A') + ' cumpre os três critérios.'
              : 'Ambos cumprem os critérios. Compare também as vagas.')
        persist()
      }
      const updateCurve = adult?.demandRA(f, stress)
      $('loss').oninput = $('late').onchange = stress
      vd.querySelector('[data-do=lessLoss]').onclick = () => {
        $('loss').stepDown()
        stress()
      }
      vd.querySelector('[data-do=moreLoss]').onclick = () => {
        $('loss').stepUp()
        stress()
      }
      vd.querySelector('[data-do=csvFilm]').onclick = () => filmCSV(f, saveTextVI)
      vd.querySelectorAll('[data-do^="limit:"]').forEach((b) => {
        b.onclick = () => {
          const i = +b.dataset.do.at(-1),
            v = f.plans[i]
          $('loss').value = v[2] - calculateFilm(v).min
          stress()
          $('deltaVA').textContent =
            'No limite de ' +
            f.loss +
            ' desistências, o plano ' +
            'AB'[i] +
            ' ainda cobre a reserva. Com mais uma, o resultado seria ' +
            M(calculateFilm(v, f.loss + 1, f.late).net) +
            '. ' +
            $('deltaVA').textContent
          $('loss').focus()
          $('loss').scrollIntoView({ block: 'center' })
        }
      })
      vd.querySelectorAll('[data-do^="fixFilm:"]').forEach((b, i) => {
        b.onclick = () => {
          f.v = f.plans[i].slice()
          film()
        }
      })
      vd.querySelector('[data-do=backFilm]').onclick = () => film()
      vd.querySelector('[data-do=nextFilm]').onclick = () => film(2)
      stress()
    } else {
      const keys = recordKeys()
      open(`<div class="vChoose"><label>Destinatário<select id="whoVA">${filmRoles.map((x, i) => '<option value="' + i + '">' + x + '</option>').join('')}</select></label><label>Minha proposta<select id="planVA"><option value="0">Plano A</option><option value="1">Plano B</option></select></label></div><div id="proofVA" class="vTip"></div>
 <label class="vWriting">Parecer<textarea id="memoVA" rows="3" maxlength="850" placeholder="Defendo… O dado mais importante é… Se a procura ou o prazo mudar, eu…"></textarea></label>
 ${keys.length ? '<label>Anexar registro<select id="srcVA"><option value="">Sem anexo</option>' + keys.map((k) => '<option value="' + k + '">' + safeV(proofV(book.entries[k], k).split('\n')[0]) + '</option>').join('') + '</select></label>' : ''}
 <details id="previewAnnex" class="annexVA" hidden><summary>Ver registro anexado</summary><p></p></details><small>Use dados fictícios. Você também pode defender o plano oralmente. O texto fica nesta aba.</small>
 <div class="vFoot">${btn('revFilm', 'Comparar') + btn('checkFilm', 'Conferir plano', 'primary') + btn('exportFilm', 'Salvar parecer (.txt)')}</div><div id="vCheck" role="status"></div>`)
      $('whoVA').value = f.who
      $('planVA').value = f.plan
      $('memoVA').value = f.note
      if ($('srcVA')) $('srcVA').value = keys.includes(f.src) ? f.src : ''
      function edit() {
        f.plan = +$('planVA').value
        f.who = +$('whoVA').value
        f.note = $('memoVA').value
        f.src = $('srcVA')?.value || ''
        $('previewAnnex').hidden = !f.src
        $('previewAnnex').querySelector('p').textContent = f.src
          ? proofV(book.entries[f.src], f.src)
          : ''
        $('proofVA').textContent =
          filmNote(f, f.plan) +
          ' ' +
          [
            'Quem pode ficar sem lugar?',
            'Como pagar a sala no prazo?',
            'Qual é o risco de perder público?',
          ][f.who]
        $('vCheck').textContent = ''
        persist()
      }
      $('planVA').onchange = $('whoVA').onchange = $('memoVA').oninput = edit
      if ($('srcVA')) $('srcVA').onchange = edit
      vd.querySelector('[data-do=revFilm]').onclick = () => film(1)
      vd.querySelector('[data-do=checkFilm]').onclick = () => {
        const a = calculateFilm(f.plans[f.plan], f.loss, f.late)
        $('vCheck').textContent = a.issues.length
          ? a.issues.join(' ') + ' Reveja as condições antes de confirmar.'
          : 'Plano viável neste teste. Explique o que faria você trocar de sala. Discuta a justificativa com a turma.'
        $('vCheck').className = a.issues.length ? 'viWarn' : 'good'
      }
      vd.querySelector('[data-do=exportFilm]').onclick = () =>
        saveTextVI(
          'parecer-mostra-de-cinema',
          [
            filmRoles[f.who] + ' · Mostra de cinema',
            'Caixa inicial de R$ 300. Teto de R$ 10 por ingresso. Reserva mínima de R$ 150. Custo por espectador de R$ 2.',
            'Queda de público · ' +
              f.loss +
              '. Repasse ' +
              (f.late ? 'após' : 'antes de') +
              ' pagar o aluguel.',
            filmNote(f, 0),
            filmNote(f, 1),
            'Escolha · Plano ' + 'AB'[f.plan],
            f.note.trim() || 'Defesa oral',
            f.src ? 'Caderno\n' + proofV(book.entries[f.src], f.src) : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        )
      edit()
    }
  }

  function investigate(n, m) {
    function decisionFiles() {
      const d = $('library'),
        info = evidenceSets[n],
        entry = logbook(),
        sources = fontesVA[n]
      d.setAttribute('aria-label', 'Investigar o caso')
      const idx = entry.probe?.slice() || [0, -1],
        order = [2, 15, 17, 20, 24, 28, 32, 34, 36, 39].includes(n) ? [1, 0] : [0, 1]
      const labels = [info.slice(1, 3), sources.slice(0, 2)]
      const prompt = 'Qual evidência ajuda a responder?'
      d.innerHTML = `<div class="wordTitle">${pic(DATA[n - 1][1])}<div><small>Cenário fictício · ${n}</small><h2 tabindex="-1" autofocus>${info[0]}</h2></div></div><p>${m.ask}</p><div class="sourcesLab">${['O que muda', prompt].map((name, i) => `<section><small>${name}</small><div class="filePick">${(i ? order : [0, 1]).map((j) => `<button data-source="${i}-${j}">${labels[i][j]}</button>`).join('')}</div><p aria-live="polite"></p></section>`).join('')}</div><div class="wordActions">${btn('readFile', ico('Volume2') + ' Ouvir') + btn('capture', ico('BookOpen') + ' Registrar') + btn('close', 'Voltar', 'primary')}</div>`
      registerGuide(d)
      const reg = d.querySelector('[data-do=capture]')
      const clue = () =>
        idx[1] === -1 ? 'Escolha uma fonte para conferir a mudança.' : idx[1] ? info[7] : sources[2]
      function view() {
        for (const [i, section] of [...d.querySelectorAll('.sourcesLab section')].entries()) {
          section.querySelectorAll('button').forEach((b) => {
            const j = +b.dataset.source.at(-1)
            b.classList.toggle('active', idx[i] === j)
            b.setAttribute('aria-pressed', idx[i] === j)
            b.onclick = () => {
              silence()
              idx[i] = j
              entry.probe = idx.slice()
              keepCase()
              view()
            }
          })
          section.querySelector('p').textContent = i ? clue() : info[3 + idx[0]]
        }
        reg.innerHTML = ico('BookOpen') + ' Registrar'
        guideVA()
      }
      view()
      reg.onclick = () => {
        if (idx[1] === -1) {
          const falta = 'Falta escolher a fonte que confere a mudança.'
          if (adult) adult.drawStepsRA(taskVA, falta)
          else $('testNotice').textContent = falta
          return
        }
        retain(
          labels[0][idx[0]] +
            ' · ' +
            info[3 + idx[0]] +
            ' Fonte · ' +
            sources[idx[1]] +
            '. ' +
            clue(),
          idx[0] * 2 + idx[1],
          idx[0] === 0 ? 'Consulte a nova condição para verificar o que mudou.' : sources[2],
        )
      }
      d.querySelector('[data-do=readFile]').onclick = () =>
        speak([
          info[0],
          m.ask,
          labels[0][idx[0]],
          info[3 + idx[0]],
          prompt,
          ...order.map((j) => sources[j]),
          clue(),
        ])
      d.showModal()
      d.scrollTop = 0
    }
    function retain(line, index, retry) {
      if (adult) {
        const t = experiments[n]
        if (!t) return adult.evidenceRA(index >> 1, line, index % 2 ? '' : fontesVA[n][2], taskVA)
        const [label, items, initial, format, result, fn] = t
        const value = items[index],
          base = index === initial
        return adult.evidenceRA(
          base ? 0 : 1,
          label + ' · ' + format(value) + '. ' + result + ' · ' + fn(value) + '.',
          base || value === goalsVA[n] ? '' : retryVA(),
          taskVA,
        )
      }
      const e = logbook(),
        verified = index === investigationIndex(n)
      if (verified) e.investigation = index
      if (e.savedCase !== line) {
        e.previousCase = e.savedCase || ''
        e.previousVerified = !!e.lastVerified
        e.savedCase = line
      }
      e.lastVerified = verified
      e.verified = verified || !!e.previousVerified
      keepCase()
      save()
      vd.querySelector('[data-do=close]').textContent = e.verified ? 'Decidir' : 'Voltar'
      $('testNotice').textContent = verified
        ? 'Teste conferido. Volte à decisão e use o resultado.'
        : (e.verified ? 'O teste anterior continua válido. ' : 'Registro feito. ') +
          (retry || retryVA())
      $('testNotice').classList.toggle('good', verified)
      syncProof()
      const b = vd.querySelector('[data-do=capture]')
      b.textContent = 'Registrado ✓'
      announceRead('Teste registrado no caderno.')
    }
    function retryVA() {
      return recadoDoTeste(n, experiments, goalsVA, experiments[n][1][+$('trialRange').value])
    }

    function trialTools() {
      const d = $('library'),
        entry = logbook(),
        el = $('trialRange')
      const [label, items, initial, format, result, fn] = experiments[n]
      const more = d.querySelector('.wordActions')
      registerGuide(d)
      more.dataset.trial = '1'
      more.insertAdjacentHTML(
        'afterbegin',
        btn('readTestVI', ico('Volume2'), '', title('Ouvir o teste')),
      )
      d.querySelector('.trial section').insertAdjacentHTML('afterend', '<div id="viCompare"></div>')
      const update = () => {
        guideVA()
        $('viCompare').innerHTML = graphVA(items, initial, +el.value, fn, format)
      }
      more.insertAdjacentHTML('afterbegin', btn('capture', ico('BookOpen') + ' Registrar'))
      const button = more.querySelector('[data-do=capture]')
      more.classList.add('trialKeys')
      button.onclick = () =>
        retain(
          label +
            ' · ' +
            format(items[initial]) +
            ' → ' +
            format(items[+el.value]) +
            '. ' +
            result +
            ' · ' +
            fn(items[initial]) +
            ' → ' +
            fn(items[+el.value]) +
            '.',
          +el.value,
        )
      const refresh = () => {
        silence()
        update()
        entry.axis = +el.value
        keepCase()
        if (!adult) button.innerHTML = ico('BookOpen') + ' Registrar'
      }
      const previous = el.oninput
      el.oninput = () => {
        previous()
        refresh()
      }
      for (const control of [$('fewer'), $('more'), more.querySelector('[data-do=resetTry]')]) {
        const original = control.onclick
        control.onclick = () => {
          original()
          refresh()
        }
      }
      if (Number.isInteger(entry.axis) && entry.axis >= 0 && entry.axis < items.length) {
        el.value = entry.axis
        previous()
      }
      update()
    }
    function taskVA() {
      return pedidoDoTeste(n, experiments, goalsVA)
    }
    function registerGuide(d) {
      d.querySelector('[data-do=close]').textContent = logbook().verified ? 'Decidir' : 'Voltar'
      d.querySelector('.wordActions').insertAdjacentHTML(
        'beforebegin',
        '<div role="status" id="testNotice"></div>',
      )
    }
    function guideVA() {
      if (adult) return adult.drawStepsRA(taskVA)
      const notice = $('testNotice')
      notice.textContent = taskVA()
      notice.classList.remove('good')
    }
    function graphVA(items, initial, i, fn, format) {
      // Só o teste de datas (jogo 46 do Realizador) responde com palavras no lugar de um número.
      if (items.some((x) => fn(x) === 'A tempo'))
        return '<small>' + legendaDaLiberacao(experiments[n], items[i]) + '</small>'
      const v = items.map((x) =>
        Number(
          fn(x)
            .replaceAll('.', '')
            .replace(',', '.')
            .replace(/[^\d.-]/g, ''),
        ),
      )
      const max = Math.max(0, ...v),
        min = Math.min(0, ...v),
        top = max - min || 1,
        zero = (max / top) * 46 + 4
      const delta = roundVA(v[i] - v[initial]),
        unit = fn(items[i])
      const diffLabel =
        delta === 0
          ? 'Sem variação'
          : (delta > 0 ? 'Aumento de ' : 'Queda de ') +
            (unit.includes('%')
              ? num(Math.abs(delta)) + ' p.p.'
              : items.some((x) => fn(x).endsWith(' mil'))
                ? mil(Math.abs(delta))
                : unit.includes('R$')
                  ? M(Math.abs(delta))
                  : num(Math.abs(delta)) + ' ' + (experiments[n][7]?.unidade ?? 'peças'))
      return (
        '<div class="vaGraph"  aria-hidden="true"><svg viewBox="0 0 300 56" preserveAspectRatio="none"><path d="M0 ' +
        zero +
        'H300" stroke="#6d80a1" stroke-dasharray="3 2"/>' +
        v
          .map((x, k) => {
            const step = 300 / items.length,
              h = (Math.abs(x) * 46) / top
            return (
              '<rect x="' +
              (step * k + step * 0.14) +
              '" width="' +
              step * 0.72 +
              '" y="' +
              (x > 0 ? zero - h : zero) +
              '" rx="2" height="' +
              Math.max(h, 2) +
              '" fill="' +
              (i === k ? '#245dfa' : initial === k ? '#08a481' : '#c6d6f6') +
              '"><title>' +
              format(items[k]) +
              ' → ' +
              fn(items[k]) +
              '</title></rect>'
            )
          })
          .join('') +
        '</svg></div><small class="axisVA"><span>' +
        format(items[0]) +
        '</span><b>' +
        diffLabel +
        '</b><span>' +
        format(items.at(-1)) +
        '</span></small>'
      )
    }

    if (evidenceSets[n]) decisionFiles()
    else {
      tryIt()
      trialTools()
    }
  }
  return {
    adult,
    study: adult?.study,
    projectAction: actionVA,
    sync,
    read: (k) => book.entries[k],
    download: (k, e) => saveTextVI('caderno-atividade-' + k, proofV(e, k)),
  }
}
