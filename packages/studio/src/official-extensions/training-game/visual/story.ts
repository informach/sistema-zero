export const storyRuntime = String.raw`
function affirmed(text){
 return plain(text).replace(/\bnao (?:ficou |esta |tem |esta com |sentiu |vai |quer )?(?:com )?\w+/g,'');
}
function feeling(words){
 if(/foi ficando menor|a (raiva|tristeza) passou|o medo passou|\b(calm[ao]|respirou)\b/.test(words))return 'calma';
 if(/\b(raiva|brav[oa]|furios[oa]|irritad[oa]|injust[oa])\b/.test(words))return 'brava';
 if(/\b(triste|chorar|saudade|perdeu)\b/.test(words))return 'triste';
 if(/\b(medo|assustad[oa]|vergonha|nervos[oa])\b/.test(words))return 'medo';
 return 'alegre';
}
function hug(num,face){
 return V.E(270,690,250,18,'#000','opacity=".18"')+V.em(26,556,1.12,V.banco(430))+V.braco('M290 452Q220 500 112 490','#B4C0D8')+V.em(149,170,1.2,character(V.gato({pose:'senta',cara:'feliz',cor:'#B4C0D8',som:'#8393B6',roupa:'#3F78E8',num:'',short:'#4A5578',tenis:'#FF9150',grande:1,abraca:1})),{an:'jv-respira'})+V.em(8,252,1,character(V.gato({pose:'senta',cara:face,num:num})),{an:'jv-respira'})+V.mao(98,494,'#B4C0D8')+V.em(176,196,1.05,V.MARCA.coracao())+(face==='calma'?V.em(70,222,.42,V.MARCA.raiva()):'');
}
function storyFigure(root,c,r,text,settings){
 var words=affirmed(text),m=r.m,face=settings.cara&&settings.cara!=='auto'?settings.cara:feeling(words),cat=readyId(S.look.host)==='gata',angry=face==='brava',num=/^pronta:(pista|campo)$/.test(S.look.scene)?'7':'';
 var companion=settings.junto,thrown=c.thrown,host=S.view.host;
 if(!companion||companion==='auto')companion=/\b(contou|contar|conversou|abracou|ajudou)\b/.test(words)?(cat?'pronta:gato-adulto':'pronta:gata'):'ninguem';
 host.style.cssText='';host.dataset.face=face;host.dataset.companion=companion;
 if(companion==='pronta:gato-adulto'&&cat){
 S.root.classList.add('jt-hug');actor(r,'hug-'+face,function(){return m?V.em(58,-4,.57,hug(num,face)):V.R(0,0,r.w,r.h,0,'#ffb347','opacity=".2"')+hug(num,face);});return;
 }
 if(companion!=='ninguem'){
 S.root.classList.add('jt-hug');
 personalHost(r,m?15:12,m?156:254,m?172:224,m?246:368,face);
 var other=place(layer(root,'jt-portrait'),r,m?205:252,m?156:254,m?172:224,m?246:368);
 mascot(other,'normal',companion);
 place(layer(root,'jt-portrait'),r,m?161:204,m?102:164,m?66:80,m?66:80).innerHTML=svgBox(100,100,V.em(50,50,1,V.MARCA.coracao()));
 }else if(cat)actor(r,[face,!!c.rethink,!!thrown].join('-'),function(){
 var mark=angry||face==='calma'?'raiva':face;
 return V.em(m?102:thrown?30:40,m?144:158,m?.60:1.26,character(V.gato({num:num,pose:thrown&&thrown.id==='tenis'?'joga':'pe',cara:c.rethink&&angry?'furiosa':face})),{an:'jv-respira'})+
 (V.MARCA[mark]?V.em(m?292:thrown?212:250,m?146:122,face==='calma'?.38:m?.78:1,V.MARCA[mark]()):'');
 });
 else {
 personalHost(r,m?100:30,m?138:160,m?190:380,m?270:510,face);
 var icon=angry||face==='calma'?'raiva':face;
 if(Object.prototype.hasOwnProperty.call(V.MARCA,icon))place(layer(root,'jt-portrait'),r,m?248:304,m?96:115,m?110:132,m?95:108).innerHTML=svgBox(180,140,V.em(90,78,face==='calma'?.48:1,V.MARCA[icon]()));
 }
 if(thrown){
 var path=layer(root,'jt-throw');
 path.innerHTML=svgBox(1013,720,trail('M440 262Q640 158 838 206'),'none');
 var obj=place(layer(root,'jt-thrown'),r,m?288:864,m?235:180,m?74:82,m?58:68);
 token(obj,thrown);
 }
}
MECH.historia=function(root,c,respond){
 var st=c.story;if(!st||!st.order.length)return MECH.tocar(root,c,respond);
 if(!S.storyAt||!st.scenes[S.storyAt])S.storyAt=st.order[0];
 var id=S.storyAt,choices=st.choices[id]||[],r=layout(c,'story'),v=S.view;
 var scene=c.rethink?st.scenes[c.rethink.to]||st.scenes[id]:st.scenes[id];
 var q=c.feedback?c.feedback.text:c.question;
 if(!c.authored&&!c.rethink&&!c.done&&S.round>1)q='E agora?';
 var panel=v.message;
 panel.classList.add('szm-story');
 v.readback=scene+' '+q;panel.textContent=displayText(scene);panel.appendChild(el('strong','',' '+q));c.narration=S.storySpoken===id?q:scene+' '+q;
 storyFigure(root,c,r,scene,st.settings[c.rethink&&st.scenes[c.rethink.to]?c.rethink.to:id]||{});
 // Durante a celebração ainda não se pode jogar a próxima rodada.
 if(c.transition)c.narration=scene;
 var list=layer(root,'jt-options jt-scroll');
 if(c.rethink)S.root.classList.add('jt-reflect');
 if(choices.length>2||choices.some(function(ch){return ch.text.length>30;}))S.root.classList.add('jt-list');
 choices.forEach(function(ch){
 var retry=c.rethink===ch;
 var b=sceneButton(list,'szm-choice',ch.text,function(){
 if(c.done||retry)return;
 if(ch.kind==='boa'){
 c.rethink=null;c.thrown=null;
 if(st.choices[ch.to]){
 c.successText=c.authored?c.question:'E agora?';
 c.transition=true;
 }
 if(c.transition)S.storyAt=ch.to;else {c.storyEnded=true;c.lastChoice=ch;}c.successText=c.successText||'Boa escolha!';
 respond('boa');
 }else{
 c.rethink=ch;c.thrown=null;
 var d=choiceName(ch.text);
 if(/\b(jogar|atirar|chutar)\b/.test(plain(ch.text))&&(d.id||d.project))c.thrown=d;
 c.missText=c.authored?c.question:'O que mais você pode fazer?';
 respond('repensar');
 }
 });
 b.disabled=retry||!!c.done;
 if(c.lastChoice===ch)b.classList.add('jt-good');
 if(c.transition)list.hidden=true;
 var image=choiceName(ch.text);
 if(image.id||image.project)token(b,image);
 b.appendChild(el('span','',ch.text));
 });
 var top=r.m?432:c.rethink?274:196;
 var end=r.m?r.h-24:c.rethink?626:572;
 var width=r.m?362:S.root.classList.contains('jt-hug')?478:522;
 place(panel,r,r.m?14:r.w-width-26,top,width);
 var gap=Math.max(8,r.unit*(r.m?14:20)),height=panel.offsetHeight;
 var y=Math.max((r.m?576:c.rethink?420:choices.length===1?346:366)*r.y,top*r.y+height+gap);
 var listHeight=choices.length===1&&!r.m?178*r.y:end*r.y-y;
 if(listHeight<choices.length*49||S.root.classList.contains('jt-list')||scene.length>110){
 S.root.classList.add('jt-dense');
 panel.style.maxHeight='33%';panel.style.overflow='auto';panel.style.pointerEvents='auto';
 panel.style.top=r.m?'25%':'14%';y=(r.m?.25:.14)*v.h+panel.offsetHeight+12;listHeight=v.h-y-14;
 }
 place(list,r,r.m?14:r.w-width-26,y/r.y,width,listHeight/r.y);
};
`
export const storyCss = String.raw`
.jt-story .szm-story{margin:0;padding:calc(18 * var(--u)) calc(24 * var(--u)) calc(20 * var(--u));font-size:max(15px,calc(25 * var(--u)));line-height:1.19}
.jt-story strong{display:block;color:#4038c9;font-size:.88em;margin-top:4px}
.jt-options[hidden]{display:none}.jt-options{display:flex;gap:calc(16 * var(--u));overflow:visible;align-items:stretch}
.jt-story .szm-choice{display:flex;align-items:center;justify-content:center;text-align:center;flex:1;flex-direction:column;gap:10px;font-size:max(15px,calc(21 * var(--u)));padding:6px 8px;border-radius:22px;min-width:0}
.jt-story .szm-choice .jt-art{width:min(60%,calc(117 * var(--u)));height:45%;flex:none}
.jt-story .szm-choice:disabled{background:#edf2ff;border-style:dashed;color:#536482}
.jt-story .szm-choice:disabled:not(.jt-good) .jt-art{opacity:.5}
.jt-story .szm-choice.jt-good:disabled{opacity:1;border:4px solid #10654a;background:#cbffe6;color:#104535;box-shadow:0 0 0 5px #ffdc56,0 6px #142d5340;animation:jt-pop .46s}
.jt-story .szm-choice:focus-visible{background:#fff9df}
.jt-throw{position:absolute;inset:0}.jt-thrown{transform:rotate(24deg);animation:jt-toss .45s both}
.jt-story.jt-dense .jt-options{overflow:auto;flex-direction:column;padding:5px;gap:10px}
.jt-story.jt-dense .szm-choice{flex-direction:row;flex:auto;justify-content:start;text-align:left;min-height:64px}
.jt-story.jt-dense .jt-art{width:60px;height:48px}
@container(max-width:699px){
.jt-story .szm-story{font-size:max(15px,calc(20 * var(--u)));padding:calc(11 * var(--u)) calc(16 * var(--u)) calc(12 * var(--u))}.jt-story .jt-options{flex-direction:column;gap:calc(10 * var(--u))}
.jt-story .szm-choice{flex-direction:row;justify-content:flex-start;gap:16px;text-align:left;font-size:max(15px,calc(18 * var(--u)));border-radius:18px;padding:5px 14px;max-height:84px}
.jt-story .szm-choice .jt-art{width:calc(62 * var(--u));height:90%}
.jt-story .jt-throw{inset:12% 18% 41% 10%}
.jt-story.jt-dense .szt-host:not(.jt-personal){height:28%;width:45%;top:5%}
}
`
