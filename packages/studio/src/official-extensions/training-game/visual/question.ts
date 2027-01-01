// Mantém o rótulo acessível, os limites e o resumo numérico do bloco original.
export const questionRuntime = String.raw`
function drawGroup(group,i){
 var art=readyId(S.look.object),dots=group.childElementCount;
 var cols=dots>9?4:dots>4?3:2;
 group.style.setProperty('--cols',cols);
 eachIn(group,function(it,k){
 var colour=V.CORES[(i*2+Math.floor(k/cols))%6];
 if(art==='peixe')it.innerHTML=svgBox(100,64,V.peixe(46,32,.97,colour));
 if(art==='maca')it.innerHTML=svgBox(88,100,V.traco(V.maca(44,58,36,V.CORES[i%6])));
 if(art==='ovo')it.innerHTML=svgBox(58,82,V.traco(V.E(29,41,25,37,['#fff0ce','#ffe0ea','#dcfbfe'][k%3])+V.C(22,33,4,'#42b8ad','stroke="none"')+V.C(33,50,4,'#42b8ad','stroke="none"')));
 });
 if(art==='peixe')group.classList.add('jt-sea');
 if(art==='ovo')group.classList.add('jt-nest');
}
// Só redimensiona a ilustração. Rótulos continuam com no mínimo 15 pixels.
function fitQuestion(stage){
 var node=stage.firstElementChild,w=stage.clientWidth,h=stage.clientHeight;
 if(!node||!w||!h)return;
 var k=stage.dataset.kind;
 if(k==='plano'||k==='grafico')return;
 var scale=1;
 for(var i=0;i<3;i++){
 var rect=node.getBoundingClientRect(),space=k==='relogio'?32:k==='roleta'?29:0;
 var factor=Math.min(1,(w-8)/(rect.width+space*scale),(h-8)/(rect.height+space*scale));
 if(factor>=.995)break;
 scale*=factor;
 node.style.zoom=scale;
 node.style.setProperty('--read',15.2/scale+'px');
 }
}
function stylePiece(stage,p){
 var node=stage.firstElementChild;if(!node||node.classList.contains('szp-summary'))return;
 var a=Number(p.a),b=Number(p.b);
 stage.dataset.kind=p.kind;
 if(p.kind==='dinheiro'){
 var notes={'R$ 2':'#89cafa','R$ 5':'#c5a6df','R$ 10':'#ff9789','R$ 20':'#ffda65'};
 node.querySelectorAll('.szp-note').forEach(function(note){note.style.backgroundColor=notes[note.textContent.replace('\u00a0',' ')];});
 }
 if(p.kind==='grupos'){
 node.className='jt-groups';node.style.setProperty('--n',Math.min(4,a)||1);eachIn(node,drawGroup);
 }
 if(p.kind==='quadroDez'){
 eachIn(node,function(frame){eachIn(frame,function(slot){if(slot.firstChild&&readyId(S.look.object)==='estrela')slot.firstChild.innerHTML=svgBox(60,60,V.traco(V.estrela(30,30,26)));});});
 }
 if(p.kind==='relogio'){
 [12,3,6,9].forEach(function(x,i){var num=el('b','',x);num.style.left=50+Math.sin(i*Math.PI/2)*40+'%';num.style.top=50-Math.cos(i*Math.PI/2)*40+'%';node.appendChild(num);});
 }
 if(p.kind==='reta'){
 var mark=node.querySelector('.szp-mark');if(mark){mark.textContent='';mascot(mark,'normal');}
 }
 if(p.kind==='contas'){
 eachIn(node,function(row,i){eachIn(row,function(bead,k){bead.style.visibility=i*10+k>=a?'hidden':'visible';bead.style.background=V.CORES[i%6];bead.style.border='2px solid #142d53';});});
 }
 if(p.kind==='malha'){
 eachIn(node,function(cell,i){cell.style.background=V.CORES[3+((i+Math.floor(i/b))%2)];});
 }
 if(p.kind==='balanca'){
 eachIn(node.lastChild,function(pan){
 var weight=el('b','',pan.textContent);pan.textContent='';pan.appendChild(weight);if(weight.textContent==='?')weight.className='jt-missing-weight';
 });
 }
 if(p.kind==='plano'){
 for(var k=0;k<=10;k++){
 var x=el('b','',k);x.style.left=k*10+'%';x.style.top='calc(100% + 15px)';node.appendChild(x);
 if(k){var y=el('b','',k);y.style.left=stage.clientHeight<209&&k%2?'-29px':'-12px';y.style.top=100-k*10+'%';node.appendChild(y);}
 }
 }
 if(p.kind==='grafico'){
 var height=Math.min(159,Math.max(56,stage.clientHeight-node.lastChild.offsetHeight-24));
 node.firstChild.style.height=height+'px';
 var max=1;eachIn(node.firstChild,function(col){max=Math.max(max,Number(col.dataset.raw));});
 eachIn(node.firstChild,function(col){
 var v=Number(col.dataset.raw);
 col.style.height=Math.max(0,v/max)*(height-38)+'px';
 col.dataset.value=col.textContent;
 if(v>0&&v<=10&&v%1===0){
 col.style.backgroundImage='linear-gradient(to bottom,#142d53 2px,transparent 2px)';
 col.style.backgroundSize='100% '+100/v+'%';
 }
 });
 }
 if(p.kind==='binario'){
 var bits=node.childElementCount;
 eachIn(node,function(card,i){
 var value=Math.pow(2,bits-i-1),symbol=el('b','',card.textContent);card.textContent='';
 if(bits>5)card.appendChild(el('span','',value));
 else for(var k=0;k<value;k++)card.appendChild(el('i'));
 card.appendChild(symbol);
 });
 }
 if(p.kind==='formas'&&!Number.isFinite(a)){
 eachIn(node,function(shape,i){
 var d=pieceName(String(p.a).split(',')[i]);
 var art=artFor(d);
 if(art){shape.innerHTML=art;shape.className='jt-shape';}
 });
 }
 if(p.kind==='numero'&&node.textContent.length>10)node.classList.add('jt-equation');
}
`
export const questionCss = String.raw`
.jt-classic .szt-stage[data-kind]:not([data-kind=numero]){background:#fffdf4f5;border:3px solid #142d53;border-radius:calc(22 * var(--u));box-shadow:0 6px #142d5330}
.jt-classic .szt-stage{align-content:safe center;justify-content:safe center;align-items:safe center;color:#142d53}
.jt-classic .szt-stage>*{flex-shrink:0}
.jt-classic .szt-stage>.jt-groups{display:grid!important;grid-template-columns:repeat(var(--n),minmax(0,1fr));align-items:end;justify-items:center;gap:calc(14 * var(--u))!important}
.jt-classic .szp-group{width:95%;max-width:calc(196 * var(--u));position:relative;aspect-ratio:1;padding:4% 8% 23%;background:none;border:0;gap:0;grid-auto-rows:minmax(0,1fr);align-items:end}
.jt-classic .szp-group:before,.jt-classic .szp-group:after{content:'';position:absolute;bottom:0;left:8%;width:81%;height:25%;border:3px solid #142d53;background:#f3b864;border-radius:7px 7px 18px 18px;box-shadow:inset 0 8px #b97643}
.jt-classic .szp-group:after{bottom:21%;left:0;width:96%;height:10%;border-radius:12px;box-shadow:none}
.jt-classic .szp-group.jt-sea{border:4px solid #142d53;border-radius:50%;background:#e9fbffe8;box-shadow:inset 4px 6px white;padding:11%;align-items:center}
.jt-classic .jt-sea:after,.jt-classic .jt-sea:before{display:none}
.jt-classic .jt-nest:before{border-radius:0 0 80px 80px;background:repeating-linear-gradient(25deg,#c98a4b 0 12px,#8a5a32 13px 16px)}
.jt-classic .szp-item{height:100%;width:100%;display:flex;align-items:center;justify-content:center}
.jt-classic .szp-frame{background:#584de2;border:4px solid;border-radius:17px;padding:8px;gap:4px;grid-template-columns:repeat(5,minmax(0,calc(72 * var(--u))))}
.jt-classic .szp-cell{border:3px solid #142d53;box-shadow:inset 0 -5px #142d5320;padding:4px}
.jt-classic [data-kind=malha] .szp-frame{background:none;gap:1px;border:0;grid-template-columns:repeat(5,1fr)}
.jt-classic .szp-number{padding:17px 34px;font-size:max(32px,calc(74 * var(--u)));max-width:98%;overflow-wrap:anywhere}
.jt-classic .szp-number.jt-equation,.jt-classic .szp-summary{font-size:max(17px,calc(24 * var(--u)));line-height:1.25}
.jt-digitar .szp-number{padding:10px;font-size:max(24px,calc(48 * var(--u)))}
.jt-classic .szp-line{background:linear-gradient(#142d53,#142d53) 0 70px/100% 4px no-repeat,#fff1bc;border:3px solid #142d53;height:115px}
.jt-classic .szp-num{background:white;border:2px solid;border-radius:18px;min-width:28px;top:73px;text-align:center}
.jt-classic .szp-mark{height:72px;width:62px;top:-9px}
.jt-classic .szp-rack{border:4px solid #142d53;box-shadow:0 6px #142d5333;padding:14px;background:#bd824b;gap:0}
.jt-classic .szp-row{background:linear-gradient(transparent 44%,#142d53 44% 56%,transparent 56%),white;padding:6px}
.jt-classic .szp-bead{width:clamp(18px,5cqw,36px)}
.jt-classic .szp-flat,.jt-classic .szp-rod,.jt-classic .szp-unit{border:3px solid #142d53}
.jt-classic .szp-flat,.jt-classic .szp-rod{height:calc(150 * var(--u));background-image:linear-gradient(#142d5380 1px,transparent 1px),linear-gradient(90deg,#142d5380 1px,transparent 1px);background-size:10% 10%}
.jt-classic .szp-flat{width:calc(150 * var(--u));background-color:#ffcb45}.jt-classic .szp-rod{width:calc(22 * var(--u));background-size:100% 10%;background-color:#5e95ff}
.jt-classic .szp-unit{width:calc(21 * var(--u));height:calc(21 * var(--u));background:#f76b61}
.jt-classic [data-kind=dinheiro]>div,.jt-classic [data-kind=baseDez]>div,.jt-classic [data-kind=quadroDez]>div{max-width:100%}
.jt-classic .szp-note,.jt-classic .szp-coin{border:3px solid #142d53;color:#142d53;box-shadow:inset 0 0 0 5px #fff6,inset 0 0 0 7px #142d5380;font-size:22px}
.jt-classic .szp-note{width:134px;height:72px;transform:rotate(-4deg)}
.jt-classic .szp-coin{width:82px;height:82px;background:#ffcb45;font-size:19px}
.jt-classic .szp-clock{border:4px solid;box-shadow:0 0 0 9px #f76b61,0 0 0 13px #142d53;margin:15px}
.jt-classic .szp-clock b,.jt-classic .szp-plane b{position:absolute;transform:translate(-50%,-50%);font-size:18px}
.jt-classic .szp-hand{background:#5b51ea;height:23%!important}.jt-classic .szp-hand:nth-child(2){background:#ed645b;height:32%!important}
.jt-classic .szp-clock:after,.jt-classic .szp-wheel:after{content:'';position:absolute;width:9%;aspect-ratio:1;background:#142d53;border-radius:50%;left:45%;top:45%}
.jt-classic .szp-bar{border:4px solid;background:#61371d;height:calc(92 * var(--u));padding:5px}
.jt-classic .szp-bar i{border:2px solid;border-radius:8px;box-shadow:inset 0 0 0 3px #34180544}
.jt-classic .szp-bar .on{background:#cc8846;box-shadow:inset 0 0 0 8px #edb46e,inset 0 0 0 11px #f9d297}
.jt-classic .szp-scale{width:min(100%,430px);height:176px;position:relative;justify-content:center}
.jt-classic .szp-scale:before{content:'';position:absolute;left:49%;width:2%;height:95%;background:#142d53}
.jt-classic .szp-scale:after{content:'';position:absolute;left:40%;width:20%;height:14px;bottom:0;border-radius:100% 100% 0 0;background:#50678d;border:3px solid}
.jt-classic .szp-beam{background:#142d53;position:relative}
.jt-classic .szp-pans{width:95%;max-width:none}
.jt-classic .szp-pan{background:#ffcb45;border:4px solid;min-height:34px;margin-top:74px;position:relative}
.jt-classic .szp-pan b{position:absolute;text-align:center;left:50%;transform:translateX(-50%);bottom:100%;color:white;background:#5e95ff;border:4px solid #142d53;border-radius:12px 12px 0 0;min-width:62%;padding:4px}
.jt-classic .szp-pan b.jt-missing-weight{border-style:dashed;background:white;color:#142d53}
.jt-classic .szp-pan:before{content:'';position:absolute;height:72px;width:60%;bottom:100%;border-inline:4px solid}
.jt-classic .szp-plane{background-color:#ffe9b3;background-image:linear-gradient(#b58b59 1px,transparent 1px),linear-gradient(90deg,#b58b59 1px,transparent 1px)!important;width:calc(244 * var(--u));height:calc(174 * var(--u));margin:26px;border:3px solid}
.jt-classic .szp-plane b{font-size:15px}
.jt-classic .szt-stage[data-kind=plano] .szp-plane{height:calc(100% - 60px);width:min(calc(100% - 72px),calc(235 * var(--u)));margin:19px 26px 36px 43px}
.jt-classic .szt-stage[data-kind=plano] b{font-size:15px;line-height:1;color:#142d53}

.jt-classic .szp-dot{background:#ed5d57;outline:2px solid #142d53}
.jt-classic .szp-bars{gap:14px;height:159px;border-bottom:4px solid}
.jt-classic .szp-bars div{position:relative;font-size:0;border:3px solid #142d53}
.jt-classic .szp-bars div:before{content:attr(data-value);position:absolute;bottom:104%;font-size:20px;color:#142d53;background:white;border-radius:6px;padding:0 6px}
.jt-classic [data-kind=grafico]>div{background:#fff9;border-radius:16px;padding:12px}
.jt-classic .szp-wheel{position:relative;margin:24px 0 4px;box-shadow:0 5px #142d5355}
.jt-classic .szp-wheel:before{content:'';position:absolute;top:-9%;left:39%;width:22%;height:24%;background:#142d53;clip-path:polygon(0 0,100% 0,50% 100%)}
.jt-classic .szp-cards{gap:5px;max-width:99%;width:480px;justify-content:center}
.jt-classic .szp-card{display:grid;grid-template-columns:1fr 1fr;padding:8px;position:relative;min-width:0;max-width:85px;width:100%;height:calc(130 * var(--u));margin-bottom:40px}
.jt-classic .szp-card b{position:absolute;top:105%;color:#142d53;background:white;border-radius:8px;min-width:30px;text-align:center}
.jt-classic .szp-card i{background:#fc9155;border:2px solid #142d53;border-radius:50%;width:min(80%,22px);aspect-ratio:1;max-height:100%}
.jt-classic .szp-card span{font-size:clamp(15px,3cqw,25px);grid-column:span 2}
.jt-classic .jt-shape{width:calc(110 * var(--u));aspect-ratio:1}
.jt-classic .szt-stage :is(.szp-num,.szp-clock b,.szp-card b,.szp-pan b,.szp-coin,.szp-note){font-size:max(var(--read,15px),18px);line-height:1.1}
.jt-classic .szp-line{width:min(calc(100% - 38px),640px)}
.jt-classic .szp-num{font-size:15px}
.jt-classic .szp-plane b{white-space:nowrap}
.jt-shape svg{width:100%;height:100%}
`
