export const boards1 = String.raw`
function level(values){return values[L-1];}
function again(c){c.feedback='';familyRender();}
function sequenceEqual(a,b){return a.length===b.length&&a.every(function(x,i){return b[i]===x;});}
function delay(c,fn,ms){if(!D.preview)later(function(){if(S.current===c&&!c.done)fn();},ms);}
function countdown(c,seconds,fn){c.left=seconds;function tick(){c.left--;if(!c.left)fn();else{familyRender();delay(c,tick,1000);}}delay(c,tick,1000);}
function gauge(c,parent,total){var bar=box(parent,'',null,'progress');bar.max=total;bar.value=c.left;bar.setAttribute('aria-label','Segundos restantes');}
function chosen(n,def){return D.custom&&D.custom[n]!==undefined?D.custom[n]:def;}
function storeCard(p,id,c,actions){var i=c.pick.indexOf(id);var b=card(p,id,actions?function(){
 if(i!==-1)c.pick.splice(i,1);else if(c.pick.length<c.target.length)c.pick.push(id);
 again(c);
}:null,i!==-1);
 if(i!==-1&&L>=6)box(b,'rank',String(i+1));return b;}
familyBoards.lista=function(c,a,b){
 var time=level([15,15,12,8,5,8,10,7]);
 function reveal(){
 clearTimers();c.show=true;c.pick=[];
 countdown(c,time,function(){c.show=false;again(c);});
 }
 if(c.setup){
 c.target=D.custom?D.custom.map(function(k){return K.items[k%8];}):c.order.slice(0,level([2,2,3,5,6,6,8,8]));
 c.pool=mix(K.items).slice();reveal();
 }
 if(c.show||c.done){
 c.q=L>=6?'Olha a ordem. Depois escolhe de trás pra frente!':'Olha bem o que vai junto!';
 var tray=sheet(a,c.target.length<=3?c.target.length:c.target.length>6?4:3);
 tray.className+=' panel bag';tray.style.setProperty('--columns',String(c.target.length<=3?c.target.length:c.target.length>6?4:3));
 c.target.forEach(function(x){var tile=card(tray,x,null,c.done||c.found&&c.found.indexOf(x)!==-1);if(c.found&&c.found.indexOf(x)===-1)tile.className+=' wrong';});
 if(!c.done){gauge(c,b,time);click(b,'Some em '+c.left+' segundos',function(){clearTimers();c.show=false;again(c);},'soft time');}
 }else{
 c.q=L>=6?'O que tinha dentro? Marca na ordem contrária.':'Fechou. O que tinha dentro?';
 art(a,L===1?c.target[0]:K.bag,126);
 var grid=sheet(b,4);c.pool.forEach(function(x){storeCard(grid,x,c,true);});
 click(b,'Pronto',function(){
 var correct=L>=6?sequenceEqual(c.pick,c.target.slice().reverse()):c.pick.length===c.target.length&&c.pick.every(function(x){return c.target.indexOf(x)!==-1;});
 if(correct)return done('Olha o que foi junto!');
 c.found=c.pick.slice();reveal();miss('Vamos ver de novo? Olha o que ficou de fora.','Fala os nomes na ordem em que aparecem.');
 });
 }
};
familyBoards.rota=function(c,a,b){
 function play(){
 clearTimers();c.pick=[];c.wait=true;c.step=-1;
 var ms=level([1450,1350,1150,900,700,600,500,480]);
 function flash(){
 c.step++;if(c.step>=c.target.length){c.wait=false;c.hot=-1;again(c);return;}
 c.hot=c.target[c.step];familyRender();
 delay(c,function(){c.hot=-1;familyRender();delay(c,flash,130);},ms);
 }
 delay(c,flash,450);
 }
 if(c.setup){
 var count=Math.min(10,level([2,2,3,4,6,7,8,8])+Math.min(2,Math.floor(c.index/2)));
 c.target=D.custom||indices(count).map(function(_,i){return i?random(4):c.offset%4;});play();
 }
 c.q=c.wait?'Olha as luzes acendendo.':L===8?'Repete de trás pra frente.':'Agora repete a rota.';
 var board=sheet(a,2);board.style.maxWidth='245px';
 var colors=['#ffc228','#37c9ad','#fc7557','#5d8efa'],labels=['Amarela','Verde','Vermelha','Azul'];
 labels.forEach(function(x,i){
 var button=click(board,x,function(){
 var next=L===8?c.target[c.target.length-c.pick.length-1]:c.target[c.pick.length];
 if(i!==next){play();return miss('Vamos ver de novo?',function(){play();again(c);});}
 c.pick.push(i);
 if(c.pick.length===c.target.length)return done('A rota acendeu inteira!');
 again(c);
 },'light'+(c.hot===i||(!c.wait&&L===1&&!c.pick.length&&c.target[0]===i)?' hot':''),x);
 button.style.backgroundColor=colors[i];button.style.width='100%';button.disabled=c.wait;
 });
 var dots=box(b,'row panel');
 c.target.forEach(function(t,i){var dot=box(dots,'','', 'i');dot.style.cssText='border-radius:50%;width:17px;height:17px;background:'+(c.done?colors[t]:i<c.pick.length?colors[c.pick[i]]:'#dce4f3');});
 if(!c.wait)click(b,'Ver de novo',function(){play();again(c);},'soft');
};
function timedSearch(c){if(L>6)countdown(c,L===7?55:38,function(){c.pick=c.target.slice();done('Aqui estão todos. Vamos olhar juntos?');});}
familyBoards.mudou=function(c,a,b){
 var size=L<3?6:L<6?9:12;
 if(c.setup){
 c.target=D.custom?D.custom.slice(0,-1).map(function(n){return n%size;}):mix(indices(size)).slice(0,level([1,1,2,3,5,5,7,7]));
 c.pieces=indices(size).map(function(i){return (D.custom?K.items:c.order)[i%8];});
 timedSearch(c);
 }
 c.q='Compare as duas cenas. '+(c.target.length===1?'Tem uma diferença.':'São '+c.target.length+' diferenças.');
 function scene(parent,right){
 var grid=sheet(parent,size===6?3:size===9?3:4);grid.className+=' little panel';
 grid.style.background='center / cover url("'+K.scene+'")';
 c.pieces.forEach(function(piece,i){
 var changed=c.target.indexOf(i)!==-1,found=c.pick.indexOf(i)!==-1;
 var item=card(grid,piece,function(){
 if(!changed)return miss('Esse tá igual nos dois.',function(){c.help=true;again(c);});
 if(!found)c.pick.push(i);
 if(c.pick.length===c.target.length)return done('Olha as diferenças que você achou!');
 again(c);
 },found,'Lugar '+(i+1)+' no desenho '+(right?'de baixo':'de cima'));
 var img=item.firstChild;
 if(changed&&right){
 var type=D.custom?D.custom[D.custom.length-1]-20:(c.index+i)%3;
 if(type===0)img.style.visibility='hidden';
 else if(type===1)img.style.filter='hue-rotate(150deg) saturate(2)';
 else img.style.transform='translate(20%,-10%) rotate(36deg) scale(.76)';
 }
 if((L===1||c.help)&&changed&&!found)item.className+=' mark';
 });
 }
 scene(a,false);scene(b,true);if(c.left)gauge(c,b,L===7?55:38);
};
familyBoards.todos=function(c,a,b){
 if(c.setup){
 var n=level([4,6,9,16,24,24,30,30]);
 c.variants=mix(indices(n).map(function(i){return (i+c.index)%4;}));c.kind=chosen(0,c.index%4)%4;
 if(D.custom)c.variants=mix(indices(n).map(function(i){return i%3?chosen(1,1):c.kind;}));
 c.target=indices(n).filter(function(i){return c.variants[i]===c.kind||!D.custom&&L===6&&c.variants[i]===(c.kind+1)%4;});
 timedSearch(c);
 }
 var patterns=['pintinhas','listras','fundo amarelo','fundo verde'];
 c.q='Toca só nos desenhos com '+patterns[c.kind]+(!D.custom&&L===6?' ou '+patterns[(c.kind+1)%4]:'')+'.';
 var grid=sheet(a,c.variants.length<7?2:c.variants.length<10?3:c.variants.length<=16?4:5);
 grid.className+=' little';
 c.variants.forEach(function(v,i){
 var marked=c.pick.indexOf(i)!==-1;
 var tile=card(grid,K.find,function(){
 if(marked)return;
 if(c.target.indexOf(i)===-1)return miss('Esse não tem '+patterns[c.kind]+'.',function(){c.help=true;again(c);});
 c.pick.push(i);
 if(c.pick.length===c.target.length){
 if(L===8&&!D.custom&&!c.changed){c.changed=true;c.kind=(c.kind+1)%4;c.pick=[];c.target=indices(c.variants.length).filter(function(k){return c.variants[k]===c.kind;});}
 else return done('Você achou todos!');
 }
 again(c);
 },marked,patterns[v]+' '+(i+1));
 if(c.help&&c.target.indexOf(i)!==-1&&!marked)tile.className+=' mark';
 var mark=box(tile,'pattern p'+v);
 mark.setAttribute('aria-hidden','true');
 });
 box(b,'pill',c.pick.length+' de '+c.target.length);
 if(c.left)gauge(c,b,L===7?55:38);
};
familyBoards.aviao=function(c,a,b){
 var period=level([6000,5200,4300,3450,2800,2450,2100,1800]);
 if(c.setup){
 var swap=L===6?c.index>=6:L>=7?Math.floor(c.index/(L===7?3:2))%2:0;
 var hero=D.custom?K.items[chosen(0,0)%8]:K.hero,other=D.custom?K.items[chosen(1,1)%8]:K.confuse;
 c.goal=swap?other:hero;c.decoy=swap?hero:other;
 var at=c.index%4;
 var valid=L===1&&c.index<3||at===0||at!==3&&random(10)<(L===3?9:L<5?6:3);
 c.value=valid?c.goal:c.decoy;
 c.ms=period+random(700);
 delay(c,function(){if(c.value!==c.goal)done();else done('Passou! Na próxima, procura '+K.names[c.goal]+'.');},c.ms);
 }
 c.q='Só toca quando passar '+K.names[c.goal]+'.';
 var lane=box(a,'track');var moving=art(lane,c.value,112);moving.style.animation='cross '+c.ms+'ms linear forwards';moving.style.left='50%';
 if(D.preview||c.done)moving.style.animation='none';
 click(b,'Agora!',function(){if(c.value===c.goal)return done();if(c.done)return;clearTimers();c.done=true;c.feedback='Esse não vale!';familyRender();speak(c.feedback);later(advance,1400);});
};
familyBoards.contrario=function(c,a,b){
 if(c.setup){
 c.side=chosen(0,c.offset%2)%2;c.same=L>=5&&c.index%(L===5?4:L===6?3:2)===1;
 c.fake=L===8&&c.index%3===1;
 c.ready=L<3;
 if(!c.ready)delay(c,function(){c.fake=false;c.ready=true;again(c);},level([0,0,1400,1100,940,825,700,640]));
 }
 var side=c.fake?1-c.side:c.side;
 c.q=(K.football?'O goleiro':K.names[K.confuse])+' vai pra '+(side?'direita':'esquerda')+'. '+(c.same?'Vai pro mesmo lado!':'Vai pro outro lado!');
 var lane=box(a,'track');var img=art(lane,K.confuse,110);img.style.left=side?'75%':'25%';img.style.transform+=' rotate('+(side?24:-24)+'deg)';
 art(a,D.custom?K.items[chosen(1,0)]:K.hero,65);
 var row=box(b,'row');['Esquerda','Direita'].forEach(function(label,i){
 var ok=i===(c.same?c.side:1-c.side);
 var btn=click(row,label,function(){if(ok)return done();miss('Olha pra onde ele vai!',function(){c.help=true;again(c);});},'action');
 btn.disabled=!c.ready;if(ok&&(c.help||L===1&&c.index===0))btn.className+=' hot';
 });
};
function slider(parent,label,value,set,min,max){
 var holder=box(parent,'panel',label+' · '+value,'label');holder.style.width='100%';
 var input=box(holder,'',null,'input');input.type='range';input.min=min;input.max=max;input.value=value;
 input.setAttribute('aria-label',label);
 input.oninput=function(){holder.firstChild.nodeValue=label+' · '+input.value;set(Number(input.value));};
}
familyBoards.pousa=function(c,a,b){
 if(c.setup){
 c.x=chosen(0,5+c.offset%5)%10+1;c.y=1+random(5);c.power=4;c.height=3;
 c.width=chosen(1,level([2,2,1,1,0,0,0,0]));c.wind=L===5?1:L===6||L===8?2:0;
 c.wind*=c.x>5?1:-1;c.marks=L===1?[2]:[];
 }
 c.q='Ajusta a força e tenta chegar no alvo.'+(c.wind?' Vento de '+Math.abs(c.wind)+' pra '+(c.wind>0?'direita.':'esquerda.'):'')+(L>=7?' Altura '+c.y+'.':'');
 var lane=box(a,'track');var goal=art(lane,K.goal,52+c.width*28);goal.style.left=(c.x*8+6)+'%';
 c.marks.forEach(function(x,i){var m=box(lane,'landing',String(i+1));m.style.left=limit(6+8*x,4,96)+'%';});
 if(c.marks.length){var plane=art(lane,K.hero,65);plane.style.left=limit(6+c.marks[c.marks.length-1]*8,5,95)+'%';plane.style.bottom='52px';}
 slider(b,'Força',c.power,function(x){c.power=x;},1,10);if(L>=7)slider(b,'Altura',c.height,function(x){c.height=x;},1,5);
 click(b,'Tentar',function(){
 var x=c.power+c.wind;c.marks.push(x);
 if(Math.abs(x-c.x)>c.width)return miss(x<c.x?'Faltou. Aumenta a força.':'Passou. Diminui a força.','Experimenta a força '+(c.x-c.wind)+'.');
 if(L>=7&&c.height!==c.y)return miss('Agora muda só a altura.','Tenta a altura '+c.y+'.');
 done('Chegou no alvo!');
 });
};
familyBoards.torre=function(c,a,b){
 if(c.setup){c.n=chosen(1,level([2,2,3,4,5,6,7,8]))||2;c.x=5;c.tilt=0;if(D.custom)c.order=K.items;}
 var weight=L>=7?1+(c.pick.length+c.offset)%3:1;
 c.q='Empilha '+c.n+' blocos.'+(L>=7?' Peso do próximo: '+weight+'.':'')+([5,8].indexOf(L)>=0?' Restam '+(c.n-c.pick.length)+'.':'');
 var stack=box(a,'stack');
 c.pick.forEach(function(x,i){var block=box(stack,'brick');block.style.left=((x-5)*8)+'%';art(block,c.order[(i+chosen(0,0))%8],40);});
 if(c.done)return;var top=box(stack,'brick'+(c.tilt?' crooked':''));top.style.left=((c.x-5)*8)+'%';top.style.width=L===1?'70%':L>=6?'35%':'48%';
 art(top,c.order[(c.pick.length+chosen(0,0))%8],39);
 slider(b,'Posição',c.x,function(x){c.x=x;top.style.left=((x-5)*8)+'%';},1,9);
 click(b,'Colocar',function(){
 var center=c.pick.length?c.pick[c.pick.length-1]:4+c.offset%3;
 if(Math.abs(center-c.x)*weight>level([3,2,2,1,1,1,1,0])){c.tilt=1;return miss('Entortou aqui. Move um pouco pra '+(center<c.x?'esquerda.':'direita.'),'Tenta a posição '+center+'.');}
 c.pick.push(c.x);c.tilt=0;
 if(c.pick.length===c.n)return done('A torre ficou em pé!');
 c.x=c.x<5?8:2;again(c);
 });
};
`
