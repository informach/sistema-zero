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
function parcelOrigins(root){
 var map={};
 Array.prototype.forEach.call(root.querySelectorAll('.jt-parcel'),function(cell){
 var rect=(cell.querySelector('.jt-art,.jt-tag')||cell).getBoundingClientRect();
 map[cell.dataset.index]=[rect.left+rect.width/2,rect.top+rect.height/2];
 });
 return map;
}
function returnParcels(root,c){
 var origins=c.origins;c.origins=null;
 if(!origins||S.calm)return;
 var rect=root.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 var routes='';
 c.returned.forEach(function(i){
 var b=root.querySelector('.jt-item[data-index="'+i+'"]'),from=origins[i];
 if(!from||!b)return;
 var to=(b.querySelector('.jt-art,.jt-tag')||b).getBoundingClientRect(),x=from[0]-rect.left,y=from[1]-rect.top,tx=to.left+to.width/2-rect.left,ty=to.top+to.height/2-rect.top;
 routes+='<g data-index="'+i+'">'+trail('M'+x+' '+y+' Q'+x+' '+ty+' '+tx+' '+ty)+'</g>';
 b.style.setProperty('--dx',x-tx+'px');b.style.setProperty('--dy',y-ty+'px');b.classList.add('jt-rebound');
 });
 if(routes)layer(root,'jt-lines').innerHTML=svgBox(rect.width,rect.height,routes);
}
MECH.caixas=function(root,c,respond){
 var r=layout(c,'boxes'),m=r.m,win=goalReached(c),returned=c.returned||[],items=c.sortItems||[],names=c.boxes&&c.boxes.length?c.boxes:['A','B'];
 c.placed=c.placed||{};c.delivery=c.delivery||[];
 var pending=items.map(function(t,i){return i;}).filter(function(i){return !c.placed[i];});
 var scene=readyId(S.look.scene),kind=(V.LUGAR[scene]||[])[1]||'carga',basket=kind==='cesto';
 if(basket&&!c.feedback&&!c.authored)c.narration=S.view.message.textContent='Me ajuda a separar? Cada coisa tem o seu cesto.';
 else c.narration=S.view.message.textContent;
 var farm=basket&&readyId(S.look.host)==='gata';
 var air=readyId(S.look.host)==='aviao',many=items.length>4;
 if(air&&!m&&win)bubble(r,397,72,490,280);
 else if(air&&!m)bubble(r,many?654:621,72,many?325:362,42,true);
 else if(farm)bubble(r,m?14:20,m?78:82,m?246:330,m?196:130);
 else if(m)bubble(r,14,78,362,270);else if(win)bubble(r,476,76,384,210);else if(returned.length)bubble(r,560,70,330,130);else bubble(r,520,70,350,160);
 var fly=win&&air;
 if(air){
 actor(r,[win,!!returned.length,many].join('-'),function(){
 if(win)return (m?'':V.P('M60 330h170M30 380h120M90 432h90M70 560h130','none','stroke="white" stroke-width="10" stroke-linecap="round" opacity=".75"'))+V.E(r.w*.5,r.h*.94,r.w*.31,16,'#000','opacity=".18"')+V.em(m?8:214,m?225:257,m?.58:.91,character(V.aviao({voa:1,id:'cargo'})),{gira:m?-9:-6,an:'jv-voa'});
 var a=m?12:91,y=m?184:145,s=m?.58:.78; if(returned.length&&!m){a=98;y=149;s=.76;}
 if(many){s=m?.31:.52;a=m?r.w/2-310*s:246;y=m?166:98;}
 return V.E(a+310*s,many?m?248:242:Math.max(m?368:361,y+272*s),300*s,17*s,'#000','opacity=".2"')+V.em(a,y,s,character(V.aviao({id:'cargo'})),{gira:returned.length?-4:0,an:returned.length?'jv-roda':'jv-boia'})+(returned.length?V.em(m?97:many?164:271,m?179:108,m?.42:.9,V.MARCA.duvida()):'');
 });
 }else if(farm)actor(r,'farm-'+win,function(){return V.em(m?262:8,m?70:240,m?.37:1.06,character(V.gato({cara:win?'festa':'alegre',num:''})),{an:win?'jv-voa':'jv-respira'});});
 else personalHost(r,m?84:310,m?165:80,m?222:370,m?187:235);
 function put(i,name){
 if(c.done||S.paused||c.placed[i])return;c.delivery.push(i);c.placed[i]=name;c.selected=null;c.returned=[];c.feedback=null;
 soundCue(280,140,.11);render();
 }
 var by=many?381:m?448:458,bx=m?6:150,bw=r.w-bx*2;
 if(farm&&!m){bx=326;bw=608;}
 if(pending.length){
 if(returned.length)pending.sort(function(a,b){return names.indexOf(c.from[a])-names.indexOf(c.from[b]);});
 var deck=layer(root,'jt-deck');
 if(basket){
 var shelfColumns=m?(items.length>6?4:3):(items.length>5?4:5), shelves=Math.ceil(pending.length/shelfColumns);
 var height=m?136:153,base=m?446:394;
 var wood='';
 for(var rowN=0;rowN<shelves;rowN++){
 var shelfY=base-(shelves-rowN-1)*height;
 wood+=V.traco(V.R(bx,shelfY,bw,m?18:24,8,'#E8B36A')+V.R(bx+25,shelfY+(m?18:24),14,m?14:34,3,'#A9713F')+V.R(bx+bw-39,shelfY+(m?18:24),14,m?14:34,3,'#A9713F'),m?3:4);
 }
 place(deck,r,0,0,r.w,r.h);deck.innerHTML=svgBox(r.w,r.h,wood,'none');
 }else{
 place(deck,r,bx,by,bw,76);deck.innerHTML=svgBox(bw,76,V.esteira(bw),'none');
 }
 var pile=layer(root,'jt-pile jt-scroll');
 place(pile,r,bx,many?240:by-118,bw,many?219:186);
 var cols=Math.min(4,pending.length);pile.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
 if(basket){
 cols=Math.min(shelfColumns,pending.length);pile.classList.add('jt-shelves');
 place(pile,r,bx,base-height*(shelves-1)-(m?72:105),bw,height*shelves);
 pile.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
 }
 if(!basket&&pending.length<4&&!m)pile.style.paddingInline=(4-cols)*65*r.x+'px';
 pending.forEach(function(i){
 var name=items[i],d=pieceName(name);
 var b=sceneButton(pile,'jt-item','Item '+name,function(){c.selected=i;render();});
 b.dataset.index=i;b.setAttribute('aria-pressed',String(c.selected===i));var icon=token(b,d);
 icon.style.width=(m?88:126)*d.size*r.unit+'px';icon.style.height=(many?64:m?72:104)*d.size*r.unit+'px';
 if(basket){
 icon.style.width=(m?90:126)*d.size*r.unit+'px';icon.style.height=(m?67:100)*Math.min(1,d.size)*r.y+'px';
 icon.style.marginTop=((m?67:100)*r.y-parseFloat(icon.style.height))+'px';
 if(icon.firstElementChild&&icon.firstElementChild.tagName.toLowerCase()==='svg')icon.firstElementChild.setAttribute('preserveAspectRatio','xMidYMax meet');
 }
 var lab=el('span','jt-tag',name);b.appendChild(lab);
 if(!icon.firstChild)lab.classList.add('jt-plate');
 if(icon.nextSibling&&icon.nextSibling.className==='jt-colour')lab.prepend(icon.nextSibling);
 dragItem(b,i,put);
 });
 }
 var gap=m?16:48,cy=m?566:556,side=m?14:85;
 if(basket&&names.length===2){side=m?24:farm?336:150;gap=m?42:60;cy=m?584:536;}
 if(fly&&names.length===2){side=m?32:280;gap=m?24:32;}
 var cw=(r.w-side*2-gap*(names.length-1))/names.length;
 if(farm&&!m&&names.length===2)cw=272;
 if(fly&&!m&&names.length===2)cw=248;
 var available=cw*names.length,cursor=side;
 var weights=names.map(function(box){return Math.max(2,c.delivery.filter(function(k){return c.placed[k]===box;}).length);});
 if(returned.length&&c.packing)weights=c.packing;else c.packing=weights;
 var sum=weights.reduce(function(a,b){return a+b;},0);
 names.forEach(function(name,i){
 if(m&&many&&names.length>1)cw=64+(available-64*names.length)*weights[i]/sum;
 var x=cursor;cursor+=cw+gap;
 var y=fly&&names.length===2?(m?486:500)-i*36:cy;
 var inside=c.delivery.filter(function(k){return c.placed[k]===name;});
 var cols=Math.max(1,Math.min(4,inside.length,Math.floor(cw*r.x*.81/(inside.some(function(k){var d=pieceName(items[k]);return !d.id&&!d.project;})?80:38))));
 if(many&&inside.length>4&&cw*r.x>172)cols=Math.max(cols,2);
 var rows=Math.max(1,Math.ceil(inside.length/cols));
 var extra=Math.min(pending.length?138:188,(rows-1)*39);
 y-=extra;
 var ch=(fly?122:basket&&!m?160:128)+extra,cls='jt-crate'+(fly?' jt-lift':'');
 var box=sceneButton(root,cls,(basket?'Cesto ':'Caixa ')+name,function(){if(c.selected!=null)put(c.selected,name);});
 box.dataset.box=name;place(box,r,x,y,cw,ch);
 var dw=Math.max(125,cw);
 var lip=basket?Math.min(ch*.54,86):40;
 var parts=V.CAIXA[kind](dw,basket?lip/.54:ch,'','<!--slot-->',{solto:fly,cor:['#4F46E5','#E8662F','#168471'][i]}).split('<!--slot-->');
 var offset=basket?ch-lip/.54:0;
 var backing=basket?V.traco(V.R(8,12,dw-16,ch-30,1,'#A66C34')):parts[0]+'</g>';
 box.innerHTML=svgBox(dw,ch,backing,'none');
 var contents=layer(box,'jt-packed');
 contents.style.bottom=(lip/ch*100)+'%';contents.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
 contents.style.gridTemplateRows='repeat('+rows+',minmax(0,1fr))';
 inside.forEach(function(k,n){
 var d=pieceName(items[k]),cell=layer(contents,'jt-parcel');cell.dataset.index=k;
 cell.style.gridRow=rows-Math.floor(n/cols);if(n<cols)cell.style.borderColor='transparent';cell.style.gridColumn=n%cols+1;
 var pic=token(cell,d);if(pic.firstChild&&pic.firstChild.tagName.toLowerCase()==='svg')pic.firstChild.setAttribute('preserveAspectRatio','xMidYMax meet');
 pic.style.width=Math.round(d.size*100)+'%';pic.style.maxWidth=(fly?100:106)*r.unit*d.size+'px';
 if(!pic.firstChild){
 var tag=el('span','jt-tag',items[k]);cell.appendChild(tag);
 }
 });
 // Todas as etiquetas de uma caixa usam a maior fonte que cabe na mais comprida.
 var tags=Array.from(contents.querySelectorAll('.jt-tag'));
 if(tags.length){
 contents.classList.add('jt-labels');
 for(var size=Math.max(15,Math.round((m?18:26)*r.unit));size>=15;size--){
 contents.style.setProperty('--parcel-font',size+'px');
 if(tags.every(function(tag){return tag.scrollWidth<=tag.clientWidth&&tag.offsetHeight<=tag.parentNode.clientHeight;}))break;
 }
 }
 var front=layer(box,'jt-front');
 front.innerHTML=svgBox(dw,ch,V.em(0,offset,1,parts[0].slice(0,parts[0].indexOf('>')+1)+parts[1]),'none');
 var label=front.querySelector('text');label.textContent=displayText(name);label.style.fontFamily=FONT;
 if(name.length>1){label.style.fontSize='20px';label.setAttribute('textLength','45');label.setAttribute('lengthAdjust','spacingAndGlyphs');}
 if(inside.length)box.setAttribute('title',inside.map(function(k){return items[k];}).join(', '));
 if(fly){var rope=layer(box,'jt-rope');rope.innerHTML=svgBox(200,125,V.P('M6 123L100 8 194 123','none','stroke="#142d53" stroke-width="5"')+V.traco(V.C(100,9,9,'#ffcb45')),'none');}
 });
 if(returned.length)returnParcels(root,c);
 if(!c.done&&!pending.length){
 var row=confirmRow('Conferir',function(){
 var got=items.map(function(it,i){return c.placed[i];}).join('|');
 c.origins=parcelOrigins(root);c.returned=[];c.from=Object.assign({},c.placed);
 if(!same(got,c.answer)){
 items.forEach(function(it,i){if(c.expectedBoxes[i]!==c.placed[i]){c.returned.push(i);delete c.placed[i];c.delivery.splice(c.delivery.indexOf(i),1);}});
 var count=c.returned.length;
 c.missText=count===items.length?'Todas voltaram. Experimente outra ideia.':(count===1?'Uma voltou.':['','','Duas','Três','Quatro','Cinco','Seis','Sete','Oito'][count]+' voltaram.')+(basket?' Olhe o que ficou em cada cesto.':' Olhe o que ficou em cada caixa.');
 }else{c.successText=boxPraise(c)||(basket?'Isso! Tudo no cesto certo.':'Isso! Tudo na caixa certa.');soundCue(220,630,.4);}
 respond(got);
 },function(){c.placed={};c.delivery=[];c.selected=null;c.feedback=null;c.returned=[];render();});
 place(row,r,m?14:318,m?many?288:318:farm?326:310,m?362:377,m?66:72);row.className='jt-actions jt-confirm';root.appendChild(row);
 }
};
`
export const boxesCss = String.raw`
.jt-boxes .jt-tag{overflow-wrap:normal}
@container(min-width:700px){.jt-boxes .jt-item .jt-plate{font-size:calc(25 * var(--u));padding:9px 13px}}
@container(max-width:699px){.jt-boxes:has(.jt-shelves) .jt-talk{font-size:18px;text-wrap:pretty}}.jt-boxes .jt-parcel{position:relative}.jt-boxes .jt-parcel .jt-tag{position:relative;z-index:1}
.jt-boxes .jt-pile{z-index:2}
.jt-crate,.jt-item{padding:0;border:none;background:none;font:inherit;color:inherit}
.jt-crate>svg,.jt-deck>svg{display:block;overflow:visible}
.jt-crate:hover>svg{filter:brightness(1.09)}
.jt-rope{position:absolute;bottom:94%;height:98%;left:8%;width:84%}
.jt-item{display:flex;align-items:center;justify-content:flex-end;flex-direction:column;gap:4px;touch-action:none}
.jt-item>*{pointer-events:none}.jt-item[aria-pressed=true] .jt-tag{background:#ffda72}
.jt-item[aria-pressed=true] .jt-art{filter:drop-shadow(0 0 6px white);transform:translateY(-6px)}
.jt-pile{display:grid;align-items:end;padding-bottom:calc(27 * var(--y));grid-auto-rows:1fr;gap:3px}
.jt-boxes .jt-shelves{padding:0;gap:0}.jt-shelves .jt-item{height:100%;min-height:0;justify-content:flex-start;padding-inline:2px;gap:calc(5 * var(--y))}.jt-shelves .jt-tag{flex:none;display:grid;place-items:center;min-width:min(84px,90%);min-height:calc(31 * var(--y));height:auto;padding:3px 2px;line-height:1.1}.jt-shelves .jt-art{min-height:0;flex:none}.jt-shelves .jt-art svg{overflow:visible}
.jt-pile .jt-art{max-width:98%}.jt-pile .jt-art svg{object-fit:contain}
.jt-tag{font-size:max(15px,calc(17 * var(--u)));font-weight:800;line-height:1.05;border:3px solid #142d53;border-radius:12px;background:#fff;max-width:100%;padding:4px 10px;box-shadow:0 3px #142d5333}
.jt-plate{padding:14px 6px;border-bottom-width:6px}
.jt-boxes .jt-packed:has(.jt-tag){border-bottom:9px solid #e8b36a}
.jt-front{z-index:3;position:absolute;inset:0;pointer-events:none}.jt-front svg{overflow:visible}
.jt-packed{z-index:2;display:grid;position:absolute;inset:0 9% 31%;align-items:stretch;gap:0}
.jt-parcel{border-bottom:4px solid #e8b36a;min-width:0}

.jt-boxes .jt-parcel .jt-art{height:100%;transform:translateY(6px)}.jt-parcel svg{overflow:visible}
.jt-parcel .jt-art svg{object-position:bottom}
.jt-packed.jt-labels{column-gap:clamp(4px,calc(8 * var(--u)),10px)}
.jt-boxes .jt-parcel .jt-tag{font-size:var(--parcel-font,15px);overflow-wrap:normal;line-height:1;box-shadow:none;border-width:2px;padding:2px 1px}
.jt-item .jt-tag,.jt-item .jt-art{position:relative;z-index:2}.jt-tag .jt-colour{vertical-align:middle;margin-right:3px}
.jt-lines{z-index:1}
.jt-parcel{display:flex;justify-content:center;align-items:end;max-height:100%;min-height:0}.jt-parcel .jt-art{height:auto;max-height:100%}
.jt-packed .jt-tag{padding:2px;font-size:15px}
.jt-lines{position:absolute;inset:0;pointer-events:none;animation:jt-clear 1.6s both}
.jt-lift{transform:rotate(-3deg);animation:jt-pop .48s}
.jt-rebound{animation:jt-return .43s ease-out}@keyframes jt-return{from{transform:translate(var(--dx),var(--dy))}70%{transform:translateY(-10px)}}
.jt-confirm{display:flex;justify-content:center;align-items:center}.jt-confirm button{border:3px solid #142d53}
@container(max-width:699px){.jt-pile{padding-bottom:calc(17 * var(--y))}.jt-tag{padding:3px 4px;font-size:15px}.jt-confirm .szt-btn{padding:0 8px}}
`
