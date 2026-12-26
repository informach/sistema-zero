import { M } from './intermediario'

const num = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const range = (k) => Array.from({ length: k }, (_, i) => i)
export const investigationStyles = `#trail .groupStars{display:block;font:900 14px/1.2 var(--font-nunito,Nunito),sans-serif;letter-spacing:.2px;color:var(--dark);margin:6px auto 0}
@media(max-width:740px){#trail .groupStars{display:inline;margin-left:12px}}
@media(max-width:900px) and (min-width:621px){#trail .groupStars{font-size:13px}}
@media(min-width:621px) and (max-width:800px) and (min-height:960px){#trail section .groupStars{margin:0;white-space:nowrap}}
#adjust{max-width:none;min-width:0}
.legend,.spanTime{display:flex;align-items:center;justify-content:space-between;gap:4px}
.legend b:first-child{color:#5934b6}.legend b:last-child{color:#00644f}
.chart{width:100%;height:clamp(70px,12vh,124px);background:#fff;border-radius:13px}
.squares{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}
.squares i,.spanTime i{font-style:normal;background:white;padding:7px 3px;border-radius:8px;border:2px solid var(--edge)}
.squares i{height:22px}.squares .done{background:#27c3ac;border-color:#086854}
.squares.ref .done:nth-child(n+11){background:#ffba56;border-color:#be6300}
.spanTime i{flex:1;text-align:center}.spanTime .off{background:#ffcf89;color:#703100}.spanTime .on{outline:3px solid var(--dark);color:var(--dark)}
.contrastLab .legend{font-size:.89em}.contrastLab .legend+span{font-size:.9em}
#inside:has(.chart) .side{gap:10px}.contrastLab:has(.chart){gap:4px}
#play .receipts strong{font-variant-numeric:tabular-nums}
@media(max-width:740px){#play article:has(.contrastLab){height:auto}#play .chart{height:78px}.spanTime i{font-size:14px}}
.forecast,.testSummary{display:grid;gap:7px;color:var(--dark);background:var(--paper);padding:10px 12px;border-radius:15px;border:1px solid var(--edge);line-height:1.22}
.forecast .move{display:flex;gap:9px;justify-content:flex-start;flex-wrap:wrap}
#library .forecast button{min-width:82px;min-height:43px;padding:6px 15px;font-size:16px}
#library .forecast button[aria-pressed=true]{background:var(--dark);color:white}
#play .testSummary{display:block;font-size:clamp(15px,1.24vw,18px)}
#play button.predict{font-size:clamp(15px,1.22vw,19px);padding:8px 14px;min-height:44px;align-self:center}
#play button.predict svg{height:20px;width:20px}
@media(min-width:741px) and (max-width:900px){
 #inside:has(.chart) .side{gap:7px}
 #play .chart{height:66px;min-height:0}
 #play .contrastLab:has(.chart){gap:1px;padding:5px}
 #play .contrastLab .legend+span{font-size:13px}
 #inside:has(.chart) .side h2{font-size:20px}
 #inside:has(.chart) .first{font-size:15px;padding:6px}
}
@media(max-width:740px){
 #play .offerline{flex-wrap:wrap;gap:8px;padding:10px 5px}
 #play .offerline button{flex:1 1 90px;font-size:14px;min-width:0;padding:5px}
 #play .offerline .pic{width:28px;height:28px}
 #play .offerline button:nth-child(3){flex-basis:100%}
 #play .swapline .goods{min-width:0;padding:5px 2px}
 #play .swapline{gap:4px}
 #play .spanTime i{font-size:12px}
}

.monthly{width:100%;border-collapse:collapse;margin:16px 0;text-align:right;font-variant-numeric:tabular-nums;font-size:clamp(14px,1.2vw,17px);line-height:1.32}
.monthly th,.monthly td{padding:7px 8px;border-bottom:1px solid var(--edge)}
.monthly th:first-child{text-align:center}
.monthly tr:nth-child(even){background:var(--paper)}
.monthly [aria-current]{background:var(--berry)!important;color:white}
.monthly caption{font-size:15px;margin-bottom:9px;text-align:left}
#library:has(.monthly tbody tr:nth-child(9)){padding-block:16px}
#library .monthly:has(tbody tr:nth-child(9)){margin:6px 0 10px}
#library .monthly:has(tbody tr:nth-child(9)) :is(th,td){padding-block:3px}
#library:has(.monthly tbody tr:nth-child(9)) .notepad{padding-block:8px}
#library:has(.monthly tbody tr:nth-child(9)) button{margin-top:12px}
#library .cresce{display:grid;gap:12px}
#library .cresce .monthly{margin:0}
@media (min-width:900px){#library:has(.cresce){width:min(94%,920px)}#library .cresce{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:start}}
#library .wordActions.single{display:flex;justify-content:center}
#library .keepTwo{font-size:14px;display:block;margin:10px 0;color:#334367}
#library .notepad{line-height:1.37}
#play .monthKey{font-size:clamp(15px,1.2vw,18px);padding:7px 13px;min-height:43px}
#play .meterTitle .monthKey{margin-left:auto}
#play .meterTitle:has(.monthKey){width:100%;padding-inline:4px;gap:12px}
#play .contrastLab .legend,#library .contrastLab .legend{display:flex;gap:4px;align-items:center;justify-content:space-between;font-size:clamp(14px,1.06vw,18px);flex-wrap:wrap}
#play .contrastLab .legend b:only-child{color:#50309f}
#play .chart,#library .chart{margin:auto;height:clamp(96px,14.5vh,150px);font:800 13px var(--font-nunito,Nunito),sans-serif;max-width:100%}
#library .chart{height:150px}
#play .resultFile{background:var(--paper);border-color:var(--edge);font-size:clamp(17px,1.48vw,22px)}
#play .resultFile div{border-color:var(--edge);color:var(--dark)}
#play .resultFile b{color:#006345}
#play .resultFile p{font-weight:750}
#play .revisit{outline:3px dashed #b13b00;outline-offset:1px}
#play .meterTitle .pic{flex-shrink:0}
@media (max-width:850px) or (max-height:720px){
 #play .chart{height:98px} #play .resultFile{padding:12px;font-size:16px}
 #play .meterTitle:has(.monthKey){padding:0;gap:6px}
 #play .meterTitle .monthKey{font-size:14px;padding:5px 8px}
}
@media (max-width:740px){
 #play .chart{height:auto;min-height:98px}
 #play .monthKey{align-self:center}
 .monthly td,.monthly th{padding:6px 2px;font-size:clamp(11px,3.45vw,15px)}
 .monthly td{white-space:nowrap}
 #library .wordActions.single button{max-width:none}
}
@media (max-width:365px){#play .meterTitle:has(.monthKey) img{display:none}.monthly{letter-spacing:-.25px}}
#play .reading{font-variant-numeric:tabular-nums;text-wrap:balance}
@media(min-width:741px) and (max-height:735px){
 #play .swapline{padding:9px 7px;gap:3%}
 #play .swapline .person img{height:68px;width:62px}
 #play .swapline .goods img{width:52px;height:52px}
 #play .swapline .goods{padding:6px 3px}
 #play .swap .awning{height:27px}
 #play .offerline{padding:11px 9px;gap:8px}
 #play .offerline button{padding:5px;gap:4px;font-size:clamp(15px,1.42vw,18px)}
 #play .offerline button img{width:32px;height:32px}
 #play .pocket{min-height:40px}
 #play .pocket>img{height:40px;width:40px}
 #play #work{gap:8px}
 #play .offers2 .boxy{padding:5px;gap:2px}
 #play .offers2 .boxy .pic{width:38px;height:38px}
 #play .pairlist>div{padding:5px;gap:3px}
 #play .side{gap:8px}
 #play .side h2{font-size:clamp(18px,1.7vw,21px)}
 #play article{padding:9px 16px}
 #play{gap:6px;padding-block:6px 14px}
 #play .sumline{padding:6px}
 #play .side .choices button{padding:7px 10px}
}
@media(min-width:741px) and (max-height:610px){
 #play .bottom{position:sticky;bottom:0;z-index:12;background:var(--ground);padding:6px}
}
@media(max-width:740px){
 #play .reading{font-size:15px;line-height:1.22}
 #play .meterTitle{padding:0}
 #play .instrument{gap:5px;padding:10px}
 #play #inside:has(.chart) .side{gap:5px}
 #play .contrastLab:has(.chart){padding:5px}
 #play .meterTitle:has(.monthKey) img{width:42px;height:42px}
 #play .chart{height:95px;min-height:88px}
}`
export function investigationModel(m) {
  const v = m.visual
  m.investigating = true
  switch (m.kind) {
    case 'trade':
      m.calc = ([x, y]) =>
        'Na carteira · ' + M(v.start + (x === 2 ? v.sale - 1 : x * v.sale) - v.p * y)
      break
    case 'basket':
      m.calc = (s) =>
        'Total A · ' + M(v.arr.reduce((t, [p], i) => t + s[i] * p, 0)) + '    •    B · ' + M(v.b)
      break
    case 'test':
      if (v.series) v.series = { ...v.series, rates: (x) => v.series.points[x] }
      break
    case 'growth': {
      const prior = m.calc
      m.calc = (s) => (s[0] < 0 ? 'Que valor vai render?' : prior(s))
      break
    }
    case 'weeks':
      m.calc = ([x]) =>
        v.b + x * v.d < v.a
          ? 'Faltam ' + M(v.a - v.b - x * v.d)
          : 'Meta atingida · sobra ' + M(v.b + x * v.d - v.a)
      break
    case 'time':
      m.calc = (s) =>
        s[0] + s[1] === 1 ? '1 plano selecionado' : s[0] + s[1] + ' planos selecionados'
      break
    case 'bill':
      m.calc = ([x]) =>
        x < v.a ? 'Já somou ' + M(v.c + x * v.b) : 'Diferença · ' + M(v.c + x * v.b - v.p)
      break
    case 'result': {
      const prev = m.calc
      m.calc = (s) => (s[0] !== 3 ? 'Abra os dois preços de venda.' : prev(s))
      break
    }
  }
  return m
}
export function investigationSpeech(m, s) {
  const v = m.visual
  switch (m.kind) {
    case 'trade':
    case 'basket':
    case 'ledger':
    case 'fraction':
    case 'growth':
      return [...m.speech.slice(0, -1), m.calc(s)]
    case 'test':
      return [v.label, v.show(s[0]), v.rule, v.detail(s[0]), m.calc(s)]
    case 'result':
      return [
        m.calc(s),
        ...(s[0] & 1 ? ['Venda no final A por ' + M(v.low) + '.'] : []),
        ...(s[0] & 2 ? ['Venda no final B por ' + M(v.high) + '.'] : []),
      ]
    case 'discount':
      return [m.calc(s), ...(s[0] ? ['Escolha a base do desconto.', M(v.a), M(v.b)] : [])]
    case 'weeks':
      return [M(v.b + s[0] * v.d) + ' no cofrinho.', m.calc(s)]
    case 'bill':
      return [m.calc(s)]
    default:
      return null
  }
}
export function investigationLab(n, r, x, v, strip) {
  const wrap = (html) => '<div class="contrastLab">' + html + '</div>'
  if (v.series) {
    const { rates, names, base, curve } = v.series
    if (curve) {
      const points = range(v.hi + 1).map((k) => rates(k).map((d) => (d / base - 1) * 100))
      const isGap = n === 42 && !v.both
      const val = (i, j) => (isGap ? rates(i)[0] - rates(i)[1] : points[i][j])
      const max = isGap ? 4 : 10
      const xx = (i) => 43 + (263 * i) / v.hi,
        yy = (i, j) => 90 - (77 * val(i, j)) / max
      const ink = ['#5627b4', '#027555']
      const traces = isGap
        ? range(x + 1)
            .map(
              (i) =>
                '<rect x="' +
                (xx(i) - 8) +
                '" y="' +
                yy(i, 0) +
                '" width="16" height="' +
                (90 - yy(i, 0)) +
                '" rx="3" fill="' +
                (i === x ? '#5523b0' : '#a187df') +
                '"/>',
            )
            .join('')
        : ink
            .map(
              (c, j) =>
                '<polyline points="' +
                range(x + 1)
                  .map((k) => [xx(k), yy(k, j)].join(','))
                  .join(' ') +
                '" fill="none" stroke="' +
                c +
                '" stroke-width="3" ' +
                (j ? 'stroke-dasharray="6 4"' : '') +
                '/>' +
                range(x + 1)
                  .map(
                    (k) =>
                      '<circle cx="' +
                      xx(k) +
                      '" cy="' +
                      yy(k, j) +
                      '" r="' +
                      (k === x ? 5 : 2.5) +
                      '" fill="' +
                      c +
                      '"/>',
                  )
                  .join(''),
            )
            .join('')
      const guides = [0, 0.5, 1]
        .map(
          (f) =>
            '<text x="28" y="' +
            (94 - f * 77) +
            '" text-anchor="end" fill="#443c5f">' +
            (isGap ? 'R$ ' + max * f : max * f + '%') +
            '</text><path d="M35 ' +
            (90 - f * 77) +
            'H317" stroke="#d6d0e6"/>',
        )
        .join('')
      const legend = isGap
        ? '<b>Quanto os compostos rendem a mais</b>'
        : '<b>● ' +
          names[0] +
          ' · ' +
          num(val(x, 0)) +
          '%</b><b>┄ ' +
          names[1] +
          ' · ' +
          num(val(x, 1)) +
          '%</b>'
      return wrap(
        '<div class="legend">' +
          legend +
          '</div><svg class="chart" role="img" aria-label="Mês ' +
          x +
          ' · ' +
          (isGap
            ? 'Diferença de ' + M(val(x, 0))
            : names[0] + ' ' + num(val(x, 0)) + '% e ' + names[1] + ' ' + num(val(x, 1)) + '%') +
          '" viewBox="0 0 324 117">' +
          guides +
          '<path d="M' +
          xx(x) +
          ' 12V93" stroke="#645292" stroke-dasharray="3 4"/>' +
          traces +
          '<circle cx="' +
          xx(x) +
          '" cy="' +
          yy(x, 0) +
          '" r="4" fill="#5523b0"/>' +
          range(10)
            .map(
              (k) =>
                '<text x="' +
                xx(k) +
                '" y="111" text-anchor="middle" fill="' +
                (k === x ? '#5015ae' : '#514768') +
                '">' +
                k +
                '</text>',
            )
            .join('') +
          '<text x="0" y="111" fill="#514768">Mês</text></svg>',
      )
    }
    return wrap(
      rates(x)
        .map(
          (a, i) =>
            '<span>' + names[i] + ' · ' + M(a) + '</span>' + strip(a, n === 12 ? 115 : 1300),
        )
        .join(''),
    )
  }
  if (n === 45)
    return wrap(
      '<b>Meta · ' +
        num(v.meta) +
        ' g úteis</b>' +
        strip(x * v.util, v.meta) +
        '<span>' +
        num(Math.abs(x * v.util - v.meta)) +
        ' g ' +
        (x * v.util >= v.meta ? 'de sobra' : 'a completar') +
        '</span>',
    )
  if (n === 40)
    return wrap(
      '<b>Faixa de cobertura</b>' +
        strip(180 + x * 10, 250) +
        '<span>' +
        M(Math.min(250, 180 + 10 * x)) +
        ' mil dentro do teto</span>',
    )
  if (n === 41)
    return wrap(
      '<b>Meta · R$ 1.200</b>' +
        strip(200 + 200 * x, 1200) +
        '<span>' +
        (x >= 5 ? 'Sobra · ' : 'Falta · ') +
        M(Math.abs(1000 - 200 * x)) +
        '</span>',
    )
  if (n === 32)
    return wrap(
      '<b>Janela do pedido</b><div class="spanTime">' +
        range(6)
          .map(
            (i) =>
              '<i class="' +
              (i === 2 ? 'off ' : '') +
              (Math.floor(x / 2) === i ? 'on' : '') +
              '">' +
              ((i + 22) % 24) +
              'h</i>',
          )
          .join('') +
        '</div><small>Em laranja · pausa</small>',
    )
  if (n === 20 || n === 31)
    return wrap(
      '<b>Renda mensal</b><div class="squares">' +
        range(v.hi)
          .map((i) => '<i class="' + (i < x ? 'done' : '') + '"></i>')
          .join('') +
        '</div><small>Cada bloco representa 12 pagamentos.</small>',
    )
  if (n === 18 || n === 39)
    return wrap(
      '<b>Uma referência = 10 blocos</b><div class="squares ref">' +
        range(12)
          .map((i) => '<i class="' + (i < x ? 'done' : '') + '"></i>')
          .join('') +
        '</div><span>' +
        x +
        ' de 10 partes</span>',
    )
  return ''
}

