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
    S.root.classList.add('jt-extra');
    root.appendChild(row);
    function figure(parent,text){
      var d=pieceName(text);
      if(d.id||d.project)token(parent,d);
    }
    function show(text){row.appendChild(el('span','szt-pill',text));}
    function tap(label,fn){
      var b=el('button','szt-btn',label);b.type='button';b.disabled=!!c.done;
      b.onclick=function(){if(!c.done&&!S.paused&&c===S.current&&root.contains(b))fn();};
      if(e.kind==='find'||e.kind==='tap'||e.kind==='remember'||e.kind==='pair'&&e.step===2)figure(b,label.replace(/^✓ /,''));
      row.appendChild(b);return b;
    }
    function schedule(fn,time){
      later(function(){if(c===S.current&&!c.done){fn();render();}},time);
    }
    function ok(){respond('feito');}
    function retry(text){c.missText=text;respond('tentar');}
    if(c.done){if(e.list)show(e.list.join(' · '));return;}
    var yes=e.yes||'Sol',no=e.no||'Lua';
    if(yes===no)no='Outra coisa';
    if(e.kind==='remember'){
      if(!e.list||!e.list.length)e.list=['Sol','Lua','Mar'];
      if(!e.pool){
        e.pool=shuffle(e.list.slice());e.pick=[];
        e.target=e.reverse?e.list.slice().reverse():e.list.slice();
        schedule(function(){e.hidden=true;},(e.seconds||5)*1000);
      }
      if(!e.hidden){e.list.forEach(function(x){show(x);figure(row.lastChild,x);});return;}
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
      show('Procure '+yes);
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
      show('Só vale '+yes);
      tap(e.active?yes:no,function(){if(e.active)ok();else retry('Espere passar '+yes+'.');});
    }else if(e.kind==='jump'){
      var goal=e.goal||7;
      if(!e.power)e.power=4;
      if(!e.marks)e.marks=[];
      show('Alvo: '+goal+' · Marcas: '+e.marks.join(', '));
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
        e.pool.forEach(function(x){tap(x,function(){if(x===secret)ok();else retry('Peça mais uma pista.');});});
      }
    }
  };
`
