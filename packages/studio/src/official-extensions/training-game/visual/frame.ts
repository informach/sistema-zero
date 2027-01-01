import { boxesCss } from './boxes'
import celebration from './celebration.generated.json' with { type: 'json' }
import { classicCss } from './classic'
import illustrations from './illustrations.generated.json' with { type: 'json' }
import { dictionarySource } from './names'
import { pathCss } from './path'
import { questionCss } from './question'
import { stageCss } from './stage'
import { storyCss } from './story'
import view from './view.generated.json' with { type: 'json' }
export function visualRuntime(family: boolean) {
  return (
    'var zappyFaces=' +
    JSON.stringify(
      family
        ? {}
        : {
            festa: celebration.celebrating.dataUrl,
            alegre: celebration.happy.dataUrl,
            duvida: celebration.thinking.dataUrl,
          },
    ) +
    ', V=' +
    illustrations +
    ';' +
    dictionarySource(family) +
    view +
    '\n' +
    String.raw`
function layer(parent,cls){var node=el('div',cls);parent.appendChild(node);return node;}
function svgBox(w,h,inside,fit){
 return '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="'+(fit||'xMidYMid meet')+'" xmlns="http://www.w3.org/2000/svg">'+inside+'</svg>';
}
function symbol(path){return svgBox(24,24,'<path d="'+path+'" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');}
function roundStars(c){
 var d=el('span','jt-stars'); d.setAttribute('aria-hidden','true');
 if(S.rules.total<=10)for(var i=1;i<=S.rules.total;i++){
 var star=el('i');star.innerHTML=svgBox(26,26,V.estrela(13,13,11.7,i<S.round||i===S.round&&c.done?'#ffcb45':'white','stroke="#142d53" stroke-width="2.5" stroke-linejoin="round"'));d.appendChild(star);}
 return d;
}
function repaintScene(){
 var view=S.view;if(!view)return;
 var w=S.root.clientWidth||1013,h=S.root.clientHeight||720;
 var key=readyId(S.look.scene),id=key==='espaco'?'planeta':key==='dinos'?'vale':key;
 var crowded=id==='aeroporto'&&!!(S.current&&S.current.sortItems&&S.current.sortItems.length>4);
 if(view.w===w&&view.h===h&&view.art===S.look.scene&&view.crowded===crowded)return;
 view.crowded=crowded;
 view.w=w;view.h=h;view.art=S.look.scene;
 var f=Object.prototype.hasOwnProperty.call(V.CENARIO,id)&&V.CENARIO[id];
 if(f){
 var ratio=Math.max(.4,Math.min(.55,(V.LUGAR[key]||V.LUGAR.feira)[5]/720));
 view.back.innerHTML=svgBox(w,h,f(w,h,h*ratio),'none');
 }else ART.paintScene(view.back,S.look.scene);
}
function createView(){
 if(S.view)return S.view;
 var root=S.root;
 var v=S.view={back:layer(root,'jt-back'),top:layer(root,'szt-top'),question:layer(root,'szt-q'),game:layer(root,'jt-play'),party:layer(root,'jt-party')};
 v.back.setAttribute('aria-hidden','true');v.party.setAttribute('aria-hidden','true');
 v.label=layer(v.top,'szt-pill');v.icons=layer(v.top,'szt-icons');
 function icon(label,path,fn){var b=el('button','szt-icon');b.type='button';b.setAttribute('aria-label',label);b.innerHTML=symbol(path);b.onclick=fn;v.icons.appendChild(b);}
 icon('Ouvir a pergunta de novo','M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6m3-9q6 6 0 12',function(){speak(v.readback);});
 icon('Pausar o jogo','M5 4h4v16H5zM15 4h4v16h-4z',function(){api.pause();});
 v.host=layer(v.question,'szt-host');v.message=layer(v.question,'szt-msg');
 v.message.setAttribute('role','status');v.message.setAttribute('aria-live','polite');
 repaintScene();
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){
 if(S.view===v&&S.current&&!S.disposed&&!S.paused&&S.rules.mechanic==='historia')render();
 });
 if(window.ResizeObserver){v.observer=new window.ResizeObserver(function(){
 if(S.view!==v||S.paused||S.disposed)return;
 var w=v.w,h=v.h;repaintScene();
 if((w!==v.w||h!==v.h)&&S.current)render();
 });v.observer.observe(root);}
 return v;
}
function updateView(c){
 var v=createView();repaintScene();
 var key=S.round+'-'+!!c.done;
 if(v.step!==key){
 v.step=key;v.label.textContent='Rodada '+S.round+' de '+S.rules.total;v.label.appendChild(roundStars(c));
 if(v.clock)v.clock.remove();
 if(c.timeLeft!==undefined){v.clock=el('span','szt-pill szt-clock',String(c.timeLeft));v.clock.setAttribute('role','timer');v.clock.setAttribute('aria-label','Tempo: '+c.timeLeft+' segundos');v.top.insertBefore(v.clock,v.icons);}
 v.party.style.display=c.done&&!S.calm?'block':'none';v.party.innerHTML=c.done&&!S.calm&&!c.timedOut?svgBox(v.w,v.h,V.festa(v.w,v.h,38),'none'):'';
 }
 if(v.hostId!==S.look.host){v.hostId=S.look.host;v.host.textContent='';ART.paintHost(v.host,S.look.host);}
 var said=c.feedback?c.feedback.text:c.question||'Qual é a resposta?';
 if(c.feedback&&c.feedback.kind==='try'&&c.question&&!c.rethink&&(!c.robot&&!c.sortItems||c.authored)&&said.indexOf(c.question)<0)said=c.question+' '+said;
 v.readback=said;
 if(v.message.textContent!==said||v.message.childElementCount)v.message.textContent=said;
 v.game.textContent='';
 return v;
}
function freezeMotion(){
 if(!S.root)return;
 S.root.classList.toggle('jt-frozen',S.paused||!!document.hidden);
}
function afterSpeech(next){
 var remaining=1800;
 function check(){if(S.voice&&window.speechSynthesis&&window.speechSynthesis.speaking&&remaining>0){remaining-=100;later(check,100);}else next();}
 later(check,2200);
}
`
  )
}
export const frameCss =
  stageCss +
  classicCss +
  questionCss +
  storyCss +
  boxesCss +
  pathCss +
  String.raw`
.szt{isolation:isolate;container-type:size;font-weight:800;color:#142d53}
.jt-play{display:flex;flex:1;flex-direction:column;min-height:0;overflow:auto;overflow-x:hidden}
.jt-back,.jt-party{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.jt-back{z-index:-1}.jt-party{z-index:3}
.szt .szt-top{z-index:4;padding:14px clamp(12px,2cqw,22px);flex-wrap:nowrap;pointer-events:none;gap:6px}
.szt .szt-top button{pointer-events:auto}.szt .szt-pill,.szt .szt-icon{color:#142d53;white-space:nowrap;box-shadow:0 4px #142d5340;background:#fffffff5;line-height:1.2}
.szt .szt-pill{font-size:clamp(15px,2.1cqw,18px);padding:10px 18px;min-height:44px}
.szt .szt-icon{padding:12px;width:clamp(44px,5cqw,48px);height:clamp(44px,5cqw,48px)}
.jt-stars{display:flex}.jt-stars i{width:24px;height:24px}.jt-stars:empty{display:none}
.szt:not(.jt-scene) .szt-msg{font-size:inherit;color:#142d53;padding:0;text-align:left;line-height:1.17;min-height:0}
.jt-art{display:block}.jt-art svg,.jt-art img{width:100%;height:100%;display:block}.jt-colour{display:inline-block;width:18px;height:18px;border:2px solid #142d53;border-radius:50%}
.szt button{touch-action:manipulation;min-width:44px;min-height:44px;cursor:pointer}
.szt button:focus-visible{outline:4px solid #ffbe22;outline-offset:2px;box-shadow:0 0 0 8px #142d53}

.jt-practice .szm-row{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2%;pointer-events:auto;container-type:size}
.jt-practice .szm-row :is(.szt-btn,.szt-pill){white-space:normal;display:flex;align-items:center;flex-direction:column-reverse;justify-content:center;border-radius:18px;border:3px solid #142d53;box-shadow:0 5px #142d53;padding:8px;gap:5px;font-size:clamp(16px,4cqw,27px);line-height:1.15;overflow-wrap:anywhere;min-width:0}
.jt-practice .szm-row .szt-pill,.jt-practice .jt-cards button{background:#fff;color:#142d53}
.jt-practice .szm-row .jt-art{width:100%;height:75%;min-height:0}
.jt-practice .jt-art svg,.jt-store svg{width:100%;height:100%}
.jt-practice .szm-row button:disabled{background:#b0fbd5}
.jt-practice .jt-cards{display:grid;grid-template-columns:repeat(var(--tracks),minmax(0,1fr));grid-auto-rows:var(--high);align-content:center;gap:10px;padding:0}
.jt-practice .jt-cards>*{grid-column:span 2;height:100%;min-height:0}
.jt-practice [data-rest='1']>:last-child,.jt-practice [data-rest='2']>:nth-last-child(2),.jt-practice [data-rest='3']>:nth-last-child(3),.jt-practice [data-rest='4']>:nth-last-child(4),.jt-practice [data-rest='5']>:nth-last-child(5){grid-column:var(--from)/span 2}
.jt-practice .szm-row.jt-cards:not(.jt-picked)>*,.jt-practice .szm-row.jt-cards>*+*{padding:4px 2px;gap:3px;font-size:var(--type)}
.jt-practice .szm-row.jt-cards .jt-art{flex:1 1 0;height:auto}
.jt-practice .jt-picked{grid-template-rows:54px}
.jt-practice .jt-picked>:first-child{grid-column:1/-1;justify-self:center;padding-inline:20px}
.jt-practice .jt-memo{height:32%!important;z-index:1}
.jt-practice .jt-memo>*{animation:jt-stow .45s var(--delay) ease-in both}
@keyframes jt-stow{to{transform:translate(var(--drop-x),var(--drop-y)) scale(.08);opacity:0}}
.jt-practice [data-task=tap] .szm-row,.jt-practice [data-task=pair] .szm-row:not(.jt-cards){flex-direction:column;gap:7%}
.jt-practice :is([data-task=tap],[data-task=pair]) .szm-row:not(.jt-cards)>*{width:72%;min-height:17%}
.jt-practice :is([data-task=tap],[data-task=pair]) .szm-row:not(.jt-cards) .szt-pill{height:62%;padding:18px}
.jt-practice [data-task=tap] .szm-row:not(.jt-cards) .szt-pill{width:46%;padding:3px;animation:jt-fly linear both;background:transparent;box-shadow:none;border:0;text-shadow:0 0 6px white}
@keyframes jt-fly{from{transform:translateX(-50%)}to{transform:translateX(50%)}}
.jt-run{display:flex;border-radius:16px;border:4px solid #142d53;width:100%;background:#fff6d8;color:#142d53}
.jt-run div{flex:1;text-align:center;position:relative;font-size:clamp(17px,4cqw,34px);padding-block:9px;font-weight:800}
.jt-run .jt-goal{background:#ffce47;outline:4px solid #142d53;border-radius:10px}
.jt-goal:before{content:'';position:absolute;width:90%;aspect-ratio:1;bottom:107%;left:5%;border-radius:100%;background:radial-gradient(#ed4d53 22%,white 23% 46%,#ed4d53 47%);border:3px solid #142d53}
.jt-run i{position:absolute;bottom:2px;transform:translateX(-50%);width:7px;height:7px;background:#5046e4;border-radius:50%}
.jt-practice input{width:50%;height:55px;accent-color:#5145e6}
.jt-practice .jt-jumper{overflow:visible;animation:none}.jt-practice .jt-jumper>*{animation:jt-bound .7s ease-in-out both}
@keyframes jt-bound{25%{transform:translateX(calc(.18 * var(--land)))}58%{transform:translate(calc(.6 * var(--land)),-12cqh)}to{transform:translateX(var(--land))}}
@media(prefers-reduced-motion:reduce){.jt-practice *{animation:none!important}}
.szt .szt-over{z-index:10}.szt .szt-cap{z-index:9}
.szt.calm *,.home.calm *{animation:none!important;transition:none!important}.jt-frozen *{animation-play-state:paused!important}
@container(max-width:699px){.szt .szt-top{padding:12px 14px}.szt .szt-pill{padding:7px 12px}.jt-stars:has(i:nth-child(5)){display:none}}
@container(max-width:365px){.szt .jt-stars,.szt-top:has(.szt-clock) .jt-stars{display:none}.szt .szt-pill{padding:6px 9px}}
@container(max-width:520px){.szt-top:has(.szt-clock) .jt-stars{display:none}}
`
