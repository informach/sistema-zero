import {
  contasDosJuros,
  intermediateModel,
  M,
  partes,
  rodadaDosJuros,
  taxas,
} from './intermediario'
import { investigationLab, investigationModel, investigationSpeech } from './investigacoes'

const cash = M
const num = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const sum = (s) => s.reduce((v, x) => v + x, 0)
const contaUnidades = (x) => num(x) + (x === 1 ? ' unidade' : ' unidades')

// Os painéis calculam o efeito da montagem. O servidor confere a solução da revisão.
export function inventorModel(scene, r, investigating = false) {
  const m = intermediateModel(scene),
    v = m.visual
  switch (m.kind) {
    case 'kit':
      m.calc = (s) => {
        const price = s.reduce((a, x, i) => a + x * v.products[i][2], 0)
        return (
          'Cesta · ' +
          M(price) +
          '    •    ' +
          (price > 35 ? 'Faltam ' : 'Saldo · ') +
          M(Math.abs(35 - price))
        )
      }
      break
    case 'test':
      v.show = (x) => v.readings[x][0]
      v.detail = (x) => v.readings[x][1]
      m.calc = ([x]) => v.readings[x][2]
      break
    case 'compare':
      v.values = (s) => s.map((x, i) => (x < 0 ? null : v.rows[i][3][x]))
      v.show = (val, i) => {
        const unit = v.units[i] || 'R$'
        return val === null
          ? '?'
          : unit === 'mil'
            ? M(val) + ' mil'
            : unit === 'R$'
              ? M(val)
              : num(val) +
                (unit.startsWith('%') ? '' : ' ') +
                (val === 1 ? (unit === 'meses' ? 'mês' : unit.replace(/s$/, '')) : unit)
      }
      m.calc = (s) =>
        s.every((x) => x < 0)
          ? 'Escolha um resultado em cada quadro.'
          : v.values(s).map(v.show).join('   •   ')
      break
    case 'pair':
      m.calc = (s) => s.map((i) => (i < 0 ? '…' : v.cards[i][1])).join('    •    ')
      break
    case 'measure':
      m.calc = ([a, b]) =>
        M(5 * a + 10 * b) + ' de ' + M(45) + ' · ' + (a + b) + (a + b === 1 ? ' nota' : ' notas')
      break
    case 'review':
      m.calc = (s) =>
        (r === 2
          ? ['Nenhuma evidência', '1 de 2 evidências', '2 de 2 evidências', 'Retire uma afirmação.']
          : ['Relatório vazio', 'Uma afirmação', 'Duas afirmações', 'Retire uma afirmação.'])[
          sum(s)
        ]
      break
    case 'payPix':
      m.calc = ([x]) => 'Transferência · ' + M(x * 2) + '   •   Soma dos saldos · R$ 30'
      break
    case 'rent':
      m.calc = (s) => 'Renda · ' + M(sum(s.slice(0, 3)) * 10)
      break
    case 'inspect':
      m.calc = ([mask, y]) => {
        const abertas = v.items.filter((_, i) => mask & (1 << i)).length
        return abertas < v.items.length
          ? abertas + ' de ' + v.items.length + ' pistas abertas'
          : y < 0
            ? 'Agora marque a resposta.'
            : 'Minha resposta · ' + v.answers[y]
      }
      break
    case 'discount':
      m.calc = ([x, y]) =>
        !x
          ? 'Início · ' + M(v.a)
          : y < 0
            ? (investigating ? 'Preço atualizado · ' : 'Novo preço · ') + M(v.b)
            : M(v.b) +
              (v.reverse ? ' + ' : ' − ') +
              M(((y ? v.b : v.a) * taxas(v)[1]) / 100) +
              ' = ' +
              M(v.b + ((v.reverse ? 1 : -1) * (y ? v.b : v.a) * taxas(v)[1]) / 100)
      break
    case 'fraction':
      m.calc = (s) => sum(s) * v.t + ' separadas · ' + (v.a - sum(s) * v.t) + ' restantes'
      break
    case 'growth':
      m.calc = ([x]) =>
        x < 0
          ? 'Escolha a base do segundo mês.'
          : 'Ganho · ' +
            M((v.opts[x] * v.tax) / 100) +
            '    Saldo · ' +
            M(v.prev + (v.opts[x] * v.tax) / 100)
      break
    case 'time':
      m.calc = (s) => sum(s) + ' de 2 planos selecionados'
      break
    case 'power':
      m.calc = ([x]) =>
        M(x * v.b) + '   •   ' + (x * v.b > v.a ? 'Falta ' : 'Sobra ') + M(Math.abs(v.a - x * v.b))
      break
    case 'ledger':
      m.calc = (s) => M(sum(v.arr.map(([value], i) => s[i] * value)))
      break
    case 'shop':
      m.calc = ([x, y]) => 'A · ' + M(v.cost(0, x)) + '     B · ' + M(v.cost(1, y))
      break
    case 'bill':
      m.calc = ([x]) => M(v.c) + ' + ' + x + ' × ' + M(v.b) + ' = ' + M(v.c + x * v.b)
      break
    case 'result':
      m.calc = ([, y]) =>
        y === 0 ? 'Resultado zerado' : (y < 0 ? 'Perda de ' : 'Ganho de ') + M(Math.abs(y))
      break
    case 'race':
      m.calc = ([x]) => 'Diferença · ' + M(v.compound(x) - v.simple(x))
      break
  }
  return investigating ? investigationModel(m) : m
}

export function inventorSpeech(m, s) {
  if (m.investigating) {
    const lines = investigationSpeech(m, s)
    if (lines) return lines
  }
  const v = m.visual
  switch (m.kind) {
    case 'measure':
      return v.labels.map((l, i) => l + '. ' + s[i] + '.')
    case 'test':
      return [v.label, v.rule, m.calc(s)]
    case 'payPix':
      return ['Na conta de Debinha, ' + M(30 - 2 * s[0]) + '. Na loja, ' + M(2 * s[0]) + '.']
    case 'race':
      return [
        'Mês ' +
          s[0] +
          '. Juros simples. ' +
          M(v.simple(s[0])) +
          '. Juros compostos. ' +
          M(v.compound(s[0])) +
          '.',
        ...m.speech.slice(1),
      ]
    case 'inspect':
      return [
        ...v.items.map((t, i) => (s[0] & (1 << i) ? t[1] + '. ' + t[2] : t[1])),
        ...(s[0] === 7 ? v.answers : []),
      ]
    case 'result':
      return [
        m.speech[0],
        ...(s[0] & 1 ? ['Venda no final A por ' + M(v.low) + '.'] : []),
        ...(s[0] & 2 ? ['Venda no final B por ' + M(v.high) + '.'] : []),
      ]
    default:
      return m.speech
  }
}

