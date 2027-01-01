export const familyruntime = String.raw`
  // Visual Família. Usa a partida, o relógio pausável, o som e a voz de SZTreino.
  var D, K, L, G, emit, authoring, notice, seed;
  var familyBoards=Object.create(null);
  function random(n){ seed=(Math.imul(1664525,seed)+1013904223)>>>0; return Math.floor(n*seed/4294967296); }
  function indices(n){var out=[];for(var i=0;i<n;i++)out.push(i);return out;}
  function mix(a){a=a.slice();for(var i=a.length-1;i;i--){var j=random(i+1),v=a[i];a[i]=a[j];a[j]=v;}return a;}
  function limit(x,min,max){return Math.max(min,Math.min(max,x));}
  function box(parent,cls,text,tag){var b=el(tag||'div',cls||'',text);parent.appendChild(b);return b;}
  function click(parent,label,fn,cls,alt){
    var b=box(parent,cls||'play',label,'button'); b.type='button'; if(alt)b.setAttribute('aria-label',alt);
    b.onclick=function(){if(!S.paused&&!D.preview&&S.root.contains(b))fn(b);};return b;
  }
  function art(parent,id,w,alt){
    var img=box(parent,'art',null,'img');img.alt=alt||K.names[id]||'';img.width=w||72;
    img.src=K.images[id]||K.images[K.hero];return img;
  }
  function sheet(parent,n){var x=box(parent,'sheet');x.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';return x;}
  function card(parent,id,fn,selected,label){
    var cls='tile'+(selected?' chosen':'');
    var b=fn?click(parent,'',fn,cls,label||K.names[id]||'Escolher'):box(parent,cls);
    art(b,id,90,fn?'':label);if(fn)b.setAttribute('aria-pressed',String(!!selected));return b;
  }
  function say(q){if(!D.preview&&D.age<=6&&S.caption!==q)speak(q);}
  function pass(name,fn){
    clearTimers();if(window.speechSynthesis)window.speechSynthesis.cancel();
    var c=S.current;c.pass={name:name,go:fn};c.feedback='';familyRender();
  }
  function message(t){var c=S.current;c.feedback=t;familyRender();if(!D.preview)speak(t);}
  function miss(t,hint){
    S.tries++;beep(false);S.current.hint=hint;message(t);
  }
  function advance(){
    clearTimers();S.tries=0;
    if(S.round>=S.rules.total){S.finished=true;S.current=null;familyEnd();return;}
    if(D.pair)pass(D.child,nextRound);else nextRound();
  }
  function done(t){
    var c=S.current;if(c.done)return;
    c.done=true;clearTimers();beep(true);c.feedback=t||'Conseguiu!';familyRender();say(c.feedback);
    if(!t)later(advance,950);
  }
  function familyEnd(){
    var root=S.root;root.textContent='';var end=box(root,'screen');
    if(D.age<13)art(end,K.host,100);box(end,'','Acabou! Devolve o aparelho pra quem te passou.','h2');
    click(end,'Devolver',function(){emit('acabou');}).focus();
    say('Acabou! Devolve o aparelho pra quem te passou.');
  }
  function familyRound(c){
    c.index=S.round-1;c.offset=(D.seed+c.index)%8;c.order=indices(8).map(function(i){return K.items[(i+c.offset)%8];});
    c.order=[c.order[0]].concat(mix(c.order.slice(1)));
    c.pick=[];c.setup=true;c.q=D.question;c.feedback='';c.hint='';
    emit('rodada',S.round);
    familyRender();c.setup=false;
  }
  function familyRender(){
    var root=S.root,c=S.current;if(!c)return;
    var active=document.activeElement,focus=root.contains(active)?active.getAttribute('aria-label')||active.textContent:null;
    root.textContent='';root.className='home';root.style.backgroundImage='url("'+K.scene+'")';
    if(c.pass){
      var gate=box(root,'screen');var prompt='Agora é a vez de '+c.pass.name+'.';box(gate,'',prompt,'h2');
      click(gate,'Já tá comigo',function(){var go=c.pass.go;c.pass=null;go();}).focus();say(prompt);return;
    }
    var top=box(root,'top');if(D.age<=4&&S.round===1)box(top,'pill','Joguem juntos!');box(top,'pill','Rodada '+S.round+' de '+S.rules.total);
    var dots=box(top,'pill dots');indices(S.rules.total).forEach(function(i){box(dots,i<S.round?'lit':'','', 'i');});
    var head=box(root,'question');
    if(D.age<13)art(head,G==='historia'&&!D.custom?'emotion'+((c.index+D.story)%3):K.host,46);
    var text=box(head,'','');text.setAttribute('aria-live','polite');
    var body=box(root,'body'),stage=box(body,'stage'),controls=box(body,'controls');
    if(authoring)familyEdit(c,stage,controls);else familyBoards[G](c,stage,controls);
    if(c.pass||c!==S.current||!root.contains(body))return;
    text.textContent=c.feedback||c.q;
    if(window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==='function'){
      var hear=click(top,'',function(){speak(text.textContent);},'hear','Ouvir');
      hear.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6m3-9q6 6 0 12"/></svg>';
    }
    if(c.done){
      stage.setAttribute('inert','');controls.textContent='';
      if(c.feedback!=='Conseguiu!')click(controls,S.round===S.rules.total?'Terminar':'Continuar',advance);
    }else if(S.tries>=3&&c.hint)click(controls,'Quer uma pista?',function(){S.tries=0;if(typeof c.hint==='function')c.hint();else message(c.hint);},'soft');
    if(D.preview){root.setAttribute('inert','');return;}
    if(focus){
      var bs=Array.prototype.slice.call(root.querySelectorAll('button:not(:disabled)'));
      var target=bs.filter(function(b){return (b.getAttribute('aria-label')||b.textContent)===focus;})[0]||bs[0];if(target)target.focus({preventScroll:true});
    }
    say(text.textContent);
  }
  function beginFamily(def,post){
    if(D||!def||def.version!==1||!Object.prototype.hasOwnProperty.call(familyBoards,def.game)||
      !def.kit||!Array.isArray(def.kit.items)||def.kit.items.length!==8||!def.kit.images||
      !/^data:image\/svg\+xml/.test(def.kit.scene)||Object.keys(def.kit.images).some(function(k){return !/^data:image\/svg\+xml/.test(def.kit.images[k]);})||
      !Number.isInteger(def.rounds)||def.rounds<1||def.rounds>12||!Number.isInteger(def.level)||def.level<1||def.level>8||
      !Number.isInteger(def.age)||def.age<0||def.age>17||typeof def.child!=='string'||typeof def.adult!=='string')return false;
    D=def;K=D.kit;G=D.game;L=D.level;emit=post;seed=D.seed;authoring=D.mode==='edit';
    api.runProject(function(){api.jogo({familia:true,visual:function(){S.look.title=D.title;S.voice=!D.preview;S.sound=!D.preview;},rodadas:function(){S.rules.total=D.rounds;}});});
    return true;
  }
  api.familia=beginFamily;
  api.segurar=function(){if(!S.paused){S.paused=true;holdTimers();if(window.speechSynthesis)window.speechSynthesis.cancel();}};
  api.voltar=function(){if(S.paused){S.paused=false;releaseTimers();}};

`
