export const boards2 = String.raw`
function arrowIcon(button,d){
 button.innerHTML='<svg width="30" height="30" aria-hidden="true" viewBox="0 0 32 32"><path transform="rotate('+(d*90)+' 16 16)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.6" d="M16 27V5M6 15 16 5 26 15"/></svg>';
}
function neighbor(c,pos,d){
 var n=pos+[-c.w,1,c.w,-1][d];
 return n<0||n>=c.w*c.h||d===1&&n%c.w===0||d===3&&pos%c.w===0?-1:n;
}
function route(c,start,end){
 var queue=[[start,[]]],seen={};seen[start]=true;
 while(queue.length){
 var step=queue.shift();
 if(step[0]===end)return step[1];
 [1,2,0,3].forEach(function(d){
 var n=neighbor(c,step[0],d);
 if(n>=0&&!seen[n]&&c.walls.indexOf(n)<0){queue.push([n,step[1].concat(d)]);seen[n]=true;}
 });
 }
 return null;
}
function plan(c){
 if(c.via>=0)return route(c,c.start,c.via).concat(route(c,c.via,c.end));
 return route(c,c.start,c.end);
}
function gridSetup(c){
 var change=G==='fechou';
 c.w=level([2,2,3,5,5,6,6,6]);c.h=level([2,2,3,4,5,5,5,5]);
 if(change){c.w=Math.max(4,c.w);c.h=Math.max(3,c.h);}
 c.start=c.pos=c.index%2?c.w-1:0;
 c.end=c.w*c.h-1-c.start;
 if(D.custom&&!change)c.end=c.w*(c.h-1)+(chosen(0,1)?c.w-1:0);
 c.via=!change&&L===8?(c.start?0:c.w-1):-1;
 c.walls=[];c.seen=[];c.edit=-1;c.run=false;c.remaining=change?(L<=4?1:3):0;
 if(!change){
 var n=D.custom?1:level([0,0,1,3,4,6,4,5]);
 var cells=mix(indices(c.w*c.h));if(D.custom)cells.unshift(chosen(1,1)%(c.w*c.h));
 cells.forEach(function(i){
 if(c.walls.length>=n||[c.start,c.end,c.via].indexOf(i)!==-1||c.walls.indexOf(i)!==-1)return;
 c.walls.push(i);if(!route(c,c.start,c.end)||c.via>=0&&(!route(c,c.start,c.via)||!route(c,c.via,c.end))||!D.custom&&L===4&&plan(c).length!==7)c.walls.pop();
 });
 }
 if(!D.custom&&(L===1||L===3)&&!change)c.pick.push(plan(c)[0]);
}
familyBoards.caminho=familyBoards.fechou=function(c,a,b){
 if(c.setup)gridSetup(c);
 var closing=G==='fechou';
 var words=['cima','direita','baixo','esquerda'];
 var path=plan(c),max=L>=(closing?6:5)?path.length:Math.min(24,path.length+3);
 var compress=!closing&&L>=7;
 var groups=0;path.forEach(function(d,i){if(i===0||path[i-1]!==d)groups++;});
 var budget=compress&&groups<path.length?path.length-1:max;
 c.q=closing?(L===3&&c.remaining?'O caminho vai fechar. Depois continua de onde parou.':'Leva até o destino. Se fechar, procura outro caminho.'):'Monta o caminho todo. Só depois ele sai!';
 if(c.via>=0)c.q='Passa primeiro pela bandeira. Depois vai pro destino.';
 if(compress)c.q+=' Usa ×2 pra repetir.';
 var grid=sheet(a,c.w);grid.className+=' board';
 grid.style.setProperty('--cols',c.w);grid.style.setProperty('--rows',c.h);
 grid.setAttribute('role','img');grid.setAttribute('aria-label',K.names[K.hero]+', linha '+(1+Math.floor(c.pos/c.w))+' coluna '+(c.pos%c.w+1));
 var custom=D.custom?K.items[chosen(1,0)%8]:null,hazard=custom||K.hazard;
 var block=hazard||K.obstacle;
 var soft=/^(agua|chuva|vento|nuvem|tempestade)$/.test(block);
 indices(c.w*c.h).forEach(function(n){
 var cell=box(grid,'path-stone'+(c.seen.indexOf(n)!==-1?' trail':''));
 if(n===c.pos){
 art(cell,K.hero,108);
 if(c.crash){cell.className+=' bump';if(!soft||c.edge)box(cell,'impact','TUM!');}
 }
 else if(n===c.end)art(cell,K.goal,108);
 else if(n===c.via){
 cell.setAttribute('role','img');cell.setAttribute('aria-label','Bandeira');
 cell.innerHTML=svgBox(108,100,V.traco(V.E(43,89,32,7,'#ffc743')+V.R(26,10,7,79,3,'#fff')+V.P('M33 15Q49 5 65 14T97 12L97 55Q82 63 66 55T33 56Z','#ff584f')+V.C(29,9,6,'#ffd145')+V.estrela(64,34,14,'#fff'),4));
 }
 else if(c.walls.indexOf(n)>=0){
 if(hazard)art(cell,hazard,94);
 else cell.innerHTML=svgBox(125,115,V.OBSTACULO[block]);
 }else if(closing&&L<=2&&n===neighbor(c,c.start,path[0]))cell.className+=' hot';
 });
 var arrows=['↑','→','↓','←'];
 var editor={program:c.pick.map(function(d){return arrows[d];}),cursor:c.edit<0?c.pick.length:c.edit,hitIndex:c.hit,running:c.run,done:c.done};
 function refresh(){
 clearTimers();
 c.crash=false;c.pos=c.start;
 c.edit=editor.cursor;c.hit=editor.hitIndex;
 c.pick=editor.program.map(function(x){return arrows.indexOf(x);});
 again(c);
 }
 var queue=routeStrip(b,editor,refresh);
 queue.classList.add('program');
 if(!c.pick.length)queue.firstChild.textContent='Escolhe as setas';
 function slots(){return c.pick.length-(c.repeat||[]).length;}
 if(max===path.length)box(queue,'',slots()+'/'+budget);
 function put(d,twice){
 var i=editor.cursor;
 if(i>=max)return message('Toca no passo que quer mudar.');
 c.repeat=(c.repeat||[]).filter(function(n){return n!==i&&n!==i+1;});
 if(twice)c.repeat.push(i);
 editRoute(editor,'write',arrows[d],refresh);
 }
 var buttons=box(b,'row directions');
 [0,2,3,1].forEach(function(d){var btn=click(buttons,'',function(){put(d,false);},'action',words[d]);btn.disabled=c.run;arrowIcon(btn,d);});
 if(compress)click(buttons,'×2',function(){put(c.pick[editor.cursor-1],true);},'action','Repetir último passo').disabled=c.run||!editor.cursor;
 var actions=box(b,'row route-actions');
 click(actions,'Recomeçar',function(){
 clearTimers();c.run=false;c.seen=[];c.repeat=[];editor.cursor=0;editor.hitIndex=null;editor.program=[];refresh();
 },'soft');
 click(actions,'Apagar',function(){
 var i=Math.min(editor.cursor,c.pick.length-1);
 c.repeat=(c.repeat||[]).filter(function(n){return n!==i&&n!==i+1;}).map(function(n){return n>i?n-1:n;});
 editRoute(editor,'erase',null,refresh);
 },'soft').disabled=c.run||!c.pick.length;
 function stop(i,t){
 c.run=false;c.edit=i<0?c.pick.length:i;c.hit=i<0?null:i;c.passed=false;c.crash=i>=0;
 miss(t,function(){message('Tenta começar assim: '+path.slice(0,Math.min(path.length,Math.max(2,i+1))).map(function(x){return words[x];}).join(' '));});
 delay(c,function(){c.pos=c.start;c.crash=false;familyRender();},1100);
 }
 function walk(i){
 if(i===c.pick.length)return stop(-1,'Ainda falta um pedaço. Completa o caminho.');
 var n=neighbor(c,c.pos,c.pick[i]);
 if(n<0||c.walls.indexOf(n)!==-1){
 c.edge=n<0;
 var msg=c.edge?'chegou à beira':custom?'parou ao encontrar '+K.names[custom]:V.NO_CAMINHO[block][1];
 var who=K.names[K.hero];if(!soft||c.edge)soundCue(155,75,.09);
 return stop(i,who.charAt(0).toUpperCase()+who.slice(1)+' '+msg+'. Troca a seta marcada.');
 }
 if(closing&&c.remaining&&i>=chosen(0,1)%3+1&&n!==c.end&&n!==c.pos){
 c.walls.push(n);
 if(route(c,c.pos,c.end)){
 c.remaining--;c.start=c.pos;c.run=false;c.pick=[];c.edit=-1;
 if(L>=7&&c.remaining===0){var goal=c.end===c.w*c.h-1?c.end-c.w+1:c.w*c.h-1;if(goal!==c.pos&&c.walls.indexOf(goal)<0&&route(c,c.pos,goal))c.end=goal;}
 return message('Fechou aqui! Continua de onde parou.');
 }
 c.walls.pop();
 }
 c.pos=n;if(n===c.via)c.passed=true;
 c.seen.push(n);soundCue(420,270,.07);
 if(n===c.end&&(!compress||c.via<0||c.passed))return done('Chegou!');
 again(c);delay(c,function(){walk(i+1);},460);
 }
 click(actions,'Andar',function(){
 if(slots()>budget)return message('Repete uma seta com ×2 pra caber.');
 clearTimers();c.run=true;c.edit=-1;c.hit=null;c.crash=false;c.pos=c.start;c.seen=[];walk(0);
 }).disabled=!c.pick.length||c.run;
};
familyBoards.ordem=function(c,a,b){
 if(c.setup){
 var n=D.custom?D.custom.length:level([2,2,3,4,6,6,7,8]);
 c.target=indices(n);c.pool=mix(c.target.concat(D.custom?[]:L>=6?[8,9]:L===5?[8]:[]));
 if(!D.custom&&(L===1||L===3))c.pick=[0];
 }
 var steps=D.custom?D.custom.map(function(i){return K.alternate[i];}):K.steps;
 function photo(i){return K.stepArt[chosen(i,i)];}
 c.q='O que vem primeiro? Escolhe as partes na ordem.';
 var tray=sheet(a,Math.min(c.target.length,4));tray.className+=' slots'+(c.target.length>4?' packed':'');
 c.target.forEach(function(i){
 var x=c.pick[i],filled=x!==undefined;
 var slot=filled?click(tray,'',function(){c.pick.splice(i);again(c);},'slot full','Tirar '+steps[x]):box(tray,'slot'+(i===c.pick.length?' next':''));
 box(slot,'ordinal',String(i+1));
 if(filled){slot.disabled=c.playing!==undefined;if(c.playing===i)slot.className+=' hot';art(slot,photo(x),56);if(c.target.length<=4)box(slot,'',steps[x]);}
 });
 if(c.playing!==undefined){art(b,photo(c.pick[c.playing]),108);box(b,'panel',steps[c.pick[c.playing]]);return;}
 var options=sheet(b,2);options.className+=' steps'+(c.pool.length>6?' dense':'');
 c.pool.forEach(function(x){
 if(c.pick.indexOf(x)>=0)return;
 var button=click(options,steps[x],function(){
 if(x!==c.pick.length)return miss('Ué, isso vem antes?',steps[c.pick.length]);
 c.pick.push(x);
 if(c.pick.length!==c.target.length)return again(c);
 c.playing=0;again(c);
 function play(){
 if(++c.playing===c.target.length){c.playing--;return done('A história ficou pronta!');}
 again(c);delay(c,play,1450);
 }
 delay(c,play,1450);
 },'tile');art(button,photo(x),78);
 });
};
familyBoards.regra=familyBoards.secreta=function(c,a,b){
 var secret=G==='secreta',mixed=L>=7||secret&&L>=5;
 if(c.setup){c.n=secret?(L>=6?7:4):L>=6?2:1;c.cursor=0;c.spoken=false;}
 var turn=c.index*c.n+c.cursor;
 var switches=D.custom&&!secret?(turn>=Math.max(1,Math.floor(S.rules.total*c.n*[.2,.5,.8][chosen(1,1)]))?1:0):L<=2?0:L<5?Math.floor(c.index/4):L===7?0:Math.floor(c.index/2);
 var rule=(chosen(0,0)+(secret?L<=3?0:c.index:switches))%3;
 var x=(turn*5+D.seed+(secret?chosen(1,0):0))%8;
 var id=c.order[x],color=(turn+D.seed)%2,big=Math.floor(x/2)%2,kind=x%2;
 if(secret&&turn===0&&D.custom)id=K.items[chosen(1,0)];else if(rule===2)id=kind?K.hero:K.goal;
 var labels=[['Azul','Laranja'],['Pequeno','Grande'],[K.names[K.goal],K.names[K.hero]]][rule];
 var value=[color,big,kind][rule];
 if(mixed)value=(value+(rule===1?color:big))%2;
 if(secret&&L>=4&&!D.custom&&K.rule){
 rule=3;id=K.rule.items[turn%K.rule.items.length];value=K.rule.yes.indexOf(id)>=0?0:1;
 if(mixed&&big)value=1-value;
 }
 c.correct=value;
 var explain=rule===3?K.rule.label:'Separa por '+['cor','tamanho','tipo'][rule]+'.';
 if(mixed)explain+=rule===1?' Se for laranja, inverte.':' Se for grande, inverte.';
 c.q=secret?'Que regra será que tem aqui? Testa uma ideia.':(switches&&c.index%2===0?'A regra mudou! ':'')+explain;
 if(!secret&&L===3&&c.index===3)c.q+=' Na próxima, a regra muda.';
 if(secret&&L>=7&&!c.spoken){c.q='Fala a regra em voz alta. Depois testa.';click(b,'Já falei',function(){c.spoken=true;again(c);});}
 if(!S.bins||S.bins.rule!==rule||secret&&c.setup){
 var examples=rule===3?[K.rule.yes[0],K.rule.items.filter(function(k){return K.rule.yes.indexOf(k)<0;})[0]]:rule===2?[K.goal,K.hero]:[K.items[0],K.items[1]];
 S.bins={rule:rule,values:examples.map(function(key,i){return [{id:key,color:rule===0?i:0,big:rule===1?i:0}];})};
 }
 function painted(parent,key,tint,size){
 var img=art(parent,key,size);
 var source=K.images[(tint?'orange:':'blue:')+key];
 if(source)img.src=source;
 }
 var piece=box(a,'panel sorting'+(big?' large':''));painted(piece,id,color,big?125:67);
 if(secret&&c.last)box(a,'pill',c.last);
 var row=sheet(b,2);
 ;[0,1].forEach(function(i){
 var entry=click(row,secret?['Caixa A','Caixa B'][i]:labels[i],function(){
 if(i!==value){c.last=K.names[id]+' voltou.';return miss(secret?'Voltou! O que combina aqui?':'Olha a regra de novo.',explain);}
 c.last=K.names[id]+' foi pra caixa '+(i?'B':'A')+'.';
 S.bins.values[i].push({id:id,color:color,big:big});if(++c.cursor>=c.n)return done();again(c);
 },'soft');
 entry.className+=' bin';var title=entry.textContent;entry.textContent='';box(entry,'bin-label',title,'span');
 familyBox(entry);var samples=box(entry,'samples');
 S.bins.values[i].slice(-3).forEach(function(sample){var token=box(samples,'token');painted(token,sample.id,sample.color,sample.big?46:28);});
 entry.disabled=secret&&L>=7&&!c.spoken;
 if(L===1&&c.index===0&&i===value)painted(entry,id,color,42);
 });
};
familyBoards.agora=function(c,a,b){
 if(c.setup){
 if(D.custom)c.order=K.items;
 var unit=D.custom||level([[0,1],[0,1],[0,1],[0,1,1],[0,1,2],[0,2,1],[0,1,0,0,1,0,0,0,1],[0,2,1,3]]);
 c.line=L===7&&!D.custom?unit:indices(L===1?4:unit.length*2+1).map(function(i){return unit[i%unit.length];});
 c.hole=L===6?Math.floor(c.line.length/2):c.line.length-1;
 c.target=c.order[c.line[c.hole]%8];c.pool=mix(c.order.slice(0,D.custom?8:L<=2?2:L<5?3:4));
 }
 c.q=L===7?'A fila cresce a cada volta. Qual vem agora?':'A fila tem um segredo. Qual desenho falta?';
 var grid=sheet(a,L===8?5:Math.min(4,c.line.length));
 c.line.forEach(function(x,i){if(i===c.hole&&!c.done)box(grid,'tile','?');else card(grid,c.order[x%8],null,i===c.hole);});
 var row=sheet(b,Math.min(4,c.pool.length));c.pool.forEach(function(x){card(row,x,function(){if(x===c.target)done('Olha como ficou a fila!');else miss('Fala a fila em voz alta.',K.names[c.target]);});});
};
`