export const inventorStyles = `
#surface[data-theme="0"],
section[data-theme="0"] {
  --berry: #6b3fd1;
  --dark: #412284;
  --edge: #c1adee;
  --shadow: #b6a3e2;
  --paper: #faf8ff;
  --ground: #eae5fb;
}
#surface[data-theme="2"],
section[data-theme="2"] {
  --berry: #1b5cf3;
  --dark: #0a2a7a;
  --edge: #a9c4ff;
  --shadow: #a9bfe9;
  --paper: #f5f8ff;
  --ground: #dde7fb;
}
#trail {
  background: #f2effd;
}
.mapTop strong,
#goMap span {
  color: #5933ae !important;
}

.instrument{border:2px solid var(--edge);border-radius:24px;background:var(--paper);padding:clamp(14px,2.3vw,28px);display:grid;justify-items:center;gap:18px;width:min(100%,520px)}
.meterTitle{display:flex;align-items:center;justify-content:center;gap:18px}
#work .meterTitle img{width:74px;height:74px}
.meterTitle b{display:block;font-size:clamp(24px,3vw,34px);color:var(--dark)}
.meterTitle small{font-weight:800;font-size:17px}
.blocks{width:100%;display:flex;gap:5px;height:56px}
.blocks i{border:1.5px solid var(--edge);border-radius:8px;background:white;flex:1}
.blocks .painted{background:var(--berry);border-color:var(--dark);box-shadow:inset 0 5px #ffffff48}
.reading{font-weight:850;text-align:center;font-size:clamp(15px,1.65vw,20px);line-height:1.22}
.instrument .stepper b{min-width:124px}
#library .journal{display:grid;gap:8px;text-align:left;margin:12px 0 16px}
.journal label{font-weight:850}
.journal textarea{display:block;width:100%;font:inherit;font-size:16px;padding:10px;border:2px solid var(--edge);border-radius:12px;resize:vertical;color:inherit}
.journal .memo{display:flex;gap:10px;justify-content:space-between;align-items:center;background:var(--paper);border-radius:13px;padding:8px;font-size:15px}
#library .journal button{font-size:15px;flex:none}
.journal ol{display:grid;gap:4px;font-size:15px;margin:0;padding-inline-start:24px;overflow-wrap:anywhere}
.journal li::marker{color:var(--dark);font-weight:bold}
#play #notebook{width:auto;padding-inline:14px;gap:6px}
#play #notebook span{font-weight:800;font-size:16px}
#work .summaries .optionRack button{font-size:clamp(14px,1.4vw,19px);padding:7px 4px;overflow-wrap:anywhere}
#work .summaries .optionRack{grid-template-columns:repeat(3,minmax(0,1fr))}
#work .summaries .boxy{min-width:0}
#work .summaries .optionRack button:only-child{grid-column:1/-1}
#work .report button{line-height:1.22}
#work .moneyrack{max-width:230px}
#play .side h2{line-height:1.21}
@media(max-width:960px){#play #notebook span{display:none}#play #notebook{padding-inline:9px}}
@media(max-width:740px){
.instrument{gap:10px;padding:10px}
.blocks{height:32px;gap:3px}
#work .meterTitle img{width:46px;height:46px}
.journal .memo{flex-direction:column}
#play #notebook{width:44px;padding:0}
#work .summaries .optionRack button{font-size:15px}
#library{max-height:90dvh;overflow-y:auto}
}
@media(prefers-reduced-motion:no-preference){.blocks .painted{animation:riseBlock .22s ease-out}@keyframes riseBlock{from{opacity:.5;transform:translateY(4px)}}}

#play #notebook{display:flex;flex-direction:row;max-width:none;min-width:max-content}
#play #notebook span{line-height:1}
#work .summaries .optionRack{grid-template-columns:1fr}
#work .summaries .optionRack button{font-size:clamp(15px,1.45vw,19px);min-height:44px;padding:6px 3px}
.stock{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;width:100%}
.stock button{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:98px;padding:11px 14px;border:2px solid var(--edge)}
#work .stock img{width:clamp(54px,6vw,85px);height:auto}
.stock b,.stock strong{display:block;font-size:clamp(16px,1.65vw,23px);line-height:1.3}
.stock b{font-size:clamp(15px,1.45vw,21px);color:var(--dark)}
.stock button.active{color:var(--dark);background:var(--ground);border-color:var(--berry)}
.stock svg{width:23px;height:23px;flex:none}
.crate,.reserve{width:100%;display:flex;align-items:center;justify-content:center;gap:12px;padding:10px 14px;border-radius:16px;background:var(--paper);border:2px dashed var(--edge);min-height:78px}
#work .crate img{width:44px;height:44px}
.crate button{padding:4px;min-width:48px}
.reserve{border:2px solid #a1deca;background:#ecfcf4;color:#07533e;justify-content:flex-start}
.reserve.insufficient{color:#8d2b0d;border-color:#ffbc8b;background:#fff4e4}
.reserve strong,.reserve small{display:block;font-weight:850}
.reserve img{width:49px;height:49px}
.predict{color:var(--dark);font-size:15px;line-height:1.25}
#library .journal textarea{font-family:var(--font-nunito,Nunito),sans-serif;font-weight:650}
@media(max-width:1000px){.stock button{gap:3px;padding-inline:8px}.stock svg{width:17px}.crate{gap:6px;padding:6px}}
@media(max-width:740px){.stock{gap:9px}#work .stock img{width:40px}.stock button{min-height:70px;padding:6px;gap:4px}.stock b,.stock strong{font-size:15px}.stock svg{display:none}.stock button.active{box-shadow:inset 0 -4px var(--berry)}.crate{flex-wrap:wrap;min-height:60px}#work .crate img{width:32px;height:32px}.crate button{min-width:44px}.crate b,.crate small{font-size:14px}.reserve{min-height:60px}.reserve img{width:34px;height:34px}#play #notebook{min-width:44px}.predict{font-size:14px}}
#work .stock button.active b{color:inherit}
.robotBox,.pixCheck,.contrastLab,.gainChart{background:var(--paper);border:2px solid var(--edge);border-radius:20px;color:var(--dark);padding:14px 18px}
.robotBox{display:flex;align-items:center;gap:16px;justify-content:center}
#play .robotBox svg{width:clamp(90px,10vw,140px);height:auto;flex:none}
.robotBox b{font:800 clamp(19px,1.8vw,26px)/1.08 var(--font-baloo,Baloo),sans-serif}
.robotBox div div{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.robotBox span{background:#e5e7f1;color:#364264;font-size:16px;font-weight:900;padding:4px 9px;border-radius:12px}
.robotBox .fitted{background:#d1f5e7;color:#005841}.robotBox .over{background:#ffe1c9;color:#872f0d}
.stock button,.crate button{touch-action:none;cursor:grab;user-select:none}
#play .crate button{min-width:46px;min-height:46px}
#play .revisit{outline:3px solid #d45b16;outline-offset:2px;background:#fff4e5}
#play .revisit:focus-visible{outline-color:#10224b}
#compareNote:not(:empty){padding:10px;border-radius:12px;background:#e0f5ff;color:#124377;font-weight:850}
#library .journal #clearTest{width:max-content;max-width:100%;justify-self:end;min-height:40px;color:#782249;background:#fff5fa;border-color:#e4bdd4}
#clearTest[hidden]{display:none!important}
#library #savedTests li{margin-top:4px;padding:7px 10px;border-radius:10px;background:var(--paper)}
#library .journal .memo{overflow-wrap:anywhere}
.contrastLab,.pixCheck,.gainChart{display:grid;gap:9px;font-weight:800}
.pixCheck>div:first-child,.sharelabels{display:flex;justify-content:space-between;gap:10px}
.pixCheck small{text-align:center;font-size:1em}
.contrastLab{font-size:clamp(15px,1.32vw,20px)}
.basketBar,.shares{display:flex;border-radius:10px;background:#e9e8f3;overflow:hidden}
.basketBar span,.shares span{color:white;text-align:center;background:var(--berry);padding:7px 0;font-weight:900;white-space:nowrap}
.basketBar span+span,.shares{background:#126da1}.basketBar{background:#e1e1f1}
.shares span{height:26px}.sharelabels span+span{color:#105583}
#play .gainChart{width:100%;max-width:620px;font-size:clamp(15px,1.42vw,19px);gap:7px}
.gainChart>div{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;align-items:end}
.gainChart>div>div{display:grid;grid-template-rows:auto 42px auto;gap:3px;align-items:end;font-weight:900}
.gainChart>div>div>div{display:flex;align-items:end;justify-content:center;height:100%;border-bottom:2px solid var(--edge)}
.gainChart i{width:55%;border-radius:6px 6px 0 0;background:var(--berry)}
.gainChart .now{background:var(--ground);border-radius:9px}
#play .gainChart small{font-size:clamp(13px,1.14vw,16px)}
#trail .score.complete{background:#fff8da;border-color:#f7bc33}
@media(min-width:741px) and (max-height:810px),(min-width:741px) and (max-width:1040px){
.robotBox,.pixCheck,.contrastLab,#play .gainChart{padding:9px 10px;gap:6px}
#play .robotBox svg{width:94px}
.robotBox span{font-size:14px}
#work:has(.gainChart) .race>div{padding:7px 12px}
#work:has(.gainChart) .race img{width:50px;height:50px}
#work:has(.gainChart){gap:9px}
.gainChart>div>div{grid-template-rows:auto 32px auto}
#inside:has(.contrastLab) .side{gap:11px}
#inside:has(.robotBox) .side{gap:10px}
}
@media(min-width:741px) and (max-height:650px){
#play .gainChart{padding:5px 7px;gap:4px}
#play .gainChart>div>div{grid-template-rows:auto 18px auto}
#work:has(.gainChart) .race>div{padding:6px}
#play #inside:has(.gainChart) .race .fill{height:14px}
}
@media(max-width:740px){
.robotBox,.pixCheck,.contrastLab,#play .gainChart{padding:9px;gap:8px}
#play .robotBox svg{width:74px}
#play .robotBox span{font-size:14px}
#play .gainChart small{font-size:13px}
#play:has(.demoBox) #speech{font-size:15px}
#play .contrastLab{font-size:14px}
.basketBar span{font-size:13px}
#play .pixCheck{font-size:16px}
#play #inside:has(.demoBox){gap:10px}
}
@media(prefers-reduced-motion:no-preference){.robotBox .fitted{animation:pop .22s ease-out}.revisit{animation:pop .2s ease-out}}

#library{padding:18px 22px;max-height:92dvh;scroll-padding-bottom:78px;overscroll-behavior:contain}
#library .journal button,#library .wordActions button{margin:0;font-size:16px;min-height:44px}
#library .wordActions{position:sticky;bottom:-18px;padding:10px 0 16px;background:white;border-top:2px solid var(--ground);z-index:4;margin:0 -3px}
#library .wordActions button{padding:10px 16px}
#library .journal #savedTests li{padding:7px 10px;display:list-item}
#library #savedTests li:after{content:'';clear:both;display:block}
#library .journal #savedTests button{font-size:14px;margin:2px 0 2px 8px;float:right;padding:5px 9px;min-height:38px}
#library .journal #savedTests button:disabled{opacity:1;color:#036045;background:#d5f5ea;box-shadow:none;border-color:#a5dfc7}
#library p{margin:12px 0}
#library .notepad{padding:11px}
#library .journal{margin:10px 0}
#library .wordTitle img{width:58px;height:58px}
#library textarea:focus-visible{outline:3px solid var(--berry)}
#library .wordTitle h2{font-size:clamp(20px,2.1vw,27px)}
#library .journal #clearTest{font-size:14px}
#play:has(.stock) .stock button:hover{border-color:var(--berry)}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
.instrument{width:100%}
#play #inside:has(.robotBox),#play #inside:has(.gainChart){gap:7px}
#play #inside:has(.robotBox) .side,#play #inside:has(.gainChart) .side{gap:7px}
#play #inside:has(.robotBox) .reminder,#play #inside:has(.gainChart) .reminder{font-size:15px;padding-block:5px}
#play .robotBox svg{width:69px}
#play #inside:has(.gainChart) .race{gap:7px}
#play #inside:has(.gainChart) .race .fill{height:14px}
}
@media(max-width:740px){
#play{scroll-padding-bottom:76px}
#play #inside{display:flex;flex-direction:column;align-items:stretch;gap:11px}
#play #inside .side{display:contents}
#play #inside .meta{order:-4}
#play #inside .reminder{order:-3}
#play #inside #work[data-phase="work"]+.side>h2,#play #inside #work[data-phase="win"]+.side>h2{order:-2}
#play #inside #work[data-phase="work"]+.side>.predict{order:-1}
#play #inside .demoBox{order:-2}
#play #inside:has(.demoBox) .meta{display:none}
#play #inside:has(.demoBox) #work:has(.gainChart) .race{gap:5px}
#play .race>div{padding:8px}
#play .race .fill{height:13px}
#play .race .pic{width:44px;height:44px}
#play .race{gap:9px}
#play .gainChart>div>div{grid-template-rows:auto 30px auto}
#play .side h2{text-align:left}
#play #inside .side .meta{width:100%}
#library{padding:14px;font-size:16px}
#library .journal #savedTests li{font-size:14px}
#library .wordActions{bottom:-14px;gap:8px}
#library .wordActions button{font-size:16px;padding-inline:12px}
#library .wordTitle img{width:46px;height:46px}
#library .wordTitle{gap:12px}
#library .journal .memo{flex-direction:row;flex-wrap:wrap}
#play .side .demoBox h2{display:none}
#play .bottom{margin-top:3px}
}
#trail .groupStars{display:block;font:900 14px/1.2 var(--font-nunito,Nunito),sans-serif;letter-spacing:.2px;color:var(--dark);margin:6px auto 0}
#library .wordActions{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch}
#library .wordActions button{width:100%;min-width:0;max-width:none;white-space:nowrap;justify-self:stretch}
#library .wordActions button:before{display:none}
#library #word{outline:none}
#play .scaleRail{position:relative;width:100%;height:55px}
#play .scaleRail .blocks{height:32px;padding:0 12px;gap:4px}
#play .scaleRail .blocks i{height:100%;border-radius:6px}
#adjust{position:absolute;bottom:-10px;left:0;height:46px;width:100%;max-width:none;min-width:0;padding:0;margin:0;cursor:ew-resize;background:transparent;appearance:none;accent-color:var(--berry);touch-action:pan-y;border:none}
#adjust::-webkit-slider-runnable-track{height:7px;background:var(--edge);border-radius:10px}
#adjust::-moz-range-track{height:7px;background:var(--edge);border-radius:10px}
#adjust::-webkit-slider-thumb{appearance:none;width:27px;height:27px;margin-top:-10px;border-radius:50%;background:var(--berry);border:3px solid white;box-shadow:0 0 0 2px var(--dark)}
#adjust::-moz-range-thumb{width:21px;height:21px;border-radius:50%;background:var(--berry);border:3px solid white;box-shadow:0 0 0 2px var(--dark)}
#adjust:focus-visible{outline:3px solid #19338a;border-radius:9px}
@media(max-width:740px){
#trail .groupStars{display:inline;margin-left:12px}
#library .wordActions button{font-size:15px;gap:4px;padding:8px 4px}
#play #inside:has(.gainChart) #work[data-phase=work] .gainChart{padding:5px 7px;gap:4px}
#play #inside:has(.gainChart) #work[data-phase=work] .gainChart>div>div{grid-template-rows:auto 18px auto}
#play #inside:has(.gainChart) #work[data-phase=work] .race .fill{display:none}
#play #inside:has(.gainChart) #work[data-phase=work] .race>div{padding:6px}
#play #inside:has(.gainChart) #work[data-phase=work] .race img{width:32px;height:32px}
#play .gainChart small{font-size:12px}
#play .side:has(.robotBox) .reminder{display:none}
#play .side:has(.robotBox) .robotBox{padding:5px}
#play .robotBox svg{width:58px}
#play .side:has(.robotBox) .reserve{padding:6px 9px}
}
@media(max-width:900px) and (min-width:621px){
#trail .groupStars{font-size:13px}
}
@media(max-width:740px),(max-height:760px){
#play .scaleRail{height:45px}
#play .scaleRail .blocks{height:24px;gap:3px}
}
@media(min-width:621px) and (max-width:800px) and (min-height:960px){
#trail section h2{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin:0 auto 3px}
#trail section .groupStars{margin:0;white-space:nowrap}
#trail section{padding-top:8px;padding-bottom:8px}
#trail .isles{grid-template-rows:repeat(5,minmax(0,1fr));gap:11px}
#trail .stop{font-size:14px;padding-top:3px}
#trail .mapTop #goMap{padding:5px 12px;min-height:44px}
#trail .mapTop #goMap .pic{height:31px}
#trail .mapTop{gap:5px}
#trail .tabs{margin-bottom:0}
#trail{gap:7px}
}
`
export const inventorArt = {
  stickers:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-10 44 46)"><circle cx="44" cy="46" r="32" fill="#fff"/><circle cx="44" cy="46" r="24" fill="#ffd339"/><path d="m44 30 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#fff"/></g><path d="M58 62h36a12 12 0 0 1 12 12v16l-18 20H70a12 12 0 0 1-12-12z" fill="#fff"/><path d="M106 90H94a6 6 0 0 0-6 6v14z" fill="#dce4f4"/><path d="M77 97c-9-6-11-11-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 4-2 9-11 15z" fill="#ff78c1"/></svg>',
  motor:
    'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiBzdHJva2U9IiMxMDFhMzEiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBmaWxsPSIjY2JkNWVmIiBkPSJNODEgNTJoMzJ2MTZIODF6Ii8+PHJlY3QgeD0iMTAiIHk9IjMyIiB3aWR0aD0iMzEiIGhlaWdodD0iNTYiIHJ4PSI5IiBmaWxsPSIjYmRjYmRmIi8+PHJlY3QgeD0iMjIiIHk9IjI0IiB3aWR0aD0iNzEiIGhlaWdodD0iNzIiIHJ4PSIxMyIgZmlsbD0iIzIxZGNjNCIvPjxwYXRoIGQ9Ik0zMyAzOGgyNiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIvPjxwYXRoIGQ9Ik00MCA3NnY4bTEyLTh2OG0xMi04djgiLz48cGF0aCBkPSJNOTIgMzZ2NDgiIC8+PC9zdmc+',
  turbo:
    'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiBzdHJva2U9IiMxMDFhMzEiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBmaWxsPSIjY2JkNWVmIiBkPSJNODEgNTJoMzJ2MTZIODF6Ii8+PHJlY3QgeD0iMTAiIHk9IjMyIiB3aWR0aD0iMzEiIGhlaWdodD0iNTYiIHJ4PSI5IiBmaWxsPSIjYmRjYmRmIi8+PHJlY3QgeD0iMjIiIHk9IjI0IiB3aWR0aD0iNzEiIGhlaWdodD0iNzIiIHJ4PSIxMyIgZmlsbD0iI2ZmOGEzOCIvPjxwYXRoIGQ9Ik0zMyAzOGgyNiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIvPjxwYXRoIGQ9Ik00MCA3NnY4bTEyLTh2OG0xMi04djgiLz48cGF0aCBkPSJNOTIgMzZ2NDgiIC8+PHBhdGggZD0iTTc3IDE3SDYxTDQ3IDQ4aDEzbC0zIDE5IDI1LTMySDY5eiIgZmlsbD0iI2ZmZGMzZSIgc3Ryb2tlLXdpZHRoPSI0Ii8+PC9zdmc+',
  led: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiBzdHJva2U9IiMxMDFhMzEiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNNTEgNjd2NDBtMTgtNDB2MzAiLz48cGF0aCBkPSJNMzMgNjNWNDBhMjcgMjcgMCAwIDEgNTQgMHYyMyIgZmlsbD0iIzNjYmRmYiIvPjxyZWN0IHg9IjI2IiB5PSI2MCIgd2lkdGg9IjY4IiBoZWlnaHQ9IjE0IiByeD0iNiIgZmlsbD0iIzNjYmRmYiIvPjxwYXRoIGQ9Ik00NiA0M3EwLTEzIDExLTE1IiBzdHJva2U9IndoaXRlIiBmaWxsPSJub25lIi8+PC9zdmc+',
  lamp: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiBzdHJva2U9IiMxMDFhMzEiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMTAgMTcpc2NhbGUoLjcyKSI+PHBhdGggZD0iTTUxIDY3djQwbTE4LTQwdjMwIi8+PHBhdGggZD0iTTMzIDYzVjQwYTI3IDI3IDAgMCAxIDU0IDB2MjMiIGZpbGw9IiNmZjcxOTgiLz48cmVjdCB4PSIyNiIgeT0iNjAiIHdpZHRoPSI2OCIgaGVpZ2h0PSIxNCIgcng9IjYiIGZpbGw9IiNmZjcxOTgiLz48cGF0aCBkPSJNNDYgNDNxMC0xMyAxMS0xNSIgc3Ryb2tlPSJ3aGl0ZSIgZmlsbD0ibm9uZSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0MiAxNylzY2FsZSguNzIpIj48cGF0aCBkPSJNNTEgNjd2NDBtMTgtNDB2MzAiLz48cGF0aCBkPSJNMzMgNjNWNDBhMjcgMjcgMCAwIDEgNTQgMHYyMyIgZmlsbD0iI2ZmY2IyMCIvPjxyZWN0IHg9IjI2IiB5PSI2MCIgd2lkdGg9IjY4IiBoZWlnaHQ9IjE0IiByeD0iNiIgZmlsbD0iI2ZmY2IyMCIvPjxwYXRoIGQ9Ik00NiA0M3EwLTEzIDExLTE1IiBzdHJva2U9IndoaXRlIiBmaWxsPSJub25lIi8+PC9nPjwvc3ZnPg==',
}
function robot(s) {
  const [a, b, c, d] = s,
    motor = a + b,
    light = c + d,
    ready = motor === 1 && light === 1
  const steel = '#e4ebfc',
    tone = motor === 1 ? (a ? '#28d9c5' : '#ff9744') : steel,
    eye = light === 1 ? (c ? '#48ccff' : '#ffdd52') : '#76859f'
  return `<div class="robotBox"><svg viewBox="0 0 146 106" aria-hidden="true" fill="${tone}" stroke="#151f3c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cx="73" cy="99" rx="60" ry="5" fill="#d8cff5" stroke="none"/>
 <path d="M73 30V14"/><circle cx="73" cy="10" r="7" fill="${eye}"/>
 <rect x="22" y="73" width="102" height="24" rx="12" fill="#62618b"/>
 <g fill="white">${[36, 60, 86, 110].map((k) => '<circle cx="' + k + '" cy="85" r="6"/>').join('')}</g>
 <rect x="15" y="36" width="116" height="22" rx="8"/>
 <rect x="27" y="21" width="92" height="55" rx="17"/><rect x="38" y="31" width="70" height="33" rx="12" fill="#202748"/>
 <g fill="${eye}" stroke="none"><circle cx="55" cy="46" r="7"/><circle cx="91" cy="46" r="7" fill="${d && !c ? '#ff78c1' : eye}"/></g>
 <path d="${ready ? 'M67 51q6 7 12 0' : 'M68 54h10'}" fill="none" stroke="white" stroke-width="3"/>
 </svg><div><b>${ready ? 'Robô montado' : 'Oficina do robô'}</b><div>${[motor, light].map((num, i) => '<span class="' + (num === 1 ? 'fitted' : num === 2 ? 'over' : '') + '">' + (num === 1 ? '✓ ' : num === 2 ? '2 × ' : '○ ') + (i ? 'Luz' : 'Motor') + '</span>').join('')}</div></div></div>`
}
export function miniLab(n, r, x, v, strip) {
  if (n === 43) {
    const first = r ? 690 : x * 150,
      second = r ? 900 - 9 * x : 1500 - first,
      total = first + second
    const bar = (a, b) =>
      '<div class="basketBar"><span style="width:' +
      a / 16 +
      '%">A · ' +
      M(a) +
      '</span><span style="width:' +
      b / 16 +
      '%">B · ' +
      M(b) +
      '</span></div>'
    if (!r)
      return (
        '<div class="contrastLab"><b>Como ficam os R$ 1.500?</b><div class="shares"><span style="width:' +
        x * 10 +
        '%"></span></div><div class="sharelabels"><span>A · ' +
        M(first) +
        '</span><span>B · ' +
        M(second) +
        '</span></div></div>'
      )
    return (
      '<div class="contrastLab"><b>Antes · R$ 1.500</b>' +
      bar(600, 900) +
      '<b>Agora · ' +
      (total === 1500
        ? 'mesmo preço'
        : M(Math.abs(total - 1500)) + (total > 1500 ? ' a mais' : ' a menos')) +
      '</b>' +
      bar(first, second) +
      '</div>'
    )
  }
  if (n === 41)
    return (
      '<div class="contrastLab"><b>Dinheiro livre antes do aporte · R$ 420</b><div class="shares"><span style="width:' +
      (x * 25) / 4.2 +
      '%"></span></div><div class="sharelabels"><span>Meta · ' +
      M(25 * x) +
      '</span><span>Livre · ' +
      M(420 - 25 * x) +
      '</span></div></div>'
    )
  if (n === 45 && r)
    return (
      '<div class="contrastLab"><b>Meta · 2.200 g úteis</b>' +
      strip(675 * x, 2200) +
      '<span>' +
      (x * 675 > 2200 ? 'Sobram ' : 'Faltam ') +
      num(Math.abs(2200 - 675 * x)) +
      ' g</span></div>'
    )
  return ''
}
export function detail(S, m) {
  const [x, y, z] = S,
    v = m.visual
  switch (m.kind) {
    case 'race':
      return 'Mês ' + x + ' · Simples ' + M(v.simple(x)) + ' · Compostos ' + M(v.compound(x))
    case 'payPix':
      return 'Debinha · ' + M(30 - 2 * x) + ' / Loja · ' + M(2 * x) + ' / Envio · ' + M(2 * x)
    case 'trade':
      return (y ? 'Bola comprada' : x ? 'Pipa vendida' : 'Com a pipa') + ' · ' + m.calc(S)
    case 'basket':
      return m.calc(S) + (S[4] < 0 ? '' : ' · Escolha ' + (S[4] ? 'B' : 'A'))
    case 'time':
      return (
        v.start
          .flatMap((t, i) => (S[i] ? [(i ? 'B' : 'A') + ' · ' + v.unit + ' ' + t] : []))
          .join(' / ') || 'Nenhum plano marcado.'
      )
    case 'rent':
      return x + y + z + ' de 3 salas ocupadas · ' + m.calc(S)
    case 'growth':
      return x < 0 ? 'Sem base escolhida.' : 'Base · ' + M(v.opts[x]) + ' / ' + m.calc(S)
    case 'shop':
      return [x, y]
        .map(
          (value, i) =>
            (i ? 'B' : 'A') +
            ' · ' +
            contaUnidades(value * v.offers[i][0]) +
            ' por ' +
            M(v.cost(i, value)),
        )
        .join(' / ')
    case 'compare':
      return v
        .values(S)
        .map((t, i) => v.rows[i][0] + ' · ' + v.show(t, i))
        .join(' / ')
    case 'pair':
      return S.map((q, i) => v.rows[i] + ' · ' + (q === -1 ? '…' : v.cards[q][1])).join(' / ')
    case 'result':
      return 'Final ' + (v.focus ? 'B' : 'A') + ' · ' + m.calc(S)
    case 'power':
      return x + (x === 1 ? ' livro' : ' livros') + ' · ' + m.calc(S)
    case 'inspect':
      return y >= 0 ? v.answers[y] : m.calc(S)
  }
}
export function inventorBoard({
  n,
  r,
  S,
  m,
  btn,
  bg,
  pr,
  range,
  pic,
  ico,
  demo,
  chosen,
  phase,
  steps,
  title,
  panel,
  strip,
  tokens,
}) {
  const [x, y, z] = S,
    v = m.visual || {},
    a = v.a,
    b = v.b
  let h = '',
    sub = m.calc ? m.calc(S) : '',
    c = ''
  const set = (i, v, l) => btn('set:' + i + ':' + v, l, bg(S[i] === v), pr(S[i] === v))
  switch (m.kind) {
    case 'kit': {
      h =
        '<div class="stock">' +
        v.products
          .map(([img, t, p], i) =>
            btn(
              'flip:' + i,
              pic(img) +
                '<div><strong>' +
                t +
                '</strong><b>' +
                M(p) +
                '</b></div>' +
                ico(S[i] ? 'CircleCheck' : 'Plus'),
              bg(S[i]),
              pr(S[i]) + title((S[i] ? 'Devolver ' : 'Adicionar ') + t + ' · ' + M(p)),
            ),
          )
          .join('') +
        '</div>'
      h +=
        '<div class="crate">' +
        pic('basket') +
        '<b>Minha cesta</b>' +
        (S.some(Boolean)
          ? S.map((x, i) =>
              x
                ? btn('flip:' + i, pic(v.products[i][0]), '', title('Retirar ' + v.products[i][1]))
                : '',
            ).join('')
          : '<small>Escolha as peças</small>') +
        '</div>'
      const saldo = 35 - S.reduce((a, x, i) => a + x * v.products[i][2], 0)
      c =
        (demo ? '' : robot(S)) +
        '<div class="reserve ' +
        (saldo < 5 ? 'insufficient' : '') +
        '">' +
        pic('pig') +
        '<div><small>Reserva de R$ 5</small><strong>' +
        (saldo >= 5 ? 'Protegida' : 'Faltam ' + M(5 - saldo)) +
        '</strong></div></div>'
      break
    }
    case 'test': {
      const ticks = range(v.hi)
        .map((i) => '<i class="' + (i < x ? 'painted' : '') + '"></i>')
        .join('')
      h = `<div class="instrument"><div class="meterTitle">${pic(v.art)}<div><small>${v.label}</small><b>${v.show(x)}</b></div></div>
 <div class="scaleRail"><div class="blocks">${ticks}</div><input type="range" aria-label="${v.label}" id="adjust" min="0" max="${v.hi}" step="1" value="${x}" aria-valuetext="${v.show(x)}"></div>${steps(0, x, v.label, v.lo, v.hi, v.show(x))}
 <div class="reading">${v.detail(x).replaceAll('R$ ', 'R$\u00a0')}</div></div>`
      c =
        '<div class="first">' +
        v.rule +
        '</div>' +
        (!demo ? (m.investigating ? investigationLab : miniLab)(n, r, x, v, strip) : '')
      break
    }
    case 'compare': {
      const vals = v.values(S),
        sameUnit = v.show(2, 0) === v.show(2, 1),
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
              v.show(vals[i], i) +
              strip(
                vals[i] || 0,
                sameUnit && Math.max(...opts) > max / 5 ? max : Math.max(...opts),
              ) +
              '</div><div class="optionRack">' +
              opts
                .map((value, j) =>
                  btn(
                    'set:' + i + ':' + j,
                    v.show(value, i),
                    bg(S[i] === j),
                    pr(S[i] === j) + title(t + ' · ' + v.show(value, i)),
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
          '<div><small>' +
          (r ? 'Antes da troca' : 'Objetivo') +
          '</small><b>' +
          (r ? '9 notas de R$ 5' : 'Ingresso · R$ 30') +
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

    case 'payPix':
    case 'village': {
      const pix = m.kind === 'payPix',
        l = pix ? 30 - 2 * x : x,
        rr = pix ? 2 * x : 12 - x,
        total = l + rr
      const account = (img, name, v) =>
        `<div class="boxy">${pic(img)}<strong>${name} · ${M(v)}</strong>${strip(v, total)}</div>`
      h = `<div class="duo flowAccounts">${account(pix ? 'lia' : 'house', pix ? 'Debinha' : 'Casa A', l)}${account(pix ? 'shop' : 'blueHouse', pix ? 'Loja' : 'Casa B', rr)}</div><div class="move transfers ${pix ? '' : 'reverse'}">${btn('inc:0:-1', ico(pix ? 'ArrowLeft' : 'ArrowRight') + (pix ? ' Devolver R$ 2' : ' Para B · R$ 1'), '', !x ? 'disabled' : '')}${btn('inc:0:1', (pix ? 'Enviar R$ 2 ' : 'Para A · R$ 1 ') + ico(pix ? 'ArrowRight' : 'ArrowLeft'), '', x === (pix ? 15 : 12) ? 'disabled' : '')}</div>`
      if (pix)
        c = `<div class="pixCheck"><div><span>Pedido · R$ 18</span><strong>${x === 9 ? 'Valor exato' : x < 9 ? 'Faltam ' + M(18 - x * 2) : M(x * 2 - 18) + ' a mais'}</strong></div>${strip(x, 9)}<small>${M(l)} + ${M(rr)} = R$ 30</small></div>`
      if (!pix)
        h += '<div class="move">' + set(1, 0, 'Total igual') + set(1, 1, 'Total mudou') + '</div>'
      break
    }
    case 'rent':
      h = `<div class="cards labCards rooms">${range(3)
        .map((i) =>
          btn(
            'flip:' + i,
            pic(S[i] ? 'people' : 'house') +
              '<b>Sala ' +
              (i + 1) +
              '</b>' +
              (S[i] ? 'Alugada' : 'Vazia'),
            bg(S[i]),
            pr(S[i]),
          ),
        )
        .join(
          '',
        )}</div><div class="move">${['Aumentou', 'Ficou igual', 'Diminuiu'].map((t, i) => set(3, i, t)).join('')}</div>`
      break

    case 'race': {
      h =
        `<div class="race">${['Simples', 'Compostos']
          .map((t, i) => {
            const sum = i ? v.compound(x) : v.simple(x)
            return `<div>${pic(i ? 'plant' : 'coin')}<div><strong>${t}</strong><b>${cash(sum)}</b>${strip(sum - a, v.compound(v.round) - a)}<small>Ganho total · ${cash(sum - a)}</small></div></div>`
          })
          .join('')}</div>` + steps(0, x, 'meses', 0, v.round, 'Mês ' + x)
      h +=
        '<div class="gainChart"><b>Quanto os juros compostos renderam a mais?</b><div>' +
        range(4)
          .map((k) => {
            const value = Math.round(100 * (v.compound(k) - v.simple(k)))
            return (
              '<div class="' +
              (k === x ? 'now' : '') +
              '"><small>' +
              (k <= x ? M(value / 100) : '—') +
              '</small><div><i style="height:' +
              (k <= x ? value / 1.02 : 0) +
              '%"></i></div><small>' +
              (k ? 'Mês ' + k : 'Início') +
              '</small></div>'
            )
          })
          .join('') +
        '</div></div>'
      if (!demo)
        c = `<div class="first">Base do ${v.round}º mês</div><div class="move">${v.opts.map((p, i) => set(1, i, cash(p))).join('')}</div>`
      break
    }
    case 'inspect': {
      // Três pistas para abrir. As respostas só aparecem quando as três estão abertas.
      h = `<div class="cards">${v.items
        .map(([art, name, desc], i) => {
          const aberta = x & (1 << i)
          return btn(
            'see:' + (1 << i),
            pic(art) +
              '<strong>' +
              name +
              '</strong>' +
              (aberta ? '<span>' + desc + '</span>' : '<b>Abrir</b>'),
            'pick ' + bg(false) + (aberta ? ' used' : ''),
            pr(aberta) + (aberta ? '' : title('Abrir ' + name)),
          )
        })
        .join('')}</div>`
      if (x === 7)
        c = `<div class="tickets">${v.answers.map((text, i) => btn('set:1:' + i, `<b>${'ABC'[i]}</b><span>${text}</span>${y === i ? ico('Check') : ''}`, y === i ? 'placed' : '', pr(y === i))).join('')}</div>`
      break
    }
    case 'discount': {
      h = `<div class="duo tagmove">${panel('tag', 'Antes', cash(a))}${panel('basket', v.reverse ? 'Com desconto' : 'Com aumento', x ? cash(b) : '—')}</div><div class="move">${btn('set:0:1', x ? (v.reverse ? '✓ Menos ' : '✓ Mais ') + cash(v.inc) : v.reverse ? 'Aplicar desconto de ' + taxas(v)[0] + '%' : 'Aplicar aumento de ' + taxas(v)[0] + '%', bg(x), x ? 'disabled' : '')}</div>${x ? '<strong>Calcular ' + taxas(v)[1] + '% de ' + (v.reverse ? 'aumento' : 'desconto') + ' sobre…</strong><div class="move">' + set(1, 0, cash(a)) + set(1, 1, cash(b)) + '</div>' : ''}`
      c = '<div class="first">' + partes(taxas(v)[1]) + '</div>'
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
    case 'fraction': {
      const ticks = S.filter(Boolean).length
      h = `<div class="boxy collection"><strong>${a} figurinhas · 4 partes iguais</strong><div class="parts">${S.map((val, i) => btn('flip:' + i, pic(['kite', 'ball', 'car', 'bike'][i]) + '<b>' + v.t + '</b><small>25%</small>', bg(val), pr(val) + title(['Pipa', 'Bola', 'Carro', 'Bicicleta'][i] + ' · ' + v.t + ' figurinhas, 25%'))).join('')}</div>${strip(ticks, 4)}<b>${ticks}/4 = ${num(ticks / 4)} = ${ticks * 25}%</b></div>`
      break
    }
    case 'growth': {
      const prev = (V) => cash(V)
      h = `<div class="duo bases">${panel('coin', 'Início', prev(a))}${panel('jar', rodadaDosJuros(v).antes, prev(v.prev))}</div><strong>Base para o ${rodadaDosJuros(v).ganho}</strong><div class="move">${v.opts.map((p, i) => set(0, i, cash(p))).join('')}</div>`
      c = '<div class="first">' + contasDosJuros(v, x) + '</div>'
      if (r === 1)
        c +=
          '<small>Bases testadas · ' +
          (m.investigating
            ? v.opts
                .filter((t, i) => y & (1 << i))
                .map(M)
                .join(' e ') || 'nenhuma'
            : [1, 2, 4].filter((k) => y & k).length + ' de 3') +
          '</small>'
      break
    }
    case 'time': {
      const span = Math.max(...v.start, v.day) + 1
      h = `<div class="timelines"><strong>Prazo · ${v.unit} ${v.day}</strong>${v.start.map((d, i) => btn('flip:' + i, `<div><b>${i ? 'B' : 'A'} · ${v.unit} ${d}</b><small>${S[i] ? '✓ Marcado' : 'Marcar'}${!m.investigating && n === 44 ? ' · ganho possível ' + cash([1, 4][i]) : ''}</small></div><div class="ruler"><i style="left:${(100 * d) / span}%"></i><b style="left:${(100 * v.day) / span}%"></b></div>`, bg(S[i]), pr(S[i]))).join('')}<small>Traço amarelo · prazo &nbsp; ✓ Faixa verde · acesso</small></div>`
      break
    }
    case 'power':
      h = panel(
        'basket',
        x + (x === 1 ? ' livro' : ' livros'),
        tokens(x, 'book') + steps(0, x, 'livros', 0, 15) + strip(x * b, a),
      )
      c =
        '<div class="first">Antes · ' +
        v.old +
        ' livros por ' +
        cash(v.prior) +
        '<br>Hoje · ' +
        cash(b) +
        ' por livro</div>'
      break

    case 'trade': {
      const payment = x === 2 ? v.sale - 1 : v.sale * x,
        bal = v.start + payment - v.p * y
      const owned = y ? 'ball' : x ? 'wallet' : 'kite'
      h = `<div class="store swap"><div class="awning"></div><div class="swapline"><div class="person">${pic('lia')}<b>Debinha</b></div><div class="goods" id="mygoods">${pic(owned)}<b>${y ? 'Minha bola' : x ? 'Meu saldo' : 'Minha pipa'}</b></div><div class="goods" id="othergoods">${pic(y ? 'wallet' : 'ball')}<b>${y ? 'Pago' : cash(v.p)}</b></div><div class="person">${pic('leo')}<b>Dedé</b></div></div>
 <div class="offerline">${!x && r ? btn('set:0:2', pic('shop') + 'Vender por ' + M(v.sale - 1)) : ''}${btn('set:0:' + (x ? 0 : 1), pic('market') + (x ? 'Desfazer venda' : 'Vender por ' + M(v.sale)), x ? 'sold' : '', y ? 'disabled' : '')}${btn('set:1:' + (y ? 0 : 1), pic('ball') + (y ? 'Devolver bola' : 'Comprar por ' + M(v.p)), y ? 'sold' : '')}</div></div>
 <div class="pocket">${pic('wallet')}${bal ? tokens(bal) : '<b>Carteira vazia</b>'}</div>`
      c = `<div class="first">Início · ${M(v.start)}${x ? '<br>Venda da pipa · + ' + M(payment) : ''}${y ? '<br>Compra da bola · − ' + M(v.p) : ''}</div>`
      if (!demo && !x && !r)
        c += btn('barter', ico('ArrowRight') + ' Tentar troca direta', 'example')
      break
    }
    case 'basket':
    case 'ledger':
      h = `<div class="receipts">${v.arr.map(([val, name, img], i) => btn('flip:' + i, pic(img) + '<span>' + name + '<strong>' + (val < 0 ? '−' : '+') + ' R$ ' + Math.abs(val).toLocaleString('pt-BR') + '</strong></span>' + (S[i] ? ico('CircleCheck') : ico('Plus')), bg(S[i]), pr(S[i]))).join('')}</div>`
      if (m.kind === 'basket')
        c =
          '<div class="first">Decisão de compra</div><div class="move">' +
          set(4, 0, 'Loja A') +
          set(4, 1, 'Loja B') +
          '</div>'
      break
    case 'shop':
      h = `<div class="duo">${v.offers
        .map(
          ([u, p, f], i) =>
            `<div class="boxy ${z === i ? 'chosen' : ''}"><strong>Loja ${i ? 'B' : 'A'}</strong><div class="packGoal">${range(
              v.need,
            )
              .map(
                (k) => '<i class="' + (S[i] * u > k ? 'filled' : '') + '">' + pic(v.fruit) + '</i>',
              )
              .join(
                '',
              )}${S[i] * u > v.need ? '<b>+' + (S[i] * u - v.need) + '</b>' : ''}</div><b>${u} por R$ ${p}</b><small>${cash(p / u)} por unidade</small><small>Entrega · R$ ${f}</small>${steps(i, S[i], i ? 'unidades de B' : 'pacotes de A', 0, 7, S[i] + (i ? ' un.' : ' pac.'))}<b>${u * S[i]} un. · R$ ${v.cost(i, S[i])}</b>${set(2, i, z === i ? '✓ Minha loja' : 'Escolher ' + (i ? 'B' : 'A'))}</div>`,
        )
        .join('')}</div>`
      break
    case 'weeks':
      h = panel(
        v.art || 'bike',
        'Meta · ' + cash(a),
        strip(b + x * v.d, a) +
          '<b>' +
          cash(b + x * v.d) +
          ' no cofrinho</b>' +
          (v.unit === 'meses'
            ? steps(0, x, 'meses', 0, 8, x + (x === 1 ? ' mês' : ' meses'))
            : steps(0, x, 'semanas', 0, 8, x + ' sem.')),
      )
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
        v.c ? 'Entrada · ' + cash(v.c) : 'Sem entrada',
        `<div class="months">${range(Math.max(v.a, x))
          .map((i) => `<b class="${i < x ? 'checked' : ''}">${i < x ? cash(b) : '—'}</b>`)
          .join('')}</div>` +
          steps(0, x, 'parcelas', 0, Math.max(6, v.a), x + (x === 1 ? ' parcela' : ' parcelas')),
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
  }
  if (m.kind === 'link' && phase !== 'work')
    sub = m.facts
      .map((t, i) => '<span class="summaryPair">' + t + ' <b>→ ' + m.rows[S[i]][1] + '</b></span>')
      .join('')
  return [h + '<div class="sumline">' + sub + '</div>', c]
}
