export const styles = `*{box-sizing:border-box}
:host{display:block;line-height:normal;text-align:left;letter-spacing:normal;--unit:var(--u);--ink:#0f1a33;--blue:#1b5cf3;--green:#087b55;--muted:#475a7c;--line:#dce4f1;--shadow:#bdcadf;--paper:#eef3fa;--display:var(--font-baloo,"Baloo 2"),sans-serif;--u:clamp(12px,min(1.29vw,1.88vh),18px);font-size:var(--u);color:var(--ink);font-family:var(--font-nunito,Nunito),sans-serif;font-weight:850;background:#e9eef6}
main,h1,h2,h3,p{margin:0}
button,input{font:inherit;color:inherit}button{display:inline-flex;align-items:center;justify-content:center;border:0;cursor:pointer;line-height:1.08;gap:calc(.55 * var(--unit));border-radius:calc(1.13 * var(--unit));padding:calc(.68 * var(--unit)) calc(1.1 * var(--unit));font-weight:950;background:white;transition:filter .15s,transform .15s,box-shadow .15s;min-height:44px;touch-action:manipulation}
button:not(:disabled):hover{filter:brightness(.963);transform:translateY(-2px)}
button:not(:disabled):active{transform:translateY(2px)}button:disabled{cursor:default;opacity:.53}
button:focus-visible,input:focus-visible{outline:calc(.26 * var(--unit)) solid #6a3ae5;outline-offset:calc(.22 * var(--unit))}
img{display:inline-block;width:calc(var(--u)*var(--s)/16);max-width:100%;height:auto;aspect-ratio:1;object-fit:contain;flex:none;vertical-align:middle;user-select:none;pointer-events:none}
svg{height:1.45em;width:1.45em;flex:none;vertical-align:middle;stroke-linecap:round}
h1,h2,h3,b,.primary,.mainbtn,.flag,.amount,.plate,.choice,.district{font-family:var(--display);font-weight:800;line-height:1.04}
h1{font-size:calc(2.12 * var(--unit));letter-spacing:-.04em}h2{font-size:calc(2 * var(--unit));letter-spacing:-.025em}h3{font-size:calc(1.47 * var(--unit))}
small{font-weight:900;letter-spacing:.015em;color:var(--muted);font-size:calc(1.02 * var(--unit));line-height:1.13}
.white,.meter,.soft{background:white;box-shadow:0 calc(.28 * var(--unit)) 0 var(--shadow)}
.soft{color:#1d4eb8;background:#e3edff}
.yellow{color:var(--ink);background:#ffc02e;box-shadow:0 calc(.3 * var(--unit)) 0 #c68a01}
.green{color:white;background:var(--green);box-shadow:0 calc(.39 * var(--unit)) 0 #045438}
.blueBtn{color:white;background:var(--blue);box-shadow:0 calc(.34 * var(--unit)) 0 #113bb0}
.link{color:var(--blue);background:transparent}
.card{border-radius:calc(1.75 * var(--unit));background:white;box-shadow:0 0 0 2px var(--line),0 5px 0 2px var(--shadow);min-width:0}
main{max-width:min(96vw,calc(151vh + 35px),1510px);margin:auto;min-height:100svh;padding:clamp(14px,2.8vh,28px) 0;display:flex;flex-direction:column;gap:calc(1.45 * var(--unit));justify-content:center}
header,.brand,.meter,nav,.row,.col,.between,.side-title,.guide,.list-title,.go,.levels,.tools,.captions,.topline,.bench,.response,.steps,.sample{display:flex;align-items:center;justify-content:center;gap:calc(.8 * var(--unit))}
header{gap:calc(1 * var(--unit));flex:none}header button,.meter{height:calc(4.15 * var(--unit));min-height:48px;font-size:calc(1.15 * var(--unit));white-space:nowrap}
.brand{background:var(--green);border-radius:calc(1.38 * var(--unit));box-shadow:0 calc(.36 * var(--unit)) #035135;color:white;padding:calc(.54 * var(--unit)) calc(1.37 * var(--unit)) calc(.54 * var(--unit)) calc(.7 * var(--unit));justify-content:flex-start}
.brand small{color:white;font-size:calc(1 * var(--unit));display:block;margin-top:calc(.2 * var(--unit))}
.brand img,.gamebrand>span{background:white;border-radius:calc(1 * var(--unit));padding:calc(.33 * var(--unit))}
.gamebrand>span img{padding:0}
.gamebrand h1{font-size:calc(1.75 * var(--unit))}
.spacer,nav{flex:1}
.meter{border-radius:calc(1.1 * var(--unit));padding:0 calc(1.2 * var(--unit));gap:calc(.5 * var(--unit));font-weight:1000;font-size:calc(1.36 * var(--unit));white-space:nowrap}
.meter svg,.won svg,.done svg{fill:#ffc02e;stroke:#c07f00}
.mute,.back{width:calc(4.15 * var(--unit));padding:0}
nav{gap:calc(1.6 * var(--unit))}
nav button,.steps i{position:relative;border-radius:100%}
nav button{width:calc(3.6 * var(--unit));height:calc(3.6 * var(--unit));font:800 calc(1.6 * var(--unit))/1 var(--display);box-shadow:0 calc(.25 * var(--unit)) #9ad4b9;padding:0;min-width:44px}
nav button+button:before{content:'';position:absolute;height:calc(.45 * var(--unit));background:#96d2b8;width:calc(1.65 * var(--unit));right:100%;z-index:-1}
nav .here{background:#fff4c5;outline:calc(.25 * var(--unit)) solid #ffbe27;box-shadow:none}
.layout{display:grid;grid-template-columns:minmax(0,2.08fr) minmax(calc(22 * var(--unit)),1fr);gap:calc(1.35 * var(--unit));height:clamp(577px,calc(100svh - calc(10.2 * var(--unit))),875px)}
.atlas{border-radius:calc(2 * var(--unit));position:relative;isolation:isolate;container-type:inline-size;min-width:0;overflow:hidden;background-size:100% 100%;background-color:#a4e59e;box-shadow:0 0 0 2px #d6e1ed,0 5px #bdcadf}
.zone,.avatar{position:absolute;left:var(--x);top:var(--y);translate:-50% -50%}
.zone{background:none;flex-direction:column;padding:0;gap:0;min-height:0;--u:min(1.85cqw,2.14vh)}
.building{display:grid;place-items:center;position:relative;background:white;width:calc(var(--u)*7.6);height:calc(var(--u)*7.6);border-radius:50%;box-shadow:0 0 0 calc(var(--u)*.26) white,0 calc(var(--u)*.56) 0 calc(var(--u)*.2) #598d6799}
.zone.active .building{background:#fff9da;box-shadow:0 0 0 calc(var(--u)*.34) #1b5cf3,0 0 0 calc(var(--u)*.61) white,0 calc(var(--u)*.64) 0 calc(var(--u)*.42) #29487970}
.building b{position:absolute;top:-.26em;left:-.09em;border-radius:50%;display:grid;place-items:center;color:white;background:var(--c);border:calc(var(--u)*.2) solid white;width:1.9em;height:1.9em;font-size:calc(var(--u)*1.66)}
.zone.active b{background:var(--blue)}
.district{display:block;background:white;border-radius:2em;position:relative;margin-top:calc(var(--u)*-.19);padding:.37em .75em;font-size:clamp(14px,calc(var(--u)*1.37),24px);white-space:nowrap;box-shadow:0 .18em #31525732}
.zone.active .district{background:var(--blue);color:white}
.dots{display:flex;padding:.31em .44em;gap:.22em;background:white;border-radius:0 0 .8em .8em;box-shadow:0 2px #183f5230;font-size:var(--u)}
.dots i,.steps i{width:.58em;height:.58em;background:#d2ddeb;border-radius:50%}
.dots .full{background:#ffb00b}.dots .some{background:#239469}
.avatar{pointer-events:none;--u:min(1.81cqw,2.4vh);filter:drop-shadow(0 calc(.45 * var(--unit)) calc(.2 * var(--unit)) #28443940);animation:wave 2s ease-in-out infinite}
.directory,.mapkey{position:absolute;display:flex;align-items:center;gap:calc(.55 * var(--unit));left:calc(1.16 * var(--unit));font-size:calc(1.07 * var(--unit));z-index:1}
.directory{top:calc(1.1 * var(--unit));box-shadow:0 calc(.23 * var(--unit)) #647e9366}.directory svg{color:var(--blue)}
.mapkey{left:auto;bottom:calc(1.1 * var(--unit));right:calc(1.2 * var(--unit));background:white;color:#176748;padding:calc(.62 * var(--unit)) calc(1 * var(--unit));border-radius:calc(2 * var(--unit));box-shadow:0 calc(.2 * var(--unit)) #527c6570}
.side{display:flex;flex-direction:column;padding:calc(1.36 * var(--unit));gap:calc(.86 * var(--unit));min-height:0}
.side-title,.between,.list-title{justify-content:space-between}
.side-title h2{margin-top:calc(.3 * var(--unit))}
.side-title small,.list-title span{color:var(--c);letter-spacing:.07em}
.guide{justify-content:flex-start;gap:calc(.6 * var(--unit))}
.bubble{font:800 calc(1.39 * var(--unit))/1.14 var(--display);border:calc(.18 * var(--unit)) solid var(--blue);padding:calc(.96 * var(--unit)) calc(1.1 * var(--unit));border-radius:calc(1.24 * var(--unit));background:white}
.guide .bubble{flex:1}
.side .bubble{font-size:calc(1.18 * var(--unit));padding:calc(.77 * var(--unit))}
.side .guide img{width:calc(4.7 * var(--unit))}
.list-title{font-size:calc(1.15 * var(--unit));line-height:1}
.track{height:calc(.68 * var(--unit));border-radius:calc(1 * var(--unit));background:#e6edf7;overflow:hidden;margin-top:-calc(.25 * var(--unit))}
.track i{display:block;background:#2fbe78;height:100%}
.missions{position:relative;flex:1;overflow:auto;min-height:0;padding:calc(.13 * var(--unit)) calc(.5 * var(--unit)) calc(.5 * var(--unit)) calc(.1 * var(--unit));scrollbar-width:thin;scrollbar-color:#bfcee4 transparent}
.mission{border:calc(.15 * var(--unit)) solid var(--line);box-shadow:0 calc(.2 * var(--unit)) #d8e1ef;display:flex;width:100%;text-align:left;justify-content:flex-start;gap:calc(.85 * var(--unit));padding:calc(.66 * var(--unit));margin-bottom:calc(.68 * var(--unit));min-height:calc(5.45 * var(--unit))}
.mission.chosen{border-color:var(--blue);background:#edf4ff;box-shadow:0 calc(.21 * var(--unit)) #9eb9ed}
.mission.chosen>svg{color:var(--blue)}.mission>svg{margin-left:auto;color:#657ba0}
.mission b{font-size:calc(1.26 * var(--unit));display:block;margin-bottom:calc(.3 * var(--unit))}
.mini{background:#edf3fa;width:calc(3.94 * var(--unit));height:calc(3.94 * var(--unit));display:grid;place-items:center;flex:none;border-radius:calc(1 * var(--unit))}
.chosen .mini{background:white}
.stars{display:inline-flex;align-items:center;gap:calc(.2 * var(--unit));vertical-align:middle}
.stars i:not(.won) svg,.levels button:not(.done) svg{color:#53bc89;fill:white}
.stars svg{width:calc(1.25 * var(--unit));height:calc(1.25 * var(--unit))}
em{font-style:normal;font-size:calc(.91 * var(--unit));margin-left:calc(.6 * var(--unit));color:var(--green)}
.mainbtn{min-height:calc(4.3 * var(--unit));font-size:calc(1.75 * var(--unit));flex:none;border-radius:calc(1.37 * var(--unit))}
.mainbtn svg{width:1.3em}
.intro{display:grid;grid-template-columns:minmax(calc(19 * var(--unit)),29%) 1fr;gap:calc(1.45 * var(--unit));min-height:min(60vh,640px)}
.story,.tutorial,.win{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:calc(1.1 * var(--unit));padding:calc(1.65 * var(--unit))}
.story{position:relative;overflow:hidden;padding-top:calc(4 * var(--unit))}
.story>small{letter-spacing:.08em}.sample{background:var(--paper);padding:calc(.86 * var(--unit));width:100%;border-radius:calc(1.3 * var(--unit))}
.awning{width:100%;height:calc(2.1 * var(--unit));background:repeating-linear-gradient(90deg,var(--stripe,#d7473c) 0 10%,white 10% 20%);border-bottom:calc(.2 * var(--unit)) solid var(--ink)}
.story .awning{position:absolute;top:0;left:0}
.tutorial{container-type:inline-size;padding:calc(1.28 * var(--unit))}
.tutorial>.between,.captions{width:100%}.between h2{margin-right:auto}
.screen{width:100%;background:var(--paper);border-radius:calc(1.35 * var(--unit));padding:calc(.75 * var(--unit));display:flex;flex:1;--u:clamp(7px,1.57cqw,14px)}
.captions>div{flex:1;font:800 calc(1.36 * var(--unit))/1.1 var(--display)}
.steps{margin-top:calc(.65 * var(--unit));gap:calc(.33 * var(--unit))}.steps .active{width:calc(1.4 * var(--unit));border-radius:calc(1 * var(--unit));background:var(--blue)}
.go{justify-content:space-between;gap:calc(1.35 * var(--unit))}.levels{padding:calc(.75 * var(--unit));flex:1}.go .mainbtn{width:28%;align-self:stretch}
.levels button{background:var(--paper);flex:1;min-height:calc(3.6 * var(--unit));font-size:calc(1.14 * var(--unit))}
.levels .sel{background:#e4eeff;outline:calc(.18 * var(--unit)) solid var(--blue)}
.playing{display:flex;flex-direction:column;gap:calc(1 * var(--unit));min-height:min(calc(100svh - calc(10 * var(--unit))),840px)}
.playing .bubble{font-size:calc(1.62 * var(--unit));min-height:calc(4.7 * var(--unit));display:flex;align-items:center}
.wrong .bubble{border-color:#f1a223}
.toy{padding:calc(1.13 * var(--unit));display:flex;flex-direction:column;flex:1;min-width:0}
.table{width:100%;flex:1;display:flex;flex-direction:column;text-align:center;font-size:var(--u);gap:.76em;min-width:0}
.table button{font-size:1.14em;min-height:2.95em;padding:.58em .93em;gap:.45em}
.table small{font-size:1.13em}
.table b{font-size:1.53em}
.table .row,.table .col{gap:.7em;flex-wrap:wrap}
.col{flex-direction:column}
.topline{justify-content:space-between;flex-wrap:wrap;gap:.6em}
.topline>.row{background:#eef3fa;border-radius:1.3em;padding:.45em 1em}
.topline small{font-size:1em;font-weight:950}
.bench{flex:1;min-height:16em;position:relative;isolation:isolate;padding:.9em;width:100%;flex-wrap:wrap;gap:1.4em;background:linear-gradient(#eef6ff 74%,#dbecff 74%);border-radius:1.58em;align-content:center}
:is(.bag,.pack,.unit,.price,.power,.cash) .bench{background:linear-gradient(#fff6dc 74%,#ffebba 74%)}
:is(.half,.goal,.split,.grow,.pix,.income) .bench{background:linear-gradient(#eaf8ef 74%,#d3f0df 74%)}
:is(.file,.match,.stamp,.path) .bench{background:linear-gradient(#f1efff 74%,#e5dfff 74%)}
.amount,.flag,.ab,.tick{display:inline-flex;align-items:center;justify-content:center;border-radius:1.6em;gap:.28em;vertical-align:middle}
.amount,.flag{padding:.35em .65em;background:#ffefb7;font-size:1.38em}
.flag{background:#d1f7e2;color:#075638;font-size:1.22em}
.flag.warn{background:#ffe1cf;color:#8a370d}
.flag.gold{background:#ffdf7b;color:#5a3a00}
.flag.blue{background:#dceaff;color:#1745a6}
.ab{background:var(--blue);color:white;font-style:normal;width:1.7em;height:1.7em;font:800 1.28em/1 var(--display)}
.coins{display:inline-flex;max-width:15em;flex-wrap:wrap;gap:.15em;justify-content:center;vertical-align:middle}
.coins i{width:1.68em;aspect-ratio:1;border:.15em dashed #a2b6cc;background:white;border-radius:100%}
.coins img{animation:pop .32s}
.table .tile,.blank,.basket,.growth,.slip,.table .plate,.table .choice{font-size:1em;display:flex;flex-direction:column;background:white;gap:.73em;border:.19em solid #c9d7ea;box-shadow:0 .28em #c6d5ed;border-radius:1.47em;min-width:13em;min-height:13.2em;justify-content:center;align-items:center;padding:1em 1.2em;color:var(--ink);line-height:1.12}
.table .tile{max-width:27em}
.tile.wide{min-width:22em}
.table .lit,.table .attached{background:#e2edff;border-color:#1b5cf3;box-shadow:0 .26em #1d51b8}
.table .incorrect{background:#fff1df;border-color:#e58918;box-shadow:0 .24em #b66b22}
.table .source{background:#fff}.table .source.lit{outline:.24em solid #1b5cf3}
.table .tile.horizontal{min-height:3.1em;min-width:auto;flex-direction:row;background:#1b5cf3;color:white;font-size:1.24em;box-shadow:0 .3em #133aaa;border:none}
.shelf{border:.22em solid #152443;background:#fff3d3;border-radius:1.5em}
.shelf .row{padding:.85em}.shelf .awning,.tile .awning{border-radius:1.2em 1.2em 0 0;height:1.65em}
.table .food,.blank{min-width:8.4em;min-height:11.5em;font:800 1em/1.1 var(--display);gap:.49em;padding:.7em}
.blank{border-style:dashed;box-shadow:none;color:#725944;background:#fff9e9}
.blank img:first-child{opacity:.2}
.basket{background:#fffcf4;border:.22em dashed #a0b7d8;box-shadow:none;min-width:17em}
.basket .taken{padding:.5em;min-width:5em;min-height:0;gap:.25em;border-radius:1em}
.table .stall{min-width:22em;justify-content:flex-start;padding:0 0 1em;min-height:12em}
.table .stall>.row{padding:0 .6em}
.bench>.col:nth-child(2) .stall{--stripe:#2366d7}
.stall .coins{max-width:6em}
.table .plate,.table .choice{font-size:1.35em;min-height:2.55em;min-width:6em;padding:.4em 1.1em;flex-direction:row;border-radius:1em;gap:.5em}
.table .plate.dim{opacity:.6}
.match .bench>.col,.stamp .bench>.col{width:100%;gap:1.18em}
:is(.match,.stamp) .tile{width:24em;min-height:11.5em;padding:.8em}
:is(.match,.stamp) .tile b{font-size:1.34em}
.slot{width:100%;display:flex;align-items:center;justify-content:center;gap:.42em;padding:.58em .8em;border:.16em dashed #8eaddf;border-radius:1em;color:#2456b4;background:#eef6ff;font-size:1.08em}
.filled{background:#fff;border-style:solid;color:#0d3779}
.fact{font-size:1.25em;max-width:15em}
.days{display:flex;gap:.4em}
.days span{min-width:2.45em;background:#eaf1ff;padding:.6em;border-radius:.7em;font-size:1.15em}
.days .due{background:#ffdc76}
.days .when{outline:.22em solid var(--blue)}
.extra{display:flex;flex-basis:100%;align-items:center;justify-content:center;gap:1em}
.growth{width:100%;min-height:0;padding:.6em;flex-direction:row;gap:1.4em;background:#edfff1;border-color:#94d9b1;box-shadow:none}
.growth.simple{background:#e4efff;border-color:#aac7f2}
.growth .coins{max-width:7.5em}.growth>.row:first-child{width:11em}
.growth .col{min-width:7.6em;font-size:.85em}
.growth .col .coins img{width:1.49em}
.slip{position:relative;min-width:9em;min-height:9em}
.slip.used{background:#d8f7de;border-color:#6dce8e}.slip svg{position:absolute;top:.4em;right:.4em;color:#068656}
.response{flex-wrap:wrap;background:var(--paper);border-radius:1.3em;min-height:4.95em;padding:.65em;gap:.65em}
.response.prediction{background:#fff3c7}
.tick{width:2.45em;height:2.45em;background:white;border:.14em dashed #8fa7c8;color:#476187;font-style:normal}
.tick.ok{background:#0d815c;color:white;border:none}
.choice .ab{font-size:.84em}
.tools{justify-content:flex-end;padding:calc(.25 * var(--unit))}
.tools button{min-height:calc(4.4 * var(--unit));flex-direction:column;font-size:calc(1 * var(--unit));padding:calc(.52 * var(--unit)) calc(1.1 * var(--unit))}
.tools button svg{height:calc(1.65 * var(--unit));width:calc(1.65 * var(--unit))}
.tools [data-a=hint] svg{color:#ba6400}
.tip{margin-right:auto;color:var(--muted);display:flex;gap:calc(.55 * var(--unit));align-items:center;font-size:calc(1.12 * var(--unit))}.tip svg{color:var(--blue)}
.tools .primary,.primary{flex-direction:row;font-size:calc(1.66 * var(--unit));min-width:calc(11 * var(--unit));min-height:calc(4.32 * var(--unit))}
.screen .table{padding:.78em;background:white;border-radius:1.1em}.demotable .topline{justify-content:center}.demotable .bench{gap:.95em}
.demotable[data-frame="0"] :is(.food,.tile,.plate):first-child,.glow{outline:.24em solid #ed9a00;outline-offset:2px}
.win{min-height:min(72vh,790px);padding:calc(2 * var(--unit))}
.win h2{font-size:calc(2.45 * var(--unit));color:var(--green)}
.win .stars svg{width:calc(3 * var(--unit));height:calc(3 * var(--unit));animation:pop .53s}
.win .bubble{max-width:calc(44 * var(--unit))}
.receipt{background:var(--paper);border-radius:calc(1.25 * var(--unit));padding:calc(1.55 * var(--unit)) calc(2.4 * var(--unit))}.receipt b{font-size:calc(1.75 * var(--unit))}
.win p{color:var(--blue);font-size:calc(1.2 * var(--unit))}
.win .white{font:800 calc(1.35 * var(--unit)) var(--display);min-height:calc(4 * var(--unit))}
[data-drag]{touch-action:none;user-select:none}
.ghost{pointer-events:none;position:fixed;z-index:50;translate:-50% -50%;box-shadow:0 5px 14px #101e3633;border:2px solid var(--blue)}
dialog{border:0;border-radius:calc(2 * var(--unit));max-width:min(94vw,calc(62 * var(--unit)));width:100%;max-height:92svh;padding:calc(1.7 * var(--unit));box-shadow:0 16px 80px #15274644;color:var(--ink)}
dialog::backdrop{background:#0a1d48aa}
dialog.demo{max-width:min(94vw,calc(68 * var(--unit)))}
dialog .card{box-shadow:none;padding:0}
dialog h2{font-size:calc(2.23 * var(--unit))}
dialog h3{margin-top:calc(1.3 * var(--unit));margin-bottom:calc(.7 * var(--unit))}
dialog p{font-size:calc(1.15 * var(--unit));font-weight:750;margin:calc(.65 * var(--unit)) 0 calc(1 * var(--unit));line-height:1.44}
dialog input{width:100%;padding:calc(1 * var(--unit));border:2px solid #bccde8;border-radius:calc(1.05 * var(--unit))}
.pophead{display:flex;justify-content:flex-end;position:sticky;top:0;z-index:4}
.note{padding:calc(1 * var(--unit)) calc(1.3 * var(--unit));background:var(--paper);border-radius:calc(1.16 * var(--unit))}.note b{font-size:calc(1.5 * var(--unit))}
.directoryGrid{display:grid;grid-template-columns:repeat(2,1fr);gap:calc(.1 * var(--unit)) calc(.9 * var(--unit))}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@keyframes wave{50%{transform:translateY(-6px) rotate(-4deg)}}
@keyframes pop{from{scale:.68}70%{scale:1.1}to{scale:1}}
@media(max-width:1040px){.top span,.tip{display:none}.gamebrand h1{font-size:calc(1.45 * var(--unit))}.zone{--u:1.82cqw}.layout{height:min(78vh,670px);min-height:510px}.side{gap:calc(.72 * var(--unit))}.brand small{font-size:calc(.9 * var(--unit))}.playing{min-height:calc(100svh - calc(11 * var(--unit)))}.table .tile{max-width:23em}}
@media(max-width:800px){
 main{max-width:95vw;justify-content:flex-start}.layout{display:flex;flex-direction:column;height:auto;min-height:0}.atlas{aspect-ratio:1.25;width:100%;background-size:100% 100%}.side{min-height:0;display:grid;grid-template-columns:1fr 1.35fr;gap:calc(.8 * var(--unit)) calc(2 * var(--unit))}.missions{grid-column:2;grid-row:1/6;max-height:320px}.side .mainbtn{grid-column:1}.intro{grid-template-columns:1fr}.story{display:grid;grid-template-columns:auto 1fr;gap:calc(.55 * var(--unit));padding:calc(3 * var(--unit)) calc(1 * var(--unit)) calc(1 * var(--unit))}.story>img{grid-row:1/4;width:calc(7 * var(--unit))}.sample{display:none}.levels button{padding:calc(.5 * var(--unit))}.top,.mute,.back{padding:calc(.62 * var(--unit));width:44px}header{gap:calc(.66 * var(--unit))}.meter{padding:calc(.5 * var(--unit))}.tools{flex-wrap:wrap}.table .tile{min-width:10em}.table .wide{min-width:18em}.bench{gap:.8em}.screen{--u:1.46cqw}.playing .bubble{font-size:calc(1.36 * var(--unit))}}
@media(max-width:600px){
 header{flex-wrap:wrap;gap:calc(.6 * var(--unit));justify-content:space-between}.brand{flex:1 0 100%;padding:calc(.6 * var(--unit)) calc(1 * var(--unit))}.brand>img{width:calc(3.3 * var(--unit))}.brand h1{font-size:calc(1.65 * var(--unit))}.brand small{font-size:calc(1 * var(--unit))}.gamebrand{flex:1 0 75%}.gamebrand h1{font-size:calc(1.4 * var(--unit))}.gamebrand>span{padding:calc(.28 * var(--unit))}.gamebrand>span img{width:calc(2.5 * var(--unit))}
 .spacer{display:none}header button,.meter{min-height:44px;height:44px}nav{gap:calc(.7 * var(--unit))}nav button{min-width:39px;width:39px;height:39px;min-height:39px}nav button+button:before{width:calc(.8 * var(--unit))}
 .layout{gap:calc(1 * var(--unit))}.atlas{aspect-ratio:1.06}.zone{--u:1.82cqw}.district{font-size:clamp(10px,3.05cqw,15px);padding:.4em .45em}.directory,.mapkey{font-size:11px;min-height:31px;padding:calc(.43 * var(--unit)) calc(.72 * var(--unit))}.directory{left:6px;top:6px}.mapkey{bottom:6px;right:6px}
 .side{display:flex;gap:calc(.7 * var(--unit));padding:calc(1.05 * var(--unit))}.side-title img{width:calc(3.55 * var(--unit))}.missions{flex:auto;max-height:none}.mainbtn{min-height:50px}
 .story .bubble{font-size:calc(1.22 * var(--unit))}.tutorial{padding:calc(1 * var(--unit))}.between{flex-wrap:wrap;gap:calc(.42 * var(--unit))}.between h2{font-size:calc(1.55 * var(--unit))}.between button{font-size:calc(1 * var(--unit));padding:calc(.46 * var(--unit)) calc(.65 * var(--unit))}.captions{font-size:calc(1 * var(--unit))}.captions>div{font-size:calc(1.2 * var(--unit))}.captions button{padding:calc(.5 * var(--unit))}.go{flex-direction:column}.levels,.go .mainbtn{width:100%}.levels button{flex-direction:column;font-size:calc(.98 * var(--unit))}
 .playing .guide img{width:calc(4.4 * var(--unit))}.playing .guide .bubble{font-size:calc(1.29 * var(--unit))}
 .toy{padding:calc(.7 * var(--unit))}.playing .table{font-size:11px;--u:10.7px}.table:not(.demotable) button{min-height:44px}
 .bench{padding:.65em;gap:.7em;align-content:space-evenly}.topline{justify-content:center}
 .playing .bench>svg{display:none}.table .wide{min-width:18em}.playing .bench>.tile{min-width:10em;max-width:98%}.playing .tile.wide{width:97%}
 .playing .shelf .row{gap:.3em;padding:.44em}.playing .food,.playing .blank{min-width:7em;width:7em;padding:.34em;min-height:9.2em}.playing .basket{flex-direction:row;min-height:6.5em;max-width:99%;padding:.32em}
 .playing .tile img{max-width:5em}.playing .taken{min-width:4.1em;max-width:4.73em}.playing .basket>img{width:5em}.playing .basket>.row{gap:.3em}.playing .tile.taken img{width:3em}
 .playing .choice{padding:.33em .6em;min-width:3em}.playing .coins{max-width:11em}
 .tools{justify-content:center;gap:calc(.5 * var(--unit))}.tools button{padding:calc(.5 * var(--unit)) calc(.74 * var(--unit));min-height:45px}.tools .primary{min-width:calc(8 * var(--unit));font-size:calc(1.32 * var(--unit))}
 .playing .growth{flex-direction:column;padding:.35em}.playing .growth>.row{gap:.5em}.playing .growth .col{min-width:5em;font-size:.81em}.playing .growth .coins{max-width:5em}.playing .growth .coins img{width:1.12em}
 .playing .slip{min-width:6em;min-height:7em;padding:.6em}.playing .slip img{max-width:4em}
 .playing .plate{font-size:1.2em;min-width:6em;padding:.5em}
 .playing :is(.match,.stamp) .tile{width:98%;min-height:0;gap:.5em}.playing :is(.match,.stamp) .tile img{width:4.2em}
 .playing .bench>.col{max-width:100%}.playing .topline .row{max-width:100%;padding:.4em}
 .playing .tile.stall{width:22em;min-width:0}.playing .extra{flex-wrap:wrap}
 .win .row,dialog .row{flex-wrap:wrap}.win h2{font-size:calc(1.85 * var(--unit))}.win img{width:calc(5 * var(--unit))}.win{padding:calc(1.1 * var(--unit))}.directoryGrid{display:block}dialog{padding:calc(1 * var(--unit))}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}


.fact .note{margin:calc(1.2 * var(--unit)) auto}.fact p{font:800 calc(1.67 * var(--unit))/1.25 var(--display)}.fact{text-align:center}
.demotable[data-frame="0"] :is(.food,.tile,.plate):first-child{outline:none}
.demotable[data-frame="0"]:is(.match,.stamp) [data-a="pick:0"],.demotable[data-frame="1"]:is(.match,.stamp,.goal,.half,.split,.pix) [data-a="act:0"],.demotable[data-frame="0"] [data-drag="source"],.demotable[data-frame="0"]:not(.match,.stamp,.goal,.half,.split,.pix,[data-example="juice"]) [data-a="act:0"],.demotable[data-frame="0"][data-example="juice"] [data-a="act:1"],.demotable[data-frame="1"] .taken{outline:.27em solid #ed9a00!important;outline-offset:2px}
.demotable[data-frame="2"] .filled{background:#cef4da}
.table .tile.horizontal,.tools button,.table .plate,.choice{touch-action:manipulation}
.table [data-drag]{touch-action:none}
.ghost{min-width:0;max-width:calc(12 * var(--unit));display:flex;flex-direction:column}
.ghost img{max-width:calc(4 * var(--unit))}
.bench>.col,.topline>.row{max-width:100%}
@media(min-width:801px){
 main:has(.playing){padding:1.5vh 0;gap:calc(1.1 * var(--unit))}
 .playing{min-height:min(calc(100svh - calc(8.8 * var(--unit))),840px);gap:calc(.82 * var(--unit))}
 .playing .bench{padding:.68em}
 .playing .grow .bench>.col{flex-direction:row;justify-content:center}
 .playing .grow .growth{width:46%;flex-direction:column;flex:1;padding:.55em;gap:.7em;align-self:stretch}
 .playing .grow .growth>.row:first-child{width:auto}
 .playing .grow .growth>.row:nth-child(2){align-items:flex-start;gap:.38em}
 .playing .growth .col{min-width:6.8em;gap:.38em}
 .playing .growth .coins{max-width:6em}
 .playing .grow .growth>.row:nth-child(2)>svg{width:1em;margin-top:1.7em}
 .playing .grow .bench>.col:has(>.growth:only-of-type){flex-direction:column}
 .playing .grow .growth:only-of-type{width:auto}
 .playing .split .tile,.playing .half .tile{min-height:11.6em;gap:.5em;padding:.75em}
 .playing .table .choice{min-height:44px}
 .playing .tools{min-height:calc(4.8 * var(--unit))}
}
@media(min-width:801px) and (max-width:1090px){.playing .grow .growth>.row:nth-child(2)>svg{display:none}.playing .grow .growth .col{min-width:5.4em}}
@media(max-width:800px){.playing{min-height:0}.playing .bench{min-height:23em}.playing .tools{justify-content:center}.side{scroll-margin-top:calc(2 * var(--unit))}.playing .choice{min-height:44px}}
@media(max-width:600px){.tools button{padding:calc(.34 * var(--unit)) calc(.54 * var(--unit));font-size:calc(.95 * var(--unit))}.playing .bench{min-height:19em}.tools .primary{min-width:calc(7 * var(--unit));flex-grow:1}.directory{min-height:36px}.screen{--u:1.64cqw}.screen .table{gap:1em}.playing .table .plate{min-height:44px}.playing .tile .fact{font-size:1.32em}.playing .split .source{flex-direction:row;width:92%;min-height:auto}.playing .split .source img{max-width:3em}.playing .split .tile[data-drop]{max-width:12em;min-height:11em}.win .row{gap:calc(1 * var(--unit))}}

dialog.fact{max-width:min(92vw,calc(41 * var(--unit)));font-size:calc(1 * var(--unit))}
dialog.fact p{margin:calc(1 * var(--unit)) auto calc(.5 * var(--unit))}.fact .pophead{position:static}
@media(min-width:801px){
.playing .grow .bench>.col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
.playing .grow .bench>.col>.growth{width:100%;justify-content:flex-start}
.playing .grow .bench>.col>.growth:only-of-type{grid-column:1/-1}
.playing .grow .bench>.col>button{grid-column:1/-1;justify-self:center}
.playing .grow .growth>.row:nth-child(2){flex-wrap:nowrap;gap:.26em}
.playing .growth .col .coins{max-width:6.1em}.playing .growth .col .coins img{width:1.36em}
.playing .grow .growth .col{min-width:6.6em}
.playing .grow .growth>.row:first-child img{width:2em}
.playing .grow .growth{gap:.5em}
.playing .grow .growth>.row:nth-child(2)>svg{display:block;width:1.23em}
.playing .grow .bench{padding:.46em}
}
@media(min-width:601px) and (max-width:800px){.atlas{aspect-ratio:1.41}.side{padding:calc(.86 * var(--unit))}.missions{max-height:299px}.layout{gap:calc(1 * var(--unit))}.playing .table{--u:clamp(12px,1.74vw,14px)}.playing .bench{min-height:25em}}

/* Navegação da vila */
.mapfoot,.pager,.filters,.paytray,.till,.years,.cover,.cover i,.money,.note5{display:flex;align-items:center;justify-content:center;gap:calc(.5 * var(--unit))}
.mapfoot{gap:calc(1 * var(--unit));align-self:stretch}.mapfoot .mainbtn{min-width:0;font-size:calc(1.4 * var(--unit));flex:1;padding:.52em .4em;gap:.2em;min-height:calc(3.8 * var(--unit))}
.pager{white-space:nowrap;color:var(--muted);font-weight:900;font-size:calc(1.03 * var(--unit))}
.pager button{width:max(44px,calc(2.75 * var(--unit)));padding:0}
.filters{flex-wrap:wrap;justify-content:flex-start;margin:calc(.95 * var(--unit)) 0 calc(1.45 * var(--unit))}
.filters button{font-size:calc(1.05 * var(--unit));padding:calc(.55 * var(--unit)) calc(1 * var(--unit))}
.mission b{line-height:1.1}.mission .stars svg{color:#288060!important}.mission .stars .won svg{color:#996000!important}
.missions{display:flex;flex-direction:column;gap:calc(.7 * var(--unit))}
.missions .mission{margin:0;flex:1;min-height:min(calc(5.1 * var(--unit)),9vh);padding:calc(.55 * var(--unit)) calc(.7 * var(--unit))}
.missions .mini{width:calc(3.55 * var(--unit));height:calc(3.55 * var(--unit))}
.missions .mission b{font-size:calc(1.18 * var(--unit))}
h1:focus,.win h2:focus{outline:none}
.mission .mini img{max-width:90%}
.playing,.tutorial{position:relative}
.traveller{display:flex;align-items:center;position:absolute;translate:-50% -50%;z-index:10;pointer-events:none;filter:drop-shadow(1px 4px 4px #14366d47);white-space:nowrap}
.traveller b{background:white;border:.15em solid var(--blue);border-radius:.8em;padding:.35em .6em;font-size:1.25em}
.money,.note5{font:800 2.15em/1 var(--display);height:2em;width:2em;color:#734405;border-radius:50%;background:#ffdf4b;box-shadow:inset 0 0 0 .1em white,0 .11em #a75411;border:.09em solid #9e5611}
.d1{background:#e4f4ff;color:#20407a;border-color:#265095;box-shadow:inset 0 0 0 .1em white,0 .11em #174177}
.note5{width:2.8em;height:1.5em;border-radius:.24em;background:#bcebd6;color:#075638;border-color:#086443;box-shadow:inset 0 0 0 .09em white,0 .08em #086443}
.till,.paytray{flex-direction:column;gap:1em;padding:1em 1.3em;border-radius:1.55em}
.change .bench{background:linear-gradient(#fff6dc 70%,#ffebba 70%)}
.till{background:#eaeff9;border:.19em solid #909fc1;box-shadow:0 .33em #909fc1}
.table .tile.moneybtn{min-width:7.4em;min-height:7.55em;padding:.5em .85em}
.paytray{background:white;min-width:18em;min-height:14em;border:.25em dashed #9db4dd}
.paytray .money{font-size:1.72em}
.paytray>.row:nth-child(2){min-height:4em}
.years i{background:#eef3fa;border-radius:.5em;border:2px dashed #aac0dd;padding:.5em;min-width:2.4em;min-height:2.55em;font-style:normal;font-weight:900}
.years .filled,.cover i.safe{background:#d1f7e2;border:2px solid #078459;color:#075638}
.cover i{background:white;border:.16em dashed #96aace;border-radius:50%;height:2.35em;width:2.35em}
.table .compare{gap:1.1em}.compare .flag{font-size:1.12em}.compare>.row{gap:1em}
.demotable.change[data-frame="0"] [data-n="0"]{outline:none!important}
.demotable.change[data-frame="0"] [data-n="1"],.demotable.change[data-frame="1"] [data-n="0"]{outline:.27em solid #ed9a00;outline-offset:2px}
.demotable[data-frame="1"]:is(.cash,.income,.pack,.unit,.time,.price,.power,.path,.file,.offer,.read) [data-a="act:1"]{outline:.24em solid #ed9a00;outline-offset:2px}
@media(min-width:801px) and (max-width:1160px){.mapfoot{gap:calc(.65 * var(--unit))}.mapfoot .mainbtn{font-size:calc(1.24 * var(--unit))}.pager{gap:calc(.33 * var(--unit))}.mapfoot .mainbtn svg{max-width:1.14em}.side{padding:calc(1.1 * var(--unit))}.missions .mission{gap:calc(.55 * var(--unit))}.mini{width:calc(3 * var(--unit));height:calc(3 * var(--unit))}}
@media(min-width:601px) and (max-width:800px){.mapfoot{grid-column:1;flex-wrap:wrap}.missions{grid-row:1/6;max-height:none}.missions .mission{min-height:calc(5.15 * var(--unit))}.mapfoot .mainbtn{min-width:calc(8 * var(--unit))}}
@media(max-width:600px){
 .mapfoot{order:-1}.side .mapfoot{order:0}.missions .mission{min-height:66px}
 .playing .change .bench{gap:1.1em}.playing .till,.playing .paytray{padding:.64em;min-width:0;width:98%;min-height:0;gap:.58em}
 .playing .till>.row{flex-wrap:nowrap;gap:.62em}
 .playing .till .tile.moneybtn{min-width:7.4em;min-height:7em}
 .playing .till .col{flex-direction:row;gap:.45em}
 .playing .till .miniBtn{min-width:44px;padding:.23em;font-size:1.02em;flex-direction:column}
 .playing .paytray{flex-direction:row;flex-wrap:wrap}.playing .paytray img{width:2em}
 .playing .cover{gap:.18em}.playing .cover i{width:2em;height:2em}.compare .row{gap:.4em}
 .playing .table.change .miniBtn svg{height:1em;width:1em}
 .filters button{font-size:calc(1.02 * var(--unit));padding:calc(.5 * var(--unit))}
 .playing .table:not(.grow) .bench{min-height:0}
 .playing .table:is(.file,.offer,.read,.price,.time,.path,.power) .wide{width:100%;min-height:9em;gap:.43em;padding:.75em}
 .playing .table:is(.file,.offer,.read) .wide{display:grid;grid-template-columns:4.5em minmax(0,1fr);grid-template-rows:auto auto;min-height:8.5em;justify-items:center}
 .playing .table:is(.file,.offer,.read) .wide>img{grid-row:1/3;width:4em}.playing .wide>.years{grid-column:2}
 .playing .table:is(.match,.stamp) .tile img{width:3.3em}.playing .table:is(.match,.stamp) .tile{padding:.68em}
 .playing .table .response{gap:.42em}
 .playing .bench>.tile.wide .fact{font-size:1.28em}
 .playing .tools:has([data-a=ask]) .primary{flex-grow:1}
}
@media(max-width:360px){.playing .till .col{flex-direction:column}.playing .till .miniBtn{flex-direction:row}}
@media(prefers-reduced-motion:no-preference){
 .tile.attached .filled{animation:pop .29s ease-out}
 .demotable[data-frame="2"] .filled{animation:pop .4s ease-out}
 .win .stars .won svg{animation:starIn .64s ease-out}
 @keyframes starIn{0%{transform:scale(.34) rotate(-25deg)}60%{transform:scale(1.17) rotate(7deg)}}
}

.receipt{max-width:min(100%,calc(53 * var(--unit)));padding:calc(1.2 * var(--unit)) calc(1.7 * var(--unit))}.receipt>.row{align-items:flex-start}.receipt>.row>.col{max-width:calc(19 * var(--unit))}
.receipt .col{gap:calc(.43 * var(--unit))}.receipt .row{gap:calc(1.23 * var(--unit))}.receipt .row .col{min-width:calc(5.5 * var(--unit))}
.receipt .money{font-size:calc(1.4 * var(--unit))}.receipt .note5{font-size:calc(1.52 * var(--unit))}
.receipt .row .col b{font-size:calc(1.38 * var(--unit))}.receipt>.col>.row:last-child{background:white;padding:calc(.55 * var(--unit)) calc(1 * var(--unit));border-radius:calc(1 * var(--unit))}
.receipt small{letter-spacing:0}.win .bubble{max-width:calc(48 * var(--unit))}
.win{padding:calc(1.35 * var(--unit));gap:calc(1 * var(--unit))}.win>p{color:#314769}.win .link{color:#1745a6}
.demotable.change[data-frame="0"] [data-n="1"]{outline:none!important}
.demotable.change[data-frame="0"] [data-n="0"],.demotable.change[data-frame="1"] [data-n="0"]{outline:.27em solid #ed9a00!important;outline-offset:2px}
.missions .mission:only-child{flex:0 1 auto;min-height:calc(6.5 * var(--unit))}
@media(min-width:601px) and (max-width:1100px) and (orientation:portrait){
 :host{display:block;line-height:normal;text-align:left;letter-spacing:normal;--unit:var(--u);--u:clamp(12px,1.66vw,17px)}
 main{max-width:95vw;justify-content:flex-start}.layout{display:flex;flex-direction:column;height:auto;min-height:0;gap:calc(1.22 * var(--unit))}
 .atlas{width:100%;height:min(58svh,78vw);aspect-ratio:auto}
 .side{display:grid;grid-template-columns:1fr 1.35fr;gap:calc(.8 * var(--unit)) calc(1.6 * var(--unit));padding:calc(1 * var(--unit))}
 .missions{grid-column:2;grid-row:1/6;max-height:none}.missions .mission{min-height:calc(5.25 * var(--unit))}
 .mapfoot{grid-column:1;gap:calc(.74 * var(--unit))}.side .mapfoot .mainbtn{min-width:calc(7 * var(--unit))}
 .intro{grid-template-columns:1fr}.story{display:grid;grid-template-columns:auto 1fr;gap:calc(.55 * var(--unit));padding:calc(3 * var(--unit)) calc(1 * var(--unit)) calc(1 * var(--unit))}.story>img{grid-row:1/4;width:calc(7 * var(--unit))}.sample{display:none}
 .gamebrand h1{font-size:calc(1.52 * var(--unit))}.top span,.tip{display:none}
 .playing{min-height:min(74vh,80vw)}.playing .bench{min-height:24em}
 .playing .table{--u:clamp(12px,1.76vw,17px)}
 .playing .grow .bench>.col{display:flex;flex-direction:column}.playing .grow .growth{flex-direction:row;width:100%;justify-content:center}
 .playing .grow .growth>.row:first-child{width:10em}
 .playing .guide .bubble{font-size:calc(1.53 * var(--unit))}.playing .tools{justify-content:center}
 .screen{--u:1.55cqw}.table .wide{min-width:18em}.table .tile{min-width:10em}
 .mapkey{right:.75em}.top,.mute,.back{padding:calc(.72 * var(--unit));width:44px}
}
@media(max-width:600px){
 .receipt{max-width:100%;padding:.84em}.receipt .row{gap:calc(.65 * var(--unit))}.receipt .row .col{min-width:calc(4 * var(--unit))}.receipt .row .col img{width:calc(3.15 * var(--unit))}.receipt .row .col .amount img{width:calc(1.5 * var(--unit))}
 .win .row>button{font-size:calc(1.23 * var(--unit));min-width:0}.win .bubble{font-size:calc(1.26 * var(--unit))}
 .playing .table.pack .stall,.playing .table.unit .stall{min-height:9em;width:100%}.playing .table:is(.pack,.unit) .bench>.col{width:100%}
 .playing .pack .bench>.col{display:grid;grid-template-columns:minmax(0,1fr) 6.4em;gap:.6em}
 .playing .pack .bench>.col>.miniBtn{flex-direction:column;min-height:5em;padding:.42em}
 .playing .pack .stall>.row img{max-width:2.5em}
 .playing .pack .stall .row{gap:.44em}
 .playing .table:is(.path,.time,.price) .bench{gap:.88em}
 .playing .table.path .wide{display:grid;grid-template-columns:5em auto;justify-items:center}
 .playing .table.path .wide>img{grid-area:1/1/3/2}
 .playing .goal .source,.playing .pix .source{flex-direction:row;min-height:4em;width:100%}.playing :is(.goal,.pix) .source img{width:3em}
 .playing .table:is(.time,.power) .tile img{width:3.3em}.playing .days span{padding:.47em}
 .playing .table .amount img{width:1.5em}
 .playing .table .coins img{width:1.44em}
 .playing .table .taken img{width:3em}
 .playing .table .growth .coins img{width:1.12em}
}


@media(max-width:600px){
 .playing .table.power .tile .coins img{width:1.65em}
 .playing .table.power .coins{max-width:14em;gap:.2em}
 .playing .table.power .wide .col{gap:.46em}
 .playing .table.power .wide{padding:.57em}.playing .table.power .wide>.row{gap:.56em}
 .playing .table.power .tile img[data-art=wallet],.playing .table.power .tile img[data-art=bread]{width:2.8em}
 .playing .table.power .tile .coins img[data-art=bread]{width:1.65em}
 .playing .table button.choice{min-width:3em}
 .playing .table .response .row{flex-wrap:wrap}
 .playing .table :is(.tile,.response,.extra,.row,.col){min-width:0}
 .playing .table .bench>.col>.row>.tile{min-width:0}
 .playing .table .response>.row{gap:.42em}
 .playing .table .tick{width:2.24em;height:2.24em}
 .playing .table .extra .flag{font-size:1.06em}
 .playing .table .choice{font-size:1.25em}
 .playing .table .bench .tile.food{min-width:7em}
 .playing .table .bench .tile.taken{min-width:4.1em}
 .playing .table .bench .tile[data-drop]{min-width:10em}
 .playing .table.half .bench .tile{min-width:10em}
 .playing .table .bench .tile.wide,.playing .table .bench .tile.horizontal{min-width:0}
 .playing .table .tile.stall{width:100%}
 .playing .table .tile.moneybtn{min-width:7em}
 .playing .table .tile.source{max-width:100%}
}
@media(min-width:601px){.playing .table .miniBtn,.playing .table .plate{min-height:44px}}
.playing .table .tile:not(.source)[aria-pressed=true]{border-color:#1553c7}
[aria-current=step]{isolation:isolate}


:host([data-field]) main{min-height:0;max-width:100%;padding:8px}
:host([data-field]) .playing{min-height:0}
:host([data-field]) .playing .table{--u:clamp(10px,1.3vw,14px)}
:host([data-field]) .tools .tip{display:none}
:host([data-field]) .tools{flex-wrap:wrap}
:host([data-field]) .bench{max-width:100%}
#alert:not(:empty){position:sticky;z-index:10;top:0;padding:14px;text-align:center;color:#70300e;background:#fff1cf}
#app[aria-busy="true"]{opacity:.74;cursor:wait}
dialog{overscroll-behavior:contain}
`
