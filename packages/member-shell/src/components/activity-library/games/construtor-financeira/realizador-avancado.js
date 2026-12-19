import { M } from './arquiteto-intermediario-calculos'
import practice from './realizador-avancado-pratica.json'
export const stylesRA = `.dualRA,.jumpRA,.rkey{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dualRA{margin-bottom:6px}
.dualRA small{margin-right:auto;color:inherit}
.dualRA span{color:#173963;background:white;padding:4px 8px;border-radius:10px;border:1px solid #bcd1ec;font-size:14px}
.dualRA span.saved{background:#cdffea;color:#005741;border-color:#0ba681}
.dualRA span.now{outline:2px solid #2862ec}
#library .raPair p{font-size:16px;line-height:1.4;margin:7px 0;display:flex;align-items:center;gap:8px}
#library .raPair button{margin-left:auto;min-height:40px;flex-shrink:0;font-size:14px}
#library .curveRA{background:#f2f6ff;border:1px solid #b4ccfb;padding:10px 14px;border-radius:14px;color:#173971}
.curveRA summary{cursor:pointer;font-size:17px;font-weight:850;padding:5px 0}
#library .curveRA svg{width:100%;display:block;max-height:220px;max-width:620px; margin:auto;fill:#15356a;font:bold 16px Nunito,sans-serif}
.curveRA .rkey,.jumpRA{justify-content:center;color:#184dc0;font-size:16px;margin:7px auto}
.rkey b:nth-child(2){color:#7828b8}.rkey b:last-child{color:#006047}
.curveRA small,#readRA{display:block;text-align:center;font-weight:850}
#readRA{font-size:18px;margin:9px 0}
#library .jumpRA button{padding:8px 14px;min-height:44px}
#library .jumpRA button[aria-pressed=true]{background:#2056d9;color:white}
#library .curveRA table{width:100%;text-align:center;font-size:16px}
#library .curveRA :is(p,small){font-size:15px}
#proofResult{overflow-wrap:anywhere}
@media(max-width:560px){.dualRA{gap:5px}.dualRA span{font-size:13px}.dualRA small{font-size:12px}#library .raPair p{display:block}#library .raPair button{display:block}}
#library.vision .jumpRA button{width:auto;flex:0 1 auto;padding:7px 16px}
#library .calcRA{padding:10px 14px;background:#f2f6ff;border:1px solid #adcaff;border-radius:15px;color:#133d97;text-align:left}
#library .calcRA summary{font-size:17px;font-weight:850;cursor:pointer;padding:3px 0}
#library .calcRA .exprRA{display:grid;grid-template-columns:1fr minmax(64px,25%) 1fr;gap:6px;margin:10px 0}
#library .calcRA :is(select,input){width:100%;min-width:0;border:1px solid #87aaf1;border-radius:12px;background:white;font:800 17px Nunito,sans-serif;padding:5px 7px;color:#11347d;text-align:center;min-height:44px}
#library .calcRA .sumRA{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
#library .calcRA button{width:auto;min-height:44px;font-size:15px}
#library .calcRA output{margin-right:auto;overflow-wrap:anywhere;color:#133871;font-size:17px;font-weight:800}
#library .calcRA small{font-size:14px;display:block;margin-top:7px;color:#3b4a61}
#library #testNotice:not(.good){background:#edf4ff;color:#194482}
@media(max-width:740px){
 #trail .tabs button{grid-column:span 3;min-width:0}
 #library.vision .filmLoss{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px}
 #library.vision .filmLoss label{grid-area:1/1/2/3;text-align:left}
 #library.vision .filmLoss #lost{grid-area:1/2/2/4;text-align:right}
 #library.vision .filmLoss #loss{grid-area:2/2/3/3;width:100%;min-width:0;margin:0}
 #library.vision .filmLoss [data-do=lessLoss]{grid-area:2/1/3/2}
 #library.vision .filmLoss [data-do=moreLoss]{grid-area:2/3/3/4}
 #library.vision .filmLoss :is(label,output){font-size:15px}
 #library.vision .jumpRA button{padding:6px 9px;font-size:15px}
 #library.vision .curveRA{padding:8px}
 #library.vision .calcRA .exprRA{grid-template-columns:1fr 90px 1fr}
 #library.vision .calcRA select{font-size:15px;padding-inline:2px}
}
@media(max-width:740px){
 #library.vision .filmLoss #loss{max-width:none;justify-self:stretch}
 #library.vision .filmLoss label{text-align:left;justify-self:start}
 #library.vision .filmLoss #lost{text-align:right;justify-self:end}
}
.choices[hidden]{display:none!important}
.vision.transfers .vFilters{grid-template-columns:minmax(0,1fr) auto}
.transfers .foundRow small{white-space:normal;overflow-wrap:anywhere;line-height:1.32;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.transfers .foundRow.solved b{color:#037057;font-size:1.15rem}
.vision .vFoot{flex-wrap:wrap}
.vision.appliedRA #valueVA{width:100%;max-width:100%;padding:12px 14px;border:2px solid #94aed4;border-radius:14px;background:white;color:#12305c;font:inherit;font-size:20px}
.appliedRA #quizReply{line-height:1.45;padding:12px 16px;background:#eef4ff;border-radius:16px;font-weight:650}
.appliedRA #quizReply.good{background:#ddf8ee;color:#06553e}
.appliedRA #quizReply.viWarn{background:#fff3d7;color:#784011}
.appliedRA button.active:disabled{opacity:1}
.appliedRA #valueVA[readonly]{background:#e6faf1;border-color:#248369}
@media(max-width:560px){.vision.transfers .vFilters{grid-template-columns:1fr}.vision.transfers .foundRow small{font-size:14px}.transfers .foundRow b{font-size:12px}.vision.appliedRA .vFoot button{flex:1 1 auto}}
.reasonTools button[hidden]{display:none!important}
.visuallyRA{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap}
@media(max-width:740px){
 #library.vision.revisionRA .vTest.groupVA{margin:6px 0;padding:8px}
 #library.vision.revisionRA .vTest.groupVA h3{margin:0 0 4px;font-size:17px}
 #library.vision.revisionRA .vTest.groupVA small{margin-top:5px;font-size:14px}
 #library.vision.revisionRA .vFoot{margin-top:8px;gap:8px}
 #library.vision.revisionRA .vFoot button{padding:8px;font-size:15px;min-height:44px}
 #library.vision.revisionRA>p{margin:6px 0;font-size:15px}
}
@media(max-width:740px){
 #library.vision.revisionRA .vTest.groupVA{margin-block:4px!important;padding:7px 8px!important}
 #library.vision.revisionRA .vTest.groupVA small{font-size:13px!important;line-height:1.3}
 #library.vision.revisionRA .vFoot{position:sticky;bottom:-1px;background:white;padding:6px 0 4px}
 #library.vision.revisionRA .vFoot button{font-size:14px!important;padding:7px 6px!important}
 #library.vision.revisionRA{scroll-padding-bottom:110px}
}
.reasonTools:not(:has(button:not([hidden]))){display:none!important}
`
const { quizVA, nativeRI, routesRI } = practice
const range = (k) => Array.from({ length: k }, (_, j) => j)
const roundVA = (x) =>
  (Math.sign(x) * Math.round((Math.abs(x) + Number.EPSILON * Math.max(1, Math.abs(x)) * 4) * 100)) /
    100 || 0
