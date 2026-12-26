import { intermediateBoard, intermediateModel, M, taxas } from './intermediario'

export const advancedStyles = `.meters .boxy{gap:9px;justify-content:center;min-width:0}.meters .boxy>.pic{width:clamp(50px,6vw,85px);height:clamp(50px,6vw,85px)}.meters .boxy>strong{font-size:clamp(15px,1.5vw,21px)}.moneyrack,.meterBlocks{width:100%;display:flex;justify-content:center;gap:4px;flex-wrap:wrap;align-content:center;min-height:72px}.billnote{border:2px dashed #afbfdf;background:#f7faff;border-radius:6px;width:22%;max-width:58px;height:34px;font-style:normal;display:grid;place-items:center;font-weight:1000}.exists{background:#e2dcff;color:#432397;border:2px solid #664dd1;box-shadow:inset 0 0 0 3px #eeeaff,0 2px #ac99ee}.exists.note1{background:#ffe0cc;color:#953a11;border-color:#e87034;box-shadow:inset 0 0 0 3px #fff2da,0 2px #f39656}.meterBlocks i{display:grid;place-items:center;min-width:16%;border:2px solid #bac8e4;background:white;border-radius:8px;font-style:normal;min-height:31px;font-weight:900}.meterBlocks i.picked{background:#a4efcf;border-color:#008852;color:#004830}.exchange{width:100%;display:flex;align-items:center;gap:16px;padding:12px;background:#f0f6ff;border:2px solid var(--edge,#bfd2f7);border-radius:18px}.exchange .pic,.evidenceFile .pic{width:58px;height:58px}.exchange div{flex:1;display:grid;gap:5px}.report,.evidenceFile{width:100%;display:grid;gap:12px}.report button,.evidenceFile b,.evidenceFile div{display:flex;align-items:center;text-align:left;gap:14px}.report button{width:100%;min-height:72px;border-radius:18px;padding:13px;font-weight:800;font-size:clamp(16px,1.4vw,21px);line-height:1.25;justify-content:flex-start}.report i{font-style:normal;display:grid;place-items:center;border-radius:12px;background:#e4edff;color:#164abd;width:40px;height:40px;flex-shrink:0}.report .active i{color:white;background:#00754a}.evidenceFile{background:#f2f7ff;border:2px solid #bbcfff;padding:18px;border-radius:22px;text-align:left}.evidenceFile b{color:#005d3e}.evidenceFile svg{width:22px;flex-shrink:0}.evidenceFile p{margin:0;line-height:1.32}.evidenceFile div{border-bottom:2px dashed #b7c9fc;padding-bottom:10px}
@media(max-width:740px),(max-height:680px){.report button{min-height:48px;font-size:15px;padding:8px}.report i{width:28px;height:28px}.evidenceFile,.report{font-size:15px;gap:7px}.exchange .pic,.evidenceFile .pic{width:40px;height:40px}.meters .boxy{gap:6px;padding:8px}.meters .stepper{gap:4px}.moneyrack,.meterBlocks{gap:2px;min-height:52px}.billnote,.meterBlocks i{font-size:14px;min-height:22px;height:24px}.meters .boxy>.pic{height:42px;width:42px}.exchange{padding:6px}}
.pairlist{display:grid;gap:10px;width:100%}.pairlist>div{background:#f2f6ff;border:2px solid #cfddff;border-radius:16px;padding:9px;display:grid;gap:6px;text-align:center}.offers2 .boxy .pic{width:clamp(38px,5vw,68px);height:clamp(38px,5vw,68px)}.offers2 .boxy{padding:10px;gap:4px}.pairlist button{flex:1;min-height:44px}.pairlist .move{width:100%;flex-wrap:nowrap}.pairlist .move button{white-space:normal;padding:6px;font-size:clamp(14px,1.35vw,18px)}.pairlist>div>strong,.offers2 span{font-size:clamp(15px,1.3vw,18px)}
@media (max-height:790px) and (min-width:741px){.pairlist{gap:6px}.pairlist>div{padding:6px;gap:4px}.offers2 .boxy .pic{width:44px;height:44px}}
.summaries .boxy{min-width:0;padding:12px;gap:7px}.summaries .boxy>.pic,.recap .pic{height:clamp(46px,5vw,66px);width:clamp(46px,5vw,66px)}.summaries small{font-weight:900;font-size:clamp(14px,1.3vw,19px);line-height:1.22}.summaries .boxy>strong{line-height:1.14}.equation{width:100%;background:#edf3ff;color:#103986;font-weight:1000;padding:8px;border-radius:12px}.equation .fill{margin-top:5px}.optionRack{display:grid;gap:7px;width:100%}.optionRack button{width:100%;min-height:44px;font-size:clamp(16px,1.44vw,21px);padding:4px 6px}.recap{width:100%;background:#f1fff8;border:2px solid #94deba;border-radius:20px;display:grid;padding:16px;gap:8px;text-align:left;font-size:clamp(16px,1.44vw,21px);line-height:1.32}.recap div{display:flex;align-items:center;gap:10px;color:#006a45}.recap p{margin:0}.recap div:nth-of-type(2){border-top:2px dashed #9ad7b5;padding-top:9px}
@media(max-height:800px),(max-width:740px){.summaries .boxy{padding:8px;gap:5px}.summaries .boxy>.pic,.recap .pic{height:40px;width:40px}.equation{padding:5px}.optionRack button{min-height:44px}.optionRack{gap:6px}.summaries .boxy>strong{font-size:17px}.recap{padding:12px;gap:6px}}
@media(max-width:620px){
#trail .mapTop{display:grid;grid-template-columns:44px minmax(0,1fr) max-content 44px;gap:8px;align-items:center}
#trail .mapTop>.exitMap{height:44px;width:44px;padding:0}
#trail .mapTop>.exitMap+div{width:auto;min-width:0;margin:0}
#trail .mapTop strong{font-size:12px;line-height:1.2;white-space:normal;display:block}
#trail .mapTop h1{font-size:clamp(17px,5.5vw,22px);line-height:1.08;margin-top:3px}
#trail .mapTop .mapAudio{height:44px;min-height:44px;width:44px;padding:0}
#trail .mapTop .score{padding:4px 8px;margin:0;white-space:nowrap;min-height:44px}
#trail #goMap{grid-column:1/-1;grid-row:2;width:100%;max-width:none;min-width:0;gap:10px}
#trail #goMap b{white-space:normal;font-size:15px}
#trail .tabs{display:grid;grid-template-columns:42fr 58fr;gap:7px;align-items:stretch}
#trail .tabs button{min-width:0;width:100%;padding:6px 2px;min-height:44px;line-height:1.1;gap:5px;font-size:clamp(13px,3.8vw,16px);white-space:nowrap}
#trail .tabs small{padding:5px 4px;white-space:nowrap;font-size:12px}
}
@media(max-width:365px){#trail .tabs button{flex-direction:column;font-size:14px;gap:3px}#trail .tabs small{font-size:11px;padding:1px 5px}#trail .mapTop .score{font-size:12px}}
`

