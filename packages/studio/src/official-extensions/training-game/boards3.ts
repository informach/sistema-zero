export const boards3 = String.raw`
function hand(c,b,caption,role,fn){
 click(b,caption,function(){pass(role,function(){fn();again(c);});});
}
familyBoards.pista=function(c,a,b){
 if(c.setup){
 c.target=D.custom?K.items[chosen(0,0)%8]:c.order[0];
 c.pool=mix([c.target].concat(c.order.filter(function(x){return x!==c.target;}).slice(0,L===1?1:5)));
 }
 if(!c.guess){
 c.q=L<3?'Dá uma pista. Pode apontar e imitar!':'Só você olha! Dá pistas sem falar o nome.';
 art(box(a,'panel'),c.target,180);
 var words=K.clues[c.target];
 if(L>=3||D.custom)box(b,'panel','Não vale falar: '+(D.custom?[words[chosen(1,0)%5]]:words.slice(0,L===3||L===5?1:L===4?3:5)).join(', ')+'.');
 if(L===5||L>=7)box(b,'pill',L===8?'Só duas pistas.':'Só três pistas.');
 hand(c,b,'Dei a pista',D.adult,function(){c.guess=true;});
 }else{
 c.q='Qual desses desenhos combina com a pista?';
 var choices=sheet(a,2);
 c.pool.forEach(function(x){card(choices,x,function(){if(x===c.target)done();else miss('Pedir outra pista?',function(){pass(D.child,function(){c.guess=false;again(c);});});});});
 hand(c,b,'Pedir outra pista',D.child,function(){c.guess=false;});
 }
};
function pictureGrid(parent,arr,size,fn){
 var g=sheet(parent,size);g.className+=' board square';
 arr.forEach(function(x,i){
 var tile=x===null?(fn?click(g,'+',function(){fn(i);},'tile','Lugar '+(i+1)):box(g,'tile')):card(g,K.items[x%8],fn?function(){fn(i);}:null,false,'Lugar '+(i+1)+' '+K.names[K.items[x%8]]);
 if(x>=8)tile.firstChild.className+=' tilt';
 });
}
familyBoards.igual=function(c,a,b){
 var size=L<=3?2:3;
 if(c.setup){
 c.picture=indices(size*size).map(function(){return null;});c.copy=c.picture.slice();
 mix(indices(c.picture.length)).slice(0,level([2,2,3,5,7,7,9,9])).forEach(function(i,j){c.picture[i]=random(8)+((L===6||L===8)&&j%2===0?8:0);});
 if(D.custom)c.picture=D.custom.map(function(x){return x===16?null:x;});
 c.brush=0;
 }
 if(c.compare){
 c.q='Agora olhem os dois quadros. O que ficou parecido?';
 pictureGrid(a,c.picture,size);pictureGrid(b,c.copy,size);click(b,'Continuar',advance);return;
 }
 if(!c.guess){
 c.q=(L===1?'Pode apontar. ':'')+'Conta como é, pra outra pessoa montar. Não vale mostrar!'+([5,7,8].indexOf(L)>=0?' Só cinco frases.':'');
 pictureGrid(a,c.picture,size);
 hand(c,b,'Terminei de explicar',D.adult,function(){c.guess=true;});
 }else{
 c.q='Escolhe o desenho e toca no lugar dele.';
 pictureGrid(a,c.copy,size,function(i){c.copy[i]=c.copy[i]===c.brush?null:c.brush;again(c);});
 var palette=sheet(b,4);palette.className+=' little';
 K.items.forEach(function(x,i){card(palette,x,function(){c.brush=i;again(c);},c.brush%8===i);});
 if(L===6||L===8)click(b,c.brush>=8?'Endireitar':'Virar',function(){c.brush=(c.brush+8)%16;again(c);},'soft');
 click(b,'Comparar',function(){c.compare=true;again(c);});
 }
};
function faces(p,n,fn,chosenFace){
 var row=box(p,'row');
 indices(n).forEach(function(i){
 var j=n===2?i*4:n===3?i*2:i;
 var btn=card(row,'face'+j,fn?function(){fn(i);}:null,chosenFace===i,K.names['face'+j]);
 btn.style.cssText='width:46px;height:48px;padding:1px;opacity:'+(fn||i===chosenFace?'1':'0.4');
 });
}
familyBoards.quanto=function(c,a,b){
 var count=D.age<5?2:D.answer===0?3:5;
 c.q=D.custom?'Conta a situação em voz alta. Como você se sentiria?':K.situations[c.index%K.situations.length];
 if(c.second!==undefined){
 var panel=box(a,'panel');box(panel,'',D.child);faces(panel,count,null,c.first);
 box(panel,'',D.adult);faces(panel,count,null,c.second);
 box(b,'panel',(c.first===c.second?'Deu igual!':'Deu diferente!')+(D.answer===2||D.age>=10?' Conta um pro outro por quê.':' Como foi pra você?'));
 click(b,'Outra situação',advance);return;
 }
 if(D.custom){var pair=box(a,'row');D.custom.forEach(function(i){art(pair,K.items[i],95);});}else art(a,K.situationArt[c.index%K.situationArt.length],155);
 faces(b,count,function(i){
 if(c.first===undefined){c.first=i;pass(D.adult,function(){again(c);});}
 else{c.second=i;again(c);}
 });
};
familyBoards.historia=function(c,a,b){
 var story=K.stories[(c.index+D.story)%3];
 c.q=story.text;
 var panel=box(a,'panel');
 art(panel,D.custom?K.items[chosen(0,0)%8]:'emotion'+((c.index+D.story)%3),119);
 if(c.exit!==undefined){
 box(panel,'',D.custom?'Conte como a história continua.':story.outcomes[c.exit]);
 if(D.age>=10)box(b,'pill','Por que essa?');
 click(b,'Escolher outra vez',function(){c.exit=undefined;c.spoken=false;again(c);},'soft');
 click(b,'Continuar',advance);return;
 }
 if(D.custom){c.q='Conta o que aconteceu. Como a história continua?';art(b,K.items[chosen(1,1)%8],95);click(b,'Já contei',advance);return;}
 if(D.answer===0)box(panel,'',story.feeling);
 if(D.answer===2&&!c.spoken){
 box(panel,'','Como se sente? Inventa uma saída e conta em voz alta.');
 click(b,'Já contei',function(){c.spoken=true;again(c);});return;
 }
 if(D.answer===2){box(b,'panel','O que acontece depois?');click(b,'Continuar',advance);return;}
 story.options.slice(0,D.answer===0?2:3).forEach(function(x,i){
 var btn=click(b,D.age<5?'':x,function(){c.exit=i;again(c);},'soft',x);
 if(D.age<=6){btn.className+=' row';art(btn,['talk','help','wait'][i],46);}
 });
 if(D.age<=6)c.q+=' '+story.options.slice(0,D.answer===0?2:3).join(' ');
};
var editPrompts={
 lista:['Escolhe o que vai dentro.','Confere a lista e fecha.'],
 rota:['Toca nas luzes pra inventar a rota.','Vamos repetir essa rota?'],
 mudou:['Escolhe os lugares que vão mudar.','Vai sumir, trocar de cor ou virar?'],
 todos:['Qual vale procurar?','Qual vai aparecer junto?'],
 aviao:['Qual vale tocar?','E qual confunde?'],
 contrario:['Pra que lado ele vai?','Quem vai pro outro lado?'],
 pousa:['Onde fica o alvo?','Qual é o tamanho?'],
 torre:['Escolhe os blocos.','Quantos vão formar a torre?'],
 caminho:['Aonde chegar?','O que vai atrapalhar?'],
 ordem:['Escolhe como começa.','E depois?'],
 regra:['Qual é a regra?','Quando vai mudar?'],
 fechou:['Quando o caminho fecha?','O que vai fechar o caminho?'],
 pista:['Escolhe um desenho.','Qual palavra não vale?'],
 igual:['Escolhe os desenhos.','Monta o quadro.'],
 secreta:['Escolhe a regra secreta.','Escolhe a primeira peça.'],
 agora:['Escolhe o começo da fila.','Qual vem depois?'],
 historia:['Escolhe quem entra na história.','Escolhe o que acontece e conta em voz alta.'],
 quanto:['Escolhe uma situação.','Conta em voz alta como foi.']
};
function familyEdit(c,a,b){
 var step=c.editStep||0;
 c.q=editPrompts[G][Math.min(1,step)];
 var ids=K.items,tags=null,selected=c.pick;
 if(G==='igual'){
 if(!c.picture){c.picture=indices(L<=3?4:9).map(function(){return null;});c.brush=0;}
 pictureGrid(a,c.picture,L<=3?2:3,function(i){c.picture[i]=c.picture[i]===c.brush?null:c.brush;c.editStep=1;again(c);});
 var palette=sheet(b,4);palette.className+=' little';
 ids.forEach(function(x,i){card(palette,x,function(){c.brush=i;again(c);},i===c.brush);});
 selected=c.picture.map(function(x){return x===null?16:x;});
 }else{
 if(G==='mudou'&&step===2)step=1;
 if(G==='rota')tags=['Amarela','Verde','Vermelha','Azul'];
 if(G==='contrario'&&!step)tags=['Esquerda','Direita'];
 if(G==='mudou'&&step)tags=['Sumir','Mudar a cor','Virar'];
 if(G==='regra'||G==='secreta'&&!step)tags=step?['No começo','No meio','No fim']:['Cor','Tamanho','Tipo'];
 if(G==='pousa')tags=step?['Pequeno','Médio','Grande']:['Aqui','No meio','Lá longe'];
 if(G==='torre'&&step)tags=['2','3','4','5'];
 if(G==='fechou'&&!step)tags=['No primeiro passo','No segundo','No terceiro'];
 if(G==='pista'&&step)tags=K.clues[K.items[c.pick[0]]];
 if(G==='ordem')tags=K.alternate.slice(0,8);
 if(G==='todos')tags=['Pintinhas','Listras','Cor lisa','Estrelas'];
 if(G==='caminho'&&!step)tags=['Esquerda','Direita'];
 var choices=tags||ids;
 var row=sheet(a,choices.length<=6?2:4);
 var many=G==='lista'||G==='rota'||G==='mudou'&&!step;
 if(G==='lista'||G==='rota')c.editStep=c.pick.length?1:0;
 choices.forEach(function(x,i){
 function pick(){
 if(many){var j=c.pick.indexOf(i);if(j>=0&&G!=='rota')c.pick.splice(j,1);else if(c.pick.length<8)c.pick.push(i);c.editStep=c.pick.length?1:0;}
 else if(step&&G==='mudou'){c.variant=i;c.editStep=2;}
 else{c.pick[step]=i;c.editStep=1;}
 again(c);
 }
 var btn=tags?click(row,x,pick,'soft'):card(row,x,pick,many?c.pick.indexOf(i)>=0:c.pick[step]===i);
 if(G==='todos')art(btn,'find'+i,52);
 if(tags&&c.pick[step]===i)btn.className+=' hot';
 if(step&&['aviao','agora','ordem','todos'].indexOf(G)>=0&&i===c.pick[0])btn.disabled=true;
 });
 if(G==='ordem'&&c.pick.length)box(b,'panel',K.alternate[c.pick[0]]);
 if(G==='rota')box(b,'panel',c.pick.map(function(i){return tags[i];}).join(' · '));
 }
 if(c.pick.length)click(b,'Começar de novo',function(){c.pick=[];c.variant=undefined;c.editStep=0;again(c);},'soft');
 click(b,'Pronto!',function(){
 var values=selected.slice();
 if(G==='pousa')values[0]=[2,5,8][values[0]];
 if(G==='torre')values[1]+=2;
 if(G==='ordem')values.sort(function(a,b){return a-b;});
 if(G==='mudou')values=values.map(function(x){return x%(L<3?6:8);}).filter(function(v,i,arr){return arr.indexOf(v)===i;}).concat(20+c.variant);
 emit('mudou',values);D.custom=values;authoring=false;seed=D.seed;S.round=0;pass(D.adult,nextRound);
 }).disabled=G==='igual'?!c.picture.some(function(x){return x!==null;}):G==='mudou'?c.variant===undefined||!c.pick.length:!c.pick.length||G!=='lista'&&G!=='rota'&&c.pick.length<2;
}
`
