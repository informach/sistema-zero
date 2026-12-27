import {
  arquitetoGames,
  realizadorGames,
  visionarioGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { adultoDasMaiores, diarioDeTestes, testesGuardados } from '../moldura-das-financas/diario'
import { graficoDeJuros, leituraDeJuros } from '../moldura-das-financas/juros'
import { escolhasDaRodada, palcoDoQuadro, telaDoQuadro } from '../moldura-das-financas/quadro'
import { movimentoDoMes, quadroDeValores } from '../moldura-das-financas/recibos'
import { abrirTela } from '../moldura-das-financas/tela'
import IC from '../vila/icons.json'
import { M, mil, model, num, pct, readData } from './arquiteto-calculos'
import { cenaDaParada, nomeDoDiario, ondeFica } from './edicoes'
import { usarEscalaDoJogo } from './escala-do-dinheiro'
import {
  faltaNaMesa,
  manterValoresInteiros,
  montarFala,
  painelDoAcerto,
  paraVoz,
  pistaDaMesa,
} from './fala-das-maiores'
import { chaveDoCaderno } from './guardado'
import { mountRealizador, realizadorStyles } from './realizador'
import { mountVisionario, visionStyles } from './visionario'

const same = (a, b) => a.join() === b.join()
export const arquitetoStyles = `/* Arquiteto · cartões em relevo, números e trilhas */
#surface[data-theme="0"]{--berry:#255ee9;--ground:#e7efff;--paper:#f6f9ff;--edge:#a1bcf9;--dark:#12419f;--shadow:#89aaf4}
#surface[data-theme="2"]{--berry:#7144d4;--ground:#ede9fc;--paper:#fbf9ff;--edge:#c3b3f6;--dark:#47258f;--shadow:#a28ce1}
#play{background:radial-gradient(circle at 10% 0,var(--ground),transparent 46%),#eff3f9}
#play article{box-shadow:0 5px 0 #c8d6e8;border:1.5px solid #c3cee0;border-radius:22px}
#inside .side h2{line-height:1.15;letter-spacing:-.01em}
#work .controlA{border-radius:18px;box-shadow:0 3px var(--edge)}
#work .controlA:nth-child(2){background:#f0faf7;--berry:#00735e;--edge:#8ed3be;--dark:#005649}
#work .outbars>div:nth-child(2) i b{background:#119579}
#work .outbars>div>span{display:flex;align-items:center;justify-content:space-between;gap:4px}
#work .outbars>div{grid-template-columns:minmax(155px,40%) 1fr;gap:16px}
#work .outbars strong{white-space:nowrap;font-size:clamp(15px,1.32vw,22px);font-family:var(--font-nunito,Nunito);font-weight:900}
#work .outbars{gap:10px}
#work .labRange{touch-action:pan-y}
#work .readingA{font-weight:800}
#work .sumline{font-size:clamp(17px,1.56vw,25px)}
#work .report button,#work .pairlist .move button{border-radius:14px}
#library .monthly tbody tr:last-child:not([aria-current]){color:var(--dark)}
#play .talk #speech span{font-family:var(--font-nunito,Nunito),sans-serif;font-weight:900;line-height:1.2;font-size:clamp(16px,1.44vw,22px)}
#library .wordTitle small{font-weight:900;color:var(--berry)}
@media(max-width:740px){#play .talk #speech span{font-size:15px}#work .sumline{font-size:16px}#work .outbars>div{grid-template-columns:minmax(126px,47%) 1fr;gap:9px}#work .outbars strong{font-size:14px}}
#work .bill{display:grid;grid-template-columns:1fr 1fr;gap:7px 14px;color:#23365e;text-align:center;font-size:clamp(15px,1.35vw,20px);font-weight:800;font-variant-numeric:tabular-nums}
.bill>div{min-width:0}
.goods{position:relative;display:flex;align-items:center;justify-content:center;margin:0 auto 4px;background:#f2f6fc;border-radius:10px;min-height:43px;gap:2px}
#work .goods .pic{width:min(13%,32px);height:32px}.goods small{color:#516481}
.goods .outItem{position:absolute;right:34%}
.bill .spend,.bill .avBar{grid-column:1/-1}.bill .spend{display:flex;justify-content:space-between;align-items:center;margin-top:4px}
#work .bill .spend strong{font-size:clamp(16px,1.5vw,22px)}
.avBar{border-radius:7px;overflow:hidden;background:#dde5f0;height:12px}
.avBar i{display:block;height:100%;border-radius:inherit}
.timecase{display:grid;grid-template-columns:repeat(9,1fr);gap:5px;font-weight:800;font-size:16px}
.timecase>div{background:#ebf0f8;padding:10px 0;color:#304678;border-radius:10px;text-align:center}
.timecase .due{background:#ffdf8e;color:#341907;outline:3px solid #ed9801}
.timecase .arrive{background:#193db2;color:white}
.timecase>div:last-child{grid-column:1/-1;display:flex;align-items:center;justify-content:space-around;background:white;color:#804101}.timecase b:first-child:last-of-type:not(:has(+i)){color:#183eaf}
.datestrip{display:flex;align-items:center;justify-content:center;gap:10px;text-align:center}
.datestrip b{padding:7px 12px;background:#edf4ff;color:#17377a;border-radius:12px}.datestrip svg{height:20px;width:20px}
.auditbox{border:2px solid var(--edge);border-radius:15px;padding:8px 12px}
.auditbox label{display:flex;align-items:center;gap:7px;font-size:16px;min-height:38px;cursor:pointer}
.auditbox input{width:21px;height:21px;accent-color:var(--berry)}
#library .journal>small{font-size:14px;font-weight:700;color:#455876}
@media(max-width:740px),(max-height:730px){.goods{min-height:29px}#work .goods .pic{height:25px}#work .bill{gap:3px 9px;font-size:14px}.bill .spend{font-size:14px}.datestrip b{padding:6px;font-size:13px}.datestrip{gap:4px}.timecase{font-size:14px}.timecase>div{padding:6px 0}.avBar{height:9px}}

.receipt,.predictPage .forecast,.gapPlot,.budget,.supply>div,.files details{background:var(--paper);border:1.5px solid var(--edge);border-radius:16px;padding:12px}
.receipt{font-size:16px;color:var(--dark);text-align:left;display:grid;gap:6px;line-height:1.25}
.receipt small,.inlineHelp{font-size:15px;font-weight:800;color:#475572;line-height:1.35}
#work .aVisual{font-size:clamp(15px,1.2vw,19px);font-weight:800}
#work .aVisual strong{font:900 1em var(--font-nunito,Nunito)}
.budget-caption,.blegend,.gapPlot>div:first-child,.amounts,.pixControl label{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
.budget-caption,.gapPlot>div:first-child{color:var(--dark)}
.bseg{position:relative;display:flex;height:22px;width:100%;background:#dee5f3;overflow:hidden;border-radius:7px;margin:10px auto}
.bseg i,.blegend i{background:var(--berry)}
.bseg i:nth-child(2),.blegend span:nth-child(2) i{background:#068475}
.bseg i:nth-child(3),.blegend span:nth-child(3) i{background:#dce4f1}
.bseg b{position:absolute;top:0;bottom:0;width:4px;background:#d32040;box-shadow:0 0 0 1px white}
.blegend span{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font-size:.93em}
.blegend i{width:11px;height:11px;border-radius:3px}
.supply{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.supply>div{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px;text-align:left}
.supply>div:nth-child(2){--berry:#077369;--edge:#84c8b9;--paper:#f1fdfa}
.supply span{text-align:right;color:var(--berry);font-size:1.08em}
.supply em{font-style:normal;grid-column:1/-1;font-size:.94em}
.supply i{margin-top:4px;height:10px;background:#dae5f2;grid-column:1/-1;overflow:hidden;border-radius:8px}
.supply i b{display:block;background:var(--berry);height:100%}
#play .gapPlot{display:grid;gap:6px;padding:10px 12px}
.gapPlot .columns{display:grid;grid-template-columns:repeat(9,1fr);align-items:stretch;height:clamp(84px,12vh,138px);background:repeating-linear-gradient(to top,#dae0ec 0 1px,transparent 1px 25%);background-position:0 -23px}
#work .columns button{letter-spacing:0;line-height:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:0;min-width:0;gap:5px;background:transparent;box-shadow:none;transform:none;border:none;border-radius:7px;padding:2px;font:900 14px var(--font-nunito,Nunito);color:#314368;transition:none}
#work .columns button i{display:block;background:#919fcc;border-radius:4px 4px 0 0;width:58%;max-width:26px}
#work .columns .now i{background:var(--berry)}
#work .columns button:hover,#work .columns button:focus-visible,#work .columns button.now{background:var(--ground);color:var(--dark)}
#work .gapPlot small{font-size:.86em;color:#445676}
#work .gapPlot .columns button.now span{text-decoration:underline;text-underline-offset:2px}
#play .endActions,.pixSteps{display:flex;flex-wrap:wrap;gap:10px 8px;align-items:center;justify-content:flex-start}
#play .endActions .example{font-size:15px;min-height:42px;padding:7px 10px;margin:0;align-self:stretch}
#play .endActions svg{width:18px}
#play .example{min-height:44px}
#work .report button i{width:auto;flex:0 0 auto;min-width:32px;white-space:nowrap;font-size:15px;line-height:1.3;border-radius:9px;padding:7px}
#library .forecast .move{display:flex;flex-wrap:wrap;gap:10px}
#library .forecast .move button{min-width:84px;max-width:100%;white-space:normal;text-wrap:pretty;margin:0;padding:9px 12px;min-height:45px;font:900 17px/1.2 var(--font-nunito,Nunito)}
#library .predictPage .forecast{display:grid;gap:14px;margin:18px 0;color:var(--dark)}
#library .auditbox label{display:flex;align-items:center;justify-content:flex-start;font-size:16px;gap:8px}
#library .auditbox input[type=checkbox]{flex:0 0 22px;min-width:22px;width:22px;max-width:22px;height:22px;padding:0;min-height:0;margin:0;appearance:auto}
#library .equation{font-variant-numeric:tabular-nums;font-size:17px;line-height:1.5}
#library .files details{text-align:left;margin:10px 0;padding:0}
.files summary{cursor:pointer;font-weight:900;color:var(--dark);padding:12px 15px;min-height:46px}
.files details p{margin:0 15px 14px;font-size:16px;display:grid;gap:7px}
#library .pixControl{display:grid;gap:8px;font-size:17px;font-weight:900}
#library .pixControl input{padding:0;min-width:30px;margin:0;accent-color:var(--berry);height:30px;width:100%}
#library #twoway{padding:14px;border:1px solid var(--edge);border-radius:14px;background:var(--paper);margin:14px auto}
#twoway p{text-align:center;margin:0}
#twoway .amounts b:last-child{color:#00605a}
#library .pixSteps{margin:14px auto}
.testSummary p{margin:4px 0}
.testSummary small{font-size:.94em;margin-top:6px;display:block;font-weight:800}
#play .side .testSummary{font-size:clamp(15px,1.2vw,19px);line-height:1.26}
#play .side .labActions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#play .side .labActions button{margin:0}
#play .side .meta{gap:8px}
#play .revisit{outline-offset:2px}
#play .demoBox .demoKeys button,#play button[data-do=tell]{min-height:44px}
#play .controlA .moveA button,.demoKeys button{min-width:44px;min-height:44px}
@media(min-width:741px) and (max-height:800px){#play .side{gap:12px}#play .side .testSummary{padding:9px}#play .side .labActions button{font-size:15px;padding:8px}}
@media(max-width:1020px){#play .labActions button{font-size:14px;padding:7px}.supply>div{grid-template-columns:1fr;text-align:center;padding:7px}.supply span{text-align:center}.budget{padding:8px}.blegend span{gap:3px;font-size:13px}}
@media(max-width:740px){#play .gapPlot{gap:2px;padding:8px}.gapPlot .columns{height:74px}#play #work .aVisual{font-size:14px}.bseg{margin:5px auto;height:15px}.receipt{font-size:14px;gap:2px;padding:9px}.inlineHelp{display:none}#play .endActions{gap:8px}#play .endActions button.example{min-height:42px;font-size:14px;padding:5px 9px}#play .side .labActions{gap:7px}#play .labActions button{font-size:14px;padding:7px}#play .side .testSummary{font-size:14px;line-height:1.18}#play .side .testSummary p{margin:3px auto}#play .side .testSummary small{font-size:13px}
#play .controlA .moveA button{min-width:40px;min-height:40px}#play .side .meta{gap:3px}
#play .side h2{line-height:1.13}#play .controlA .labRange{min-height:26px}#play .chartA svg{height:90px}#play .readingA{line-height:1.18}#play article{scroll-margin:12px;padding-bottom:12px}
#play{scroll-padding-bottom:82px}#library .forecast .move button{font-size:15px}#play .demoBox .demoKeys button,#play button[data-do=tell]{min-height:40px}.supply{gap:6px}.supply em{font-size:13px}}
@media(max-width:365px){#play .controlA .moveA button{min-width:36px}#play .labActions button{font-size:13px}#play .receipt{font-size:13px}}
@media(prefers-reduced-motion:reduce){*,*:after,*:before{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(max-width:740px){
 #play .side .labActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;align-items:stretch}
 #play .side .labActions .example{align-self:stretch;padding-inline:3px;white-space:normal}
 #play .side .labActions .example:last-child:nth-child(odd){grid-column:1/-1}
 #play .side .endActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 #play .endActions button.example{padding:6px 3px;line-height:1.13}
 #play .endActions button.variant{grid-column:1/-1;grid-row:1}
 #play #work:has(.gapPlot) .controlsA .headline img{height:34px}
}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
 #play #inside:has(.gapPlot,.chartA) .controlA{padding-block:6px}
 #play #inside:has(.gapPlot,.chartA) .controlA .headline .pic{height:40px}
 #play #inside .gapPlot .columns{height:74px}
}
@media(min-width:1024px) and (max-height:800px){#play #inside .gapPlot .columns{height:85px}#play #inside .chartA svg{max-height:149px}}
`
export function mountArquiteto(element, host, ART, baseStyles, escapeText) {
  const realizador = host.tier === 'realizador'
  const vision = realizador || host.tier === 'visionario'
  const games = realizador ? realizadorGames : vision ? visionarioGames : arquitetoGames
  const DATA = games.map((g) => [g.title, g.img, g.original || g.words[0], g.skill])
  const vocab = [null, ...games.map((g) => g.words)]
  const life = new AbortController()
  const root = element.shadowRoot || element.attachShadow({ mode: 'open' })
  const css =
    baseStyles +
    arquitetoStyles +
    (vision ? visionStyles : '') +
    (realizador ? realizadorStyles : '')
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
  manterValoresInteiros(root, life.signal)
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
  // O valor em reais sem o símbolo, na escala do jogo (as contas que dividem reais por reais).
  const reaisSemSimbolo = (x) => M(x).replace(/^-?R\$ /, (s) => (s.startsWith('-') ? '-' : ''))
  const movimentos = [40, 240, -100, -30]
  const repartir = () =>
    !field && !demo && n === 4 && r === 1 && m.kind === 'lab' && phase === 'work'
  function equation() {
    // O laboratório com conta própria já traz a conta por extenso.
    if (m.propria) return [m.explain(S)]
    const [x, y] = m.values(S)
    const gap = (a, b) => M(a) + ' − ' + M(b) + ' = ' + M(a - b)
    switch (n) {
      case 1:
        return [
          x + ' × ' + M(15) + ' + ' + y + ' × ' + M(30) + ' = ' + M(15 * x + 30 * y),
          'Limite de compra · ' + (r ? M(120) + ' − ' + M(20) + ' = ' + M(100) : M(90)),
        ]
      case 4:
      case 43: {
        const cap = n === 43 ? (r ? 390 : 450) : r ? 150 : 180
        return [
          n === 43
            ? M(1200) + ' − ' + M(750) + (r ? ' − ' + M(60) : '') + ' = ' + M(cap)
            : movimentos
                .slice(0, r ? 4 : 3)
                .map((valor, i) => (valor < 0 ? ' − ' : i ? ' + ' : '') + M(Math.abs(valor)))
                .join('') +
              ' = ' +
              M(cap),
          M(cap) + ' − ' + M(x) + ' − ' + M(y) + ' = ' + M(cap - x - y),
        ]
      }
      case 5:
        return [
          'Caixa A · ' + M(18) + ' ÷ 6 = ' + M(3) + ' por caneta',
          'Caixa B · ' + M(25) + ' ÷ 10 = ' + M(2.5) + ' por caneta',
        ]
      case 6:
        return [M(r ? 120 : 60) + ' + ' + y + ' × ' + M(x) + ' = ' + M((r ? 120 : 60) + x * y)]
      case 7:
        return [
          reaisSemSimbolo(x) +
            ' ÷ ' +
            reaisSemSimbolo(r ? 240 : 160) +
            ' × 100 ≈ ' +
            pct((100 * x) / (r ? 240 : 160)),
        ]
      case 8:
        return [
          'Desconto · ' + gap(200, 2 * x),
          'Aumento · ' + M(200 - 2 * x) + ' × ' + pct(y) + ' = ' + M(((200 - 2 * x) * y) / 100),
        ]
      case 9:
        return [
          M(r ? 600 : 500) +
            ' × ' +
            pct(x) +
            ' × ' +
            y +
            ' = ' +
            M((r ? 6 : 5) * x * y) +
            ' de juros',
        ]
      case 10:
        return [
          x
            ? 'Juro do mês · base × 10% ≈ ' + M(20 * 1.1 ** (x - 1))
            : 'O primeiro período ainda não começou.',
          'Saldo · ' + M(200) + ' × 1,10 elevado a ' + x + ' ≈ ' + M(200 * 1.1 ** x),
        ]
      case 11:
        return [
          (r ? 6 : 4) + ' × ' + M(x) + ' = ' + M(x * (r ? 6 : 4)),
          'Diferença · ' + gap(x * (r ? 6 : 4), r ? 360 : 240),
        ]
      case 12:
      case 25: {
        const v = 100 + x - (n === 25 ? (r ? 4 : 2) : 0),
          p = r ? 110 : 105
        return [
          'Variação real · (saldo líquido ÷ custo da cesta − 1) × 100',
          '(' +
            reaisSemSimbolo(v) +
            ' ÷ ' +
            reaisSemSimbolo(p) +
            ' − 1) × 100 ≈ ' +
            pct((v / p - 1) * 100),
        ]
      }
      case 14:
        return [x + ' × ' + M(r ? 15 : 12) + ' = ' + M(x * (r ? 15 : 12))]
      case 18:
        return [
          num(x / 100) + ' × ' + pct(r ? 8 : 10) + ' = ' + pct((x * (r ? 8 : 10)) / 100),
          'Juros · ' +
            M(1000) +
            ' × ' +
            pct((x * (r ? 8 : 10)) / 100) +
            ' = ' +
            M((x * (r ? 8 : 10)) / 10),
        ]
      case 23:
        return [
          M(44) +
            ' + ' +
            M(x) +
            ' − ' +
            M(50) +
            (r ? ' − ' + M(2) : '') +
            ' = ' +
            M(x - 6 - (r ? 2 : 0)),
        ]
      case 26:
        return [
          'No mês 1 · ' + M(200) + ' × 1,05 = ' + M(210),
          ...(r ? ['No mês 2 · ' + M(210) + ' × 1,05 = ' + M(220.5)] : []),
          'Diferença · ' + gap(x, r ? 220.5 : 210),
        ]
      case 40:
        return [
          'Distribuição · ' + (r ? 5 : 3) + ' × ' + M(x) + ' = ' + M((r ? 5 : 3) * x),
          'Resultado · ' +
            M((r ? 5 : 3) * x) +
            (r ? ' − ' + M(10) + ' − ' + M(6) : ' − ' + M(12)) +
            ' = ' +
            M((r ? 5 : 3) * x - (r ? 16 : 12)),
        ]
      case 42:
        return [
          'Grupo · R$ 160 mil + ' + mil(x) + ' = ' + mil(160 + x),
          'Limite aplicável · menor valor entre R$ 250 mil e ' + mil(r ? 180 : 1000),
        ]
      case 45:
        return [
          'Alimentos · ' + M(x) + ' × ' + pct(r ? 20 : 10) + ' = ' + M(x * (r ? 0.2 : 0.1)),
          'Transporte · ' +
            M(100 - x) +
            ' × ' +
            pct(r ? -10 : 0) +
            ' = ' +
            M((100 - x) * (r ? -0.1 : 0)),
        ]
      case 46:
        return ['Mês do crédito · ' + x + ' de carência + ' + r + ' de espera = ' + (x + r)]
      case 47:
        return r
          ? [
              'A · 750 g × 90% = 675 g úteis',
              'B · 1.000 g × 80% = 800 g úteis',
              'Frete único de cada pedido · A ' + M(4) + ' e B ' + M(8),
            ]
          : ['Pacote A · 750 g ÷ 1.000 = 0,75 kg', 'Preço por kg · preço do pacote ÷ massa em kg']
      default:
        return []
    }
  }
  function budget(total, x, y) {
    const scale = Math.max(total, x + y),
      rest = total - x - y
    return (
      '<div class="budget aVisual"><div class="budget-caption"><strong>Para dividir</strong><b>' +
      M(total) +
      '</b></div><div class="bseg" aria-hidden="true">' +
      [x, y, Math.max(rest, 0)]
        .map((v) => '<i style="width:' + (v * 100) / scale + '%"></i>')
        .join('') +
      (rest < 0 ? '<b style="left:' + (total / scale) * 100 + '%"></b>' : '') +
      '</div><div class="blegend">' +
      [
        n === 43 ? 'Meta' : 'Material',
        n === 43 ? 'Evento' : 'Transporte',
        rest < 0 ? 'Falta' : 'Livre',
      ]
        .map(
          (label, i) =>
            '<span><i></i>' + label + ' <b>' + M([x, y, Math.abs(rest)][i]) + '</b></span>',
        )
        .join('') +
      '</div></div>'
    )
  }
  function targetView(a, b) {
    const goal = n === 5 ? (r ? 11 : 6) : r ? 1600 : 1500,
      fmt = (z) => num(z) + (n === 5 ? ' un.' : ' g')
    return (
      '<div class="supply aVisual">' +
      [a, b]
        .map(([label, val]) => {
          const w = (val / goal) * 100
          const more = val - goal
          return (
            '<div><b>' +
            label +
            '</b><span>' +
            fmt(val) +
            '</span><em>' +
            (more === 0 ? 'Exato' : more < 0 ? 'Faltam ' + fmt(-more) : 'Sobram ' + fmt(more)) +
            '</em><i><b style="width:' +
            Math.min(100, w) +
            '%"></b></i></div>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function deltaGraph(month) {
    const xs = range(9).map((i) => {
      const [s, c] = m.rates(0, i)
      return c - s
    })
    return (
      '<div class="gapPlot aVisual"><div><b>Diferença em reais</b><span>Mês ' +
      month +
      ' · ' +
      M(xs[month]) +
      '</span></div><div class="columns">' +
      xs
        .map((v, i) =>
          btn(
            'set:0:' + i,
            '<i style="height:' +
              Math.max(3, (70 * v) / xs.at(-1)) +
              '%"></i><span>' +
              i +
              '</span>',
            i === month ? 'now' : '',
            pr(i === month) + title('Mês ' + i + ' · ' + M(v)),
          ),
        )
        .join('') +
      '</div><small>Juros compostos menos juros simples, mês a mês</small></div>'
    )
  }
  function planAhead() {
    $('library').setAttribute('aria-label', 'Minha previsão')
    $('library').innerHTML =
      '<div class="predictPage"><div class="wordTitle">' +
      pic(DATA[n - 1][1]) +
      '<div><small>Antes do teste</small><h2 autofocus tabindex="-1">Minha previsão</h2></div></div>' +
      prediction() +
      '<p>A previsão é opcional. Ela não vale pontos.</p><div class="wordActions">' +
      btn('readGuess', ico('Volume2') + ' Ouvir') +
      btn('close', 'Ir ao teste ' + ico('ArrowRight'), 'primary') +
      '</div></div>'
    $('library').showModal()
    $('library').scrollTop = 0
  }
  const [quemEnvia, quemRecebe] = realizador ? ['Júlio', 'Helena'] : ['Dedé', 'Debinha']
  function pixView() {
    const d = $('library')
    d.setAttribute('aria-label', 'Simular Pix')
    d.innerHTML =
      '<div class="wordTitle">' +
      pic('phone') +
      '<div><small>Contas fictícias · sem tarifa</small><h2 autofocus tabindex="-1">Simular Pix</h2></div></div><p>Acompanhe a mesma transferência nas duas contas. Depois, experimente devolver uma parte.</p><div id="twoway"></div><div class="pixControl"><label for="credit">Pix de ' +
      quemEnvia +
      ' para ' +
      quemRecebe +
      ' <output id="sent"></output></label><input id="credit" type="range" min="0" max="28" value="0"><label for="backVal">Devolução para ' +
      quemEnvia +
      ' <output id="ref"></output></label><input id="backVal" type="range" min="0" value="0" max="28"></div><div class="pixSteps">' +
      btn('transfer', 'Enviar R$ 28', 'example') +
      btn('payback', 'Devolver R$ 8', 'example') +
      btn('startPix', 'Zerar', 'example') +
      '</div><div class="wordActions single">' +
      btn('close', 'Voltar ao caso', 'primary') +
      '</div>'
    $('credit').oninput = $('backVal').oninput = pixRefresh
    pixRefresh()
    d.showModal()
    d.scrollTop = 0
  }
  function pixRefresh() {
    const t = +$('credit').value
    $('backVal').max = t
    $('backVal').disabled = !t
    const b = +$('backVal').value
    const j = 100 - t + b,
      i = 10 + t - b
    $('sent').textContent = M(t)
    $('ref').textContent = M(b)
    $('credit').setAttribute('aria-valuetext', M(t))
    $('backVal').setAttribute('aria-valuetext', M(b))
    $('library').querySelector('[data-do=payback]').disabled = t < 8
    $('twoway').innerHTML =
      '<div class="amounts"><b>' +
      quemEnvia +
      ' · ' +
      M(j) +
      '</b><b>' +
      quemRecebe +
      ' · ' +
      M(i) +
      '</b></div><div class="bseg"><i style="width:' +
      j / 1.1 +
      '%"></i><i style="width:' +
      i / 1.1 +
      '%"></i></div><p>Juntas · ' +
      M(j + i) +
      '</p>'
  }
  function offerFile() {
    const d = $('library'),
      v = logbook()
    d.setAttribute('aria-label', 'Investigar oferta')
    d.innerHTML =
      '<div class="wordTitle">' +
      pic('shield') +
      '<div><small>Mesmo retorno projetado · 10%</small><h2 autofocus tabindex="-1">Que informação falta?</h2></div></div><p>Precisamos do dinheiro amanhã. Abra as quatro fichas e compare o CDB e a debênture.</p><div class="files">' +
      ['Emissor', 'Cobertura', 'Limite', 'Prazo']
        .map(
          (l, i) =>
            '<details ' +
            (v.opened?.[i] ? 'open' : '') +
            '><summary>' +
            l +
            '</summary><p>' +
            [
              ['Banco associado.', 'Empresa privada.'],
              ['Depósito elegível ao FGC.', 'Sem cobertura do FGC.'],
              ['Crédito dentro dos limites do exemplo.', 'Não se aplica o teto do FGC.'],
              ['Prazo de ressarcimento não informado.', 'Vencimento em seis meses.'],
            ][i]
              .map(
                (k, j) =>
                  '<span><strong>' + (j ? 'Debênture' : 'CDB') + '</strong> · ' + k + '</span>',
              )
              .join('') +
            '</p></details>',
        )
        .join('') +
      '</div><p id="fileStatus" role="status"></p><div class="wordActions">' +
      btn('words', ico('BookOpen') + (field ? ' Caderno' : ' Diário')) +
      btn('close', 'Voltar ao caso', 'primary') +
      '</div>'
    function check() {
      const c = (v.opened || []).filter(Boolean).length
      $('fileStatus').textContent =
        c === 4
          ? 'Você já pode explicar se há evidência de que o dinheiro chega amanhã.'
          : c + ' de 4 fichas consultadas.'
    }
    d.querySelectorAll('details').forEach((el, i) => {
      el.ontoggle = () => {
        if (el.open) {
          v.opened ??= []
          v.opened[i] = true
          check()
          save()
        }
      }
    })
    check()
    d.showModal()
    d.scrollTop = 0
  }

  const $ = (id) => root.getElementById(id),
    ico = (k) => IC[k].replace('<svg', '<svg aria-hidden="true"'),
    pic = (k, cl = '') => `<img alt="" draggable="false" class="pic ${cl}" src="${ART[k]}">`
  const mapa = realizador ? 'realizador-basico' : vision ? 'visionario-basico' : 'arquiteto-basico'
  /** O nome que a criança lê, com a matéria e a ordem. */
  const nome = libraryLearnerName('educacao-financeira-' + mapa)
  // O jogo em que cada parte do mapa começa: ela dá a cor da tela.
  const partes = [1, 6, 11, 15, 20, 25, 29, 34, 38, 43]
  const levels = ['Explorar', 'Comparar', 'Argumentar']
  const btn = (act, body, cls = '', other = '') =>
    `<button data-do="${act}" class="${cls}" ${other}>${body}</button>`
  const title = (t) => `title="${t}" aria-label="${t}"`,
    range = (k) => Array.from({ length: k }, (_, i) => i),
    range3 = range(3)
  // O passo que vem antes da segunda pergunta, só na terceira estrela do Realizador.
  function forwardMsg() {
    return realizador && r === 2 ? tools.proofMessage() : ''
  }
  // As duas decisões das fichas, com o que está escrito na ficha escolhida em cada linha.
  function pairChoices() {
    return m.visual.rows.map((row, i) => [row, m.visual.cards[S[i]].slice(1).join(' · ')])
  }
  // Na segunda pergunta, o caso continua à vista (24/12/2026): o enunciado, o que a pessoa decidiu e o
  // resultado. Sem isso, a conta pedia números que já tinham saído da tela. A pergunta fica no balão.
  function casesCard() {
    if (!field && n === 4 && r === 1 && phase === 'why' && m.kind === 'lab') {
      const total = movimentos.reduce((soma, valor) => soma + valor, 0)
      const [material, transporte] = m.values(S)
      return (
        quadroDeValores(
          'O que você montou',
          ['Saldo do mês', 'Material', 'Transporte'],
          [total, -material, -transporte],
          'Livre',
          M,
        ) +
        '<p>' +
        escapeText(m.q) +
        '</p>'
      )
    }
    const pair = m.kind === 'pair',
      right = (t) => '<b>' + ico('Check') + t + '</b>',
      text = (t) => '<p>' + t + '</p>'
    return (
      '<div class="evidenceFile resultFile"><div>' +
      pic(DATA[n - 1][1]) +
      '<strong>' +
      (pair ? 'Suas decisões' : 'O caso que você conferiu') +
      '</strong></div>' +
      text(m.q) +
      (pair
        ? pairChoices()
            .map(([row, card]) => text(row) + right(card))
            .join('') + text(m.evidence)
        : right(m.evidence)) +
      '</div>'
    )
  }
  function helpForReason() {
    return m.cue || vocab[n][3]
  }
  function announceRead(t) {
    const live = $('announce')
    if (live.textContent !== t) live.textContent = t
  }
  function resume(j) {
    const k = book.rounds?.[j]
    return range3.includes(k) && book.draft[j + '-' + k] && (!won(j, k) || count(j) === 3)
      ? k
      : (range3.find((q) => book.draft[j + '-' + q] && !won(j, q)) ??
          range3.find((q) => !won(j, q)) ??
          0)
  }

  let n = book.last,
    r = 0,
    m,
    S,
    chosen = -1,
    historyList = [],
    // Recomeçar tem volta: o que estava na mesa antes dele.
    antes = null,
    // Depois da terceira estrela, a festa no lugar do palco.
    festa = false,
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
    stage = 0
  const fala = montarFala(() => ({ m, S, phase, reason, msg, tone, field }))
  const key = () => n + '-' + r,
    won = (j, i) => !!book.done[j + '-' + i],
    count = (j) => range3.filter((i) => won(j, i)).length

  function makePlay() {
    const entry = logbook()
    return {
      ...(realizador && r === 2 ? { investigation: tools.investigation() } : {}),
      mechanic: realizador ? 'fin_realizador' : vision ? 'fin_visionario' : 'fin_arquiteto',
      values: [...S],
      proving: phase === 'why',
      reason,
      ...(r === 1 && entry.guess ? { guess: entry.guess } : {}),
      ...(n === 48 ? { audit: entry.audit, opened: entry.opened } : {}),
      trials: entry.trials.map((t) => [...t]),
    }
  }
  function save() {
    if (realizador) {
      tools.sync()
      tools.persist()
    }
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

  const noteKey = () => chaveDoCaderno(host.tier, host.attemptId, key())
  function result(text) {
    phase = 'win'
    const [success, lesson, prediction, detail] = String(text || 'Estrela conquistada!')
      .split('\n')
      .map(escapeText)
    Object.assign(m, {
      success,
      conclusion: lesson || '',
      prediction,
      detail,
      result: lesson,
      why: m.proof?.[reason] || lesson,
    })
    msg = success
    tone = 'ok'
  }
  let speaking = false,
    gapMode = false
  function audioUI(on) {
    speaking = on
    quadro?.voz(on)
    for (const b of $('library').querySelectorAll(
      '[data-do=hearGoals],[data-do=hearQuiz],[data-do=proofAudio],[data-do^="speakProject"]',
    )) {
      b.innerHTML = ico(on ? 'Pause' : 'Volume2')
      b.setAttribute('aria-label', on ? 'Parar narração' : 'Ouvir instrução')
    }
    const reader = $('library').querySelector('[data-do="readWord"],[data-do="readGuess"]')
    if (reader && !reader.matches('.kz-ouvir'))
      reader.innerHTML = ico(on ? 'Pause' : 'Volume2') + (on ? ' Parar' : ' Ouvir')
    if (!field) return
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
    host.speak([texts].flat().filter(Boolean).map(paraVoz))
  }
  const tema = (j) => (partes.filter((inicio) => inicio <= j).length - 1) % 5
  function enter(j, i) {
    silence()
    clearTimeout(timer)
    demo = abrindo = false
    const primeiraVez = range3.every((q) => !won(j, q) && !book.draft[j + '-' + q])
    n = j
    r = i ?? resume(n)
    m = model(games[n - 1].rounds[r], n, r)
    usarEscalaDoJogo(host.tier, m.kind, n, life.signal)
    exploring = festa = false
    antes = null
    marks = []
    gapMode = n === 44 && r === 1
    frame.dataset.theme = tema(n)
    $('play').hidden = false
    reset(false)
    const prev = book.draft[key()]
    if (realizador) tools.restore(prev?.play)

    const entry = logbook()
    entry.pin = false
    if (prev) {
      const p = prev.play
      S = [...p.values]
      reason = p.reason
      entry.guess = p.guess
      entry.trials = (p.trials || []).map((t) => [...t])
      entry.tests = entry.trials.map(snapshot)
      if (p.audit) entry.audit = [...p.audit]
      if (p.opened) entry.opened = [...p.opened]
      if (won(n, r)) result(prev.feedback)
      else if (p.proving) {
        phase = 'why'
        msg = forwardMsg()
        tone = 'ok'
        fala.limpar()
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
    fala.limpar()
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
  const panel = (img, t, f = '') => `<div class="boxy">${pic(img)}<strong>${t}</strong>${f}</div>`
  const strip = (x, t) =>
    `<div class="fill" aria-hidden="true"><i style="width:${Math.min(100, (100 * x) / t)}%"></i></div>`
  function ledgerView() {
    const vals = m.values(S),
      [x] = vals
    let current,
      head = ['Dado', 'Valor'],
      rows = [],
      note = '',
      caption = 'Como calcular'
    if (m.curve) {
      const end = x
      caption = 'Mês a mês'
      head = ['Mês', 'Simples', 'Compostos', 'Diferença']
      rows = range(9).map((i) => {
        const [a, b] = m.rates(x, i)
        return [i, M(a), M(b), M(b - a)]
      })
      note =
        'Os valores da tabela são arredondados só na exibição. O cálculo do próximo mês usa o valor completo.'
      current = end
    } else {
      const [out, , A, B, extra] = m.read(S)
      rows = [
        ...m.controls.map((v, i) => [v.label, v.show(vals[i])]),
        [A[0], A[2]],
        [B[0], B[2]],
        ...extra,
        ['Resultado', out],
      ]
      rows = rows.filter((p, i) => rows.findIndex((v) => v.join(' ') === p.join(' ')) === i)
      note = equation().join('<br>')
    }
    $('library').innerHTML =
      '<h2 autofocus tabindex="-1">' +
      caption +
      '</h2><table class="monthly"><thead><tr>' +
      head.map((l) => '<th>' + l + '</th>').join('') +
      '</tr></thead><tbody>' +
      rows
        .map(
          (row, i) =>
            '<tr ' +
            (current === i ? 'aria-current="true"' : '') +
            '><th scope="row">' +
            row[0] +
            '</th>' +
            row
              .slice(1)
              .map((t) => '<td>' + t + '</td>')
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table><div class="notepad equation">' +
      note +
      '</div><div class="wordActions single">' +
      btn('close', 'Voltar à atividade', 'primary') +
      '</div>'
    $('library').setAttribute('aria-label', caption)
    $('library').showModal()
    $('library').scrollTop = 0
  }
  function growthPlot(x) {
    const t = x,
      end = 8,
      rows = range(end + 1).map((i) => m.rates(x, i)),
      lo = rows[0][0],
      hi = rows[end][1]
    const X = (i) => 91 + (292 * i) / end,
      Y = (k) => 118 - (104 * (k - lo)) / (hi - lo)
    return (
      '<div class="chartA"><div><b>● Compostos · ' +
      M(rows[t][1]) +
      '</b><b>┄ Simples · ' +
      M(rows[t][0]) +
      '</b></div><svg viewBox="0 0 404 146" role="img" aria-label="Curvas de crescimento desde o mês zero até o mês ' +
      end +
      '. Veja a tabela com os valores.">' +
      [14, 66, 118]
        .map(
          (k) =>
            '<path d="M91 ' +
            k +
            'H384" stroke="#d2d9e8"/><text x="84" y="' +
            (k + 5) +
            '" text-anchor="end" font-size="14" fill="#343b64">' +
            M(lo + ((118 - k) * (hi - lo)) / 104).replace('R$ ', '') +
            '</text>',
        )
        .join('') +
      '<path d="M' +
      X(t) +
      ' 8V120" stroke="#8057c8" stroke-width="2" stroke-dasharray="3 4"/>' +
      [1, 0]
        .map(
          (k) =>
            '<polyline points="' +
            rows.map((p, i) => X(i) + ',' + Y(p[k])).join(' ') +
            '" fill="none" stroke="' +
            (k ? '#6742cf' : '#066c73') +
            '" stroke-width="4" ' +
            (k ? '' : 'stroke-dasharray="8 6"') +
            '/><circle cx="' +
            X(t) +
            '" cy="' +
            Y(rows[t][k]) +
            '" r="' +
            (k ? 8 : 4) +
            '" fill="' +
            (k ? '#6742cf' : '#09cdb5') +
            '"/>',
        )
        .join('') +
      [0, ...(t !== 0 && t !== end ? [t] : []), end]
        .map(
          (i) =>
            '<text text-anchor="middle" x="' +
            X(i) +
            '" y="140" fill="#17264c" font-size="15">' +
            i +
            '</text>',
        )
        .join('') +
      '<text x="84" y="140" text-anchor="end" font-size="14" fill="#17264c">Mês</text></svg><small>Saldo em reais · mês ' +
      t +
      ' de ' +
      end +
      '</small></div>'
    )
  }
  const mostrandoJuros = () => !field && !demo && phase === 'work' && n === 10 && r === 0
  const graficoDoMes = () => {
    const saldos = m.controls[0].values.map((_, i) => m.read([i])[3][1])
    return graficoDeJuros(saldos, S[0], M, saldos[2])
  }
  function labView() {
    const [x, y] = m.values(S)
    let [out, desc, a, b] = m.read(S)
    // Hoje ou depois?: o valor de cada mês é a resposta. Aparece ao conferir ou em "Ver cálculo" (25/12/2026).
    const escondido = n === 26 && phase === 'work'
    if (escondido) {
      out = 'Valor justo na data futura · ?'
      a = [a[0], 0, '?']
    }
    const titleA = m.curve ? 'Mês a mês' : 'Ver cálculo'
    const cards = m.controls
      .map(({ label, values, img, show }, i) => {
        const val = show(values[S[i]])
        const blocks = values
          .map((_, j) => (j === 0 ? '' : '<i class="' + (j <= S[i] ? 'colored' : '') + '"></i>'))
          .join('')
        const note = nudges()
        function nudges() {
          const count = values.every((v, j) => v === j)
          return (
            '<div class="ticks ' +
            (count ? 'countTicks' : 'scaleTicks') +
            '" aria-hidden="true">' +
            (count
              ? blocks
              : '<small>' +
                show(values[0]) +
                '</small><small>' +
                show(values.at(-1)) +
                '</small>') +
            '</div>'
          )
        }
        return (
          '<div class="controlA ' +
          '' +
          '"><div class="headline">' +
          pic(img) +
          '<strong>' +
          label +
          '</strong></div>' +
          note +
          '<div class="moveA">' +
          btn(
            'inc:' + i + ':-1',
            ico('Minus'),
            '',
            title('Diminuir ' + label) + (S[i] ? '' : ' disabled'),
          ) +
          '<b>' +
          val +
          '</b>' +
          btn(
            'inc:' + i + ':1',
            ico('Plus'),
            '',
            title('Aumentar ' + label) + (S[i] === values.length - 1 ? ' disabled' : ''),
          ) +
          '</div>' +
          (values.length >= 5
            ? '<input type="range" aria-label="' +
              label +
              '" class="labRange" data-index="' +
              i +
              '" min="0" max="' +
              (values.length - 1) +
              '" value="' +
              S[i] +
              '" aria-valuetext="' +
              val +
              '">'
            : '') +
          '</div>'
        )
      })
      .join('')

    const more =
      demo || phase === 'win'
        ? ''
        : btn('table', ico('BookOpen') + titleA, 'example') +
          (m.curve
            ? btn('graph', gapMode ? 'Ver curvas' : 'Ampliar diferença', 'example changeGraph')
            : '')
    const peak = Math.max(1, a[1], b[1])
    const bars = m.weights
      ? '<div class="weights"><span style="width:' +
        x +
        '%"></span></div><div class="wtext"><b>Alimentos ' +
        pct(x) +
        '</b><b>Transporte ' +
        pct(100 - x) +
        '</b></div>'
      : m.curve
        ? growthPlot(x)
        : '<div class="outbars">' +
          [a, b]
            .map(
              ([label, value, fmt]) =>
                '<div><span>' +
                label +
                ' <strong>' +
                fmt +
                '</strong></span><i><b style="width:' +
                Math.max(0, (value / peak) * 100) +
                '%"></b></i></div>',
            )
            .join('') +
          '</div>'
    let graph = bars
    if (n === 4 || n === 43) graph = budget(a[1], x, y)
    if (n === 5 || n === 47) graph = targetView(a, b)
    if (n === 44 && gapMode) graph = deltaGraph(x)
    if (n === 44 && gapMode) desc = 'Simples · ' + M(a[1]) + '  /  Compostos · ' + M(b[1])
    if (n === 1) {
      const limit = r ? 100 : 90,
        spent = 15 * x + 30 * y
      graph =
        '<div class="bill" aria-label="Pedido">' +
        [x, y]
          .map(
            (v, i) =>
              '<div><div class="goods">' +
              (v
                ? range(v)
                    .map(() =>
                      vision && !demo && phase === 'work'
                        ? btn(
                            'inc:' + i + ':-1',
                            pic(i ? 'backpack' : 'paper'),
                            'goodsRemove',
                            title(i ? 'Retirar um kit' : 'Retirar um cartaz'),
                          )
                        : pic(i ? 'backpack' : 'paper'),
                    )
                    .join('')
                : '<small>' + (i ? 'Kits' : 'Cartazes') + '</small>') +
              '</div><b>' +
              v +
              ' × ' +
              M(i ? 30 : 15) +
              ' = ' +
              M((i ? 30 : 15) * v) +
              '</b></div>',
          )
          .join('') +
        '<div class="spend"><strong>Pedido · ' +
        M(spent) +
        '</strong><span>Limite · ' +
        M(limit) +
        '</span></div><div class="avBar" aria-hidden="true"><i style="width:' +
        Math.min(100, (spent / limit) * 100) +
        '%;background:' +
        (spent > limit ? '#bc244d' : 'var(--berry)') +
        '"></i></div></div>'
    }
    if (n === 46) {
      const use = r ? 5 : 3,
        release = x + (r ? 1 : 0)
      graph =
        '<div class="timecase">' +
        range(9)
          .map(
            (i) =>
              '<div class="' +
              (i === release ? 'arrive ' : '') +
              (i === use ? 'due' : '') +
              '"><b>' +
              i +
              '</b><i></i></div>',
          )
          .join('') +
        '<div><b>Crédito · mês ' +
        release +
        '</b><span>Uso · mês ' +
        use +
        '</span></div></div>'
    }
    if (n === 26)
      graph =
        '<div class="datestrip"><b>Hoje<br>' +
        M(200) +
        '</b>' +
        ico('ArrowRight') +
        '<b>Mês 1<br>' +
        (escondido ? '?' : M(210)) +
        '</b>' +
        (r ? ico('ArrowRight') + '<b>Mês 2<br>' + (escondido ? '?' : M(220.5)) + '</b>' : '') +
        '</div>' +
        bars
    if (mostrandoJuros()) {
      return [
        `<div class="controlsA">${cards}</div>${leituraDeJuros(x, a[2], M(b[1] - a[1]), b[2])}`,
        more,
      ]
    }
    if (repartir()) {
      return [
        `<div class="controlsA">${cards}</div><div class="sumline" role="status">${out}</div>`,
        more,
      ]
    }
    const body =
      '<div class="controlsA">' +
      cards +
      '</div>' +
      graph +
      '<div class="readingA">' +
      desc +
      '</div><div class="sumline">' +
      out +
      '</div>'
    return [body, more]
  }
  function extraAdvice() {
    if (realizador && tools.proofDue()) return tools.taskR()
    if (m.kind === 'link') {
      return fala.novaFrase([pistaDaMesa(m, S, marks), vocab[n][1]])
    }
    return fala.novaFrase(
      phase === 'why'
        ? [helpForReason(), vocab[n][1]]
        : [pistaDaMesa(m, S, marks), vocab[n][2], vocab[n][1]],
    )
  }
  function progressHint() {
    if (phase !== 'work' || demo || tone !== 'warn') return

    for (const mark of marks) {
      const [type, index] = mark.split('-')
      // Apontar a frase no primeiro erro entregava a resposta (25/12/2026).
      if (type === 'frase' && fala.errosNaMesa() < 2) continue
      const button = {
        frase: '.report button',
        linha: '.pairlist>div',
        bilhete: '.tickets button',
      }[type]
      const el = button && $('inside').querySelectorAll(button)[Number(index)]
      if (el) {
        el.classList.add('revisit')
        el.setAttribute('aria-invalid', 'true')
      }
    }
  }
  function compareLog() {
    const item = logbook()
    if (item.tests.length < 2) return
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

    const changed = recent.reduce((v, x, i) => (x !== old[i] ? v.concat(i) : v), [])
    $('compareNote').textContent =
      m.kind === 'lab'
        ? (changed.length === 1
            ? 'Você mudou só um dado. ' + m.controls[changed[0]].label + '. '
            : 'Mais de um dado mudou. Tente isolar um deles. ') +
          resultOf(old) +
          ' → ' +
          resultOf(recent)
        : 'Compare as posições ' +
          changed.map((i) => i + 1).join(' e ') +
          '. Que pista mudou sua decisão?'
  }
  function bench() {
    const v = m.visual
    let h = '',
      sub = m.calc ? m.calc(S) : '',
      c = ''
    const set = (i, v, l) => btn('set:' + i + ':' + v, l, bg(S[i] === v), pr(S[i] === v))
    switch (m.kind) {
      case 'lab':
        return labView()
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
      case 'review': {
        h =
          '<div class="report' +
          (vision && demo ? ' training stage' + stage : '') +
          '">' +
          v.items
            .map((t, i) =>
              btn(
                'flip:' + i,
                '<i>' +
                  (String.fromCharCode(65 + i) + (S[i] ? ' ✓' : '')) +
                  '</i><span>' +
                  t +
                  '</span>',
                bg(S[i]) +
                  (vision &&
                  tone === 'warn' &&
                  marks.includes('frase-' + i) &&
                  fala.errosNaMesa() > 1
                    ? ' revisit'
                    : ''),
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
            : S.length === 1
              ? S[0] < 0
                ? 'Bilhete livre'
                : 'Bilhete preenchido'
              : S.filter((i) => i >= 0).length + ' de ' + S.length + ' bilhetes preenchidos'
        c = `<div class="tickets">${m.facts.map((text, i) => btn('place:' + i, `<b>${i + 1}</b><span>${text}<strong>${S[i] < 0 ? 'Encaixe aqui' : m.rows[S[i]][1] + ' ×'}</strong></span>${S[i] >= 0 ? pic(m.rows[S[i]][0]) : ico('ArrowDown')}`, S[i] >= 0 ? 'placed' : '')).join('')}</div>`
        break
    }
    if (m.kind === 'link' && phase !== 'work')
      sub = m.facts
        .map(
          (t, i) => '<span class="summaryPair">' + t + ' <b>→ ' + m.rows[S[i]][1] + '</b></span>',
        )
        .join('')
    return [h + '<div class="sumline">' + sub + '</div>', c]
  }
  function reasons() {
    return m.proof
  }
  function evidence() {
    if (m.turn) return casesCard(false)
    return (
      '<div class="evidenceFile"><div>' +
      pic(DATA[n - 1][1]) +
      '<strong>Evidências do caso</strong></div><p>' +
      m.q +
      '</p>' +
      m.visual.items
        .filter((_, i) => S[i])
        .map((t) => '<b>' + ico('Check') + t + '</b>')
        .join('') +
      '</div>'
    )
  }
  // Depois do acerto, a mesma tela da pergunta: o caso e, no Realizador, a evidência que ele registrou.
  function summary() {
    return (
      evidence() +
      (realizador && r === 2 && tools.investigation() !== undefined
        ? '<div class="recap proofResult"><div>' +
          pic('paper') +
          '<b>Evidência</b></div><p>' +
          escapeText(tools.neededProof()) +
          '</p></div>'
        : '')
    )
  }
  function compareNow() {
    if (phase !== 'work' || m.kind !== 'lab' || demo) return ''
    const e = logbook(),
      t = e.trials?.at(-1)
    if (e.pin && t) {
      const fields =
        n === 1 && !same(t, S)
          ? [
              t[0] +
                ' cartaz' +
                (t[0] === 1 ? '' : 'es') +
                ' + ' +
                t[1] +
                ' kit' +
                (t[1] === 1 ? '' : 's'),
            ]
          : t
              .map((v, i) =>
                v === S[i]
                  ? ''
                  : m.controls[i].label + ' · ' + m.controls[i].show(m.controls[i].values[v]),
              )
              .filter(Boolean)
      return (
        '<div class="pinCard"><div><b>Teste guardado</b>' +
        btn('unpin', '×', '', title('Ocultar comparação')) +
        '</div><span>' +
        (fields.length
          ? fields.join(' / ') + '<br>' + resultOf(t)
          : 'Mude um dado e compare os resultados.') +
        '</span></div>'
      )
    }
    return ''
  }
  function resultOf(t) {
    if (n === 1) return 'Pedido · ' + M(15 * t[0] + 30 * t[1]) + ' · ' + m.calc(t)
    const [a, b] = m.read(t)
    return a + ' · ' + b
  }
  function stash() {
    const e = logbook(),
      value = snapshot()
    if (e.trials?.at(-1)?.join() === S.join()) return false
    e.tests = [...e.tests, value].slice(-2)
    e.trials = [
      ...(e.trials?.length ? e.trials : e.tests.length === 2 ? [null] : []),
      S.slice(),
    ].slice(-2)
    return true
  }
  // O que fica na mesa: a montagem ou, na segunda pergunta, o caso que a pessoa conferiu.
  const mesa = (board) =>
    phase === 'why' ? evidence() : phase === 'win' && fala.segunda() ? summary() : board
  const noExemplo = (extra) => '<div class="demoDetail" inert>' + extra + '</div>'
  function lado(extra) {
    if (!field && phase === 'why' && !(realizador && tools.proofDue()))
      return escolhasDaRodada(m.ask, reasons(), reason)
    const wonNow = phase === 'win',
      isWhy = phase === 'why'
    return isWhy && realizador && tools.proofDue()
      ? tools.proofPanel()
      : isWhy
        ? `<div class="choices" role="group" aria-label="${escapeText(m.ask).replaceAll('"', '&quot;')}">${reasons()
            .map((v, i) => btn('why:' + i, v, bg(reason === i), pr(reason === i)))
            .join('')}</div>`
        : wonNow
          ? `<h2>${Object.keys(book.done).length === 144 ? 'Mapa completo · 144 estrelas!' : count(n) === 3 ? 'Atividade completa!' : realizador ? 'Etapa concluída' : 'Você conseguiu!'}</h2><div>${painelDoAcerto(m, fala.segunda(), vocab[n][1])}</div>${prediction(true) || (['link', 'race', 'trade'].includes(m.kind) || m.turn || r === 2 ? '' : extra)}${btn('map', ico('Map') + ' Voltar ao mapa', 'example')}`
          : `<h2>${m.goal}</h2>${extra}${r === 1 && !record && !msg ? btn('forecastPage', ico('BookOpen') + (logbook().guess ? ' Rever previsão' : ' Fazer previsão'), 'example predict') : ''}${record && record !== snapshot() && !['review', 'link', 'ledger', 'pair', 'inspect'].includes(m.kind) ? '<small class="previous">Última tentativa · ' + record + '</small>' : ''}`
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
 ${btn('adult', ico(realizador ? 'CircleHelp' : 'Users'), '', title(realizador ? 'Como praticar' : 'Para a família') + ' id="adultButton"')}${btn('listen', ico('Volume2') + '<span>Ouvir</span>', '', title('Ouvir a atividade') + ' id="audio"')}</div>
 <div class="talk">${btn('prompt', pic(wonNow ? 'zwin' : tone === 'warn' ? 'zlook' : 'ztalk'), '', title('Ouvir a missão'))}<div id="speech" class="${tone}" aria-live="off">${demo ? '<span>' + (innerWidth < 741 ? demoText() : m.q) + '</span>' : fala.balao()}${btn('voice', ico('Volume2'), '', title('Ouvir o Zappy') + ' id="readagain"')}</div></div>
 <article><div id="inside"><div id="work" data-phase="${phase}" ${!isWhy && (wonNow || demo) ? 'inert' : ''}>${mesa(board)}</div>
 <div class="side"><div class="meta">${demo ? 'Exemplo · ' + (stage + 1) + ' de 4' : wonNow ? '★ Estrela conquistada' : isWhy ? (realizador && tools.proofDue() ? 'Verificar o caso' : 'Segunda pergunta') : r + 1 + ' de 3 · ' + levels[r]}${!demo && !wonNow && !isWhy ? btn('demo', ico('Play') + ' Ver exemplo', 'example') : ''}</div>
 ${demo ? demoPanel() + noExemplo(extra) : lado(extra)}</div></div></article>
 <div class="bottom">${demo ? btn('endDemo', 'Minha vez ' + ico('ArrowRight'), 'primary', 'id="check"') : btn('words', ico('BookOpen') + '<span class="labText">Caderno</span>', '', title('Caderno de investigação') + ' id="notebook"') + btn('hint', ico('Lightbulb'), '', title('Dica') + ' id="bulb"') + btn('restart', ico('RotateCcw'), '', title('Recomeçar') + ' id="retry"') + (!wonNow ? btn('undo', ico('Undo2'), '', title(isWhy ? 'Rever montagem' : 'Desfazer') + (historyList.length || isWhy ? '' : ' disabled')) : '') + btn(wonNow ? 'next' : 'check', wonNow ? nextLabel() + ' ' + ico('ArrowRight') : ico('Check') + ' Conferir', 'primary ' + (wonNow ? 'passed' : ''), 'id="check"')}</div>`
  }
  /** O botão principal diz o passo que falta: testar a hipótese, abrir as fontes ou conferir. */
  function passoDaVez() {
    if (exploring) return { nome: 'Voltar ao resultado', icone: 'voltar' }
    return realizador && tools.proofDue() ? tools.passoDaVez() : null
  }
  /** Na biblioteca: o que o design system desenha em volta do palco. */
  const emVolta = () =>
    telaDoQuadro({
      parte: partes.filter((inicio) => inicio <= n).length - 1,
      nome: DATA[n - 1][0],
      caderno: 'diario',
      registro: realizador,
      rodada: r,
      ...cenaDaParada(host.tier, n, levels),
      ...(m.kind === 'link' ? { lugar: 'praca' } : {}),
      ...(n === 10 && r === 0 && m.kind === 'lab' ? { lugar: 'lab' } : {}),
      estrelas: range3.map((i) => won(n, i)),
      exemplo: demo && {
        passo: stage + 1,
        de: 4,
        fala: demoText(),
        pausado: paused,
        abertura: abrindo,
      },
      temExemplo: !demo && phase === 'work',
      ganhou: phase === 'win',
      segundaPergunta: phase === 'why',
      ...fala.noQuadro(),
      podeDesfazer: phase === 'why' || historyList.length > 0,
      recomecou: !!antes && phase === 'work' && !msg && same(S, m.init),
      acao: passoDaVez(),
      fim: festa && {
        temProxima: nextLabel() !== 'Ver mapa',
        proxima: nextLabel() === 'Ver objetivo' ? 'Ver objetivo' : 'Próxima parada',
      },
    })
  function pintarQuadro(board, extra) {
    const ganhou = phase === 'win',
      segunda = phase === 'why'
    if (mostrandoJuros()) {
      quadro.pintar(
        emVolta(),
        palcoDoQuadro({
          fase: phase,
          parado: false,
          mesa: graficoDoMes(),
          rotulo: 'Experimente',
          lado: lado(board + extra),
        }),
      )
      return
    }
    if (repartir()) {
      const resumo = movimentoDoMes(host.tier, movimentos, M)
      quadro.pintar(
        emVolta(),
        `<div id="inside" class="mes">
          <div class="side">${resumo}</div>
          <div id="work" data-phase="work"><h2>Reparta o saldo</h2>${lado(board + extra)}</div>
        </div>`,
      )
      return
    }
    quadro.pintar(
      emVolta(),
      palcoDoQuadro({
        fase: phase,
        pares:
          !demo && phase === 'work' && m.kind === 'link'
            ? { fichas: m.ids, destinos: S }
            : undefined,
        parado: !segunda && (ganhou || demo),
        mesa: mesa(board),
        rotulo: demo
          ? 'Exemplo'
          : exploring
            ? 'Teste livre'
            : ganhou
              ? 'Estrela conquistada'
              : segunda
                ? realizador && tools.proofDue()
                  ? 'Verificar o caso'
                  : n === 4 && r === 1
                    ? 'O que muda?'
                    : 'Segunda pergunta'
                : levels[r],
        lado: demo ? '<h2>' + m.goal + '</h2>' + noExemplo(extra) : lado(extra),
      }),
    )
  }
  function paint() {
    if (realizador) tools.sync()
    const [board, extra] = bench(),
      wonNow = phase === 'win',
      isWhy = phase === 'why'
    const active = root.activeElement?.dataset?.do,
      scroll = $('play').scrollTop
    if (field) paintNaAula(board, extra)
    else pintarQuadro(board, extra)
    if (festa) return
    progressHint()
    if (tools) {
      $('play').dataset.state = demo ? 'demo' : phase
      if (r === 2 && !demo && !wonNow)
        tools.investigate(phase === 'why' ? $('work') : $('play').querySelector('.side'))
      if (!demo && phase === 'work' && n === 1 && r !== 2 && !msg && !historyList.length)
        $('play')
          .querySelector('.side')
          .insertAdjacentHTML(
            'beforeend',
            '<small class="inlineHelp">Use + para incluir. Toque no produto para retirá-lo.</small>',
          )
    }
    if (field) {
      $('back').hidden = $('progress').hidden = true
      $('check').hidden = !demo && (!m.proof || (isWhy && !(realizador && tools.proofDue())))
      if (!demo && m.proof && !isWhy) $('check').textContent = 'Explicar'
    }
    if (field && exploring && !demo) {
      $('check').textContent = 'Voltar ao resultado'
      $('play').querySelector('.meta').firstChild.textContent = 'Teste livre · ★ conquistada'
    }

    if (field && wonNow) $('bulb').hidden = true
    const side = root.querySelector('#play .side')
    if (!demo && phase === 'work' && r === 1 && (n === 2 || n === 48)) {
      const extraBtn = btn(
        n === 2 ? 'pix' : 'files',
        ico('Search') + (n === 2 ? 'Simular Pix' : 'Investigar oferta'),
        'example',
      )
      const target = side.querySelector('.predict')
      if (target) target.insertAdjacentHTML('beforebegin', extraBtn)
      else side.insertAdjacentHTML('beforeend', extraBtn)
    }
    if (!demo && phase === 'why' && r === 1 && (n === 2 || n === 48))
      $('work').insertAdjacentHTML(
        'beforeend',
        btn(
          n === 2 ? 'pix' : 'files',
          ico('Search') + (n === 2 ? 'Simular Pix' : 'Investigar oferta'),
          'example',
        ),
      )
    if (!demo && m.kind === 'lab' && phase === 'win') {
      const recap =
        '<div class="receipt"><small>Seu teste</small><b>' +
        m.controls.map((v, i) => v.label + ' · ' + v.show(m.values(S)[i])).join(' / ') +
        '</b><span>' +
        resultOf(S) +
        '</span></div>'
      if (m.turn) $('work').insertAdjacentHTML('beforeend', recap)
    }
    if (!demo && phase === 'win') {
      const row = side.querySelector('button[data-do=map]')
      if (
        tools &&
        (realizador
          ? [1, 4, 5, 6, 8, 9, 10, 11, 15, 16, 25, 26, 43, 46, 47].includes(n)
          : r === 2 || [1, 4, 5, 8, 11, 43, 47].includes(n))
      )
        row.insertAdjacentHTML(
          'beforebegin',
          btn('projects', ico('BookOpen') + ' Meu projeto', 'example'),
        )
      // Com as três estrelas, "Jogar de novo" está na festa.
      if (field || count(n) < 3)
        row.insertAdjacentHTML(
          'beforebegin',
          btn('restart', ico('RotateCcw') + ' Refazer atividade', 'example replay'),
        )
      if (realizador)
        row.insertAdjacentHTML('beforebegin', btn('other', 'Caso do dia a dia', 'example'))
      if (field) $('retry').hidden = true
    }
    if (!demo && phase === 'work' && r === 1 && m.kind === 'pair' && !msg && n !== 2 && n !== 48) {
      side.insertAdjacentHTML(
        'beforeend',
        '<small class="inlineHelp">Cada linha é uma decisão. Toque na outra ficha para mudar.</small>',
      )
    }
    if (realizador && demo && m.kind === 'pair')
      $('work').querySelector('.sumline').textContent = [
        // O exemplo só mostra o gesto na primeira linha (revisão de 22/12/2026).
        'Observe a primeira linha',
        'Uma ficha na linha',
        'Troque a ficha',
        'Agora é a sua vez',
      ][stage]
    if (!demo && phase === 'work' && m.kind === 'pair') {
      const area = $('work').querySelector('.sumline')
      area.innerHTML = S.includes(-1)
        ? S.filter((v) => v !== -1).length + ' de 2 decisões registradas'
        : m.calc(S)
    }
    // Nos jogos 12 e 25 a segunda pergunta pede a própria conta que esse quadro mostra (25/12/2026).
    if (isWhy && m.kind === 'lab' && (m.curve || m.table) && n !== 12 && n !== 25) {
      $('work').insertAdjacentHTML(
        'beforeend',
        btn('table', ico('BookOpen') + ' Consultar dados', 'example'),
      )
    }
    if (phase === 'work' && !demo && m.kind === 'lab' && side.querySelector('.previous') && m.curve)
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
        const ready = historyList.length || !same(S, m.init),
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
    if (!demo && r === 1 && m.kind !== 'lab' && (historyList.length || !same(S, m.init))) {
      const entryPoint = root.querySelector('.predict')
      if (entryPoint) entryPoint.dataset.do = 'words'
      if (entryPoint && (quadro || matchMedia('(max-width:740px)').matches || innerHeight >= 800))
        entryPoint.innerHTML = ico('BookOpen') + ' Anotar resultado'
      else entryPoint?.remove()
    }
    if (!demo && phase === 'work' && (m.kind === 'lab' || m.kind === 'pair')) {
      const controls = [
        ...side.querySelectorAll(
          'button[data-do=table],.pinTest,.predict,.changeGraph,[data-do=pix],[data-do=files]',
        ),
      ]
      if (controls.length > 1) {
        const actions = document.createElement('div')
        actions.className = 'labActions'
        controls[0].before(actions)
        actions.append(...controls)
      }
    }
    $('play').scrollTop = scroll
    if (active) {
      const find = (k) => $('play').querySelector('[data-do="' + k + '"]:not(:disabled)')
      const counterpart = active.startsWith('inc:')
        ? active.split(':').slice(0, 2).join(':') + ':' + -Number(active.split(':')[2])
        : null
      const next =
        active === 'againDemo'
          ? 'pauseDemo'
          : active === 'demoNext' && stage === 3
            ? 'againDemo'
            : active === 'restart'
              ? 'restart'
              : active === 'demo'
                ? 'pauseDemo'
                : active === 'check' && wonNow
                  ? 'next'
                  : active === 'pauseDemo' && stage === 3
                    ? 'againDemo'
                    : 'check'
      const el = find(active) || find(counterpart) || find(next) || find('endDemo')
      if (el && !el.closest('[inert]')) el.focus({ preventScroll: true })
    }
    if (field && demo && stage === 3) {
      const b = $('play').querySelector('[data-do="tell"]')
      b.innerHTML = ico('Volume2') + ' Ouvir'
      b.setAttribute('aria-label', 'Ouvir o último passo')
    }
    // O mapa já está na barra e na festa: aqui ele só marcava o lugar dos outros botões.
    if (quadro) side.querySelector('button[data-do=map]')?.remove()
    if (!demo && phase === 'win') {
      const actions = document.createElement('div')
      actions.className = 'endActions'
      for (const b of side.querySelectorAll('.example')) actions.append(b)
      side.append(actions)
    }
    if (!demo)
      announceRead(
        realizador && tools.proofDue()
          ? m.ask + ' ' + tools.taskR()
          : phase === 'work'
            ? msg || $('work').querySelector('.sumline')?.innerText || m.q
            : fala.anuncio() +
              (phase === 'win' && m.conclusion !== fala.recado() ? ' ' + m.conclusion : ''),
      )
  }
  function nextLabel() {
    if (realizador && count(n) === 3 && !host.noNext && tools.routeNext() !== null)
      return tools.routeNext() ? 'Próxima atividade' : 'Ver objetivo'
    return Object.keys(book.done).length === 144
      ? 'Ver mapa'
      : count(n) < 3
        ? 'Próxima estrela'
        : n === 48 || host.noNext
          ? 'Ver mapa'
          : 'Próxima atividade'
  }
  function feedback(t, type = 'warn') {
    msg = t
    tone = type
    paint()
    $('play').scrollTop = 0
    if (phase === 'why' && type === 'ok') {
      if (realizador && tools.proofDue()) $('check').focus({ preventScroll: true })
      root.querySelector('.choices button')?.focus({ preventScroll: true })
      if (innerWidth < 741) root.querySelector('.choices')?.scrollIntoView({ block: 'nearest' })
    }
    if (phase === 'win' && innerWidth < 741)
      root.querySelector('.side h2')?.scrollIntoView({ block: 'nearest' })
    if (phase === 'win' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
    if (realizador && tools.proofDue()) return tools.openInquiry()
    if (phase === 'why' && reason < 0) return feedback('Falta escolher uma resposta.')
    if (phase === 'why' && fala.jaTestada(reason))
      return feedback('Essa resposta você já testou. Escolha outra.')
    const falta = phase === 'work' && (!field || m.kind === 'link') && faltaNaMesa(m, S)
    if (falta) {
      marks = []
      return feedback(falta)
    }
    if (field) {
      phase = 'why'
      save()
      paint()
      return
    }
    return transact(async () => {
      clearTimeout(delay)
      await queue.catch(() => {})
      const play = makePlay(),
        reply = await conferindo(() => host.submit(r, play))
      if (life.signal.aborted) return
      dirty = false
      marks = reply.marks || []
      if (reply.passed) {
        book.done[key()] = 1
        book.draft[key()] = { play, feedback: reply.feedback }
        if (realizador) tools.persist()
        else if (r === 0) tools?.rememberOrder()
        result(reply.feedback)
        return feedback(m.success, 'ok')
      }
      const [engano, passo] = escapeText(reply.feedback || m.h).split('\n')
      if (marks.includes('justificar')) {
        phase = 'why'
        fala.limpar()
        save()
        return feedback(forwardMsg(), 'ok')
      }
      // Marca `parte-certa`: a resposta está guardada e falta um passo. Não é engano.
      if (marks.includes('parte-certa')) return feedback(engano, 'hinting')
      if (marks.includes('justificativa'))
        return feedback(fala.erroNaSegunda(reason, engano, helpForReason()))
      phase = 'work'
      reason = -1
      record = snapshot()
      feedback(fala.erroNaMesa(engano, passo, [pistaDaMesa(m, S, marks), vocab[n][2]]))
    })
  }
  function change([a, i, j]) {
    if (phase !== 'work') return

    if (a === 'pick') {
      chosen = chosen === i ? -1 : i
      msg = tone = ''
      paint()
      return
    }
    const old = S.slice()
    const source =
      a === 'place' && chosen >= 0
        ? root.querySelector('[data-do="pick:' + chosen + '"] img')
        : null
    const from = source?.getBoundingClientRect()
    const motionBars = '.bseg i,.supply i b,.avBar i,.fill i,.outbars b,.weights span,.stack i'
    const oldWidths = Array.from($('work').querySelectorAll(motionBars), (k) => [
      k.style.width,
      k.style.flex,
    ])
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

    if (a === 'inc') S[i] += j
    if (a === 'set') S[i] = j
    if (a === 'flip') {
      S[i] = +!S[i]
      if (vision && demo && stage === 3) S[2] = 1
    }
    if (S.join() !== old.join()) {
      antes = null
      historyList.push(old)
      if (historyList.length > 50) historyList.shift()
    }
    msg = tone = ''
    save()
    paint()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('work')
        .querySelectorAll(motionBars)
        .forEach((el, t) => {
          if (!oldWidths[t]) return
          const [width, flex] = oldWidths[t]
          if (width && el.style.width !== width)
            el.animate([{ width }, { width: el.style.width }], {
              duration: 380,
              easing: 'ease-out',
            })
          if (flex && el.style.flex !== flex)
            el.animate([{ flexGrow: parseFloat(flex) }, { flexGrow: parseFloat(el.style.flex) }], {
              duration: 380,
              easing: 'ease-out',
            })
        })

      if (n === 1 && m.kind === 'lab' && a === 'inc') {
        const el = $('work').querySelectorAll('.goods')[i]
        if (j === 1)
          el.querySelector('img:last-child')?.animate(
            [
              { transform: 'translateY(-30px) scale(.7)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 350 },
          )
        else {
          const ghost = document.createElement('img')
          ghost.src = ART[i ? 'backpack' : 'paper']
          ghost.className = 'pic outItem'
          el.append(ghost)
          ghost
            .animate([{ opacity: 1 }, { transform: 'translateY(-38px) scale(.7)', opacity: 0 }], {
              duration: 340,
            })
            .finished.then(() => ghost.remove())
        }
      }
      if (m.kind === 'lab')
        $('work')
          .querySelector('.sumline')
          .animate([{ transform: 'scale(.96)' }, { transform: 'none' }], { duration: 210 })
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
          root.append(flight)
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
    }
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const dest = root.querySelector('[data-do="place:' + i + '"] img')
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
      root.append(ghost)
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
  function logbook() {
    book.entries ??= {}
    if (!book.entries[key()]) {
      let text = ''
      try {
        if (realizador) text = book.notes?.[key()]?.text || ''
        else if (host.attemptId) text = sessionStorage.getItem(noteKey()) || ''
      } catch {}
      book.entries[key()] = {
        text,
        tests: [],
        trials: [],
        opened: Array(4).fill(false),
        audit: Array(4).fill(false),
      }
    }
    return book.entries[key()]
  }
  function snapshot(state = S) {
    if (m.kind === 'lab')
      return (
        m.controls.map((k, i) => k.label + ' · ' + k.show(k.values[state[i]])).join(' / ') +
        ' → ' +
        resultOf(state)
      )
    if (m.kind === 'link')
      return state.map((z, i) => i + 1 + ' · ' + (z < 0 ? '…' : m.rows[z][1])).join(' / ')
    const v = m.visual
    if (m.kind === 'review')
      return v.items.filter((_, i) => state[i]).join(' ') || 'Nenhuma evidência selecionada.'
    return m.calc(state)
  }
  function prediction(final = false) {
    if (r !== 1) return ''
    const [prompt] = m.forecast,
      chosen = logbook().guess,
      correct = m.prediction
    if (final)
      return chosen && correct
        ? '<div class="testSummary"><b>' +
            (m.forecast[chosen] === correct
              ? 'Seu teste confirmou a previsão.'
              : 'O teste mudou sua previsão.') +
            '</b><p>' +
            prompt +
            '</p><div>Minha previsão · ' +
            m.forecast[chosen] +
            '</div><div>Resultado · ' +
            correct +
            '</div><small>' +
            m.detail +
            '</small></div>'
        : ''
    if (phase === 'why')
      return chosen
        ? '<div class="forecast"><b>' +
            prompt +
            '</b><span>Minha previsão · ' +
            m.forecast[chosen] +
            '</span></div>'
        : ''
    const order = [1, 2]
    return (
      '<div class="forecast"><b>' +
      prompt +
      '</b><div class="move">' +
      order
        .map((i) => btn('forecast:' + i, m.forecast[i], bg(chosen === i), pr(chosen === i)))
        .join('') +
      '</div></div>'
    )
  }
  function words() {
    const [word, definition, example] = vocab[n]
    const checklist =
      n === 48
        ? '<fieldset class="auditbox"><legend>Para investigar antes de decidir</legend>' +
          [
            'Quem deve pagar?',
            'Qual produto tem cobertura?',
            'Que limite ainda está livre?',
            'Quando o dinheiro fica disponível?',
          ]
            .map(
              (t, i) =>
                '<label><input type="checkbox" data-audit="' +
                i +
                '" ' +
                (logbook().audit?.[i] ? 'checked' : '') +
                '>' +
                t +
                '</label>',
            )
            .join('') +
          '</fieldset>'
        : ''
    if (quadro)
      quadro.abrir(
        diarioDeTestes(() => ({
          palavra: vocab[n],
          rodada: r + 1 + ' · ' + levels[r],
          previsao: prediction(phase === 'win'),
          extra:
            checklist +
            (vision && r === 2
              ? '<div class="research" id="proofNotes" data-fica hidden></div>'
              : ''),
          rotulo:
            vision && r === 2 ? 'Minha conclusão e as evidências' : 'Minha previsão ou explicação',
          ajuda: 'Use dados fictícios. O texto fica neste navegador e não vale pontos.',
          dica:
            vision && r === 2
              ? 'Concluo que… Os dados mostram… Minha decisão mudaria se…'
              : n === 48
                ? 'Quais condições eu verificaria e por quê?'
                : 'Se eu mudar… espero que… porque…',
          texto: logbook().text,
          testes: testesGuardados(logbook(), { aberta: phase === 'work', mesa: S }),
          agora: snapshot(),
          jaGuardado: logbook().trials?.at(-1)?.join() === S.join(),
          nota: 'Os dois últimos testes ficam aqui. Para comparar, mude só um dado.',
        })),
      )
    else
      $('library').innerHTML =
        `<div class="wordTitle">${pic(DATA[n - 1][1])}<div><small>Caderno de investigação · ${levels[r]}</small><h2 id="word" tabindex="-1" autofocus>${word}</h2></div></div><p>${definition}</p><div class="notepad">${example}</div><section class="journal">${phase === 'win' ? prediction(true) : prediction()}${checklist}${vision && r === 2 ? '<div class="research" id="proofNotes" hidden></div>' : ''}<label for="hyp">${vision && r === 2 ? 'Minha conclusão e as evidências' : 'Minha previsão ou explicação'}</label><small>Use dados fictícios. O texto fica neste navegador e não vale pontos.</small><textarea rows="2" maxlength="280" id="hyp" placeholder="${vision && r === 2 ? 'Concluo que… Os dados mostram… Minha decisão mudaria se…' : n === 48 ? 'Quais condições eu verificaria e por quê?' : 'Se eu mudar… espero que… porque…'}"></textarea><div class="memo"><strong>${snapshot()}</strong>${btn('recordTest', 'Registrar teste', 'example')}</div><small class="keepTwo">Os dois últimos testes ficam aqui. Para comparar, mude só um dado.</small><ol id="savedTests" aria-label="Meus dois últimos testes" aria-live="polite"></ol><div id="compareNote" role="status"></div>${btn('clearTest', 'Excluir último teste', '', 'id="clearTest"')}</section><div class="wordActions">${btn('readWord', ico('Volume2') + ' Ouvir') + btn('close', 'Voltar', 'primary')}</div>`
    if (field) $('library').setAttribute('aria-label', 'Caderno de investigação')
    for (const c of $('library').querySelectorAll('[data-audit]'))
      c.onchange = () => {
        logbook().audit ??= [false, false, false, false]
        logbook().audit[+c.dataset.audit] = c.checked
        save()
      }
    if (r === 2) tools?.mirrorInquiry()
    $('hyp').value = logbook().text
    $('hyp').oninput = () => {
      logbook().text = $('hyp').value
      try {
        if (realizador) tools.persist()
        else if (host.attemptId) sessionStorage.setItem(noteKey(), logbook().text)
      } catch {
        notice('Não foi possível guardar o texto nesta aba.')
      }
    }
    showTests()
    if (!field) return
    $('library').showModal()
    $('library').scrollTop = 0
  }
  $('library').addEventListener('close', () => {
    // Fechou porque o jogo saiu da tela (destroy): não há mais quadro para atualizar.
    if (!$('library') || $('library').open) return
    silence()
    if (realizador) tools.finishProof()
    $('library').removeAttribute('aria-label')
    const predict = $('play').querySelector('[data-do=forecastPage]')
    if (predict && r === 1 && same(S, m.init) && !historyList.length)
      predict.innerHTML =
        ico('BookOpen') + (logbook().guess ? ' Rever previsão' : ' Fazer previsão')
  })
  function adult() {
    if (quadro)
      return quadro.abrir(
        adultoDasMaiores({
          registro: realizador,
          helena: host.artes?.helena,
          jogo: DATA[n - 1][0],
          seAprende: DATA[n - 1][3].replace(
            'Distinguir funções e condições: ',
            'Investigue as condições de ',
          ),
          rodada: r,
          nomeDaRodada: levels[r],
          estrelas: count(n),
          pergunta: m.ask,
        }),
      )
    const heading = realizador ? 'Como praticar' : 'Para a família'
    $('library').setAttribute('aria-label', heading)
    $('library').innerHTML =
      `<h2>${heading}</h2><strong>${n}. ${DATA[n - 1][2]}</strong><p>${DATA[n - 1][3].replace('Distinguir funções e condições: ', 'Investigue as condições de ')}</p><p><b>${realizador ? 'Para pensar' : 'Para conversar'}</b><br>${r === 2 ? m.ask : r === 1 ? 'Que dado você mudou? O que seria preciso verificar fora desta simulação?' : 'Quais são as restrições? Existe outro jeito de cumprir o objetivo?'}</p><p>No caderno, registre uma previsão. Mude uma condição, guarde dois testes e compare. Vale mostrar, falar ou escrever a explicação.</p><p>As estrelas abrem três desafios. A lâmpada dá uma pista, a seta curva desfaz e a seta circular recomeça o desafio. Nas simulações, use Guardar teste e mude um dado para comparar. Ouvir lê a atividade em voz alta.</p><small>Simulação educativa com valores fictícios. O texto livre do caderno fica nesta aba.</small>${btn('close', 'Voltar à atividade', 'primary')}`
    $('library').showModal()
    $('library').scrollTop = 0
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
          b.dataset.do = 'recall:' + i
          b.setAttribute('aria-label', 'Retomar teste ' + (i + 1))
          if (same(S, trial)) {
            b.textContent = 'Atual'
            b.disabled = true
          } else b.textContent = 'Retomar'
          li.append(b)
        }
        return li
      }),
    )
    $('compareNote').textContent = ''
    $('clearTest').hidden = !logbook().tests.length
    compareLog()
  }
  function guardarAntes() {
    const entry = structuredClone(logbook())
    antes = { S, first, phase, reason, historyList, msg, tone, record, gapMode, entry }
  }
  function desfazerRecomecar() {
    if (!antes) return
    book.entries[key()] = { ...antes.entry, text: logbook().text }
    ;({ S, first, phase, reason, historyList, msg, tone, record, gapMode } = antes)
    antes = null
    save()
    paint()
  }
  function run(str) {
    if (busy) return
    if (tools?.action(str)) return
    if (str.startsWith('forecast:') && phase === 'work') {
      const j = +str.slice(-1),
        entry = logbook()
      entry.guess = entry.guess === j ? null : j
      save()
      for (const el of $('library').querySelectorAll('.forecast button')) {
        const active = entry.guess === +el.dataset.do.slice(-1)
        el.classList.toggle('active', active)
        el.setAttribute('aria-pressed', active)
      }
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
      if (field) $('library').querySelector('[data-do=recordTest]').textContent = 'Registrar teste'
      return
    }
    if (str === 'recordTest') {
      const same = !stash()
      showTests()
      save()
      if (field)
        $('library').querySelector('[data-do="recordTest"]').textContent = same
          ? 'Já registrado'
          : 'Registrado ✓'
      return
    }
    const [a, b, c] = str.split(':'),
      i = +b,
      j = +c
    if (demo && (a === 'tell' || a === 'listen')) {
      if (stage === 3) {
        if (speaking) return silence()
        return say(demoText())
      }
      const turnOn = !narrated
      silence()
      narrated = turnOn
      paused = !turnOn
      paint()
      showStep()
      return
    }
    if (['listen', 'readWord', 'readGuess'].includes(a) && speaking) return silence()
    if (a === 'graph') {
      silence()
      gapMode = !gapMode
      paint()
      return
    }
    if (a === 'forecastPage') {
      silence()
      return planAhead()
    }
    if (a === 'transfer' || a === 'payback' || a === 'startPix') {
      if (a === 'transfer') {
        $('credit').value = 28
        $('backVal').value = 0
      }
      if (a === 'payback') $('backVal').value = 8
      if (a === 'startPix') {
        $('credit').value = 0
        $('backVal').value = 0
      }
      pixRefresh()
      return
    }
    if (a === 'pix') {
      silence()
      return pixView()
    }
    if (a === 'files') {
      silence()
      return offerFile()
    }
    if (a === 'table') {
      silence()
      return ledgerView()
    }
    if (a === 'words') {
      silence()
      if ($('library').open) $('library').close()
      return words()
    }
    if (a === 'readGuess' || a === 'readWord') {
      const spoken = [...$('library').querySelectorAll('.forecast button')].map(
        (k) => k.textContent,
      )
      const prompt = r === 1 ? [m.forecast[0], ...spoken] : []
      return say([
        ...(a === 'readWord' ? vocab[n].slice(0, 3) : []),
        ...prompt,
        ...(phase === 'win' && r === 1 ? [m.detail] : []),
      ])
    }
    silence()
    if (a === 'startOver') {
      $('library').close()
      return transact(() => host.restart())
    }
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
    if (a === 'close') {
      if (vision) $('library').className = ''
      return $('library').close()
    }
    if (
      demo &&
      ['listen', 'voice', 'prompt', 'adult', 'pauseDemo', 'demoPrev', 'demoNext'].includes(a)
    ) {
      paused = a === 'pauseDemo' ? !paused : true
      if (a === 'demoPrev' || a === 'demoNext')
        return jumpStep(Math.min(3, Math.max(0, stage + (a === 'demoPrev' ? -1 : 1))))
      paint()
      showStep()
      if (a === 'pauseDemo') return
      if (a === 'voice' || a === 'listen' || a === 'prompt') return say(demoText())
    }
    if (realizador && ['listen', 'prompt', 'voice'].includes(a) && tools.proofDue())
      return say([...fala.partes(), tools.taskR()])
    if (a === 'listen') {
      return say(
        phase === 'why'
          ? [
              m.q,
              ...(m.turn
                ? [...(m.kind === 'pair' ? pairChoices().flat() : []), m.evidence]
                : m.visual.items.filter((_, i) => S[i])),
              m.ask,
              ...reasons(),
              msg,
            ]
          : phase === 'win'
            ? [
                ...new Set([...fala.partes(), painelDoAcerto(m, fala.segunda(), vocab[n][1])]),
                ...(r === 1 && logbook().guess ? [m.detail] : []),
              ]
            : [
                m.q,
                m.goal,
                // Hoje ou depois?: a diferença entregaria o valor que falta descobrir.
                ...readData(m, S).slice(0, n === 26 ? -2 : undefined),
                msg,
              ],
      )
    }
    if (a === 'voice' || a === 'prompt')
      return say(a === 'prompt' ? fala.pergunta() : fala.partes())
    if (a === 'endDemo') return endDemo(true)
    if (a === 'againDemo') {
      const voice = narrated,
        abertura = abrindo
      endDemo(true)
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
    if (a === 'next' && realizador && count(n) === 3 && !host.noNext) {
      const next = tools.routeNext()
      if (next !== null) {
        tools.navigate(next)
        return next ? transact(() => host.open(next)) : leave()
      }
      if (Object.keys(book.done).length === 144) return leave()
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
    if (a === 'hint' && phase === 'win') return
    if (a === 'hint') {
      if (!exploring) {
        host.onHint?.(r)
        if (!field) save()
      }
      feedback(extraAdvice(), 'hinting')
      return
    }
    if (a === 'variant' || a === 'pin') {
      stash()
      logbook().pin = true
      if (a === 'variant') {
        exploring = true
        phase = 'work'
        reason = -1
        record = ''
        historyList = []
        if (r === 1) logbook().guess = null
      }
      msg = tone = ''
      save()
      paint()
      $('play')
        .querySelector('button[data-do^="inc:"]:not(:disabled),.optionStack button')
        ?.focus({ preventScroll: true })
      if (a === 'variant') $('play').scrollTop = 0
      else if (innerWidth < 741)
        root.querySelector('.pinCard')?.scrollIntoView({ block: 'nearest' })
      announceRead(`Teste guardado no ${DIARIO}. Altere um dado para comparar.`)
      return
    }
    if (a === 'unpin') {
      logbook().pin = false
      save()
      paint()
      return
    }
    if (a === 'restart') {
      if (phase === 'win') {
        if (count(n) === 3) return transact(() => host.restart())
        const d = $('library')
        d.setAttribute('aria-label', 'Refazer atividade')
        d.innerHTML =
          '<h2>Voltar à primeira estrela?</h2><p>Uma nova tentativa começa com as três estrelas em branco. Você também pode continuar de onde parou.</p><div class="wordActions">' +
          btn('close', 'Continuar', 'primary', 'autofocus') +
          btn('startOver', 'Refazer') +
          '</div>'
        d.showModal()
        return
      }
      guardarAntes()
      gapMode = n === 44 && r === 1
      logbook().pin = false
      if (r === 1) logbook().guess = null
      reset()
      aoTopo()
      return
    }
    if (a === 'undoRestart') return desfazerRecomecar()
    if (a === 'undo') {
      if (phase === 'why') {
        phase = 'work'
        reason = -1
        record = ''
      } else if (historyList.length) S = historyList.pop()
      chosen = -1
      msg = tone = ''
      save()
      paint()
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
    tmp.innerHTML = labView()[0]
    const old = mostrandoJuros() ? $('inside') : $('work')
    if (mostrandoJuros()) tmp.insertAdjacentHTML('beforeend', graficoDoMes())
    for (const q of [
      '.graficoJuros',
      '.leituraJuros',
      '.aVisual',
      '.bill',
      '.timecase',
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
    if (!same(old, S)) {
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

  const live = document.createElement('div')
  live.id = 'announce'
  live.className = 'screenOnly'
  live.setAttribute('aria-live', 'polite')
  live.setAttribute('aria-atomic', 'true')
  root.append(live)
  listen(root, 'click', (e) => {
    const b = e.target.closest('button[data-do]')
    if (b && !b.disabled) run(b.dataset.do)
  })
  let paused = false,
    narrated = false
  const demoText = () => m.lines[stage]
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
      gapMode,
      scroll: $('play').scrollTop,
    }
    demo = true
    stage = 0
    // Na abertura quem passa os passos é a pessoa.
    paused = abrindo = abertura
    narrated = false
    if (m.curve) gapMode = true
    if (realizador && m.kind === 'pair') {
      const { training } = m
      m = model({ ...m, q: training.q, visual: training }, n, r)
    }
    if (m.kind === 'review') {
      const { training } = m
      m = { ...m, q: training.q, visual: training }
    }
    if (m.kind === 'link')
      m = {
        ...m,
        q: 'Um exemplo com o primeiro bilhete. ' + m.facts[0],
        facts: [m.facts[0]],
        init: [-1],
      }
    reset(false)
    paint()
    $('play').scrollTop = 0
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
    if (field && innerWidth < 741) $('speech').querySelector('span').textContent = demoText()
    $('announce').textContent = 'Exemplo. ' + demoText()
    if (narrated && !paused) {
      const step = stage
      say(demoText(), () => {
        if (!demo || paused || step !== stage || stage === 3) return
        timer = setTimeout(() => {
          if (demo && narrated && !paused && step === stage) jumpStep(stage + 1)
        }, 850)
      })
    }
    if (stage === 3) {
      if (innerWidth < 741) $('play').scrollTop = 0
      return
    }
    const act = m.example[stage],
      el = $('inside').querySelector('[data-do="' + act.join(':') + '"]')
    el?.classList.add('pointer')
    if (el && innerWidth < 741) {
      $('play').scrollTop = 0
      el.scrollIntoView({ block: 'nearest' })
    }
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
    ;({ S, first, phase, historyList, msg, tone, reason, record, chosen, m, gapMode } = saved)
    if (redraw) {
      paint()
      $('play').scrollTop = saved.scroll
      $('play').querySelector('[data-do="demo"]')?.focus({ preventScroll: true })
    }
  }
  function demoPanel() {
    return `<div class="demoBox"><div class="demoHead"><div class="demoProgress">${range(4)
      .map((k) => '<i class="' + (k <= stage ? 'done' : '') + '"></i>')
      .join(
        '',
      )}</div>${btn('tell', ico('Volume2') + (narrated ? ' Com voz' : ' Narrar'), narrated ? 'narrating' : '', pr(narrated) + title(narrated ? 'Desligar narração do exemplo' : 'Ouvir o exemplo passo a passo'))}</div><h2>${demoText()}</h2><div class="move demoKeys">${btn('demoPrev', ico('ChevronLeft'), '', title('Passo anterior') + (!stage ? ' disabled' : ''))}${btn(stage === 3 ? 'againDemo' : 'pauseDemo', stage === 3 ? ico('RotateCcw') + ' Repetir' : paused ? ico('Play') + ' Seguir' : ico('Pause') + ' Pausar')}${btn('demoNext', ico('ChevronRight'), '', title('Próximo passo') + (stage === 3 ? ' disabled' : ''))}</div></div>`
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
    const el = e.target.closest('.pick')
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
      root.append(g)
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
    if (d.el.classList.contains('pick') && target?.closest('[data-do^="place:"]')) {
      chosen = +d.el.dataset.do.split(':')[1]
      run(target.closest('button').dataset.do)
    } else {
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
  const tools = vision
    ? (realizador ? mountRealizador : mountVisionario)({
        state: () => ({ r, phase, demo }),
        levels,
        save,
        feedback,
        resetReason: () => {
          reason = -1
        },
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
        game: () => n,
        active: () => speaking,
        open: (i) =>
          transact(async () => {
            await flush()
            await host.open(i)
          }),
      })
    : null
  if (host.screen === 'janela') {
    listen($('library'), 'close', () => {
      if (!$('library').open) host.onFechar()
    })
    run(host.acao)
  } else enter(host.game, realizador ? (tools.initialLevel() ?? host.level) : host.level)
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
