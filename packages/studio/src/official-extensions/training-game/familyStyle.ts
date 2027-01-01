export const cssGame = String.raw`
*{box-sizing:border-box}html,body{height:100%;margin:0;overflow:hidden;font:800 17px/1.25 'Baloo 2',system-ui,sans-serif;color:#102956}button{font:inherit;color:inherit;cursor:pointer;border:none;touch-action:manipulation;min-width:44px;min-height:44px}button:focus-visible,input:focus-visible{outline:4px solid #ffb600;outline-offset:2px}.home{display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:10px;height:100%;padding:12px 14px 16px;background-size:cover;background-position:center;background-color:#bee6ff;isolation:isolate}.home :where(*){min-width:0}.home button{min-height:44px;min-width:44px} .top,.pill,.question,.tile,.row,.stage,.controls,.screen,.hear{display:flex;align-items:center;justify-content:center;gap:8px}.top{justify-content:start}.pill,.question,.panel,.screen,.hear{border-radius:19px;background:white;box-shadow:0 3px #142d5325}.pill{padding:7px 12px;font-size:15px}.dots{gap:5px;padding:12px}.dots i{width:9px;height:9px;background:#ccd2ec;border-radius:100%}.dots .lit{background:#5548ee}.hear{margin-left:auto;border-radius:14px;min-width:44px}.question{padding:12px 15px;min-height:68px;justify-content:start;gap:14px;font-size:clamp(16px,4.6vw,21px)}.body{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:10px;min-height:0}.controls,.stage,.screen{flex-direction:column;text-align:center;min-height:0;gap:10px}.screen{grid-row:1/-1;align-self:stretch;padding:16px;overflow:auto}.screen h2{font-size:22px}.panel{padding:14px;background:#ffffffee;max-width:100%}.row{flex-wrap:wrap}.sheet{display:grid;gap:7px;width:100%;max-width:480px;max-height:100%;grid-auto-rows:minmax(44px,1fr)}.art{display:block;object-fit:contain;max-width:100%;max-height:100%;pointer-events:none}.tile{flex-direction:column;position:relative;border:2px solid #dbe0f4;background:white;padding:4px;border-radius:14px;min-height:44px;min-width:44px;gap:2px}.tile img{height:100%;max-height:clamp(44px,10vh,90px)}button.tile{box-shadow:0 4px #ccd3e7}button.chosen,.tile.chosen{background:#d8f7eb;border-color:#149964;box-shadow:0 4px #148153}.chosen:after{position:absolute;right:-3px;top:-5px;background:#088456;color:white;content:"\2713";font-size:15px;border:2px solid white;border-radius:50%;width:21px;height:21px}.play,.action,.soft{padding:10px 14px;background:#13875e;color:#fff;box-shadow:0 4px #096245;border-radius:15px;width:100%;min-height:50px}.action{background:#5047eb;box-shadow:0 4px #362ba4;width:auto;min-width:46px}.soft{background:white;color:#142d53;box-shadow:0 4px #c0cbe6}button:disabled{opacity:.6;cursor:default}button:active{transform:translateY(2px)}.board{padding:6px;background:#2a3775;border-radius:17px;gap:4px}.board .tile{border:0;border-radius:7px;box-shadow:none}.board .tile img{max-height:49px}.little .tile{padding:1px}.little .tile img{max-height:43px}.little{gap:5px}.home input[type=range]{width:100%;accent-color:#5047eb;height:44px}.mark{border:3px dashed #d55126}.wrong{outline:4px solid #ffad35}.track{position:relative;width:100%;height:140px;overflow:hidden}.track img{position:absolute;bottom:0;transform:translateX(-50%)}.home progress{width:100%;accent-color:#5047eb}.light{border:4px solid #fff;box-shadow:0 2px #142d53;width:64px;aspect-ratio:1;border-radius:50%}.hot{outline:5px solid #ffbf18;filter:brightness(1.35)}.home .compact{font-size:15px;line-height:1.15}.compact .tile{flex-direction:row}.compact .tile img{width:34px;height:34px}.compact button{padding:3px}.art.flip{transform:scaleX(-1)}.art.tilt{transform:rotate(30deg)}@media(min-width:700px){.body{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:4vw}.home{padding:18px;gap:16px}.controls{max-width:600px;width:100%;justify-self:center}.stage:only-child{grid-column:1/-1}.question{min-height:74px}.tile img{max-height:12vh}.sheet{max-width:560px}}@media(max-height:580px),(max-width:359px){.home{padding:5px 8px 10px;gap:6px;font-size:15px}.body,.controls,.stage{gap:6px}.question{padding:6px 9px;min-height:48px;font-size:15px}.pill{font-size:15px;padding:5px 7px}.dots{gap:3px}.dots i{width:6px;height:6px}.panel{padding:7px}.sheet{gap:4px}.play,.soft,.action{padding:5px 9px;min-height:44px}.tile img{max-height:43px}.light{width:48px}}@media(orientation:landscape) and (max-height:480px){.body{grid-template-columns:1fr 1fr;grid-template-rows:1fr}.home{overflow:auto}.question{min-height:44px}}
.sheet.bag{display:flex;flex-wrap:wrap;justify-content:center;padding:clamp(10px,4.5vw,20px);gap:clamp(7px,3vw,12px);max-width:510px}
.bag .tile{width:calc((100% + 10px) / var(--columns) - 12px);max-width:98px;min-height:52px;border-width:3px}
.bag .tile img{max-height:min(10vh,85px)}
.home .question{max-width:100%;overflow-wrap:normal}
.home progress{height:18px;max-width:480px}
.home .controls .time{max-width:180px;min-height:44px;border-radius:25px;height:auto;padding:7px 14px;font-size:15px}
@media(max-width:699px){.home .board{gap:3px;padding:4px}.home .board .tile{padding:0}.home .board .tile img{width:100%;max-height:44px}.home .board .tile{min-width:0}.home .compact .tile{flex-direction:row;font-size:15px}.home .compact .art{width:24px;max-height:32px}.home .little .tile{min-width:44px}.home .little .tile img{max-height:39px}.home .sheet.little{gap:4px}.home .body{grid-template-columns:minmax(0,1fr)}.home .stage{justify-content:safe center}.home .body:has(.steps){grid-template-rows:auto minmax(0,1fr)}.home .steps{grid-auto-rows:auto;gap:5px}.home .steps .tile{line-height:1.05}.home .steps .tile img{width:20px}.home .steps-tray img{height:34px}.home .steps-tray{padding:4px;width:100%}}
@media(min-width:700px){.home .stage,.home .controls{max-height:100%}.home .body{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}}
.rank{position:absolute;left:0;bottom:0;border-radius:50%;background:#142d53;color:white;padding:2px 5px}
.home .top{container-type:inline-size}.top .pill{white-space:nowrap;flex:none}
@container(max-width:450px){.top .jt-stars:has(i:nth-child(5)),.top .pill+.pill .jt-stars{display:none}}
@container(max-width:330px){.top .pill{padding-inline:5px}.top .jt-stars{display:none}}
.home .question>.art{flex:none}
.home .question>div{min-width:0}
.home .body .steps-tray{width:100%}
.home .body .steps .tile{align-items:center}
.home .slots .slot{min-height:46px}
.home .route{position:relative;width:min(90%,360px);height:min(100%,340px)}
.route svg{width:100%;height:100%}.route .light,.route img,.landscape button{position:absolute;transform:translate(-50%,-50%)}
.route .light{font-size:24px;opacity:1;border:3px solid #142d53;color:#102956;box-shadow:0 0 0 4px #ffffff90}
.route img{height:23%;max-width:23%}.walking{animation:walk .36s ease-out}
@keyframes walk{from{left:var(--fromX);top:var(--fromY)}}
.home .body:has(.landscape){grid-template-rows:repeat(2,minmax(0,1fr))}
.landscape{position:relative;border-radius:18px;border:3px solid #fff;width:100%;height:100%;max-height:345px;isolation:isolate}
.landscape:before{content:'';position:absolute;inset:0;background:linear-gradient(#ffffff35 52%,#81cf79 65%);border-radius:15px}
.home .landscape button{width:23%;height:31%;box-shadow:none;background:transparent;border:none;padding:0}
.landscape .tile img{max-height:100%;width:100%}.home .landscape .chosen{outline:3px solid #09825b;background:#ddfff366}
.home .landscape .mark{outline:3px dashed #c34918}
.home .little:not(:has(.tile:nth-child(20))) .tile img{max-height:clamp(45px,10vh,85px)}
.opposite img{max-width:39%;max-height:75%;bottom:11%}
.directions{width:100%}.directions .action{flex:1;height:clamp(60px,11vh,88px)}.directions svg{height:40px;width:40px}.action svg,.cmd svg{vertical-align:middle}
.airfield{height:90%;width:100%;max-height:320px;position:relative}
.arc{position:absolute;bottom:74px;left:11%;width:55%;height:calc(55% - 74px);border:4px dotted #4a49ae;border-left:none;border-bottom:none;border-top-right-radius:100%}.strip{position:absolute;inset:auto 0 25px;height:48px;border-radius:9px;background:#56617c;border:2px solid #253650}
.strip:before{content:'';position:absolute;inset:48% 4% auto;border-top:4px dashed white}
.zone{position:absolute;bottom:0;height:100%;background:#53e1bbce;border:2px solid #09835f;transform:translateX(-50%);display:grid;place-items:center;border-radius:5px}
.landing{position:absolute;transform:translateX(-50%);border-radius:100%;background:white;min-width:23px;line-height:23px;box-shadow:0 2px #102956}
.airfield>.art{position:absolute;max-width:22%;bottom:74px;transform:translateX(-50%)}
.flying{animation:land .72s ease-in-out}
@keyframes land{0%{left:11%;bottom:74px}48%{bottom:calc(45px - var(--lift))}}
.stack{--unit:min(5vh,37px);display:flex;flex-direction:column-reverse;width:min(100%,360px);position:relative;align-items:center;height:calc(var(--count)*var(--unit) + 6px);border-bottom:6px solid #142d53;margin-top:36px}
.finish{position:absolute;bottom:100%;border-bottom:3px dashed #142d53;width:100%;padding:4px;background:#ffffffe3;border-radius:12px 12px 0 0}
.axis{position:absolute;top:0;bottom:0;border-left:3px dashed #152f65}
.brick{position:relative;border:2px solid #142d53;height:var(--unit);border-radius:7px;display:flex;justify-content:center;align-items:center}
.crooked{transform:rotate(20deg)}.mass{font-size:15px}
.slots .slot{display:flex;align-items:center;gap:7px;padding:3px 7px;border-radius:14px;border:2px dashed #879ac1;background:#ffffffac;text-align:left}
.slot.full{background:#fff;border:2px solid #cad5ed;box-shadow:0 3px #abb8d9;opacity:1}
.ordinal{flex:none;border-radius:50%;background:#5047eb;color:#fff;width:26px;text-align:center;line-height:26px}
.slots .art{height:43px;flex:none}.home .steps .tile{flex-direction:column-reverse;line-height:1.12;padding:4px;justify-content:center}
.home .steps .tile img{width:78px;flex:none;height:clamp(43px,9vh,78px);max-height:78px}
.home .steps.dense .tile{flex-direction:row-reverse;font-size:15px}
.home .steps.dense .tile img{width:48px;height:48px}
.bin{border:3px solid #4053ae;min-height:94px}.token{padding:2px;border-radius:10px}.samples{display:flex;gap:3px;align-items:end;justify-content:center;margin-top:5px;min-height:40px}
.home .square{width:min(100%,51vh,390px);aspect-ratio:1;grid-auto-rows:1fr}
.home .square .tile{min-height:0}.home .square .tile img{max-height:84%}.home .square .art{position:absolute;inset:8%;width:84%;height:84%;max-height:84%}
@media(min-width:700px){.home .body:has(.landscape){grid-template-rows:minmax(0,1fr);gap:12px}.home .steps .tile img{width:88px;height:75px}.home .steps.dense .tile img{height:53px;width:60px}.home .square{width:min(100%,57vh,420px)}}
@media(max-width:699px){
 .home .body:has(.steps){grid-template-rows:minmax(0,1fr) auto}.home .body:has(.steps) .controls{max-height:100%}
 .home .body:has(.dense) .slots{display:flex;gap:2px;justify-content:center}
 .home .body:has(.dense) .slot{padding:1px;min-width:0;flex:1;flex-direction:column;justify-content:center}
 .home .body:has(.dense) .slots:has(button){display:grid;grid-template-columns:repeat(4,1fr)!important;grid-auto-rows:44px}
 .home .body:has(.dense) .slots:has(button) .slot{flex-direction:row;min-height:44px;gap:2px}
 .home .body:has(.dense) .slot .art{height:27px}
 .home .body:has(.dense) .slot .ordinal{font-size:14px;width:21px;line-height:21px}
 .home .body:has(.dense) .steps{gap:5px;grid-auto-rows:auto}
 .home .body:has(.square) .controls:has(.square){height:100%}
 .home .body:has(.controls .square){grid-template-rows:repeat(2,minmax(0,1fr))}
 .home .body:has(.controls .square) .square{width:min(100%,24vh)}
 .home .body:has(.controls .little) .square{width:min(100%,32vh)}
}
@media(max-height:590px) and (max-width:699px){
 .home .slots .slot{font-size:14px;line-height:1.05;padding:1px 3px}
 .home .slots .slot img{height:34px}
 .home .steps.dense .tile{font-size:13px;padding:1px;line-height:1.04}
 .home .steps.dense .tile img{width:41px;height:41px}
 .home .steps:not(.dense) .tile{font-size:14px;padding:2px;line-height:1.04}
 .home .steps:not(.dense) .tile img{height:43px}
 .home .little:has(.tile:nth-child(20)) .tile img{max-height:39px}
 .home .board .tile{min-height:44px}
}
.tile.trail{background:#9ef3d2}.program{width:100%;padding:5px;gap:3px;max-height:105px;overflow:auto}.cmd{padding:0;background:#5047eb;border-radius:10px;color:white}
@keyframes cross{from{left:5%}to{left:95%}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* O tamanho útil vem do quadro incorporado, inclusive nas miniaturas. */
.home{position:relative;display:flex;flex-direction:column;container-type:size;--ink:#142d53;--paper:#fff;--rim:3px solid var(--ink);--shade:0 5px #142d5340;--round:clamp(12px,2cqw,22px);color:var(--ink);padding:0;gap:0}
.home .family-work{display:contents}
.home [hidden]{display:none!important}
.home .top{order:-2;flex:none;z-index:3;padding:clamp(8px,1.6cqw,16px);height:clamp(58px,10cqh,78px)}
.home .pill,.home .hear{box-shadow:var(--shade);min-height:44px;gap:5px;line-height:1}
.home .top .pill{font-size:clamp(15px,1.8cqw,19px);padding:6px clamp(9px,2cqw,17px);border-radius:40px}
.home .top .hear{color:var(--ink);border-radius:16px}
.home .question{margin:0 auto 12px;max-width:calc(100% - 24px);min-height:0;flex:none;position:relative;align-self:center}
.home .body{flex:1;padding:clamp(9px,2cqw,24px);padding-top:4px;min-width:0}
.home .family-host{position:absolute;bottom:4%;left:1%;height:72%;width:30%;pointer-events:none;animation:jt-breathe 2.5s infinite}
.home .jt-tail{bottom:calc(-30 * var(--u))}
.home .question .jt-tail svg{width:100%;height:100%}
.home .screen{margin:auto;padding:26px;border:var(--rim);box-shadow:var(--shade)}
.home.jt-final{justify-content:center;align-items:center;padding:4%}
.home.jt-final:has(.family-host:not([hidden])) .screen{margin-left:35%}
.home .panel,.home .tile,.home .soft,.home .play,.home .action{border:var(--rim);border-radius:var(--round);box-shadow:var(--shade);line-height:1.13}
.home .soft,.home .play,.home .action{box-shadow:var(--shade),inset 0 -5px #142d532b;font-size:clamp(15px,2.1cqw,23px)}
.home .play{background:#119a71}.home .action{background:#5145e6}
.home .tile.chosen{border-color:#087c59;box-shadow:0 4px #117052}
.home .jt-back svg{display:block}
.home:is(.family-aviao,.family-contrario,.family-mudou,.family-todos) :is(.family-host,.family-host *,.jt-back *){animation:none!important}
.home.with-host .body{margin-left:30%;grid-template-columns:minmax(0,1fr);gap:clamp(6px,1.7cqh,16px);grid-template-rows:minmax(0,1fr) auto}
.home.with-host .controls{max-width:100%;width:100%;min-width:0}
.home.with-host .question{position:absolute;left:2%;top:max(66px,11%);width:28%;max-height:35%;padding:clamp(10px,1.4cqw,20px);font-size:clamp(16px,2.25cqw,24px);text-wrap:pretty}
.home.with-host .family-host{height:69%}
.home.with-host:is(.family-historia,.family-agora,.family-quanto,.family-pista) .question{position:relative;left:auto;top:auto;width:62%;margin:5% 4% 10px auto;max-height:none}
.home.with-host:is(.family-agora,.family-quanto,.family-pista) .jt-tail{display:none}
.home.with-host.family-historia .family-host{width:38%;height:84%}
.home.with-host.family-historia .body{margin-left:40%;display:flex;flex-direction:column;justify-content:center}
.home.family-historia .panel:empty,.home.family-historia .stage:has(>.panel:empty){display:none}
.home.family-historia .exit-choice{display:flex;flex-wrap:nowrap;justify-content:flex-start;text-align:left;gap:clamp(8px,2cqw,20px);padding:6px 14px;min-height:clamp(56px,12cqh,104px)}
.home.family-historia .exit-choice .art{order:-1;width:clamp(45px,15cqw,89px);height:clamp(43px,8.5cqh,72px);flex:none}
.home.family-historia .exit-choice:has(.art:only-child){justify-content:start}
.home .body:has(.board:not(.square)){grid-template-rows:minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);gap:8px}
.home .board:not(.square){width:min(100%,calc(var(--cols) * 125px));height:min(85%,calc(var(--rows) * 103px));grid-template-rows:repeat(var(--rows),minmax(0,1fr));max-width:none;background:transparent;padding:0;gap:clamp(5px,1.1cqh,12px);filter:drop-shadow(0 6px 2px #142d5335)}
.home .path-stone{position:relative;background:linear-gradient(#fff7de 4%,#ffe9ba 16% 86%,#e5b070 88%);box-shadow:0 3px var(--ink);border-radius:clamp(8px,1.55cqw,19px);border:clamp(2px,.34cqw,4px) solid var(--ink);display:grid;place-items:center;min-height:0}
.home .path-stone :is(img,svg){position:absolute;bottom:6%;width:96%;height:118%;max-height:none}
.home .path-stone.trail:empty:before{content:"";width:24%;height:14%;background:#c18855;border-radius:50%;transform:rotate(22deg);box-shadow:7px -10px #c18855}
.home .bump{background:#ffcd4a;animation:jt-bump .4s}.home .impact{position:absolute;top:-10%;background:#ffd352;right:-4%;font-size:15px;transform:rotate(-15deg);padding:4px;border-radius:12px;z-index:1}
.home .controls:has(.program){display:grid;grid-template-columns:auto minmax(0,1fr);width:100%;max-width:none;gap:10px}
.home .jt-strip.program{position:relative;inset:auto;transform:none;width:100%;max-width:none;display:flex;align-items:center;gap:7px;min-height:58px;padding:7px 9px;grid-column:1/-1;flex-wrap:wrap;max-height:160px}
.home .jt-strip .jt-command{width:44px;height:44px;box-shadow:none;margin:0}
.home .jt-command[aria-current]{box-shadow:0 0 0 3px #ffca3d}
.home .jt-strip .jt-command.jt-hit{background:#ffd452}
.home .directions,.home .route-actions{width:100%;display:flex;gap:6px;flex-wrap:nowrap}
.home .directions .action{padding:4px;flex:1;display:grid;place-items:center}
.home .route-actions button{flex:1 1 auto;padding:6px;font-size:clamp(15px,1.65cqw,20px);width:auto;height:100%;min-height:48px}
.home .slots{margin:auto;max-width:none;gap:16px;width:99%;align-self:center;grid-auto-rows:minmax(0,1fr)}
.home .slots .slot{position:relative;flex-direction:column;justify-content:center;align-items:center;border:3px dashed #142d53;gap:3px;font-size:clamp(15px,2cqw,19px);padding:8px 3px;background:#eef3ff;height:clamp(113px,23cqh,194px)}
.home .slots .slot.full{border-style:solid;background:white}
.home .slots .slot.next{border-color:#5744ed;background:#fff;box-shadow:0 0 0 6px #594ffa44}
.home .slots .slot img{height:clamp(40px,9cqh,80px);width:78%}
.home .slots.packed .slot{height:clamp(58px,12cqh,104px)}
.home .ordinal{position:absolute;top:-10px;left:-9px;display:grid;place-items:center;border:2px solid var(--ink);width:clamp(24px,3.5cqw,40px);height:clamp(24px,3.5cqw,40px);z-index:1}
.home .body .steps{width:100%;max-width:none;gap:10px}
.home .body .steps .tile{flex-direction:row-reverse;text-align:left;font-size:clamp(15px,1.9cqw,21px);padding:6px}
.home .body .steps .tile img{max-width:33%;height:clamp(46px,10cqh,72px)}
.home .body .steps.dense .tile img{height:44px}
.home .sheet.bag{max-width:none;gap:clamp(6px,1.3cqw,18px);padding:6px}
.home .bag .tile{width:calc((100% - 50px)/var(--columns));position:relative;max-width:128px;min-height:0;display:flex;padding:4px;align-items:center}
.home .bag .tile img{height:clamp(40px,11cqh,96px);width:100%}
.home .item-label{background:white;font-size:clamp(15px,1.7cqw,18px);line-height:1.1;padding:3px;text-align:center;border-radius:12px;overflow-wrap:anywhere}
.home .bag:has(.tile:nth-child(5):last-child){flex-wrap:nowrap}
.home .bag:has(.tile:nth-child(5):last-child) .tile:nth-child(2n){transform:translateY(-17%)}
.home .bag:has(.tile:nth-child(5):last-child) .tile:nth-child(3){transform:translateY(-31%)}
.home .family-box{width:min(90%,50cqh,390px);height:clamp(84px,24cqh,225px);pointer-events:none}
.home .controls:has(.family-box) progress{display:none}
.home .bin{position:relative;isolation:isolate;background:transparent!important;box-shadow:none;border:0;padding:0 8px 22px;min-height:114px;justify-content:flex-start}
.home .bin .family-box{position:absolute;inset:0;z-index:-1;width:100%;height:100%}
.home .sorting{background:white}
.home .bin-label{background:white;color:#142d53;padding:3px 11px;border:2px solid #142d53;border-radius:13px;line-height:1.12;overflow-wrap:anywhere}
.home .bin .samples{gap:3px;flex-wrap:nowrap}
.home .bin .token{border-radius:12px;padding:3px}
@container(min-width:1013px){
 .home:is(.family-contrario,.family-aviao) .track{height:clamp(185px,34cqh,300px)}
 .home:is(.family-contrario,.family-aviao) .track img,.home.family-quanto .stage>.art,.home .sorting .art{width:clamp(160px,22cqh,212px);height:clamp(150px,21cqh,210px)}
 .home.family-contrario .stage>.art{width:200px;height:160px}
 .home.family-quanto .stage>.art,.home:is(.family-aviao,.family-contrario) .track img{width:226px;height:203px}
 .home.family-contrario .track{overflow:visible}
 .home .sorting.large .art{width:clamp(230px,33cqh,316px);height:clamp(210px,30cqh,286px)}
 .home.family-quanto .row{gap:clamp(12px,1.6cqw,25px)}
 .home.family-quanto .row .tile{width:88px!important;height:88px!important}
 .home.family-quanto .row .tile img{width:78px;height:78px;max-height:78px}
 .home .sheet:has(.bin){max-width:660px;gap:12px}
 .home .bin{height:clamp(160px,24cqh,201px);padding-top:16px;font-size:21px}
 .home .bin .samples{margin-top:10px}
 .home .bin .token .art{width:150%;max-width:62px;max-height:58px}
}
@container(min-width:700px){
 .home.with-host .body:has(.bag){grid-template-rows:minmax(0,1fr) auto}
 .home.with-host .controls:has(.bag){height:auto}
 .home .controls:has(.steps.dense){max-height:55cqh}
 .home .family-work .steps:not(.dense) .tile{min-height:clamp(78px,14cqh,118px)}
 .home.family-ordem .body:has(.steps:not(.dense)){padding-bottom:clamp(15px,5cqh,42px)}
 .home.family-lista .controls>.family-box{height:min(29cqh,250px);width:min(90%,60cqh,455px)}
 .home.family-lista .bag .tile img{height:clamp(50px,13cqh,106px);max-height:106px}
 .home .family-work .slots:not(.packed) .slot img{height:55%;max-height:90px}
 .home.with-host.family-historia .exit-choice{min-height:clamp(76px,13cqh,116px)}
 .home.with-host.family-historia .exit-choice .art{height:clamp(58px,10cqh,88px);width:22%}
 .home.with-host.family-historia .question{margin-top:10cqh}
 .home .body .steps.dense{grid-template-columns:repeat(3,minmax(0,1fr))!important}
 .home.with-host:is(.family-torre,.family-igual,.family-mudou,.family-pista,.family-todos,.family-rota) .body{grid-template-columns:1fr 1fr;grid-template-rows:1fr;gap:14px}
 .home.with-host:is(.family-torre,.family-igual,.family-mudou,.family-pista,.family-todos,.family-rota) .stage:only-child{grid-column:1/-1}
}
@container(max-width:699px){
 .home.with-host .question,.home.with-host:is(.family-historia,.family-agora,.family-quanto,.family-pista) .question{position:relative;width:67%;margin:0 31% 10px 2%;top:auto;left:auto;max-height:none;font-size:clamp(15px,4.75cqw,19px);padding:9px 12px}
 .home .jt-talk .jt-tail{width:27px;height:19px;bottom:-16px}
 .home.with-host:not(.editing) .family-host,.home.jt-final .family-host{position:absolute;width:30%;height:clamp(103px,21cqh,164px);bottom:auto;top:3% ;left:auto;right:0}
 .home.with-host .body,.home.with-host.family-historia .body{margin-left:0;padding:10px 10px 14px;gap:8px}
 .home.with-host .body{margin-top:clamp(0px,calc(22cqh - 114px),58px)}
 .home.with-host .body:has(.landscape),.home.with-host .body:has(.controls .square){grid-template-rows:repeat(2,minmax(0,1fr))}
 .home .body:has(.landscape) .controls{height:100%}
 .home.with-host .body:has(.square) .square{max-height:100%;flex-shrink:0}
 .home .square .tile{min-height:0}
 .home .body:has(.landscape) .landscape{max-height:100%}
 .home .top{height:56px;padding:6px 9px}
 .home.with-host .top{max-width:72%}
 .home.with-host .top .pill{font-size:15px;min-height:39px}
 .home.with-host .top .jt-stars:has(i:nth-child(5)){display:none}
 .home.with-host .top:has(.pill+.pill) .pill:first-child{font-size:13px;white-space:normal}
 .home .jt-strip.program{max-height:113px}
 .home .controls:has(.program){grid-template-columns:1fr;gap:7px}
 .home :is(.directions,.route-actions) button{min-height:44px;font-size:15px}
 .home .board:not(.square){height:min(94%,calc(var(--rows) * 70px))}
 .home .body:has(.slots){grid-template-rows:minmax(0,1fr) auto;gap:7px}
 .home .slots:not(.packed){max-width:350px;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px}
 .home .slots:not(.packed){height:min(100%,36cqh)}
 .home .slots:not(.packed) .slot{height:100%;min-height:50px;font-size:15px;flex-direction:column;line-height:1.05;padding:5px;gap:1px}
 .home .slots:not(.packed) .slot img{max-height:52%;object-fit:contain}
 @container(max-height:630px){.home .slots:not(.packed) .slot{flex-direction:row}}
 .home .slots:not(.packed) .slot img{width:40%;max-height:52px}
 .home .body .steps:not(.dense) .tile{min-height:clamp(49px,8.5cqh,70px);font-size:15px;padding:3px;gap:4px}
 .home .body .steps .tile img{width:42px;height:42px}
 .home .body .steps.dense .tile{font-size:14px;padding:2px;gap:3px}
 .home .body .steps.dense .tile img{height:36px;width:35px}
 .home .body:has(.dense) .slots.packed .slot{height:44px;width:100%}
 .home .body:has(.dense) .slots.packed{grid-template-columns:repeat(4,1fr)!important;display:grid;gap:4px}
 .home .ordinal{width:21px;height:21px;font-size:14px;left:-5px;top:-6px}
 .home .sheet.bag{padding:0;gap:6px;flex-wrap:wrap!important}
 .home .bag .tile{width:calc((100% - 20px)/var(--columns));padding:2px;transform:none!important}
 .home .bag .tile img{height:clamp(32px,7cqh,60px)}
 .home .bag:has(.tile:nth-child(7)) .tile{width:calc(25% - 5px)}
 .home .bag .tile .item-label{font-size:15px;padding:0;line-height:1}
 .home .family-box{height:clamp(78px,17cqh,140px)}
 .home.jt-final:has(.family-host:not([hidden])) .screen{margin:20% auto 0}
}
@container(max-height:590px){
 .home .question.szt-msg{font-size:15px;padding:6px 10px;line-height:1.1}
 .home .controls{gap:5px}
 .home .body{padding-bottom:9px}
 .home .body:has(.dense) .slots.packed .slot{height:44px}
 .home .steps.dense .tile{min-height:44px}
}
`
