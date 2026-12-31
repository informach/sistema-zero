export const boxesRuntime = String.raw`
function boxPraise(c){
 if(c.boxes.length!==2)return '';
 var names=c.boxes.map(function(b){
 var words=c.sortItems.map(function(t){return plain(t).split(' ');});
 var first=words[c.expectedBoxes.indexOf(b)]||[];
 return first.find(function(w){return w.length>2&&words.every(function(row,i){return (row.indexOf(w)!==-1)===(c.expectedBoxes[i]===b);});});
 });
 return names[0]&&names[1]?'Isso! '+names[0][0].toUpperCase()+names[0].slice(1)+' de um lado, '+names[1]+' do outro.':'';
}
function dragItem(b,index,placeItem){
 var ghost,start;
 function clear(){if(ghost)ghost.remove();ghost=null;start=null;b.style.opacity='';}
 b.onpointerdown=function(e){
 if(e.button!==0||!e.isPrimary)return;
 start=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId);
 };
 b.onpointermove=function(e){
 if(!start)return;
 if(!ghost&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>7){
 ghost=b.cloneNode(true);ghost.disabled=true;ghost.setAttribute('aria-hidden','true');
 ghost.style.cssText='position:fixed;z-index:7;pointer-events:none;transform:translate(-50%,-60%);width:'+b.offsetWidth+'px;height:'+b.offsetHeight+'px;';
 S.view.game.appendChild(ghost);b.style.opacity='.32';}
 if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}
 };
 b.onpointercancel=clear;
 b.onpointerup=function(e){
 if(!ghost){clear();return;}
 var over=document.elementFromPoint(e.clientX,e.clientY),dest=over&&over.closest('.jt-crate');
 clear();b.onclick=null;
 if(dest&&S.view.game.contains(dest))placeItem(index,dest.dataset.box);else render();
 };
}
MECH.caixas=function(root,c,respond){
 var r=layout(c,'boxes'),m=r.m,win=goalReached(c),returned=c.returned||[],items=c.sortItems||[],names=c.boxes&&c.boxes.length?c.boxes:['A','B'];
 c.placed=c.placed||{};c.delivery=c.delivery||[];
 var pending=items.map(function(t,i){return i;}).filter(function(i){return !c.placed[i];});
 var air=readyId(S.look.host)==='aviao',many=items.length>4;
 if(m)bubble(r,14,78,362,270);else if(win)bubble(r,476,76,384,210);else if(returned.length)bubble(r,560,70,330,130);else bubble(r,520,70,350,160);
 var fly=win&&air;
 if(air){
 actor(r,[win,!!returned.length,many].join('-'),function(){
 if(win)return (m?'':V.P('M60 330h170M30 380h120M90 432h90M70 560h130','none','stroke="white" stroke-width="10" stroke-linecap="round" opacity=".75"'))+V.E(r.w*.5,r.h*.94,r.w*.31,16,'#000','opacity=".18"')+V.em(m?8:168,m?225:176,m?.58:1.06,V.aviao({voa:1,id:'cargo'}),{gira:-9,an:'jv-voa'});
 var a=m?12:236,y=m?176:84,s=m?.58:.95; if(returned.length&&!m){a=220;y=112;s=.91;}
 if(many){s*=.71;a=r.w/2-310*s;y=m?172:96;}
 return V.E(r.w*.5,y+266*s,300*s,17*s,'#000','opacity=".2"')+V.em(a,y,s,V.aviao({id:'cargo'}),{gira:returned.length?-4:0,an:returned.length?'jv-roda':'jv-boia'})+(returned.length?V.em(m?320:400,m?205:110,m?.54:.9,V.MARCA.duvida()):'');
 });
 }else personalHost(r,m?84:310,m?165:80,m?222:370,m?187:235);
 function put(i,name){
 if(c.done||S.paused||c.placed[i])return;c.delivery.push(i);c.placed[i]=name;c.selected=null;c.returned=[];c.feedback=null;
 soundCue(280,140,.11);render();
 }
 var by=m?448:446,bx=m?6:150,bw=r.w-bx*2;
 if(pending.length){
 if(returned.length)pending.sort(function(a,b){return names.indexOf(c.from[a])-names.indexOf(c.from[b]);});
 var deck=layer(root,'jt-deck');
 place(deck,r,bx,by,bw,76);deck.innerHTML=svgBox(bw,76,V.esteira(bw),'none');
 var pile=layer(root,'jt-pile jt-scroll');
 place(pile,r,bx,many?280:by-118,bw,many?257:186);
 var cols=Math.min(4,pending.length);pile.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
 if(pending.length<4&&!m)pile.style.paddingInline=(4-cols)*65*r.x+'px';
 pending.forEach(function(i){
 var name=items[i],d=pieceName(name);
 var b=sceneButton(pile,'jt-item','Item '+name,function(){c.selected=i;render();});
 b.setAttribute('aria-pressed',String(c.selected===i));var icon=token(b,d);
 icon.style.width=(m?88:126)*d.size*r.unit+'px';icon.style.height=(many?64:m?72:104)*d.size*r.unit+'px';
 var lab=el('span','jt-tag',name);b.appendChild(lab);
 if(!icon.firstChild)lab.classList.add('jt-plate');
 if(returned.indexOf(i)!==-1)b.classList.add('jt-rebound');
 dragItem(b,i,put);
 });
 }
 var gap=m?22:60,cy=m?566:556,side=m?16:110;
 if(fly){side=m?32:280;gap=m?24:32;}
 var cw=(r.w-side*2-gap*(names.length-1))/names.length;
 if(fly&&!m)cw=248;
 names.forEach(function(name,i){
 var x=side+i*(cw+gap),y=fly?(m?486:500)-i*36:cy;
 var ch=fly?122:128,cls='jt-crate'+(fly?' jt-lift':'');
 var box=sceneButton(root,cls,'Caixa '+name,function(){if(c.selected!=null)put(c.selected,name);});
 box.dataset.box=name;place(box,r,x,y,cw,ch);
 var inside=c.delivery.filter(function(k){return c.placed[k]===name;});
 var code=V.caixote(Math.max(125,cw),ch,'','',{solto:fly,cor:['#4F46E5','#E8662F','#168471'][i]});
 box.innerHTML=svgBox(Math.max(125,cw),ch,code,'none');
 var label=box.querySelector('text');label.textContent=name;label.style.fontFamily=FONT;
 if(name.length>1){label.style.fontSize='20px';label.setAttribute('textLength','45');label.setAttribute('lengthAdjust','spacingAndGlyphs');}
 var contents=layer(box,'jt-packed');
 contents.style.gridTemplateColumns='repeat('+Math.min(4,Math.max(1,inside.length))+',minmax(0,1fr))';
 inside.forEach(function(k){
 var d=pieceName(items[k]),cell=layer(contents,'jt-parcel');var pic=token(cell,d);
 pic.style.width=Math.round(d.size*100)+'%';pic.style.maxWidth=(fly?100:106)*r.unit*d.size+'px';
 if(!pic.firstChild)cell.appendChild(el('span','jt-tag',items[k]));
 });
 if(inside.length===1&&items.length===4&&names.length===2)contents.style.gridTemplateColumns='1fr 1fr';
 if(inside.length)box.setAttribute('title',inside.map(function(k){return items[k];}).join(', '));
 if(fly){var rope=layer(box,'jt-rope');rope.innerHTML=svgBox(200,125,V.P('M6 123L100 8 194 123','none','stroke="#142d53" stroke-width="5"')+V.traco(V.C(100,9,9,'#ffcb45')),'none');}
 });
 if(returned.length&&!S.calm){
 var lines=layer(root,'jt-lines');
 lines.innerHTML=svgBox(1013,720,trail('M320 560C286 470 300 356 372 356')+(returned.length>1?trail('M716 560C764 470 744 336 676 338'):''),'none');
 }
 if(!c.done&&!pending.length){
 var row=confirmRow('Conferir',function(){
 var got=items.map(function(it,i){return c.placed[i];}).join('|');
 c.returned=[];c.from=Object.assign({},c.placed);
 if(!same(got,c.answer)){
 items.forEach(function(it,i){if(c.expectedBoxes[i]!==c.placed[i]){c.returned.push(i);delete c.placed[i];c.delivery.splice(c.delivery.indexOf(i),1);}});
 var count=c.returned.length;
 c.missText=count===items.length?'Todas voltaram. Experimente outra ideia.':(count===1?'Uma voltou.':['','','Duas','Três','Quatro','Cinco','Seis','Sete','Oito'][count]+' voltaram.')+' Olhe o que ficou em cada caixa.';
 }else{c.successText=boxPraise(c)||'Isso! Tudo na caixa certa.';soundCue(220,630,.4);}
 respond(got);
 },function(){c.placed={};c.delivery=[];c.selected=null;c.feedback=null;c.returned=[];render();});
 place(row,r,0,403,r.w,115);row.classList.add('jt-confirm');root.appendChild(row);
 }
};
`
export const boxesCss = String.raw`
.jt-crate,.jt-item{padding:0;border:none;background:none;font:inherit;color:inherit}
.jt-crate>svg,.jt-deck>svg{display:block;overflow:visible}
.jt-crate:hover{filter:brightness(1.09)}.jt-crate{isolation:isolate}
.jt-rope{position:absolute;bottom:94%;height:98%;left:8%;width:84%}
.jt-item{display:flex;align-items:center;justify-content:flex-end;flex-direction:column;gap:4px;touch-action:none}
.jt-item>*{pointer-events:none}.jt-item[aria-pressed=true] .jt-tag{background:#ffda72}
.jt-item[aria-pressed=true] .jt-art{filter:drop-shadow(0 0 6px white);transform:translateY(-6px)}
.jt-pile{display:grid;align-items:end;padding-bottom:calc(27 * var(--y));grid-auto-rows:1fr;gap:3px}
.jt-pile .jt-art{max-width:98%}.jt-pile .jt-art svg{object-fit:contain}
.jt-tag{font-size:max(15px,calc(17 * var(--u)));font-weight:800;line-height:1.05;border:3px solid #142d53;border-radius:12px;background:#fff;max-width:100%;padding:4px 10px;box-shadow:0 3px #142d5333}
.jt-plate{padding:14px 6px;border-bottom-width:6px}
.jt-packed{display:grid;position:absolute;inset:0 7% 31%;align-items:end;gap:2px}
.jt-parcel{display:flex;justify-content:center;align-items:end;max-height:100%;min-height:0}.jt-parcel .jt-art{height:auto;max-height:100%}
.jt-packed .jt-tag{padding:2px;font-size:15px}
.jt-lines{position:absolute;inset:0;pointer-events:none;animation:jt-clear 1.6s both}
.jt-lift{transform:rotate(-3deg);animation:jt-pop .48s}
.jt-rebound:nth-child(odd) .jt-art{transform:translateY(-16px) rotate(-14deg)}.jt-rebound:nth-child(even) .jt-art{transform:translateY(-16px) rotate(12deg)}.jt-rebound{animation:jt-return .45s ease-out}@keyframes jt-return{from{transform:translateY(19cqh) rotate(-12deg)}65%{transform:translateY(-14px) rotate(8deg)}}
.jt-confirm{display:flex;justify-content:center;align-items:center}.jt-confirm button{border:3px solid #142d53}
@container(max-width:699px){.jt-pile{padding-bottom:calc(17 * var(--y))}.jt-tag{padding:3px 4px;font-size:15px}.jt-confirm .szt-btn{font-size:16px;padding:0 10px}}
`
