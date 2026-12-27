import {
  advancedDemos,
  advancedGames,
  constructorDemos as basicDemos,
  constructorGames as basicGames,
  intermediateDemos,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import {
  CASO_DA_BASE,
  CASO_DA_COLECAO,
  CASO_DAS_PARTES,
  CASO_DO_BILHETE,
  CASO_DO_GRAFICO,
  CASO_DO_MENOR_SALDO,
  CASO_DO_PRAZO,
  CASO_DO_TROCO,
  CASO_DOS_RECIBOS,
} from '@sistemazero/core/activity-games/exemplos-financas'
import {
  inventorAdvancedGames,
  inventorDemos,
  inventorGames,
  inventorIntermediateGames,
} from '@sistemazero/core/activity-games/inventor-financas'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import {
  cadernoDePalavras,
  diarioDeTestes,
  paraOAdulto,
  testesGuardados,
} from '../moldura-das-financas/diario'
import { graficoDeJuros } from '../moldura-das-financas/juros'
import { escolhasDaRodada, palcoDoQuadro, telaDoQuadro } from '../moldura-das-financas/quadro'
import { caixaDosRecibos, quadroDeValores } from '../moldura-das-financas/recibos'
import { abrirTela } from '../moldura-das-financas/tela'
import images from '../vila/art.json'
import IC from '../vila/icons.json'
import { arquitetoStyles, mountArquiteto } from './arquiteto'
import { mountInvestigation } from './arquiteto-intermediario'
import { advancedBoard, advancedModel, advancedStyles } from './avancado'
import { cenaDaParada, nomeDoDiario, ondeFica } from './edicoes'
import { feito } from './feito'
import { chaveDoCaderno } from './guardado'
import {
  extraArt,
  extraStyles,
  intermediateBoard,
  intermediateModel,
  readData,
  wordStyles,
} from './intermediario'
import {
  detail,
  inventorArt,
  inventorBoard,
  inventorModel,
  inventorSpeech,
  inventorStyles,
  miniLab,
} from './inventor'
import {
  labModel,
  labSnapshot,
  labSpeech,
  labStyles,
  labView,
  ledgerView,
  mug,
  pinCard,
  resultOf,
} from './inventor-avancado'
import {
  detailNotes,
  drift,
  flightOfTrade,
  investigationLab,
  investigationStyles,
  timelineTable,
  tradeAfter,
} from './investigacoes'
import { styles } from './styles'

const ART = Object.fromEntries(
  Object.entries({
    ...images,
    ...extraArt,
    ...inventorArt,
    mug,
    backpack:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="45" y="7" width="30" height="31" rx="11" fill="none"/><rect x="9" y="62" width="102" height="39" rx="10" fill="#2399da"/><path d="M22 98V53C22 8 98 8 98 53V98Q98 111 86 111H34Q22 111 22 98Z" fill="#59bafe"/><path d="M32 55Q32 32 58 32" fill="none" stroke="#fff"/><rect x="32" y="65" width="56" height="36" rx="10" fill="#ffbc33"/><path d="M33 77H87M74 77V84"/><rect x="51" y="41" width="18" height="14" rx="3" fill="#fff"/></svg>',
  }).map(([k, v]) => [
    k,
    v.startsWith('data:') ? v : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v),
  ]),
)
const escapeText = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const cash = (x) =>
  x.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/,00$/, '')
const M = (x) => 'R$ ' + x
// O preço de cada dia, em uma linha. Os preços ao lado são os da escala.
function linhaDoPreco(precos) {
  const passo = Math.max(...precos) > 12 ? 5 : 2,
    piso = Math.floor((Math.min(...precos) - 1) / passo) * passo,
    teto = Math.ceil((Math.max(...precos) + 1) / passo) * passo,
    px = (i) => 62 + i * 60,
    py = (v) => 122 - ((v - piso) / (teto - piso)) * 108,
    linhas = Array.from({ length: (teto - piso) / passo + 1 }, (_, i) => piso + i * passo)
  return (
    '<svg viewBox="0 0 324 146" width="100%" role="img" aria-label="Preço em cada dia. ' +
    precos.map((v, i) => 'Dia ' + (i + 1) + ', ' + M(v)).join('. ') +
    '." font-size="13" font-weight="800">' +
    linhas
      .map(
        (v) =>
          `<path d="M42 ${py(v)}H318" stroke="#d3def4"/><text x="37" y="${py(v) + 4}" text-anchor="end" fill="#33415f">${M(v)}</text>`,
      )
      .join('') +
    `<polyline points="${precos.map((v, i) => px(i) + ',' + py(v)).join(' ')}" fill="none" stroke="#265eff" stroke-width="4" stroke-linejoin="round"/>` +
    precos
      .map(
        (v, i) =>
          `<circle cx="${px(i)}" cy="${py(v)}" r="6" fill="#265eff" stroke="#fff" stroke-width="2"/><text x="${px(i)}" y="141" text-anchor="middle" fill="#33415f">Dia ${i + 1}</text>`,
      )
      .join('') +
    '</svg>'
  )
}
function model(n, r, s = basicGames[n - 1].rounds[r]) {
  const v = { ...s.visual }
  if (v.offers) v.cost = (i, x) => (x ? v.offers[i][1] * x + v.offers[i][2] : 0)
  return { ...s, visual: v, calc: (values) => calculate(n, s, v, values) }
}
function calculate(n, m, v, s) {
  const [x, y, z] = s,
    { a, b } = v
  switch (m.kind) {
    case 'pack': {
      const sum = v.items.reduce((t, item, i) => t + (s[i] ? item[2] : 0), 0)
      return n === 3
        ? 'Na mochila · ' +
            cash(sum) +
            '   ' +
            (sum <= 8 ? 'Sobra ' : 'Falta ') +
            cash(Math.abs(8 - sum))
        : 'Produção selecionada · ' + cash(sum)
    }
    case 'prices':
      return (
        'Antes · R$ 12     Agora · ' + cash(v.goods.reduce((a, t, i) => a + t[s[i] ? 3 : 2], 0))
      )
    case 'plans':
      return y < 0
        ? 'Pagamento até o dia ' + v.deadline
        : v.rows[y][0] + ' · dia ' + v.rows[y][1] + '     Prazo · dia ' + v.deadline
    case 'rate':
      return x * 10 + '% da referência · cerca de ' + x + '%'
    case 'race':
      return 'Diferença · ' + cash(100 * 1.1 ** x - 100 - 10 * x)
    case 'audit':
      return s.filter(Boolean).length + ' de ' + (n === 22 ? 3 : 2) + ' escolhas'
    case 'date':
      return v.age
        ? 'Tempo decorrido · ' + x + (x === 1 ? ' ano' : ' anos')
        : 'Dia ' +
            x +
            ' · ' +
            (x < 12 ? 'Ciclo em andamento' : x === 12 ? 'Crédito do mês' : 'Crédito já realizado')
    case 'pay': {
      const paid = x + 2 * y + 5 * z
      if (v.note) return M(v.price) + ' + ' + M(paid) + ' de troco = ' + M(v.price + paid)
      return (
        M(paid) +
        ' no caixa · ' +
        (v.p === paid
          ? 'Preço exato'
          : v.p > paid
            ? 'Falta pagar ' + M(v.p - paid)
            : 'Passou ' + M(paid - v.p))
      )
    }
    case 'chart':
      return x < 0 ? 'Nenhum dia marcado' : 'Dia marcado · ' + (x + 1)
    case 'pix':
      return M(a - x) + ' + ' + M(b + x) + ' = ' + M(a + b)
    case 'ledger': {
      const vals = v.arr.filter((_, i) => s[i]).map((t) => t[0])
      if (!vals.length) return 'Nenhum recibo marcado'
      if (n === 26 && v.arr.length < 4 && vals.every((x) => x < 0))
        return (
          'Saídas · ' + vals.map((x) => -x).join(' + ') + ' = ' + M(-vals.reduce((t, x) => t + x))
        )
      return (
        vals.map((x, i) => (x < 0 ? '− ' + -x : (i ? '+ ' : '') + x)).join(' ') +
        ' = ' +
        M(vals.reduce((t, x) => t + x))
      )
    }
    case 'shop':
      return 'A · ' + M(v.cost(0, x)) + '     B · ' + M(v.cost(1, y))
    case 'weeks':
      return M(b) + ' + ' + x + ' × ' + M(v.d) + ' = ' + M(b + x * v.d)
    case 'split':
      return (
        v.total +
        ' − ' +
        x +
        ' − ' +
        y +
        ' = ' +
        (v.total - x - y) +
        (v.total - x - y === 1 ? ' livre' : ' livres')
      )
    case 'fraction': {
      const sum = s.filter(Boolean).length * v.t
      return (
        'Marcado · ' +
        M(sum) +
        '   ' +
        (v.up ? 'Novo preço · ' + M(a + sum) : 'Restante · ' + M(a - sum))
      )
    }
    case 'growth':
      return x < 0
        ? 'Qual valor entra no cálculo?'
        : v.tax + '% de ' + M(m.opts[x]) + ' = ' + cash((m.opts[x] * v.tax) / 100)
    case 'bill':
      return M(v.c) + ' + ' + x + ' × ' + M(b) + ' = ' + M(v.c + x * b)
    case 'result':
      return y === 0 ? 'Sem ganho nem perda' : (y > 0 ? 'Ganho de ' : 'Perda de ') + M(Math.abs(y))
    case 'power':
      return (
        x +
        ' × ' +
        M(b) +
        ' = ' +
        M(x * b) +
        ' · ' +
        (a >= x * b ? 'Sobra ' + M(a - x * b) : 'Falta ' + M(x * b - a))
      )
    case 'time':
      return x < 0
        ? 'Pagamento até o dia ' + v.day
        : 'Liberação no dia ' +
            v.start[x] +
            ' · ' +
            (v.start[x] <= v.day ? 'A tempo' : 'Após o prazo')
    default:
      return ''
  }
}

