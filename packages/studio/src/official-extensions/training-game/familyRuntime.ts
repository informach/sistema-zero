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
  function familyStage(){
    if(S.view)return S.view;
    var root=S.root;
    var v=S.view={back:box(root,'jt-back'),host:box(root,'family-host'),message:box(root,'question szt-msg'),play:box(root,'family-work'),party:box(root,'jt-party')};
    v.message.setAttribute('role','status');v.message.setAttribute('aria-live','polite');
    v.host.setAttribute('aria-hidden','true');v.party.setAttribute('aria-hidden','true');
    S.look.scene='pronta:'+K.scene;
    function fit(){
      repaintScene();
      root.style.setProperty('--u',Math.min(v.w/(v.w<700?390:1013),v.h/(v.w<700?740:720))+'px');
    }
    fit();if(window.ResizeObserver){v.observer=new window.ResizeObserver(fit);v.observer.observe(root);}
    return v;
  }
  function familyActor(v,face,pair){
    var key=face+(pair?'-pair':'');
    if(v.host.dataset.face===key)return;
    v.host.dataset.face=key;
    var number=K.scene==='pista'||K.scene==='campo'?'7':'';
    var fig=cast.draw(K.host,face,number),mark=face==='brava'?'raiva':face;
    if(pair)fig=V.em(-4,96,.78,fig)+V.em(205,96,.78,cast.draw(K.host==='bia'?'leo':'bia','calma'))+V.em(215,74,.9,V.MARCA.coracao());
    else if(G==='historia'&&V.MARCA[mark])fig+=V.em(150,-29,.77,V.MARCA[mark]());
    v.host.innerHTML=svgBox(pair?440:316,554,'<g transform="translate(7 93)">'+character(fig)+'</g>','xMidYMax meet');
  }
  function familyEnd(){
    var root=S.root,v=familyStage();root.className='home jt-final'+(S.calm?' calm':'');
    v.message.hidden=true;v.play.textContent='';
    if(D.age<13){v.host.hidden=false;familyActor(v,'festa',false);}
    if(!S.calm)v.party.innerHTML=svgBox(v.w,v.h,V.festa(v.w,v.h,38),'none');
    var end=box(v.play,'screen');
    box(end,'','Acabou! Devolve o aparelho pra quem te passou.','h2');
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
    var v=familyStage(),work=v.play;
    var young=D.age<13&&!authoring&&!c.pass;
    root.className='home jt-scene family-'+G+(young?' with-host':'')+(S.calm?' calm':'')+(authoring?' editing':'');
    freezeMotion();work.textContent='';v.message.hidden=!!c.pass;v.host.hidden=!young;
    v.party.innerHTML=c.done&&!S.calm?svgBox(v.w,v.h,V.festa(v.w,v.h,38),'none'):'';
    if(c.pass){
      var gate=box(work,'screen');var prompt='Agora é a vez de '+c.pass.name+'.';box(gate,'',prompt,'h2');
      click(gate,'Já tá comigo',function(){var go=c.pass.go;c.pass=null;go();}).focus();say(prompt);return;
    }
    var top=box(work,'top');if(D.age<=4&&S.round===1)box(top,'pill','Joguem juntos!');box(top,'pill','Rodada '+S.round+' de '+S.rules.total);
    top.lastChild.appendChild(roundStars(c));
    var head=v.message;
    var body=box(work,'body'),stage=box(body,'stage'),controls=box(body,'controls');
    if(authoring)familyEdit(c,stage,controls);else familyBoards[G](c,stage,controls);
    if(c.pass||c!==S.current||!root.contains(body))return;
    var said=c.feedback||c.q;var voice=c.feedback||c.exit===undefined&&c.spokenQuestion||said;
    if(head.dataset.said!==said||head.dataset.host!==String(young)){
      head.dataset.said=said;head.dataset.host=String(young);head.className='question szt-msg';
      head.textContent=displayText(said);
      if(young&&G!=='historia')tailFor(head,72,false);
    }
    if(young){
      var face=c.done?'festa':c.feedback?'duvida':G==='ordem'?'duvida':'alegre';
      var pair=false;
      if(G==='historia'&&!D.custom){
        var story=K.stories[(c.index+D.story)%3];
        if(c.exit===undefined)face=['brava','triste','medo'][(c.index+D.story)%3];
        else {
          var words=affirmed(story.outcomes[c.exit]); face=feeling(words);
          if(face==='alegre')face='calma';
          pair=/\b(ajuda|contou|contar|conversou|abracou|ajudou|amigo|amiga)\b/.test(words+' '+affirmed(story.options[c.exit]));
        }
      }
      familyActor(v,face,pair);
    }
    if(window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==='function'){
      var hear=click(top,'',function(){speak(voice);},'hear','Ouvir');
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
    say(voice);
  }
  function beginFamily(def,post){
    if(D||!def||def.version!==1||!Object.prototype.hasOwnProperty.call(familyBoards,def.game)||
      !def.kit||!Array.isArray(def.kit.items)||def.kit.items.length!==8||!def.kit.images||
      !Object.prototype.hasOwnProperty.call(V.LUGAR,def.kit.scene)||Object.keys(def.kit.images).some(function(k){return !/^data:image\/svg\+xml/.test(def.kit.images[k]);})||
      !Number.isInteger(def.rounds)||def.rounds<1||def.rounds>12||!Number.isInteger(def.level)||def.level<1||def.level>8||
      !Number.isInteger(def.age)||def.age<0||def.age>17||typeof def.child!=='string'||typeof def.adult!=='string')return false;
    D=def;K=D.kit;G=D.game;L=D.level;emit=post;seed=D.seed;authoring=D.mode==='edit';
    api.runProject(function(){api.jogo({familia:true,visual:function(){S.look.title=D.title;S.voice=!D.preview;S.sound=!D.preview;},rodadas:function(){S.rules.total=D.rounds;}});});
    return true;
  }
  api.familia=beginFamily;
  api.segurar=function(){if(!S.paused){S.paused=true;freezeMotion();holdTimers();if(window.speechSynthesis)window.speechSynthesis.cancel();}};
  api.voltar=function(){if(S.paused){S.paused=false;freezeMotion();releaseTimers();}};

`
