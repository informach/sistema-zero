export const intermediateStyles = `.trade .bench,.ledger .bench,.freight .bench,.offer .bench{background:linear-gradient(#fff6dc 73%,#ffebba 73%)}
.proof .bench{background:linear-gradient(#edf6ff 74%,#dceaff 74%)}
.person,.entry{display:flex;flex-direction:column;gap:1em;border-radius:1.5em;background:white;align-items:center;justify-content:center;padding:1.2em;border:.2em solid #e6c184;box-shadow:0 .3em #d9ad65;min-width:14em}
.person>.row:last-child{background:#fff2cd;border-radius:1em;padding:.5em;min-width:10em;min-height:5.2em}
.person[data-drop]{border-style:dashed}
.table .tile.bid{min-height:7em;min-width:7.5em}
.table .tile.case{width:23em;min-height:12em;padding:.86em 1em}
.case .fact{max-width:15em;line-height:1.12;font-size:1.31em;min-height:2.1em;display:flex;align-items:center}
.entry{min-width:13.2em;gap:.7em}
.entry.posted{background:#ebfff5;border-color:#70cb9d;box-shadow:0 .3em #4ca781}
.entry.posted svg{color:#087650}
.bench .tile.case.lit{border-color:#729bf7;background:white}
.tile.case.lit .fact{color:#164698}
.table .evidence{background:#fff2c8}
.table .evidence .choice{font-size:1.24em;max-width:21em}
.table .evidence .flag{max-width:16em}
.stepnote{font:800 1.12em/1.1 var(--display);max-width:31em;color:#34486e;display:flex;align-items:center;gap:.42em}
.stepnote>svg{width:1.45em;flex-shrink:0;color:#1663cd}
.proof .topline .stepnote,.file .topline .stepnote{font-size:1.25em}
.table .tile.case .flag svg{width:1.25em}
.playing .case{min-width:0}
.playing .table .tick{width:2.15em;height:2.15em}
.table .choice{max-width:18em}
.table .tile.horizontal:disabled{background:#cdeeda;color:#0a7047;box-shadow:0 .26em #8cc5a7;opacity:1}
.table.trade .bench{gap:2em}
.table.trade .person:first-child{border-color:#72b6ed;box-shadow:0 .3em #539ce1}
.table.trade .person:first-child>.row:last-child{background:#e8f6ff}
.table .tile.case[aria-expanded=true] .fact,.entry.posted,.trade .person>.row:last-child img,.evidence{animation:arrive .28s ease-out}
@keyframes arrive{from{opacity:.45;transform:translateY(.5em)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
.demotable .bench{min-width:0}
.demotable.trade .bench{gap:.9em}
.demotable .person,.demotable .entry{font-size:.94em;padding:.85em}
.demotable[data-frame="1"]:is(.trade,.proof,.freight,.file,.offer) [data-a="act:1"]{outline:.24em solid #ed9a00;outline-offset:2px}
.demotable.trade[data-frame="0"] [data-a="act:0"]{outline:.24em solid #ed9a00;outline-offset:2px}
@media(max-width:1100px){.stepnote{max-width:24em}.playing .table .evidence .choice{font-size:1.14em}.gamebrand small{font-size:calc(.96 * var(--unit))}}
@media(min-width:601px) and (max-width:800px){.playing .table.trade .bench{gap:1em}.playing .trade .person{padding:.8em;min-width:12em}.playing .table .tile.case{width:21em}.playing .topline{justify-content:space-evenly}.playing .stepnote{order:4;max-width:95%;flex-basis:100%;justify-content:center}.playing .table .choice{font-size:1.23em}}
@media(max-width:600px){
 .table .tile.case{min-width:0;width:46%;padding:.56em;min-height:11.8em}
 .playing .tile.case .fact{font-size:1.15em}.playing .case b{font-size:1.25em}
 .table .tile.case .flag{font-size:1.05em}
 .trade .person{min-width:10em;padding:.54em;font-size:.85em}
 .trade .person img{max-width:4.1em}.trade .person>.row{flex-wrap:nowrap}
 .trade .person:first-child{order:0}.trade .person:last-child{order:1}.trade .bench>.col{order:2;flex-basis:100%}
 .table.trade .bench{gap:.9em}.demotable .bench{font-size:.8em}
 .stepnote{order:4;max-width:98%;flex-basis:100%;justify-content:center}
 .table .entry{min-width:11em;font-size:.92em;padding:.65em}
 .playing .table .tile.bid{min-height:5em;flex-direction:row}
 .playing .table .choice{font-size:1.1em}.playing .table .tick{width:1.79em;height:1.79em}
 .playing .response{gap:.43em}.playing .tools{flex-wrap:wrap}
 .table .evidence .choice{min-width:45%}
 .gamebrand small{font-size:calc(.85 * var(--unit))}
}


.lens{background:#ffdd70;box-shadow:0 .33em #ce8b21;color:#633b00;flex-direction:column;min-width:6.4em}
.lens svg,.traveller svg{width:2.5em;height:2.5em;stroke-width:2.5}
.traveller svg{color:#1447c4;background:white;border-radius:50%;padding:.4em;box-shadow:0 2px 6px #19294333}
.lens.lit{color:#103586}
.table.proof .case .row:first-child img,.table.file .case .row:first-child img{max-width:4.2em}
.table.proof .case,.table.file .case{max-width:40%;min-height:12.7em}
.table.proof .case b,.table.file .case b{max-width:10em}
.table.proof .case .row:first-child,.table.file .case .row:first-child{flex-wrap:nowrap}
.table .case .coins img{width:1.52em}
@media(min-width:801px){
 .playing :is(.parts,.income,.discount,.ledger) .topline .stepnote{max-width:22em}
 .playing .topline .stepnote{flex:1 1 12em;justify-content:center}
 .playing .topline{flex-wrap:nowrap}
 .playing .topline .miniBtn{flex-shrink:0}
 .playing .topline>.row,.playing .topline>.flag{flex-shrink:0}
 .win{padding:calc(1.48 * var(--unit));gap:calc(.8 * var(--unit))}
 .win .receipt{padding:calc(1.15 * var(--unit)) calc(2.1 * var(--unit))}
 .win .bubble{font-size:calc(1.36 * var(--unit))}
 .playing .bench{min-height:15.4em}
 .playing .table.proof .case,.playing .table.file .case{width:23.7em}
}
@media(max-width:800px) and (min-width:601px){
 .playing .table.proof .case,.playing .table.file .case{width:39%;min-height:15em}
 .playing .lens{min-width:5.1em}
}
@media(max-width:600px){
 .playing .table.proof .case,.playing .table.file .case{width:47%;max-width:47%;min-height:13.3em}
 .table .case .row:first-child{flex-direction:column;gap:.4em}
 .playing .table.proof .case b,.playing .table.file .case b{max-width:9.8em}
 .table.proof .lens{order:-1;flex-direction:row;flex-basis:58%;min-height:3em;padding:.5em}
 .lens svg{width:1.35em;height:1.35em}
 .playing .grow .growth{flex-direction:column;gap:.12em;padding:.32em}
 .playing .grow .bench>.col{gap:.6em;min-width:100%}
 .playing .grow .growth>.row:first-child{width:auto}
 .playing .grow .growth>.row:nth-child(2){gap:.15em;flex-wrap:nowrap}
 .playing .grow .growth .col{gap:.24em;min-width:4em}
 .playing .grow .growth .col .coins{display:none}
 .playing .grow .growth .col b{font-size:1.8em}
 .playing .grow .growth .col .amount{font-size:1.68em}
 .playing .grow .growth .col .flag{font-size:1.33em}
 .playing .grow .growth>.row:first-child img{width:2.4em}
 .playing .grow .growth>.row:first-child b{font-size:1.3em}
 .playing .grow .bench{min-height:16em}
 .playing .table .lens{min-height:44px}
 .playing .table .tile.bid{min-height:44px}
 .playing .table .evidence .choice{font-size:1.1em}
 .win .receipt{padding:calc(.8 * var(--unit))}
 .win .receipt .row{flex-wrap:wrap}
 .playing .ledger .entry{min-width:0;width:11.4em}
 .playing .ledger .entry .row{flex-wrap:nowrap}
 .playing .ledger .entry b{font-size:1.28em}
}

@media(min-width:801px){
 .demotable.grow .growth .col .coins img{width:1.13em}
 .demotable.grow .growth .col .coins{max-width:7em}
 .demotable.grow .growth{padding:.44em}
 .demotable.grow>.bench{padding:.49em}
 .income .tile{gap:.48em}
 .playing .income .topline .coins img{width:1.46em}
 .playing .topline .stepnote{line-height:1.04}
 .playing .table .topline .minibtn{white-space:nowrap}
}
@media (min-width:801px) and (max-height:780px){
 .playing .bench{min-height:14em}
 .playing .guide img{width:calc(4.4 * var(--unit))}
 .playing .guide .bubble{min-height:calc(4 * var(--unit))}
 .playing .table .tile{gap:.55em}
 .demotable .case{min-height:10em}
}
@media(max-width:600px){
 .playing .table.power .tile.wide,.playing .table.time .tile.wide{width:47%;min-width:0}
 .playing .table.time .days{justify-content:center;flex-wrap:wrap}
 .playing .table.time .days span{min-width:1.72em;padding:.32em;font-size:1em}
 .playing .table .tile.wide .amount{font-size:1.16em}
 .playing .table.power .tile.wide .row{display:grid;grid-template-columns:1fr 1fr}
 .playing .table.power .tile.wide .flag{font-size:1.05em}
 .playing .table.offer .entry{flex-direction:row;font-size:.91em;padding:.5em}
 .playing .table.offer .entry img{width:3.1em}
 .playing .table.offer .tile{gap:.35em}
 .playing .table.offer .bench>.col .row{flex-wrap:nowrap}
 .playing .table.offer .bench>.col .row .tile{min-width:0}
 .playing .table.offer .bench>.col .row .tile b{font-size:1.29em}
 .playing .table .stepnote{font-size:1.08em}
 .playing .table .choice{min-height:44px}
 .playing .tools .primary{min-height:48px}
}


.training{font:800 calc(1.12 * var(--unit))/1.15 var(--display);color:#195093;padding:.55em .8em;background:#e2efff;border-radius:2em}
.tutorial .between h2{margin:0}
.tutorial .between{gap:.6em}
.pophead{gap:calc(.9 * var(--unit))}
.tutorial [data-point]{position:relative;z-index:3;overflow:visible}
.tutorial .demotable .bench button:not([data-point]){outline:none!important}
.tutorial .demotable .bench [data-point]{outline:.25em solid #d98100!important;outline-offset:.18em}
.tutorial [data-point]::after{
 content:'';pointer-events:none;position:absolute;width:2.7em;height:2.9em;right:-.98em;bottom:-1.18em;
 background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 56'%3E%3Cpath d='M17 47 6 31 Q3 21 12 25 L17 29 17 8 A4 4 0 0 1 26 8 V23 18 Q30 12 34 19 Q39 15 41 22 Q48 19 48 28 L47 38 42 49 H20Z' fill='white' stroke='%23142348' stroke-width='3' stroke-linejoin='round' transform='rotate(-24 25 28)'/%3E%3C/svg%3E");
 filter:drop-shadow(0 .2em .13em #1a233944);animation:tapPoint 1.8s ease-in-out infinite}
@keyframes tapPoint{0%,90%,100%{transform:translate(.34em,.38em)}40%,57%{transform:translate(-.28em,-.24em) scale(.92)}}
.vocab{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(.85 * var(--unit));margin-bottom:calc(1 * var(--unit))}
.vocab button{padding:calc(1 * var(--unit)) calc(.5 * var(--unit));flex-direction:column;box-shadow:0 calc(.22 * var(--unit)) #c4d2ec;line-height:1.2;border:calc(.15 * var(--unit)) solid #c9d9f6}
.vocab .term[aria-pressed=true]{box-shadow:0 calc(.22 * var(--unit)) #1b5cf3;border-color:#1b5cf3;background:#e1efff}
.vocab span{max-width:17em;font-size:calc(1.12 * var(--unit));font-weight:800}
.vocab svg{color:#1348b3}
.vocab b{font-size:calc(1.32 * var(--unit))}
.trail{display:flex;align-items:center;gap:.5em;justify-content:center;margin-top:.55em}
.trail span{display:flex;gap:.5em;align-items:center;background:#fff;color:#36537d;border-radius:.8em;padding:.5em .7em}
.trail .past{background:#c1ebd3;color:#094b36}
.trail .current{background:#2156da;color:white}
.playing .bench .case.lit{background:linear-gradient(0deg,#f3f8ff,white);border-color:#6897eb}
.playing .bench .case .fact{font-weight:850;font-size:1.39em}
.playing .table .case .flag svg{height:1.25em}
.playing .table .case .flag{padding:.5em .84em}
.table .tile.case:not(.lit){border-style:dashed;border-color:#7995cc}
.playing .table .slot{min-height:2.85em}
.playing .table .plate{padding:.57em 1.38em}
.playing .table .response button:hover{filter:brightness(.98)}
.playing .table .response button:focus-visible{outline-color:#6829b0}
.table .tile.case .fact,.playing .table .slot{line-height:1.14}
.table .tile.horizontal:disabled{color:#075d3e}
.playing .table .plate.dim{opacity:1;color:#5d697c;background:#f4f7fb}
.playing .table .choice:focus-visible{outline-offset:.25em}
.table .choice.lit:not(.incorrect){background:#e1edff}
.playing .table .choice.incorrect{background:#ffeaca;border-color:#c36a1a}
.playing .response.compare{gap:.9em;background:#eaf1ff}
.playing .compare .row{flex-wrap:nowrap}
.playing .compare button{min-height:44px}
.playing .table .topline .proofnote{font-size:1.15em}
.table .topline .stepnote{line-height:1.12}
.playing .table .tile.stall{overflow:hidden}
.tile.stall .awning{border-radius:1em 1em 0 0}
:is(.playing,.tutorial) .table .case b{overflow-wrap:anywhere}
.table .bench .tile[data-drag]{cursor:grab}
.table .bench [data-drop].landing{outline:.29em solid #07845a;outline-offset:.2em;background:#d9f8ea}
.ghost{pointer-events:none!important;max-width:calc(10 * var(--unit));max-height:calc(8 * var(--unit));overflow:hidden;padding:calc(1 * var(--unit));display:flex;gap:calc(.42 * var(--unit));align-items:center;justify-content:center}
.ghost img{max-width:calc(4.8 * var(--unit))}
.ghost .coins,.ghost .amount,.ghost small{display:none}
@media(min-width:801px){
.playing .table .stepnote{font-size:1.2em}
.playing .table .tile.case,.playing .table.match .tile{min-height:13em}
.playing .table .tile.case b{font-size:1.65em}
.playing .table .plate,.playing .table .choice{min-height:max(44px,2.8em)}
.playing .table .tile.stall{min-height:13em}
}
@media(max-width:980px){.training{font-size:calc(1 * var(--unit));padding:.46em .5em}.tutorial .between{flex-wrap:wrap;justify-content:center}.tutorial .between h2{margin-right:auto}}
@media(max-width:600px){
 .training{width:auto;line-height:1;font-size:calc(.93 * var(--unit))}
 .tutorial .between{display:grid;grid-template-columns:1fr 1fr;gap:calc(.6 * var(--unit))}
 .tutorial .between h2{margin:0}
 .tutorial .between button{min-height:42px}
 .tutorial .screen{min-height:calc(13 * var(--unit))}
 .intro .story{padding:calc(2.3 * var(--unit)) calc(.8 * var(--unit)) calc(.7 * var(--unit));gap:calc(.3 * var(--unit))}
 .intro .story .bubble{padding:calc(.55 * var(--unit)) calc(.85 * var(--unit));min-height:calc(2.7 * var(--unit))}
 .intro .story h2{font-size:calc(1.48 * var(--unit))}
 .intro .tutorial{gap:calc(.64 * var(--unit));padding:calc(.7 * var(--unit))}
 .playing .bench .case .fact{font-size:1.18em}
 .playing .table .plate{padding:.52em .72em;max-width:47%}
 .playing .match .bench>.col>.row:first-child{width:100%}
 .playing .table .choice{min-width:3.4em}
 .playing .tools .primary{font-size:calc(1.2 * var(--unit));min-height:44px}
 .playing .table .slot{min-height:2em;padding:.4em}
 .playing .table.match .bench>.col>.row>.tile{width:46%;padding:.65em}
 .playing .table.match .bench>.col>.row{width:100%;align-items:stretch}
 .playing .table.match .bench b{font-size:1.24em}
 .playing .table.match .bench>.col>.row>.tile img{max-width:4.3em}
 .playing .table .topline{gap:.5em}
 .playing .table .topline .proofnote{font-size:1.1em}
 .playing .table .trail{gap:.3em}
 .playing .table .trail span{flex-direction:column;gap:.16em}
 .playing .table.parts .slip{min-width:0;width:21%;padding:.6em .3em}
 .playing .table.parts .slip img{width:3em}
 .playing .table.parts .slip b{font-size:1.22em}
 .playing .table.parts .bench>.col>.row{width:100%;align-items:stretch}
 .playing .table.parts .bench>.col{width:100%}
 .playing .table.pack .bench{padding:.5em;gap:.7em}
 .playing .table.pack .stall{gap:.35em;padding-bottom:.5em;min-height:0}
 .playing .table.pack .stall>.row{gap:.4em}
 .playing .table.pack .stall>.row b{font-size:1.16em}
 .playing .table.pack .stall .flag{font-size:1.06em}
 .playing .table.pack .stall .amount{font-size:1.2em}
 .playing .table.pack .stall>.row img:not(.amount img){max-width:3em}
 .playing .table .compare .row{flex-wrap:nowrap}
 .playing .table .compare .flag{font-size:1.15em}
 .playing .table .compare button{font-size:1em}
 .playing .table .response{gap:.55em}
 .playing .table .evidence .choice{max-width:48%;padding:.4em .5em}
 .playing .table .evidence .flag{max-width:11em}
}


.yearsline{display:flex;gap:.35em}
.yearsline .flag{font-size:1.15em;min-width:2em;padding:.32em;border-radius:.58em}
dialog .pophead{margin-bottom:calc(.8 * var(--unit))}
dialog.fact h2{line-height:1.12}
.table .whenLab .row{gap:.5em}
.table .whenLab .row button{width:44px;min-height:44px;min-width:44px;padding:0}
.playing .table .bench [data-drop].landing{outline:.3em solid #08835a;outline-offset:.16em;background:#d6f6e7}
.playing .table .bench [data-drop]{transition:background .2s}
@media(max-width:600px){
 main:has(.playing){gap:1em;padding:10px 0 12px}
 .playing{gap:calc(.65 * var(--unit))}
 .playing .toy{padding:calc(.65 * var(--unit))}
 .playing .guide .bubble{padding:calc(.56 * var(--unit)) calc(.75 * var(--unit));min-height:calc(3.3 * var(--unit))}
 .playing .guide img{width:calc(3.5 * var(--unit))}
 .playing .table{gap:.6em}
 .playing .table .response{padding:.5em}
 .playing .table .whenLab .row{display:flex;flex-wrap:wrap}
 .playing .table .whenLab small{width:100%}
 .playing .table .whenLab .flag{width:100%}
 .playing .split .tile img:not(.coins img){max-width:3.5em}
 .playing .table .tile.source{padding:.45em}
 .playing .table .tile.source img{max-width:3em}
 .playing .table.goal .wide{padding:.5em;min-height:0}
 .playing .table.goal .wide>.row img{max-width:3.9em}
 .playing .table.proof .tile.case .row,.playing .table.file .tile.case .row{gap:.34em}
 .playing .table .tile.case{gap:.5em}
 .playing .table.proof .tile.case .row img,.playing .table.file .tile.case .row img{max-width:3.2em}
 .playing .table .yearsline .flag{min-width:1.77em;font-size:1.05em}
 .tutorial .screen{--u:1.92cqw;padding:.38em}
 .tutorial .demotable .bench{font-size:1em;gap:.8em;padding:.5em}
 .tutorial .demotable.proof .bench{display:grid;grid-template-columns:1fr 1fr}
 .tutorial .demotable.proof .bench .lens{grid-column:1/-1;width:auto;justify-self:center;min-height:0}
 .tutorial .demotable:is(.proof,.file) .case{width:100%;max-width:100%;min-height:12em}
 .tutorial .demotable.file .bench{display:grid;grid-template-columns:1fr 1fr}
 .tutorial .demotable .case .fact{font-size:1.55em}
 .tutorial .demotable .case .row:first-child{flex-direction:row}
 .tutorial .demotable.match .tile{width:44%}
 .tutorial .demotable.match .bench>.col>.row{width:100%}
 .tutorial .demotable:not(.match,.proof,.file,.trade) .bench{font-size:.75em}
 .tutorial .demotable.trade .bench{font-size:1.08em}
 .tutorial .demotable.trade .tile.bid{flex-direction:row;min-height:4.3em}
 .tutorial .demotable.trade .bid img{width:2.7em}
 .tutorial .demotable.trade .person{font-size:1em}
 .tutorial .demotable .topline{font-size:1.05em}
 .tutorial .demotable.trade .topline{font-size:.86em}
 .tutorial .demotable.proof .lens{padding:.25em .75em}
 .tutorial .demotable.proof .lens svg{width:1.3em;height:1.3em}
}


dialog.fact{max-width:min(94vw,calc(48 * var(--unit)))}
dialog.fact .pophead{position:sticky;top:0;pointer-events:none}
dialog.fact .pophead button{pointer-events:auto}
dialog.fact .vocab button{min-height:calc(7 * var(--unit));padding:calc(.7 * var(--unit));display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;gap:calc(.34 * var(--unit)) calc(.6 * var(--unit));text-align:left}
dialog.fact .vocab .term img{grid-row:1/3}
dialog.fact .vocab .term svg{grid-column:3;grid-row:1/3}
dialog.fact .vocab .term b{align-self:end}
dialog.fact .vocab .term span{align-self:start;grid-column:2}
dialog.fact .vocab .term:last-child:nth-child(odd){grid-column:1/-1}
dialog.fact .vocab .term:last-child:nth-child(odd) span{max-width:none}
dialog.fact .note p{font-size:calc(1.36 * var(--unit))}
@media(max-width:600px){
 dialog.fact .vocab{grid-template-columns:1fr}
 dialog.fact .vocab button{min-height:calc(5.3 * var(--unit))}
 dialog.fact .vocab .term span{max-width:none}
 .playing .offer .bench .row:first-child .flag{font-size:1em}
 .playing .offer .bench .row:first-child{gap:.3em;flex-wrap:wrap!important}
 .playing .offer .bench .row:first-child img:not(.amount img){width:2.6em}
 .playing .offer .bench .row:first-child .flag img{width:1.54em}
 .playing .offer .bench>.col{gap:.42em}
 .playing .table.offer .bench .tile{padding:.46em;min-height:9em}
 .playing .table.offer .entry{padding:.3em}
 .side .mapfoot{display:flex;flex-wrap:nowrap}
 .side .mapfoot .mainbtn{min-height:44px}
 .side .mapfoot .pager button{height:44px}
 .side .mapfoot .pager{gap:calc(.35 * var(--unit))}
 .side .mapfoot .pager span{white-space:nowrap}
 .side .mission.chosen{outline:0}
}


@media(min-width:801px) and (max-width:1100px) and (orientation:portrait){
 .playing .table .topline{flex-wrap:wrap;justify-content:space-evenly}
 .playing .table .topline .stepnote{order:4;max-width:94%;flex-basis:100%;justify-content:center;text-align:center}
 .playing .table .topline>.row{flex-shrink:1;max-width:100%}
 .playing .table.bag .topline>.row{padding:.35em .55em;gap:.45em}
 .playing .table{--u:min(1.68vw,17px)}
 .playing .table .choice{max-width:16em}
}
@media(min-width:801px) and (max-width:955px){
 .playing .topline{flex-wrap:wrap;justify-content:space-evenly}
 .playing .topline .stepnote{max-width:94%;order:4;flex-basis:100%;justify-content:center}
}


@media(min-width:801px) and (max-height:750px){
 main:has(.playing),main:has(.win){padding:10px 0;gap:calc(1 * var(--unit))}
 .playing{gap:calc(.75 * var(--unit))}
 .playing .toy{padding:calc(.9 * var(--unit))}
 .win{gap:calc(.64 * var(--unit))}
 .win .receipt{padding:calc(.85 * var(--unit)) calc(1.6 * var(--unit))}
 .win .receipt .col{gap:calc(.3 * var(--unit))}
}


@media(min-width:801px) and (max-height:660px){
 .playing .table:is(.half,.split) .tile img:not(.coins img){width:3.5em}
 .playing .table:is(.half,.split) .tile{min-height:10em;padding:.65em;gap:.48em}
 .playing .table:is(.half,.split) .bench{min-height:12.5em;padding:.65em}
 .playing .table:is(.half,.split) .topline{gap:.35em}
 .playing .table:is(.half,.split){gap:.54em}
 .playing .table:is(.half,.split) .tile.source{padding:.75em}
}


@media(min-width:801px) and (max-height:660px){
 .playing .table.half .tile{width:16em}
 .playing .table.half .tile .coins{display:grid;grid-template-columns:repeat(6,1.43em);gap:.18em;max-width:none}
 .playing .table.half .tile .coins img,.playing .table.half .tile .coins i{width:1.43em;height:1.43em}
 .playing .table.half .topline .stepnote{order:0;flex:1;max-width:18em}
}

`
