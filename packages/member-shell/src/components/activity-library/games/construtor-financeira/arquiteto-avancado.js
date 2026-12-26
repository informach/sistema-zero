import { M, mil, num, pct } from './arquiteto-intermediario-calculos'
export const advancedStyles = `.cashDesk .soldGoods>div{flex-direction:column;gap:5px}
.cashDesk .goods{justify-content:center;min-height:43px;width:100%}
#work .cashDesk .billAA{display:flex;align-items:center;justify-content:flex-start;padding:0 0 0 5px;width:68px;height:39px;min-height:0;border:2px solid #893946;color:#752634;font-size:17px;font-weight:900;border-radius:6px;box-shadow:inset 0 0 0 2px #fff8,0 2px 0 #46254136;background:repeating-radial-gradient(circle at 76% 50%,#c9565833 0 1px,transparent 2px 4px),#ffaca0}
#work .cashDesk .b1{background:repeating-radial-gradient(circle at 76% 50%,#92581a44 0 1px,transparent 2px 4px),#ffda72;color:#67370d;border-color:#84471b}
.cashDesk .billAA+.billAA{margin-left:-37px}
@media(max-width:880px){.cashDesk .billAA+.billAA{margin-left:-42px}}
@media(max-width:510px){#work .cashDesk .billAA{font-size:12px;width:44px;height:32px;padding-left:1px}.cashDesk .billAA+.billAA{margin-left:-29px}}

#library [hidden],#play #proofResult[hidden]{display:none!important}
#library .filterX{display:grid;gap:11px;margin:15px 0}
.filterX label,.filterX>div,.reasonTools{display:flex;align-items:center;gap:10px}
.filterX label{border:2px solid var(--edge);border-radius:15px;padding:0 14px;background:#f5f8ff;color:#2853af}
.filterX label:focus-within{outline:3px solid #f4a600;outline-offset:1px}
.filterX input{border:none;color:#112342;background:transparent;font:750 17px var(--font-nunito,Nunito),sans-serif;outline:none;min-width:0;flex:1;height:46px}
.filterX input::placeholder{color:#4a607b}
.filterX svg{width:21px;height:21px}
#library .filterX button{flex:1;white-space:nowrap;padding:5px 9px;min-height:42px;font-size:16px;border-radius:11px}
#library .filterX button[aria-pressed=true]{background:#2556d3;border-color:#2556d3;color:#fff;box-shadow:0 3px #173d9d}
.filterX small{font:800 14px var(--font-nunito,Nunito),sans-serif;color:#466181}
#work .reasonTools{flex-wrap:wrap;justify-content:center;gap:9px}
#work .reasonTools button{margin:0;font-size:clamp(15px,1.3vw,19px);min-height:43px}
#work #proofResult{display:grid;gap:4px;padding:10px 14px;border:1px solid #8fcfbb;background:#e4fbf3;border-radius:15px;color:#104e41;font:750 clamp(14px,1.14vw,18px)/1.24 var(--font-nunito,Nunito),sans-serif;overflow-wrap:anywhere}
#work #proofResult b{color:#00624d;font-weight:950}
#work .budgetX{padding:11px 15px;width:100%;background:#f3f7fe;border:1px solid #c6d6ed;border-radius:16px;color:#263c61;display:grid;gap:9px;font:800 clamp(15px,1.31vw,20px)/1.2 var(--font-nunito,Nunito),sans-serif}
.budgetX>div,.budgetX .lineV,.guarantee>div+div>div>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
.budgetX>div strong,.budgetX b{font-weight:950;color:#142749}
#work .lineV{position:relative;width:100%;height:16px;border-radius:6px;background:#dce5f3;gap:0;justify-content:flex-start;isolation:isolate}
.lineV i{height:100%;background:var(--berry)}
.lineV i:first-child{border-radius:6px 0 0 6px}
.lineV i:nth-child(2),.meterPair>div:nth-child(2) i{background:#087d67}
.lineV i:nth-child(3){background:#afc4e5;border-radius:0 6px 6px 0}
.lineV>b{position:absolute;top:-3px;bottom:-3px;z-index:2;width:3px;background:#152646;border-radius:2px;box-shadow:0 0 0 1px #fff}
.lineV>div{position:absolute;right:0;height:100%;background:repeating-linear-gradient(-45deg,#b52341 0 5px,#ffcfbc 5px 8px)}
.keysX{font-size:.9em}
.keysX span:before{content:'';display:inline-block;width:.7em;height:.7em;border-radius:3px;margin-right:5px;background:var(--berry)}
.keysX span:nth-child(2):before{background:#087d67}
.keysX span:last-child:before{background:#afc4e5}
.over .keysX span:last-child:before,.guarantee .lineV i:nth-child(2){background:#bf2644}
.over .keysX span:last-child,.over .keysX span:last-child b,#work .optionsX button.over small{color:#a31737}
.guarantee>div+div>div,.meterPair>div{display:grid;flex:1;gap:6px}
.guarantee .lineV i:first-child{background:#087d67}
.meterPair span{display:flex;justify-content:space-between;flex-wrap:wrap;gap:2px}
#work .useful .lineV{height:12px}
.useful>div+div{font-size:.88em}
#work .optionsX button{display:grid;gap:1px;flex:1;padding:6px 7px;border-radius:12px;font:800 1em var(--font-nunito,Nunito),sans-serif;min-width:0}
#work .optionsX button.active{background:#e5f8f0;border:2px solid #0d7f65;box-shadow:0 3px #0d7f65;color:#04664e}
#work .optionsX button small{color:#155743;font-size:.85em}
#work .optionsX button.active.over{background:#fff2e7;border-color:#b24a21;box-shadow:0 3px #b24a21;color:#852f14}
#work .cashDesk .bookBuy.limit{background:#ffe2dc;color:#941939}
#work:has(.optionsX) .controlA{padding-block:7px}
#work:has(.optionsX) .headline img{height:40px}
#work:has(.optionsX) .controlA .ticks{display:none}
#work .optionsX button:focus-visible,#library .filterX button:focus-visible{outline:3px solid #ffb100;outline-offset:3px}
@media(max-width:1024px),(max-height:770px){
 #work .budgetX{font-size:15px;padding:8px 10px;gap:7px}
 #work .reasonTools button{padding:6px 9px;font-size:14px}
}
@media(max-width:500px){
 #work .budgetX{font-size:14px;gap:7px;padding:8px}
 #work .reasonTools{gap:6px}
 #work .reasonTools button{font-size:14px;flex:1;padding:5px;min-height:45px}
 #work .reasonTools button svg{display:none}
 #work .budgetX>div{gap:5px}
 #work .budgetX .lineV{gap:0;height:11px}
 #work .keysX span b{display:block;text-align:center}
 #library .filterX button{font-size:13px;padding:5px}
 .filterX>div{gap:6px}
 #work .optionsX button{font-size:13px;padding:5px 2px}
 #work .meterPair span{font-size:13px}
}
@media(max-width:360px){#library .filterX button{font-size:12px;white-space:normal}}

#work .report.training.stage2 button:nth-child(2),#work .report.training.stage3 button:nth-child(2){background:#ffefd0;border-color:#e69a15;box-shadow:0 3px #dfaa46;color:#653400}
#work .report.training button:nth-child(2).active i,#work .report.training.stage3 button:nth-child(2) i{background:#914100;color:#fff}
#work .report.training.stage3 button:nth-child(2){background:#fff2eb;border-color:#ffbb9a;box-shadow:0 2px #ffbb9a}
#work .report.training.stage3 button:nth-child(3){animation:aiRise .35s ease-out}
@media(max-width:740px){#play #work #proofResult{font-size:13px;padding:6px 9px;gap:2px}#play #work .reasonTools button{min-height:40px}#play #work .reasonTools{width:100%}}
@media(prefers-reduced-motion:reduce){#work .report.training.stage3 button:nth-child(3){animation:none}}
`
export function advancedChart(
  n,
  r,
  x,
  y,
  a,
  b,
  bars,
  { btn, title, pr, ico, pic, range, strip, exchange = null, carteira = false },
) {
  function proportion(left, right, captionA, captionB, goal, fmt = M) {
    const top = Math.max(1, left, right, goal)
    return (
      '<div class="meterPair">' +
      [
        [left, captionA],
        [right, captionB],
      ]
        .map(
          ([v, label]) =>
            '<div><span>' +
            label +
            ' <strong>' +
            fmt(v) +
            '</strong></span><div class="lineV"><i style="width:' +
            (100 * v) / top +
            '%"></i><b style="left:' +
            Math.min(99.5, (100 * goal) / top) +
            '%"></b></div></div>',
        )
        .join('') +
      '</div>'
    )
  }
  function moneyPlan(x, y) {
    const total = r ? 570 : 400,
      free = total - x - y,
      base = Math.max(total, x + y),
      p = r ? 1800 : 1200,
      v = 200 + y * (r ? 10 : 8)
    const tags = [
      ['Lazer', x],
      ['Meta', y],
      [free < 0 ? 'Excesso' : 'Livre', Math.abs(free)],
    ]
    return (
      '<section class="budgetX ' +
      (free < 0 ? 'over' : '') +
      '"><div><strong>Orçamento · ' +
      M(total) +
      '</strong><b>' +
      M(v) +
      ' de ' +
      M(p) +
      '</b></div><div class="lineV">' +
      tags
        .map(
          ([, w], j) =>
            '<i style="width:' + (j === 2 && free < 0 ? 0 : (w * 100) / base) + '%"></i>',
        )
        .join('') +
      (free < 0
        ? '<b style="left:' +
          (total * 100) / base +
          '%"></b><div style="width:' +
          (-free * 100) / base +
          '%"></div>'
        : '') +
      '</div><div class="keysX">' +
      tags.map(([k, v]) => '<span>' + k + ' <b>' + M(v) + '</b></span>').join('') +
      '</div></section>'
    )
  }
  function labDetail(x, y, a, b) {
    if (n === 43) return moneyPlan(x, y)
    if (n === 47) {
      const goal = r ? 2200 : 1600
      return (
        '<section class="budgetX useful">' +
        proportion(675 * x, 800 * y, 'A', 'B', goal, (v) => num(v) + ' g') +
        '<div><span>Meta · ' +
        num(goal) +
        ' g</span><span>' +
        (675 * x < goal || 800 * y < goal
          ? 'Compare o peso útil'
          : a[1] === b[1]
            ? 'Mesmo custo'
            : (a[1] < b[1] ? 'A' : 'B') + ' custa ' + M(Math.abs(a[1] - b[1])) + ' a menos') +
        '</span></div></section>'
      )
    }
    if (n === 11) {
      const total = r ? 340 : 300,
        free = total - x
      return (
        '<section class="budgetX optionsX"><div><strong>Após a reserva</strong><b>' +
        M(free) +
        '</b></div><div>' +
        [200, 110]
          .map((v, i) =>
            btn(
              'set:1:' + (i ? 1 : 2),
              '<b>' +
                (i ? '2 × ' + M(110) : 'À vista') +
                '</b><span>Total ' +
                M(i ? 220 : 200) +
                '</span><small>' +
                (free >= v ? 'Sobram ' : 'Faltam ') +
                M(Math.abs(free - v)) +
                ' hoje</small>',
              (y === v ? 'active ' : '') + (free < v ? 'over' : ''),
              pr(y === v),
            ),
          )
          .join('') +
        '</div></section>'
      )
    }
    if (n === 41) {
      const rate = 100 * ((1 + x / 100) ** y - 1),
        ref = 100 * (1.056 ** (y / 12) - 1)
      return (
        '<section class="budgetX useful">' +
        proportion(rate, ref, 'Mensal acumulada', 'Anual equivalente', 0, pct).replaceAll(
          '<b style="left:0%"></b>',
          '',
        ) +
        '<div><span>Mesmo prazo · ' +
        y +
        (y === 1 ? ' mês' : ' meses') +
        '</span><span>Antes da TR</span></div></section>'
      )
    }
    if (n === 22 || (n === 37 && !carteira)) {
      const split = n === 37 && r,
        limit = 250
      const bar = (k, v) =>
        '<div><div><b>' +
        k +
        '</b><span>' +
        mil(v) +
        '</span></div><div class="lineV"><i style="width:' +
        (Math.min(v, limit) * 100) / Math.max(limit, v) +
        '%"></i><i style="width:' +
        (Math.max(0, v - limit) * 100) / Math.max(limit, v) +
        '%"></i><b style="left:' +
        Math.min(99.5, (100 * limit) / Math.max(limit, v)) +
        '%"></b></div></div>'
      return (
        '<section class="budgetX guarantee"><div><strong>Por grupo · R$ 250 mil</strong><b>' +
        (split ? '2 grupos' : '1 grupo') +
        '</b></div><div>' +
        (split ? bar('A', x) + bar('B', y) : bar('A + B', x + y)) +
        '</div></section>'
      )
    }
    return ''
  }
  const detail = labDetail(x, y, a, b)
  if (detail) return detail
  if (n === 1) {
    const ok =
        exchange !== null
          ? exchange === 3
          : x * 10 + y * 20 === (r ? 60 : 50) && (r ? x + y <= 4 : y > 0),
      status =
        exchange !== null
          ? exchange === 0
            ? 'Antes da troca'
            : exchange === 3
              ? 'Valor mantido'
              : M(10 * exchange) + ' em troca'
          : r
            ? x + y > 4
              ? 'Limite excedido'
              : x + y + ' de até 4 notas'
            : y
              ? 'Com nota de ' + M(20)
              : 'Inclua ' + M(20)
    return (
      '<div class="tradeZone cashDesk"><div class="soldGoods">' +
      [x, y]
        .map(
          (v, i) =>
            '<div><div class="goods">' +
            (v
              ? range(v)
                  .map(() =>
                    btn(
                      'inc:' + i + ':-1',
                      i ? '20' : '10',
                      'billAA b' + i,
                      title('Retirar nota de ' + M(i ? 20 : 10)),
                    ),
                  )
                  .join('')
              : '<span>Sem notas</span>') +
            '</div><b>' +
            v +
            ' × ' +
            M(i ? 20 : 10) +
            '</b></div>',
        )
        .join('') +
      '</div><div class="bookBuy ' +
      (ok ? 'can' : exchange === null && r && x + y > 4 ? 'limit' : '') +
      '">' +
      pic('wallet') +
      '<b>Meta · ' +
      M(r ? 60 : exchange === null ? 50 : 30) +
      '</b><small>' +
      status +
      '</small></div></div>'
    )
  }
  if (n === 8 || n === 48) {
    // Na 2ª rodada do jogo 48, a queda vem antes da alta.
    const antes = n === 48 && r
    return (
      '<div class="prices">' +
      [
        ['Início', a[2]],
        [antes ? 'Após a queda' : 'Após a alta', b[2]],
        antes
          ? ['Após a alta', M(b[1] * (1 + y / 100))]
          : ['Após a queda', M(b[1] * (1 - y / 100))],
      ]
        .map(
          ([k, v], i) =>
            (i ? ico('ArrowRight') : '') + '<div><span>' + k + '</span><b>' + v + '</b></div>',
        )
        .join('') +
      '</div>'
    )
  }
  if (n === 46)
    return (
      '<div class="deadlines"><div>' +
      range(11)
        .map(
          (k) =>
            '<i class="' + (x === k ? 'credit ' : '') + (y === k ? 'use' : '') + '">' + k + '</i>',
        )
        .join('') +
      '</div><b>Liberação · mês ' +
      x +
      '</b><strong>Uso · mês ' +
      y +
      '</strong></div>'
    )
  if (n === 6)
    return (
      '<div class="target"><div>' +
      pic('jar') +
      '<b>' +
      a[2] +
      ' de ' +
      b[2] +
      '</b><strong>' +
      pct((a[1] / b[1]) * 100) +
      '</strong></div>' +
      strip(a[1], b[1]) +
      '</div>'
    )
  return bars
}

