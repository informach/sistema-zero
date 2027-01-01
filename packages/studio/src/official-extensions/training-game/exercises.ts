/** As peças adicionais são opt-in, uma por rodada. Relógio e resposta pertencem ao motor. */
export const exerciseRuntime = String.raw`
  function exercise(kind,key,value){
    if(!S.current)return;
    var c=S.current;
    if(!c.exercise||c.exercise.kind!==kind)c.exercise={kind:kind};
    c.exercise[key]=value;
    c.answer='feito';
    c.successText='Conseguiu!';
  }
  function bounded(n,min,max){return Math.min(max,Math.max(min,Math.round(num(n,min))));}
  function words(text){return String(text).split(',').map(function(x){return x.trim().slice(0,42);}).filter(Boolean).slice(0,8);}
  api.lembrarLista=function(items){exercise('remember','list',words(items));};
  api.esconderDepois=function(n){exercise('remember','seconds',bounded(n,1,30));};
  api.ordemDaLista=function(order){exercise('remember','reverse',order==='inversa');};
  api.espalhar=function(item){exercise('find','yes',String(item));};
  api.parecido=function(item){exercise('find','no',String(item));};
  api.quantosAchar=function(n){exercise('find','count',bounded(n,1,8));};
  api.valeTocar=function(item){exercise('tap','yes',String(item));};
  api.deixarPassar=function(item){exercise('tap','no',String(item));};
  api.ritmoDoToque=function(n){exercise('tap','seconds',bounded(n,1,12));};
  api.alvoDoSalto=function(n){exercise('jump','goal',bounded(n,1,10));};
  api.forcaDoSalto=function(n){exercise('jump','power',bounded(n,1,10));};
  api.margemDoSalto=function(n){exercise('jump','radius',bounded(n,0,9));};
  api.segredoDaDupla=function(item){exercise('pair','secret',String(item));};
  api.opcoesDaDupla=function(items){exercise('pair','other',words(items));};
  api.passarAparelho=function(name){exercise('pair','partner',String(name));};
  MECH.exercise=function(root,c,respond,el){
    var e=c.exercise, row=el('div','szm-row');
    var r=layout(c,'practice'),m=r.m,v=S.view,host=v.host,kind=e.kind,jump=kind==='jump';
    root.dataset.task=kind;
    host.classList.add('jt-personal');
    host.textContent='';mascot(host,c.done?'festa':c.feedback?'duvida':'normal');
    place(host,r,m?jump?7:244:18,m?jump?272:76:jump?203:237,m?133:jump?181:260,m?171:jump?252:373);
    if(!c.feedback&&!c.question)v.message.textContent={remember:'Lembre a ordem dos desenhos.',find:'Procure '+(e.yes||'Sol')+'.',tap:'Só toque quando passar '+(e.yes||'Sol')+'.',jump:'Ajuste a força do salto.',pair:'Dê uma pista sem falar o nome.'}[kind];
    if(!c.feedback&&kind==='pair'&&e.step)v.message.textContent=e.step===1?'Passe o aparelho.':'Qual é o segredo?';
    bubble(r,m?10:jump?113:176,m?78:82,m?227:604,m?166:46,!m);
    place(row,r,jump?16:m?12:298,jump?452:m?263:208,jump?r.w-32:m?366:681,jump?250:m?448:457);
    // Fica a divisão que deixa o desenho maior com cada palavra inteira no cartão.
    function grid(texts,head,share){
      var n=texts.length,mark=kind==='find'?1.7:0,longest=0,best=-1,cols=1,set=row.style;
      var W=v.w*(m?366/390:681/1013),H=v.h*(share||(m?448/740:457/720))-(head?64:0);
      texts.join(' ').split(/\s+/).forEach(function(x){longest=Math.max(longest,x.length);});
      for(var i=1;i<=Math.min(n,m?4:6);i++){
        var lines=Math.ceil(n/i),w=(W-10*(i-1))/i,h=Math.min(w*1.15,v.h*.34,(H-10*(lines-1))/lines),room=(w-10)/.6;
        var type=Math.min(m?17:Math.max(16,W*.036),room/(longest+mark)),rows=1;
        if(type<12)type=Math.max(9,Math.min(12,room/longest));
        texts.forEach(function(x){rows=Math.max(rows,Math.ceil(x.length*type/room));});
        var art=Math.max(0,Math.min(w-10,h-14-rows*type*1.15))*Math.min(1,type/(m?13:18));
        if(art>best){best=art;cols=i;set.setProperty('--high',h+'px');set.setProperty('--type',type+'px');}
      }
      row.classList.add('jt-cards');row.dataset.rest=n%cols;
      set.setProperty('--tracks',cols*2);set.setProperty('--from',cols-n%cols+1);
    }
    root.appendChild(row);
    function figure(parent,text){
      var d=pieceName(text);
      if(d.id||d.project)token(parent,d);
    }
    function show(text){row.appendChild(el('span','szt-pill',text));}
    function tap(label,fn){
      var b=el('button','szt-btn',label);b.type='button';b.disabled=!!c.done;
      b.onclick=function(){if(!c.done&&!S.paused&&c===S.current&&root.contains(b))fn();};
      if(e.kind==='find'||e.kind==='remember'||e.kind==='pair'&&e.step===2)figure(b,label.replace(/^✓ /,''));
      row.appendChild(b);return b;
    }
    function schedule(fn,time){
      later(function(){if(c===S.current&&!c.done){fn();render();}},time);
    }
    function ok(){respond('feito');}
    function retry(text){c.missText=text;respond('tentar');}
    if(c.done&&!jump){if(e.list)show(e.list.join(' · '));return;}
    var yes=e.yes||'Sol',no=e.no||'Lua';
    if(yes===no)no='Outra coisa';
    if(e.kind==='remember'){
      if(!e.list||!e.list.length)e.list=['Sol','Lua','Mar'];
      if(!e.pool){
        e.pool=shuffle(e.list.slice());e.pick=[];
        e.target=e.reverse?e.list.slice().reverse():e.list.slice();
        schedule(function(){e.hidden=true;},(e.seconds||5)*1000);
      }
      grid(e.list,e.hidden,e.hidden?0:.32);
      if(!e.hidden){
        row.classList.add('jt-memo');
        row.style.setProperty('--delay',Math.max(.1,(e.seconds||5)-.45)+'s');
        e.list.forEach(function(x){show(x);figure(row.lastChild,x);});
        var bin=layer(root,'jt-store'),type=(V.LUGAR[readyId(S.look.scene)]||[])[1]||'papelao';
        place(bin,r,m?75:453,m?511:443,m?240:350,m?169:224);
        var target=bin.getBoundingClientRect();
        eachIn(row,function(item){
          var source=item.getBoundingClientRect();
          item.style.setProperty('--drop-x',(target.left+target.width/2-source.left-source.width/2)+'px');
          item.style.setProperty('--drop-y',(target.top+target.height*.56-source.top-source.height/2)+'px');
        });
        bin.innerHTML=svgBox(358,190,V.em(29,4,1,V.CAIXA[type](300,150,'','',{})));
        return;
      }
      row.classList.add('jt-picked');
      show((e.reverse?'De trás pra frente. ':'Na mesma ordem. ')+e.pick.join(' · '));
      e.pool.forEach(function(x){tap(x,function(){
        if(x!==e.target[e.pick.length]){e.pool=null;e.hidden=false;retry('Confira a sequência outra vez.');return;}
        e.pick.push(x);if(e.pick.length===e.target.length)ok();else render();
      });});
    }else if(e.kind==='find'){
      if(!e.pool){
        e.found=[];e.pool=[];
        for(var i=0;i<(e.count||3);i++)e.pool.push(yes,no);
        shuffle(e.pool);
      }
      grid(e.pool,true);row.classList.add('jt-picked');
      show(e.found.length+' de '+e.pool.length/2);row.lastChild.setAttribute('role','status');
      e.pool.forEach(function(x,i){
        var marked=e.found.indexOf(i)!==-1;
        tap(marked?'✓ '+x:x,function(){
          if(x!==yes){retry('Procure '+yes+'.');return;}
          e.found.push(i);if(e.found.length*2===e.pool.length)ok();else render();
        }).disabled=marked;
      });
    }else if(e.kind==='tap'){
      if(e.active===undefined)e.active=S.round%2===0;
      if(!e.timer){e.timer=true;schedule(function(){e.active=!e.active;e.timer=false;},(e.seconds||2)*1000+Math.floor(Math.random()*350));}
      var current=e.active?yes:no;
      show(current);var flyer=row.lastChild;figure(flyer,current);flyer.setAttribute('role','status');
      flyer.style.animationDuration=(e.seconds||2)+'s';
      tap('Agora!',function(){if(e.active)ok();else retry('Espere passar '+yes+'.');});
    }else if(e.kind==='jump'){
      var goal=e.goal||7;
      if(!e.power)e.power=4;
      if(!e.marks)e.marks=[];
      var road=layer(row,'jt-run');
      road.setAttribute('aria-label','Alvo: '+goal+' · Marcas: '+e.marks.join(', '));
      road.setAttribute('role','img');
      for(var n=1;n<=10;n++){
        var slot=layer(road,n===goal?'jt-goal':'');slot.textContent=n;
        var hits=e.marks.filter(function(mark){return mark===n;});hits.forEach(function(_,i){var dot=el('i');dot.style.left=(i+1)*100/(hits.length+1)+'%';slot.appendChild(dot);});
      }
      if(e.marks.length){
        var to=e.marks[e.marks.length-1];
        host.style.setProperty('--land','calc('+((to-.5)*(r.w-32)/10+16-(m?74:109))+' * var(--x))');
        host.classList.add('jt-jumper');
      }else host.classList.remove('jt-jumper');
      if(c.done)return;
      var input=el('input');input.type='range';input.min='1';input.max='10';input.value=e.power;
      input.setAttribute('aria-label','Força');row.appendChild(input);
      var label=el('output','szt-pill',String(e.power));row.appendChild(label);
      input.oninput=function(){e.power=Number(input.value);label.textContent=input.value;};
      tap('Tentar',function(){
        e.marks=e.marks.slice(-7).concat(e.power);
        if(Math.abs(e.power-goal)<=(e.radius||0))ok();else retry(e.power<goal?'Faltou. Aumente a força.':'Passou. Diminua a força.');
      });
    }else{
      var secret=e.secret||'Bola';
      if(!e.step){
        show(secret);figure(row.lastChild,secret);tap('Já dei a pista',function(){e.step=1;render();});
      }else if(e.step===1){
        root.textContent='';root.appendChild(row);show('Agora é a vez de '+(e.partner||'outra pessoa')+'.');
        tap('Já tá comigo',function(){e.step=2;render();});
      }else{
        if(!e.pool)e.pool=shuffle([secret].concat(e.other||['Lua','Mar']).filter(function(x,i,a){return a.indexOf(x)===i;}));
        grid(e.pool);e.pool.forEach(function(x){tap(x,function(){if(x===secret)ok();else retry('Peça mais uma pista.');});});
      }
    }
  };
`
