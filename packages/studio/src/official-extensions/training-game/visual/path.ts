export const pathRuntime = String.raw`
function direction(q){
 var arrow=symbol('M4 12H20M12 4l8 8-8 8');
 if(q==='se-parede-direita')return svgBox(125,115,V.pedra(1))+direction('↓');
 return '<span style="display:flex;transform:rotate('+({'↑':-90,'↓':90,'←':180,'→':0})[q]+'deg)">'+arrow+'</span>';
}
// A marca pode estar sobre uma instrução ou no espaço livre no fim.
function editRoute(c,action,value,refresh){
 if(c.running||c.done||S.paused)return;
 var line=c.program,at=c.cursor==null?line.length:c.cursor;
 if(action==='select')c.cursor=value;
 else{
 if(action==='erase'){
 if(!line.length)return;
 at=Math.min(line.length-1,at);
 line.splice(at,1);c.cursor=at;
 }else{
 if(action==='repeat'){if(!at)return;value=line[at-1];}
 line[at]=value;c.cursor=at+1;
 }
 c.hitIndex=null;c.feedback=null;c.missText=null;
 }
 c.robotRunId=(c.robotRunId||0)+1;c.robotAt=null;c.crash=false;c.trace=[];
 refresh();
}
function routeStrip(root,c,refresh){
 var strip=layer(root,'jt-strip jt-scroll'),line=c.program;
 var at=c.cursor==null?line.length:c.cursor;
 strip.setAttribute('role','group');strip.setAttribute('aria-label','Caminho');
 if(c.hitIndex!=null)strip.appendChild(el('span','jt-hit-note','Foi aqui que ele bateu.'));
 else strip.appendChild(el('b','','Caminho'));
 var names={'↑':'para cima','↓':'para baixo','←':'para a esquerda','→':'para a direita','se-parede-direita':'se houver parede à direita, andar para baixo'};
 line.concat(c.done?[]:['']).forEach(function(q,i){
 var hit=i===c.hitIndex;
 var label=q?'Seta '+(i+1)+' de '+line.length+', '+names[q]+(hit?', foi aqui que ele bateu.':''):'Acrescentar no fim';
 var chip=sceneButton(strip,'jt-command'+(q?'':' jt-empty')+(hit?' jt-hit':c.done?' jt-ok':''),label,function(){editRoute(c,'select',i,refresh);});
 if(q)chip.innerHTML=direction(q);
 chip.disabled=!!(c.running||c.done);
 if(i===at&&!c.done){chip.setAttribute('aria-current','step');strip.scrollTop=Math.max(0,chip.offsetTop+chip.offsetHeight-strip.clientHeight+7);}
 });
 if(c.done)strip.classList.add('jt-won');
 return strip;
}
function drawPath(root,c,r,pos,isWall){
 var b=layout(c,'path'),m=b.m,crash=c.crash,win=goalReached(c),alone=readyId(S.look.host)==='robo';
 var land=V.LUGAR[readyId(S.look.scene)]||V.LUGAR.sala,obstacle=V.LUGAR[readyId(S.look.scene)]?land[2]:'pedra';
 var strip=routeStrip(root,c,render);
 var height=strip.offsetHeight/(b.y||1);
 var shrink=Math.max(0,height-(m?65:76));
 var grid=layer(root,'jt-map'),gap=m?6:8;
 var tw=Math.min(m?66:128,((m?354:alone?720:660)-(r.cols-1)*gap)/r.cols),th=Math.min(m?58:80,Math.max(92,(m?220:302)-shrink)/r.rows*.78);
 var pass=th*(m?1.31:1.275),s=Math.min(m?.52:1,tw/125,th/78);
 var x0=(b.w-r.cols*(tw+gap)+gap)/2,y0=(m?268:226)+((m?228:306)-shrink-pass*r.rows)/2;
 var cx=function(k){return x0+(k-1)*(tw+gap)+tw/2;},cy=function(l){return y0+(l-1)*pass+th/2;};
 grid.setAttribute('role','img');
 grid.setAttribute('aria-label','Labirinto de '+r.rows+' por '+r.cols+'. Robô na linha '+pos[0]+' coluna '+pos[1]+'. Tesouro na linha '+r.goal[0]+' coluna '+r.goal[1]+'.');
 function proportion(x,y,body){
 return '<g transform="translate('+x+' '+y+') scale('+b.unit/b.x+' '+b.unit/b.y+') translate('+(-x)+' '+(-y)+')">'+body+'</g>';
 }
 var tiles=V.E(b.w/2,y0+pass*r.rows-4,b.w*.4,22,'#1D0F3A','opacity=".5"'),objects='',trailMap=c.trace||[];
 for(var row=1;row<=r.rows;row++)for(var col=1;col<=r.cols;col++){
 var X=cx(col),Y=cy(row),x=X-tw/2,y=Y-th/2,u=Y+th*.27,active=pos[0]===row&&pos[1]===col;
 var on=crash&&active||trailMap.indexOf(row+','+col)!==-1,target=row===r.goal[0]&&col===r.goal[1];
 var radius=Math.min(m?14:20,th*.24);
 tiles+=V.traco(V.R(x,y+Math.min(th*.18,m?8:14),tw,th,radius,on||target?'#D98A1F':land[4])+V.R(x,y,tw,th,radius,target?'#FFE27A':on?'#FFD88A':land[3])+(target?'':V.P('M'+(x+tw*.11)+' '+(y+th*.15)+'h'+tw*.3,'none','stroke="#fff" stroke-width="4" opacity=".8"')),Math.min(4,tw*.045));
 if(on&&!active)tiles+=V.em(X,Y+8*s,s,V.E(-13,-9,9,5.5,'#8A4B26','opacity=".55"')+V.E(11,9,9,5.5,'#8A4B26','opacity=".55"'));
 if(isWall(row,col))objects+=proportion(X,u,V.em(X-62*s,u-104*s,s,V.OBSTACULO[obstacle]));
 if(target)objects+=proportion(X,u,win?V.em(X-6*s,u-118*s,s*1.1,V.bau(1)):V.em(X-66*s,u-106*s,s,V.bau(0)));
 }
 grid.innerHTML=svgBox(b.w,b.h,tiles+objects,'none');
 var ax=cx(pos[1]),ay=cy(pos[0]);
 actor(b,[b.x,b.y,height,r.rows,r.cols,pos.join(),!!crash,win,alone].join('-'),function(){
 var art=win?V.em(ax-122*s,ay-134*s,s*.98,V.robo('festa'),{an:'jv-voa'}):V.em(ax-(crash?80:58)*s,ay-120*s,crash?.95*s:.9*s,V.robo(crash?'tonto':'normal'),{an:crash?'jv-treme':'jv-boia',gira:crash?-5:0});
 art=character(art);
 if(crash){
 var side=ax>b.w*.72?-1:1;
 art+=V.em(ax+side*88*s,ay-74*s,s,V.traco(V.P('M0-52l14 26 28-16-6 30 32 4-24 20 20 24-32-2 2 32-26-20-18 26-10-30-30 10 12-28-28-14 30-12-16-28 30 6z','#FFCB45'),4.5)+'<text x="9" y="12" text-anchor="middle" font-weight="800" font-size="25" fill="#142d53">TUM!</text>');
 }
 return proportion(ax,ay,art);
 });
 if(c.running)S.view.message.style.display="none";
 else if(m)bubble(b,14,78,alone?270:276,40,true);
 else if(crash)bubble(b,alone?28:172,74,320,248);
 else if(win)bubble(b,250,74,330,250);
 else bubble(b,296,74,330,26,true);
 if(!alone){var portrait=place(layer(root,'jt-portrait'),b,m?298:22,m?78:215,m?78:100,m?90:168);mascot(portrait,win?'festa':crash?'duvida':'normal');}

 root.classList.toggle('jt-many',r.set!=='setas');
}
function pathBar(root,c,cmds){
 if(c.done){cmds.remove();return;}
 var row=root.lastChild;row.className='jt-actions';
 var erase=sceneButton(row,'szt-btn jt-erase','Apagar',function(){editRoute(c,'erase',null,render);});
 erase.textContent='Apagar';erase.disabled=!!c.running||!c.program.length;
 row.insertBefore(erase,row.firstChild.nextSibling);
 var walk=row.lastChild;walk.insertAdjacentHTML('afterbegin',symbol('M5 4Q5 2 7 3L21 11Q22 12 21 13L7 21Q5 22 5 20Z'));
 walk.disabled=!!c.running||!c.program.length;
 cmds.className='jt-dir';Array.prototype.forEach.call(cmds.children,function(btn,i){
 btn.disabled=!!c.running;
 if(i<4)btn.innerHTML=direction(['↑','↓','←','→'][i]);
 else if(i===5)btn.innerHTML=direction('se-parede-direita');
 });
}
`
export const pathCss = String.raw`
.jt-map{position:absolute;inset:0;z-index:-1}
.jt-path .szt-q{z-index:2}.jt-path .jt-play{z-index:auto;isolation:auto}
.jt-path .jt-map{z-index:0}.jt-path .jt-strip,.jt-path .jt-actions,.jt-path .jt-dir{z-index:3}
.jt-strip,.jt-actions,.jt-dir{position:absolute;display:flex;align-items:center;gap:max(5px,calc(9 * var(--u)));left:15%}
.jt-strip{width:70%;bottom:15%;background:#1d174ddd;box-shadow:inset 0 0 0 3px #21305a;color:white;border-radius:24px;min-height:9.1%;max-height:calc(3 * max(44px,48 * var(--u)) + 2 * max(5px,9 * var(--u)) + 14px);padding:7px 16px;overflow:auto;flex-wrap:wrap;font-size:max(15px,calc(18 * var(--u)))}
.jt-strip.jt-won{bottom:7%;width:max-content;max-width:94%;left:50%;transform:translateX(-50%)}
.jt-strip .jt-command{flex:none;cursor:pointer;border:0;padding:0;color:#142d53;width:max(44px,calc(48 * var(--u)));height:max(44px,calc(48 * var(--u)));border-radius:14px;display:flex;justify-content:center;align-items:center;color:#142d53;background:white}
.jt-strip .jt-command[aria-current]{box-shadow:0 0 0 3px #ffcb45}.jt-strip .jt-command.jt-empty{border:3px dashed #ffffff99;background:none}
.jt-strip .jt-command.jt-hit{background:#ffcb45;outline:4px solid #e8662f}.jt-strip .jt-command.jt-ok{background:#63d6b8}
.jt-strip .jt-command span,.jt-dir button span{width:70%;height:70%}
.jt-strip .jt-command>svg,.jt-dir button>svg{width:23px;height:23px;flex-shrink:0}
.jt-actions,.jt-dir{bottom:4%;height:10%;width:31%}.jt-actions{left:48%;width:37%;gap:10px}
.jt-actions button,.jt-dir button{display:flex;justify-content:center;align-items:center;gap:10px;height:100%;border:3px solid #142d53;border-radius:20px;box-shadow:inset 0 -7px #142d532b,0 4px #142d5344;color:white;padding:0 4px;background:#5950ef;flex:1;font:inherit;font-size:max(15px,calc(20 * var(--u)))}
.jt-actions .szt-btn:first-child{border:3px solid #142d53;box-shadow:inset 0 -7px #142d532b,0 4px #142d5344;background:white;color:#142d53}.jt-actions button:last-child{background:#21a672;flex:1.4;font-size:max(18px,calc(24 * var(--u)))}.jt-actions svg{width:25px;height:25px}
.jt-actions .jt-erase{background:#fff;color:#142d53}
.jt-actions{left:49%;width:47%}.jt-dir{width:35%;left:10%}.jt-many .jt-dir{left:3%;width:45%}
.jt-strip .jt-command svg{pointer-events:none}.jt-strip .jt-command span svg{width:100%;height:100%}
.jt-strip .jt-hit-note{color:#ffdd83;font-size:max(15px,calc(18 * var(--u)))}
@container(max-width:850px){.jt-actions button{font-size:15px;gap:3px}.jt-actions{gap:5px}.jt-actions button:last-child{font-size:16px;flex:1.1}.jt-dir{gap:4px}.jt-dir button{min-width:44px;padding:0;gap:0}.jt-many .jt-dir button{flex:1 1 44px}}
@container(max-width:355px){.jt-actions button:last-child svg{display:none}.jt-actions button:first-child{flex:1.36}}

@container(max-width:699px){
.jt-dir,.jt-actions,.jt-strip,.jt-many .jt-dir{left:3.5%;width:93%}
.jt-actions{bottom:2.5%;height:9%}.jt-dir{bottom:13.5%;height:8.5%}.jt-strip{bottom:23.6%;padding:6px 9px;gap:6px;min-height:8%;border-radius:18px}
.jt-dir button,.jt-actions button{border-radius:17px}.jt-dir button span{width:34px}
.jt-strip .jt-command{width:44px;height:44px}.jt-strip .jt-hit-note{font-size:15px}.jt-strip{max-height:156px}.jt-strip:has(.jt-hit) b{display:none}
}
`