const reviewIds = [1, 3, 4, 5, 8, 9, 10, 11, 12, 27, 15, 16, 17, 19, 21, 32, 37, 42, 23, 39]

function calcRA(anchor, input) {
  const wrap = document.createElement('details')
  wrap.className = 'calcRA'
  wrap.innerHTML =
    '<summary>Calculadora</summary><div class="exprRA"><input aria-label="Primeiro número" inputmode="decimal" placeholder="0"><select aria-label="Operação"><option>+</option><option>−</option><option>×</option><option>÷</option><option value="^">Potência</option></select><input aria-label="Segundo número" inputmode="decimal" placeholder="0"></div><div class="sumRA"><output aria-live="polite">Digite dois números.</output><button type="button" disabled>Continuar conta</button>' +
    (input ? '<button type="button" disabled>Usar resposta</button>' : '') +
    '</div><small>Use vírgula para decimais. Exemplo de alta de 10% · multiplique por 1,10.</small>'
  anchor.before(wrap)
  const [a, b] = wrap.querySelectorAll('input'),
    op = wrap.querySelector('select'),
    out = wrap.querySelector('output'),
    [again, use] = wrap.querySelectorAll('button')
  const read = (t) => {
    let s = t.value.trim().replace('−', '-')
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replaceAll('.', '')
    return /^-?\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(',', '.')) : NaN
  }
  let value = NaN
  function calculate() {
    const x = read(a),
      y = read(b),
      empty = !a.value || !b.value
    value = { '+': x + y, '−': x - y, '×': x * y, '÷': x / y, '^': x ** y }[op.value]
    const bad =
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(value) ||
      Math.abs(value) > 1e12
    out.textContent = empty
      ? 'Digite dois números.'
      : bad
        ? op.value === '÷' && y === 0
          ? 'Não é possível dividir por zero.'
          : 'Verifique os valores.'
        : '= ' + value.toLocaleString('pt-BR', { maximumFractionDigits: 8 })
    again.disabled = bad
    if (use) use.disabled = bad || value < 0
  }
  wrap.oninput = calculate
  again.onclick = () => {
    a.value = value.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 14 })
    b.value = ''
    calculate()
    b.focus()
  }
  if (use)
    use.onclick = () => {
      if (input.disabled || input.readOnly) return
      input.value = roundVA(value).toLocaleString('pt-BR', {
        useGrouping: false,
        maximumFractionDigits: 2,
      })
      input.oninput()
      wrap.open = false
      input.focus()
    }
}

