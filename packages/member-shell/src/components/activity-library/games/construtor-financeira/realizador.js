// A prova da 3ª rodada usa os casos próprios do Realizador (revisão de 22/12/2026), não os do Visionário.
import { PRATICA_R as practiceR, FONTES_R as refsV, TESTES_R as testsV } from './realizador-casos'
import { planRead, quizHint, quizVA } from './realizador-pratica.json'
export const realizadorStyles = `#library #testNotice,#library #quizReply{padding:10px 12px;border-radius:13px;background:#e8effe;color:#164398;line-height:1.3;font-size:16px;font-weight:850}
#library .good,#library #testNotice.good,#library #quizReply.good{background:#ddf9ee;color:#045d42}
#library .quizVA{display:grid;gap:10px}
#library.vision .quizVA button{justify-content:start;text-align:left}
#library .quizVA input{font:900 20px var(--font-nunito,Nunito),sans-serif;border:2px solid #a4bceb;border-radius:12px;width:9em;max-width:100%;padding:10px;color:#16345c}
#library.vision .active{background:#2055dc;color:white;border-color:#1543b4;box-shadow:0 3px #1543b4}
#library .groupVA>div{display:flex;gap:8px;flex-wrap:wrap}
#library.vision .groupVA button{padding:5px;min-width:52px;flex:0 1 auto}
#library .groupVA .good{border-color:#53b9a5;box-shadow:0 3px #288268}
#library .groupVA .revised{color:#873907;border-color:#f0ad3f;background:#fff5dd;box-shadow:0 3px #c18212}
#library.vision .groupVA{padding:10px 14px;gap:9px}
#trail .tabs{max-width:100%;justify-content:center}
#trail .tabs button{padding-inline:clamp(8px,1.1vw,22px)}
#library .planGrid{display:grid;grid-template-columns:1fr 1.03fr;gap:14px}
#library .sheetR{border:2px solid #b5d8cb;background:#f5fdf9;border-radius:18px;padding:12px 16px;display:grid;gap:5px;min-width:0}
#library .sheetR table{width:100%;font:750 15px var(--font-nunito,Nunito),sans-serif;border-collapse:collapse;font-variant-numeric:tabular-nums}
#library .sheetR :is(td,th){text-align:right;border-bottom:1px solid #c9e4dc;padding:4px 1px;white-space:nowrap}
#library .sheetR tr :nth-child(-n+2){text-align:left;white-space:normal}
#library .sheetR th{color:#316454}
#library .sheetR td:last-child{font-weight:950}
#library .sheetR small{line-height:1.1}
#library .topR{display:flex;align-items:center;justify-content:space-between;gap:6px}
#library .redR{color:#aa183b}
#library .greenR{color:#05664e}
#library .flowR{width:100%;max-height:98px}
#library .optsR{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:7px 0 3px}
#library.vision .optsR button{padding:7px 2px;font-size:15px;line-height:1.18}
#library .noticeR,#library .rStatus{padding:10px;border-radius:12px;font:850 16px/1.25 var(--font-nunito,Nunito),sans-serif}
#library .okR{background:#dbf8ed;color:#065d46}
#library .badR{background:#ffead4;color:#823705}
#library .rStatus{text-align:center;background:#edf3ff;color:#153f96}
#library.vision .goalR{display:grid;grid-template-columns:50px 1fr auto;gap:10px;text-align:left;align-items:center;min-height:88px;padding:15px;background:#f6f9ff;color:#133686}
#library.vision .goalR:nth-child(2){background:#f1fcf8;border-color:#89d2be;box-shadow:0 3px #6abda3;color:#065541}
#library.vision .goalR:nth-child(3){background:#faf7ff;border-color:#c8b1fa;box-shadow:0 3px #af93ed;color:#4d2a88}
#library.vision .goalR:nth-child(4){background:#fff9ef;border-color:#fcc58a;box-shadow:0 3px #efa964;color:#8e3d05}
#library .goalR .pic{width:48px;height:48px}
#library .goalR small{margin-top:5px;display:block}
#library .goalR span{min-width:0;overflow-wrap:anywhere}
#library .routeR{display:grid;gap:12px}
#library #noteR{font:700 16px var(--font-nunito,Nunito),sans-serif;resize:vertical;padding:10px;border:2px solid #bfd4fd;border-radius:12px;color:#102550}
#library .quizVA button{line-height:1.35}
#library .quizVA button:disabled{opacity:.8}
#library.vision .vFoot .primary{color:white}
#library.vision.rbProject .vSteps button:disabled{opacity:.66}
#library.vision button:focus-visible,#trail button:focus-visible{outline:3px solid #c65304;outline-offset:2px}
@media(min-width:741px) and (max-width:1080px){#trail .tabs{gap:7px}#trail .tabs button{font-size:14px;padding-inline:9px}#trail .tabs button small{display:none}}
@media(min-width:741px) and (max-width:850px){#trail .tabs button svg{display:none}}
@media(max-width:740px){#library .planGrid{grid-template-columns:minmax(0,1fr)}#library.vision .goalR{grid-template-columns:36px 1fr auto;padding:10px}#library .goalR .pic{width:36px;height:36px}#library .sheetR{padding:10px}#library .sheetR table{font-size:13px}#library.vision .vControls{padding:11px;gap:10px}#library.vision .optsR button{font-size:14px}#library.vision .vHead{gap:7px}#library.vision .vHead small{font-size:11px}#library .topR strong{font-size:15px}}
@media(max-width:365px){#library.vision .optsR button{font-size:12px}#library .sheetR table{font-size:12px}#library.vision .vHead h2{font-size:17px}}
@media(min-width:741px) and (max-height:839px){#library.vision.rbProject[open]{gap:10px;padding:16px}#library.vision.rbProject .vTest{gap:6px;padding:11px}#library.vision.rbProject .quizVA{gap:7px}#library.vision.rbProject .quizVA button{padding:6px 10px}#library.vision.rbProject #noteR{height:53px}#library.vision.rbProject .vSteps button{padding:6px}#library.vision.rbProject .vControls{gap:9px}}
#targetR,.appliedR{display:grid;gap:4px;padding:11px 15px;background:#edf3ff;color:#194392;border-left:5px solid #2562df;border-radius:12px;font:750 16px/1.3 var(--font-nunito,Nunito),sans-serif}
#targetR.okR,.appliedR{background:#e6f8f0;border-color:#098261;color:#075c48}
#targetR b,.appliedR b{font:950 12px var(--font-nunito,Nunito),sans-serif;letter-spacing:.065em;text-transform:uppercase}
#play .appliedR{margin:8px 0;font-size:15px;text-align:left}
#play .taskWrap{display:grid;justify-items:start;gap:10px}
#play .taskWrap .pic{width:58px;height:58px}
#play .taskWrap p{font:750 17px/1.3 var(--font-nunito,Nunito),sans-serif;color:#34496c;margin:0}
#play #check[data-proof]{min-height:52px;font-size:19px}
#library.vision .goalR .goCount{font-weight:950;color:inherit}
#library .vFoot button:disabled{opacity:.7}
#library.vision .vFoot button:disabled.primary{background:#e4ecfd;color:#344c71}
#library.vision .vFoot button:focus-visible{outline-offset:3px}
@media(max-width:740px){#play .taskWrap .pic{display:none}#play .taskWrap p{font-size:15px}#play #check[data-proof]{font-size:15px;padding:6px}#play #check[data-proof] svg{display:none}#play .appliedR{font-size:14px}#library #targetR{font-size:15px}}
#library .negativeR{background:#ffe3e8;color:#961d3a}
#library .minDay{background:#d4f2e2;color:#065e44}
#library .stressTop{gap:10px;flex-wrap:wrap;color:#173f8e}
#library .compareR{display:grid;gap:8px;background:#eff4ff;border:1px solid #c2d8ff;border-radius:15px;padding:12px 16px}
#library .compareR strong{white-space:nowrap;font-size:19px;color:#1647b4}
#library .breakR{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#library .breakR div{background:white;border-radius:10px;padding:7px 9px;font-size:14px;color:#344c71}
#library .breakR b{display:block;color:#123468;font-size:16px}
#library .budgetCard .topR b{white-space:nowrap}
#library .vTest.budgetCard .noticeR{flex:1}
#library.vision .vFoot button:disabled{opacity:.75}
#library .vFoot button:focus-visible{outline:3px solid #c65304}
@media(max-width:740px){#library .compareR .topR{flex-wrap:wrap}#library .breakR{grid-template-columns:1fr}#library .breakR div{display:flex;align-items:center;justify-content:space-between}#library .stressTop button{width:100%}}
@media(prefers-reduced-motion:no-preference){#library .flowR circle,.appliedR{animation:rBlink .34s ease-out}@keyframes rBlink{0%{opacity:.3}100%{opacity:1}}}
#work .caseR{width:100%}
#work .caseR summary,#library .retryR summary{color:#194693;cursor:pointer;min-height:40px;padding:9px;font:950 16px var(--font-nunito,Nunito),sans-serif;border-radius:10px;background:#edf4ff;text-align:left}
#work .caseR summary:focus-visible,#library .retryR summary:focus-visible{outline:3px solid #b6500b}
#work .appliedR b svg{width:16px;height:16px;vertical-align:middle}
#library .retryR>div{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#library .retryR small{margin-top:8px;display:block}
#library.vision .retryR button{font-size:14px}
@media(min-width:741px){#library.vision.rbProject[open]{gap:10px}#library.vision.rbProject .sheetR{padding-block:9px}}
@media(max-width:740px){#play #work .caseR[open] .evidenceFile{margin-top:6px}#play .appliedR{margin:4px 0}#library.vision .retryR button{width:100%}}
`
export function mountRealizador({
  $,
  book,
  btn,
  ico,
  pic,
  title,
  pr,
  range3,
  count,
  logbook,
  same,
  say,
  silence,
  notice,
  host,
  games,
  vocab,
  game,
  active,
  open,
  state,
  menu,
  levels,
  save,
  feedback,
  resetReason,
}) {
  const DATA = games.map((g) => [g.title, g.img, null, g.original, g.skill])
  const forecasts = games.map((g) => g.rounds[1].forecast)
  const storage = host.projectKey ? 'zero.realizador.basico.' + host.projectKey : null
  // O mapa e a tentativa têm montagens diferentes. O progresso do perfil vem do
  // player. Somente o caderno, a revisão e o projeto precisam da sessão da aba.
  const localFields = [
    'plan',
    'route',
    'retry',
    'review',
    'answersVA',
    'positionVA',
    'extra',
    'notes',
    'completed',
    'returnGoal',
    'resumeAt',
  ]
  let local = {}
  try {
    if (storage) local = JSON.parse(sessionStorage.getItem(storage)) || {}
  } catch {}
  for (const field of localFields) if (Object.hasOwn(local, field)) book[field] = local[field]
  book.notes ??= {}
  book.entries ??= {}
  if (host.screen === 'map') {
    book.completed = Object.keys(book.done)
    for (const [k, e] of Object.entries(book.notes)) {
      if (!/^(?:[1-9]|[1-3][0-9]|4[0-8])-[012]$/.test(k)) continue
      book.entries[k] = e
    }
  } else if (host.screen === 'attempt') {
    for (const k of book.completed || []) if (!k.startsWith(host.game + '-')) book.done[k] = 1
  }
  function persist() {
    if (!storage) return
    try {
      if (host.screen === 'attempt') {
        for (const [key, e] of Object.entries(book.entries))
          book.notes[key] = {
            text: e.text,
            tests: e.tests,
            guess: e.guess,
            audit: e.audit,
            proof: e.proof,
            variable: e.variable,
          }
        book.completed = Object.keys(book.done)
      }
      sessionStorage.setItem(
        storage,
        JSON.stringify(Object.fromEntries(localFields.map((k) => [k, book[k]]))),
      )
    } catch {
      notice('Não foi possível salvar os registros nesta aba.')
    }
  }
  let n = game(),
    r = 0,
    phase = '',
    demo = false
  function sync() {
    n = game()
    ;({ r, phase, demo } = state())
  }
  function restore(play) {
    sync()
    const e = logbook(),
      prior = book.notes[n + '-' + r]
    if (prior && !e.proof) {
      e.proof = Array.isArray(prior.proof)
        ? prior.proof.filter((t) => typeof t === 'string').slice(-2)
        : []
      e.variable = prior.variable
    }
    if (r === 2 && play?.investigation === expected() && !hasProof())
      e.proof = [...savedInquiry().slice(-1), neededProof()]
  }
  // A evidência que acompanha a jogada é o índice da posição na escala
  // ou a posição do documento. O texto do caderno fica fora da correção.
  function expected() {
    const g = testsV[n]
    return g ? (practiceR[n][0] - g[1]) / g[3] : Number(reverse(n))
  }
  const reverse = (j) => [13, 20, 22, 29, 32, 35, 36, 39, 48].includes(j)
  function enter(j, l) {
    if (l !== undefined) book.resumeAt = [j, l]
    persist()
    if (host.screen === 'attempt' && game() === j) return
    open(j)
  }
  function initialLevel() {
    const item = book.resumeAt
    if (item?.[0] !== host.game) return
    delete book.resumeAt
    return item[1]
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
    const macro = (i) =>
      [23, 24, 38, 39, 40].includes(i)
        ? 3
        : [15, 16, 17, 18, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 36, 37, 41, 42, 46, 48].includes(
              i,
            )
          ? 2
          : 1
    vOpen(
      'finder',
      'Buscar no percurso',
      `<div class="vHead"><div><small>MEU PERCURSO · ${Object.keys(book.done).length} DE 144 ESTRELAS</small><h2 tabindex="-1">Buscar atividades</h2></div>${xclose()}</div>
 <div class="vFilters"><input type="search" id="queryV" aria-label="Buscar tema ou número" placeholder="Ex. juros, Pix, FGC ou 43"><select id="macroV" aria-label="Filtrar por tema"><option value="0">Todos os temas</option><option value="1">Finanças básicas</option><option value="2">Renda fixa</option><option value="3">Renda variável</option></select><select id="progressV" aria-label="Progresso"><option value="0">Todo o percurso</option><option value="1">Para começar</option><option value="2">Em andamento</option><option value="3">Concluídas</option></select></div>
 <span id="foundV" role="status"></span><div class="vFoot">${btn('notesR', 'Meus registros')}</div><section id="findV"></section>`,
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
          [name, original, skill, ...vocab[id], games[idx].rounds[2].q, ...quizVA[idx]].join(' '),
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
  const vInfo = (t) => '<div class="vTip">' + t + '</div>'
  function savedInquiry() {
    const e = logbook()
    if (!Array.isArray(e.proof)) e.proof = []
    return e.proof
  }
  function mirrorInquiry() {
    const box = $('proofNotes')
    if (!box) return
    const lines = savedInquiry()
    box.innerHTML = lines.length
      ? '<strong>Investigação · ' +
        lines.length +
        ' de 2</strong>' +
        lines.map((t) => '<p>' + safeV(t) + '</p>').join('') +
        btn('deleteV', 'Remover último registro', 'example')
      : ''
    box.hidden = !lines.length
  }
  function openInquiry() {
    const g = testsV[n],
      e = logbook()
    const start = `<div class="vHead">${pic(DATA[n - 1][1])}<div><small>${n} · ${DATA[n - 1][0]}</small><h2 tabindex="-1">${g ? 'Testar hipótese' : 'Conferir fontes'}</h2></div>${btn('proofAudio', ico('Volume2'), 'cross', title('Ouvir instrução'))}${xclose()}</div>`
    const end = `<div id="proofNotes" class="research" hidden></div><div class="vFoot">${btn('close', 'Voltar ao caso', '')}${btn('keepV', ico('BookOpen') + ' Registrar no caderno', 'primary')}</div><small role="status" id="proofMessage">Guarde até dois registros para comparar. O novo substitui o mais antigo.</small>`
    if (g) {
      const [label, min, max, step, initial, format, context, read] = g
      const draft =
        Number.isFinite(e.variable) && e.variable >= min && e.variable <= max ? e.variable : initial
      vOpen(
        'experiment',
        'Testar hipótese',
        start +
          `<div id="targetR"></div><p class="vPrompt">${context}</p>
 <section class="meterV"><label for="trialV">${label} <output for="trialV" id="valueV"></output></label><div class="moveV">${btn('lessV', ico('Minus'), 'cross', title('Diminuir ' + label))}<input type="range" id="trialV" min="${min}" max="${max}" step="${step}" value="${draft}">${btn('moreV', ico('Plus'), 'cross', title('Aumentar ' + label))}</div>
 <div id="outV" aria-live="polite"></div></section>${end}`,
      )
      const bar = $('trialV')
      function redraw() {
        const x = +bar.value,
          [name, result, calc, meaning] = read(x)
        $('valueV').textContent = format(x)
        bar.setAttribute('aria-valuetext', format(x))
        $('outV').innerHTML =
          '<div><span>' +
          name +
          '</span><strong>' +
          result +
          '</strong></div><p>' +
          calc +
          '</p>' +
          vInfo(meaning)
        for (const [type, value] of [
          ['lessV', min],
          ['moreV', max],
        ])
          vd.querySelector('[data-do=' + type + ']').disabled = x === value
        e.variable = x
        vd.dataset.note = label + ' · ' + format(x) + ' → ' + name + ' · ' + result + '. ' + meaning
        $('proofMessage').textContent = 'Altere um dado e compare o resultado com a sua previsão.'
        proofUI()
        persist()
      }
      bar.oninput = redraw
      redraw()
    } else {
      const [question, title1, data1, title2, data2] = refsV[n],
        cards = [
          [title1, data1],
          [title2, data2],
        ]
      const rev = reverse(n)
      const order = rev ? [1, 0] : [0, 1]
      vOpen(
        'experiment',
        'Conferir fontes',
        start +
          `<div id="targetR"></div><small>Documentos fictícios para esta investigação</small><h3>${question}</h3><p>Qual documento ajuda a responder? Leia os dois e escolha.</p><div class="vGrid docsV">${order.map((id, i) => btn('sourceV:' + id, '<strong>' + 'AB'[i] + ' · ' + cards[id][0] + '</strong><span>' + cards[id][1] + '</span>', '', pr(false))).join('')}</div><div role="status" id="docsResult"></div>${end}`,
      )
      vd.dataset.note = ''
      vd.querySelector('[data-do=keepV]').disabled = true
    }
    mirrorInquiry()
    proofUI()
  }
  function handleInquiry(k, i) {
    if (k === 'inquiryV') {
      openInquiry()
      return true
    }
    if (k === 'proofAudio') {
      readInquiry()
      return true
    }
    if (k === 'lessV' || k === 'moreV') {
      const el = $('trialV')
      k === 'moreV' ? el.stepUp() : el.stepDown()
      el.oninput()
      return true
    }
    if (k === 'sourceV') {
      silence()
      const [, a, d, , , h] = refsV[n]
      vd.querySelectorAll('.docsV button').forEach((el) => {
        el.setAttribute('aria-pressed', el.dataset.do === 'sourceV:' + i)
      })
      $('docsResult').innerHTML = vInfo(
        i
          ? 'Essa fonte fala de outro aspecto. ' + h + ' Tente a outra ficha.'
          : 'Essa fonte sustenta a análise. ' + h,
      )
      vd.querySelector('[data-do=keepV]').disabled = !!i
      vd.dataset.note = i ? '' : a + ' · ' + d
      proofUI()
      return true
    }
    if (k === 'deleteV' || k === 'keepV') {
      silence()
      const list = savedInquiry()
      if (k === 'deleteV') list.pop()
      else if (!vd.dataset.note || list.at(-1) === vd.dataset.note) {
        $('proofMessage').textContent = 'Esse resultado já está no caderno.'
        return true
      } else {
        list.push(vd.dataset.note)
        if (list.length > 2) list.shift()
      }
      if (proofDue()) resetReason()
      save()
      persist()
      mirrorInquiry()
      proofUI()
      if ($('proofMessage'))
        $('proofMessage').textContent =
          k === 'keepV'
            ? hasProof()
              ? 'Evidência registrada. Volte ao caso para decidir.'
              : 'Teste guardado. Confira o valor solicitado antes de decidir.'
            : 'Registro removido.'
      if (k === 'keepV' && hasProof() && vd.querySelector('.vFoot'))
        vd.querySelector('.vFoot [data-do=close]').focus()
      return true
    }
    return false
  }

  function extraVA(j = n, review = false) {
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
    const [q, a, b, c, why] = quizVA[j - 1],
      numeric = typeof a === 'number',
      choices = [a, b, c],
      offset = (j + Math.floor(j / 3) + Math.floor(j / 5)) % 3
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
        silence()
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
    vd.querySelector('[data-do=hearQuiz]').onclick = () =>
      active()
        ? silence()
        : say(
            reply.classList.contains('good')
              ? [a, why]
              : reply.classList.contains('viWarn') && pick !== null
                ? [quizHint[j - 1]]
                : [q, ...choices],
          )
    vd.querySelector('[data-do=verifyVA]').onclick = () => {
      silence()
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
          : 'Tente de novo. ' + quizHint[j - 1]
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

  const setVA = [1, 3, 4, 5, 8, 9, 10, 11, 12, 27, 15, 16, 17, 19, 21, 32, 37, 42, 23, 39]
  function reviewVA() {
    const state = reviewState(),
      seen = setVA.filter((j) => state[j]).length
    const list = [
      ['Educação financeira básica', 0, 10],
      ['Renda fixa', 10, 18],
      ['Renda variável', 18, 20],
    ]
    vOpen(
      'project',
      'Revisão em 20 questões',
      `<div class="vHead">${pic('book')}<div><small>REVISÃO · ${seen} DE 20 RESOLVIDAS</small><h2 tabindex="-1">Qual tema praticar?</h2></div>${xclose()}</div><p class="vPrompt">Pratique situações do cotidiano sem limite de tempo. Você pode pausar e continuar depois.</p>
 ${list
   .map(([title, first, end]) => {
     const ids = setVA.slice(first, end),
       finished = ids.filter((x) => state[x]),
       right = finished.filter((x) => state[x] === 1).length
     return `<section class="vTest groupVA"><h3>${title}</h3><div>${ids.map((j, k) => btn('revVA:' + j, first + k + 1 + (state[j] === 1 ? ' ✓' : state[j] === 2 ? ' ↻' : ''), state[j] === 1 ? 'good' : state[j] === 2 ? 'revised' : '', `aria-label="Questão ${first + k + 1} · ${DATA[j - 1][0]} · ${state[j] === 1 ? 'acerto direto' : state[j] === 2 ? 'resolvida após revisão' : 'para resolver'}"`)).join('')}</div><small>${right} na primeira tentativa · ${finished.length - right} após revisão · ${ids.length - finished.length} para resolver</small></section>`
   })
   .join('')}
 ${retryLinks()}<div class="vFoot">${btn('finder', 'Buscar') + (seen || Object.keys(book.retry || {}).length ? btn('newRound', 'Refazer revisão') : '') + btn('revVA:' + ((setVA.includes(book.positionVA) && !state[book.positionVA] ? book.positionVA : setVA.find((j) => !state[j])) || 1), seen === 20 ? 'Rever questões' : seen ? 'Continuar' : 'Começar', 'primary')}</div>`,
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

  const pathsR = [
    [
      'wallet',
      'Organizar o mês',
      'Separe o que entra, o que sai e o que tem destino certo.',
      [4, 6, 43, 46],
    ],
    [
      'basket',
      'Comparar compras',
      'Confira o custo por unidade, descontos e parcelamentos.',
      [5, 8, 11, 47],
    ],
    [
      'phone',
      'Usar serviços com segurança',
      'Confira um Pix, examine uma oferta e identifique quem responde por ela.',
      [2, 27, 29, 37],
    ],
    [
      'graph',
      'Entender investimentos',
      'Compare prazo, acesso, risco e o que o dinheiro compra.',
      [15, 16, 25, 48],
    ],
  ]
  function goalR(i = -1) {
    const head =
      '<div class="vHead"><div><small>POR OBJETIVO · ESCOLHA LIVRE</small><h2 tabindex="-1">O que você quer resolver?</h2></div>' +
      btn('hearGoals', ico('Volume2'), 'cross', title('Ouvir orientação')) +
      xclose() +
      '</div>'
    if (i === -1)
      return vOpen(
        'project',
        'Por objetivo',
        head +
          '<p>Escolha uma situação para ver quatro atividades relacionadas. Você pode parar e retomar quando quiser.</p><div class="vGrid">' +
          pathsR
            .map(([img, s, t, ids], j) =>
              btn(
                'routeR:' + j,
                pic(img) +
                  '<span><b>' +
                  s +
                  '</b><small>' +
                  t +
                  '</small><small class="goCount">' +
                  (book.route === j ? 'Em uso · ' : '') +
                  ids.reduce((z, k) => z + count(k), 0) +
                  ' de 12 estrelas</small></span>' +
                  ico('ChevronRight'),
                'goalR',
              ),
            )
            .join('') +
          '</div><div class="vFoot">' +
          btn('notesR', ico('BookOpen') + ' Meus registros') +
          (pathsR[book.route] ? btn('freeR', 'Sair do percurso') : '') +
          btn('finder', ico('Search') + ' Buscar no mapa') +
          btn('projects', 'Simular o mês', 'primary') +
          '</div><small>' +
          (storage
            ? 'As estrelas ficam no perfil. Para apagar os dados desta aba, acesse Meus registros.'
            : 'Apenas nesta sessão. Faça uma cópia dos registros antes de fechar.') +
          '</small>',
      )
    const [, s, t, ids] = pathsR[i],
      nextR =
        ids.includes(book.last) && count(book.last) < 3
          ? book.last
          : ids.find((j) => count(j) < 3) || ids[0]
    vOpen(
      'project',
      s,
      head +
        '<h3>' +
        s +
        '</h3><p>' +
        t +
        '</p><div class="routeR">' +
        ids
          .map((j) =>
            btn(
              'pathGo:' + i + ':' + j,
              pic(DATA[j - 1][1]) +
                '<span><b>' +
                j +
                ' · ' +
                DATA[j - 1][0] +
                '</b><small>' +
                DATA[j - 1][3] +
                '</small></span><b>' +
                count(j) +
                '/3 ★</b>',
              'goalR',
            ),
          )
          .join('') +
        '</div><div class="vFoot">' +
        btn('goalsR', 'Outros objetivos') +
        btn(
          'pathGo:' + i + ':' + nextR,
          (ids.every((j) => count(j) === 3)
            ? 'Rever '
            : ids.some((j) => count(j))
              ? 'Continuar '
              : 'Começar ') + ico('ArrowRight'),
          'primary',
        ) +
        '</div>',
    )
  }
  function notesR() {
    const list = Object.entries(book.entries)
      .filter(
        ([, e]) => e.text || e.tests.length || e.proof?.length || e.guess || e.audit?.some(Boolean),
      )
      .map(([k, e]) => {
        const [j, l] = k.split('-').map(Number)
        return [
          j,
          l,
          [
            j + ' · ' + DATA[j - 1][0] + ' · ' + levels[l],
            e.guess ? 'Previsão · ' + forecasts[j - 1][e.guess] : '',
            ...e.tests,
            ...(e.proof || []),
            e.text,
            e.audit?.some(Boolean)
              ? 'Conferi · ' +
                ['emissor', 'cobertura', 'limite', 'prazo'].filter((_, i) => e.audit[i]).join(', ')
              : '',
          ]
            .filter(Boolean)
            .join('\n'),
        ]
      })
    vOpen(
      'project',
      'Meus registros',
      '<div class="vHead"><div><small>MEU PERCURSO · ' +
        Object.keys(book.extra || {}).length +
        ' DE 48 CASOS EXTRAS</small><h2 tabindex="-1">Meus registros</h2></div>' +
        xclose() +
        '</div><p>' +
        (list.length
          ? 'Selecione um registro para retomar a atividade.'
          : 'Abra o caderno em qualquer atividade para anotar uma ideia ou guardar um teste.') +
        '</p><div class="routeR">' +
        list
          .map(([j, l, t]) =>
            btn(
              'resumeR:' + j + ':' + l,
              pic(DATA[j - 1][1]) +
                '<span>' +
                safeV(t).replaceAll('\n', '<br>') +
                '</span>' +
                ico('ArrowRight'),
              'goalR',
            ),
          )
          .join('') +
        '</div><div class="vFoot">' +
        btn('goalsR', 'Objetivos') +
        btn('clearR', 'Apagar dados') +
        (list.length ? btn('notesFile', 'Baixar registros', 'primary') : '') +
        '</div>',
    )
    const b = vd.querySelector('[data-do=notesFile]')
    if (b) b.onclick = () => toTextR('meus-registros.txt', list.map((t) => t[2]).join('\n\n'))
  }
  function vAction(str) {
    sync()
    if (['ansVA', 'verifyVA', 'hearQuiz', 'notesFile'].includes(str.split(':')[0])) return true
    const [a, b, c] = str.split(':'),
      i = +b,
      j = +c
    if (['keepV', 'deleteV', 'moreV', 'lessV', 'sourceV', 'proofAudio', 'inquiryV'].includes(a))
      return handleInquiry(a, i)
    if (
      [
        'stressR',
        'csvR',
        'speakProject',
        'projects',
        'sheet',
        'saveR',
        'resetR',
        'loadR',
        'replaceR',
        'checkR',
        'argR',
        'pickR',
        'exportR',
        'setR',
      ].includes(a)
    )
      doPlan(a, i, j)
    else if (a === 'finder') finder()
    else if (a === 'notesR') notesR()
    else if (a === 'goalsR') goalR()
    else if (a === 'routeR') goalR(i)
    else if (a === 'hearGoals')
      active()
        ? silence()
        : say(
            'Escolha uma situação do seu dia a dia. Cada percurso sugere quatro atividades. Você pode começar por qualquer uma.',
          )
    else if (a === 'freeR') {
      delete book.route
      persist()
      vd.close()
      menu()
    } else if (a === 'clearR')
      vOpen(
        'project',
        'Apagar dados',
        '<h2 tabindex="-1">Apagar os dados locais?</h2><p>Isso apaga os registros locais, os planos e a revisão desta aba. As estrelas e os testes enviados à plataforma continuam salvos. Os arquivos baixados continuam no aparelho. Esta ação não pode ser desfeita.</p><div class="vFoot">' +
          btn('notesR', 'Cancelar', 'primary') +
          btn('confirmClearR', 'Apagar tudo') +
          '</div>',
      )
    else if (a === 'confirmClearR') {
      for (const k of localFields) delete book[k]
      book.notes = {}
      book.entries = {}
      persist()
      vd.close()
      menu(0)
    } else if (a === 'pathGo') {
      book.route = i
      vd.close()
      enter(j)
    } else if (a === 'goV' || a === 'resumeR') {
      delete book.route
      vd.close()
      enter(i, a === 'resumeR' ? j : undefined)
    } else if (a === 'other') extraVA()
    else if (a === 'revHelp' && setVA.includes(i)) reviewHelp(i)
    else if (a === 'reviewVA') reviewVA()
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
    } else return false
    return true
  }
  const pay = ['À vista', '3 parcelas', 'Adiar'],
    inflow = ['Dia 15', 'Dia 25', 'Mês seguinte']
  const basePlan = [0, 420, 1],
    validPlan = (t) =>
      Array.isArray(t) &&
      t.length === 3 &&
      [0, 1, 2].includes(t[0]) &&
      [220, 320, 420].includes(t[1]) &&
      [0, 1, 2].includes(t[2])
  const fmt = (x) => (x < 0 ? '−' : '') + 'R$ ' + Math.abs(x).toLocaleString('pt-BR')
  function simulate([mode, spend, date]) {
    const paid = [450, 160, 0][mode],
      due = mode === 1 ? 320 : 0
    const rows = [
      [1, 'Saldo inicial', 300],
      [5, 'Renda fixa', 1800],
      [7, 'Contas da casa', -1300],
      [10, 'Transporte', -300],
      [12, mode === 2 ? 'Curso adiado' : mode ? '1ª parcela' : 'Curso', -paid],
      [20, 'Outros gastos', -spend],
    ]
    if (date !== 2) rows.push([date === 0 ? 15 : 25, 'Trabalho extra', 500])
    let end = 0
    rows
      .sort((a, b) => a[0] - b[0])
      .forEach((line) => {
        end += line[2]
        line.push(end)
      })
    const low = Math.min(...rows.map((a) => a[3])),
      day = rows.find((a) => a[3] === low)[0],
      ok = low >= 0 && end >= 200
    return {
      rows,
      end,
      low,
      day,
      paid,
      due,
      ok,
      detail:
        low < 0
          ? 'No dia ' +
            day +
            ', faltam ' +
            fmt(-low) +
            '. ' +
            (date === 1 ? 'O extra só entra no dia 25.' : 'Reveja os gastos ou a data da compra.')
          : end < 200
            ? 'O mês fecha sem dívida, mas faltam ' + fmt(200 - end) + ' para a reserva.'
            : 'Contas em dia e reserva de R$ 200 garantida neste cenário.',
    }
  }
  function getPlan() {
    const f = book.plan || {}
    if (!validPlan(f.t)) f.t = basePlan.slice()
    f.tests = Array.isArray(f.tests) ? f.tests.filter(validPlan).slice(0, 2) : []
    if (f.pick !== 1 || f.tests.length < 2) f.pick = 0
    if (![0, 1, 2].includes(f.arg)) f.arg = -1
    if (typeof f.note !== 'string') f.note = ''
    if (
      f.done !== true ||
      !f.tests[f.pick] ||
      f.arg !== f.tests[f.pick][0] ||
      !simulate(f.tests[f.pick]).ok
    )
      f.done = false
    book.plan = f
    return f
  }
  const argsR = [
    'Pago tudo agora e evito R$ 30 de custo adicional.',
    'Começo agora e assumo mais duas parcelas de R$ 160.',
    'Preservo o caixa e deixo o início do curso para outra data.',
  ]
  const planInfo = ([mode, spend, date]) =>
    pay[mode] +
    ' · Gastos de ' +
    fmt(spend) +
    ' · Extra ' +
    ['no dia 15', 'no dia 25', 'no mês seguinte'][date]
  function planGraph(a) {
    const x = (d) => 12 + (d - 1) * 11.45,
      y = (v) => 8 + ((2100 - v) * 68) / 2600,
      zero = y(0)
    const path =
      a.rows.map(([d, , , v], i) => (i ? 'H' + x(d) + 'V' : 'M' + x(d) + ' ') + y(v)).join(' ') +
      ' H348'
    return (
      '<svg class="flowR" viewBox="0 0 360 103" role="img" aria-label="Saldo após cada lançamento. Menor saldo de ' +
      fmt(a.low) +
      ' no dia ' +
      a.day +
      '. Valores na tabela."><path fill="#e4f0ff" d="' +
      path +
      ' V' +
      zero +
      ' H12 Z"/><path d="M0 ' +
      zero +
      ' H350" stroke="#ae4156" stroke-dasharray="4 3"/><path fill="none" stroke="#285ef1" stroke-width="2.6" stroke-linejoin="round" d="' +
      path +
      '"/>' +
      a.rows
        .map(
          ([d, , , b]) =>
            '<circle r="4.4" cx="' +
            x(d) +
            '" cy="' +
            y(b) +
            '" stroke="white" stroke-width="1.2" fill="' +
            (b < 0 ? '#b52045' : '#2158d7') +
            '"/><text x="' +
            x(d) +
            '" y="97" text-anchor="middle" fill="#304365" font-size="13" font-weight="800">' +
            d +
            '</text>',
        )
        .join('') +
      '<text x="345" y="97" fill="#304365" font-size="13" text-anchor="middle">30</text></svg>'
    )
  }
  let delayedR = false
  function comparisonR(f) {
    const [a, b] = f.tests.map((t) => (delayedR ? [t[0], t[1], 2] : t)),
      [x, y] = [simulate(a), simulate(b)]
    const net = y.end - x.end,
      parts = [
        ['Curso agora', x.paid - y.paid],
        ['Outros gastos', a[1] - b[1]],
        ['Entrada extra', (Number(b[2] !== 2) - Number(a[2] !== 2)) * 500],
      ]
    const signed = (v) => (v > 0 ? '+' : '') + fmt(v)
    const mode =
      a[2] === 2 && b[2] === 2 && !delayedR
        ? ''
        : btn(
            'stressR',
            delayedR ? 'Restaurar datas' : 'E se o extra atrasar?',
            delayedR ? 'active' : '',
            pr(delayedR),
          )
    const cards = [a, b]
      .map((s, i) => {
        const m = i ? y : x
        return (
          '<section class="vTest budgetCard"><h3>Plano ' +
          'AB'[i] +
          ' · ' +
          pay[s[0]] +
          '</h3><small>' +
          planInfo(s) +
          '</small>' +
          [
            ['Menor saldo · dia ' + m.day, m.low],
            ['Fim do mês', m.end],
            ['Parcelas futuras', m.due],
          ]
            .map(
              ([k, v]) =>
                '<div class="topR">' +
                k +
                '<b class="' +
                (v < 0 ? 'redR' : '') +
                '">' +
                fmt(v) +
                '</b></div>',
            )
            .join('') +
          '<div class="noticeR ' +
          (m.ok ? 'okR' : 'badR') +
          '">' +
          m.detail +
          '</div>' +
          (!delayedR ? btn('loadR:' + i, 'Editar plano ' + 'AB'[i]) : '') +
          '</section>'
        )
      })
      .join('')
    const delta = net
      ? 'Diferença no saldo final de B em relação a A'
      : 'Mesmo saldo final. Compare os dias de menor saldo.'
    return (
      '<div class="topR stressTop"><b>' +
      (delayedR
        ? 'Simulação sem os R$ 500 neste mês. Os planos estão preservados.'
        : 'Como o prazo afeta o saldo?') +
      '</b>' +
      mode +
      '</div><div class="vGrid">' +
      cards +
      '</div><div class="compareR"><div class="topR">' +
      delta +
      '<strong>' +
      signed(net) +
      '</strong></div><div class="breakR">' +
      parts.map(([k, v]) => '<div>' + k + '<b>' + signed(v) + '</b></div>').join('') +
      '</div><small>' +
      (x.due !== y.due
        ? 'Parcelar reduz a saída deste mês, mas compromete mais R$ 320 nos dois meses seguintes.'
        : a[2] !== b[2]
          ? 'Uma entrada tardia pode deixar o saldo negativo antes do fim do mês.'
          : 'Os valores mostram quanto cada mudança acrescenta ou retira do saldo de B.') +
      '</small></div><div class="vFoot">' +
      btn('sheet:0', 'Voltar à simulação') +
      btn('csvR', 'Baixar planilha') +
      (delayedR
        ? btn('stressR', 'Voltar aos planos', 'primary')
        : btn('sheet:2', 'Tomar decisão ' + ico('ArrowRight'), 'primary')) +
      '</div>'
    )
  }
  function exportLedgerR(f) {
    const content = [
      [
        'Plano',
        'Curso',
        'Dia',
        'Lançamento',
        'Movimento (R$)',
        'Saldo (R$)',
        'Compromisso futuro (R$)',
      ],
    ]
    f.tests.forEach((s, i) => {
      const plan = simulate(delayedR ? [s[0], s[1], 2] : s)
      for (const [d, item, v, b] of plan.rows)
        content.push(['AB'[i], pay[s[0]], d, item, v, b, d >= 12 ? plan.due : 0])
    })
    const el = document.createElement('a')
    el.href = URL.createObjectURL(
      new Blob(['\ufeff' + content.map((line) => line.join(';')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    )
    el.download = delayedR ? 'planos-com-atraso.csv' : 'planos-do-mes.csv'
    el.click()
    setTimeout(() => URL.revokeObjectURL(el.href), 2000)
  }
  function project(step = 0, focus = '') {
    const f = getPlan(),
      t = f.t,
      a = simulate(t),
      ready = f.tests.length === 2
    const unsaved = ready && !f.tests.some((s) => same(s, t))
    if (!ready || unsaved) step = 0
    if (step !== 1) delayedR = false
    f.step = step
    persist()
    const head =
      '<div class="vHead">' +
      pic('calendar') +
      '<div><small>MEU PROJETO · ORÇAMENTO DO MÊS</small><h2 tabindex="-1">O curso cabe no orçamento?</h2></div>' +
      btn('speakProject:' + step, ico('Volume2'), 'cross', title('Ouvir instrução')) +
      xclose() +
      '</div><div class="vSteps">' +
      ['1. Simular', '2. Comparar', '3. Decidir']
        .map((s, i) =>
          btn(
            'sheet:' + i,
            s,
            i === step ? 'primary' : '',
            (i && (!ready || unsaved)) || (i === 2 && delayedR) ? 'disabled' : pr(step === i),
          ),
        )
        .join('') +
      '</div>'
    const opts = (id, label, items, values = [0, 1, 2]) =>
      '<div role="group" aria-label="' +
      label +
      '"><b>' +
      label +
      '</b><div class="optsR">' +
      items
        .map((s, i) =>
          btn(
            'setR:' + id + ':' + values[i],
            s,
            t[id] === values[i] ? 'active' : '',
            pr(t[id] === values[i]),
          ),
        )
        .join('') +
      '</div></div>'
    const saved = f.tests
      .map((s, i) =>
        btn(
          'loadR:' + i,
          (unsaved ? 'Recuperar ' : 'Editar ') + 'AB'[i],
          '',
          title((unsaved ? 'Recuperar plano ' : 'Editar plano ') + 'AB'[i] + ' · ' + planInfo(s)),
        ),
      )
      .join('')
    let main = ''
    if (step === 0) {
      main =
        '<p class="vPrompt">Use os dados fictícios de Dani. Evite saldo negativo em qualquer dia e termine o mês com pelo menos <b>R$ 200</b> de reserva.</p><div class="planGrid"><section class="vControls">' +
        opts(0, 'Curso a partir do dia 12', ['À vista<br>R$ 450', '3 vezes<br>R$ 160', 'Adiar']) +
        '<small>' +
        (t[0] === 1
          ? 'Total de R$ 480. R$ 160 agora e R$ 320 nos dois meses seguintes.'
          : t[0] === 2
            ? 'Sem matrícula neste mês. O curso fica para depois.'
            : 'Pagamento único. A opção parcelada custa R$ 30 a mais.') +
        '</small>' +
        opts(1, 'Outros gastos no dia 20', ['R$ 220', 'R$ 320', 'R$ 420'], [220, 320, 420]) +
        opts(2, 'Quando entram os R$ 500 do trabalho extra?', inflow) +
        '<div class="noticeR ' +
        (a.ok ? 'okR' : 'badR') +
        '" role="status">' +
        a.detail +
        '</div></section><section class="sheetR"><div class="topR"><h3>Saldo por dia</h3><strong class="' +
        (a.end < 200 ? 'redR' : 'greenR') +
        '">' +
        fmt(a.end) +
        ' no fim</strong></div>' +
        planGraph(a) +
        '<table><thead><tr><th>Dia</th><th>Lançamento</th><th>Valor</th><th>Saldo</th></tr></thead><tbody>' +
        a.rows
          .map(
            ([d, s, v, b]) =>
              '<tr class="' +
              (b < 0 ? 'negativeR' : d === a.day ? 'minDay' : '') +
              '"><td>' +
              d +
              '</td><td>' +
              s +
              '</td><td>' +
              fmt(v) +
              '</td><td class="' +
              (b < 0 ? 'redR' : '') +
              '">' +
              fmt(b) +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table><small>A linha tracejada marca R$ 0. ' +
        (t[2] === 2
          ? 'O extra só entra no próximo mês.'
          : 'A linha azul muda nos dias de entrada ou saída.') +
        '</small></section></div>' +
        '<div class="vFoot">' +
        btn('resetR', 'Valores iniciais') +
        saved +
        btn(
          'saveR',
          ready ? 'Atualizar plano' : 'Guardar plano ' + 'AB'[f.tests.length],
          ready && !unsaved ? '' : 'primary',
        ) +
        btn(
          'sheet:1',
          'Comparar ' + ico('ArrowRight'),
          ready && !unsaved ? 'primary' : '',
          ready && !unsaved ? '' : 'disabled',
        ) +
        '</div><div class="rStatus" role="status" id="rStatus">' +
        (unsaved
          ? 'Alterações pendentes. Atualize um plano ou recupere A ou B antes de comparar.'
          : ready
            ? 'Compare os planos ou mude um dado para atualizar uma das opções.'
            : f.tests.length
              ? 'Plano A salvo. Mude um dado e guarde o plano B.'
              : 'Guarde dois planos diferentes, mesmo que um deles precise de ajustes.') +
        '</div>'
    } else if (step === 1) {
      main = comparisonR(f)
    } else {
      const cards = f.tests
        .map((s, i) => {
          const m = simulate(s)
          return (
            '<section class="vTest"><h3>Plano ' +
            'AB'[i] +
            ' · ' +
            pay[s[0]] +
            '</h3><small>' +
            planInfo(s) +
            '</small>' +
            [
              ['Menor saldo · dia ' + m.day, fmt(m.low)],
              ['Fim do mês', fmt(m.end)],
              ['Parcelas futuras', fmt(m.due)],
            ]
              .map(([k, v]) => '<div class="topR">' + k + '<b>' + v + '</b></div>')
              .join('') +
            '<div class="noticeR ' +
            (m.ok ? 'okR' : 'badR') +
            '">' +
            m.detail +
            '</div>' +
            btn(
              'pickR:' + i,
              (f.pick === i ? 'Selecionado · ' : 'Escolher plano ') + 'AB'[i],
              f.pick === i ? 'active' : '',
              pr(f.pick === i),
            ) +
            '</section>'
          )
        })
        .join('')
      main = '<div class="vGrid">' + cards + '</div>'
      main +=
        '<h3>Qual justificativa combina com o plano ' +
        'AB'[f.pick] +
        '?</h3><div class="quizVA">' +
        argsR
          .map((s, i) => btn('argR:' + i, s, f.arg === i ? 'active' : '', pr(f.arg === i)))
          .join('') +
        '</div><label for="noteR">Próximo passo opcional · use apenas dados fictícios</label><textarea rows="2" maxlength="280" id="noteR" placeholder="Se o pagamento atrasar, vou…"></textarea><div id="rStatus" class="rStatus" role="status">' +
        (f.done
          ? 'Plano concluído. A anotação é pessoal e não recebe nota.'
          : 'Confira o saldo, a reserva e o custo futuro.') +
        '</div><div class="vFoot">' +
        btn('sheet:1', 'Voltar') +
        btn('exportR', 'Baixar plano') +
        btn('checkR', 'Conferir', 'primary') +
        '</div>'
    }
    const prior = vd.open ? vd.scrollTop : 0
    vOpen('project rbProject', 'Orçamento do mês', head + main)
    if ($('noteR')) {
      $('noteR').value = f.note
      $('noteR').oninput = () => {
        f.note = $('noteR').value
        persist()
      }
    }
    if (focus) {
      vd.scrollTop = prior
      vd.querySelector('[data-do="' + focus + '"]')?.focus({ preventScroll: true })
    }
  }
  function toTextR(name, txt) {
    const el = document.createElement('a')
    el.href = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/plain;charset=utf-8' }))
    el.download = name
    el.click()
    setTimeout(() => URL.revokeObjectURL(el.href), 1800)
  }
  function doPlan(k, i, j) {
    const f = getPlan()
    const inform = (t) => {
      const s = $('rStatus')
      s.textContent = t
      s.scrollIntoView({ block: 'nearest' })
    }
    if (k === 'stressR') {
      delayedR = !delayedR
      project(1, 'stressR')
      vd.scrollTop = 0
      return
    }
    if (k === 'csvR') return exportLedgerR(f)
    if (k === 'speakProject')
      return active()
        ? silence()
        : say(
            i === 1 && delayedR
              ? 'Compare o resultado com e sem o pagamento extra neste mês. Os planos originais continuam guardados.'
              : planRead[i],
          )
    if (k === 'sheet' || k === 'projects') {
      if (k === 'projects') delayedR = false
      f.step = k === 'sheet' ? i : f.step === 1 || f.step === 2 ? f.step : 0
      persist()
      return project(f.step)
    }
    if (k === 'resetR' || k === 'loadR') {
      f.t = (k === 'resetR' ? basePlan : f.tests[i]).slice()
      persist()
      return project()
    }
    if (k === 'setR') {
      f.t[i] = j
      persist()
      return project(0, k + ':' + i + ':' + j)
    }
    if (k === 'saveR' || k === 'replaceR') {
      if (f.tests.some((t) => same(t, f.t)))
        return inform('Esse plano já está salvo. Mude uma condição antes de guardar.')
      if (k === 'saveR' && f.tests.length === 2) {
        const el = $('rStatus')
        el.innerHTML =
          'Substituir qual plano? Confira o valor antes de decidir. ' +
          btn('replaceR:0', 'A · ' + fmt(simulate(f.tests[0]).end)) +
          btn('replaceR:1', 'B · ' + fmt(simulate(f.tests[1]).end)) +
          btn('sheet:0', 'Cancelar')
        el.scrollIntoView({ block: 'nearest' })
        el.querySelector('button').focus()
        return
      }
      f.tests[k === 'saveR' ? f.tests.length : i] = f.t.slice()
      f.done = false
      f.arg = -1
      persist()
      project(0, f.tests.length === 2 ? 'sheet:1' : 'saveR')
      return inform(
        f.tests.length === 1
          ? 'Plano A guardado. Mude uma condição e guarde B.'
          : 'Planos salvos. Compare o saldo e os compromissos futuros.',
      )
    }
    if (k === 'argR' || k === 'pickR') {
      if ((k === 'pickR' && f.pick === i) || (k === 'argR' && f.arg === i)) return
      if (k === 'argR') f.arg = i
      else {
        f.pick = i
        f.arg = -1
      }
      f.done = false
      persist()
      return project(2, k + ':' + i)
    }
    const t = f.tests[f.pick],
      a = simulate(t)
    if (k === 'checkR') {
      f.done = a.ok && f.arg === t[0]
      persist()
      return inform(
        !a.ok
          ? a.detail + ' Volte a Comparar e edite o plano.'
          : f.arg < 0
            ? 'Escolha a justificativa do plano selecionado.'
            : !f.done
              ? 'Confira se o curso começa agora e quantas parcelas ainda faltam.'
              : 'Plano concluído. ' +
                a.detail +
                ' ' +
                argsR[t[0]] +
                (t[2] !== 2 ? ' Vale planejar o que fazer se o extra atrasar.' : ''),
      )
    }
    if (k === 'exportR') {
      toTextR(
        'orcamento-do-mes.txt',
        [
          'Educação Financeira · Realizador · Simulação com dados fictícios',
          'Meta de R$ 200 e saldo sempre igual ou superior a zero.',
          ...f.tests.map((t, i) => {
            const m = simulate(t)
            return (
              'Plano ' +
              'AB'[i] +
              ' · ' +
              planInfo(t) +
              '\n' +
              m.rows
                .map(([d, s, v, b]) => d + ' · ' + s + ' · ' + fmt(v) + ' · Saldo ' + fmt(b))
                .join('\n') +
              '\nParcelas futuras ' +
              fmt(m.due) +
              '\n' +
              m.detail
            )
          }),
          'Minha escolha · ' + 'AB'[f.pick],
          argsR[f.arg],
          f.note,
          f.done ? 'Plano conferido' : 'Rascunho para revisar',
        ]
          .filter(Boolean)
          .join('\n\n'),
      )
      inform('Arquivo de texto preparado. Os dados continuam nesta aba.')
    }
  }

  function neededProof(j = n) {
    const g = testsV[j]
    if (!g) return refsV[j][1] + ' · ' + refsV[j][2]
    const x = practiceR[j][0],
      [metric, result, , meaning] = g[7](x)
    return g[0] + ' · ' + g[5](x) + ' → ' + metric + ' · ' + result + '. ' + meaning
  }
  function taskR() {
    return testsV[n]
      ? practiceR[n][1]
      : 'Escolha o documento que responde à pergunta e registre a fonte.'
  }
  const hasProof = () => r === 2 && savedInquiry().includes(neededProof())
  const proofDue = () => !demo && r === 2 && phase === 'why' && !hasProof()
  function proofMessage() {
    return hasProof()
      ? 'Evidência registrada. Agora escolha sua conclusão.'
      : 'Duas frases conferidas. Falta registrar a evidência.'
  }
  function proofPanel() {
    return (
      '<div class="taskWrap">' +
      pic(testsV[n] ? 'graph' : 'paper') +
      '<h2>' +
      taskR() +
      '</h2><p>' +
      (testsV[n] ? 'Ajuste o valor e guarde o resultado no caderno.' : refsV[n][0]) +
      '</p></div>'
    )
  }
  function proofUI() {
    const target = neededProof(),
      isRight = vd.dataset.note === target,
      ready = hasProof()
    const label = $('targetR')
    if (!label) return
    label.classList.toggle('okR', ready)
    label.innerHTML =
      '<b>' +
      (ready ? 'Evidência no caderno' : testsV[n] ? 'Teste do caso' : 'Fonte do caso') +
      '</b><span>' +
      safeV(taskR()) +
      '</span>'
    const saveProof = vd.querySelector('[data-do=keepV]')
    const locked = !vd.dataset.note || savedInquiry().at(-1) === vd.dataset.note
    saveProof.disabled = locked
    saveProof.innerHTML =
      ico('BookOpen') +
      (locked && vd.dataset.note
        ? ' Já registrado'
        : isRight
          ? ' Usar como evidência'
          : ' Guardar teste')
    const exit = vd.querySelector('.vFoot [data-do=close]')
    exit.textContent = ready && phase === 'why' ? 'Justificar decisão' : 'Voltar ao caso'
    exit.classList.toggle('primary', ready)
    saveProof.classList.toggle('primary', !ready)
    if (isRight && !locked)
      $('proofMessage').textContent = 'Registre esse resultado para usá-lo na decisão.'
    else if (ready)
      $('proofMessage').textContent =
        'Evidência registrada. Você pode comparar outro teste ou voltar ao caso.'
    else if (testsV[n])
      $('proofMessage').textContent =
        'Compare livremente. Para avançar, registre o valor pedido no teste do caso.'
  }
  function finishProof() {
    if ($('play').hidden || r !== 2 || demo || phase !== 'why') return
    const button = $('check')
    if (!button || button.hasAttribute('data-proof') === proofDue()) return
    if (proofDue()) resetReason()
    feedback(proofMessage(), 'ok')
  }
  function readInquiry() {
    if (active()) return silence()
    const g = testsV[n]
    if (!g) {
      const [q, a, d, b, w, h] = refsV[n]
      const lines = [...vd.querySelectorAll('.docsV button')].map((x) =>
        x.dataset.do === 'sourceV:0' ? [a, d] : [b, w],
      )
      return say([
        q,
        ...lines.flat(),
        ...(vd.querySelector('.docsV button[aria-pressed=true]') ? [h] : []),
      ])
    }
    return say([
      g[6],
      taskR(),
      ...(vd.dataset.note === neededProof()
        ? ['Guarde o resultado do teste no caderno. Depois, justifique a decisão.']
        : []),
    ])
  }

  function retryLinks() {
    const ids = setVA.filter(
      (j) => book.review?.[j] === 2 || (book.retry?.[j] && !book.review?.[j]),
    )
    if (!ids.length) return ''
    return (
      '<details class="retryR"><summary>Para retomar · ' +
      ids.length +
      '</summary><small>Escolha um tema para rever a explicação e praticar no mapa. Sua primeira tentativa fica registrada.</small><div>' +
      ids
        .map((j) =>
          btn('revHelp:' + j, 'Questão ' + (setVA.indexOf(j) + 1) + ' · ' + DATA[j - 1][0]),
        )
        .join('') +
      '</div></details>'
    )
  }
  function reviewHelp(j) {
    const [q, a, , , why] = quizVA[j - 1],
      ok = book.review[j] === 2
    vOpen(
      'project',
      'Para retomar',
      '<div class="vHead">' +
        pic(DATA[j - 1][1]) +
        '<div><small>REVISÃO · QUESTÃO ' +
        (setVA.indexOf(j) + 1) +
        '</small><h2 tabindex="-1">' +
        DATA[j - 1][0] +
        '</h2></div>' +
        xclose() +
        '</div><p>' +
        safeV(q) +
        '</p><div class="vTest"><h3>' +
        (ok ? 'Sua conclusão' : 'Uma pista') +
        '</h3><p>' +
        safeV(ok ? a : quizHint[j - 1]) +
        '</p>' +
        (ok ? '<p>' + safeV(why) + '</p>' : '') +
        '</div><div class="vFoot">' +
        btn('reviewVA', 'Ver revisão') +
        btn('revVA:' + j, 'Tentar novamente') +
        btn('goV:' + j, 'Praticar atividade ' + j, 'primary') +
        '</div>',
    )
  }
  function evidenceCompact() {
    const src = testsV[n],
      x = practiceR[n]?.[0]
    const summary = src ? src[0] + ' · ' + src[5](x) + '<br>' + src[7](x)[2] : safeV(neededProof())
    return (
      '<div class="appliedR"><b>' +
      ico('Check') +
      ' Evidência registrada</b><span>' +
      summary +
      '</span></div>'
    )
  }
  function routeNext() {
    const ids = pathsR[book.route]?.[3]
    if (!ids?.includes(n)) return null
    const p = ids.indexOf(n) + 1
    return (
      ids
        .slice(p)
        .concat(ids.slice(0, p))
        .find((j) => count(j) < 3) || 0
    )
  }

  function map() {
    const trail = $('trail'),
      score = trail.querySelector('.score')
    score.outerHTML = btn(
      'finder',
      score.innerHTML + ' ⌄',
      'score',
      title('Meu percurso · ' + Object.keys(book.done).length + ' de 144 estrelas'),
    )
    trail
      .querySelector('.tabs')
      .insertAdjacentHTML(
        'beforeend',
        btn('finder', ico('Search') + 'Buscar', 'vSearch') +
          btn('goalsR', ico('Compass') + 'Por objetivo') +
          btn('reviewVA', ico('Target') + 'Revisão') +
          btn('projects', ico('BookOpen') + 'Meu projeto', 'vHub'),
      )
    if (book.returnGoal && pathsR[book.route]) goalR(book.route)
    delete book.returnGoal
    persist()
  }
  function investigate(target) {
    const label = ico('Search') + (testsV[n] ? ' Testar hipótese' : ' Conferir fontes')
    if (proofDue()) {
      const check = $('check')
      check.innerHTML = label
      check.setAttribute('data-proof', '')
      check.classList.add('evidenceButton')
      return
    }
    if (phase === 'why') {
      if (innerWidth < 741)
        target.innerHTML =
          '<details class="caseR"><summary>Dados iniciais</summary>' +
          target.innerHTML +
          '</details>'
      target.insertAdjacentHTML('beforeend', evidenceCompact())
    }
    target.insertAdjacentHTML('beforeend', btn('inquiryV', label, 'example evidenceButton'))
  }
  function navigate(next) {
    if (next === 0) book.returnGoal = true
    if (next === null) delete book.route
    persist()
  }
  return {
    neededProof,
    map,
    investigate,
    action: vAction,
    mirrorInquiry,
    sync,
    persist,
    restore,
    initialLevel,
    routeNext,
    navigate,
    proofDue,
    proofMessage,
    proofPanel,
    finishProof,
    openInquiry,
    taskR,
    investigation: () => (hasProof() ? expected() : undefined),
  }
}
