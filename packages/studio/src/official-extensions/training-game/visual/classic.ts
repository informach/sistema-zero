// A mecânica conserva os controles HTML, os comandos e as respostas. A cena só os posiciona.
export const classicRuntime = String.raw`
function mascot(target,pose,art){
 art=art||S.look.host;var id=readyId(art),happy=pose==='festa',body;
 if(id==='zappy'&&Object.prototype.hasOwnProperty.call(zappyFaces,pose))body=svgBox(300,300,'<image width="300" height="300" href="'+zappyFaces[pose]+'"/>');
 if(id==='robo')body=svgBox(180,184,V.em(25,10,1,V.robo(pose)));
 if(id==='gata')body=svgBox(300,452,V.gato({cara:pose==='normal'?'alegre':pose,num:/^pronta:(pista|campo)$/.test(S.look.scene)?'7':''}));
 if(id==='gato-adulto')body=svgBox(300,452,V.gato({cara:'calma',num:'',cor:'#B4C0D8',som:'#8393B6',roupa:'#3F78E8',short:'#4A5578',tenis:'#FF9150',grande:1}));
 if(id==='aviao')body=svgBox(625,290,V.aviao({voa:happy,id:'pilot'}));
 if(id==='coruja')body=svgBox(280,314,V.em(20,0,1,V.coruja(pose==='duvida'?'pensa':pose)));
 if(id==='dino')body=svgBox(330,440,V.dino());
 if(body)target.innerHTML=body;else ART.paintHost(target,art);
}
function celebrate(over){
 var v=S.view;
 if(!v)return;
 S.root.classList.add('jt-finish');
 var hero=layer(S.root,'jt-champion jt-'+pieceName(readyId(S.look.host)||S.look.host).motion);hero.setAttribute('aria-hidden','true');
 mascot(hero,'festa');
 v.party.remove();
 if(!S.calm){
 v.party=layer(S.root,'jt-party jt-rain');
 v.party.setAttribute('aria-hidden','true');
 v.party.innerHTML=svgBox(v.w,v.h,V.festa(v.w,v.h,48));
 }
 over.classList.add('jt-award');
}
function badge(node,text){
 var d=pieceName(text);
 node.textContent='';
 var art=token(node,d);
 var tag=el('span','',text);node.appendChild(tag);
 if(art.firstChild){node.classList.add('jt-picture');tag.className='jt-tag';}
 if(String(text).length>4)node.classList.add('jt-word');
}
function wholeWords(group){
 var nodes=Array.from(group.querySelectorAll('.jt-tag,.jt-word:not(.jt-picture)')),scale=1;
 var sizes=nodes.map(function(node){node.style.overflowWrap='normal';return parseFloat(window.getComputedStyle(node).fontSize);});
 for(var turn=0;turn<4;turn++){
 var fit=1;
 nodes.forEach(function(node){
 var style=window.getComputedStyle(node),range=document.createRange(),pad=function(side){return parseFloat(style['padding'+side])||0;};
 range.selectNodeContents(node.querySelector('span:not(.jt-stock):not(.jt-rail)')||node);
 if(!range.getBoundingClientRect||!node.offsetWidth)return;
 var box=range.getBoundingClientRect(),zoom=node.getBoundingClientRect().width/node.offsetWidth||1;
 var wide=node.clientWidth-pad('Left')-pad('Right'),tall=node.clientHeight-pad('Top')-pad('Bottom');
 if(box.width/zoom>wide+.5)fit=Math.min(fit,wide*zoom/box.width);
 if(node.classList.contains('szt-ans')&&box.height/zoom>tall+.5)fit=Math.min(fit,Math.max(.85,tall*zoom/box.height));
 });
 if(fit===1)return;
 scale*=fit;
 nodes.forEach(function(node,i){node.style.fontSize=Math.max(7.5,sizes[i]*scale)+'px';});
 }
}
function stock(parent,art,w,h){
 var s=el('span','jt-stock');s.innerHTML=svgBox(w,h,art);parent.insertBefore(s,parent.firstChild);return s;
}
function eachIn(node,fn){Array.prototype.forEach.call(node.children,fn);}
function wagon(node,text,paint,empty){
 var data=pieceName(text);
 if(data.colour&&!data.id){
 node.textContent='';node.classList.add('jt-painted');
 node.appendChild(el('span','jt-tag',text));paint=data.colour;
 }else badge(node,text);
 stock(node,V.vagao('',paint,empty),116,128);
}
function track(node,c,r,flowY){
 var train=node.querySelector('.szm-train'),n=train.childElementCount;
 var length=n>6?Math.ceil((n+1)/(S.view.w<700&&n>9&&!c.piece?3:2)):n+1;
 train.style.setProperty('--cars',length);train.classList.toggle('jt-long',n>6);
 eachIn(train,function(car,i){
 var value=i===n-1?(goalReached(c)?c.answer:'?'):c.sequenceItems[i];
 car.className='jt-car';
 wagon(car,pt(value),V.CORES[(i+2)%6],i===n-1&&!c.done);
 });
 var loco=el('i','jt-loco');loco.innerHTML=svgBox(174,134,V.loco());train.insertBefore(loco,train.firstChild);
 if(n>6){
 if(length<Math.ceil((n+1)/2)){place(train,r,12,flowY-10,366,558-flowY);place(node.querySelector('.szt-answers'),r,12,556,366,160);}
 var cars=Array.from(train.children);
 cars.forEach(function(car,i){
 if(i%length===0){
 var rail=el('span','jt-rail');rail.style.width=(length*100+(length-1)*length)+'%';car.appendChild(rail);
 }
 });
 }
}
function orderStumps(node,c,r){
 var slots=node.querySelector('.szm-train'),n=slots.childElementCount;
 slots.style.setProperty('--cars',n);
 eachIn(slots,function(slot,i){
 var value=c.order[i],h=44+Math.round(i*116/(n-1||1));
 slot.className='jt-stump';
 slot.style.setProperty('--rank',String(h));slot.style.animationDelay=i*85+'ms';
 slot.textContent='';stock(slot,V.toco(h),128,h+4).firstChild.setAttribute('preserveAspectRatio','none');
 slot.appendChild(el('span',value===undefined?'jt-missing':'jt-board',value===undefined?'':value));
 if(i===c.order.length)slot.classList.add('jt-next');
 if(i===0||i===n-1)slot.appendChild(el('small','',i?'maior':'menor'));
 });
}
function coinLabel(c,n){
 return moneyGame(c)&&!Number.isInteger(n)?n.toFixed(2).replace('.',','):pt(n);
}
function countedCoins(tray,c){
 var values=c.tray;
 var stack=values.length>12;
 tray.textContent='';
 var counts=new Map();
 values.forEach(function(v){counts.set(v,(counts.get(v)||0)+1);});
 var coins=stack?Array.from(counts.keys()):values;
 tray.classList.toggle('jt-stacked',coins.length>5);
 coins.forEach(function(v){
 var cell=layer(tray,'jt-coin');
 cell.innerHTML=svgBox(102,102,V.em(51,51,1,V.moeda(coinLabel(c,v),46,v<2?'#f5b66f':v<5?'#dce6f7':'#ffcb45')));
 if(stack&&counts.get(v)>1)cell.appendChild(el('b','','×'+counts.get(v)));
 });
}
function moneyGame(c){
 return c.piece&&c.piece.kind==='dinheiro'||S.rules.mechanic==='montar'&&(readyId(S.look.scene)==='feira'||/R\$/.test(c.question||''));
}
function answerLabel(c){
 return moneyGame(c)&&typeof c.answer==='number'?'R$ '+c.answer.toFixed(2).replace('.',',').replace(/^-/,'−'):pt(c.answer);
}
function prepareRoad(opts,host,c,r){
 var list=Array.from(opts.children),last=c.picked!==undefined?c.picked:(c.missed||[]).slice(-1)[0];
 var index=Math.max(0,list.findIndex(function(b){return pt(last)===b.textContent;}));
 var cols=r.m?6:r.x*1013<860?9:17,rows=Math.ceil(list.length/cols);
 var W=S.view.w,H=S.view.h;
 // Reserva a curva e a metade do corpo nas pontas, com alvos de pelo menos 44 px.
 var edge=Math.min(rows===1?Math.min(94,H*.137):W*.062,Math.max(0,(W-cols*48)/2));
 var gap=(W-edge*2)/cols,diam=Math.max(44,Math.min(gap-5,H*.106,84));
 var first=H*(c.piece?rows>1?.641:.816:rows>1?.486:.704),step=(H*.906-first)/(rows-1||1);
 var road='',route='',prev;
 list.forEach(function(b,i){
 var row=Math.floor(i/cols),col=i%cols;
 var x=edge+(row%2?cols-col-.5:col+.5)*gap,y=first+row*step;
 var bend=row>0&&!col,side=row%2?1:-1;
 var link=bend?' C'+(x+side*gap*.54)+' '+prev.y+' '+(x+side*gap*.54)+' '+y+' ':(i?' L':'M');
 road+=link+x+' '+y;
 b.style.cssText='left:'+(x-diam/2)+'px;top:'+(y-diam/2)+'px;width:'+diam+'px;height:'+diam+'px';
 if(i<=index&&last!==undefined)b.classList.add('jt-passed');
 if(b.textContent.length>2)b.style.fontSize=Math.max(14,Math.min(22,(diam-6)*1.75/b.textContent.length))+'px';
 var py=y-diam/2-5;
 if(i<=index){
 if(!i)route='M'+x+' '+py;
 else{
 var curve=x+side*Math.min(gap*.45,edge*.45);
 var mid=(prev.x+x)/2,peak=py-Math.min(44,step*.38),segment=bend?' C'+curve+' '+prev.py+' '+curve+' '+py+' ':' Q'+mid+' '+peak+' ';
 route+=segment+x+' '+py;
 }
 }
 prev={x:x,y:y,py:py};
 });
 var lane=layer(opts,'jt-lane'),thick=diam+10;
 lane.innerHTML=svgBox(W,H,V.P(road,'none','stroke="#142d53" stroke-width="'+(thick+6)+'" stroke-linecap="round"')+V.P(road,'none','stroke="#fff0be" stroke-width="'+thick+'" stroke-linecap="round"')+V.P(road,'none','stroke="#be833a" stroke-width="4" stroke-dasharray="5 6"'));
 var size=rows===1?Math.min(224,H*.32,edge*2+gap):Math.min(step-diam-22,H*.116,edge+gap);
 size=Math.max(46,size);
 host.style.cssText='width:'+size+'px;height:'+size+'px;offset-anchor:50% 100%;offset-rotate:0deg;offset-path:path("'+route+' l.01 0")';
 if(last!==undefined){
 host.classList.add(c.done?'jt-arrived':'jt-retreat');
 if(c.done){
 var hops=layer(opts,'jt-lane');
 hops.innerHTML=svgBox(W,H,V.P(route,'none','stroke="#5743ba" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 11"'));
 }
 }
}
function fitDigits(box){
 var n=box.textContent.length;
 box.style.fontSize='max(15px,calc('+Math.min(S.view.w<700?53:76,Math.floor(472/Math.max(1,n)))+' * var(--u)))';
}
function composePlay(root,c,stage){
 var type=S.rules.mechanic;
 if(!/^(tocar|sequencia|ordenar|reta|montar|vf|digitar)$/.test(type))return;
 var r=layout(c,'classic'),m=r.m,v=S.view,host=v.host,scene=readyId(S.look.scene),win=goalReached(c),fail=c.feedback&&!c.done;
 S.root.classList.add('jt-'+type);root.dataset.scene=scene||'';
 if(win)S.root.classList.add('jt-right');else if(fail)S.root.classList.add('jt-wrong');
 var pose=win?'festa':fail?'duvida':'normal';
 if(host.dataset.pose!==pose){host.textContent='';mascot(host,pose);host.dataset.pose=pose;}
 host.classList.add('jt-personal');
 var options=root.querySelector('.szt-answers'),train=root.querySelector('.szm-train'),row=root.querySelector('.szm-row');
 var size=options?options.childElementCount:0;
 var left=m?280:14,top=m?76:270,hw=m?99:262,hh=m?152:390;
 var sx=m?12:304,sw=m?366:676;
 var qx=m?12:226,qy=m?80:82,qw=m?258:475;
 if(type==='vf'){
 var prompt=root.querySelector('.szt-msg');
 if(prompt){
 if(!win){
 var note=c.feedback?c.feedback.text:'',question=c.question||'';
 if(question&&note.indexOf(question)>=0)note='Quase. Tente outra vez.';
 v.message.textContent=[question,prompt.textContent,note].filter(Boolean).join(' ');
 }
 prompt.remove();
 }
 if(!m){left=369;top=300;hw=275;hh=386;qx=660;qy=228;qw=338;}
 }
 var long=v.message.textContent.length>64;
 if(type==='reta'){qx=m?12:192;qw=m?366:629;}
 if(type==='vf'&&!m&&long){qx=c.piece?482:145;qw=c.piece?506:723;qy=c.piece?99:98;}
 if(type==='digitar'&&!m){hw=224;hh=294;top=302;qx=long?74:226;qw=long?859:402;}
 if(type==='tocar'&&!m){top=230;hh=315;}
 if(type==='ordenar'||type==='montar'){top=m?76:292;hh=m?145:340;}
 // Mantém uma coluna para o personagem, inclusive quando o erro alonga a fala.
 var side=m&&/^(tocar|montar|ordenar|sequencia)$/.test(type);
 if(side&&long){qw=262;left=286;hw=94;qy=71;}
 if(m&&long&&!side){
 qw=366;qy=72;
 if(type==='vf'){left=10;top=284;hw=114;hh=178;}
 else if(type==='digitar'){left=5;top=255;hw=92;hh=124;}
 }
 if(c.piece&&m&&/^(digitar|montar|sequencia)$/.test(type)&&!long){top=68;hh=108;}
 if(c.piece&&!m&&type==='vf'){qx=490;qw=497;qy=104;}
 place(host,r,left,top,hw,hh);
 bubble(r,qx,qy,qw,m&&long&&!side?47:m?200:58,!m);
 var cap=(m?long?165:126:type==='vf'?138:type==='reta'?146:102)*r.y;
 var msg=v.message;
 if(long)msg.classList.add('jt-verbose');
 if(long)for(var fs=parseFloat(window.getComputedStyle(msg).fontSize);fs>15&&msg.offsetHeight>cap;fs--)msg.style.fontSize=(fs-1)+'px';
 c.narration=v.readback;
 stage.hidden=!c.piece;stage.className='szt-stage';
 var flowY=side&&long?Math.max(236,Math.ceil(qy+msg.offsetHeight/r.y+34)):236;
 if(c.piece){
 place(stage,r,sx,m?flowY+3:182,sw,m?456-flowY:245);
 var end=qy+Math.ceil(msg.offsetHeight/r.y)+36;
 if(type==='vf')place(stage,r,m?long?138:14:21,m?long?270:251:89,m?long?238:362:447,m?208:204);
 if(type==='digitar')place(stage,r,m?long?113:12:278,m?long?end:181:198,m?long?265:366:375,m?long?377-end:196:207);
 if(type==='reta'){
 var start=Math.max(m?154:180,end);
 place(stage,r,m?12:235,start,m?366:543,(m?347:413)-start);
 }
 if(type==='montar'||type==='sequencia'){
 var y=m?long?flowY:184:Math.max(174,end);
 place(stage,r,sx,y,sw,(m?361:366)-y);
 }
 stylePiece(stage,c.piece);
 fitQuestion(stage);
 }
 if(row){row.className='jt-actions';place(row,r,sx,m?643:585,sw,72);}
 if(type==='digitar'){
 var typed=root.querySelector('.szm-typed'),keys=root.querySelector('.szm-keys');
 var panel=layer(root,'jt-screen'),small=m&&long;
 place(panel,r,m?small?102:32:282,m?small?251:214:213,m?small?276:326:360,m?small?134:157:244);
 place(typed,r,m?small?124:46:304,m?small?c.piece?310:270:c.piece?282:230:c.piece?333:254,m?small?232:298:316,m?56:102);
 if(c.piece){
 place(panel,r,m?52:298,m?388:424,m?286:337,m?78:149);
 place(typed,r,m?70:319,m?401:444,m?250:295,m?52:109);
 }
 fitDigits(typed);
 place(keys,r,m?15:690,m?c.piece?485:416:198,m?360:282,m?c.piece?169:225:338);
 place(row,r,m?15:690,m?663:558,m?360:282,m?59:68);
 return;
 }
 if(!options)return;
 if(type==='reta'){prepareRoad(options,host,c,r);return;}
 if(type==='vf'){
 place(options,r,m?13:58,m?505:399,m?364:898,m?123:146);
 return;
 }
 var cols=Math.max(1,Math.min(size,4));
 options.style.setProperty('--choices',cols);
 options.classList.toggle('jt-packed-options',size>4);
 place(options,r,sx,m?472:466,sw,m?236:225);
 if(type==='sequencia'||type==='ordenar'){
 place(train,r,sx,m?c.piece?369:flowY:c.piece?377:212,sw,m?c.piece?120:461-flowY:c.piece?116:260);
 place(options,r,sx,m?500:510,sw,m?207:174);
 if(type==='sequencia')track(root,c,r,flowY);else orderStumps(root,c,r);
 }
 if(type==='montar'){
 countedCoins(train,c);
 place(train,r,sx,m?Math.max(flowY,296):273,sw*.72,m?141:165);
 var price=layer(root,'jt-price');price.appendChild(el('b','jt-board',win||priceGiven(c)?answerLabel(c):'?'));
 if(scene==='feira')stock(price,V.melancia,142,130);
 place(price,r,sx+sw*.75,m?273:248,sw*.24,180);
 if(c.piece){
 place(train,r,sx,m?369:382,sw*.72,m?90:105);
 place(price,r,sx+sw*.75,m?367:376,sw*.24,m?111:135);
 }
 row&&place(row,r,m?15:719,m?649:550,m?360:261,m?68:143);
 place(options,r,sx,m?502:546,m?366:386,m?124:146);
 }
 eachIn(options,function(b,i){
 var value=type==='sequencia'?b.getAttribute('aria-label'):b.textContent;
 if(type==='montar'){
 var n=Number(value.slice(1));b.textContent='';
 stock(b,V.em(51,51,1,V.moeda('',46,n<2?'#f5b66f':n<5?'#dce6f7':'#ffcb45')),102,102);
 var label=el('span','jt-denomination');if(coinLabel(c,n).length>=4)label.classList.add('jt-cents');label.appendChild(el('span','szt-sr','+'));label.appendChild(document.createTextNode(coinLabel(c,n)));b.appendChild(label);
 }else if(type==='sequencia'){
 wagon(b,value,'#7760eb',false);
 }else if(type==='tocar'){
 badge(b,value);
 if(scene==='espaco'&&!b.classList.contains('jt-word'))stock(b,V.estrela(60,60,56,'#ffcf44','stroke="#142d53" stroke-width="3" stroke-linejoin="round"'),120,120);
 }
 });
 // A palavra diminui antes de partir no meio, e o grupo inteiro fica do mesmo tamanho.
 if(train)wholeWords(train);
 wholeWords(options);
}
`
export const classicCss = String.raw`
.jt-classic .szt-stage{padding:0;overflow:visible;pointer-events:auto}
.jt-classic .szt-stage[hidden]{display:none}
.jt-classic .szt-msg{pointer-events:auto;overflow:visible;overflow-wrap:anywhere}
.jt-classic .szt-host.jt-personal{animation:jt-breathe 2.6s infinite}
.jt-classic.jt-right .szt-host.jt-personal,.jt-champion{animation:jt-pop .46s 2}
.jt-classic.jt-wrong .szt-host.jt-personal{animation:jt-tilt .4s}

.jt-ordenar.jt-classic .jt-stump small{white-space:nowrap}
.jt-classic .szt-answers,.jt-classic .szm-keys{grid-template-columns:repeat(var(--choices,3),minmax(0,1fr));align-items:center;justify-items:center;gap:calc(12 * var(--u));padding:0}
.jt-classic .szt-ans,.jt-classic .jt-board,.jt-classic .szp-number,.jt-classic .szp-summary,.jt-award{font:inherit;background:#fff;color:#142d53;border:4px solid #142d53;border-radius:calc(20 * var(--u));box-shadow:inset 0 0 0 5px #edbe82,inset 0 0 0 8px #142d53,0 6px #142d5338;display:grid;place-items:center;position:relative;font-size:max(19px,calc(48 * var(--u)));line-height:1;padding:10px}
.jt-classic .szt-ans{width:100%;max-width:calc(140 * var(--u));height:calc(116 * var(--u));line-height:1.06}
.jt-classic .jt-packed-options .szt-ans{height:calc(83 * var(--u))}
.jt-classic .szt-ans.no{opacity:.53;animation:jt-bump .35s}
.jt-classic .szt-ans.ok{animation:jt-pop .45s;transform:scale(1.07);filter:drop-shadow(0 0 10px #ffdf4a)}
.jt-classic .szt-ans:active{transform:translateY(4px)}
.jt-stock{position:absolute;inset:0;pointer-events:none;z-index:0;display:block}.jt-stock svg,.jt-loco svg{overflow:visible}
.jt-classic .szt-ans>span:not(.jt-stock),.jt-car span:not(.jt-stock,.jt-rail){position:relative;z-index:1}
.jt-classic .szt-ans.jt-word{font-size:max(15px,calc(21 * var(--u)));overflow-wrap:anywhere}
.jt-classic .jt-picture .jt-art{height:calc(62 * var(--u));width:100%}
.jt-classic .jt-picture .jt-tag{font-size:max(15px,calc(16 * var(--u)));padding:2px 5px;overflow-wrap:anywhere}
.jt-tocar [data-scene=mar] .szt-ans{background:#d2f0ff;box-shadow:inset 0 0 0 8px white,0 6px #142d5329;aspect-ratio:1;height:auto;max-width:calc(132 * var(--u));border-radius:50%}
.jt-tocar [data-scene=mar] .szt-ans:nth-child(2n){background:#ffe9bd}.jt-tocar [data-scene=mar] .szt-ans:nth-child(3n){background:#dff8eb}
.jt-tocar [data-scene=mar] .jt-packed-options .szt-ans{max-width:calc(94 * var(--u))}
.jt-tocar [data-scene=espaco] .szt-ans:has(.jt-stock),.jt-sequencia .szt-ans{border:0;box-shadow:none;background:none}
.jt-tocar [data-scene=dinos] .szt-ans{background:#ffcb45;border-radius:52% 52% 40% 40% / 68% 68% 36% 36%;box-shadow:0 8px #142d5344,inset 6px 5px #fff8}
.jt-tocar [data-scene=dinos] .szt-ans:nth-child(2){background:#ff9184}.jt-tocar [data-scene=dinos] .szt-ans:nth-child(3){background:#83caff}.jt-tocar [data-scene=dinos] .szt-ans:nth-child(4){background:#ab99f5}
.jt-sequencia .szm-train,.jt-ordenar .szm-train{display:grid;grid-template-columns:repeat(var(--cars),minmax(0,1fr));align-items:end;gap:1%;padding:0}
.jt-sequencia .szm-train{border-bottom:calc(15 * var(--u)) dashed #794329;box-shadow:0 -6px #5b3e33 inset;align-content:end}
.jt-car,.jt-loco,.jt-sequencia .szt-ans{position:relative;display:grid;place-items:center;aspect-ratio:116/128;color:white;font-size:max(17px,calc(30 * var(--u)));padding:0 0 16%;line-height:1;min-width:0}
.jt-car:last-child{color:#5145de}.jt-loco{padding:0;aspect-ratio:174/134}
.jt-long .jt-car{font-size:max(15px,calc(23 * var(--u)))}
.jt-sequencia .szt-ans{width:84%;max-width:calc(105 * var(--u));height:auto;padding:0 0 calc(22 * var(--u));font-size:max(22px,calc(42 * var(--u)))}
.jt-sequencia .jt-painted .jt-tag{position:absolute!important;top:98%;color:#142d53;font-size:max(15px,calc(16 * var(--u)));padding:2px 4px;border-width:2px;max-width:none;white-space:nowrap}
.jt-sequencia .jt-car.jt-painted{margin-bottom:29px}
.jt-sequencia .jt-long{row-gap:8px;border:0;box-shadow:none;align-content:space-evenly}
.jt-sequencia .szm-train .jt-rail{position:absolute;left:0;bottom:-8px;height:10px;border-top:4px solid #48302a;background:repeating-linear-gradient(90deg,#925737 0 16px,transparent 16px 22px);z-index:-1}
.jt-sequencia .jt-long :is(.jt-car,.jt-loco){margin-bottom:14px}
.jt-sequencia .jt-long:has(.jt-painted,.jt-picture) :is(.jt-car,.jt-loco){margin-bottom:34px}
.jt-sequencia .jt-long .jt-tag{margin-top:9px}
.jt-sequencia .szt-answers .szt-ans{padding:0;aspect-ratio:116/128}
.jt-sequencia .szt-ans>span:not([class]),.jt-sequencia .szt-ans>span[class=""]{transform:translateY(-24%)}
.jt-sequencia .jt-car,.jt-sequencia .jt-loco{max-height:calc(110 * var(--u));justify-self:center;width:100%}
.jt-sequencia .jt-long .jt-car.jt-painted .jt-tag{top:97%}
.jt-sequencia .jt-picture .jt-art{height:calc(35 * var(--u))}
.jt-sequencia .jt-picture .jt-tag{position:absolute!important;top:94%;font-size:15px;line-height:1;color:#142d53}
.jt-sequencia .jt-car.jt-picture{margin-bottom:30px}
.jt-sequencia .jt-word{font-size:max(15px,calc(16 * var(--u)));overflow-wrap:anywhere}
.jt-sequencia.jt-right .szm-train{animation:jt-away 1.6s both}
.jt-sequencia.jt-wrong .szt-ans.no{animation:jt-reject .5s}
@keyframes jt-away{60%{transform:translateX(3%)}100%{transform:translateX(-8%)}}
@keyframes jt-reject{40%{transform:translateY(-25px) rotate(6deg)}}
.jt-stump{position:relative;height:calc(var(--rank) * var(--u));display:flex;justify-content:center;align-items:flex-end}
.jt-stump .jt-stock svg{width:100%;height:100%}.jt-stump .jt-stock{display:flex;align-items:flex-end}
.jt-stump .jt-board,.jt-missing{position:absolute;bottom:102%;width:85%;height:calc(68 * var(--u));font-size:max(16px,calc(34 * var(--u)))}
.jt-missing{background:#fff8;border:3px dashed #142d53;border-radius:14px}.jt-next .jt-missing{background:#d6f6ff;box-shadow:0 0 12px 5px #ffdb55}
.jt-stump small{background:white;border-radius:12px;padding:0 9px;z-index:1;line-height:1.25;border:2px solid;font-size:15px}
.jt-ordenar .szt-ans{height:calc(83 * var(--u));font-size:max(20px,calc(36 * var(--u)))}
.jt-right .jt-stump{animation:jt-light .4s both}.jt-wrong .jt-stump{animation:jt-bump .3s}
@keyframes jt-light{to{filter:drop-shadow(0 0 8px #ffdf44)}}
.jt-reta .szt-q{z-index:3}
.jt-reta .szt-answers,.jt-lane{position:absolute;inset:0;display:block;pointer-events:none}
.jt-lane{z-index:-1}
.jt-reta.jt-classic .szt-answers .szt-ans{position:absolute;max-width:none;border-radius:50%;padding:0;box-shadow:0 3px #c58a3d;font-size:max(16px,calc(23 * var(--u)));border-width:3px;animation:none;transform:none}
.jt-reta .szt-ans.jt-passed{background:#ffe297}.jt-reta .szt-ans.ok{background:#ffcb45}
.jt-reta.jt-classic .szt-host.jt-personal{inset:0;animation:none;overflow:visible}
.jt-reta.jt-classic .szt-host.jt-arrived{animation:jt-hops 1.15s both;offset-distance:100%}
.jt-reta.jt-classic .szt-host.jt-retreat{animation:jt-undo 1.85s both}
@keyframes jt-hops{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes jt-undo{0%,100%{offset-distance:0%}38%,62%{offset-distance:100%}43%,55%{transform:rotate(8deg)}49%{transform:rotate(-8deg)}}
.jt-vf .szt-answers{display:flex;justify-content:space-between}
.jt-vf .szt-answers .szt-ans{color:white;font-size:max(18px,calc(41 * var(--u)));background:#5e95ff;box-shadow:0 6px #142d5344,inset 0 -12px #142d532b;width:33%;max-width:none;height:95%;transform:rotate(-3deg)}
.jt-vf .szt-answers .szt-ans+button{background:#fc924c;transform:rotate(3deg)}
.jt-vf .szt-ans:after{content:'';position:absolute;top:100%;background:#b07845;width:9%;height:55%;border:4px solid #142d53;border-radius:0 0 7px 7px}
.jt-vf .szt-stage:before{content:'';position:absolute;bottom:88%;height:55%;left:22%;width:56%;border-inline:5px solid #142d53;z-index:-1}
.jt-vf .szt-q{z-index:3}.jt-vf .szt-host.jt-personal{pointer-events:none}
.jt-vf .szt-stage[data-kind=numero]{overflow:visible;isolation:isolate}
.jt-vf .szt-stage .szp-number{width:100%;height:88%;margin:0;max-width:none}
.jt-montar .szm-train{align-content:flex-end;gap:4px;align-items:end;padding:0 4%;z-index:1}
.jt-montar .szm-train:after,.jt-montar .szm-train:before{content:'';position:absolute;inset:85% 0 0;background:#f0bc7c;border:4px solid #142d53;border-radius:20px;z-index:-1}
.jt-montar .szm-train:before{inset:90% 6% -29%;border-radius:12px;background:repeating-linear-gradient(#8a5a32 0 25px,#603719 26px 29px)}
.jt-montar.jt-wrong .szm-train{animation:jt-tilt .48s}.jt-montar.jt-right .szm-train{filter:drop-shadow(0 0 12px #ffdc56)}
.jt-coin{width:21%;max-width:calc(100 * var(--u));aspect-ratio:1;position:relative;display:flex;align-items:center}
.jt-coin:last-child{animation:jt-fall-in .33s}.jt-stacked .jt-coin{width:15%;max-width:calc(60 * var(--u))}
.jt-coin b{position:absolute;bottom:0;right:-4px;background:white;border:2px solid;border-radius:10px;padding:1px 4px}
@keyframes jt-fall-in{from{transform:translateY(-90px) rotate(40deg)}}
.jt-price{display:flex;align-items:end;justify-content:center}.jt-price .jt-stock{bottom:20%}
.jt-montar .jt-board{font-size:max(26px,calc(44 * var(--u)));padding:12px 20px}
.jt-montar .szt-ans,.jt-digitar .szt-ans,.jt-screen{border:4px solid #142d53;border-radius:18px;background:white;box-shadow:inset 0 -7px #142d5321,0 5px #142d5344}
.jt-montar .szt-ans .jt-stock{inset:5%}
.jt-montar .jt-denomination{font-size:max(17px,calc(27 * var(--u)));line-height:1}
.jt-montar .jt-cents{font-size:clamp(16px,5.2cqw,calc(23 * var(--u)))}
.jt-montar .szt-ans:has(.jt-denomination){padding:0}

.jt-sequencia .szt-answers .jt-painted .jt-tag{font-size:15px}
.jt-sequencia .szt-answers .jt-painted{padding:0}
.jt-classic .szt-msg .jt-tail{bottom:calc(-33 * var(--u))}
.jt-digitar .jt-scroll .szp-number{font-size:max(21px,calc(42 * var(--u)))}
.jt-montar .jt-actions{flex-direction:column;align-items:start}
.jt-montar .jt-actions button{width:100%}.jt-montar .jt-actions button:first-child{width:80%}
.jt-digitar .szm-keys{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);gap:clamp(4px,1.3cqw,10px)}
.jt-classic .jt-verbose{padding:8px 13px;text-wrap:pretty}
.jt-montar .jt-price .jt-board{font-size:max(17px,calc(25 * var(--u)));padding:12px;white-space:nowrap}
.jt-montar .jt-price{z-index:1}
.jt-montar .jt-denomination{position:relative}
.jt-montar .jt-coin svg text{font-size:30px}
.jt-digitar .szt-ans{height:100%;max-width:none;font-size:max(20px,calc(29 * var(--u)));padding:0}
.jt-digitar .szm-typed{border:0;box-shadow:none;padding:0;display:flex;align-items:center;justify-content:center;z-index:2;background:none;color:white;line-height:1.08;word-break:break-all;white-space:normal}
.jt-digitar .szm-typed:after{content:'';width:5px;height:57%;background:#ffcb45;flex:none;margin-left:5px;border-radius:3px}
.jt-digitar .jt-screen{background:#142d53;box-shadow:0 0 0 15px #5e95ff inset,0 0 0 19px #142d53 inset}
.jt-screen:before,.jt-screen:after{content:'';position:absolute;top:100%;background:#3b4c7e;inset-inline:37%;height:25%;border:4px solid #142d53;z-index:-1}
.jt-screen:after{top:122%;height:6%;inset-inline:10%;border-radius:16px}
.jt-digitar.jt-wrong .szm-typed{animation:jt-bump .3s}.jt-digitar.jt-right .jt-screen{filter:drop-shadow(0 0 13px #ffcb45)}
.jt-digitar .szt-stage{z-index:1}
@container(max-width:699px){
.jt-digitar .szt-stage:not([hidden])~.jt-screen{box-shadow:0 0 0 8px #5e95ff inset}
.jt-digitar .szt-stage:not([hidden])~.jt-screen:before,.jt-digitar .szt-stage:not([hidden])~.jt-screen:after{display:none}
.jt-digitar .szt-stage:not([hidden])~.szm-keys{gap:5px;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr)}
.jt-digitar .szt-stage:not([hidden])~.szm-keys .szt-ans{min-height:44px;padding:0}
}
.jt-champion{position:absolute;left:7%;top:18%;width:34%;height:68%}
.jt-finish .jt-award{position:absolute;inset:24% 6% 24% 41%;display:flex;justify-content:center;gap:18px;padding:20px;border-radius:30px;box-shadow:0 9px #142d5344}
.jt-award .szt-btn{background:#21a672;border:3px solid #142d53;font-size:23px;box-shadow:inset 0 -7px #142d532c,0 5px #142d5326}
.jt-finish .jt-rain:not(:empty){animation:jt-clear 2s both}
.jt-champion.jt-fly{animation:jt-flight .48s 2 alternate}
.jt-champion.jt-ride{animation:jt-ride-in .46s}
@keyframes jt-flight{to{transform:translate(8%,-15%) rotate(-6deg)}}
@keyframes jt-ride-in{from{transform:translateX(-50%)}}
.jt-classic.jt-wrong .szt-ans.no{opacity:.56}
.jt-classic.jt-right .szt-ans.no{animation:none;opacity:.92}

@container(max-width:699px){
.jt-classic .szt-msg{font-size:18px}
.jt-classic .szt-msg.jt-verbose{font-size:16px}
.jt-digitar .szm-keys .szt-ans{min-height:44px}
.jt-montar .szt-answers .szt-ans{min-height:44px;height:100%}
.jt-montar .jt-stacked .jt-coin{width:14%}
.jt-montar .jt-coin{max-width:calc(64 * var(--u))}
.jt-montar .jt-price .jt-board{padding:10px;font-size:17px}
 .jt-vf .szt-stage:before{height:32%}
.jt-vf .szt-answers .szt-ans{width:48%;height:75%;padding:3px;font-size:clamp(17px,5cqw,24px)}
.jt-montar .jt-actions{flex-direction:row}.jt-montar .jt-actions button:first-child{width:44%}
.jt-classic .szt-answers .szt-ans{border-radius:14px}
.jt-classic .szt-answers .szt-ans:not(.jt-word){font-size:clamp(17px,5.8cqw,32px)}
.jt-sequencia .szt-answers .szt-ans{width:87%;max-width:92px;min-height:44px}
.jt-sequencia .jt-long .jt-car,.jt-sequencia .jt-long .jt-loco{max-height:calc(70 * var(--y))}
.jt-sequencia .jt-long .jt-tag{margin-top:6px}
.jt-sequencia .jt-long:has(.jt-painted,.jt-picture) :is(.jt-car,.jt-loco){margin-bottom:30px}
.jt-sequencia .jt-long .jt-car.jt-painted .jt-tag{letter-spacing:-.35px}
.jt-classic .jt-packed-options .szt-ans{height:calc(68 * var(--u))}
.jt-classic .jt-packed-options{gap:6px}
.jt-classic .jt-packed-options .jt-picture .jt-art{height:32px}
.jt-classic .jt-picture .jt-tag{padding:3px;font-size:15px}
.jt-classic .szt-answers .szt-ans .jt-tag{max-width:88px}
.jt-sequencia .jt-long .jt-car.jt-painted .jt-tag{font-size:15px;padding:1px;border-width:1px}
.jt-tocar [data-scene=mar] .szt-answers .szt-ans{border-radius:50%}
.jt-stump .jt-board,.jt-missing{width:100%;padding:0;border-width:2px;box-shadow:none}
.jt-stump small{padding:0 4px}
.jt-champion{inset:2% 20% auto;width:60%;height:49%}
.jt-finish .jt-award{inset:51% 4% 4%;padding:12px 18px;gap:14px}
.jt-finish .jt-award h2{font-size:27px}
}
`