export function mountAdultAdvanced({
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
  createStudy,
}) {
  const DATA = games.map((g) => [g.title, g.img])
  const study = createStudy({ nativeRI, routesRI, reviewIds, calcRA })
  const { readValueRI } = study
  function transferList() {
    const done = book.extra || {}
    vOpen(
      'finder transfers',
      'Novos casos',
      '<div class="vHead">' +
        pic('wallet') +
        '<div><small>PRÁTICA EXTRA · ' +
        Object.keys(done).length +
        ' DE 48</small><h2 tabindex="-1">Novos casos</h2></div>' +
        xclose() +
        '</div><div class="vFilters"><input type="search" id="queryV" aria-label="Buscar caso" placeholder="Tema ou número"><select id="filterCase" aria-label="Filtrar casos"><option>Todos</option><option>Pendentes</option><option>Resolvidos</option></select></div><div class="notefilter"><span role="status" id="foundV"></span>' +
        btn('reviewRI', 'Ver revisão') +
        '</div><section id="findV"></section>',
    )
    function list() {
      const q = cleanV($('queryV').value.trim()),
        k = $('filterCase').selectedIndex
      const rows = DATA.flatMap(([name, img], idx) => {
        const j = idx + 1
        if ((k === 1 && done[j]) || (k === 2 && !done[j])) return []
        if (q && (/^\d+$/.test(q) ? +q !== j : !cleanV(name + ' ' + quizVA[idx][0]).includes(q)))
          return []
        return [
          btn(
            'transfer:' + j,
            pic(img) +
              '<span><strong>' +
              j +
              ' · ' +
              name +
              '</strong><small>' +
              safeV(quizVA[idx][0]) +
              '</small></span><b>' +
              (done[j]
                ? '✓ <span class=visuallyRA>Resolvido. Refazer</span>'
                : book.application?.[j] != null
                  ? 'Retomar'
                  : 'Abrir') +
              '</b>',
            'foundRow' + (done[j] ? ' solved' : ''),
          ),
        ]
      })
      $('foundV').textContent = rows.length
        ? rows.length + (rows.length === 1 ? ' caso' : ' casos')
        : 'Nenhum caso com esse filtro.'
      $('findV').innerHTML = rows.join('')
      $('findV').scrollTop = 0
    }
    $('queryV').oninput = $('filterCase').onchange = list
    list()
  }
  function extraVA(j, fromList = false) {
    const [q, a, b, c, why, hint, unit] = quizVA[j - 1],
      numeric = typeof a === 'number',
      choices = [a, b, c],
      offset = (j + Math.floor(j / 4)) % 3
    choices.push(...choices.splice(0, offset))
    const name = DATA[j - 1][0]
    vOpen(
      'project riQuiz appliedRA',
      name,
      `<div class="vHead">${pic(DATA[j - 1][1])}<div><small>PRÁTICA EXTRA · ${j} DE 48</small><h2 tabindex="-1">${name}</h2></div>${btn('hearQuiz', ico('Volume2'), 'cross', title('Ouvir questão ou comentário')) + xclose()}</div>
 <p class="vPrompt">${safeV(q)}</p><div class="quizVA">${numeric ? '<label for="valueVA">Resposta em ' + unit + '</label><input id="valueVA" inputmode="decimal" placeholder="0,00" maxlength="15">' : choices.map((x, i) => btn('ansVA:' + i, safeV(x), '', pr(false))).join('')}</div>
 <p id="quizReply" role="status">Aplique a mesma ideia em outra situação. As estrelas do mapa ficam como estão.</p>
 <div class="vFoot">${btn('transfers', 'Novos casos') + btn('qTip', ico('Lightbulb') + ' Dica') + btn('verifyVA', 'Conferir', 'primary')}</div>`,
    )
    const reply = $('quizReply'),
      buttons = [...vd.querySelectorAll('.quizVA button')],
      send = vd.querySelector('[data-do=verifyVA]'),
      tip = vd.querySelector('[data-do=qTip]'),
      input = $('valueVA')
    book.application ??= {}
    const records = book.application
    let pick = null,
      voice = [q, ...(numeric ? [] : choices)],
      solved = false
    function remember(x) {
      silence()
      records[j] = x
      persist()
      reply.className = ''
      reply.textContent = numeric ? 'Confira o valor e a unidade.' : 'Confira sua escolha.'
      voice = [q, ...(numeric ? [] : choices)]
    }
    function mark(i) {
      pick = choices[i]
      buttons.forEach((b, k) => {
        b.classList.toggle('active', i === k)
        b.setAttribute('aria-pressed', i === k)
      })
    }
    if (numeric) {
      calcRA(reply, input)
      if (typeof records[j] === 'string') input.value = records[j]
      input.oninput = () => {
        input.removeAttribute('aria-invalid')
        remember(input.value)
      }
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.repeat && !solved) {
          e.preventDefault()
          send.click()
        }
      }
    } else {
      for (const [i, el] of buttons.entries())
        el.onclick = () => {
          mark(i)
          remember(i)
        }
      if (Number.isInteger(records[j])) mark(records[j])
    }
    vd.querySelector('[data-do=hearQuiz]').onclick = () => speak(voice)
    tip.onclick = () => {
      silence()
      reply.className = ''
      reply.textContent = hint
      voice = [hint]
      reply.scrollIntoView({ block: 'nearest' })
    }
    send.onclick = () => {
      silence()
      if (numeric) {
        pick = readValueRI(input.value, unit === '%' ? 'porcentagem' : 'reais')
        input.setAttribute('aria-invalid', String(pick === null))
      }
      const right = pick === a
      reply.className = right ? 'good' : 'viWarn'
      reply.textContent = right
        ? 'Correto. ' + why
        : pick === null
          ? numeric
            ? 'Use um número com até duas casas decimais. Confira a unidade.'
            : 'Escolha uma opção.'
          : 'Tente de novo. ' + hint
      voice = right ? [why] : pick === null ? [q, ...(numeric ? [] : choices)] : [hint]
      if (right) {
        solved = true
        delete records[j]
        book.extra ??= {}
        book.extra[j] = 1
        persist()
        reply.textContent += '  •  ' + Object.keys(book.extra).length + ' de 48 casos resolvidos.'
        for (const option of buttons) option.disabled = true
        if (numeric) {
          input.readOnly = true
          vd.querySelector('.calcRA')?.remove()
        }
        tip.textContent = 'Refazer'
        tip.onclick = () => extraVA(j, fromList)
        const next = range(48)
          .map((k) => ((j + k) % 48) + 1)
          .find((i) => !book.extra[i])
        send.textContent =
          fromList && next ? 'Próximo caso' : fromList ? 'Ver revisão' : 'Voltar à atividade'
        send.onclick = () =>
          fromList ? (next ? extraVA(next, true) : study.actRI('reviewRI')) : vd.close()
        send.focus({ preventScroll: true })
      } else if (input) {
        input.focus({ preventScroll: true })
        input.select()
      }
      reply.scrollIntoView({ block: 'nearest' })
    }
  }
  function demandRA(f, stress) {
    const max = +$('loss').max
    const curves = f.plans.map((plan) => range(max + 1).map((i) => calculateFilm(plan, i).net))
    const lower = Math.min(-20, ...curves.flat()),
      upper = Math.max(190, ...curves.flat())
    const x = (i) => 75 + (462 * i) / max,
      y = (v) => 15 + (142 * (upper - v)) / (upper - lower)
    const stops = [
      0,
      ...f.plans.flatMap((v) => {
        const need = calculateFilm(v).min,
          limit = v[2] - need
        return need > v[0] || limit < 0 ? [] : [limit, limit + 1]
      }),
      max,
    ].filter((i) => i >= 0 && i <= max)
    const ticks = [...new Set(stops)].sort((a, b) => a - b)
    const wrap = document.createElement('details')
    wrap.className = 'curveRA'
    wrap.innerHTML =
      '<summary>Em que ponto a reserva fica em risco?</summary><div class="rkey"><b>━ A</b><b>┅ B</b><b>Meta de R$ 150</b></div>' +
      '<svg role="img" aria-label="Resultado em reais por queda de público. Valores disponíveis na tabela." viewBox="0 0 566 193">' +
      [lower, 150, upper]
        .map(
          (v) =>
            '<text x="65" y="' +
            (y(v) + 5) +
            '" text-anchor="end">' +
            v +
            '</text><path d="M75 ' +
            y(v) +
            'H537" stroke="' +
            (v === 150 ? '#04795c' : '#b3c2de') +
            '" stroke-dasharray="3 3"/>',
        )
        .join('') +
      curves
        .map(
          (values, i) =>
            '<polyline fill="none" stroke="' +
            (i ? '#7828b8' : '#1454db') +
            '" stroke-width="3.5" stroke-dasharray="' +
            (i ? '7 4' : 'none') +
            '" points="' +
            values.map((v, j) => x(j) + ',' + y(v)).join(' ') +
            '"/>',
        )
        .join('') +
      '<path id="cursorRA" stroke="#162c54" stroke-width="1.5"/><circle id="pA" r="5" fill="#1454db"/><circle id="pB" r="5" fill="#7828b8"/>' +
      [0, Math.floor(max / 2), max]
        .map((i) => '<text text-anchor="middle" x="' + x(i) + '" y="181">' + i + '</text>')
        .join('') +
      '</svg><small>Queda na procura em pessoas · resultado em reais</small><div id="readRA" role="status"></div><div class="jumpRA">' +
      ticks
        .map((i) => '<button data-point="' + i + '">' + (i ? '−' + i : 'Início') + '</button>')
        .join('') +
      '</div><p id="whyRA"></p><details><summary>Tabela dos limites</summary><table><thead><tr><th>Queda</th><th>Plano A</th><th>Plano B</th></tr></thead><tbody>' +
      ticks
        .map(
          (i) =>
            '<tr><th>' +
            i +
            '</th><td>' +
            M(curves[0][i]) +
            '</td><td>' +
            M(curves[1][i]) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></details>'
    $('deltaVA').after(wrap)
    for (const b of wrap.querySelectorAll('[data-point]'))
      b.onclick = () => {
        $('loss').value = b.dataset.point
        stress()
      }
    return () => {
      const i = f.loss
      $('cursorRA').setAttribute('d', 'M' + x(i) + ' 5V161')
      for (let k = 0; k < 2; k++)
        $('p' + 'AB'[k]).setAttribute(
          'transform',
          'translate(' + x(i) + ' ' + y(curves[k][i]) + ')',
        )
      $('readRA').textContent =
        'Queda de ' +
        i +
        ' · A ' +
        M(curves[0][i]) +
        (curves[0][i] >= 150 ? ' ✓' : ' ↓') +
        ' / B ' +
        M(curves[1][i]) +
        (curves[1][i] >= 150 ? ' ✓' : ' ↓')
      for (const b of wrap.querySelectorAll('[data-point]'))
        b.setAttribute('aria-pressed', String(+b.dataset.point === i))
      $('whyRA').textContent = f.plans
        .map((v, j) => {
          const t = calculateFilm(v, i, f.late)
          return (
            'AB'[j] +
            ' · ' +
            (t.short
              ? 'Faltam ' + M(t.short) + ' na data do aluguel.'
              : v[1] > 10
                ? 'O ingresso ultrapassa o teto.'
                : t.net < 150
                  ? 'Não atinge a reserva.'
                  : 'Cobre o aluguel e a reserva.')
          )
        })
        .join(' ')
    }
  }

  function syncProof() {
    const { n } = current()
    const out = $('proofResult')
    if (!out) return
    const e = logbook(),
      checked = e.verified
    const group = $('play').querySelector('.choices')
    if (group) {
      group.hidden = !checked
      if (!checked) {
        resetReason()
        group.querySelectorAll('button').forEach((b) => {
          b.classList.remove('active')
          b.setAttribute('aria-pressed', 'false')
        })
      }
    }
    out.setAttribute('role', 'status')
    $('check').innerHTML = checked ? ico('Check') + ' Conferir' : ico('Search') + ' Investigar'
    out.hidden = false
    const investigate = $('play').querySelector('.reasonTools .examine')
    if (investigate) {
      investigate.hidden = !checked
      const memo = investigate.parentElement.querySelector('[data-do=explain]')
      if (memo) memo.hidden = !checked
    }
    out.replaceChildren()
    const heading = document.createElement('b')
    heading.textContent = checked
      ? 'Comparação registrada'
      : e.savedCase || e.previousCase
        ? '1 de 2 registros'
        : 'Antes de decidir'
    out.append(heading)
    if (checked) {
      const t = experiments[n]
      if (t) {
        const [label, v, i, fmt, what, calc] = t
        out.append(
          label +
            ' · ' +
            fmt(v[i]) +
            ' → ' +
            fmt(goalsVA[n]) +
            ' · ' +
            what +
            ' · ' +
            calc(v[i]) +
            ' → ' +
            calc(goalsVA[n]),
        )
      } else
        out.append('Fonte consultada · ' + fontesVA[n][1] + '. Veja os dois registros no caderno.')
    } else
      out.append(
        e.savedCase
          ? 'Falta a referência inicial.'
          : e.previousCase
            ? 'Falta conferir a mudança.'
            : experiments[n]
              ? 'Registre a referência e a mudança no teste.'
              : 'Registre as duas condições usando a fonte adequada.',
      )
  }
  function evidenceRA(i, line, warning, taskVA) {
    const e = logbook()
    if (!warning) {
      if (i === 0) e.previousCase = line
      else e.savedCase = line
      e.verified = !!(e.previousCase && e.savedCase)
      save()
    }
    drawStepsRA(taskVA, warning)
    syncProof()
    const reg = vd.querySelector('[data-do=capture]')
    if (!warning) reg.textContent = 'Registrado ✓'
    vd.querySelector('[data-do=close]').textContent = e.verified ? 'Decidir' : 'Voltar'
    announceRead(
      warning ||
        (e.verified
          ? 'Duas condições registradas. Volte para decidir.'
          : 'Registro salvo. Confira a outra condição.'),
    )
  }
  function drawStepsRA(taskVA, warning = '') {
    const { n } = current()
    const e = logbook(),
      box = $('testNotice')
    if (!box) return false
    const numTest = experiments[n],
      count = Number(!!e.previousCase) + Number(!!e.savedCase)
    const isBase = numTest
      ? +$('trialRange').value === numTest[2]
      : !!vd.querySelector('[data-source="0-0"].active')
    const control = vd.querySelector('[data-do=capture]')
    const valid = numTest
      ? isBase || numTest[1][+$('trialRange').value] === goalsVA[n]
      : !!vd.querySelector('[data-source="1-1"].active')
    const already = valid && !!(isBase ? e.previousCase : e.savedCase)
    control.disabled =
      already || (!numTest && !vd.querySelector('.sourcesLab section:nth-child(2) button.active'))
    control.innerHTML = already ? 'Registrado ✓' : ico('BookOpen') + ' Registrar'
    box.classList.toggle('good', !!(!warning && e.verified))
    const status =
      warning ||
      (e.verified
        ? 'Compare os dois registros e defenda sua decisão.'
        : count === 0
          ? numTest
            ? 'Registre o ponto de partida e teste a mudança.'
            : 'Confira uma fonte e registre cada condição.'
          : e.savedCase
            ? 'Volte ao início e registre a referência.'
            : numTest
              ? taskVA()
              : 'Selecione a outra condição e registre com a fonte adequada.')
    box.innerHTML =
      '<div class="dualRA"><small>' +
      count +
      ' de 2</small>' +
      [e.previousCase, e.savedCase]
        .map(
          (v, i) =>
            '<span class="' +
            (v ? 'saved' : '') +
            (i === Number(!isBase) ? ' now' : '') +
            '">' +
            (v ? '✓ ' : '') +
            (i ? 'Mudança' : 'Referência') +
            '</span>',
        )
        .join('') +
      '</div><div>' +
      safeV(status) +
      '</div>'
    return true
  }
  function comparePanel() {
    const e = logbook(),
      d = $('library')
    if (!e.savedCase && !e.previousCase) return
    const s = document.createElement('section')
    s.className = 'savedCase raPair'
    s.innerHTML = '<b>Evidências da decisão</b>'
    for (const [i, k] of ['previousCase', 'savedCase'].entries()) {
      if (!e[k]) continue
      const row = document.createElement('p'),
        remove = document.createElement('button')
      row.textContent = (i ? 'Mudança · ' : 'Referência · ') + e[k]
      s.append(row)
      if (current().phase === 'win' || current().exploring) continue
      remove.textContent = 'Excluir'
      remove.setAttribute('aria-label', 'Excluir ' + (i ? 'mudança' : 'referência'))
      row.append(remove)
      remove.onclick = () => {
        const text = row.firstChild.textContent,
          before = e[k],
          del = remove.onclick
        e[k] = ''
        e.verified = false
        resetReason()
        save()
        row.textContent = 'Registro removido. '
        row.append(remove)
        remove.textContent = 'Desfazer'
        remove.setAttribute('aria-label', 'Desfazer exclusão')
        remove.focus()
        remove.onclick = () => {
          e[k] = before
          e.verified = !!(e.savedCase && e.previousCase)
          save()
          row.textContent = text
          row.append(remove)
          remove.textContent = 'Excluir'
          remove.setAttribute('aria-label', 'Excluir ' + (i ? 'mudança' : 'referência'))
          remove.onclick = del
          remove.focus()
        }
      }
    }
    d.querySelector('.journal').prepend(s)
  }

  function handle(str) {
    const [a, b] = str.split(':'),
      id = Number(b)
    if (a === 'transfers') transferList()
    else if (a === 'transfer' && id >= 1 && id <= 48) extraVA(id, true)
    else if (a === 'other') extraVA(current().n)
    else return study.actRI(str)
    return true
  }
  // Reconstrói os registros de uma tentativa retomada sem enviar texto livre ao servidor.
  function restore(mask) {
    const { n } = current(),
      entry = logbook(),
      t = experiments[n]
    for (const [i, field] of ['previousCase', 'savedCase'].entries()) {
      if (!(mask & (1 << i))) {
        entry[field] = ''
        continue
      }
      if (t) {
        const [label, items, initial, format, result, fn] = t
        const value = i ? goalsVA[n] : items[initial]
        entry[field] = label + ' · ' + format(value) + '. ' + result + ' · ' + fn(value) + '.'
      } else {
        const info = games[n - 1].sources
        entry[field] =
          info[1 + i] + ' · ' + info[3 + i] + ' Fonte · ' + fontesVA[n][1] + '. ' + info[7]
      }
    }
    entry.verified = mask === 3
  }
  return {
    study,
    handle,
    restore,
    quizVA,
    calcRA,
    comparePanel,
    drawStepsRA,
    evidenceRA,
    syncProof,
    demandRA,
  }
}
