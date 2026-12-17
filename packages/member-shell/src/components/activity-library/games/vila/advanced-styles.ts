export const advancedStyles = `.table.notes .bench,.table.kit .bench,.table.factory .bench{background:linear-gradient(#fff6dc 74%,#ffebba 74%)}.table.budget .bench,.table.halves .bench{background:linear-gradient(#e7f8f0 75%,#d5f1e5 75%)}
.banknote{display:inline-flex;align-items:center;justify-content:center;min-width:3.2em;height:2.15em;background:#bdebe1;color:#08554f;border:2px solid currentColor;border-radius:.38em;box-shadow:inset 0 0 0 3px white,0 .17em 0 #78ab9a;font-size:1.03em;font-weight:900;transform:rotate(-4deg)}
.banknote b{font-size:1.26em}.banknote.money5{background:#e2ccff;color:#622385}.banknote.money10{background:#ffdbad;color:#8a3311}.counted{opacity:.48;transform:none}
.bills>.row{gap:.27em}.billdrop{border-radius:1em;border:2px dashed #709adb;background:#fff;padding:.3em 1.8em}.billdrop.landing{background:#ceffda}
.marbles{display:grid;grid-template-columns:repeat(6,auto);gap:.24em;padding:.42em;border-radius:.6em;background:#e7f1ff}
.marbles i{background:#ffcb41;border:2px solid #a96415;box-shadow:inset 0 0 0 .12em #ffe88a;width:1.12em;height:1.12em;border-radius:50%}
.ruler{display:flex;gap:2px}.ruler i{width:.66em;height:1.4em;background:#2190d7;border-radius:.13em}.ruler .added{background:#e3781c}.bench .tile.case .flag{white-space:normal}
.table.notes .wide,.table.kit .stall,.table.factory .wide,.table.halves .wide,.table.budget .wide{min-width:14em;max-width:48%}.table.notes .wide{max-width:100%;min-width:14em}
.table.notes .bench>.col{max-width:49%}.table.notes .bench{gap:1.4em}
.table.notes .demotable .wide{max-width:100%}
.table .tile.lit .marbles,.table .tile.lit .coins,.table .tile.lit .flag{animation:appearEA .3s ease-out}
@keyframes appearEA{from{opacity:.4;transform:translateY(-.5em) scale(.92)}}
@media(prefers-reduced-motion:reduce){.table .tile.lit *{animation:none!important}}
@media(max-width:980px){.table.notes .wide,.table.kit .stall,.table.factory .wide,.table.halves .wide,.table.budget .wide{min-width:11em}.marbles{grid-template-columns:repeat(4,auto);gap:.17em}.notes .banknote{min-width:2.45em}.table.notes .bench{gap:.5em}}
@media(max-width:600px){.table.notes .wide,.table.kit .stall,.table.factory .wide,.table.halves .wide,.table.budget .wide{min-width:0;width:48%;padding:.48em}.table.notes .wide{width:100%}.table.notes .billdrop{padding:.2em .4em}.marbles{grid-template-columns:repeat(4,auto);gap:.14em}.marbles i{width:.87em;height:.87em}.notes .banknote{min-width:2.05em}.table.notes .bench>.col{width:48%}.table.notes .bench{flex-wrap:nowrap}.table.halves .tile>.row{gap:.25em}}

.table.freeLab .miniBtn,.table.freeLab .horizontal{display:none}
.freeLab button:disabled,.playing .bench button:disabled{cursor:default}
.freeLab .counted{opacity:1}
.table.notes .banknote.counted{opacity:.72}
.table.budget .bench .tile.lit:has(.flag.warn){background:#ffefe2;border-color:#dc8123}
.table.notes .bills{touch-action:none}
.table.ledger .entry.posted,.table.budget .tile.lit,.table.halves .tile.lit{animation:appearEA .32s ease-out}
@media(prefers-reduced-motion:reduce){.table.ledger .entry.posted,.table.budget .tile.lit,.table.halves .tile.lit{animation:none}}
.billspace{display:inline-flex;align-items:center;justify-content:center;width:3.2em;height:2.23em;position:relative}
.billspace.empty{border:.12em dashed #78a6d0;background:#f2f8ff;border-radius:.38em;color:#286dad}
.billspace.empty svg{height:1.35em}
.billspace .banknote{width:100%;min-width:0}
.billspace:nth-child(even) .banknote{transform:rotate(5deg)}
.cash{display:flex;align-items:center;justify-content:center;gap:.32em;flex-wrap:wrap;max-width:21em}
.pocket{display:grid;place-items:center;position:relative;isolation:isolate;padding-top:1.05em;min-width:5.5em}
.pocket img{position:relative;z-index:2}
.pocket>span{position:absolute;top:.45em;transform-origin:50% 100%;transform:rotate(calc((var(--j) - 1)*12deg));font-size:.95em;z-index:1}
.pocket>span:only-of-type{transform:none}
.billdrop{display:flex;align-items:center;justify-content:center;padding:.1em 1.4em;width:100%;min-height:5.7em;transition:background .25s}
.table.notes .bench>.col{width:23.8em;max-width:47%;gap:.68em}
.table.notes .tile.bills{min-height:8.7em;width:100%;padding:.78em .4em}
.table.notes .tile.bills:disabled{opacity:1;cursor:default}
.ghost.noteGhost{padding:.22em;background:none;box-shadow:none;border:0}
.noteGhost .banknote{font-size:calc(1.37 * var(--unit))}
.table .labRecap{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.46em}
.labRecap>.flag{font-size:1.08em}
.labRecap>svg{width:1.3em}
.table.freeLab .topline{justify-content:space-evenly}
.table.freeLab .topline>button{display:none}
.table.prior .bench{background:linear-gradient(#edf6ff 74%,#dceaff 74%);gap:1.35em}
.table.prior .tile.changing{width:31em;max-width:48%;min-width:0;gap:.86em;padding:1em;min-height:13em}
.table.prior .tile.changing.lit{background:white;border-color:#619aff}
.evolves{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 1.55em minmax(0,1fr);align-items:center;gap:.36em;font-size:1.2em}
.evolves>span{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:.52em .26em;gap:.35em;min-height:6.1em;border-radius:.87em;background:#edf2fd;color:#142b54}
.evolves>span.reveal{background:#e0f7ed;color:#005939;animation:arrive .25s ease-out}
.evolves>span.coverNew{border:2px dashed #5280ea;background:#fff;color:#174bb8}
.evolves strong{line-height:1.16;overflow-wrap:anywhere}
.evolves .coverNew strong{display:flex;gap:.42em;align-items:center}.coverNew strong svg{width:1.45em}
.table.prior .bench .changing b{font-size:1.35em}
.table .evidence button.choice{max-width:20em}
.table .evidence{min-height:5.3em}
@media(max-width:1080px){
 .table.notes .tile.bills{min-width:0;min-height:8.7em}
 .cash{gap:.21em}.billspace{width:2.72em}.billspace .banknote{height:2em}
 .table.prior .tile.changing{padding:.65em}
 .table .labRecap{max-width:100%}
 .table.prior .bench{gap:.7em}
 .evolves{font-size:1.1em}
}
@media(max-width:600px){
 .table.notes .tile.bills{min-height:10.2em;padding:.43em}
 .table.notes .bench>.col{min-width:0;width:48%}
 .notes .billspace{width:2.4em;height:1.92em}
 .pocket{min-width:4.1em}
 .table.notes .billdrop{padding:.15em}
 .cash{gap:.35em .28em;max-width:11em}
 .table.prior .bench{flex-direction:column}
 .table.prior .tile.changing{width:98%;max-width:100%;min-height:0;gap:.29em}
 .table.prior .tile.changing>.row img{width:2.6em}
 .table.prior .tile.changing>.row b{font-size:1.34em}
 .evolves{font-size:1.25em}
 .evolves>span{min-height:4.19em}
 .table .labRecap .flag{font-size:1.1em}
 .playing .table .choice{font-size:1.24em;min-height:44px}
 .table .evidence button.choice{max-width:16em}
 .table .tile.wide.bills{max-width:100%}
}
@media(max-width:389px){
 .atlas .directory{padding:.47em .49em;left:.39em;top:.36em;gap:.15em;min-height:42px;font-size:calc(.91 * var(--unit))}
 .atlas .directory svg{width:1.08em}
}
@media(prefers-reduced-motion:reduce){.evolves>span.reveal{animation:none}}
@media(max-width:600px){
 .atlas .directory{top:auto;bottom:5px;left:6px;min-height:39px}
 .atlas .mapkey{min-height:39px;bottom:5px}
 .playing .table.pack .bench>.col:has(>.stall:only-child){display:flex;align-items:center}
}
@media(max-width:600px){
 .atlas .directory{min-height:44px}
 .playing .table.pack.freeLab .bench>.col{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:389px){
 .atlas .zone[data-a="zone:1"]{margin-top:-14px}
 .atlas .zone[data-a="zone:0"]{margin-top:-6px}
}
`