export function mountSearch(d, active, done, { $, ico, games }) {
  const toolbar = document.createElement('div')
  toolbar.className = 'filterX'
  toolbar.innerHTML =
    '<label>' +
    ico('Search') +
    '<input type="search" id="filterTopic" aria-label="Buscar por tema, nome ou número" placeholder="Buscar tema ou número"></label><div role="group" aria-label="Filtrar percurso">' +
    ['Todas', 'Em andamento', 'Concluídas']
      .map(
        (t, j) =>
          '<button data-filter="' + j + '" aria-pressed="' + (j === 0) + '">' + t + '</button>',
      )
      .join('') +
    '</div><small aria-live="polite" id="matches"></small>'
  const list = d.querySelector('.trackList')
  list.before(toolbar)
  const clean = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  let filter = 0
  const words = games.map((g) =>
    clean([g.title, g.original, g.skill, ...g.words, g.rounds[2].q, g.rounds[1].q].join(' ')),
  )
  function update() {
    const q = clean($('filterTopic').value.trim()),
      num = /^\d+$/.test(q)
    let matches = 0
    for (const row of list.querySelectorAll('.trackRow')) {
      const id = +row.dataset.do.split(':')[1]
      const ok =
        (!filter || (filter === 1 ? active : done).includes(id)) &&
        (num
          ? id === +q
          : q
              .split(/\s+/)
              .every((t) =>
                t.length > 3
                  ? words[id - 1].includes(t)
                  : words[id - 1].split(/[^a-z0-9]+/).some((word) => word.startsWith(t)),
              ))
      row.hidden = !ok
      if (ok) matches++
    }
    for (const group of list.querySelectorAll('section')) {
      const total = group.querySelectorAll('.trackRow:not([hidden])').length
      group.hidden = !total
      const heading = group.querySelector('h3')
      heading.textContent = heading.textContent.split(' · ')[0] + ' · ' + total
    }
    toolbar.querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(+b.dataset.filter === filter))
    })
    $('matches').textContent = matches
      ? matches + (matches === 1 ? ' atividade' : ' atividades')
      : 'Nenhum resultado. Mude a busca ou o filtro.'
  }
  $('filterTopic').oninput = update
  $('filterTopic').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      list.querySelector('.trackRow:not([hidden])')?.click()
    }
  }
  for (const b of toolbar.querySelectorAll('button'))
    b.onclick = () => {
      filter = +b.dataset.filter
      update()
    }
  update()
}
