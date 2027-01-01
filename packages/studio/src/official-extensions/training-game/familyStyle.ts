export const cssGame = String.raw`
*{box-sizing:border-box}html,body{height:100%;margin:0;overflow:hidden;font:800 17px/1.25 'Baloo 2',system-ui,sans-serif;color:#102956}button{font:inherit;color:inherit;cursor:pointer;border:none;touch-action:manipulation;min-width:44px;min-height:44px}button:focus-visible,input:focus-visible{outline:4px solid #ffb600;outline-offset:2px}.home{display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:10px;height:100%;padding:12px 14px 16px;background-size:cover;background-position:center;background-color:#bee6ff;isolation:isolate}.home :where(*){min-width:0}.home button{min-height:44px;min-width:44px} .top,.pill,.question,.tile,.row,.stage,.controls,.screen,.hear{display:flex;align-items:center;justify-content:center;gap:8px}.top{justify-content:start}.pill,.question,.panel,.screen,.hear{border-radius:19px;background:white;box-shadow:0 3px #142d5325}.pill{padding:7px 12px;font-size:15px}.dots{gap:5px;padding:12px}.dots i{width:9px;height:9px;background:#ccd2ec;border-radius:100%}.dots .lit{background:#5548ee}.hear{margin-left:auto;border-radius:14px;min-width:44px}.question{padding:12px 15px;min-height:68px;justify-content:start;gap:14px;font-size:clamp(16px,4.6vw,21px)}.body{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:10px;min-height:0}.controls,.stage,.screen{flex-direction:column;text-align:center;min-height:0;gap:10px}.screen{grid-row:1/-1;align-self:stretch;padding:16px;overflow:auto}.screen h2{font-size:22px}.panel{padding:14px;background:#ffffffee;max-width:100%}.row{flex-wrap:wrap}.sheet{display:grid;gap:7px;width:100%;max-width:480px;max-height:100%;grid-auto-rows:minmax(44px,1fr)}.art{display:block;object-fit:contain;max-width:100%;max-height:100%;pointer-events:none}.tile{flex-direction:column;position:relative;border:2px solid #dbe0f4;background:white;padding:4px;border-radius:14px;min-height:44px;min-width:44px;gap:2px}.tile img{height:100%;max-height:clamp(44px,10vh,90px)}button.tile{box-shadow:0 4px #ccd3e7}button.chosen,.tile.chosen{background:#d8f7eb;border-color:#149964;box-shadow:0 4px #148153}.chosen:after{position:absolute;right:-3px;top:-5px;background:#088456;color:white;content:"✓";font-size:15px;border:2px solid white;border-radius:50%;width:21px;height:21px}.play,.action,.soft{padding:10px 14px;background:#13875e;color:#fff;box-shadow:0 4px #096245;border-radius:15px;width:100%;min-height:50px}.action{background:#5047eb;box-shadow:0 4px #362ba4;width:auto;min-width:46px}.soft{background:white;color:#142d53;box-shadow:0 4px #c0cbe6}button:disabled{opacity:.6;cursor:default}button:active{transform:translateY(2px)}.board{padding:6px;background:#2a3775;border-radius:17px;gap:4px}.board .tile{border:0;border-radius:7px;box-shadow:none}.board .tile img{max-height:49px}.little .tile{padding:1px}.little .tile img{max-height:43px}.little{gap:5px}.home input[type=range]{width:100%;accent-color:#5047eb;height:44px}.mark{border:3px dashed #d55126}.wrong{outline:4px solid #ffad35}.track{position:relative;width:100%;height:140px;overflow:hidden}.track img{position:absolute;bottom:0;transform:translateX(-50%)}.home progress{width:100%;accent-color:#5047eb}.light{border:4px solid #fff;box-shadow:0 2px #142d53;width:64px;aspect-ratio:1;border-radius:50%}.hot{outline:5px solid #ffbf18;filter:brightness(1.35)}.home .compact{font-size:15px;line-height:1.15}.compact .tile{flex-direction:row}.compact .tile img{width:34px;height:34px}.compact button{padding:3px}.art.flip{transform:scaleX(-1)}.art.tilt{transform:rotate(30deg)}@media(min-width:700px){.body{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:4vw}.home{padding:18px;gap:16px}.controls{max-width:600px;width:100%;justify-self:center}.stage:only-child{grid-column:1/-1}.question{min-height:74px}.tile img{max-height:12vh}.sheet{max-width:560px}}@media(max-height:580px),(max-width:359px){.home{padding:5px 8px 10px;gap:6px;font-size:15px}.body,.controls,.stage{gap:6px}.question{padding:6px 9px;min-height:48px;font-size:15px}.pill{font-size:15px;padding:5px 7px}.dots{gap:3px}.dots i{width:6px;height:6px}.panel{padding:7px}.sheet{gap:4px}.play,.soft,.action{padding:5px 9px;min-height:44px}.tile img{max-height:43px}.light{width:48px}}@media(orientation:landscape) and (max-height:480px){.body{grid-template-columns:1fr 1fr;grid-template-rows:1fr}.home{overflow:auto}.question{min-height:44px}}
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
`
