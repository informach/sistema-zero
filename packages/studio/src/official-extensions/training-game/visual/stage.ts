// A geometria é expressa no quadro de referência. As áreas de toque e o texto são HTML.
export const stageRuntime = String.raw`
// Texto autoral já está pronto, inclusive milhares, pontuação e preços.
function pt(value){
 if(typeof value!=='number')return String(value);
 var n=Number.isInteger(value)?value:Number(value.toPrecision(15));
 return String(n).replace('.',',').replace(/^-/,'−');
}
// O espaço inquebrável é só de tela. O texto original alimenta a fala e a repetição.
function displayText(text){
 return text.replace(/R\$[ \t]+(?=[−-]?\d)/g,'R$\u00a0');
}
function typedLabel(digits){
 return digits.replace('.',',').replace(/^-/,'−');
}
function joinText(){
 return Array.prototype.map.call(arguments,pt).join('');
}
function priceGiven(c){
 // Lê quantias inteiras, com centavos ou milhares sem alterar a pergunta.
 var amounts=c.question.match(/[−-]?\d+(?:\.\d{3})*(?:,\d+)?/g)||[];
 return amounts.some(function(s){
 return same(Number(s.replace(/\./g,'').replace(',','.').replace('−','-')),c.answer);
 });
}
function layout(c,kind){
 var v=S.view,narrow=v.w<700,w=narrow?390:1013,h=narrow?740:720;
 var r={w:w,h:h,m:narrow,unit:Math.min(v.w/w,v.h/h),x:v.w/w,y:v.h/h};
 var root=S.root;root.classList.add('jt-scene','jt-'+kind);
 root.style.setProperty('--u',r.unit+'px');
 root.style.setProperty('--x',r.x+'px');
 root.style.setProperty('--y',r.y+'px');
 v.host.className='szt-host';v.message.className='szt-msg';
 v.message.style.cssText='';
 v.game.firstChild.hidden=true;
 if(c.piece&&v.game.firstChild.firstChild){v.game.firstChild.className='jt-extra';v.game.firstChild.hidden=false;}
 return r;
}
function place(node,r,x,y,w,h){
 node.style.position='absolute';node.style.left=x*100/r.w+'%';node.style.top=y*100/r.h+'%';
 node.style.width=w*100/r.w+'%';if(h)node.style.height=h*100/r.h+'%';
 return node;
}
function bubble(r,x,y,w,tail,left){
 var b=place(S.view.message,r,x,y,w);
 S.view.readback=b.textContent;
 b.textContent=displayText(S.view.readback);
 tailFor(b,tail/w*100,left);
}
function tailFor(b,percent,left){
 b.classList.add('jt-talk');b.style.setProperty('--tip',percent+'%');
 var svg=el('span','jt-tail');
 svg.innerHTML='<svg viewBox="0 0 44 34"><path d="'+(left?'M6 0Q8 18-4 30 26 26 38 0':'M6 0Q18 26 48 30 36 18 38 0')+'" fill="white" stroke="#142d53" stroke-width="4" stroke-linejoin="round"/><path d="M4-4h36v5H4z" fill="#fff"/></svg>';
 b.appendChild(svg);
}
function character(art){return '<g data-actor="">'+art+'</g>';}
function actor(r,key,draw){
 var h=S.view.host,stamp=[r.w,S.look.host,key].join('/');
 if(h.dataset.pose===stamp)return;
 h.dataset.pose=stamp;h.textContent='';
 var image=draw();
 if(image)h.innerHTML=svgBox(r.w,r.h,image,S.root.classList.contains('jt-path')?'none':'xMidYMid meet');
 else ART.paintHost(h,S.look.host);
}
function soundCue(hz,end,length){
 if(!S.sound||S.paused||S.look.sound==='nenhum')return;
 try{
 var Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
 var ctx=S.audio||(S.audio=new Ctx()),o=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime;
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length);
 amp.gain.setValueAtTime(.027,t);amp.gain.exponentialRampToValueAtTime(.0001,t+length);
 o.connect(amp);amp.connect(ctx.destination);o.start();o.stop(t+length);
 }catch(e){}
}
function sceneButton(parent,cls,label,fn){
 var b=el('button',cls);b.type='button';b.setAttribute('aria-label',label);
 b.onclick=function(){if(!S.paused)fn();};parent.appendChild(b);return b;
}
function trail(path){
 return V.P(path,'none','stroke="#142d53" stroke-width="13" opacity=".55" stroke-linecap="round" stroke-dasharray="1 25"')+V.P(path,'none','stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 25"');
}
function goalReached(c){return c.done&&!c.timedOut;}
function personalHost(r,x,y,w,h,pose){
 pose=pose||'normal';
 var host=place(S.view.host,r,x,y,w,h);
 if(host.dataset.pose!==pose){host.dataset.pose=pose;host.textContent='';mascot(host,pose);}
 host.classList.add('jt-personal');
}
`
export const stageCss = String.raw`
.jt-scene .szt-q,.jt-scene .jt-play,.jt-scene .szt-host{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;background:none;border-radius:0;box-shadow:none;overflow:hidden;display:block}
.jt-scene .szt-q{pointer-events:none;z-index:1}
.jt-scene .jt-play{display:block;z-index:2;pointer-events:none}
.jt-play button,.jt-play .jt-scroll{pointer-events:auto}
.jt-scene .szt-stage[hidden]{display:none}
.jt-scene .jt-extra{position:absolute;right:1%;top:14%;background:white;border:3px solid #142d53;border-radius:18px;max-width:32%;max-height:23%;overflow:auto;pointer-events:auto}
.jt-scene .szt-msg{z-index:2;text-align:left;text-wrap:balance}.jt-scene .szt-msg,.jt-scene .szm-choice{background:#fff;color:#142d53;box-shadow:0 6px #142d5340,inset 0 -6px #edf3fc;border:clamp(3px,calc(4 * var(--u)),6px) solid #142d53;border-radius:calc(26 * var(--u));font-family:inherit;font-weight:800;line-height:1.14;font-size:max(15px,calc(24 * var(--u)));padding:calc(13 * var(--u)) calc(20 * var(--u)) calc(15 * var(--u));display:block}
.jt-scene .jt-talk{font-size:max(15px,calc(23 * var(--u)))}.jt-talk{isolation:isolate}.jt-tail{position:absolute;z-index:-1;width:calc(44 * var(--u));height:calc(34 * var(--u));bottom:calc(-31 * var(--u));left:var(--tip)}.jt-tail svg{overflow:visible}
.jt-scene:not(.jt-path) .szt-host:not(.jt-personal){width:calc(1013 * var(--u));left:50%;transform:translateX(-50%)}@container(max-width:699px){.jt-scene:not(.jt-path) .szt-host:not(.jt-personal){width:calc(390 * var(--u))}}.jt-personal>svg,.jt-portrait>svg{display:block;width:100%;height:100%}.jt-personal{animation:jt-breathe 2.4s ease-in-out infinite}
.jt-scene button:active{transform:translateY(3px)}
@container(max-width:699px){.jt-scene .szt-msg{font-size:max(15px,calc(20 * var(--u)));padding:calc(11 * var(--u)) calc(16 * var(--u)) calc(12 * var(--u))}}
@keyframes jt-breathe{50%{transform:translateY(-4px) scale(1.008)}}
@keyframes jt-tilt{35%{transform:rotate(-5deg)}}
@keyframes jt-pop{45%{transform:translateY(-13px)}}
@keyframes jt-toss{from{opacity:.3;transform:translate(-320px,35px) rotate(-80deg)}}
@keyframes jt-fall{to{transform:translateY(140px) rotate(120deg);opacity:0}}
@keyframes jt-bump{25%,75%{transform:translateX(-6px)}50%{transform:translateX(6px)}}
.jv-boia,.jv-respira{animation:jt-breathe 2.5s ease-in-out infinite}
.jv-roda{animation:jt-tilt .45s ease}.jv-voa,.jv-pulsa{animation:jt-pop .46s ease}
.jv-treme{animation:jt-bump .35s ease}.jv-cai{animation:jt-fall 2s ease-in both;animation-delay:0s!important}
.jt-scene .jt-party{z-index:1}.jt-scene .szt-q{z-index:2}.jt-party:not(:empty){animation:jt-clear 2s both}@keyframes jt-clear{0%,78%{opacity:1}100%{opacity:0}}
`
