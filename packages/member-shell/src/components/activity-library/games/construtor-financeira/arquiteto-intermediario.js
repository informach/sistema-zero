import {
  arquitetoAdvancedGames,
  arquitetoIntermediateGames,
  realizadorAdvancedGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioIntermediateGames,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import IC from '../vila/icons.json'
import { advancedChart, advancedStyles, mountSearch } from './arquiteto-avancado'
import {
  experiments as advancedExperiments,
  calculateAdvanced,
} from './arquiteto-avancado-calculos'
import { M, model, num, pct, readData } from './arquiteto-intermediario-calculos'
import { usarEscalaDoJogo } from './escala-do-dinheiro'
import {
  faltaNaMesa,
  manterValoresInteiros,
  montarFala,
  painelDoAcerto,
  paraVoz,
  pistaDaMesa,
} from './fala-das-maiores'
import { realizadorStyles } from './realizador'
import { mountAdultAdvanced, stylesRA } from './realizador-avancado'
import { EXPERIMENTOS_RA } from './realizador-avancado-casos'
import { mountStudy, stylesRI } from './realizador-intermediario'
import { CASOS_DO_REALIZADOR } from './realizador-intermediario-casos'
import adultCases from './realizador-intermediario-cenarios.json'
import { mountEvidence } from './realizador-intermediario-evidencias'
import { visionStyles } from './visionario'
import { investigationIndex, mountAdvanced, stylesVA } from './visionario-avancado'
import { EXPERIMENTOS_VA } from './visionario-avancado-casos'
import { chartVi, experimentVI, mountNotebook, stylesVI } from './visionario-intermediario'
import defaultCases from './visionario-pratica.json'

const same = (a, b) => a.join() === b.join()
const styles = `
.evo,.prices,.deadlines,.splitset,.target,.tradeZone,.bags{width:100%;color:#152b4f;font:850 clamp(14px,1.28vw,19px)/1.2 var(--font-nunito,Nunito),sans-serif;position:relative}
.evo>div:first-child,.target>div:first-child,.bookBuy,.moneyRail,.bags,.prices,.splitset>div,.deadlines>div,.soldGoods,.soldGoods>div{display:flex;align-items:center;gap:8px;justify-content:space-between}
.evo>div:first-child b,.deadlines b{color:var(--dark)}.evo strong,.deadlines strong{color:#006b55}
.evo>svg{width:100%;height:clamp(102px,15vh,167px);display:block;overflow:visible}
.evo{width:min(100%,60vh);margin:auto}
.evo .dotSeek{position:absolute;inset:24px 0 0;display:flex;justify-content:space-between}
#play .dotSeek button{min-width:0;flex:1;padding:0;box-shadow:none;border-radius:8px;opacity:1;background:transparent;border:0}
#play .dotSeek button:hover,#play .dotSeek button:focus-visible{background:#397aff18}
.prices>div,.target,.tradeZone,.deadlines,.splitset{border-radius:15px;padding:14px;background:#f5f8fe;border:1.5px solid #d3def2}
.prices>div{flex:1;text-align:center;padding:12px 0}.prices>div:last-child{background:#e9faf5;border-color:#83cfbb}.prices svg{width:22px;color:var(--berry)}.prices b{display:block;font-size:1.3em;margin-top:6px}
.soldGoods>div{flex:1;min-width:0}.soldGoods>div+div{border-left:1px solid #adbfdd;padding-left:12px}
.tradeZone .goods{display:flex;align-items:center;justify-content:flex-start;position:relative;min-height:37px;gap:1px;flex:1}.tradeZone .goods img{width:clamp(29px,3.5vw,46px);height:38px;object-fit:contain}.tradeZone .goods img+img{margin-left:-14px}.tradeZone .goods span{color:#566989;font-size:.95em}
.tradeZone{padding:7px 14px}.moneyRail{margin-top:7px;justify-content:flex-start;gap:4px}
.moneyRail i{display:grid;place-items:center;font-size:.82em;font-style:normal;color:#533302;background:white;border:1.5px dashed #a1b2cd;width:min(7.5%,36px);height:25px;border-radius:7px}
.moneyRail .filled{background:#ffda55;border:2px solid #e3951f;box-shadow:0 2px #bf7914}.moneyRail .free{background:#89f0bc;border-color:#19976b;color:#084732;box-shadow:0 2px #077a57}
.bookBuy{margin-top:9px;border-radius:10px;padding:3px 10px;background:#e2ebfa;justify-content:flex-start}.bookBuy .pic,.target .pic{height:35px;width:35px}.bookBuy.can{background:#d2f9e6;color:#075841}.bookBuy small{margin-left:auto}
.target .fill{height:18px;margin-top:12px}.target strong{color:var(--dark)}
.splitset>div{gap:3px}.splitset i{flex:1;height:38px;border-radius:5px;box-shadow:inset 0 -3px #13204430}.batchA{background:var(--berry)}.batchB{background:#159374}.splitset span,.splitset small{display:block;text-align:center;margin-top:8px}
.deadlines>div{gap:3px;margin-bottom:12px}.deadlines i{flex:1;background:#dce6f5;padding:9px 0;border-radius:6px;font-style:normal}.deadlines{display:flex;justify-content:space-between;text-align:center;flex-wrap:wrap}.deadlines>div{width:100%}.deadlines i.credit{color:white;background:var(--berry)}.deadlines i.use{border-bottom:6px solid #048a64}
.bags{justify-content:center}.bags>div{display:grid;place-items:center;font-size:.85em;opacity:.25;min-width:16%;background:#d9e5fb;border-radius:10px;padding:4px}.bags .on{opacity:1;background:#e1f3ff}.bags .pic{width:37px;height:37px}
.stamp{padding:2px 6px;border-radius:6px;background:var(--ground);color:var(--dark);margin-right:6px;font-weight:950}
#work .outbars>div{grid-template-columns:minmax(186px,44%) 1fr}
#trail .mapTop div:first-of-type strong{letter-spacing:.005em}
@media(max-width:1000px){.soldGoods>div{flex-wrap:wrap;justify-content:center}.tradeZone .goods img{width:29px;height:29px}.tradeZone .goods{min-height:30px}.soldGoods b{white-space:nowrap}.tradeZone{padding:6px 8px}.evo>svg{height:auto}.prices{gap:3px}.prices svg{width:16px}.prices b{font-size:1.05em}}
@media(max-width:740px){.splitset i{height:26px}.moneyRail i{height:22px}.moneyRail{gap:2px}.bags .pic{width:25px;height:25px}.bags{gap:4px}.tradeZone .goods img{width:25px;height:25px}.tradeZone .goods img+img{margin-left:-13px}.tradeZone{font-size:13px}.bookBuy .pic{height:25px;width:25px}.bookBuy{margin-top:6px;padding:3px 4px}.soldGoods{gap:4px}.soldGoods>div+div{padding-left:4px}.prices>div span{font-size:12px}.prices b{font-size:.98em}#work .outbars>div{grid-template-columns:minmax(150px,53%) 1fr}#work .outbars strong{font-size:14px}.evo{font-size:13px}}
@media(prefers-reduced-motion:no-preference){.tradeZone .filled,.bags .on,.deadlines .credit{animation:aiRise .22s ease-out}@keyframes aiRise{from{transform:translateY(4px);opacity:.5}}}


#play .evo>svg{height:auto;max-height:13.6vh}
#play .evo{width:min(100%,54vh);margin:0 auto}
.trial{padding:14px;background:var(--paper);border:1px solid var(--edge);border-radius:18px;display:grid;gap:10px;text-align:center;color:#15294f;font:800 17px/1.25 var(--font-nunito,Nunito),sans-serif}
.trial section,.trial .adjust{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:9px}
.trial .adjust{grid-template-columns:auto 1fr auto}
.trial p{margin:0!important;font-size:15px!important;color:#334968}
.trial section>div{display:grid;gap:8px;border:1px solid var(--edge);padding:14px 6px;border-radius:13px;background:white;align-self:stretch}
.trial section>div:last-child{background:#dcf8ee;border-color:#60c3ab;color:#055847}
.trial section span{font-weight:1000;font-size:1.3em}
.trial svg{width:23px;height:23px}
#trialRange{width:100%;accent-color:var(--berry);cursor:pointer;height:34px}
.trial button{width:46px;height:44px;display:grid;place-items:center}
.trial output{color:var(--dark);font-size:1.25em}
@media(min-width:741px) and (max-width:820px){#play .evo{width:min(100%,405px)}#play .evo svg{max-height:95px}#play .evo{font-size:13px}#play .evo .dotSeek{inset:16px 0 0}}
@media(max-width:740px){.trial{padding:10px;font-size:14px}.trial section{gap:4px}.trial .adjust output,.trial section span{font-size:1.08em}#work .evo{max-width:100%}}


#trail button.score{cursor:pointer;gap:5px;white-space:nowrap;min-width:0}
#trail .score .down{font-size:17px;color:#28599a;line-height:1;margin-top:-6px}
#trail .mapTop{gap:10px}
#play .controlsA.cmp1 .controlA,#play .controlsA.cmp1 .headline{align-items:center;justify-content:center}
#play .controlsA.cmp1 .ticks{display:none!important}
#play .controlsA.cmp1 .headline{display:flex!important;flex-direction:column!important;gap:5px}
#play .controlsA.cmp1 .labRange{display:none!important}
#play .controlsA.cmp1 .controlA{display:flex!important;flex-direction:column;gap:10px}
#play .controlsA.cmp1 .moveA{margin:0;width:100%}
#play .controlsA.cmp1 .headline .pic{height:clamp(52px,8vh,76px)}
#play .controlsA.cmp1 .moveA button{min-height:44px;min-width:44px}
#work .bookBuy:not(.can){background:#e6edf9;color:#244175}
.bookBuy small{font-weight:900;font-size:.92em}
#play .tradeZone .goods{display:flex;align-items:center;gap:0}
#play .tradeZone .goods .outItem{position:absolute;left:15%}
#play .tradeZone .goods span{font-size:.92em}
#play .moneyRail{justify-content:flex-start}
#play .moneyRail span{white-space:nowrap}
#work .revisit{outline:2px solid #bf4e1a;outline-offset:1px}
#work button.revisit{background:#fff4e5;color:#732e09;border-color:#bf4e1a;box-shadow:0 3px #bf4e1a}
#work .report button.revisit i{background:#913c0d;color:white}
#play .evo.chart2{width:100%;max-width:635px;position:relative;display:grid;gap:6px}
.chart2>section{display:grid;grid-template-columns:max-content 1fr;gap:9px;margin-right:10px}
.chart2 .axisY{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end;height:clamp(72px,10.4vh,108px);padding:2px 0;line-height:1.15;font-size:clamp(11px,1.05vw,15px);color:#435578;font-variant-numeric:tabular-nums}
.plot2{position:relative;padding-bottom:18px}
.plot2>svg{display:block;width:100%;height:clamp(72px,10.4vh,108px)}
#play .plot2 button{position:absolute;top:0;bottom:0;display:flex;align-items:end;justify-content:center;transform:translateX(-50%);border:none;min-width:0;padding:0;margin:0;border-radius:6px;box-shadow:none;background:transparent;color:#304669;font-size:13px;min-height:40px;height:auto}
#play .plot2 button span{display:grid;place-items:center;width:23px;height:20px;border-radius:6px;line-height:1}
#play .plot2 button.at span{background:var(--berry);color:#fff}
#play .plot2 button:hover,#play .plot2 button:focus-visible{background:#3261b617}
#play .pinCard.pinCompare{display:grid;gap:6px;padding:10px}
#play .pinCompare .diffLine{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#play .pinCompare .diffLine>div{display:grid;align-content:start;gap:3px;background:white;border-radius:10px;padding:8px;color:#182953;font-size:15px}
#play .pinCompare .diffLine>div:last-child{background:#d4f6e9;color:#065849}
#play .pinCompare .diffLine small{font-size:13px}
#play .pinCompare .diffLine b{font-size:15px;line-height:1.15}
#play .pairResult section{display:grid;gap:6px;border-top:1px solid var(--edge);padding:10px 0;text-align:left;font-size:clamp(15px,1.4vw,20px);font-weight:800}
#play .pairResult section b{display:flex;gap:8px;align-items:center;color:#066453}
#play .pairResult svg{width:20px;height:20px}
#library .contextLine{font-size:16px;line-height:1.3;color:#173460;font-weight:800;margin:0 0 10px;padding-bottom:10px;border-bottom:1px solid var(--edge)}
#library .sourcesLab{display:grid;gap:12px}
#library .sourcesLab section,.savedCase{padding:14px;border-radius:16px;background:var(--paper);border:1px solid var(--edge);text-align:left}
#library .sourcesLab section>small{display:block;font-weight:900;color:var(--dark);margin-bottom:8px;font-size:15px}
#library .sourcesLab p,#library .savedCase p{margin:12px 0 0;font:800 17px/1.28 var(--font-nunito,Nunito),sans-serif;color:#243857}
#library .filePick{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#library .filePick button{border-radius:12px;margin:0;padding:6px;min-height:44px;font-size:16px;line-height:1.12}
#library .filePick button.active{background:var(--berry);border-color:var(--berry);color:white}
#library .savedCase{margin-bottom:12px}
#library .savedCase button{font-size:14px;padding:7px 10px;margin:12px 0 0}
#library .stats2{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#library .stats2>div{display:grid;gap:6px;background:#e6eeff;color:#16429f;padding:12px;text-align:center;border-radius:14px;font:850 16px var(--font-nunito,Nunito),sans-serif}
#library .stats2>div:nth-child(2){background:#e0f7ed;color:#00614d}
#library .stats2>div:nth-child(3){background:#f1e9ff;color:#582b98}
#library .stats2 strong{font:850 22px var(--font-baloo,Baloo),sans-serif}
#library .trackList h3{font:800 21px var(--font-baloo,Baloo),sans-serif;color:#15377d;margin:20px 0 10px}
#library .trackList .trackRow{display:grid;grid-template-columns:34px 1fr auto;align-items:center;padding:7px 10px;gap:9px;min-height:48px;width:100%;border-radius:13px;text-align:left;font-size:16px;margin:9px 0}
#library .trackRow b{background:#e6efff;color:#144ca4;display:grid;place-items:center;border-radius:9px;font-size:14px;min-height:30px}
#library .trackRow strong{color:#905300}
#library:has(.sourcesLab) .wordActions,#library .trialKeys{display:flex;justify-content:space-between;gap:8px}
#library:has(.sourcesLab) .wordActions button,#library .trialKeys button{font-size:16px;padding:7px 12px;min-height:44px;flex:1}
#library #trialRange{width:100%;max-width:none}
@media(max-height:790px) and (min-width:741px){#play .cmp1 .headline .pic{height:51px!important}#play .cmp1 .controlA{gap:3px!important}#play .cmp1 .moveA button{min-height:38px!important}#play .chart2>section{margin-bottom:0}.plot2 svg,.chart2 .axisY{height:70px}}
@media(max-width:900px){#trail .mapTop strong{font-size:11px}#play .pairResult section{font-size:15px;gap:4px;padding:7px 0}}
@media(max-width:740px){#play .controlsA.cmp1 .headline .pic{height:43px}#play .controlsA.cmp1 .controlA{gap:6px;padding:8px}#play .controlsA.cmp1 .moveA button{min-width:38px;min-height:38px}#play .controlsA.cmp1 .headline strong{font-size:14px}#play .evo.chart2>div:first-child{font-size:13px}.chart2 .axisY{font-size:10px}#library .stats2{gap:4px}#library .stats2>div{padding:9px 2px;gap:3px;font-size:13px}#library .stats2 strong{font-size:17px}#library .trackList .trackRow{font-size:14px;gap:5px}#library .sourcesLab section{padding:10px}#library .filePick button,#library .sourcesLab p{font-size:15px}#library:has(.sourcesLab) .wordActions button,#library .trialKeys button{font-size:14px;padding:4px}#library:has(.sourcesLab) .wordActions svg,#library .trialKeys svg{display:none}#play .plot2 button{font-size:11px}#play .plot2 button span{width:20px}.moneyRail i{min-width:0}.moneyRail span{font-size:11px}.tradeZone b,.tradeZone small{font-size:12px}#trail .score .down{display:none}#play .cmp1 .controlA .moveA{gap:2px}}
@media(max-width:365px){#trail .mapTop{gap:5px}#play .controlsA.cmp1 .moveA button{min-width:32px}#library .stats2>div{font-size:11px}#library .trackList .trackRow{grid-template-columns:25px 1fr auto}#library .sourcesLab section{padding:8px}#library .filePick button{font-size:13px}}
@media(prefers-reduced-motion:reduce){*{animation-duration:0s!important;transition:none!important;scroll-behavior:auto!important}}


#library h2[tabindex="-1"]:focus{outline:0}
#work .bookBuy.limit{background:#ffeadb;color:#8e360b}
#work .tradeZone:has(.limit)+.readingA+.sumline{color:#8e360b;background:#fff6f0;border-color:#e8986c}
#library .savedCase p+p{border-top:1px solid var(--edge);padding-top:10px}
@media(max-width:740px){
 #play #work .controlsA:has(.labRange) .controlA .headline{margin:0}
 #play #work .controlsA:has(.chart2) .headline{min-height:0}
 #play #work:has(.chart2) .controlA .moveA:has(b){display:flex;justify-content:space-between;width:100%;gap:2px}
 #play #work:has(.chart2) .controlA .moveA button{min-width:36px;width:36px;padding:4px}
 #play #work:has(.chart2) .controlA .moveA b{font-size:14px}
 #play #work:has(.chart2) .controlA .headline{min-height:57px}
 #play #work:has(.chart2) .controlA{gap:2px;padding:7px}
 #play #work:has(.chart2) .controlA .moveA{min-height:39px}
 #play #work:has(.chart2) .controlA .labRange{margin:0}
 #play #work:has(.chart2)[data-phase=win] .moveA:has(b){justify-content:center}
}
@media(max-height:810px) and (min-width:741px){#play #work:has(.chart2) .controlA{padding-block:7px}#play #work:has(.chart2) .headline .pic{height:38px}}

`
// As duas edições compartilham o tabuleiro, o caderno, o áudio e o ciclo de tentativas.
export function mountInvestigation(element, host, images, baseStyles, escapeText) {
  const adultAdvanced = host.tier === 'realizador-avancado'
  const realizador = adultAdvanced || host.tier === 'realizador-intermediario'
  const practice = realizador ? adultCases : defaultCases
  const visionAdvanced = adultAdvanced || host.tier === 'visionario-avancado'
  const advanced = visionAdvanced || host.tier === 'arquiteto-avancado'
  const vision = realizador || visionAdvanced || host.tier === 'visionario-intermediario'
  // Os testes dos casos próprios (revisão de 22/12/2026): o intermediário do Visionário (`true`) e o do
  // Realizador (a tabela dele); o Arquiteto e os avançados seguem com os testes de antes.
  const casosDoVisionario =
    host.tier === 'visionario-intermediario' ||
    (host.tier === 'realizador-intermediario' && CASOS_DO_REALIZADOR)
  let bonus = false
  const games = adultAdvanced
    ? realizadorAdvancedGames
    : realizador
      ? realizadorIntermediateGames
      : visionAdvanced
        ? visionarioAdvancedGames
        : vision
          ? visionarioIntermediateGames
          : advanced
            ? arquitetoAdvancedGames
            : arquitetoIntermediateGames
  const DATA = games.map((g) => [g.title, g.img, g.words[0], g.original, g.skill])
  const vocab = [null, ...games.map((g) => g.words)]
  const evidenceSets = [null, ...games.map((g) => g.sources)]

  const ART = {
    ...images,
    ...Object.fromEntries(
      Object.entries({
        coop: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><path d="M15 28h90v75H15z" fill="#ffd15a"/><rect x="8" y="15" width="104" height="29" rx="7" fill="#25c38f"/><path d="M42 103V63h36v40M60 64v36M9 104h102" fill="#fff"/><text x="60" y="34" font-size="14" font-weight="bold" text-anchor="middle" textLength="94" lengthAdjust="spacingAndGlyphs" font-family="sans-serif" fill="#0f1a33" stroke="none">COOPERATIVA</text></svg>',
        laptop:
          '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" stroke="#132647" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect fill="#2765eb" x="24" y="24" width="72" height="54" rx="7"/><rect fill="#eaf2ff" x="32" y="32" width="56" height="38" rx="3"/><path fill="none" d="M42 44h24M42 56h34"/><path fill="#ffd15a" d="M10 82h100l-8 16H18z"/><path fill="none" d="M50 90h20"/></svg>',
        moto: '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" stroke="#132647" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><circle fill="#8fa3c7" cx="28" cy="82" r="18"/><circle fill="#8fa3c7" cx="92" cy="82" r="18"/><circle fill="#fff" cx="28" cy="82" r="7"/><circle fill="#fff" cx="92" cy="82" r="7"/><path fill="none" d="M92 82 78 34h-12"/><path fill="#2765eb" d="M28 82l12-28h40l6 16-20 16H46z"/><path fill="#ffd15a" d="M22 46h34l6 12H34z"/><circle fill="#fff" cx="84" cy="44" r="6"/></svg>',
        cinemaRA:
          '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" stroke="#132647" stroke-width="4" stroke-linejoin="round"><rect fill="#2765eb" x="12" y="40" width="96" height="62" rx="9"/><path fill="#fff" d="M12 40h96v16H12z"/><path fill="#193256" d="M22 40h16L25 56H12zM52 40h16L55 56H39zM82 40h16L85 56H69z"/><g transform="rotate(-14 12 40)"><rect fill="#fff" x="12" y="24" width="96" height="16" rx="3"/><path fill="#193256" d="M12 24h16l10 16H22zM42 24h16l10 16H52zM72 24h16l10 16H82z"/></g><path d="M50 65l24 13-24 14z" fill="#ffca2c" stroke="#102350"/></svg>',
        gamepad:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#121e37" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7964ff" d="M18 33 Q25 18 43 25 Q60 31 78 25 Q98 20 104 40 L114 83 Q113 103 98 98 L77 80 H43 L22 98 Q1 101 7 76Z"/><path fill="#f5fafc" stroke-width="3" d="M26 44h9v-9h10v9h9v10h-9v9H35v-9h-9Z"/><circle cx="76" cy="54" r="7" fill="#ffca34"/><circle cx="93" cy="40" r="7" fill="#f9749c"/></svg>',
        novel:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#121e37" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="15" y="14" width="84" height="96" rx="8" fill="#ebf8ff"/><path d="M19 91H95V107H22Q12 102 19 91Z" fill="white"/><path d="M16 98V21Q16 10 27 10H101V90H27Q16 90 16 98Z" fill="#ffa829"/><path d="M30 12V88M44 28H84"/><path d="M66 38L72 50L86 52L76 63L78 76L66 69L53 76L55 62L46 52L59 50Z" fill="#fff3ab" stroke-width="3"/></svg>',
      }).map(([k, v]) => [k, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v)]),
    ),
  }
  const life = new AbortController()
  const root = element.shadowRoot || element.attachShadow({ mode: 'open' })
  root.innerHTML =
    '<style>' +
    baseStyles +
    styles +
    (visionAdvanced
      ? advancedStyles +
        visionStyles +
        stylesVI +
        stylesVA +
        (adultAdvanced ? realizadorStyles + stylesRI + stylesRA : '')
      : vision
        ? visionStyles + stylesVI + (realizador ? realizadorStyles + stylesRI : '')
        : advanced
          ? advancedStyles
          : '') +
    '</style><div id="surface"><main id="trail" hidden></main><main id="play" hidden></main><dialog id="library"></dialog><div id="notice" role="status" hidden></div></div>'
  manterValoresInteiros(root, life.signal)
  const frame = root.getElementById('surface')
  const field = host.screen === 'field'
  if (field) frame.classList.add('field')
  const book = structuredClone(host.progress)
  const scrolls = [0, 0]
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
  function decisionFiles() {
    const d = $('library'),
      info = (bonus && practice[n - 1].sources) || evidenceSets[n],
      entry = logbook()
    d.setAttribute('aria-label', 'Investigar o caso')
    const lines = [info.slice(1, 5), info.slice(5)]
    const idx = entry.probe?.slice() || [0, 0]
    d.innerHTML =
      '<div class="wordTitle">' +
      pic(DATA[n - 1][1]) +
      '<div><small>Cenário fictício · ' +
      n +
      '</small><h2 tabindex="-1" autofocus>' +
      info[0] +
      '</h2></div></div><p>' +
      m.ask +
      '</p><div class="sourcesLab">' +
      lines
        .map(
          (block, i) =>
            '<section><small>' +
            (i ? 'Outra pista' : 'O que muda') +
            '</small><div class="filePick">' +
            block
              .slice(0, 2)
              .map((k, j) => '<button data-source="' + i + '-' + j + '">' + k + '</button>')
              .join('') +
            '</div><p aria-live="polite"></p></section>',
        )
        .join('') +
      '</div><div class="wordActions">' +
      btn('readFile', ico('Volume2') + ' Ouvir') +
      btn('capture', ico('BookOpen') + ' Registrar') +
      btn('close', 'Decidir', 'primary') +
      '</div>'
    function view() {
      for (const [i, section] of [...d.querySelectorAll('.sourcesLab section')].entries()) {
        section.querySelectorAll('button').forEach((b, j) => {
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
        section.querySelector('p').textContent = lines[i][idx[i] + 2]
      }
      d.querySelector('[data-do=capture]').innerHTML = ico('BookOpen') + ' Registrar'
    }
    view()
    d.querySelector('[data-do=capture]').onclick = () =>
      retain(lines.map((a, i) => a[idx[i]] + ' · ' + a[idx[i] + 2]).join(' '))
    d.querySelector('[data-do=readFile]').onclick = () =>
      speaking
        ? silence()
        : say([info[0], m.ask, ...lines.flatMap((a, i) => [a[idx[i]], a[idx[i] + 2]])])
    d.showModal()
    d.scrollTop = 0
  }
  function syncProof() {
    if (logbook().verified && msg.startsWith(ANTES)) {
      msg = ''
      $('speech').querySelector('[data-resposta]')?.remove()
    }
    if (adultAdvanced) return notebook.adult.syncProof()
    if (visionAdvanced) {
      const out = $('proofResult')
      if (!out) return
      const checked = logbook().verified
      $('check').innerHTML = checked ? ico('Check') + ' Conferir' : ico('Search') + ' Investigar'
      const e = logbook(),
        line = checked && !e.lastVerified ? e.previousCase : e.savedCase
      out.hidden = false
      out.replaceChildren()
      if (line) {
        const head = document.createElement('b')
        head.textContent = checked ? 'Teste conferido' : 'Registro ainda sem validação'
        const copy = document.createElement('span')
        copy.textContent = line
        out.append(head, copy)
      } else if (checked)
        out.textContent = 'Teste conferido nesta tentativa. Você pode refazer a investigação.'
      else
        out.textContent = experiments[n]
          ? 'Teste a mudança e registre o resultado.'
          : 'Compare as fichas e registre a nova condição.'

      return
    }

    const out = $('proofResult')
    if (!out) return
    const line = logbook().savedCase
    out.hidden = !line
    out.replaceChildren()
    if (line) {
      const head = document.createElement('b')
      head.textContent = 'Meu último registro'
      const copy = document.createElement('span')
      copy.textContent = line
      out.append(head, copy)
    }
  }
  function retain(line) {
    const e = logbook()
    if (e.savedCase !== line) {
      e.previousOn = e.savedOn
      e.savedOn = bonus
      e.previousCase = e.savedCase || ''
      e.savedCase = line
      keepCase()
    }
    syncProof()
    const b = $('library').querySelector('[data-do=capture]')
    b.textContent = 'Registrado ✓'
    b.setAttribute('aria-live', 'polite')
    announceRead('Teste registrado no caderno.')
  }
  function comparePanel() {
    if (adultAdvanced && r === 2) return notebook.adult.comparePanel()
    if (realizador && r === 2) return proof.comparePanel()
    const entry = logbook(),
      d = $('library')
    if (!entry.savedCase) return
    const s = document.createElement('section')
    s.className = 'savedCase'
    s.innerHTML =
      '<b>Meu teste de hipótese</b><p></p><button type="button">Excluir registro</button>'
    s.querySelector('p').textContent = entry.savedCase
    if (entry.previousCase) {
      s.querySelector('b').textContent = 'Meus dois últimos testes'
      const item = document.createElement('p')
      item.textContent = 'Antes · ' + entry.previousCase
      s.querySelector('p').textContent = 'Agora · ' + entry.savedCase
      s.querySelector('p').before(item)
      s.querySelector('button').textContent = 'Excluir o mais recente'
    }
    s.querySelector('button').onclick = () => {
      if (visionAdvanced) {
        entry.verified = entry.lastVerified = !!entry.previousVerified
        entry.previousVerified = false
      }
      entry.savedOn = entry.previousOn
      entry.savedCase = entry.previousCase || ''
      delete entry.previousCase
      if (visionAdvanced) save()
      syncProof()
      keepCase()
      s.remove()
      comparePanel()
      ;(d.querySelector('.savedCase button') || $('hyp')).focus()
    }
    d.querySelector('.journal').prepend(s)
  }
  function openSummary() {
    const d = $('library')
    d.setAttribute('aria-label', 'Meu percurso')
    const j = range(48)
      .map((i) => 1 + i)
      .filter((i) => count(i) !== 3)
    const active = j.filter((i) => range3.some((r) => book.draft[i + '-' + r]) || count(i))
    const todo = j.filter((i) => !active.includes(i))
    const done = range(48)
      .map((i) => i + 1)
      .filter((i) => count(i) === 3)
    function list(ids, t) {
      if (!ids.length) return ''
      return (
        '<section><h3>' +
        t +
        ' · ' +
        ids.length +
        '</h3>' +
        ids
          .map((i) =>
            btn(
              'resumeGame:' + i,
              '<b>' +
                i +
                '</b><span>' +
                DATA[i - 1][0] +
                '</span><strong aria-label="' +
                count(i) +
                ' de 3 estrelas">' +
                range3.map((k) => (won(i, k) ? '★' : '☆')).join('') +
                '</strong>',
              'trackRow',
            ),
          )
          .join('') +
        '</section>'
      )
    }
    d.innerHTML =
      '<div class="wordTitle">' +
      pic('ztalk') +
      (realizador
        ? '<div><small>Realizador · '
        : vision
          ? '<div><small>Visionário · '
          : '<div><small>Arquiteto · ') +
      (advanced ? 'Avançado' : 'Intermediário') +
      '</small><h2 tabindex="-1" autofocus>Meu percurso</h2></div></div><div class="stats2">' +
      levels
        .map(
          (k, i) =>
            '<div><b>' +
            k +
            '</b><strong>' +
            range(48).filter((j) => won(j + 1, i)).length +
            ' / 48</strong></div>',
        )
        .join('') +
      '</div><p>Escolha uma atividade para voltar à estrela em que parou.</p><div class="trackList">' +
      list(active, 'Em andamento') +
      list(todo, 'Para começar') +
      list(done, 'Concluídas') +
      '</div><div class="wordActions single">' +
      btn('close', 'Voltar ao mapa', 'primary') +
      '</div>'
    if (advanced && !vision) mountSearch(d, active, done, { $, ico, games })
    d.showModal()
    d.scrollTop = 0
  }
  // O nome do botão da terceira estrela segue o que ele abre: o teste com o controle ou as fontes do caso.
  function temTeste() {
    if (!vision || advanced) return Boolean(experiments[n])
    const teste = experimentVI(n, experiments, bonus, casosDoVisionario)
    return Boolean(teste && (proof || !evidenceSets[n]))
  }
  function trialTools() {
    const d = $('library'),
      entry = logbook(),
      el = $('trialRange')
    const [label, items, initial, format, result, fn] =
      vision && !advanced ? experimentVI(n, experiments, bonus, casosDoVisionario) : experiments[n]
    const more = d.querySelector('.wordActions')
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
      )
    const refresh = () => {
      if (vision) silence()
      entry.axis = +el.value
      keepCase()
      button.innerHTML = ico('BookOpen') + ' Registrar'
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
  }
  function comparePreview() {
    if (m.kind !== 'lab') return ''
    const e = logbook(),
      old = e.trials?.at(-1)
    if (!e.pin || !old) return ''
    const pieces = m.controls
      .map((c, i) =>
        S[i] !== old[i]
          ? '<span>' +
            c.label +
            ' · ' +
            c.show(c.values[old[i]]) +
            ' → ' +
            c.show(c.values[S[i]]) +
            '</span>'
          : '',
      )
      .join('')
    const sameTest = same(old, S)
    return (
      '<section class="pinCard pinCompare"><div><b>Teste guardado</b>' +
      btn('unpin', '×', '', title('Ocultar comparação')) +
      '</div>' +
      (sameTest
        ? '<span>Mude um dado para comparar os resultados.</span>'
        : pieces +
          '<div class="diffLine"><div><small>Antes</small><b>' +
          m.calc(old) +
          '</b></div><div><small>Agora</small><b>' +
          m.calc(S) +
          '</b></div></div>') +
      '</section>'
    )
  }

  const experiments = advanced
    ? host.tier === 'visionario-avancado'
      ? EXPERIMENTOS_VA
      : adultAdvanced
        ? EXPERIMENTOS_RA
        : advancedExperiments
    : {
        1: [
          'Preço do livro',
          [25, 28, 30, 32, 35],
          2,
          M,
          'Saldo após a venda',
          (v) => M(32 - v),
          'R$ 32 recebidos − preço do livro',
        ],
        4: [
          'Movimento de amanhã',
          [-20, -10, 0, 10, 20],
          3,
          M,
          'Caixa após o movimento',
          (v) => M((realizador ? 770 : 270) + v),
          realizador
            ? 'R$ 770 de hoje + movimento com sinal'
            : 'R$ 270 de hoje + movimento com sinal',
        ],
        5: [
          'Frete de A',
          [8, 9, 10, 11, 12, 13, 14],
          2,
          M,
          'Total de A',
          (v) => M(40 + v),
          'Total de B fixo em R$ 52. Em A, some o frete a R$ 40.',
        ],
        6: [
          'Último aporte',
          [0, 5, 10, 15, 20, 25],
          5,
          M,
          'Acumulado',
          (v) => M(95 + v),
          'R$ 95 disponíveis + último aporte',
        ],
        7: [
          'Base da seleção',
          [40, 60, 80, 100, 120],
          1,
          num,
          'Peças vendidas',
          (v) => num(v * 0.25),
          '25% das peças da base escolhida',
        ],
        8: [
          'Desconto em reais',
          [10, 18, 20, 22, 25],
          3,
          M,
          'Preço final',
          (v) => M(220 - v),
          'R$ 220 menos o desconto',
        ],
        9: [
          'Base do mês 2',
          [180, 200, 220, 240],
          1,
          M,
          'Juros no mês 2',
          (v) => M(v * 0.1),
          'Base escolhida × 10%',
        ],
        10: [
          'Retirada após o mês 1',
          [0, 5, 10, 15, 20],
          0,
          M,
          'Juros no mês 2',
          (v) => M((220 - v) * 0.1),
          '10% sobre o que restou de R$ 220',
        ],
        11: [
          'Juros da parcela',
          [0, 4, 8, 10, 12, 16],
          0,
          M,
          'Amortização',
          (v) => M(60 - v),
          'R$ 60 da parcela menos a parte de juros. Sem outros encargos.',
        ],
        12: [
          'Alta da cesta',
          [0, 6, 9, 12, 15, 18],
          1,
          pct,
          'Cestas equivalentes',
          (v) => num(112 / (100 + v)),
          'R$ 112 divididos pelo novo preço da cesta de R$ 100',
        ],
        15: [
          'Parte da alta que veio de juros',
          [0, 1, 2, 3, 4, 5],
          0,
          M,
          'Taxa sobre o saldo inicial',
          (v) => pct((100 * v) / 10),
          'Só os juros divididos pelos R$ 10 iniciais. O restante da alta de R$ 5 é aporte no fim do período.',
        ],
        18: [
          'CDI do período',
          [4, 5, 6, 7, 8, 9, 10, 11, 12],
          6,
          pct,
          'Taxa do contrato',
          (v) => pct(1.1 * v),
          'Um período · 110% da taxa DI',
        ],
        19: [
          'Saque antes do aniversário',
          [0, 50, 100, 150, 200, 250, 300],
          2,
          M,
          'Saldo que cumpre o ciclo',
          (v) => M(300 - v),
          'Um depósito de R$ 300, sem outras movimentações.',
        ],
        23: [
          'Distribuição',
          [0, 2, 4, 6, 8, 10],
          4,
          M,
          'Resultado bruto',
          (v) => M(56 + v - 60),
          'R$ 56 da venda + distribuição − R$ 60 da compra',
        ],
        25: [
          'Tarifa',
          [0, 1, 2, 3, 4, 5, 6, 7, 8],
          6,
          M,
          'Variação real',
          (v) => pct(((112 - v) / 106 - 1) * 100),
          'Saldo de R$ 112 menos tarifa. Divida por R$ 106 e compare com uma cesta inteira.',
        ],
        26: [
          'Meses até receber R$ 242',
          [0, 1, 2, 3, 4],
          2,
          num,
          'Equivalente hoje',
          (v) => M(242 / 1.1 ** v),
          'Para voltar um mês, divida por 1,10. Repita para cada mês.',
        ],
        27: [
          'Mensalidades de A',
          [1, 2, 3, 4, 5, 6],
          2,
          num,
          'Custo de A',
          (v) => M(48 + 6 * v),
          'R$ 48 com frete + R$ 6 por mês. B custa R$ 62.',
        ],
        28: [
          'Montante',
          [300, 312, 324, 336, 348],
          3,
          M,
          'Taxa do período',
          (v) => pct(((v - 300) / 300) * 100),
          'Subtraia os R$ 300 aplicados e divida o ganho por R$ 300.',
        ],
        33: [
          'Meses pagos',
          [0, 12, 24, 36, 48, 60, 72],
          4,
          num,
          'Parcelas restantes ao todo',
          (v) => num(Math.max(0, 60 - v) + 240 - v),
          'Duas séries simultâneas, com 60 e 240 parcelas.',
        ],
        40: [
          'Distribuição da cota',
          [0, 2, 4, 6, 8, 9, 10],
          5,
          M,
          'Resultado bruto',
          (v) => M(74 - 80 + v),
          'R$ 74 da venda + distribuição − R$ 80 da compra',
        ],
        41: [
          'Meta Selic anual',
          [7, 7.5, 8, 8.5, 8.6, 9, 10],
          2,
          pct,
          'Adicional antes da TR',
          (v) => (v > 8.5 ? '0,5% ao mês' : pct(v * 0.7) + ' ao ano¹'),
          'Depósitos novos. ¹ A referência anual precisa ser passada para o mês. Observe quando a unidade muda.',
        ],
        42: [
          'Organização dos emissores',
          ['Mesmo grupo', 'Grupos independentes'],
          0,
          String,
          'Total dentro dos limites',
          (v) => (v === 'Mesmo grupo' ? 'R$ 250 mil' : 'R$ 270 mil'),
          'R$ 180 mil e R$ 90 mil elegíveis. Teto de R$ 250 mil por grupo, limite global livre.',
        ],
        43: [
          'Prazo em meses',
          [4, 5, 6, 7, 8, 9, 10],
          4,
          num,
          'Aporte mínimo mensal',
          (v) => M(Math.ceil(100000 / v) / 100),
          'R$ 1.000 divididos pelo prazo. Arredonde para cima ao centavo.',
        ],
        44: [
          'Base de juros',
          ['Inicial', 'Atualizada'],
          1,
          String,
          'Saldo em seis meses',
          (v) => M(v === 'Inicial' ? 1060 : 1000 * 1.01 ** 6),
          'R$ 1.000 a 1% ao mês, sem novos movimentos.',
        ],
        45: [
          'Alta dos preços',
          [0, 5, 8, 10, 12, 15],
          1,
          pct,
          'Variação real',
          (v) => pct((110 / (100 + v) - 1) * 100),
          'O saldo cresce 10%. Compare o fator 1,10 com o fator dos preços.',
        ],
        46: [
          'Atraso em meses',
          [0, 1, 2, 3, 4],
          0,
          num,
          'Crédito disponível',
          (v) => 'Mês ' + (8 + v),
          'O crédito estava previsto para o mês 8 e a conta vence no mês 9.',
        ],
        47: [
          'Perda por pacote',
          [0, 2, 5, 10, 15, 20],
          0,
          pct,
          'Peso útil de três pacotes',
          (v) => num(2250 * (1 - v / 100)) + ' g',
          'Compare o peso útil com 2.200 g. Cada pacote pesa 750 g antes das perdas.',
        ],
        48: [
          'Alta após a perda',
          [0, 10, 15, 20, 25, 30],
          0,
          pct,
          'Preço recuperado',
          (v) => M(1200 * (1 + v / 100)),
          'A alta parte de R$ 1.200. A meta é recuperar o preço de R$ 1.500.',
        ],
      }
  function tryIt() {
    const [label, items, initial, format, result, fn, note] =
        vision && !advanced
          ? experimentVI(n, experiments, bonus, casosDoVisionario)
          : experiments[n],
      d = $('library')
    d.setAttribute('aria-label', 'Teste de hipótese')
    d.innerHTML =
      '<div class="wordTitle">' +
      pic(DATA[n - 1][1]) +
      '<div><small>Teste de hipótese · ' +
      n +
      '</small><h2 tabindex="-1" autofocus>O que muda?</h2></div></div><p>' +
      m.ask +
      '</p><div class="trial"><label for="trialRange">' +
      label +
      '</label><div class="adjust"><button id="fewer" aria-label="Valor anterior">' +
      ico('Minus') +
      '</button><output id="liveValue"></output><button id="more" aria-label="Próximo valor">' +
      ico('Plus') +
      '</button></div><input type="range" id="trialRange" min="0" max="' +
      (items.length - 1) +
      '" value="' +
      initial +
      '"><section><div><small>Referência</small><b>' +
      format(items[initial]) +
      '</b><span>' +
      fn(items[initial]) +
      '</span></div>' +
      ico('ArrowRight') +
      '<div aria-live="polite"><small>Meu teste</small><b id="nextValue"></b><span id="nextAnswer"></span></div></section><b>' +
      result +
      '</b><p>' +
      note +
      '</p></div><div class="wordActions">' +
      btn('resetTry', 'Restaurar') +
      btn('close', 'Decidir', 'primary') +
      '</div>'
    if (vision && !advanced) {
      if (!realizador) d.querySelector('.wordActions').dataset.trial = '1'
      d.querySelector('.trial section').insertAdjacentHTML('afterend', '<div id="viCompare"></div>')
      d.querySelector('.wordActions').insertAdjacentHTML(
        'afterbegin',
        btn('readTestVI', ico('Volume2'), '', 'aria-label="Ouvir teste"'),
      )
    }
    const el = $('trialRange')
    function apply() {
      const i = +el.value,
        v = items[i]
      $('liveValue').textContent = $('nextValue').textContent = format(v)
      $('nextAnswer').textContent = fn(v)
      if (vision && !advanced)
        $('viCompare').innerHTML = chartVi(n, v, bonus, realizador ? 770 : 270, casosDoVisionario)
      el.setAttribute('aria-valuetext', format(v))
      $('fewer').disabled = i === 0
      $('more').disabled = i === items.length - 1
    }
    el.oninput = apply
    $('fewer').onclick = () => {
      el.stepDown()
      apply()
    }
    $('more').onclick = () => {
      el.stepUp()
      apply()
    }
    d.querySelector('[data-do=resetTry]').onclick = () => {
      el.value = initial
      apply()
    }
    apply()
    d.showModal()
    d.scrollTop = 0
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
    if (vision)
      d.querySelector('.wordActions').insertAdjacentHTML(
        'afterbegin',
        btn('pixRecord', 'Registrar no caderno'),
      )
    $('credit').oninput = $('backVal').oninput = pixRefresh
    pixRefresh()
    d.showModal()
    d.scrollTop = 0
  }
  function pixRefresh() {
    if (vision)
      $('library').querySelector('[data-do=pixRecord]').textContent = 'Registrar no caderno'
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
      btn('words', ico('BookOpen') + ' Caderno') +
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
  const mapa = adultAdvanced
    ? 'realizador-avancado'
    : realizador
      ? 'realizador-intermediario'
      : visionAdvanced
        ? 'visionario-avancado'
        : vision
          ? 'visionario-intermediario'
          : 'arquiteto-' + (advanced ? 'avancado' : 'intermediario')
  /** O nome que a criança lê, com a matéria e a ordem. */
  const nome = libraryLearnerName('educacao-financeira-' + mapa)
  const groups = [
    [1, 5, advanced ? 'Valor e consumo' : 'Feira e consumo'],
    [6, 5, 'Metas e taxas'],
    [11, 4, 'Crédito e preços'],
    [15, 5, 'Poupar e investir'],
    [20, 5, 'Ativos e riscos'],
    [25, 4, 'Valor e decisão'],
    [29, 5, 'Regras e prazos'],
    [34, 4, 'Emissão e proteção'],
    [38, 5, 'Carteiras e limites'],
    [43, 6, 'Laboratórios'],
  ]
  // O Visionário e o Realizador têm jogos próprios (25/12/2026): as partes do mapa levam o nome dos assuntos.
  const partesDaFaixa = {
    'visionario-intermediario': [
      'Valor e consumo',
      'Salário, metas e juros',
      'Crédito, preços e PIB',
      'Poupar e investir',
      'Ativos e riscos',
      'Imposto e decisão',
      'Regras e escolhas',
      'Proteção e câmbio',
      'Carteiras e contas de casa',
      'Trabalho, cartão e negócios',
    ],
    'visionario-avancado': [
      'Valor e receita',
      'Metas, taxas e atrasos',
      'Crédito e preços',
      'Poupar e investir',
      'Ativos e riscos',
      'Custo e decisão',
      'Risco e tempo',
      'Proteção e desgaste',
      'Cotas, dólar e prazos',
      'Compras, títulos e golpes',
    ],
    'realizador-intermediario': [
      'Compras e contas',
      'Metas e juros',
      'Crédito e preços',
      'Poupar e investir',
      'Ativos e riscos',
      'Valor, oferta e imposto',
      'Regras, dívida e prazos',
      'Emissão e dívida',
      'Carteiras e rescisão',
      'INSS, Pix e aluguel',
    ],
    'realizador-avancado': [
      'Valor e consumo',
      'Metas e taxas',
      'Crédito e preços',
      'Poupar e investir',
      'Ativos e riscos',
      'Valor e decisão',
      'Dívidas, regras e prazos',
      'Proteção e aposentadoria',
      'Carteiras e MEI',
      'Previdência, INSS e crédito',
    ],
  }[host.tier]
  partesDaFaixa?.forEach((nome, i) => {
    groups[i][2] = nome
  })
  const pages = ['Fundamentos', 'Aplicações'],
    levels = advanced
      ? ['Investigar', 'Comparar', 'Defender']
      : ['Explorar', 'Comparar', 'Argumentar']
  const btn = (act, body, cls = '', other = '') =>
    `<button data-do="${act}" class="${cls}" ${other}>${body}</button>`
  const title = (t) => `title="${t}" aria-label="${t}"`,
    range = (k) => Array.from({ length: k }, (_, i) => i),
    range3 = range(3)
  // O passo que vem antes da segunda pergunta na terceira estrela do Realizador e do Visionário avançado.
  // Fica embaixo da pergunta e sai quando os registros estão no caderno.
  const ANTES = 'Antes de responder, '
  function forwardMsg() {
    if (r !== 2 || phase !== 'why') return ''
    if (adultAdvanced || proof)
      return (adultAdvanced ? logbook().verified : proof.readyRI())
        ? ''
        : ANTES + 'registre as duas condições no caderno.'
    return visionAdvanced && !bonus && !logbook().verified
      ? ANTES + 'investigue a mudança e registre um teste.'
      : ''
  }
  function labEvidence() {
    return advanced && (n === 1 || n === 43) ? snapshot() : m.evidence
  }
  // Na segunda pergunta, o caso continua à vista (24/12/2026): o enunciado, o que a pessoa decidiu e o
  // resultado. Sem isso, a conta pedia números que já tinham saído da tela. A pergunta fica no balão.
  function casesCard() {
    const topo = (nome, classe) =>
      '<div class="evidenceFile ' +
      classe +
      '"><div>' +
      pic(DATA[n - 1][1]) +
      '<strong>' +
      nome +
      '</strong></div><p>' +
      m.q +
      '</p>'
    if (m.kind === 'pair')
      return (
        topo('Suas decisões', 'pairResult') +
        m.visual.rows
          .map(
            (row, i) =>
              '<section><span>' +
              String.fromCharCode(65 + i) +
              ' · ' +
              row +
              '</span><b>' +
              ico('Check') +
              m.visual.cards[S[i]].slice(1).join(' · ') +
              '</b></section>',
          )
          .join('') +
        '</div>'
      )
    return (
      topo('O caso que você conferiu', 'resultFile') +
      '<b>' +
      ico('Check') +
      labEvidence() +
      '</b></div>'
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
    tab = n > 24 ? 1 : 0,
    chosen = -1,
    historyList = [],
    phase = '',
    msg = '',
    tone = '',
    first = null,
    reason = -1,
    demo = false,
    saved,
    timer,
    record = '',
    stage = 0
  const fala = montarFala(() => ({ m, S, phase, reason, msg, tone, field, bonus }))
  const key = () => n + '-' + r,
    won = (j, i) => !!book.done[j + '-' + i],
    count = (j) => range3.filter((i) => won(j, i)).length

  function keepCase() {
    if (!demo) syncVI()
    if (!host.attemptId || demo) return
    if (realizador) return
    const { probe, axis, savedCase, previousCase } = logbook()
    try {
      sessionStorage.setItem(
        noteKey() + '.testes',
        JSON.stringify({ probe, axis, savedCase, previousCase }),
      )
    } catch {
      notice('Não foi possível guardar a investigação nesta aba.')
    }
  }
  function makePlay() {
    const entry = logbook()
    return {
      mechanic: realizador ? 'fin_realizador' : vision ? 'fin_visionario' : 'fin_arquiteto',
      values: [...S],
      proving: phase === 'why',
      reason,
      ...(r === 1 && entry.guess ? { guess: entry.guess } : {}),
      ...(n === 22 ? { audit: entry.audit, opened: entry.opened } : {}),
      ...(realizador && r === 2
        ? {
            investigation: adultAdvanced
              ? Number(!!entry.previousCase) + 2 * Number(!!entry.savedCase)
              : proof.mask(),
          }
        : {}),
      ...(!adultAdvanced && visionAdvanced && r === 2 && entry.verified
        ? { investigation: entry.investigation }
        : {}),
      trials: entry.trials.map((t) => [...t]),
    }
  }
  function save() {
    if (!demo) syncVI()
    if (bonus || exploring || demo || phase === 'win') return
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

  function noteKey() {
    return (
      (realizador
        ? adultAdvanced
          ? 'zero.realizador.avancado.rodada.'
          : 'zero.realizador.intermediario.rodada.'
        : visionAdvanced
          ? 'zero.visionario.avancado.rodada.'
          : vision
            ? 'zero.visionario.intermediario.rodada.'
            : advanced
              ? 'zero.arquiteto.avancado.'
              : 'zero.arquiteto.intermediario.') +
      host.attemptId +
      '.' +
      key()
    )
  }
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
    if (realizador)
      for (const b of $('library').querySelectorAll('[data-do=hearGoals],[data-do=readRI]')) {
        b.innerHTML = ico(on ? 'Pause' : 'Volume2')
        b.setAttribute('aria-label', on ? 'Parar narração' : 'Ouvir instrução')
      }
    speaking = on
    const reader = $('library').querySelector(
      '[data-do="readWord"],[data-do="readGuess"],[data-do="readFile"],[data-do="readTestVI"],[data-do^="speakProject"],[data-do="hearFilm"],[data-do="hearQuiz"]',
    )
    if (
      reader &&
      (visionAdvanced || realizador) &&
      (['readTestVI', 'hearFilm', 'hearQuiz'].includes(reader.dataset.do) ||
        (realizador && reader.classList.contains('cross')))
    ) {
      reader.innerHTML = ico(on ? 'Pause' : 'Volume2')
      const label = on
        ? 'Parar narração'
        : reader.dataset.do === 'readTestVI'
          ? 'Ouvir o teste'
          : reader.dataset.do === 'hearQuiz'
            ? 'Ouvir questão'
            : 'Ouvir instruções'
      reader.setAttribute('aria-label', label)
      reader.title = label
      reader.setAttribute('aria-pressed', String(on))
    } else if (reader) reader.innerHTML = ico(on ? 'Pause' : 'Volume2') + (on ? ' Parar' : ' Ouvir')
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
  const jump = (j) => groups.findIndex(([a, c]) => j >= a && j < a + c) % 5
  function menu(t = tab) {
    const returning = !$('play').hidden
    if (!returning) scrolls[tab] = $('trail').scrollTop
    silence()
    if (demo) endDemo(false)
    tab = t
    frame.dataset.theme = 0
    $('play').hidden = true
    $('trail').hidden = false
    const suggestion = notebook?.study?.suggest(book.last)
    const focus =
        suggestion?.game ??
        ((book.last > 24 ? 1 : 0) === t && count(book.last) < 3
          ? book.last
          : range(24)
              .map((i) => t * 24 + 1 + i)
              .find((j) => count(j) < 3) || t * 24 + 1),
      total = Object.keys(book.done).length,
      ix = resume(focus)
    $('trail').innerHTML =
      `<div class="mapTop">${btn('map', ico('ArrowLeft'), 'exitMap', title(host.exitLabel ?? 'Voltar às bibliotecas'))}<div><strong>${nome.label}</strong><h1>${nome.title}</h1></div>
 ${btn(suggestion?.action ?? 'enter:' + focus, pic('ztalk') + '<span>' + (count(focus) === 3 ? 'Rever' : suggestion || book.draft[focus + '-' + ix] || count(focus) ? 'Continuar' : 'Começar') + ' · ' + focus + '<br><b>' + DATA[focus - 1][0] + '</b></span>' + ico('ArrowRight'), '', 'id="goMap"')}
 <button class="score" data-do="summaryMap" title="Meu percurso" aria-label="${total} / 144 estrelas · Meu percurso"><span>★</span> ${total} / 144 <span class="down">⌄</span></button>
 ${btn('listen', ico('Volume2') + '<span>Ouvir</span>', 'mapAudio', title('Ouvir o mapa'))}</div>
 <div class="tabs">${pages.map((label, i) => btn('page:' + i, ico(i ? (vision ? 'Star' : 'Search') : 'Home') + label + ' <small>' + (i ? '25 a 48' : '1 a 24') + '</small>', tab === i ? 'primary' : '', `aria-pressed="${i === tab}"`)).join('')}</div>
 <div class="isles">${groups
   .slice(tab * 5, tab * 5 + 5)
   .map(
     (
       [a, c, label],
       k,
     ) => `<section data-theme="${k}"><h2><span class="chapter">${String(k + 1 + 5 * tab).padStart(2, '0')}</span>${label}<span class="groupStars" aria-label="Estrelas do grupo">★ ${range(c).reduce((v, i) => v + count(a + i), 0)} / ${3 * c}</span></h2><div class="route" style="--len:${c}">
 <svg class="road" preserveAspectRatio="none" viewBox="0 0 ${20 * c} 100" aria-hidden="true"><path d="M10 56 Q20 20 30 40 T50 56 T70 40 T90 56 T110 40" fill="none" stroke="var(--edge)" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 11" vector-effect="non-scaling-stroke"/></svg>
 ${range(c)
   .map((i) => {
     const j = a + i,
       [label, icon] = DATA[j - 1]
     return btn(
       'enter:' + j,
       `<span class="disc">${pic(icon)}<b>${j}</b><span class="mapStars">${range3.map((l) => '<i class="' + (won(j, l) ? 'earned' : '') + '">★</i>').join('')}</span></span><span>${label}</span>`,
       'stop',
       `aria-label="${j}. ${label}. ${count(j)} de 3 estrelas" ${j === focus ? 'aria-current="step"' : ''}`,
     )
   })
   .join('')}</div></section>`,
   )
   .join('')}</div>`
    if (vision)
      $('trail')
        .querySelector('.tabs')
        .insertAdjacentHTML(
          'beforeend',
          btn('finder', ico('Search') + 'Buscar', 'vSearch') +
            (realizador
              ? btn('goalsR', ico('Compass') + 'Por objetivo') +
                btn('reviewRI', ico('Target') + 'Revisão')
              : '') +
            (!adultAdvanced && visionAdvanced
              ? btn(
                  'reviewVA',
                  ico('Target') + 'Revisão',
                  'goReview',
                  title('Revisão em 20 questões'),
                )
              : '') +
            btn('projects', ico('BookOpen') + 'Meu projeto', 'vHub'),
        )
    notebook?.study?.map()
    $('trail').scrollTop = scrolls[t]
    if (total === 144) $('trail').querySelector('.score').classList.add('complete')
    if (returning) {
      const cur = $('trail').querySelector('.stop[data-do="enter:' + n + '"]')
      cur?.focus({ preventScroll: true })
      cur?.scrollIntoView({ block: 'nearest' })
    } else if (root.activeElement !== document.body)
      $('trail')
        .querySelector('[data-do="page:' + t + '"]')
        ?.focus({ preventScroll: true })
  }
  function enter(j, i) {
    bonus = false
    if (!$('trail').hidden) scrolls[tab] = $('trail').scrollTop
    silence()
    clearTimeout(timer)
    demo = false
    n = j
    tab = n > 24 ? 1 : 0
    r = i ?? resume(n)
    m = model(
      games[n - 1].rounds[r],
      n,
      r,
      visionAdvanced
        ? (id, level, x, y) =>
            calculateAdvanced(id, level, x, y, true, games[id - 1].rounds[level].visual.opening)
        : advanced
          ? calculateAdvanced
          : undefined,
      vision && !advanced,
    )
    usarEscalaDoJogo(host.tier, m.kind, n)
    exploring = false
    marks = []
    gapMode = !advanced && n === 44 && r === 1
    frame.dataset.theme = jump(n)
    $('trail').hidden = true
    $('play').hidden = false
    reset(false)
    const prev = book.draft[key()]

    const entry = logbook()
    if (vision) {
      const info = notebook.read(key())
      if (info) {
        if (visionAdvanced) {
          entry.lastVerified = false
          entry.previousVerified = false
          entry.verified = false
        }
        if (realizador && !adultAdvanced) entry.pairs = structuredClone(info.pairs)
        entry.text = info.text
        entry.alternateText = info.alternateText
        entry.savedOn = info.savedOn
        entry.previousOn = info.previousOn
        entry.savedCase = info.savedCase
        entry.previousCase = info.previousCase
      }
    }
    if (adultAdvanced && r === 2) notebook.adult.restore(prev?.play?.investigation ?? 0)
    entry.pin = false
    if (prev) {
      const p = prev.play
      if (proof && r === 2 && p.investigation) proof.restore(p.investigation)
      if (
        !adultAdvanced &&
        visionAdvanced &&
        r === 2 &&
        p.investigation === investigationIndex(n)
      ) {
        entry.investigation = p.investigation
        entry.verified = true
        entry.previousVerified = !!(entry.previousCase && notebook.read(key())?.previousVerified)
        entry.lastVerified = !!notebook.read(key())?.lastVerified
      }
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
    $('play').scrollTop = 0
    if (!field) $('back').focus({ preventScroll: true })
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
    const [x, y] = m.values(S),
      [out, desc, A, B, extra] = m.read(S),
      end = !advanced && n === 45 ? x : y
    let head = ['Dado', 'Valor'],
      rows = [],
      note = m.h,
      caption = 'Como calcular'
    if (advanced && m.series) {
      caption = 'Mês a mês'
      head =
        n === 44 ? ['Mês', 'Simples', 'Compostos', 'Diferença'] : ['Mês', 'Base', 'Juros', 'Saldo']
      rows = range(m.controls[1].values.length).map((j) => {
        const a = m.series(x, j),
          b = m.series(x, Math.max(j - 1, 0))
        if (n === 44) {
          const c = m.cost(j, x)
          return [j, M(c), M(a), M(a - c)]
        }
        return [j, j ? M(m.simple ? x : b) : '—', M(a - b), M(a)]
      })
      note = m.h + ' Arredondamento só na exibição.'
    } else if (m.series) {
      caption = 'Mês a mês'
      head =
        n === 45 ? ['Mês', 'Saldo', 'Preços', 'Variação real'] : ['Mês', 'Base', 'Juros', 'Saldo']
      rows = range(m.controls[n === 45 ? 0 : 1].values.length).map((i) => {
        const a = m.series(x, i, y),
          b = m.series(x, Math.max(i - 1, 0), y)
        if (n === 45) {
          const c = m.cost(i, y)
          return [i, num(a), num(c), pct((a / c - 1) * 100)]
        }
        return [
          i,
          i ? M(m.simple ? m.capital : b) : '—',
          M(vision && !advanced ? earnedVI(x, i) : a - b),
          M(a),
        ]
      })
      note =
        (n === 45
          ? 'Os dois índices começam em 100. Variação real = (saldo ÷ preços − 1) × 100.'
          : n === 26
            ? 'Multiplique por 1,10 para avançar. Divida pelo mesmo fator para voltar.'
            : m.simple
              ? 'A taxa se aplica ao capital inicial todo mês.'
              : 'O saldo de um mês vira a base dos juros do próximo.') +
        ' Arredondamento só na exibição.'
    } else {
      rows = [
        ...m.controls.map((v, i) => [v.label, v.show(v.values[S[i]])]),
        [A[0], A[2]],
        [B[0], B[2]],
        ...extra,
        ['Resultado', out],
      ]
      rows = rows.filter((p, i) => rows.findIndex((v) => v.join(' ') === p.join(' ')) === i)
      note = desc + '<br>' + note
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
            (m.series && end === i ? 'aria-current="true"' : '') +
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
    if (adultAdvanced) notebook.adult.calcRA($('library').querySelector('.wordActions'))
    $('library').setAttribute('aria-label', caption)
    $('library').showModal()
    $('library').scrollTop = 0
  }
  function seriesView(x, y) {
    const real = !advanced && n === 45,
      comparison = advanced && n === 44,
      zoom = comparison && gapMode,
      i = real ? x : y,
      ctrl = real ? 0 : 1,
      end = m.controls[ctrl].values.length - 1,
      indexes = range(end + 1)
    const b = comparison
        ? indexes.map((j) => m.cost(j, x))
        : real
          ? indexes.map((j) => m.cost(j, y))
          : [],
      a = indexes.map((j) => m.series(x, j, y) - (zoom ? b[j] : 0)),
      f = real ? num : M
    const low = a[0],
      high =
        vision && !advanced
          ? Math.max(low + 1, ...a, ...b)
          : advanced
            ? Math.max(low + 1, a.at(-1))
            : real
              ? 125
              : n === 26
                ? x * 1.1 ** end
                : m.series(m.controls[0].values.at(-1), end)
    const X = (j) => 10 + (364 * j) / end,
      Y = (v) => 79 - ((v - low) / (high - low)) * 68
    const line = (list, color, dash) => {
      const pts = list.map((v, j) => X(j) + ',' + Y(v))
      return (
        '<polyline stroke="' +
        color +
        '" stroke-width="2.4" opacity=".35" fill="none" stroke-dasharray="' +
        (dash ? '4 4' : '2 3') +
        '" points="' +
        pts.join(' ') +
        '"/><polyline stroke="' +
        color +
        '" stroke-width="3" fill="none" stroke-dasharray="' +
        (dash ? '5 3' : 'none') +
        '" points="' +
        pts.slice(0, i + 1).join(' ') +
        '"/>' +
        list
          .map(
            (v, j) =>
              '<circle cx="' +
              X(j) +
              '" cy="' +
              Y(v) +
              '" r="' +
              (j === i ? 5 : 2.6) +
              '" fill="' +
              color +
              '" stroke="white" stroke-width="1.3"/>',
          )
          .join('')
      )
    }
    const note = comparison
      ? zoom
        ? 'Compostos − simples'
        : 'Simples · ' + M(b[i])
      : real
        ? 'Preços · ' + num(b[i])
        : 'Juros · ' + M(vision && !advanced ? earnedVI(x, i) : a[i] - a[Math.max(0, i - 1)])
    return (
      '<div class="evo chart2"><div><b>Mês ' +
      i +
      (comparison && !zoom ? ' · Compostos ' : ' · ') +
      f(a[i]) +
      '</b><strong>' +
      note +
      '</strong></div><section><div class="axisY"><span>' +
      f(high) +
      '</span><span>' +
      f((low + high) / 2) +
      '</span><span>' +
      f(low) +
      '</span></div><div class="plot2"><svg viewBox="0 0 384 90" preserveAspectRatio="none" aria-hidden="true"><path d="M10 11H374M10 45H374M10 79H374" stroke="#bfd0e8" stroke-dasharray="3 3"/><path d="M' +
      X(i) +
      ' 7 V85" stroke="#536687" stroke-width="1.5"/>' +
      line(a, 'var(--berry)') +
      (real || (comparison && !zoom) ? line(b, '#087b60', true) : '') +
      '</svg>' +
      indexes
        .map((j) =>
          btn(
            'set:' + ctrl + ':' + j,
            '<span>' + j + '</span>',
            j === i ? 'at' : '',
            title(
              'Mês ' +
                j +
                ' · ' +
                f(a[j]) +
                (comparison
                  ? zoom
                    ? ' de diferença'
                    : ' · Simples ' + M(b[j])
                  : real
                    ? ' · Preços ' + num(b[j])
                    : ''),
            ) +
              pr(j === i) +
              ' style="left:' +
              X(j) / 3.84 +
              '%;width:' +
              Math.min(15, 94 / end) +
              '%"',
          ),
        )
        .join('') +
      '</div></section></div>'
    )
  }

  function extraChart(x, y, a, b, bars) {
    // O laboratório com conta própria mostra as duas barras, sem o desenho do caso do Arquiteto.
    if (m.propria) return bars
    if (m.series) return seriesView(x, y)
    if (advanced)
      return advancedChart(n, r, x, y, a, b, bars, {
        btn,
        title,
        pr,
        ico,
        pic,
        range,
        strip,
        exchange: adultAdvanced && demo ? stage : null,
        carteira: !visionAdvanced,
      })
    if (n === 1) {
      const t = m.start + x * 18 + y * 6,
        ok = r ? x + y <= 3 && t >= m.price + 6 : t === m.price,
        status =
          r && x + y > 3
            ? 'Acima do limite de 3 vendas'
            : t < m.price
              ? 'Falta dinheiro'
              : r && t < m.price + 6
                ? 'Falta a reserva'
                : !r && t > m.price
                  ? 'Ainda há troco'
                  : 'Plano completo'
      return (
        '<div class="tradeZone"><div class="soldGoods">' +
        [x, y]
          .map(
            (v, i) =>
              '<div><div class="goods">' +
              (v
                ? range(v)
                    .map(() =>
                      !vision || demo || phase !== 'work'
                        ? pic(i ? 'book' : 'gamepad')
                        : btn(
                            'inc:' + i + ':-1',
                            pic(i ? 'book' : 'gamepad'),
                            'goodsRemove',
                            title(i ? 'Retirar um gibi' : 'Retirar um jogo'),
                          ),
                    )
                    .join('')
                : '<span>' + (i ? 'Gibis' : 'Jogos') + '</span>') +
              '</div><b>' +
              v +
              ' × ' +
              M(i ? 6 : 18) +
              '</b></div>',
          )
          .join('') +
        '</div><div class="moneyRail"><span>Caixa · R$</span>' +
        range(Math.max(m.price / 6, t / 6))
          .map(
            (j) =>
              '<i class="' +
              (j < t / 6 ? 'filled ' : '') +
              (ok && j >= m.price / 6 ? 'free' : '') +
              '">' +
              (j < t / 6 ? M(6).replace('R$ ', '') : '') +
              '</i>',
          )
          .join('') +
        '</div><div class="bookBuy ' +
        (ok ? 'can' : r && x + y > 3 ? 'limit' : '') +
        '">' +
        pic('novel') +
        '<b>Livro · ' +
        M(m.price) +
        '</b><small>' +
        status +
        '</small></div></div>'
      )
    }
    if (n === 8)
      return (
        '<div class="prices">' +
        [
          ['Início', a[2]],
          ['Após a alta', b[2]],
          ['Com desconto', M(b[1] * (1 - y / 100))],
        ]
          .map(
            ([k, v], i) =>
              (i ? ico('ArrowRight') : '') + '<div><span>' + k + '</span><b>' + v + '</b></div>',
          )
          .join('') +
        '</div>'
      )
    if (n === 7)
      return (
        '<div class="splitset"><div>' +
        range(20)
          .map((j) => '<i class="' + (j < y / 5 ? 'batchA' : 'batchB') + '"></i>')
          .join('') +
        '</div><span>Oficina · ' +
        a[2] +
        '　　 Mural · ' +
        b[2] +
        '</span><small>Cada bloco vale ' +
        x / 20 +
        ' peças.</small></div>'
      )
    if (n === 46)
      return (
        '<div class="deadlines"><div>' +
        range(12)
          .map(
            (k) =>
              '<i class="' +
              (x === k + 1 ? 'credit ' : '') +
              (y === k + 1 ? 'use' : '') +
              '">' +
              (k + 1) +
              '</i>',
          )
          .join('') +
        '</div><b>Liberação · mês ' +
        x +
        '</b><strong>Uso · mês ' +
        y +
        '</strong></div>'
      )
    if (n === 47)
      return (
        '<div class="bags">' +
        range(5)
          .map((i) => '<div class="' + (i < x ? 'on' : '') + '">' + pic('basket') + '750 g</div>')
          .join('') +
        '</div>' +
        bars
      )
    if (n === 6 || n === 43)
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

  function labView() {
    const [x, y] = m.values(S)
    let [out, desc, a, b] = m.read(S)
    if (adultAdvanced && demo && n === 1) {
      const gap = (r ? 60 : 30) - 10 * x - 20 * y
      desc =
        x +
        y +
        (x + y === 1 ? ' nota' : ' notas') +
        ' · ' +
        (gap ? 'Faltam ' + M(gap) : 'Valor exato')
    }
    if (!advanced && n === 1 && r === 1 && x + y > 3)
      out = 'Revise a venda de ' + (x + y - 3) + (x + y === 4 ? ' item' : ' itens')
    const cash = m.money
    const titleA = m.series ? 'Mês a mês' : 'Ver cálculo'
    const cards = m.controls
      .map(({ label, values, img, show }, i) => {
        const val = show(values[S[i]])
        const blocks = values
          .map((_, j) => (j === 0 ? '' : '<i class="' + (j <= S[i] ? 'colored' : '') + '"></i>'))
          .join('')
        const note = cash
          ? '<div class="notes">' +
            range(i ? 4 : 6)
              .map(
                (k) =>
                  '<i class="billnote ' +
                  (k < S[i] ? 'has' : '') +
                  '">' +
                  (k < S[i] ? (i ? 10 : 5) : '') +
                  '</i>',
              )
              .join('') +
            '</div>'
          : nudges()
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
          (values.length >= 5 && !cash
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
          (advanced && n === 44
            ? btn(
                'graph',
                gapMode ? 'Ver curvas' : 'Ver diferença',
                'example changeGraph',
                pr(gapMode),
              )
            : m.curve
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
    const graph = extraChart(x, y, a, b, bars)
    const body =
      '<div class="controlsA cmp' +
      n +
      '">' +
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
    if (proof?.gateRI()) return proof.requestRI()
    if (m.kind === 'link') {
      return fala.novaFrase([pistaDaMesa(m, S, marks), vocab[n][1]])
    }
    return fala.novaFrase([
      phase === 'why' ? helpForReason() : pistaDaMesa(m, S, marks),
      vocab[n][1],
    ])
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
        controle: '.controlA',
      }[type]
      const el = button && $('inside').querySelectorAll(button)[Number(index)]
      if (el) {
        el.classList.add('revisit')
        if (type === 'frase') {
          const badge = el.querySelector('i')
          if (badge) badge.textContent = String.fromCharCode(65 + Number(index)) + ' ?'
        }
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
                '<div><strong><small class="stamp">' +
                (i ? 'B' : 'A') +
                '</small>' +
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
        const training = (vision || advanced) && demo
        if (training)
          sub = [
            'Escolha duas frases',
            'Uma frase em análise',
            'Confira a frase B',
            'A e C combinam com o caso',
          ][stage]
        h =
          '<div class="report ' +
          (training ? 'training stage' + stage : '') +
          '">' +
          v.items
            .map((t, i) =>
              btn(
                'flip:' + i,
                '<i>' +
                  (String.fromCharCode(65 + i) +
                    (training && stage === 3 && i === 1
                      ? ' ×'
                      : S[i]
                        ? training && i === 1
                          ? ' ?'
                          : ' ✓'
                        : '')) +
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
  // Depois do acerto, a mesma tela da pergunta: o caso e, no Realizador, os dois registros.
  function summary() {
    return evidence() + (proof && r === 2 ? proof.briefRI() : '')
  }
  function compareNow() {
    return !demo && phase === 'work' ? comparePreview() : ''
  }
  function resultOf(t) {
    const [a, b] = m.read(t)
    return !advanced && n === 47 && t[0] === 0 ? a + ' · Sem pedido' : a + ' · ' + b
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
  function earnedVI(rate, i) {
    if (!i) return 0
    const base = m.simple ? m.capital : m.series(rate, i - 1)
    return (base * (n === 26 ? 10 : rate)) / 100
  }
  function viChange() {
    if (!demo || !stage) return ''
    const prev = historyList.at(-1)
    if (!prev && m.kind !== 'link') return ''
    let label = '',
      before = '',
      after = ''
    const [, i] = m.example[stage - 1]
    if (m.kind === 'lab') {
      const c = m.controls[i]
      label = c.label
      before = c.show(m.values(prev)[i])
      after = c.show(m.values(S)[i])
      if (n === 1) {
        label = visionAdvanced ? 'Carteira' : 'Caixa'
        const cash = (s) =>
          visionAdvanced ? M(10 * s[0] + 20 * s[1]) : M(m.start + 18 * s[0] + 6 * s[1])
        before = cash(prev)
        after = cash(S)
      }
    } else if (m.kind === 'review') {
      label = 'Relatório'
      const selected = (s) => s.flatMap((f, k) => (f ? ['ABC'[k]] : [])).join(' + ') || 'Vazio'
      before = selected(prev)
      after = selected(S)
    } else if (m.kind === 'pair') {
      label = 'Caso ' + 'AB'[i]
      const chosen = (s) => m.visual.cards[s[i]]?.[1] || 'Sem ficha'
      before = chosen(prev)
      after = chosen(S)
    } else if (m.kind === 'link') {
      label = 'Bilhete 1'
      before = stage === 3 ? 'Preenchido' : 'Livre'
      after = ['', 'Ficha na mão', 'Preenchido', 'Livre'][stage]
    }
    return (
      '<div class="deltaDemo"><small>' +
      label +
      '</small><span>' +
      before +
      '</span>' +
      ico('ArrowRight') +
      '<b>' +
      after +
      '</b></div>'
    )
  }
  function paint() {
    if (vision) $('play').dataset.state = demo ? 'demo' : phase
    const [board, extra] = bench(),
      [name] = DATA[n - 1],
      wonNow = phase === 'win',
      isWhy = phase === 'why',
      pedido = isWhy ? forwardMsg() : ''
    const active = root.activeElement?.dataset?.do,
      scroll = $('play').scrollTop
    $('play').innerHTML = `<div class="top">
 ${btn('map', ico('ArrowLeft'), '', title('Voltar ao mapa') + ' id="back"')}
 <div class="identity"><span id="no">${n}</span><div class="labels"><span class="libraryName">${nome.title}</span><h1>${name}</h1></div></div>
 <div id="progress"><div class="stars">${range3.map((i) => (i ? '<i></i>' : '') + btn('level:' + i, ico('Star'), (won(n, i) ? 'won ' : '') + (i === r ? 'current' : ''), title('Estrela ' + (i + 1) + ' · ' + levels[i] + (won(n, i) ? ' · conquistada' : '')) + (i === r ? ' aria-current="step"' : ''))).join('')}</div></div>
 ${btn('adult', ico(realizador ? 'CircleHelp' : 'Users'), '', title(realizador ? 'Como praticar' : 'Para a família') + ' id="adultButton"')}${btn('listen', ico('Volume2') + '<span>Ouvir</span>', '', title('Ouvir a atividade') + ' id="audio"')}</div>
 <div class="talk">${btn('prompt', pic(wonNow ? 'zwin' : tone === 'warn' ? 'zlook' : 'ztalk'), '', title('Ouvir a missão'))}<div id="speech" class="${tone}" aria-live="off">${demo ? '<span>' + (innerWidth < 741 ? demoText() : m.q) + '</span>' : fala.balao()}${btn('voice', ico('Volume2'), '', title('Ouvir o Zappy') + ' id="readagain"')}</div></div>
 <article><div id="inside"><div id="work" data-phase="${phase}" ${!isWhy && (wonNow || demo) ? 'inert' : ''}>${isWhy ? evidence() : wonNow && fala.segunda() ? summary() : board}</div>
 <div class="side"><div class="meta">${demo ? 'Exemplo · ' + (stage + 1) + ' de 4' : wonNow ? '★ Estrela conquistada' : isWhy ? (pedido ? 'Investigar' : 'Segunda pergunta') : r + 1 + ' de 3 · ' + levels[r]}${!demo && !wonNow && !isWhy ? btn('demo', ico('Play') + ' Ver exemplo', 'example') : ''}</div>
 ${
   demo
     ? demoPanel() + '<div class="demoDetail" inert>' + extra + '</div>'
     : proof?.gateRI()
       ? proof.proofSide()
       : isWhy
         ? `<div class="choices" role="group" aria-label="${escapeText(m.ask).replaceAll('"', '&quot;')}">${reasons()
             .map((v, i) => btn('why:' + i, v, bg(reason === i), pr(reason === i)))
             .join('')}</div>`
         : wonNow
           ? `<h2>${Object.keys(book.done).length === 144 ? 'Mapa completo · 144 estrelas!' : count(n) === 3 ? 'Atividade completa!' : realizador ? 'Etapa concluída' : 'Você conseguiu!'}</h2><div>${painelDoAcerto(m, fala.segunda(), vocab[n][1])}</div>${prediction(true) || (['link', 'race', 'trade'].includes(m.kind) || m.turn || r === 2 ? '' : extra)}${btn('map', ico('Map') + ' Voltar ao mapa', 'example')}`
           : `<h2>${m.goal}</h2>${extra}${r === 1 && !record && !msg ? btn('forecastPage', ico('BookOpen') + (logbook().guess ? ' Rever previsão' : ' Fazer previsão'), 'example predict') : ''}${record && record !== snapshot() && !['review', 'link', 'ledger', 'pair', 'inspect'].includes(m.kind) ? '<small class="previous">Última tentativa · ' + record + '</small>' : ''}`
}</div></div></article>
 <div class="bottom">${demo ? btn('endDemo', 'Minha vez ' + ico('ArrowRight'), 'primary', 'id="check"') : btn('words', ico('BookOpen') + '<span class="labText">Caderno</span>', '', title('Caderno de investigação') + ' id="notebook"') + btn('hint', ico('Lightbulb'), '', title('Dica') + ' id="bulb"') + btn('restart', ico('RotateCcw'), '', title('Recomeçar') + ' id="retry"') + (!wonNow ? btn('undo', ico('Undo2'), '', title(isWhy ? 'Rever montagem' : 'Desfazer') + (historyList.length || isWhy ? '' : ' disabled')) : '') + btn(wonNow ? 'next' : 'check', wonNow ? nextLabel() + ' ' + ico('ArrowRight') : ico('Check') + ' Conferir', 'primary ' + (wonNow ? 'passed' : ''), 'id="check"')}</div>`
    progressHint()
    if (field) {
      $('back').hidden = $('progress').hidden = true
      $('check').hidden = !demo && (!m.proof || isWhy)
      if (!demo && m.proof && !isWhy) $('check').textContent = 'Explicar'
    }
    if (exploring && !demo) {
      $('check').textContent = 'Voltar ao resultado'
      $('play').querySelector('.meta').firstChild.textContent = 'Teste livre · ★ conquistada'
    }

    if (wonNow) $('bulb').hidden = true
    const side = root.querySelector('#play .side')
    if (!advanced && !demo && phase === 'work' && r === 1 && (n === 2 || n === 22)) {
      const extraBtn = btn(
        n === 2 ? 'pix' : 'files',
        ico('Search') + (n === 2 ? 'Simular Pix' : 'Investigar oferta'),
        'example',
      )
      const target = side.querySelector('.predict')
      if (target) target.insertAdjacentHTML('beforebegin', extraBtn)
      else side.insertAdjacentHTML('beforeend', extraBtn)
    }
    if (!advanced && !demo && phase === 'why' && r === 1 && (n === 2 || n === 22))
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
      if (realizador && r < 2 && n <= 42)
        row.insertAdjacentHTML(
          'beforebegin',
          btn('practiceRI:' + n + ':' + r, 'Prática do tema', 'example'),
        )
      row.insertAdjacentHTML(
        'beforebegin',
        btn('restart', ico('RotateCcw') + ' Refazer estrela', 'example replay'),
      )
      $('retry').hidden = true
    }
    if (
      !demo &&
      phase === 'work' &&
      r === 1 &&
      m.kind === 'pair' &&
      !msg &&
      (advanced || (n !== 2 && n !== 22))
    ) {
      side.insertAdjacentHTML(
        'beforeend',
        '<small class="inlineHelp">Cada linha é uma decisão. Toque na outra ficha para mudar.</small>',
      )
    }
    if (!demo && phase === 'work' && m.kind === 'pair') {
      const area = $('work').querySelector('.sumline')
      area.innerHTML = S.includes(-1)
        ? S.filter((v) => v !== -1).length + ' de 2 decisões registradas'
        : m.calc(S)
    }
    if (vision && !demo && r === 2 && phase === 'work')
      side.insertAdjacentHTML(
        'beforeend',
        btn(
          'tryIt',
          ico('Search') + (temTeste() ? ' Testar mudança' : ' Investigar o caso'),
          'example examine',
        ),
      )
    if (vision && wonNow) {
      const row = side.querySelector('button[data-do=map]')
      row.insertAdjacentHTML(
        'beforebegin',
        (r === 2
          ? btn(
              'other',
              adultAdvanced
                ? ico('Search') + ' Prática extra'
                : ico('RotateCcw') + (bonus ? ' Resultado original' : ' Outro cenário'),
              'example',
            )
          : '') +
          (realizador && r !== 2
            ? ''
            : btn('projects', ico('BookOpen') + ' Meu projeto', 'example')),
      )
    }
    if (bonus && isWhy) {
      side.querySelector('.meta').firstChild.textContent = 'Outro cenário · ★ conquistada'
      $('retry').hidden = true
      side.insertAdjacentHTML('beforeend', btn('returnVI', 'Voltar ao resultado', 'example'))
    }
    if (proof?.gateRI()) {
      $('check').hidden = false
      $('check').innerHTML = ico('Search') + ' Comparar dados'
      $('check').setAttribute('data-pair', '')
    } else if (proof && isWhy && r === 2) {
      if (innerWidth < 741)
        $('work').innerHTML =
          '<details class="caseR"><summary>Dados iniciais</summary>' +
          $('work').innerHTML +
          '</details>'
      $('work').insertAdjacentHTML('beforeend', proof.briefRI())
    }
    // No Realizador intermediário os dois registros já estão no quadro. O botão a mais empurrava o
    // Conferir para fora da tela de 800 de altura (25/12/2026).
    if (isWhy && r === 2 && !proof)
      $('work').insertAdjacentHTML(
        'beforeend',
        btn(
          'tryIt',
          ico('Search') + (temTeste() ? ' Testar mudança' : ' Investigar o caso'),
          'example examine',
        ),
      )
    if (advanced && isWhy && r === 2) {
      const probe = $('work').querySelector('.examine')
      const slot = document.createElement('div')
      slot.className = 'reasonTools'
      probe.before(slot)
      slot.append(probe)
      slot.insertAdjacentHTML(
        'beforeend',
        btn('explain', ico('BookOpen') + ' Minha justificativa', 'example'),
      )
      slot.before(Object.assign(document.createElement('aside'), { id: 'proofResult' }))
      syncProof()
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
      if (entryPoint && (matchMedia('(max-width:740px)').matches || innerHeight >= 800))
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
      const opened =
        active.startsWith('see:') && m.kind === 'inspect'
          ? find('set:1:' + (active === 'see:1' ? 0 : 1))
          : null
      const el = opened || find(active) || find(counterpart) || find(next) || find('endDemo')
      if (el && !el.closest('[inert]')) el.focus({ preventScroll: true })
    }
    if (demo && stage === 3) {
      const b = $('play').querySelector('[data-do="tell"]')
      b.innerHTML = ico('Volume2') + ' Ouvir'
      b.setAttribute('aria-label', 'Ouvir o último passo')
    }
    if (!demo && phase === 'win') {
      const actions = document.createElement('div')
      actions.className = 'endActions'
      for (const b of side.querySelectorAll('.example')) actions.append(b)
      side.append(actions)
    }
    if (!demo)
      announceRead(
        phase === 'work'
          ? msg || $('work').querySelector('.sumline')?.innerText || m.q
          : fala.anuncio() +
              (phase === 'win' && m.conclusion !== fala.recado() ? ' ' + m.conclusion : ''),
      )
  }
  function nextLabel() {
    if (realizador && count(n) === 3 && !host.noNext && notebook.study.routeNext() !== null)
      return notebook.study.routeNext() ? 'Próxima atividade' : 'Ver objetivo'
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
    if (phase === 'win') $('play').querySelector('[data-do=next]')?.focus({ preventScroll: true })
    if (phase === 'why' && type === 'ok') {
      const target = proof?.gateRI() ? null : root.querySelector('.choices:not([hidden]) button')
      ;(target || $('check'))?.focus({ preventScroll: true })
      if (innerWidth < 741)
        root.querySelector('#play .side h2')?.scrollIntoView({ block: 'nearest' })
    }
    if (phase === 'win' && innerWidth < 741)
      root.querySelector('.side h2')?.scrollIntoView({ block: 'nearest' })
    if (phase === 'win' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root
        .querySelector('.stars .current svg')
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

  function check() {
    if (proof?.gateRI()) return run('tryIt')
    if (visionAdvanced && phase === 'why' && r === 2 && !logbook().verified && !exploring)
      return run('tryIt')
    if (bonus) {
      if (reason < 0) return feedback('Falta escolher uma resposta.')
      if (fala.jaTestada(reason)) return feedback('Essa resposta você já testou. Escolha outra.')
      if (m.proof[reason] !== practice[n - 1].explain)
        return feedback(fala.erroNaSegunda(reason, 'Ainda não. ' + m.cue, ''))
      phase = 'win'
      m.success = 'Você usou evidências para justificar sua decisão.'
      m.conclusion = m.proof[reason]
      m.why = m.conclusion
      return feedback(m.success, 'ok')
    }
    if (exploring) return enter(n, r)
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
        reply = await host.submit(r, play)
      if (life.signal.aborted) return
      dirty = false
      marks = reply.marks || []
      if (reply.passed) {
        book.done[key()] = 1
        if (realizador) syncVI()
        book.draft[key()] = { play, feedback: reply.feedback }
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
      if (marks.includes('parte-certa')) return feedback(forwardMsg() || engano, 'hinting')
      if (marks.includes('justificativa'))
        return feedback(fala.erroNaSegunda(reason, engano, helpForReason()))
      phase = 'work'
      reason = -1
      record = snapshot()
      feedback(fala.erroNaMesa(engano, passo, [pistaDaMesa(m, S, marks)]))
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
    const motionBars =
      '.lineV i,.bseg i,.supply i b,.avBar i,.fill i,.outbars b,.weights span,.stack i'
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

    if (a === 'inc') S[i] = Math.max(0, Math.min(m.controls[i].values.length - 1, S[i] + j))
    if (a === 'set') S[i] = j
    if (a === 'flip') {
      S[i] = +!S[i]
      if ((vision || advanced) && demo && m.kind === 'review' && stage === 3) S[2] = 1
    }
    if (S.join() !== old.join()) {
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
          el.querySelector(
            advanced
              ? '.billAA:last-child'
              : vision
                ? '.goodsRemove:last-child img,img:last-child:not(button img)'
                : 'img:last-child',
          )?.animate(
            [
              { transform: 'translateY(-30px) scale(.7)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 350 },
          )
        else {
          const ghost = document.createElement(advanced ? 'b' : 'img')
          if (advanced) {
            ghost.textContent = i ? '20' : '10'
            ghost.className = 'billAA b' + i + ' outItem'
          } else {
            ghost.src = ART[i ? 'book' : 'gamepad']
            ghost.className = 'pic outItem'
          }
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
        if (host.attemptId && !realizador) text = sessionStorage.getItem(noteKey()) || ''
      } catch {}
      book.entries[key()] = {
        text,
        tests: [],
        trials: [],
        opened: Array(4).fill(false),
        audit: Array(4).fill(false),
      }
      if (host.attemptId && !realizador)
        try {
          const info = JSON.parse(sessionStorage.getItem(noteKey() + '.testes') || '{}')
          const e = book.entries[key()]
          if (
            Array.isArray(info.probe) &&
            info.probe.length === 2 &&
            info.probe.every((v) => v === 0 || v === 1)
          )
            e.probe = info.probe
          if (Number.isInteger(info.axis)) e.axis = info.axis
          for (const k of ['previousCase', 'savedCase'])
            if (typeof info[k] === 'string') e[k] = info[k].slice(0, 640)
        } catch {}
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
              ? 'Sua previsão se confirmou.'
              : 'O caso mostrou outra coisa.') +
            '</b><p>' +
            prompt +
            '</p><div>Minha previsão · ' +
            m.forecast[chosen] +
            '</div><div>Resultado · ' +
            correct +
            (m.kind === 'pair' ? '. ' + m.detail : '') +
            '</div></div>'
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
      '<div class="forecast"><p class="contextLine">' +
      m.q +
      '</p><b>' +
      prompt +
      '</b><div class="move">' +
      order
        .map((i) => btn('forecast:' + i, m.forecast[i], bg(chosen === i), pr(chosen === i)))
        .join('') +
      '</div></div>'
    )
  }
  function words() {
    const [word, definition, baseHint] = vocab[n],
      example =
        r === 2
          ? m.q + ' ' + (phase === 'win' ? m.ask : 'Que condição mudaria sua conclusão?')
          : m.kind === 'lab'
            ? m.h
            : baseHint
    const checklist =
      n === 22
        ? '<fieldset class="auditbox"><legend>Para investigar antes de decidir</legend>' +
          (advanced
            ? [
                'São do mesmo titular?',
                'Os produtos são elegíveis?',
                'Os emissores pertencem ao mesmo grupo?',
                'Há margem no teto global?',
              ]
            : [
                'Quem deve pagar?',
                'Qual produto tem cobertura?',
                'Que limite ainda está livre?',
                'Quando o dinheiro fica disponível?',
              ]
          )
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
    $('library').innerHTML =
      `<div class="wordTitle">${pic(DATA[n - 1][1])}<div><small>Caderno de investigação · ${levels[r]}</small><h2 id="word" tabindex="-1" autofocus>${word}</h2></div></div><p>${definition}</p><div class="notepad">${example}</div><section class="journal">${phase === 'win' ? prediction(true) : prediction()}${checklist}<label for="hyp">Minha previsão ou explicação</label><small>Use dados fictícios. O texto fica nesta aba e não vale pontos.</small><textarea rows="2" maxlength="280" id="hyp" placeholder="${r === 2 ? 'Minha decisão foi… A evidência é… Eu mudaria se…' : n === 22 ? 'Quais condições eu verificaria e por quê?' : 'Se eu mudar… espero que… porque…'}"></textarea><div class="memo"><strong>${snapshot()}</strong>${btn('recordTest', 'Registrar teste', 'example')}</div><small class="keepTwo">Os dois últimos testes ficam aqui. Para comparar, mude só um dado.</small><ol id="savedTests" aria-label="Meus dois últimos testes" aria-live="polite"></ol><div id="compareNote" role="status"></div>${btn('clearTest', 'Excluir último teste', '', 'id="clearTest"')}</section><div class="wordActions">${btn('readWord', ico('Volume2') + ' Ouvir') + btn('close', 'Voltar', 'primary')}</div>`
    $('library').setAttribute('aria-label', 'Caderno de investigação')
    for (const c of $('library').querySelectorAll('[data-audit]'))
      c.onchange = () => {
        logbook().audit ??= [false, false, false, false]
        logbook().audit[+c.dataset.audit] = c.checked
        save()
      }
    comparePanel()
    if (vision && !advanced && r === 2) {
      const other = bonus ? logbook().text : logbook().alternateText
      if (other) {
        const details = document.createElement('details')
        details.className = 'otherNote'
        details.innerHTML =
          '<summary>Minha anotação no outro cenário</summary><strong></strong><p></p>'
        details.querySelector('strong').textContent = bonus
          ? games[n - 1].rounds[r].ask
          : practice[n - 1].ask
        details.querySelector('p').textContent = other
        $('hyp').after(details)
      }
    }
    if (vision)
      $('library')
        .querySelector('.wordActions')
        .insertAdjacentHTML(
          'afterbegin',
          btn('memoVI', 'Salvar notas', '', title('Salvar notas em arquivo de texto')),
        )
    $('hyp').value = bonus ? logbook().alternateText || '' : logbook().text
    $('hyp').oninput = () => {
      if (bonus) {
        logbook().alternateText = $('hyp').value
        syncVI()
        return
      }
      logbook().text = $('hyp').value
      syncVI()
      try {
        if (host.attemptId && !realizador) sessionStorage.setItem(noteKey(), logbook().text)
      } catch {
        notice('Não foi possível guardar o texto nesta aba.')
      }
    }
    showTests()
    $('library').showModal()
    $('library').scrollTop = 0
  }
  $('library').addEventListener('close', () => {
    // Fechou porque o jogo saiu da tela (destroy): não há mais quadro para atualizar.
    if (!$('library') || $('library').open) return
    silence()
    proof?.finishRI()
    $('library').removeAttribute('aria-label')
    const predict = $('play').querySelector('[data-do=forecastPage]')
    if (predict && r === 1 && same(S, m.init) && !historyList.length)
      predict.innerHTML =
        ico('BookOpen') + (logbook().guess ? ' Rever previsão' : ' Fazer previsão')
  })
  function adult() {
    const heading = realizador ? 'Como praticar' : 'Para a família'
    $('library').setAttribute('aria-label', heading)
    $('library').innerHTML =
      `<h2>${heading}</h2><strong>${n}. ${DATA[n - 1][3]}</strong><p>${DATA[n - 1][4].replace('Distinguir funções e condições: ', 'Investigue as condições de ')}</p><p><b>${realizador ? 'Para pensar' : 'Para conversar'}</b><br>${r === 2 ? m.ask : r === 1 ? 'Que dado você mudou? O que seria preciso verificar fora desta simulação?' : 'Quais são as restrições? Existe outro jeito de cumprir o objetivo?'}</p><p>No caderno, registre uma previsão. Mude uma condição, guarde dois testes e compare. Vale mostrar, falar ou escrever a explicação.</p><p>No mapa, toque no total de estrelas para ver as atividades em andamento. Na pergunta final da terceira estrela, compare uma mudança ou consulte pistas e guarde a descoberta no caderno. A lâmpada dá uma pista, a seta curva desfaz e a seta circular recomeça o desafio. Nas simulações, use Guardar teste e mude um dado para comparar. Ouvir lê a atividade em voz alta.</p><small>Simulação educativa com valores fictícios. O texto livre do caderno fica nesta aba.</small>${btn('close', 'Voltar à atividade', 'primary')}`
    $('library').showModal()
    $('library').scrollTop = 0
  }
  function showTests() {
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
  function run(str) {
    if (busy) return
    if (vision) {
      if (notebook.projectAction(str)) return
      if (str === 'other') {
        if (bonus) return enter(n, r)
        const alt = practice[n - 1]
        bonus = true
        m = { ...m, ask: alt.ask, proof: alt.opts, cue: alt.h }
        phase = 'why'
        reason = -1
        fala.limpar()
        return feedback(forwardMsg(), 'ok')
      }
      if (bonus && ['undo', 'returnVI'].includes(str)) return enter(n, r)
      if (bonus && str === 'restart') {
        phase = 'why'
        reason = -1
        fala.limpar()
        return feedback(forwardMsg(), 'ok')
      }
      if (str === 'memoVI') return notebook.download(key(), logbook())
      if (str === 'readTestVI') {
        if (speaking) return silence()
        const t = experimentVI(n, experiments, bonus, casosDoVisionario)
        return say([
          m.ask,
          t[6],
          t[0],
          $('liveValue').textContent,
          t[4],
          $('nextAnswer').textContent,
        ])
      }
      if (str === 'pixRecord') {
        const t = +$('credit').value,
          b = +$('backVal').value
        const entry = logbook(),
          line =
            'Pix de ' +
            M(t) +
            ' · devolução de ' +
            M(b) +
            '. ' +
            quemEnvia +
            ' ficou com ' +
            M(100 - t + b) +
            ' e ' +
            quemRecebe +
            ' com ' +
            M(10 + t - b) +
            '.'
        if (entry.savedCase !== line) {
          entry.previousCase = entry.savedCase
          entry.savedCase = line
          keepCase()
        }
        $('library').querySelector('[data-do=pixRecord]').textContent = 'Registrado ✓'
        return
      }
    }
    if (advanced && str === 'explain') {
      silence()
      words()
      $('hyp').focus()
      $('hyp').scrollIntoView({ block: 'center' })
      return
    }
    if (str === 'tryIt') {
      silence()
      if (proof) {
        if (experimentVI(n, experiments, bonus, casosDoVisionario)) {
          tryIt()
          trialTools()
        } else decisionFiles()
        return proof.hookRI()
      }
      if (evidenceSets[n]) return decisionFiles()
      tryIt()
      return trialTools()
    }
    if (str === 'readFile' || str === 'capture') return
    if (str === 'summaryMap') {
      silence()
      return openSummary()
    }
    if (str.startsWith('resumeGame:')) {
      $('library').close()
      return transact(() => host.open(+str.split(':')[1]))
    }
    if (str === 'resetTry') return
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
      $('library').querySelector('[data-do=recordTest]').textContent = 'Registrar teste'
      return
    }
    if (str === 'recordTest') {
      const same = !stash()
      showTests()
      save()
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
      const prompt = r === 1 ? [m.q, m.forecast[0], ...spoken] : []
      return say([
        ...(a === 'readWord'
          ? [...vocab[n].slice(0, 2), ...(r === 2 ? [m.q] : [m.kind === 'lab' ? m.h : vocab[n][2]])]
          : []),
        ...prompt,
        ...(phase === 'win' && r === 1 ? [m.detail] : []),
      ])
    }
    silence()
    if (a === 'map') return leave()
    if (a === 'page') {
      menu(i)
      return $('trail')
        .querySelector('[data-do="page:' + i + '"]')
        .focus({ preventScroll: true })
    }
    if (a === 'enter') {
      notebook?.study?.navigate(i)
      return transact(() => host.open(i))
    }
    if (a === 'level') {
      if (demo) endDemo(true)
      if (i === r || field) return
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
        return jumpStep(Math.min(3, Math.max(0, stage + (a === 'demoPrev' ? -1 : 1))))
      paint()
      showStep()
      if (a === 'pauseDemo') return
      if (a === 'voice' || a === 'listen' || a === 'prompt') return say(demoText())
    }
    if (
      realizador &&
      ['listen', 'voice', 'prompt'].includes(a) &&
      (proof?.gateRI() || (adultAdvanced && phase === 'why' && r === 2 && !logbook().verified)) &&
      !$('play').hidden
    )
      return say(fala.partes())
    if (a === 'listen') {
      if (realizador && !$('trail').hidden)
        return say(
          'No mapa, escolha uma atividade, um objetivo ou a revisão. Você também pode abrir seu projeto.',
        )
      if (!$('trail').hidden)
        return say(
          'Escolha uma atividade no mapa. Cada uma tem três estrelas. Você pode começar por qualquer uma.',
        )
      return say(
        phase === 'why'
          ? [
              m.q,
              ...(m.turn ? [labEvidence()] : m.visual.items.filter((_, i) => S[i])),
              m.ask,
              ...reasons(),
              msg,
            ]
          : phase === 'win'
            ? [
                ...new Set([...fala.partes(), painelDoAcerto(m, fala.segunda(), vocab[n][1])]),
                ...(r === 1 && logbook().guess ? [m.forecast[0], m.prediction, m.detail] : []),
              ]
            : [m.q, m.goal, ...readData(m, S), msg],
      )
    }
    if (a === 'voice' || a === 'prompt')
      return say(a === 'prompt' ? fala.pergunta() : fala.partes())
    if (a === 'endDemo') return endDemo(true)
    if (a === 'againDemo') {
      const voice = narrated
      endDemo(false)
      startDemo()
      if (voice) run('tell')
      return
    }
    if (demo) return
    if (a === 'demo') return startDemo()
    if (a === 'next' && realizador && !host.noNext && count(n) === 3) {
      const next = notebook.study.routeNext()
      if (next) {
        notebook.study.navigate(next)
        return transact(() => host.open(next))
      }
      if (next === 0) {
        notebook.study.finishRoute()
        return leave()
      }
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
      announceRead('Teste guardado no caderno. Altere um dado para comparar.')
      return
    }
    if (a === 'unpin') {
      logbook().pin = false
      save()
      paint()
      return
    }
    if (a === 'restart') {
      if (phase === 'win') return transact(() => host.restart())
      if (adultAdvanced && r === 2) notebook.adult.restore(0)
      if (visionAdvanced)
        logbook().verified = logbook().lastVerified = logbook().previousVerified = false
      delete logbook().axis
      delete logbook().probe
      keepCase()
      gapMode = !advanced && n === 44 && r === 1
      logbook().pin = false
      if (r === 1) logbook().guess = null
      reset()
      $('play').scrollTop = 0
      return
    }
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
      if (proof?.gateRI()) return run('tryIt')
      reason = i
      msg =
        visionAdvanced && r === 2 && !logbook().verified
          ? 'Investigue a mudança e registre um teste antes de concluir.'
          : 'Confira sua escolha com os dados do caso.'
      tone = ''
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
    const old = $('work')
    for (const q of [
      '.budgetX',
      '.evo',
      '.prices',
      '.target',
      '.tradeZone',
      '.bags',
      '.deadlines',
      '.splitset',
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
  function startDemo() {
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
    paused = false
    narrated = false
    if (m.curve) gapMode = !visionAdvanced
    if (m.training && m.kind !== 'review') {
      const { q, rows, init } = m.training
      m = { ...m, q, init, visual: rows ? { ...m.visual, rows } : m.visual }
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
    if (innerWidth < 741) $('speech').querySelector('span').textContent = demoText()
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
    demo = false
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
      )}</div>${btn('tell', ico('Volume2') + (narrated ? ' Com voz' : ' Narrar'), narrated ? 'narrating' : '', pr(narrated) + title(narrated ? 'Com voz · Desligar narração do exemplo' : 'Narrar o exemplo passo a passo'))}</div><h2>${advanced && m.kind === 'review' && stage === 0 ? 'Vamos testar duas frases e trocar a que não combina com os dados.' : demoText()}</h2>${vision ? viChange() : ''}<div class="move demoKeys">${btn('demoPrev', ico('ChevronLeft'), '', title('Passo anterior') + (!stage ? ' disabled' : ''))}${btn(stage === 3 ? 'againDemo' : 'pauseDemo', stage === 3 ? ico('RotateCcw') + ' Repetir' : paused ? ico('Play') + ' Seguir' : ico('Pause') + ' Pausar')}${btn('demoNext', ico('ChevronRight'), '', title('Próximo passo') + (stage === 3 ? ' disabled' : ''))}</div></div>`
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
    if (!busy && e.key === 'Escape' && !$('library').open && !$('play').hidden)
      demo ? endDemo(true) : leave()
  })
  const proof =
    realizador && !adultAdvanced
      ? mountEvidence({
          $,
          ico,
          logbook,
          save,
          silence,
          announceRead,
          safeV: escapeText,
          feedback,
          forwardMsg,
          resetReason: () => {
            reason = -1
          },
          current: () => ({
            n,
            r,
            m,
            bonus,
            phase,
            demo,
            sources: (bonus && practice[n - 1].sources) || evidenceSets[n],
          }),
          caseFor: (j, other) => (other ? practice[j - 1] : games[j - 1].rounds[2]),
          experimentVI: () => experimentVI(n, experiments, bonus, casosDoVisionario),
        })
      : null
  const notebook = vision
    ? (visionAdvanced ? mountAdvanced : mountNotebook)({
        practice,
        mountAdultAdvanced: adultAdvanced ? mountAdultAdvanced : undefined,
        resetReason: () => {
          reason = -1
        },
        mountStudy: realizador ? mountStudy : undefined,
        menu,
        current: () => ({ n, m, phase, exploring }),
        logbook,
        keepCase,
        save,
        syncProof,
        announceRead,
        tryIt,
        ART,
        $,
        btn,
        pic,
        ico,
        title,
        pr,
        levels,
        games,
        progress: book,
        count,
        host,
        open: (i) => {
          notebook?.study?.navigate(i)
          return transact(() => host.open(i))
        },
        silence,
        speak: (t) => (speaking ? silence() : say(t)),
        notice,
      })
    : null
  function syncVI() {
    if (notebook && host.attemptId) notebook.sync(key(), logbook())
  }
  if (host.screen === 'map') {
    menu()
    if (host.warning)
      notice('Não foi possível carregar todas as estrelas. Seu progresso continua salvo.')
  } else enter(host.game, host.level)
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