/** @param {HTMLElement} element @param {import('./screen').FinanceHost} host */
export function mountFinance(element, host) {
  const investigation =
    host.tier === 'realizador-avancado' ||
    host.tier === 'realizador-intermediario' ||
    host.tier === 'visionario-avancado' ||
    host.tier === 'visionario-intermediario' ||
    host.tier === 'arquiteto-intermediario' ||
    host.tier === 'arquiteto-avancado'
  if (
    host.tier === 'realizador' ||
    host.tier === 'visionario' ||
    host.tier === 'arquiteto' ||
    investigation
  ) {
    const mount = investigation ? mountInvestigation : mountArquiteto
    return mount(
      element,
      host,
      { ...ART, juice: ART.mug },
      styles +
        extraStyles +
        advancedStyles +
        inventorStyles +
        investigationStyles +
        labStyles +
        (investigation ? arquitetoStyles : ''),
      escapeText,
    )
  }
  const investigating = host.tier === 'inventor-intermediario'
  // Jogos do Inventor básico em que a estrela 2 muda um número do mesmo caso.
  const MUDA_NUMERO = [8, 10]
  // Jogos que citam regra que muda com o tempo: imposto de renda, FGC, poupança, prazo mínimo e
  // regras do Tesouro. A data aparece em "Para a família".
  const REGRAS = {
    intermediario: [20, 31, 32, 35],
    avancado: [19, 20, 32, 33],
    inventor: [22, 31, 32, 33, 35, 39, 40],
    'inventor-intermediario': [18, 20, 22, 31, 32, 33, 34, 35, 39, 40],
    'inventor-avancado': [17, 19, 20, 22, 31, 32, 33, 35, 40, 44],
  }[host.tier] ?? [32]
  const advancedInventor = host.tier === 'inventor-avancado'
  const research = investigating || advancedInventor
  const inventor = research || host.tier === 'inventor'
  const advanced = inventor || host.tier === 'avancado'
  const intermediate = advanced || host.tier === 'intermediario'
  const games = advancedInventor
    ? inventorAdvancedGames
    : investigating
      ? inventorIntermediateGames
      : inventor
        ? inventorGames
        : advanced
          ? advancedGames
          : intermediate
            ? intermediateGames
            : basicGames
  const demoLines = inventor
    ? inventorDemos
    : advanced
      ? advancedDemos
      : intermediate
        ? intermediateDemos
        : basicDemos
  const DATA = games.map((g) => [g.title, g.img])
  const scenes = games.map((g) => g.scenes)
  const life = new AbortController()
  const root = element.shadowRoot || element.attachShadow({ mode: 'open' })
  const css =
    styles +
    (intermediate ? extraStyles : wordStyles) +
    (advanced ? advancedStyles : '') +
    (inventor ? inventorStyles : '') +
    (research ? investigationStyles : '') +
    (advancedInventor ? labStyles : '')
  const field = host.screen === 'field'
  if (field)
    root.innerHTML =
      '<style>' +
      css +
      '</style><div id="surface"><main id="play" hidden></main><dialog id="library"></dialog><div id="notice" role="status" hidden></div></div>'
  const quadro = field
    ? null
    : abrirTela(root, { ...ondeFica(host.tier), css, artes: host.artes, sinal: life.signal })
  const DIARIO = nomeDoDiario(host)
  const frame = root.getElementById('surface')
  if (field) frame.classList.add('field')
  const book = structuredClone(host.progress)
  const listen = (target, event, handler) =>
    target.addEventListener(event, handler, { signal: life.signal })
  const notice = (t) => {
    root.getElementById('notice').hidden = !t
    root.getElementById('notice').textContent = t
  }
  let exploring = false
  let busy = false,
    dirty = false,
    delay,
    queue = Promise.resolve()
  let marks = []
  function makePlay() {
    if (inventor)
      return {
        mechanic: 'fin_inventor',
        ...(research && r === 1 && logbook().guess ? { guess: logbook().guess } : {}),
        values: [...S],
        proving: phase === 'why',
        reason,
        trials: logbook().trials.map((t) => t.slice()),
      }

    return {
      mechanic: 'fin_construtor',
      values: [...S],
      ...(first ? { first: [...first] } : {}),
      proving: phase === 'why',
      reason,
    }
  }
  function save() {
    if (exploring || demo || phase === 'win') return
    const play = makePlay()
    book.draft[key()] = { play }
    if (field) {
      host.onChange(play)
      return
    }
    dirty = true
    clearTimeout(delay)
    delay = setTimeout(
      () => flush().catch(() => notice('Não foi possível salvar. Tente de novo antes de sair.')),
      900,
    )
  }
  async function flush() {
    clearTimeout(delay)
    if (!dirty) return queue
    dirty = false
    const i = r,
      play = book.draft[key()].play
    queue = queue
      .catch(() => {})
      .then(() => host.save(i, play))
      .catch((e) => {
        if (r === i) dirty = true
        throw e
      })
    return queue
  }
  async function transact(fn) {
    if (busy) return
    busy = true
    frame.inert = true
    notice('')
    try {
      await fn()
    } catch {
      if (!life.signal.aborted)
        notice('A conexão falhou. Sua montagem continua aqui. Tente novamente.')
    } finally {
      busy = false
      frame.inert = false
    }
  }
  function leave() {
    if (field) return
    if (demo) endDemo(false)
    return transact(async () => {
      await flush()
      await host.exit()
    })
  }

  const $ = (id) => root.getElementById(id),
    ico = (k) => IC[k].replace('<svg', '<svg aria-hidden="true"'),
    pic = (k, cl = '') =>
      `<img alt="" draggable="false" class="pic ${cl}" src="${ART[advancedInventor && k === 'juice' ? 'mug' : k]}">`
  const mapa = advancedInventor
    ? 'inventor-avancado'
    : investigating
      ? 'inventor-intermediario'
      : inventor
        ? 'inventor-basico'
        : 'construtor-' + (advanced ? 'avancado' : intermediate ? 'intermediario' : 'basico')
  /** O nome que a criança lê, com a matéria e a ordem. */
  const nome = libraryLearnerName('educacao-financeira-' + mapa)
  // O jogo em que cada parte do mapa começa: ela dá a cor da tela.
  const partes = inventor
    ? [1, 6, 11, 15, 19, 23, 27, 32, 37, 41]
    : [1, 6, 11, 15, 19, 23, 27, 31, 35, 39]
  const levels = advancedInventor
    ? ['Investigar', 'Comparar', 'Argumentar']
    : investigating
      ? ['Modelar', 'Investigar', 'Justificar']
      : inventor
        ? ['Explorar', 'Investigar', 'Justificar']
        : advanced
          ? ['Montar', 'Investigar', 'Explicar']
          : ['Explorar', 'Comparar', 'Resolver']
  const btn = (act, body, cls = '', other = '') =>
    `<button type="button" data-do="${act}" class="${cls}" ${other}>${body}</button>`
  const title = (t) => `title="${t}" aria-label="${t}"`,
    range = (k) => Array.from({ length: k }, (_, i) => i),
    range3 = range(3)
  function resume(j) {
    const k = book.rounds?.[j]
    return range3.includes(k) && book.draft[j + '-' + k] ? k : (range3.find((q) => !won(j, q)) ?? 0)
  }
  let n = book.last,
    r = 0,
    m,
    S,
    chosen = -1,
    historyList = [],
    phase = '',
    msg = '',
    tone = '',
    first = null,
    reason = -1,
    demo = false,
    // Na primeira vez no jogo, o exemplo aparece na abertura, antes da rodada.
    abrindo = false,
    saved,
    timer,
    record = '',
    stage = 0,
    // Recomeçar tem volta: o que estava na mesa antes dele.
    antes = null,
    // Depois da terceira estrela, a festa no lugar do palco.
    festa = false
  // O que o Zappy já disse e as respostas já testadas nesta rodada: errar de novo não repete a frase.
  const ditos = new Set(),
    testadas = new Set()
  const key = () => n + '-' + r,
    won = (j, i) => !!book.done[j + '-' + i],
    count = (j) => range3.filter((i) => won(j, i)).length
  let speaking = false
  function audioUI(on) {
    speaking = on
    if (quadro) return quadro.voz(on)
    const reader = $('library').querySelector('[data-do="readWord"]')
    if (reader) reader.innerHTML = ico(on ? 'Pause' : 'Volume2') + (on ? ' Parar' : ' Ouvir')
    for (const k of root.querySelectorAll('[data-do="listen"]')) {
      k.innerHTML = ico(on ? 'Pause' : 'Volume2') + '<span>' + (on ? 'Parar' : 'Ouvir') + '</span>'
      k.setAttribute('aria-label', on ? 'Parar narração' : 'Ouvir')
    }
  }

  let afterVoice,
    fallback,
    started = false
  function silence() {
    clearTimeout(fallback)
    afterVoice = undefined
    started = false
    host.stop()
    audioUI(false)
  }
  function say(texts, complete) {
    clearTimeout(fallback)
    started = false
    afterVoice = complete
    if (complete)
      fallback = setTimeout(
        () => {
          if (!started && afterVoice === complete) {
            afterVoice = undefined
            complete()
          }
        },
        Math.max(4500, demoText().length * 85),
      )
    audioUI(true)
    host.speak([texts].flat().filter(Boolean))
  }
  const tema = (j) => (partes.filter((inicio) => inicio <= j).length - 1) % 5
  function modelOf(scene) {
    return advancedInventor && scene.kind === 'lab'
      ? labModel(scene, n, r)
      : inventor
        ? inventorModel(scene, r, investigating)
        : advanced
          ? advancedModel(scene, n, r)
          : intermediate
            ? intermediateModel(scene)
            : model(n, r, scene)
  }
  function enter(j, i) {
    silence()
    clearTimeout(timer)
    demo = abrindo = false
    const primeiraVez = range3.every((q) => !won(j, q) && !book.draft[j + '-' + q])
    n = j
    r = i ?? resume(n)
    m = modelOf(games[n - 1].rounds[r])
    if (advancedInventor && m.kind === 'review')
      m.calc = (state) =>
        ['Sem evidências', 'Uma de duas', 'Duas evidências', 'Retire uma frase'][
          state.filter(Boolean).length
        ]
    exploring = false
    antes = null
    festa = false
    frame.dataset.theme = tema(n)
    $('play').hidden = false
    reset(false)
    const prev = book.draft[key()]

    if (prev) {
      const p = prev.play
      S = [...p.values]
      if (inventor) {
        const entry = logbook()
        entry.guess = p.guess
        entry.trials = (p.trials || []).map((t) => t.slice())
        entry.tests = entry.trials.map(snapshot)
      }
      first = p.first ? [...p.first] : null
      reason = p.reason
      if (won(n, r)) {
        phase = 'win'
        ;[m.success, m.why, m.prediction] = String(prev.feedback || 'Estrela conquistada!').split(
          '\n',
        )
        msg = m.success
        tone = 'ok'
      } else if (p.proving) {
        phase = 'why'
      }
    }
    host.onRound?.(r)
    paint()
    aoTopo()
    if (primeiraVez && quadro) startDemo(true)
    if (!field) $('back').focus({ preventScroll: true })
  }
  function aoTopo() {
    $('play').scrollTop = 0
    if (quadro && $('palco')) $('palco').scrollTop = 0
  }
  function reset(draw = true) {
    chosen = reason = -1
    phase = 'work'
    msg = tone = record = ''
    ditos.clear()
    testadas.clear()
    historyList = []
    S = m.init.slice()
    first = null
    if (draw) {
      save()
      paint()
    }
  }
  const bg = (flag) => (flag ? 'active' : ''),
    pr = (flag) => ` aria-pressed="${!!flag}"`
  const money = (v, i) => `<span class="cash c${i}">${v}</span>`
  const panel = (img, t, f = '') => `<div class="boxy">${pic(img)}<strong>${t}</strong>${f}</div>`
  const steps = (i, v, label, min, max, sub = '') =>
    `<div class="stepper">${btn('inc:' + i + ':-1', ico('Minus'), '', title('Diminuir ' + label) + (v <= min ? ' disabled' : ''))}<b>${sub || v}</b>${btn('inc:' + i + ':1', ico('Plus'), '', title('Aumentar ' + label) + (v >= max ? ' disabled' : ''))}</div>`
  const strip = (x, t) =>
    `<div class="fill" aria-hidden="true"><i style="width:${Math.min(100, (100 * x) / t)}%"></i></div>`
  const tokens = (i, k = 'coin') =>
    `<div class="tokens">${range(i)
      .map(() => pic(k))
      .join('')}</div>`
  function compareNow() {
    return m.kind === 'lab' && phase === 'work' && !demo
      ? pinCard(m, n, S, logbook(), btn, title)
      : ''
  }
  function bench() {
    if (m.kind === 'lab') return labView({ n, r, m, S, btn, pr, bg, title, pic, ico, demo })
    if (intermediate)
      return (inventor ? inventorBoard : advanced ? advancedBoard : intermediateBoard)({
        m,
        n,
        r,
        S,
        chosen,
        phase,
        demo,
        btn,
        ico,
        pic,
        bg,
        pr,
        range,
        title,
        steps,
        panel,
        tokens,
        strip,
      })
    const [x, y, z] = S,
      v = m.visual || {},
      a = v.a,
      b = v.b
    let h = '',
      sub = m.calc ? m.calc(S) : '',
      c = ''
    const set = (i, v, l) => btn('set:' + i + ':' + v, l, bg(S[i] === v), pr(S[i] === v))
    switch (m.kind) {
      case 'pack':
      case 'audit': {
        const list = v.items || v.facts
        h = `<div class="pickGrid">${list.map(([art, label, val], i) => btn('flip:' + i, pic(art) + '<span>' + label + (val === undefined ? '' : '<strong>' + cash(val) + '</strong>') + '</span>' + ico(S[i] ? 'CircleCheck' : 'Plus'), 'tagChoice ' + bg(S[i]), pr(S[i]))).join('')}</div>`
        h += `<div class="bag">${pic(m.kind === 'audit' ? 'shield' : n === 3 ? 'backpack' : 'factory')}<span>${m.kind === 'audit' ? 'Marcados' : n === 3 ? 'Mochila' : 'PIB da vila'}</span>${list.map(([art], i) => (S[i] ? pic(art) : '<i></i>')).join('')}</div>`
        break
      }
      case 'plans':
        h = `<div class="duo">${v.rows.map(([name, day, gain], i) => `<div class="boxy ${y === i ? 'chosen' : ''}">${pic(i ? 'clock' : 'calendar')}<strong>${name}</strong>${x & (1 << i) ? '<b>Libera no dia ' + day + '</b><small>Ganho possível · ' + cash(gain) + '</small>' + set(1, i, y === i ? '✓ Escolhido' : 'Escolher') : btn('see:' + (1 << i), ico('BookOpen') + ' Abrir', '', title('Abrir ' + name))}</div>`).join('')}</div>`
        c = '<small>Simulação com datas e ganhos fictícios.</small>'
        break
      case 'prices':
        h = `<div class="priceTable"><span>Produto</span><span>Antes</span><span>Hoje</span>${v.goods.map(([art, name, old, now], i) => `<span>${pic(art)}${name}</span><span>${cash(old)}</span>${btn('flip:' + i, S[i] ? cash(now) + ' ' + (now > old ? '↑' : '↓') : 'Trocar', bg(S[i]), pr(S[i]) + title(name + ' · ' + (S[i] ? cash(now) : 'Ver novo preço')))}`).join('')}</div>`
        c =
          '<div class="move">' +
          ['Caiu', 'Subiu', 'Ficou igual'].map((l, i) => set(3, i, l)).join('') +
          '</div>'
        break
      case 'date':
        if (v.age)
          h = `<div class="calendarBox">${[5, 20]
            .map(
              (span, i) =>
                `<div class="age"><b>${i ? 'RendA+' : 'Educa+'}</b>${span - Math.min(span, x)} ${span - x === 1 ? 'ano restante' : 'anos restantes'}</div><div class="ticks">${range(
                  20,
                )
                  .map(
                    (k) =>
                      `<i class="${k >= span ? 'void' : k < x ? 'spent' : 'free'}">${k >= span ? '' : k < x ? '✓' : ''}</i>`,
                  )
                  .join('')}</div>`,
            )
            .join('')}<small>Cada quadrinho representa um ano.</small></div>`
        else
          h = `<div class="calendarBox"><div class="calTitle">${pic('calendar')}<strong>Depósito do mês passado<br>Aniversário · dia 12</strong></div><div class="dateStrip">${range(
            6,
          )
            .map(
              (k) =>
                `<i class="${10 + k === x ? 'now' : ''}">${10 + k}${k === 2 ? pic('coin') : ''}</i>`,
            )
            .join(
              '',
            )}</div><b>${x < 12 ? 'Rendimento a caminho' : '✓ Rendimento na conta'}</b></div>`
        h += steps(
          0,
          x,
          v.age ? 'anos' : 'dia',
          v.lo,
          v.max,
          v.age ? x + (x === 1 ? ' ano' : ' anos') : 'Dia ' + x,
        )
        break
      case 'rate':
        h = `<div class="calendarBox">${pic('dial')}<strong>CDI do exemplo · 10%</strong><div class="ticks ten">${range(
          10,
        )
          .map((i) => `<i class="${i < x ? 'spent' : 'free'}">${i < x ? '✓' : ''}</i>`)
          .join('')}</div>${steps(0, x, 'blocos', 0, 10, x + ' de 10')}</div>`
        break
      case 'chart':
        h =
          '<div class="calendarBox">' +
          linhaDoPreco(v.prices) +
          '<div class="move">' +
          v.prices.map((_, i) => set(0, i, 'Dia ' + (i + 1))).join('') +
          '</div></div>'
        break
      case 'race':
        h = `<div class="race">${['Simples', 'Compostos']
          .map((t, i) => {
            const sum = i ? 100 * 1.1 ** x : 100 + 10 * x
            return `<div>${pic(i ? 'plant' : 'coin')}<div><strong>${t}</strong><b>${cash(sum)}</b>${strip(sum - 100, 48)}<small>Ganho · ${cash(sum - 100)}</small></div></div>`
          })
          .join('')}</div>${steps(0, x, 'rodadas', 1, 4, 'Rodada ' + x)}`
        c = '<small>As barras comparam só os ganhos.</small>'
        break

      case 'link':
        h = `<div class="cards">${m.ids
          .map((i) => {
            const [art, label, desc] = m.rows[i],
              used = S.indexOf(i)
            return btn(
              'pick:' + i,
              pic(art) +
                '<strong>' +
                label +
                '</strong><span>' +
                desc +
                '</span>' +
                (used >= 0 ? '<b>Bilhete ' + (used + 1) + '</b>' : ''),
              'pick ' + bg(chosen === i) + (used >= 0 ? ' used' : ''),
              pr(chosen === i),
            )
          })
          .join('')}</div>`
        sub =
          chosen >= 0
            ? m.rows[chosen][1] + ' · Toque em um bilhete.'
            : S.filter((i) => i >= 0).length + ' de ' + S.length + ' bilhetes preenchidos'
        c = `<div class="tickets">${m.facts.map((text, i) => btn('place:' + i, `<b>${i + 1}</b><span>${text}<strong>${S[i] < 0 ? 'Encaixe aqui' : m.rows[S[i]][1] + ' ×'}</strong></span>${S[i] >= 0 ? pic(m.rows[S[i]][0]) : ico('ArrowDown')}`, S[i] >= 0 ? 'placed' : '')).join('')}</div>`
        break
      case 'pay': {
        h = `<div class="store"><div class="awning"></div><div class="stand">${pic(v.a)}<span>${v.item}<strong>R$ ${v.note ? v.price : v.p}</strong></span></div>
 <div class="till" data-drop="pay"><strong>${v.note ? 'Troco' : 'Caixa'}</strong><div>${
   S.map((num, i) =>
     range(num)
       .map(() =>
         btn(
           'inc:' + i + ':-1',
           money(m.labels[i], i),
           'piece',
           title('Devolver ' + cash(m.labels[i])),
         ),
       )
       .join(''),
   ).join('') || '<span>' + (v.note ? 'Monte o troco aqui' : 'Coloque o dinheiro aqui') + '</span>'
}</div></div></div>
 <div class="purse">${pic('wallet')}${m.labels.map((p, i) => btn('inc:' + i + ':1', money(p, i), 'walletButton', title((v.note ? 'Pôr no troco ' : 'Pagar ') + cash(p)) + (S[0] + 2 * S[1] + 5 * S[2] + p > 12 ? ' disabled' : ''))).join('')}</div>`
        c =
          '<div class="first">' +
          (v.note
            ? 'Pagou com uma nota de ' + cash(v.note)
            : 'Carteira · ' + cash(12 - S[0] - 2 * S[1] - 5 * S[2]) + ' disponíveis') +
          '</div>'
        if (first)
          c +=
            '<div class="first">Primeiro troco' +
            first.map((v, i) => (v ? ' · ' + v + ' × R$ ' + m.labels[i] : '')).join('') +
            '</div>'
        break
      }
      case 'pix':
        h = `<div class="duo">${panel('lia', 'Debinha · ' + cash(a - x), strip(a - x, a + b))}${panel('leo', 'Dedé · ' + cash(b + x), strip(b + x, a + b))}</div>
 <div class="move">${btn('inc:0:-1', ico('ArrowLeft') + ' Devolver', '', !x ? 'disabled' : '')}${btn('inc:0:1', 'Enviar R$ 1 ' + ico('ArrowRight'), 'primary', x === a ? 'disabled' : '')}</div>`
        c = '<div class="first">Pix de Debinha para Dedé · ' + cash(x) + '</div>'
        break
      case 'ledger':
        h = `<div class="receipts">${v.arr.map(([val, name, img], i) => btn('flip:' + i, pic(img) + '<span>' + name + '<strong>' + (val < 0 ? '−' : '+') + ' R$ ' + Math.abs(val).toLocaleString('pt-BR') + '</strong></span>' + (S[i] ? ico('CircleCheck') : ico('Plus')), bg(S[i]), pr(S[i]))).join('')}</div>`
        break
      case 'shop':
        h = `<div class="duo">${v.offers.map(([u, p, f], i) => `<div class="boxy ${z === i ? 'chosen' : ''}"><strong>Loja ${i ? 'B' : 'A'}</strong>${tokens(u, v.fruit)}<b>${u} por R$ ${p}</b><small>${cash(p / u)} por unidade</small><small>Entrega · R$ ${f}</small>${steps(i, S[i], 'pacotes de ' + (i ? 'B' : 'A'), 0, 7, S[i] + ' pac.')}<b>${u * S[i]} un. · R$ ${v.cost(i, S[i])}</b>${set(2, i, z === i ? '✓ Minha loja' : 'Escolher ' + (i ? 'B' : 'A'))}</div>`).join('')}</div>`
        break
      case 'weeks':
        h = panel(
          'bike',
          'Meta · ' + cash(a),
          strip(b + x * v.d, a) +
            '<b>' +
            cash(b + x * v.d) +
            ' no cofrinho</b>' +
            steps(0, x, 'semanas', 0, 8, x + ' sem.'),
        )
        break
      case 'split':
        h = `<div class="loose">${v.total - x - y ? btn('selectCoin', tokens(v.total - x - y), 'freeMoney ' + bg(chosen === 9), title('Selecionar uma moeda') + pr(chosen === 9)) : ''}<strong>${v.total - x - y} ${v.total - x - y === 1 ? 'livre' : 'livres'}</strong></div><div class="duo">${['Lanche', 'Guardar'].map((l, i) => `<div class="boxy destination" data-zone="${i}">${btn('dropCoin:' + i, pic(i ? 'pig' : 'juice') + '<strong>' + l + '</strong>', 'put ' + (chosen === 9 ? 'target' : ''), title('Colocar uma moeda em ' + l) + (x + y >= v.total ? ' disabled' : ''))}${tokens(S[i])}${steps(i, S[i], l, 0, S[i] + v.total - x - y)}</div>`).join('')}</div>`
        if (chosen === 9) sub = 'Escolha o lanche ou o cofrinho.'
        break
      case 'fraction':
        h = `<div class="boxy"><strong>Todo · R$ ${a}</strong><div class="parts">${S.map((v, i) => btn('flip:' + i, (n === 7 ? tokens(m.visual.t) : '<b class=fracTag>' + 100 / m.visual.d + '%</b>') + 'R$ ' + m.visual.t, bg(v), pr(v))).join('')}</div><b>${S.filter(Boolean).length} de ${v.d} partes · ${(S.filter(Boolean).length * 100) / v.d}%</b></div>`
        break
      case 'growth':
        h = `<div class="duo">${panel('plant', 'Início', cash(a))}${panel('jar', 'Após ' + (v.period - 1) + (v.period === 2 ? ' rodada' : ' rodadas'), cash(v.prev))}</div><div class="move">${m.opts.map((p, i) => set(0, i, cash(p))).join('')}</div>`
        c = `<div class="first">1ª rodada · ${cash(a)} + ${cash(v.gain)} = ${cash(a + v.gain)}</div>`
        break
      case 'bill':
        c =
          '<div class="first">À vista · ' +
          cash(v.p) +
          '<br>Com ' +
          x +
          (x === 1 ? ' parcela' : ' parcelas') +
          ' · ' +
          cash(v.c + x * b) +
          '</div>'
        h = panel(
          'calendar',
          'Entrada · ' + cash(v.c),
          `<div class="months">${range(Math.max(5, x))
            .map((i) => `<b class="${i < x ? 'checked' : ''}">${i < x ? cash(b) : '—'}</b>`)
            .join('')}</div>` + steps(0, x, 'parcelas', 0, 6, x + ' parcelas'),
        )
        break
      case 'result':
        h = `<div class="duo">${[v.low, v.high].map((p, i) => btn('see:' + (1 << i), pic(i ? 'plant' : 'graph') + '<strong>Final ' + (i ? 'B' : 'A') + '</strong><span>' + (x & (1 << i) ? 'Venda · ' + cash(p) : 'Ver preço') + '</span>', 'boxy ' + (x & (1 << i) ? 'chosen' : ''))).join('')}</div>${steps(1, y, 'resultado', -12, 12, y === 0 ? 'R$ 0' : (y > 0 ? 'Ganho ' : 'Perda ') + cash(Math.abs(y)))}`
        c =
          '<div class="first">Dividendo · ' +
          cash(v.div) +
          '<br>Custos · ' +
          cash(v.fee) +
          '</div>' +
          (x === 3 ? '<small>Venda + dividendo − compra − custos</small>' : '')
        break
      case 'power':
        h = panel(
          'basket',
          x + (x === 1 ? ' livro' : ' livros'),
          tokens(x, 'book') + steps(0, x, 'livros', 0, 15) + strip(x * b, a),
        )
        break
      case 'time':
        h = `<div class="times"><strong>Prazo · dia ${v.day}</strong>${v.start
          .map((p, i) =>
            set(
              0,
              i,
              `<b>${i ? 'B' : 'A'} · dia ${p}</b>${range(5)
                .map(
                  (k) =>
                    `<i class="${k + 1 >= p ? 'free' : ''} ${k + 1 === v.day ? 'due' : ''}">${k + 1}</i>`,
                )
                .join('')}`,
            ),
          )
          .join('')}<small>Verde · disponível &nbsp; 🟡 · prazo</small></div>`
        break
    }
    if (m.kind === 'link' && phase !== 'work') sub = pares()
    return [h + '<div class="sumline">' + sub + '</div>', c]
  }
  function reasons() {
    return m.proof
  }
  function prediction(final = false) {
    if (!m.forecast) return ''
    const [prompt] = m.forecast,
      chosen = logbook().guess
    if (final)
      return chosen && m.prediction
        ? '<div class="testSummary"><b>' +
            prompt +
            '</b><br>Minha previsão · ' +
            m.forecast[chosen] +
            '<br>O teste mostrou · ' +
            escapeText(m.prediction) +
            '</div>'
        : ''
    if (phase === 'why')
      return chosen
        ? '<div class="forecast"><b>' +
            prompt +
            '</b><span>Minha previsão · ' +
            m.forecast[chosen] +
            '</span></div>'
        : ''
    return (
      '<div class="forecast"><b>' +
      prompt +
      '</b><div class="move">' +
      [1, 2]
        .map((i) => btn('forecast:' + i, m.forecast[i], bg(chosen === i), pr(chosen === i)))
        .join('') +
      '</div></div>'
    )
  }
  // A segunda pergunta tem o caso à vista: o enunciado e o que a criança montou.
  function evidence() {
    if (!field && n === 4 && r === 2 && phase === 'why') {
      const resumo = (nomes, valores, rotulo) =>
        quadroDeValores('O que você montou', nomes, valores, rotulo) +
        '<p>' +
        escapeText(m.q) +
        '</p>'
      if ((host.tier ?? 'basico') === 'basico' && m.kind === 'ledger') {
        const marcados = m.visual.arr.filter((_, i) => S[i])
        return resumo(
          marcados.map((item) => item[1]),
          marcados.map((item) => item[0]),
          'Caixa de hoje',
        )
      }
      if (host.tier === 'inventor' && m.kind === 'compare') {
        const [caixa, livre] = m.visual.rows.map((row, i) => row[3][S[i]])
        if (Number.isFinite(caixa) && Number.isFinite(livre))
          return resumo(
            ['Caixa de abril', 'Vence em maio'],
            [caixa, livre - caixa],
            'Depois de reservar',
          )
      }
    }
    const linha = (t) => '<b>' + ico('Check') + t + '</b>'
    if (advanced) {
      const facts = m.evidence
        ? decisoes()
        : m.kind === 'review'
          ? m.visual.items.filter((_, i) => S[i])
          : inventor
            ? []
            : scenes[n - 1]
      return (
        '<div class="evidenceFile"><div>' +
        pic(DATA[n - 1][1]) +
        '<strong>O caso que você conferiu</strong></div><p>' +
        m.q +
        '</p>' +
        facts.map(linha).join('') +
        '</div>'
      )
    }
    const [a, cap, b, cap2] = scenes[n - 1]
    return `<div class="boxy"><strong>O caso que você conferiu</strong><span>${m.q}</span></div>${m.kind === 'link' ? '<div class="sumline">' + pares() + '</div>' : ''}<div class="evidence">${[
      [a, cap],
      [b, cap2],
    ]
      .map(([k, label]) => `<div>${pic(k)}<b>${label}</b></div>`)
      .join('')}</div>`
  }
  function decisoes() {
    if (m.kind === 'pair')
      return m.visual.rows.map((row, i) => row + ' ' + m.visual.cards[S[i]].slice(1).join('. '))
    return [snapshot()]
  }
  const pares = () =>
    m.facts
      .map((t, i) => '<span class="summaryPair">' + t + ' <b>→ ' + m.rows[S[i]][1] + '</b></span>')
      .join('')
  // Rodada de duas perguntas: a feita vira a linha com ✓ e a de agora fica logo abaixo, até o fim.
  const segunda = () =>
    !!m.proof && !exploring && (phase === 'why' || (phase === 'win' && reason >= 0))
  // Os recibos da biblioteca usam os mesmos índices da montagem e os valores da rodada.
  const temCaixa = () =>
    !field &&
    n === 4 &&
    (host.tier === 'inventor' || (host.tier ?? 'basico') === 'basico') &&
    m.kind === 'ledger' &&
    phase === 'work'
  const pergunta = () => {
    if (segunda()) return m.ask
    if (temCaixa() && !demo) {
      if (!inventor && r === 2)
        return 'O caixa começou zerado hoje. Registre só os movimentos de hoje. Toque nos recibos.'
      return m.q + ' ' + m.goal
    }
    return m.q
  }
  const recado = () => (phase === 'win' && segunda() ? m.proof[reason] : msg)
  const RECADOS = { ok: 'certa', warn: 'quase', hinting: 'dica' }
  const reais = (t) => escapeText(t).replaceAll('R$ ', 'R$\u00a0')
  const doBalao = () =>
    [...(segunda() ? [feito({ m, n, S, first })] : []), pergunta(), recado()].filter(Boolean)
  function balao() {
    if (demo) return '<span>' + reais(innerWidth < 741 ? demoText() : m.q) + '</span>'
    const aviso = recado()
    return (
      '<div>' +
      (segunda()
        ? '<small>' + (field ? '' : '✓ ') + reais(feito({ m, n, S, first })) + '</small>'
        : '') +
      '<div>' +
      reais(pergunta()) +
      '</div>' +
      (aviso
        ? '<div role="status" aria-live="off" data-resposta="' +
          (RECADOS[tone] || 'dica') +
          '">' +
          (phase === 'win' && segunda() ? '✓ ' : '') +
          reais(aviso) +
          '</div>'
        : '') +
      '</div>'
    )
  }
  // O que fica na mesa: a montagem ou, na segunda pergunta, o caso que a criança conferiu.
  const mesa = (board) =>
    phase === 'why' || (phase === 'win' && advanced && segunda()) ? evidence() : board
  const noExemplo = (extra) =>
    (advanced ? '<div class="demoDetail" inert>' : '<div style="display:contents" inert>') +
    extra +
    '</div>'
  function lado(extra) {
    if (!field && phase === 'why') return escolhasDaRodada(m.ask, reasons(), reason)
    const wonNow = phase === 'win'
    return phase === 'why'
      ? `<div class="choices" role="group" aria-label="${escapeText(m.ask).replaceAll('"', '&quot;')}">${reasons()
          .map((v, i) => btn('why:' + i, reais(v), bg(reason === i), pr(reason === i)))
          .join('')}</div>`
      : wonNow
        ? `<h2>${Object.keys(book.done).length === games.length * 3 ? 'Mapa completo · ' + games.length * 3 + ' estrelas!' : count(n) === 3 ? 'Atividade completa!' : 'Você conseguiu!'}</h2>${segunda() && !inventor ? '<div>' + reais(m.success) + '</div>' : ''}<div>${reais(m.why || '')}</div>${prediction(true) || (m.evidence || ['link', 'trade', 'race'].includes(m.kind) || (r === 2 && m.kind !== 'pay') ? '' : extra)}${btn('map', ico('Map') + ' Voltar ao mapa', 'example')}`
        : `<h2>${m.goal}</h2>${extra}${m.forecast && !record && !msg ? btn('words', ico('BookOpen') + (logbook().guess ? ' Rever previsão' : ' Fazer previsão'), 'example predict') : inventor && r === 1 && !record && !msg && !historyList.length && !logbook().text && !logbook().tests.length && S.join() === m.init.join() ? '<small class="predict">' + (host.tier !== 'inventor' || MUDA_NUMERO.includes(n) ? 'O que vai mudar? Se quiser, anote sua previsão no ' + DIARIO + '.' : 'Qual é o seu palpite? Se quiser, anote no ' + DIARIO + '.') + '</small>' : ''}${record && (!inventor || (record !== snapshot() && !['ledger', 'pair', 'inspect'].includes(m.kind))) && m.kind !== 'review' && m.kind !== 'link' ? '<small class="previous">Última tentativa · ' + record + '</small>' : ''}`
  }
  /** Dentro de uma aula: a tela dos vídeos gravados. */
  function paintNaAula(board, extra) {
    const [name] = DATA[n - 1],
      wonNow = phase === 'win',
      isWhy = phase === 'why'
    $('play').innerHTML = `<div class="top">
 ${btn('map', ico('ArrowLeft'), '', title('Voltar ao mapa') + ' id="back"')}
 <div class="identity"><span id="no">${n}</span><div class="labels"><span class="libraryName">${nome.title}</span><h1>${name}</h1></div></div>
 <div id="progress"><div class="stars">${range3.map((i) => (i ? '<i></i>' : '') + btn('level:' + i, ico('Star'), (won(n, i) ? 'won ' : '') + (i === r ? 'current' : ''), title('Estrela ' + (i + 1) + ' · ' + levels[i] + (won(n, i) ? ' · conquistada' : '')) + (i === r ? ' aria-current="step"' : ''))).join('')}</div></div>
 ${btn('adult', ico('Users'), '', title('Para a família') + ' id="adultButton"')}${btn('listen', ico('Volume2') + '<span>Ouvir</span>', '', title('Ouvir a atividade') + ' id="audio"')}</div>
 <div class="talk">${btn('prompt', pic(wonNow ? 'zwin' : tone === 'warn' ? 'zlook' : 'ztalk'), '', title('Ouvir a missão'))}<div id="speech" class="${tone}" aria-live="off">${balao()}${btn('voice', ico('Volume2'), '', title('Ouvir o Zappy') + ' id="readagain"')}</div></div>
 <article><div id="inside"><div id="work" data-phase="${phase}" ${!isWhy && (wonNow || demo) ? 'inert' : ''}>${mesa(board)}</div>
 <div class="side"><div class="meta">${demo ? 'Exemplo · ' + (stage + 1) + ' de ' + (demoEnd() + 1) : wonNow ? '★ Estrela conquistada' : isWhy ? 'Segunda pergunta' : r + 1 + ' de 3 · ' + levels[r]}${!demo && !wonNow && !isWhy ? btn('demo', ico('Play') + ' Ver exemplo', 'example') : ''}</div>
 ${demo ? demoPanel() + noExemplo(extra) : lado(extra)}</div></div></article>
 <div class="bottom">${demo ? btn('endDemo', 'Minha vez ' + ico('ArrowRight'), 'primary', 'id="check"') : (intermediate || !field ? btn('words', ico('BookOpen') + (inventor ? '<span class="labText">Caderno</span>' : ''), '', title(inventor ? 'Caderno de investigação' : 'Caderno de palavras') + ' id="notebook"') : '') + btn('hint', ico('Lightbulb'), '', title('Dica') + ' id="bulb"') + btn('restart', ico('RotateCcw'), '', title('Recomeçar') + ' id="retry"') + (!wonNow ? btn('undo', ico('Undo2'), '', title(isWhy ? 'Rever montagem' : 'Desfazer') + (historyList.length || isWhy ? '' : ' disabled')) : '') + btn(wonNow ? 'next' : 'check', wonNow ? nextLabel() + ' ' + ico('ArrowRight') : ico('Check') + ' Conferir', 'primary ' + (wonNow ? 'passed' : ''), 'id="check"')}</div>`
  }
  /** Na biblioteca: a barra, a fala, o pé e a festa do design system em volta do palco. */
  function pintarQuadro(board, extra) {
    const ganhou = phase === 'win',
      segundaPergunta = phase === 'why',
      aviso = recado()
    const juros =
      n === 10 &&
      r === 0 &&
      host.tier === 'inventor' &&
      m.kind === 'growth' &&
      !demo &&
      phase === 'work'
    if (juros) {
      const { a, prev, opts, tax } = m.visual
      const base = opts[S[0]]
      const opcoes = opts
        .map((valor, i) => btn('set:0:' + i, cash(valor), bg(S[0] === i), pr(S[0] === i)))
        .join('')
      board = graficoDeJuros([a, prev], 1, cash)
      extra =
        `<h2>Qual é a base do mês 2?</h2><div class="choices">${opcoes}</div>` +
        (base === undefined
          ? ''
          : `<div class="leituraJuros"><div>${tax}% de ${cash(base)}<strong>${cash((tax * base) / 100)}</strong></div></div>`) +
        '<p>Teste outra base e compare o ganho.</p>'
    }
    const caixa = temCaixa()
      ? caixaDosRecibos(m.visual.arr, S, inventor && r === 0 ? 'Caixa de março' : 'Caixa de hoje')
      : null
    quadro.pintar(
      telaDoQuadro({
        parte: partes.filter((inicio) => inicio <= n).length - 1,
        nome: DATA[n - 1][0],
        crianca: true,
        caderno: inventor ? 'diario' : intermediate ? 'caderno' : undefined,
        rodada: r,
        ...cenaDaParada(host.tier, n, levels),
        ...(m.kind === 'link' ? { lugar: inventor ? 'praca' : 'sala' } : {}),
        ...(n === 10 && r === 0 && m.kind === 'growth' ? { lugar: 'lab' } : {}),
        estrelas: range3.map((i) => won(n, i)),
        exemplo: demo && {
          passo: stage + 1,
          de: demoEnd() + 1,
          fala: reais(demoText()),
          pausado: paused,
          abertura: abrindo,
        },
        temExemplo: !demo && phase === 'work',
        ganhou,
        segundaPergunta,
        feito: segunda() ? reais(feito({ m, n, S, first })) : '',
        pergunta: reais(pergunta()),
        resposta: aviso ? { tipo: RECADOS[tone] || 'dica', texto: reais(aviso) } : null,
        podeDesfazer: segundaPergunta || historyList.length > 0,
        recomecou: !!antes && phase === 'work' && !msg && S.join() === m.init.join(),
        acao: exploring ? { nome: 'Voltar ao resultado', icone: 'voltar' } : undefined,
        fim: festa && { temProxima: n < games.length && !host.noNext, proxima: 'Próxima parada' },
      }),
      palcoDoQuadro({
        pares:
          !demo && phase === 'work' && m.kind === 'link'
            ? { fichas: m.ids, destinos: S }
            : undefined,
        fase: phase,
        parado: !segundaPergunta && (ganhou || demo),
        mesa: caixa?.mesa ?? mesa(board),
        rotulo: juros
          ? ''
          : demo
            ? 'Exemplo'
            : exploring
              ? 'Teste livre'
              : ganhou
                ? 'Estrela conquistada'
                : segundaPergunta
                  ? n === 4 && r === 2 && (!intermediate || host.tier === 'inventor')
                    ? 'O que muda?'
                    : 'Segunda pergunta'
                  : levels[r],
        lado: demo
          ? '<h2>' + m.goal + '</h2>' + noExemplo(extra)
          : juros
            ? extra
            : (caixa?.lado ?? lado(extra)),
      }),
    )
  }
  function paint() {
    const [board, extra] = bench(),
      wonNow = phase === 'win',
      isWhy = phase === 'why'
    const active = root.activeElement?.dataset.do,
      scroll = $('play').scrollTop
    if (field) paintNaAula(board, extra)
    else pintarQuadro(board, extra)
    if (festa) return
    if (m.kind === 'lab') {
      const side = root.querySelector('#play .side')
      if (isWhy && m.kind === 'lab' && (m.curve || m.table)) {
        $('work').insertAdjacentHTML(
          'beforeend',
          btn('table', ico('BookOpen') + ' Consultar dados', 'example'),
        )
      }
      if (
        phase === 'work' &&
        !demo &&
        m.kind === 'lab' &&
        side.querySelector('.previous') &&
        m.curve
      )
        side.querySelector('.previous').remove()
      if (!demo && m.kind === 'lab') {
        if (wonNow) {
          const action = side.querySelector('button[data-do=map]')
          action.insertAdjacentHTML(
            'beforebegin',
            btn('variant', ico('RotateCcw') + ' Testar outra opção', 'example variant'),
          )
        }
        if (phase === 'work' && !msg) {
          const ready = historyList.length || S.join() !== m.init.join(),
            pin = compareNow()
          if (pin || ready) side.querySelector('.predict')?.remove()
          if (pin) side.insertAdjacentHTML('beforeend', pin)
          else if (ready)
            side.insertAdjacentHTML(
              'beforeend',
              btn('pin', ico('BookOpen') + ' Guardar teste', 'example pinTest'),
            )
        }
      }
      if (!demo && phase === 'work' && m.kind === 'lab') {
        const controls = [...side.querySelectorAll('button[data-do=table],.pinTest,.predict')]
        if (controls.length > 1) {
          const actions = document.createElement('div')
          actions.className = 'labActions'
          controls[0].before(actions)
          actions.append(...controls)
        }
      }

      if (field && exploring && !demo) {
        $('check').textContent = 'Voltar ao resultado'
        side.querySelector('.meta').firstChild.textContent = 'Teste livre · ★ conquistada'
      }
    }
    if (
      m.kind !== 'lab' &&
      !demo &&
      m.forecast &&
      (historyList.length || S.join() !== m.init.join())
    ) {
      const entryPoint = root.querySelector('.predict')
      if (entryPoint && (quadro || innerWidth < 741 || innerHeight >= 800))
        entryPoint.innerHTML = ico('BookOpen') + ' Anotar resultado'
      else entryPoint?.remove()
    }
    if (!demo && !wonNow && investigating && [42, 43].includes(n)) {
      const place = $('play').querySelector('.side h2')
      // Na segunda pergunta não há título ao lado: o botão fica junto do que a criança montou.
      const dest =
        phase === 'work' && r !== 2
          ? $('play').querySelector('.instrument .meterTitle')
          : place || $('work')
      dest.insertAdjacentHTML(
        dest === place ? 'afterend' : 'beforeend',
        btn('table', 'Mês a mês', 'example monthKey', title('Conferir valores mês a mês')),
      )
    }
    if (field) {
      $('back').hidden = true
      $('progress').hidden = true
      $('check').hidden = !demo && ((r !== 2 && !m.evidence) || isWhy)
      if (!demo && (r === 2 || m.evidence) && !isWhy) $('check').textContent = 'Explicar'
    }
    if (inventor && phase === 'work' && !demo && tone === 'warn') {
      for (const mark of marks) {
        const [type, index] = mark.split('-')
        const box = root.querySelectorAll(
          type === 'bilhete'
            ? '.tickets button'
            : type === 'frase'
              ? '.report button'
              : type === 'linha'
                ? '.pairlist>div'
                : type === 'pista'
                  ? '#work .cards button'
                  : '#work .boxy',
        )[Number(index)]
        box?.classList.add('revisit')
        box?.setAttribute('aria-invalid', 'true')
      }
    }
    if (field && wonNow) {
      $('bulb').hidden = true
      if (count(n) < 3) $('retry').hidden = true
    }
    // O mapa já está na barra e na festa: aqui ele só marcava o lugar dos outros botões.
    if (quadro) root.querySelector('.side button[data-do=map]')?.remove()
    $('play').scrollTop = scroll
    if (active) {
      const find = (k) => $('play').querySelector('[data-do="' + k + '"]:not(:disabled)')
      const counterpart = active.startsWith('inc:')
        ? active.split(':').slice(0, 2).join(':') + ':' + -Number(active.split(':')[2])
        : null
      const next =
        active === 'demo'
          ? 'pauseDemo'
          : active === 'check' && wonNow
            ? 'next'
            : active === 'pauseDemo' && demo && stage === demoEnd()
              ? 'againDemo'
              : 'check'
      const el = find(active) || find(counterpart) || find(next)
      if (el && !el.closest('[inert]')) el.focus({ preventScroll: true })
    }
    $('announce').textContent =
      (recado() || (segunda() ? feito({ m, n, S, first }) + ' ' : '') + pergunta()) +
      ' ' +
      (phase === 'work' && !demo ? $('work').querySelector('.sumline')?.innerText || '' : '')
  }
  function nextLabel() {
    return Object.keys(book.done).length === games.length * 3
      ? 'Ver mapa'
      : count(n) < 3
        ? 'Próxima estrela'
        : n === games.length || host.noNext
          ? 'Voltar'
          : 'Próxima atividade'
  }
  function feedback(t, type = 'warn') {
    msg = t
    tone = type
    paint()
    $('play').scrollTop = 0
    if (phase === 'why' && type === 'ok') {
      root.querySelector('.choices button')?.focus({ preventScroll: true })
      if (advanced && innerWidth < 741)
        root.querySelector('.side')?.scrollIntoView({ block: 'nearest' })
    }
    if (advanced && phase === 'win' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root
        .querySelector('.stars .current svg, .kz-rodadas__uma[aria-current] svg')
        ?.animate(
          [
            { transform: 'scale(.7)' },
            { transform: 'scale(1.4) rotate(15deg)' },
            { transform: 'none' },
          ],
          { duration: 620, easing: 'ease-out' },
        )
    }
  }

  // As pistas da pergunta que está na tela, da mais simples à mais direta.
  function pistas() {
    const words = games[n - 1].words || []
    return (
      phase === 'why'
        ? [
            m.cue || words[3] || m.h,
            inventor ? words[1] : intermediate && !advanced ? words[2] : '',
          ]
        : [m.h, advanced ? (advancedInventor && words[2] === m.h ? words[1] : words[2]) : '']
    ).filter(Boolean)
  }
  // A primeira frase que ainda não apareceu nesta rodada. Depois de todas, volta à primeira.
  function novaFrase(frases) {
    const semAinda = (t) => t.replace(/^Ainda não\. /, '')
    const frase = frases.find((t) => t && !ditos.has(semAinda(t))) || frases.find(Boolean)
    ditos.add(semAinda(frase))
    return frase
  }
  /** Enquanto a resposta vai e volta, o botão diz "Conferindo". */
  async function conferindo(pedir) {
    quadro?.conferindo(true)
    try {
      return await pedir()
    } finally {
      quadro?.conferindo(false)
    }
  }
  function check() {
    if (exploring) return enter(n, r)
    if (phase === 'why' && reason < 0) return feedback('Falta escolher uma resposta.')
    if (phase === 'why' && testadas.has(reason))
      return feedback('Essa resposta você já testou. Escolha outra.')
    if (m.kind === 'link' && S.includes(-1))
      return feedback(
        'Falta o bilhete ' + (S.indexOf(-1) + 1) + '. Toque em uma ficha e depois nesse bilhete.',
      )
    if (!intermediate && n === 1 && r === 2) {
      const value = S[0] + 2 * S[1] + 5 * S[2]
      if (value !== 9) return feedback(m.calc(S) + '. Tem de dar ' + M(m.visual.note) + '.')
      if (!first) {
        first = S.slice()
        S = m.init.slice()
        historyList = []
        save()
        return feedback('Primeiro troco certo. Agora monte com outras peças.', 'ok')
      }
      if (first.join() === S.join())
        return feedback(
          'As peças são as mesmas. Troque uma nota por moedas ou junte moedas em uma nota.',
        )
    }
    if (field) {
      phase = 'why'
      save()
      return paint()
    }
    if (S.every((v, i) => m.init[i] === v))
      return feedback('Primeiro, ' + m.goal[0].toLowerCase() + m.goal.slice(1))
    return transact(async () => {
      clearTimeout(delay)
      await queue.catch(() => {})
      const play = makePlay()
      const reply = await conferindo(() => host.submit(r, play))
      if (life.signal.aborted) return
      dirty = false
      marks = reply.marks || []
      if (reply.passed) {
        book.done[key()] = 1
        book.draft[key()] = { play, feedback: reply.feedback }
        phase = 'win'
        ;[m.success, m.why, m.prediction] = String(reply.feedback || 'Estrela conquistada!').split(
          '\n',
        )
        return feedback(m.success, 'ok')
      }
      if (reply.marks?.includes('justificar')) {
        phase = 'why'
        ditos.clear()
        save()
        return feedback('', 'ok')
      }
      if (!reply.marks?.includes('justificativa')) {
        phase = 'work'
        reason = -1
        record = inventor ? snapshot() : m.calc(S)
        return feedback(novaFrase([reply.feedback, ...pistas()]))
      }
      testadas.add(reason)
      feedback(
        testadas.size > 1
          ? 'Sobrou uma resposta. Leia por que ela combina com o caso.'
          : novaFrase([reply.feedback, ...pistas()]),
      )
    })
  }
  function change([a, i, j]) {
    if (phase !== 'work') return
    if (
      m.kind === 'trade' &&
      a === 'set' &&
      i === 1 &&
      j &&
      m.visual.start + (S[0] === 2 ? m.visual.sale - 1 : S[0] * m.visual.sale) < m.visual.p
    )
      return feedback(
        S[0]
          ? 'Ainda falta R$ 1. Desfaça a venda e compare com a outra proposta.'
          : 'O dinheiro ainda não é suficiente. Quem quer comprar a pipa?',
      )
    if (a === 'pick') {
      chosen = chosen === i ? -1 : i
      msg = tone = ''
      paint()
      return
    }
    const old = S.slice(),
      tradeStart = investigating && flightOfTrade(a, i, j, m, root)
    const pos = (where) =>
      root.querySelector(where + ' [data-do="flip:' + i + '"] img')?.getBoundingClientRect()
    const origin = m.kind === 'kit' ? pos(S[i] ? '.crate' : '.stock') : null
    const movesFunds = ['village', 'payPix'].includes(m.kind) && a === 'inc'
    const sourceIndex = Number(m.kind === 'payPix' ? j < 0 : j > 0)
    const startPoint = movesFunds
      ? root.querySelectorAll('.flowAccounts img')[sourceIndex].getBoundingClientRect()
      : null
    const motionBars = '.outbars b,.weights span,.stack i'
    const labWidths =
      m.kind === 'lab'
        ? Array.from($('work').querySelectorAll(motionBars), (k) => [k.style.width, k.style.flex])
        : null
    const oldNote =
      m.money && j < 0
        ? $('work')
            .querySelectorAll('.notes')
            [i]?.querySelectorAll('.has')
            [old[i] - 1]?.getBoundingClientRect()
        : null
    const oldWidths = Array.from($('work').querySelectorAll('.fill i'), (k) => k.style.width)
    const transfer = m.kind === 'pay' && a === 'inc'
    if (m.kind === 'split') chosen = -1
    const splitting = m.kind === 'split' && a === 'inc'
    const zone = j === 1 ? '.freeMoney .pic' : '[data-zone="' + i + '"] .tokens .pic'
    const source = splitting
      ? root.querySelector(zone)
      : transfer
        ? root.querySelector('[data-do="inc:' + i + ':' + j + '"] .cash')
        : a === 'place' && chosen >= 0
          ? root.querySelector('[data-do="pick:' + chosen + '"] img')
          : null
    const from = source?.getBoundingClientRect()
    const returned = a === 'place' && chosen < 0 && S[i] >= 0 ? S[i] : -1
    const fromTicket =
      returned >= 0
        ? root.querySelector('[data-do="place:' + i + '"] img')?.getBoundingClientRect()
        : null
    if (a === 'place') {
      if (chosen < 0 && S[i] < 0) return feedback('Primeiro toque na ficha que quer colocar aqui.')
      if (chosen >= 0 && S.includes(chosen)) S[S.indexOf(chosen)] = S[i]
      S[i] = chosen
      chosen = -1
    }
    if (a === 'inc') {
      S[i] += j
      if (m.kind === 'window') S[1] = -1
    }
    if (a === 'toggle') {
      S[0] ^= 1 << i
      S[1] |= 1 << i
    }

    if (a === 'flip') {
      S[i] = +!S[i]
      if (m.kind === 'prices') S[3] = -1
      if (m.kind === 'basket') S[4] = -1
    }
    if (a === 'set') {
      S[i] = j
      if (intermediate && m.kind === 'growth') S[1] |= 1 << j
    }
    if (a === 'see') S[0] |= i
    if (S.join() !== old.join()) {
      antes = null
      historyList.push(old)
      if (historyList.length > 50) historyList.shift()
    }
    msg = tone = ''
    save()
    paint()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (labWidths) {
        $('work')
          .querySelectorAll(motionBars)
          .forEach((el, t) => {
            if (!labWidths[t]) return
            const [width, flex] = labWidths[t]
            if (width && el.style.width !== width)
              el.animate([{ width }, { width: el.style.width }], {
                duration: 380,
                easing: 'ease-out',
              })
            if (flex && el.style.flex !== flex)
              el.animate(
                [{ flexGrow: parseFloat(flex) }, { flexGrow: parseFloat(el.style.flex) }],
                { duration: 380, easing: 'ease-out' },
              )
          })

        if (m.money && a === 'inc') {
          const card = $('work').querySelectorAll('.controlA')[i]
          if (j === 1)
            card.querySelectorAll('.has')[S[i] - 1]?.animate(
              [
                { transform: 'translateY(-32px) rotate(-15deg)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              { duration: 420 },
            )
          if (oldNote) {
            const node = document.createElement('div')
            node.className = 'returnedNote'
            node.textContent = i ? 10 : 5
            node.style.cssText =
              'top:' +
              oldNote.top +
              'px;left:' +
              oldNote.left +
              'px;width:' +
              oldNote.width +
              'px;height:' +
              oldNote.height +
              'px;background:' +
              (i ? '#ffd893' : '#a0eada')
            root.append(node)
            node.animate(
              [
                { transform: 'none', opacity: 1 },
                { transform: 'translateY(-46px) rotate(15deg)', opacity: 0 },
              ],
              { duration: 370 },
            ).onfinish = () => node.remove()
          }
        }
        if (m.kind === 'lab')
          $('work')
            .querySelector('.sumline')
            .animate([{ transform: 'scale(.96)' }, { transform: 'none' }], { duration: 210 })
      }
      if (m.kind === 'measure' && a === 'inc') {
        const card = $('work').querySelectorAll('.meters .boxy')[i]
        const target = card.querySelectorAll('.exists,.picked')
        if (j > 0)
          target[target.length - 1]?.animate(
            [
              { transform: 'translateY(-32px) scale(.4)', opacity: 0.2 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 360 },
          )
        else
          card
            .querySelector('strong:last-of-type')
            ?.animate([{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 260 })
      }
      $('work')
        .querySelectorAll('.fill i')
        .forEach((el, t) => {
          if (oldWidths[t] && el.style.width !== oldWidths[t])
            el.animate([{ width: oldWidths[t] }, { width: el.style.width }], {
              duration: 380,
              easing: 'ease-out',
            })
        })
      if (origin) {
        const end = pos(S[i] ? '.crate' : '.stock')
        if (end) {
          const img = document.createElement('img')
          img.src = ART[m.visual.products[i][0]]
          img.alt = ''
          img.className = 'flight'
          img.style.cssText =
            'position:fixed;left:' +
            origin.x +
            'px;top:' +
            origin.y +
            'px;width:' +
            origin.width +
            'px;height:' +
            origin.height +
            'px;pointer-events:none;z-index:110;'
          frame.append(img)
          img.animate(
            [
              { transform: 'translate(0,0)' },
              {
                transform: `translate(${end.x - origin.x + (end.width - origin.width) / 2}px,${end.y - origin.y + (end.height - origin.height) / 2}px) scale(${end.width / origin.width})`,
              },
            ],
            { duration: 390, easing: 'ease-in-out' },
          ).onfinish = () => img.remove()
        }
      }
      if (m.kind === 'measure' && a === 'inc') {
        const card = $('work').querySelectorAll('.meters .boxy')[i]
        const target = card.querySelectorAll('.exists,.picked')
        if (j > 0)
          target[target.length - 1]?.animate(
            [
              { transform: 'translateY(-32px) scale(.4)', opacity: 0.2 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 360 },
          )
        else
          card
            .querySelector('strong:last-of-type')
            ?.animate([{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 260 })
      }
      if (fromTicket) {
        const to = root
          .querySelector('[data-do="pick:' + returned + '"] img')
          ?.getBoundingClientRect()
        if (to) {
          const flight = document.createElement('img')
          flight.alt = ''
          flight.src = ART[m.rows[returned][0]]
          flight.className = 'flight'
          flight.style.cssText =
            'left:' +
            fromTicket.x +
            'px;top:' +
            fromTicket.y +
            'px;width:' +
            fromTicket.width +
            'px;height:' +
            fromTicket.height +
            'px'
          frame.append(flight)
          flight.animate(
            [
              { transform: 'none' },
              {
                transform:
                  'translate(' +
                  (to.x - fromTicket.x + (to.width - fromTicket.width) / 2) +
                  'px,' +
                  (to.y - fromTicket.y + (to.height - fromTicket.height) / 2) +
                  'px) scale(' +
                  to.width / fromTicket.width +
                  ')',
              },
            ],
            { duration: 430, easing: 'ease-in-out' },
          ).onfinish = () => flight.remove()
        }
      }
      if (movesFunds) {
        const dest = root
          .querySelectorAll('.flowAccounts img')
          [1 - sourceIndex].getBoundingClientRect()
        const coin = document.createElement('div')
        coin.className = 'flyingAmount'
        coin.innerHTML = pic('coin') + M(m.kind === 'payPix' ? 2 : 1)
        coin.style.left = startPoint.left + startPoint.width / 2 - 39 + 'px'
        coin.style.top = startPoint.top + startPoint.height / 2 + 'px'
        frame.append(coin)
        const dx = dest.left - startPoint.left
        coin.animate(
          [
            { transform: 'translate(0,0)' },
            { transform: 'translate(' + dx / 2 + 'px,-52px)' },
            { transform: 'translate(' + dx + 'px,0)' },
          ],
          { duration: 550, easing: 'ease-in-out' },
        ).onfinish = () => coin.remove()
      }
    }
    if (
      m.kind === 'trade' &&
      a === 'set' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      if (investigating) {
        tradeAfter(tradeStart, i, j, root, ART)
        if ((i === 0 && j > 0) || (i === 1 && !j))
          root.querySelectorAll('.pocket .tokens img').forEach((coin, k) => {
            coin.animate(
              [
                { transform: 'translateY(-48px) scale(.55)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              { duration: 300, delay: k * 32, fill: 'backwards' },
            )
          })
      } else {
        const obj = $('mygoods').querySelector('img')
        obj.animate(
          [
            { transform: 'translateX(' + (i ? 80 : -70) + 'px) scale(.74)', opacity: 0.3 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 380, easing: 'ease-out' },
        )
      }
    }
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const dest = splitting
        ? root.querySelector(
            j === 1 ? '[data-zone="' + i + '"] .tokens .pic:last-child' : '.freeMoney .pic',
          )
        : transfer
          ? root.querySelector('[data-do="inc:' + i + ':' + -j + '"] .cash')
          : root.querySelector('[data-do="place:' + i + '"] img')
      if (!dest) return
      const to = dest.getBoundingClientRect(),
        ghost = source.cloneNode(true)
      ghost.classList.add('flight')
      ghost.style.cssText =
        'left:' +
        from.x +
        'px;top:' +
        from.y +
        'px;width:' +
        from.width +
        'px;height:' +
        from.height +
        'px'
      frame.append(ghost)
      ghost.animate(
        [
          { transform: 'translate(0,0)' },
          {
            transform:
              'translate(' +
              (to.x - from.x) +
              'px,' +
              (to.y - from.y) +
              'px) scale(' +
              to.width / from.width +
              ')',
          },
        ],
        { duration: 380, easing: 'ease-in-out' },
      ).onfinish = () => ghost.remove()
    }
  }

  const entries = new Map()
  const num = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  const noteKey = () => chaveDoCaderno(host.tier, host.attemptId, key())
  function logbook() {
    if (!entries.has(key())) {
      let text = ''
      try {
        if (host.attemptId) text = sessionStorage.getItem(noteKey()) || ''
      } catch {}
      entries.set(key(), { text, tests: [], trials: [] })
    }
    return entries.get(key())
  }
  function snapshot(state = S) {
    if (m.kind === 'lab') return labSnapshot(m, n, state)
    const richer = (investigating && detailNotes(state, m, detail)) || detail(state, m)
    if (richer) return richer
    const v = m.visual
    if (m.kind === 'link')
      return state.map((id, i) => i + 1 + ' · ' + (id < 0 ? '…' : m.rows[id][1])).join(' / ')
    if (m.kind === 'kit' && !state.some(Boolean)) return 'Cesta vazia · ' + m.calc(state)
    if (m.kind === 'kit')
      return (
        v.products
          .filter((_, i) => state[i])
          .map((t) => t[1])
          .join(' + ') +
        ' → ' +
        m.calc(state)
      )
    if (m.kind === 'ledger' && !state.some(Boolean)) return 'Nenhum registro · ' + m.calc(state)
    if (m.kind === 'ledger')
      return (
        v.arr
          .filter((_, i) => state[i])
          .map((t) => t[1])
          .join(' + ') +
        ' → ' +
        m.calc(state)
      )
    if (m.kind === 'review')
      return v.items.filter((_, i) => state[i]).join(' ') || 'Nenhuma evidência selecionada.'
    if (m.kind === 'test') return v.show(state[0]) + ' → ' + m.calc(state)
    if (m.kind === 'measure')
      return state[0] + ' × R$ 5 + ' + state[1] + ' × R$ 10 → ' + m.calc(state)
    return m.calc(state)
  }
  function compareLog() {
    const item = logbook()
    if (item.tests.length < 2) return
    if (advancedInventor) {
      const [first, second] = item.trials
      if (!first || !second) return
      const changed = second.flatMap((value, i) => (value === first[i] ? [] : [i]))
      $('compareNote').textContent =
        m.kind === 'lab'
          ? (changed.length === 1
              ? 'Você mudou só um dado. ' + m.controls[changed[0]].label + '. '
              : 'Mais de um dado mudou. Tente isolar um deles. ') +
            resultOf(m, n, first) +
            ' → ' +
            resultOf(m, n, second)
          : 'Compare as posições ' +
            changed.map((i) => i + 1).join(' e ') +
            '. Que pista mudou sua decisão?'
      return
    }
    const old = item.trials?.[0],
      recent = item.trials?.[1]
    if (
      !old ||
      !recent ||
      ![old, recent].every(
        (a) =>
          Array.isArray(a) &&
          a.length === S.length &&
          a.every((x) => Number.isInteger(x) && Math.abs(x) <= 20),
      )
    )
      return
    let tip = 'O que mudou entre os dois testes?'
    const moneyDiff = (x, label) =>
      label +
      (Math.abs(x) < 0.005
        ? ' ficou igual.'
        : (x > 0 ? ' aumentou ' : ' diminuiu ') + cash(Math.abs(x)) + '.')
    if (m.kind === 'kit')
      tip = moneyDiff(
        old.reduce((sum, x, i) => sum + (x - recent[i]) * m.visual.products[i][2], 0),
        'O saldo',
      )
    if (m.kind === 'payPix')
      tip = moneyDiff(2 * (recent[0] - old[0]), 'O saldo da loja') + ' A soma continua em R$ 30.'
    if (m.kind === 'race') {
      const delta = (t) => m.visual.compound(t) - m.visual.simple(t)
      tip = moneyDiff(delta(recent[0]) - delta(old[0]), 'A diferença entre os saldos')
    }
    if (investigating) {
      if (m.kind === 'test') {
        const [a, b] = [old[0], recent[0]]
        tip = 'Compare os resultados. ' + m.visual.show(a) + ' → ' + m.visual.show(b) + '.'
        if (n === 41) tip = moneyDiff((b - a) * 200, 'O saldo final')
        if ([12, 43, 46].includes(n))
          tip = 'Compare a variação. ' + m.calc(old) + ' → ' + m.calc(recent) + '.'
        if (n === 45)
          tip =
            'A massa útil mudou de ' +
            num(a * m.visual.util) +
            ' g para ' +
            num(b * m.visual.util) +
            ' g.'
      }
      if (m.kind === 'basket')
        tip = moneyDiff(
          m.visual.arr.reduce((k, [p], i) => k + (recent[i] - old[i]) * p, 0),
          'O preço de A',
        )
    } else {
      if (m.kind === 'test' && n === 43 && r === 1)
        tip = moneyDiff(-9 * (recent[0] - old[0]), 'O custo da cesta')
      if (m.kind === 'test' && n === 41)
        tip = moneyDiff(-25 * (recent[0] - old[0]), 'O saldo livre')
      if (m.kind === 'test' && n === 45 && r === 1)
        tip =
          'A massa útil mudou de ' + num(old[0] * 675) + ' g para ' + num(recent[0] * 675) + ' g.'
      if (m.kind === 'test' && (n === 9 || n === 42))
        tip = moneyDiff((recent[0] - old[0]) * (n === 42 ? 22.5 : 10), 'O saldo')
    }
    if (m.kind === 'weeks') tip = moneyDiff((recent[0] - old[0]) * m.visual.d, 'O valor guardado')
    if (m.kind === 'measure')
      tip = moneyDiff((recent[0] - old[0]) * 5 + (recent[1] - old[1]) * 10, 'O total')
    if (m.kind === 'ledger')
      tip = moneyDiff(
        old.reduce((sum, x, i) => sum + (recent[i] - x) * m.visual.arr[i][0], 0),
        'O total',
      )
    $('compareNote').textContent = investigating ? drift(old, recent, tip, m, n) : tip
  }

  function journal() {
    const [word, definition, example] = games[n - 1].words
    if (quadro)
      quadro.abrir(
        diarioDeTestes(() => ({
          palavra: games[n - 1].words,
          rodada: r + 1 + ' · ' + levels[r],
          previsao: research ? prediction(phase === 'win') : '',
          rotulo: 'Minha previsão ou explicação',
          dica: 'Se eu mudar… acho que… porque…',
          texto: logbook().text,
          testes: testesGuardados(logbook(), { aberta: phase === 'work', mesa: S }),
          agora: phase === 'win' ? '' : snapshot(),
          jaGuardado: logbook().trials.at(-1)?.join() === S.join(),
          nota: research ? 'O diário guarda os dois últimos testes desta estrela.' : '',
        })),
      )
    else
      $('library').innerHTML =
        `<div class="wordTitle">${pic(DATA[n - 1][1])}<div><small>Caderno de investigação · ${levels[r]}</small><h2 id="word" tabindex="-1" autofocus>${word}</h2></div></div><p>${definition}</p><div class="notepad">${example}</div><section class="journal">${research ? prediction(phase === 'win') : ''}<label for="hyp">Minha previsão ou explicação</label><textarea rows="2" maxlength="280" id="hyp" placeholder="Se eu mudar… acho que… porque…"></textarea><div class="memo"><strong>${snapshot()}</strong>${btn('recordTest', 'Registrar teste', 'example')}</div>${research ? '<small class="keepTwo">O caderno guarda os dois últimos testes desta estrela.</small>' : ''}<ol id="savedTests"  aria-live="polite"></ol><div id="compareNote" role="status"></div>${btn('clearTest', 'Excluir último teste', '', 'id="clearTest"')}</section><div class="wordActions">${btn('readWord', ico('Volume2') + ' Ouvir') + btn('close', 'Voltar', 'primary')}</div>`
    if (field) $('library').setAttribute('aria-label', 'Caderno de investigação')
    $('hyp').value = logbook().text
    $('hyp').oninput = () => {
      logbook().text = $('hyp').value
      try {
        if (host.attemptId) sessionStorage.setItem(noteKey(), logbook().text)
      } catch {}
    }
    showTests()
    if (field) $('library').showModal()
  }
  function showTests() {
    if (quadro) {
      quadro.atualizar()
      return compareLog()
    }
    $('savedTests').replaceChildren(
      ...logbook().tests.map((t, i) => {
        const li = document.createElement('li'),
          entry = logbook()
        li.textContent = t
        const trial = entry.trials?.[i]
        if (phase === 'work' && entry.trials?.length === entry.tests.length && trial) {
          const b = document.createElement('button')
          b.type = 'button'
          b.dataset.do = 'recall:' + i
          b.setAttribute('aria-label', 'Retomar teste ' + (i + 1))
          if (S.join() === trial.join()) {
            b.textContent = 'Atual'
            b.disabled = true
          } else b.textContent = 'Retomar'
          li.append(b)
        }
        return li
      }),
    )
    $('compareNote').textContent = ''
    $('library').querySelector('[data-do=recordTest]').hidden = phase === 'win'
    $('clearTest').hidden = phase === 'win' || !logbook().tests.length
    compareLog()
  }

  function words() {
    if (inventor) return journal()
    if (quadro) return quadro.abrir(cadernoDePalavras(games[n - 1].words))
    const [word, definition, example] = games[n - 1].words
    $('library').innerHTML =
      `<div class="wordTitle">${pic(DATA[n - 1][1])}<div><small>Caderno de palavras</small><h2 id="word">${word}</h2></div></div><p>${definition}</p><div class="notepad">${example}</div><div class="wordActions">${btn('readWord', ico('Volume2') + ' Ouvir') + btn('close', 'Voltar', 'primary')}</div>`
    $('library').setAttribute('aria-label', 'Caderno de palavras')
    $('library').showModal()
  }
  listen($('library'), 'close', () => {
    silence()
    if (field) $('library').removeAttribute('aria-label')
  })
  function adult() {
    if (quadro)
      return quadro.abrir(
        paraOAdulto({
          helena: host.artes?.helena,
          jogo: DATA[n - 1][0],
          seAprende: inventor ? games[n - 1].skill : advanced ? games[n - 1].objective : m.h,
          comoAjudar:
            'Peça à criança que mostre o que mudaria se tentasse outra opção. Depois, convide-a a explicar como conferiu o resultado.',
          paraPerguntar: games[n - 1].rounds[2].ask,
          asTeclas:
            'São três rodadas, e cada uma vale uma estrela. Dica dá uma pista, Desfazer volta um passo e Recomeçar limpa a rodada. Ouvir lê a atividade em voz alta.',
          nota:
            'Simulação educativa com valores fictícios.' +
            (REGRAS.includes(n) ? ' Regras conferidas em dezembro de 2026.' : ''),
        }),
      )
    $('library').innerHTML =
      `<h2>Para a família</h2><strong>${n}. ${DATA[n - 1][0]}</strong><p>${inventor ? games[n - 1].skill : advanced ? games[n - 1].objective : m.h}</p><p><b>Para conversar</b><br>${games[n - 1].rounds[2].ask}</p><p>Peça à criança que mostre o que mudaria se tentasse outra opção. Depois, convide-a a explicar como conferiu o resultado.</p><p>As estrelas abrem três desafios. A lâmpada dá uma pista, a seta curva desfaz e o botão rosa recomeça o desafio. Ouvir lê a atividade em voz alta.</p><small>Simulação educativa com valores fictícios. ${REGRAS.includes(n) ? 'Regras conferidas em dezembro de 2026. ' : ''}</small>${btn('close', 'Voltar à atividade', 'primary')}`
    $('library').showModal()
  }
  function run(str) {
    if (busy) return
    if (inventor) {
      if (str.startsWith('forecast:') && m.forecast && phase === 'work') {
        const j = +str.slice(-1),
          entry = logbook()
        entry.guess = entry.guess === j ? undefined : j
        save()
        for (const el of $('library').querySelectorAll('.forecast button')) {
          const active = entry.guess === +el.dataset.do.slice(-1)
          el.classList.toggle('active', active)
          el.setAttribute('aria-pressed', active)
        }
        const predict = root.querySelector('button.predict')
        if (predict && !historyList.length && S.join() === m.init.join())
          predict.innerHTML =
            ico('BookOpen') + (entry.guess ? ' Rever previsão' : ' Fazer previsão')
        return
      }
      if (str.startsWith('recall:') && phase === 'work') {
        const stored = logbook().trials?.[Number(str.split(':')[1])]
        if (!stored) return
        historyList.push(S.slice())
        S = stored.slice()
        chosen = reason = -1
        msg = tone = record = ''
        $('library').close()
        save()
        paint()
        $('play').scrollTop = 0
        $('notebook').focus({ preventScroll: true })
        return
      }
      if (str === 'clearTest') {
        logbook().pin = false
        const entry = logbook()
        entry.tests.pop()
        entry.trials?.pop()
        save()
        showTests()
        if (field)
          $('library').querySelector('[data-do=recordTest]').textContent = 'Registrar teste'
        return
      }
      if (str === 'unpin') {
        logbook().pin = false
        paint()
        return
      }
      if (str === 'recordTest' || str === 'pin' || str === 'variant') {
        const entry = logbook(),
          s = snapshot(),
          same = entry.trials.at(-1)?.join() === S.join()
        if (!same) {
          entry.tests = [...entry.tests, s].slice(-2)
          entry.trials = [...entry.trials, S.slice()].slice(-2)
        }
        if (str !== 'recordTest') {
          silence()
          entry.pin = true
          if (str === 'variant') {
            // A estrela já foi registrada. Explorar outros valores não altera a tentativa concluída.
            exploring = true
            phase = 'work'
            reason = -1
            historyList = []
            record = ''
          }
          msg = tone = ''
          save()
          paint()
          $('work').querySelector('button:not(:disabled)')?.focus({ preventScroll: true })
          if (innerWidth < 741) root.querySelector('.pinCard')?.scrollIntoView({ block: 'nearest' })
          return
        }
        showTests()
        save()
        if (field)
          $('library').querySelector('[data-do="recordTest"]').textContent = same
            ? 'Já registrado'
            : 'Registrado ✓'
        return
      }
    }
    const [a, b, c] = str.split(':'),
      i = +b,
      j = +c
    if (advancedInventor && demo && stage === demoEnd() && (a === 'tell' || a === 'listen'))
      return speaking ? silence() : say(demoText())
    if (intermediate && demo && (a === 'tell' || a === 'listen')) {
      const turnOn = !narrated
      silence()
      narrated = turnOn
      paused = !turnOn
      paint()
      showStep()
      return
    }
    if (['listen', 'readWord'].includes(a) && speaking) return silence()
    if (a === 'words') {
      silence()
      return words()
    }
    if (a === 'table' && m.kind === 'lab') {
      silence()
      return ledgerView({ m, n, r, S, $, btn })
    }
    if (a === 'table' && investigating && [42, 43].includes(n)) {
      silence()
      return timelineTable({
        n,
        r,
        S,
        $,
        btn,
        visual: inventorModel(games[n - 1].rounds[1], 1, true).visual,
      })
    }
    if (a === 'readWord') return say([...games[n - 1].words.slice(0, 3), ...(m.forecast || [])])

    silence()
    if (a === 'map') return leave()
    if (a === 'level') {
      if (demo) endDemo(true)
      if ((i === r && !festa) || field) return
      return transact(async () => {
        await flush()
        enter(n, i)
      })
    }
    if (a === 'adult') {
      if (demo) {
        paused = true
        paint()
        showStep()
      }
      return adult()
    }
    if (a === 'close') return $('library').close()
    if (
      demo &&
      ['listen', 'voice', 'prompt', 'adult', 'pauseDemo', 'demoPrev', 'demoNext'].includes(a)
    ) {
      paused = a === 'pauseDemo' ? !paused : true
      if (a === 'demoPrev' || a === 'demoNext')
        return jumpStep(Math.min(demoEnd(), Math.max(0, stage + (a === 'demoPrev' ? -1 : 1))))
      paint()
      showStep()
      if (a === 'pauseDemo') return
      if (a === 'voice' || a === 'listen' || a === 'prompt') return say(demoText())
    }
    if (a === 'listen') {
      return say(
        phase === 'why'
          ? [...doBalao().slice(0, 2), ...reasons(), msg]
          : phase === 'win'
            ? [...doBalao(), m.why]
            : [
                m.q,
                m.goal,
                ...(intermediate
                  ? inventor
                    ? m.kind === 'lab'
                      ? labSpeech(m, n, S)
                      : inventorSpeech(m, S)
                    : readData(m, S)
                  : m.facts
                    ? [...m.facts, ...m.ids.map((k) => m.rows[k][1] + '. ' + m.rows[k][2])]
                    : (m.visual?.facts || m.visual?.items || m.visual?.goods || []).map(
                        (t) => t[1],
                      )),
                msg,
              ],
      )
    }
    if (a === 'voice' || a === 'prompt') return say(a === 'prompt' ? pergunta() : doBalao())
    if (a === 'endDemo') return endDemo(true)
    if (a === 'againDemo') {
      const voice = narrated,
        abertura = abrindo
      endDemo(false)
      startDemo(abertura)
      if (voice) run('tell')
      return
    }
    if (demo) return
    if (a === 'demo') return startDemo()
    if (a === 'next' && quadro && count(n) === 3 && !festa) {
      festa = true
      paint()
      return root.querySelector('.kz-fim h2')?.focus({ preventScroll: true })
    }
    if (a === 'next')
      return count(n) < 3
        ? enter(
            n,
            range3.find((l) => !won(n, l)),
          )
        : n === games.length || host.noNext
          ? leave()
          : transact(() => host.open(n + 1))
    if (a === 'barter')
      return feedback('Dedé não quer a pipa. Procure uma pessoa que queira comprá-la.')
    if (a === 'hint') {
      if (!exploring) host.onHint?.(r)
      if (!field) save()
      const frases = pistas()
      if (frases.every((t) => ditos.has(t))) for (const t of frases) ditos.delete(t)
      feedback(novaFrase(frases), 'hinting')
      return
    }
    if (a === 'restart') {
      if (phase === 'win') return transact(() => host.restart())
      antes = { S, first, phase, reason, historyList, msg, tone, record, guess: logbook().guess }
      if (advancedInventor) logbook().pin = false
      if (m.forecast) logbook().guess = undefined
      reset()
      aoTopo()
      return
    }
    if (a === 'undoRestart') {
      if (!antes) return
      ;({ S, first, phase, reason, historyList, msg, tone, record } = antes)
      if (m.forecast) logbook().guess = antes.guess
      antes = null
      save()
      return paint()
    }
    if (a === 'undo') {
      if (phase === 'why') {
        phase = 'work'
        reason = -1
      } else if (historyList.length) S = historyList.pop()
      chosen = -1
      msg = tone = ''
      save()
      paint()
      return
    }
    if (a === 'selectCoin') return change(['pick', 9])
    if (a === 'dropCoin') {
      if (S[0] + S[1] < m.visual.total) {
        chosen = -1
        change(['inc', i, 1])
      }
      return
    }
    if (a === 'why') {
      reason = i
      msg = tone = ''
      save()
      paint()
      return
    }
    if (a === 'check') return check()
    change([a, i, j])
  }
  if (advancedInventor) {
    listen(root, 'input', (e) => {
      const el = e.target
      if (busy || !el.matches('.labRange') || demo || phase !== 'work') return
      const i = +el.dataset.index
      if (el.dataset.before === undefined) {
        el.dataset.before = S[i]
        silence()
      }
      S[i] = +el.value
      const tmp = document.createElement('div')
      tmp.innerHTML = bench()[0]
      const old = $('work')
      for (const q of [
        '.weights',
        '.wtext',
        '.readingA',
        '.sumline',
        '.chartA',
        '.outbars',
        '.journey',
        '.stack',
        '.keyStack',
      ]) {
        if (tmp.querySelector(q)) old.querySelector(q).replaceWith(tmp.querySelector(q))
      }
      const pin = root.querySelector('.pinCard')
      if (pin && compareNow()) pin.outerHTML = compareNow()
      const c = tmp.querySelectorAll('.controlA')[i],
        k = old.querySelectorAll('.controlA')[i]
      for (const q of ['.moveA', '.ticks']) k.querySelector(q).replaceWith(c.querySelector(q))
      el.setAttribute('aria-valuetext', m.controls[i].show(m.values(S)[i]))
    })
    listen(root, 'change', (e) => {
      const el = e.target
      if (
        busy ||
        !el.matches('.labRange') ||
        demo ||
        phase !== 'work' ||
        el.dataset.before === undefined
      )
        return
      const i = +el.dataset.index,
        old = S.slice()
      old[i] = +el.dataset.before
      if (old.join() !== S.join()) {
        historyList.push(old)
        if (historyList.length > 50) historyList.shift()
      }
      msg = tone = ''
      save()
      paint()
      root
        .querySelectorAll('.labRange')
        [Array.from(m.controls.slice(0, i)).filter((c) => c.values.length >= 5).length]?.focus({
          preventScroll: true,
        })
    })
  }
  if (inventor) {
    listen(root, 'input', (e) => {
      const el = e.target
      if (el.id !== 'adjust' || demo || phase !== 'work') return
      if (el.dataset.before === undefined) {
        el.dataset.before = S[0]
        silence()
      }
      const x = Number(el.value),
        v = m.visual
      S[0] = x
      el.setAttribute('aria-valuetext', v.show(x))
      root.querySelectorAll('.blocks i').forEach((tick, i) => {
        tick.classList.toggle('painted', i < x)
      })
      for (const q of ['.meterTitle b', '.stepper b']) root.querySelector(q).textContent = v.show(x)
      root.querySelector('.reading').textContent = v.detail(x).replaceAll('R$ ', 'R$\u00a0')
      root.querySelector('.sumline').textContent = m.calc(S)
      root
        .querySelector('.contrastLab')
        ?.replaceWith(
          document
            .createRange()
            .createContextualFragment(
              (investigating ? investigationLab : miniLab)(n, r, x, v, strip),
            ),
        )
      const buttons = root.querySelectorAll('.stepper button')
      buttons[0].disabled = x === 0
      buttons[1].disabled = x === v.hi
    })
    listen(root, 'change', (e) => {
      const el = e.target
      if (el.id !== 'adjust' || demo || phase !== 'work' || el.dataset.before === undefined) return
      const previous = Number(el.dataset.before)
      if (S[0] !== previous) {
        historyList.push([previous])
        if (historyList.length > 50) historyList.shift()
      }
      msg = tone = ''
      save()
      paint()
      $('adjust')?.focus({ preventScroll: true })
    })
  }
  const live = document.createElement('div')
  live.id = 'announce'
  live.className = 'screenOnly'
  live.setAttribute('aria-live', 'polite')
  live.setAttribute('aria-atomic', 'true')
  frame.append(live)
  listen(root, 'click', (e) => {
    const b = e.target.closest('button[data-do]')
    if (b && !b.disabled) run(b.dataset.do)
  })

  let paused = false,
    narrated = false
  const demoText = () => (m.lines || demoLines[m.kind])[stage]
  // O exemplo tem de um a três passos e uma fala a mais que os passos.
  const demoEnd = () => m.example.length
  // A mesa da rodada com outros números, só durante o exemplo (exemplos-financas.ts no core).
  const ownCase = (change) => {
    const scene = games[n - 1].rounds[r]
    return modelOf({ ...scene, ...change, visual: { ...scene.visual, ...change.visual } })
  }
  function startDemo(abertura = false) {
    saved = {
      S,
      first,
      phase,
      historyList,
      msg,
      tone,
      reason,
      record,
      chosen,
      m,
      scroll: $('play').scrollTop,
    }
    demo = true
    stage = 0
    // Na abertura quem passa os passos é a pessoa.
    paused = abrindo = abertura
    narrated = false
    // O exemplo nunca passa pela resposta da rodada (tests/activity-games-exemplos-financas.test.ts
    // no core): ou para antes da decisão, ou roda num caso próprio, com outros números.
    if (m.demoInit) m = { ...m, init: m.demoInit }
    if (m.kind === 'growth')
      m = ownCase({
        q: CASO_DA_BASE.q,
        visual: CASO_DA_BASE.visual,
        opts: CASO_DA_BASE.opts,
        init: intermediate ? CASO_DA_BASE.init : [-1],
        example: CASO_DA_BASE.example,
      })
    if (m.kind === 'time') m = ownCase({ q: CASO_DO_PRAZO.q, visual: CASO_DO_PRAZO.visual })
    if (m.kind === 'minimum')
      m = ownCase({ q: CASO_DO_MENOR_SALDO.q, visual: CASO_DO_MENOR_SALDO.visual })
    if (intermediate) {
      if (m.kind === 'trade')
        m = {
          ...m,
          q: investigating
            ? 'Veja como o dinheiro da venda entra na carteira.'
            : 'No exemplo, Debinha testa a venda da pipa. A compra fica com você.',
        }
      if (m.kind === 'link') m = { ...m, ...CASO_DO_BILHETE }
      if (m.kind === 'fraction')
        m = ownCase({ q: CASO_DA_COLECAO.q, visual: CASO_DA_COLECAO.visual })
    } else {
      if (m.kind === 'fraction')
        m = ownCase({
          q: CASO_DAS_PARTES.q,
          visual: CASO_DAS_PARTES.visual,
          init: CASO_DAS_PARTES.init,
        })
      if (m.kind === 'ledger')
        m = ownCase({
          q: CASO_DOS_RECIBOS.q,
          visual: CASO_DOS_RECIBOS.visual,
          init: CASO_DOS_RECIBOS.init,
        })
      if (m.kind === 'pack' && n === 3)
        m = {
          ...m,
          q: 'No exemplo, teste quanto custam dois produtos.',
          example: [
            ['flip', 2],
            ['flip', 1],
            ['flip', 2],
          ],
        }
      if (m.kind === 'race')
        m = { ...m, q: 'No exemplo, avance as duas contas e compare os ganhos.', init: [2] }
      if (m.kind === 'date' && n === 29)
        m = { ...m, q: 'No exemplo, acompanhe os dias depois do crédito.', init: [13] }
      if (m.kind === 'audit')
        m = {
          ...m,
          q: 'No exemplo, pratique marcar e desmarcar opções.',
          visual: {
            ...m.visual,
            facts: [
              ['book', 'Livro'],
              ['pencil', 'Lápis'],
              ['ball', 'Bola'],
              ['kite', 'Pipa'],
            ],
          },
        }
      if (m.kind === 'pay')
        m = m.visual.note
          ? ownCase({
              q: CASO_DO_TROCO.q,
              visual: CASO_DO_TROCO.visual,
              lines: CASO_DO_TROCO.lines,
            })
          : {
              ...m,
              visual: { p: 6, a: 'bread', item: 'pão' },
              q: 'No exemplo, o pão custa seis reais.',
              calc: ([a, b, c]) => 'No caixa · ' + cash(a + 2 * b + 5 * c),
            }
      if (m.kind === 'chart')
        m = ownCase({
          q: CASO_DO_GRAFICO.q,
          visual: CASO_DO_GRAFICO.visual,
          lines: CASO_DO_GRAFICO.lines,
        })
      if (m.kind === 'link')
        m = {
          ...m,
          q: 'Debinha vai desenhar. Escolha o que ela precisa.',
          ids: [1, 0],
          rows: [
            ['pencil', 'Lápis', 'Serve para escrever e desenhar.'],
            ['ball', 'Bola', 'Serve para jogar.'],
          ],
          facts: ['Desenhar no papel.'],
          init: [-1],
          example: [
            ['pick', 0],
            ['place', 0],
            ['place', 0],
          ],
        }
    }
    reset(false)
    paint()
    aoTopo()
    showStep()
  }
  function jumpStep(i) {
    clearTimeout(timer)
    if (i === stage + 1) {
      const act = m.example[stage]
      stage++
      change(act)
    } else {
      reset(false)
      stage = 0
      while (stage < i) change(m.example[stage++])
      paint()
    }
    showStep()
  }
  function showStep() {
    clearTimeout(timer)
    if (!demo) return
    if (narrated && !paused) {
      const step = stage
      say(demoText(), () => {
        if (!demo || paused || step !== stage || stage === demoEnd()) return
        timer = setTimeout(() => {
          if (demo && narrated && !paused && step === stage) jumpStep(stage + 1)
        }, 850)
      })
    }
    if (stage === demoEnd()) return
    const act = m.example[stage],
      el = $('inside').querySelector('[data-do="' + act.join(':') + '"]')
    el?.classList.add('pointer')
    if (advanced && innerWidth < 741) el?.scrollIntoView({ block: 'nearest' })
    if (!paused && !narrated)
      timer = setTimeout(
        () => {
          if (demo && !paused) jumpStep(stage + 1)
        },
        Math.max(3300, demoText().length * 75),
      )
  }
  function endDemo(redraw) {
    silence()
    clearTimeout(timer)
    demo = abrindo = false
    ;({ S, first, phase, historyList, msg, tone, reason, record, chosen, m } = saved)
    if (redraw) {
      paint()
      $('play').scrollTop = saved.scroll
      $('play').querySelector('[data-do="demo"]')?.focus({ preventScroll: true })
    }
  }
  function demoPanel() {
    if (intermediate)
      return `<div class="demoBox"><div class="demoHead"><div class="demoProgress">${range(
        demoEnd() + 1,
      )
        .map((k) => '<i class="' + (k <= stage ? 'done' : '') + '"></i>')
        .join(
          '',
        )}</div>${btn('tell', ico('Volume2') + (narrated ? ' Com voz' : ' Narrar'), narrated ? 'narrating' : '', pr(narrated) + title(narrated ? 'Desligar narração do exemplo' : 'Ouvir o exemplo passo a passo'))}</div><h2>${demoText()}</h2><div class="move demoKeys">${btn('demoPrev', ico('ChevronLeft'), '', title('Passo anterior') + (!stage ? ' disabled' : ''))}${btn(stage === demoEnd() ? 'againDemo' : 'pauseDemo', stage === demoEnd() ? ico('RotateCcw') + ' Repetir' : paused ? ico('Play') + ' Seguir' : ico('Pause') + ' Pausar')}${btn('demoNext', ico('ChevronRight'), '', title('Próximo passo') + (stage === demoEnd() ? ' disabled' : ''))}</div></div>`

    return `<div class="demoBox"><div class="demoProgress">${range(demoEnd() + 1)
      .map((k) => '<i class="' + (k <= stage ? 'done' : '') + '"></i>')
      .join(
        '',
      )}</div><h2>${demoText()}</h2><div class="move demoKeys">${btn('demoPrev', ico('ChevronLeft'), '', title('Passo anterior') + (!stage ? ' disabled' : ''))}${btn(stage === demoEnd() ? 'againDemo' : 'pauseDemo', stage === demoEnd() ? ico('RotateCcw') + ' Repetir' : paused ? ico('Play') + ' Seguir' : ico('Pause') + ' Pausar')}${btn('demoNext', ico('ChevronRight'), '', title('Próximo passo') + (stage === demoEnd() ? ' disabled' : ''))}</div></div>`
  }
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      silence()
      if (demo) {
        paused = true
        paint()
        showStep()
      }
    }
  })

  let drag = null
  listen(root, 'pointerdown', (e) => {
    const el = e.target.closest('.pick,.walletButton,.freeMoney,.stock button,.crate button')
    if (!el || demo || phase !== 'work' || el.disabled || drag || !e.isPrimary) return
    drag = { el, x: e.clientX, y: e.clientY, id: e.pointerId }
  })
  listen(root, 'pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return
    if (!drag.ghost) {
      const g = document.createElement('div')
      drag.ghost = g
      g.className = 'ghost'
      g.setAttribute('aria-hidden', 'true')
      g.innerHTML = (drag.el.querySelector('.pic') || drag.el.firstElementChild).outerHTML
      frame.append(g)
    }
    drag.ghost.style.left = e.clientX + 'px'
    drag.ghost.style.top = e.clientY + 'px'
  })
  listen(root, 'pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    if (!d.ghost) return
    d.ghost.remove()
    if (!d.el.isConnected) return
    const target = root.elementFromPoint(e.clientX, e.clientY)
    if (
      inventor &&
      m.kind === 'kit' &&
      ((d.el.closest('.stock') && target?.closest('.crate')) ||
        (d.el.closest('.crate') && target?.closest('.stock')))
    ) {
      const i = Number(d.el.dataset.do.split(':')[1])
      if (Boolean(S[i]) === Boolean(d.el.closest('.crate'))) run('flip:' + i)
    } else if (d.el.classList.contains('freeMoney') && target?.closest('[data-zone]'))
      run('dropCoin:' + target.closest('[data-zone]').dataset.zone)
    else if (d.el.classList.contains('pick') && target?.closest('[data-do^="place:"]')) {
      chosen = +d.el.dataset.do.split(':')[1]
      run(target.closest('button').dataset.do)
    } else if (d.el.classList.contains('walletButton') && target?.closest('.till'))
      run(d.el.dataset.do)
    else {
      const prevent = (e) => {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
      d.el.addEventListener('click', prevent, { once: true, capture: true })
      setTimeout(() => d.el.removeEventListener('click', prevent, true), 250)
    }
  })
  listen(window, 'blur', () => {
    drag?.ghost?.remove()
    drag = null
  })
  listen(root, 'pointercancel', () => {
    drag?.ghost?.remove()
    drag = null
  })
  listen(root, 'keydown', (e) => {
    if (e.key === 'Escape' && !$('library').open && !$('play').hidden) demo && endDemo(true)
  })

  enter(host.game, host.level)
  return {
    audio(active, failed) {
      if (active) {
        started = true
        clearTimeout(fallback)
      }
      if (!active && afterVoice && (started || failed)) {
        const next = afterVoice
        clearTimeout(fallback)
        afterVoice = undefined
        next()
      }
      audioUI(active)
      if (failed) notice('A voz não está disponível agora. Você pode continuar lendo.')
    },
    destroy() {
      life.abort()
      clearTimeout(fallback)
      afterVoice = undefined
      clearTimeout(timer)
      clearTimeout(delay)
      if (dirty) void flush().catch(() => {})
      host.stop()
      root.replaceChildren()
    },
  }
}