// A mesa mostra o efeito da tentativa. A validação e as explicações ficam no servidor.
export function advancedModel(scene, n, r) {
  const m = intermediateModel(scene),
    v = m.visual
  switch (m.kind) {
    case 'measure': {
      const { units } = v
      const target = r ? 35 : 20
      m.calc =
        n === 1
          ? ([a, b]) =>
              M(5 * a + 10 * b) +
              ' de ' +
              M(target) +
              ' · ' +
              (a + b) +
              (a + b === 1 ? ' nota' : ' notas')
          : ([x, y]) =>
              n === 7
                ? x * units[0] + ' e ' + y * units[1] + ' peças'
                : n === 14
                  ? x + ' × ' + M(y) + ' = ' + M(x * y)
                  : n === 28
                    ? (x + y) * 10 + '% da referência · ' + (x + y) * units[0] + ' pontos'
                    : x + y + ' blocos · ' + (x + y > 10 ? '1 acima do teto' : 'teto de 10')
      break
    }
    case 'pair': {
      const { cards } = v
      m.calc = (s) =>
        s.every((x) => x < 0)
          ? 'Escolha uma opção por linha.'
          : n === 3
            ? s.map((x, i) => (x < 0 ? '…' : M(x ? 34 : 10 * (3 + i)))).join('  •  ')
            : s.map((x, i) => (x < 0 ? '…' : cards[x][1])).join('  •  ')
      break
    }
    case 'compare': {
      const { rows } = v
      const unit = { 7: 'peças', 12: 'fichas', 28: 'pontos', 35: 'blocos', 41: 'frutas' }[n]
      const show = (t) =>
        t === null ? '?' : unit ? t + ' ' + (t === 1 ? unit.slice(0, -1) : unit) : M(t)
      const values = (s) => s.map((p, i) => (p < 0 ? null : rows[i][3][p]))
      const calc = (s) => {
        const [a, b] = values(s)
        if (a === null || b === null)
          return a === null && b === null
            ? 'Escolha um valor em cada quadro.'
            : a === null
              ? 'Complete o primeiro quadro.'
              : 'Complete o segundo quadro.'
        if (n === 11) return 'Sem pagar · ' + show(a) + '    Juros · ' + show(b)
        if ([4, 28, 31].includes(n)) return 'Soma · ' + show(a + b)
        if (n === 35) return 'Total menos excesso · ' + (a - b) + ' blocos'
        return a === b ? 'Valores iguais · ' + show(a) : 'Diferença · ' + show(Math.abs(a - b))
      }

      v.values = values
      v.show = show
      m.calc = calc
      break
    }
    case 'review': {
      const total = (s) => s.filter(Boolean).length
      m.calc = (s) =>
        total(s) === 2
          ? 'Duas frases no relatório'
          : total(s) === 1
            ? 'Uma frase no relatório'
            : total(s) === 3
              ? 'Retire uma frase.'
              : 'Seu relatório está vazio.'
      break
    }
    case 'ledger': {
      const sum = (s) => s.reduce((a, t, i) => a + t * v.arr[i][0], 0)
      m.calc = (s) => (sum(s) < 0 ? 'Faltam ' + M(-sum(s)) : 'Total · ' + M(sum(s)))
      break
    }
    case 'discount':
      if (v.reverse)
        m.calc = ([x, y]) =>
          x
            ? y < 0
              ? 'Novo preço · ' + M(v.b)
              : M(v.b) +
                ' + ' +
                M(((y ? v.b : v.a) * taxas(v)[1]) / 100) +
                ' = ' +
                M(v.b + ((y ? v.b : v.a) * taxas(v)[1]) / 100)
            : 'Preço inicial · ' + M(v.a)
      break
    case 'shop':
      if (r === 2) m.calc = ([x, y]) => 'A · ' + M(v.cost(0, x)) + '    B · ' + M(v.cost(1, y))
      break
    case 'time':
      if (r === 2)
        m.calc = ([x, y]) =>
          y ? 'B · depois do limite' : x ? 'A · antes do limite' : 'Nenhum plano marcado'
      break
    case 'split':
      if (r === 1)
        m.calc = ([x, y]) =>
          'Lanche · ' + x + '     Viagem · ' + y + '     Livre · ' + (v.total - x - y)
      if (r === 2) m.calc = ([x, y]) => v.total + ' − ' + x + ' − ' + y + ' = ' + (v.total - x - y)
      break
  }
  return m
}
export function advancedBoard(options) {
  const { m, n, r, S, btn, ico, pic, bg, pr, range, title, steps, panel, strip } = options
  const v = m.visual
  let h = '',
    sub = m.calc ? m.calc(S) : '',
    c = ''
  const set = (i, v, l) => btn('set:' + i + ':' + v, l, bg(S[i] === v), pr(S[i] === v))
  switch (m.kind) {
    case 'compare': {
      const vals = v.values(S),
        max = Math.max(...v.rows.flatMap((t) => t[3]))
      h =
        '<div class="duo summaries">' +
        v.rows
          .map(
            ([t, k, rule, opts], i) =>
              '<div class="boxy">' +
              pic(k) +
              '<strong>' +
              t +
              '</strong><small>' +
              rule +
              '</small><div class="equation">' +
              v.show(vals[i]) +
              strip(vals[i] || 0, max) +
              '</div><div class="optionRack">' +
              opts
                .map((value, j) =>
                  btn(
                    'set:' + i + ':' + j,
                    v.show(value),
                    bg(S[i] === j),
                    pr(S[i] === j) + title(t + ' · ' + v.show(value)),
                  ),
                )
                .join('') +
              '</div></div>',
          )
          .join('') +
        '</div>'
      break
    }

    case 'pair': {
      h =
        '<div class="duo offers2">' +
        v.cards.map(([art, t, label]) => panel(art, t, '<span>' + label + '</span>')).join('') +
        '</div><div class="pairlist">' +
        v.rows
          .map(
            (text, i) =>
              '<div><strong>' +
              text +
              '</strong><div class="move">' +
              v.cards.map(([, t], j) => set(i, j, t)).join('') +
              '</div></div>',
          )
          .join('') +
        '</div>'
      break
    }

    case 'measure': {
      h =
        '<div class="duo meters">' +
        v.labels
          .map((label, i) => {
            const a = S[i],
              amt = a * v.units[i],
              max = v.limits[i]
            const badge =
              n === 1
                ? M(amt)
                : n === 7
                  ? a + '/4 · ' + amt + ' peças'
                  : n === 14
                    ? i
                      ? M(a)
                      : a + ' pães'
                    : n === 28
                      ? a * 10 + '% · ' + amt + ' pt'
                      : a + ' de ' + max
            const bills =
              n === 1
                ? '<div class="moneyrack">' +
                  range(max)
                    .map(
                      (k) =>
                        '<i class="billnote note' +
                        i +
                        (k < a ? ' exists' : '') +
                        '">' +
                        (k < a ? v.units[i] : '') +
                        '</i>',
                    )
                    .join('') +
                  '</div>'
                : '<div class="meterBlocks">' +
                  range(max)
                    .map(
                      (k) =>
                        '<i class="' +
                        (k < a ? 'picked' : '') +
                        '">' +
                        (n === 7 ? v.units[i] : '') +
                        '</i>',
                    )
                    .join('') +
                  '</div>'
            return panel(
              v.art[i],
              label,
              bills + '<strong>' + badge + '</strong>' + steps(i, a, label, 0, max),
            )
          })
          .join('') +
        '</div>'
      if (n === 1)
        c =
          '<div class="exchange">' +
          pic('wallet') +
          '<div><small>Antes da troca</small><b>' +
          (r ? '7 notas de R$ 5' : '1 nota de R$ 20') +
          '</b></div></div>'
      else if (n === 14) c = '<div class="first">Antes · 10 × R$ 2 = R$ 20</div>'
      else if (n === 28) c = '<div class="first">Cada bloco · 10% da referência</div>'
      else if (n === 35) c = '<div class="first">Limite do jogo · 10 blocos</div>'
      break
    }
    case 'review': {
      h =
        '<div class="report">' +
        v.items
          .map((t, i) =>
            btn(
              'flip:' + i,
              '<i>' +
                (S[i] ? ico('Check') : String.fromCharCode(65 + i)) +
                '</i><span>' +
                t +
                '</span>',
              bg(S[i]),
              pr(S[i]),
            ),
          )
          .join('') +
        '</div>'
      c =
        '<div class="exchange">' +
        pic(v.img) +
        '<div><small>Meu relatório</small><b>' +
        S.flatMap((t, i) => (t ? [String.fromCharCode(65 + i)] : [])).join(' + ') +
        '</b>' +
        strip(S.filter(Boolean).length, 2) +
        '</div></div>'
      break
    }

    default:
      return intermediateBoard({ ...options, advanced: true })
  }
  return [h + '<div class="sumline">' + sub + '</div>', c]
}