export function timelineTable({ n, r, S, $, btn, visual }) {
  const compound = n === 42,
    base = compound ? 1000 : 100
  const a = compound ? 'Compostos' : 'Saldo',
    b = compound ? 'Simples' : 'Cesta'
  const rows = range(10)
    .map((k) => {
      const left = base * 1.01 ** k,
        right = compound ? base + 10 * k : base * 1.005 ** k
      return (
        '<tr ' +
        (k === (r === 2 ? 6 : S[0]) ? 'aria-current="true"' : '') +
        '><th scope="row">' +
        k +
        '</th><td>' +
        M(left) +
        '</td><td>' +
        M(right) +
        '</td><td>' +
        (compound ? M(left - right) : num((left / right - 1) * 100) + '%') +
        '</td></tr>'
      )
    })
    .join('')
  const title = compound ? 'Como o saldo cresce?' : 'Quantas cestas dá para comprar?'
  const note = compound
    ? 'No simples, some R$ 10 por mês. No composto, multiplique o último saldo por 1,01.'
    : 'A cada mês, multiplique o saldo por 1,01 e o preço da cesta por 1,005. Divida o saldo pelo preço da cesta para descobrir quanto pode comprar.'
  $('library').setAttribute('aria-label', title)
  $('library').innerHTML =
    '<h2 tabindex="-1" autofocus>' +
    title +
    '</h2><p>' +
    note +
    '</p>' +
    // Com a tela deitada, o gráfico e a observação ficam ao lado da tabela: tudo cabe sem rolar.
    (compound
      ? '<div class="cresce"><div>' +
        investigationLab(42, 1, 9, { ...visual, both: true }) +
        '<div class="notepad">No mês 2, só os compostos rendem sobre os R$ 10 de juros do primeiro mês. Isso explica os dez centavos de diferença.</div></div>'
      : '') +
    '<table class="monthly"><caption>Valores arredondados só para exibição</caption><thead><tr><th>Mês</th><th>' +
    a +
    '</th><th>' +
    b +
    '</th><th>' +
    (compound ? 'Diferença' : 'Ganho real') +
    '</th></tr></thead><tbody>' +
    rows +
    '</tbody></table>' +
    (compound
      ? '</div>'
      : '<div class="notepad">No mês 1, R$ 101 ÷ R$ 100,50 dá cerca de 1,005 cesta. O ganho real foi de aproximadamente 0,50%.</div>') +
    '<div class="wordActions single">' +
    btn('close', 'Voltar à atividade', 'primary') +
    '</div>'
  $('library').showModal()
  $('library').scrollTop = 0
}
export function detailNotes(S, m, detail) {
  const v = m.visual
  if (m.kind === 'fraction')
    return (
      S.map((x, i) => (x ? ['Pipa', 'Bola', 'Carro', 'Bicicleta'][i] : ''))
        .filter(Boolean)
        .join(' + ') +
      (S.some(Boolean) ? ' · ' : '') +
      m.calc(S)
    )
  if (m.kind === 'weeks')
    return (
      S[0] +
      (v.unit !== 'meses' ? ' sem.' : S[0] === 1 ? ' mês' : ' meses') +
      ' · ' +
      M(v.b + S[0] * v.d) +
      ' guardados · ' +
      m.calc(S)
    )
  if (m.kind === 'bill')
    return (
      S[0] + (S[0] === 1 ? ' parcela' : ' parcelas') + ' · ' + M(v.c + S[0] * v.b) + ' no total.'
    )
  if (m.kind === 'inspect' && S[1] < 0)
    return (
      (v.items
        .filter((row, i) => S[0] & (1 << i))
        .map((row) => row[1])
        .join(' + ') || 'Nenhuma pista aberta') + ' · Sem resposta'
    )
  if (m.kind === 'basket')
    return (
      (v.arr
        .filter((t, i) => S[i])
        .map((t) => t[1])
        .join(' + ') || 'Sem custos marcados') +
      ' · ' +
      detail(S, m)
    )
  if (m.kind === 'result')
    return (
      (S[0] & 1 ? 'A · ' + M(v.low) + ' ' : '') +
      (S[0] & 2 ? 'B · ' + M(v.high) + ' ' : '') +
      '→ Minha conta de A · ' +
      M(S[1])
    )
  if (m.kind === 'growth' && S[0] >= 0)
    return (
      detail(S, m) +
      ' · Testei ' +
      v.opts
        .filter((t, i) => S[1] & (1 << i))
        .map(M)
        .join(', ')
    )
}
export function drift(old, recent, tip, m, n) {
  const v = m.visual
  if (m.kind === 'fraction') {
    const delta = recent.reduce((k, x, i) => k + x - old[i], 0) * v.t
    return !delta
      ? 'Partes diferentes, mesma quantidade. Cada parte contém ' + v.t + ' figurinhas.'
      : (delta > 0 ? 'Entraram ' : 'Saíram ') + Math.abs(delta) + ' figurinhas da seleção.'
  }
  if (m.kind === 'bill')
    return (
      'Cada parcela muda o total em ' + M(v.b) + '. O preço à vista continua em ' + M(v.p) + '.'
    )
  if (m.kind === 'trade')
    return (
      'Dinheiro disponível depois de cada teste · ' +
      m.calc(old).split(' · ').pop() +
      ' → ' +
      m.calc(recent).split(' · ').pop() +
      '.'
    )
  if (m.kind === 'growth') return 'A taxa é a mesma. Compare os valores que você usou como base.'
  if (m.kind === 'compare' || m.kind === 'pair' || m.kind === 'link' || m.kind === 'review') {
    const changed = recent.map((z, i) => (z === old[i] ? '' : String(i + 1))).filter(Boolean)
    return (
      (changed.length === 1 ? 'Mudança na posição ' : 'Mudanças nas posições ') +
      changed.join(' e ') +
      '. O que fez você trocar de ideia?'
    )
  }
  if (m.kind === 'test' && n === 42)
    return (
      'Diferença entre os saldos · ' +
      [old, recent]
        .map(([x]) => {
          const [a, b] = v.series.rates(x)
          return M(a - b)
        })
        .join(' → ') +
      '.'
    )
  if (m.kind === 'result')
    return 'O dividendo continuou em ' + M(v.div) + '. Quanto você recuperou com a venda A?'
  return tip
}
export function flightOfTrade(a, i, j, m, root) {
  if (m.kind !== 'trade' || a !== 'set' || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const start = i
    ? root.querySelector(j ? '#othergoods img' : '#mygoods img')
    : root.querySelector(j ? '#mygoods img' : '.offerline button.sold img')
  return start?.getBoundingClientRect()
}
export function tradeAfter(start, i, j, root, ART) {
  if (!start) return
  const dest = i
    ? root.querySelector(j ? '#mygoods img' : '#othergoods img')
    : root.querySelector(j ? '.offerline button.sold img' : '#mygoods img')
  if (!dest) return
  const end = dest.getBoundingClientRect()
  const coin = document.createElement('img')
  coin.className = 'flight'
  coin.src = ART[i ? 'ball' : 'kite']
  coin.alt = ''
  coin.style.cssText =
    'position:fixed;pointer-events:none;z-index:140;left:' +
    start.left +
    'px;top:' +
    start.top +
    'px;width:' +
    start.width +
    'px;height:' +
    start.height +
    'px'
  root.append(coin)
  const dx = end.left - start.left + (end.width - start.width) / 2,
    dy = end.top - start.top + (end.height - start.height) / 2
  if (i || !j)
    dest.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 440, fill: 'backwards' })
  const fly = coin.animate(
    [
      { transform: 'none' },
      { transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 - 26) + 'px) scale(1.1)' },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + end.width / start.width + ')' },
    ],
    { duration: 530, easing: 'ease-in-out' },
  )
  fly.oncancel = fly.onfinish = () => coin.remove()
}
