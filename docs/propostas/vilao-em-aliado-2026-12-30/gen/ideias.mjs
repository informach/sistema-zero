/** Página de conferência das 425 ideias, no dia com tempo e no dia corrido. node gen/ideias.mjs → out/ideias/{index.html,ideias.json} */
import { mkdirSync, writeFileSync } from 'node:fs'
import { RAIZ, miolo } from './base.mjs'; import { lePistas, leBanco, ONDE } from './banco.mjs'
const T = leBanco(), P = lePistas(), OUT = RAIZ + 'out/ideias/'
const dados = T.map((t) => ({ id: t.id, nome: t.nome, grupo: t.grupo, termos: t.termos, arte: miolo(t.id), ideias: t.ideias.map((i) => { const p = P.get(`${t.id}|${i.uso}`); return [i.uso, i.fala, i.fazer, i.hab, i.sinal, i.permite, p.olhar, p.depois, p.sinal, p.permite, p.hab] }) }))
mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + 'ideias.json', '[\n' + dados.map((d) => JSON.stringify(d)).join(',\n') + '\n]\n')
const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>As 425 ideias do curso</title>
<meta name="claude:search" content="Lista das 425 ideias do curso Transformando o vilão em aliado, por assunto. No dia com tempo, cada ideia mostra a fala e o que fazer juntos. No dia corrido, mostra a frase curta que a pessoa deixa e o que reparar depois. Dá pra procurar, filtrar por uso da tela, trocar a hora da frase e ler com ele ou com ela.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800;900&display=swap">
<style>
:root{color-scheme:light;--navy:#002a73;--blue:#0b5cd6;--claro:#eaf2ff;--linha:#cfdcf2;--ink:#10264d;--ink2:#4a5d80;--sol:#fdb002}
*{box-sizing:border-box;min-width:0}body{margin:0;background:#fff;color:var(--ink);font:500 17px/1.5 Nunito,system-ui,sans-serif;overflow-x:clip}
header{background:var(--navy);color:#fff}.dentro{max-width:1240px;margin:auto;padding-inline:clamp(16px,3vw,32px)}
header .dentro{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:end;padding-block:30px 0}h1{font-size:clamp(32px,4.6vw,50px);line-height:1.05;font-weight:900;margin:0 0 10px;text-wrap:balance}header p{margin:0 0 28px;max-width:56ch;color:#d5e3ff}
.fila{display:flex;align-items:end;gap:10px}.fila svg{width:clamp(74px,9vw,124px);height:auto;background:#fff;border-radius:18px 18px 0 0;padding:12px 12px 6px}
.barra{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid var(--linha);padding-block:12px}.barra .dentro{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
input,select,button{font:700 16px Nunito,system-ui,sans-serif;color:var(--ink);min-height:44px;border:1.5px solid var(--linha);border-radius:12px;background:#fff;padding:8px 14px}input{flex:1 1 200px}select{flex:0 1 230px}button{cursor:pointer}button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}:focus-visible{outline:3px solid var(--sol);outline-offset:2px}
.usos{display:flex;flex-wrap:wrap;gap:6px}.dia{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;flex:1 1 100%}#hora{font-weight:800}#hora[hidden]{display:none}#hora select{margin-left:6px}mark{background:#fff0b8;color:inherit;border-radius:6px;padding:0 3px}mark.d{background:#d3f2e2}#conta{color:var(--ink2);margin:20px 0 0}
main section{padding-block:26px;border-bottom:1px solid var(--linha)}h2{display:flex;align-items:center;gap:14px;font-size:27px;line-height:1.1;font-weight:900;margin:0 0 16px}h2 svg{width:58px;flex:none}h2 small{font-size:16px;font-weight:700;color:var(--ink2)}
ul{list-style:none;margin:0;padding:0;display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,350px),1fr))}li{display:grid;grid-template-rows:auto auto 1fr auto;background:var(--claro);border-radius:18px;overflow:hidden}li>div{padding:0 18px}.alto{display:flex;justify-content:space-between;gap:8px;padding-top:14px!important;font-weight:800;color:var(--blue)}.alto span{color:var(--ink2)}
h3{font-size:19px;line-height:1.3;font-weight:900;margin:4px 18px 8px}li p{margin:0 0 12px}.tela{background:var(--navy);color:#fff;padding:12px 18px!important}.tela b{display:block;color:#ffd77a;font-size:15px}.hab b{display:block}.hab{display:flow-root;padding-top:12px!important;background:#dbe8ff}.hab p{font-size:16px;margin-bottom:10px}
@media(max-width:700px){header .dentro{grid-template-columns:1fr}.fila svg{width:30%}header p{margin-bottom:12px}.barra{position:static}select{flex:1 1 100%}}
</style></head><body>
<header><div class="dentro"><div><h1>As 425 ideias pra usar a tela a favor do filho</h1><p>São 85 assuntos e cinco usos da tela em cada um. No dia com tempo, vocês fazem juntos. No dia corrido, você deixa uma frase e ele conta depois.</p></div><div class="fila" id="fila" aria-hidden="true"></div></div></header>
<div class="barra"><div class="dentro"><input id="busca" type="search" placeholder="Procurar: avião, dança, robô" aria-label="Procurar um assunto ou uma palavra"><select id="grupo" aria-label="Grupo de assuntos"></select><div class="usos" id="usos" role="group" aria-label="Uso da tela"></div><button id="ela" type="button" aria-pressed="false">Ler com “ela”</button><div class="dia"><div class="usos" id="dia" role="group" aria-label="Dia"><button type="button" data-d="1" aria-pressed="true">Dia corrido</button><button type="button" data-d="" aria-pressed="false">Dia com tempo</button></div><label id="hora">Me conta <select id="quando">${['no jantar', 'no carro', 'antes de dormir', 'quando eu acabar', 'amanhã'].map((h) => `<option>${h}</option>`).join('')}</select></label></div></div></div>
<main class="dentro"><p id="conta" role="status">Abrindo as ideias…</p><div id="lista"></div></main>
<script>{
const $=(i)=>document.getElementById(i),ONDE=${JSON.stringify(ONDE)},USOS=['Assistir','Jogar','Comunicar','Pesquisar','Criar'],NOME={Comunicar:'Conversar'}
const esc=(t)=>t.replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),liso=(t)=>t.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()
let T=[],uso='',ela=false,corrido=true
const pr=(t)=>esc((ela?t.replace(/(?<!~)\\b([Dd]?)ele\\b/g,'$1ela').replace(/(?<!~)\\bEle\\b/g,'Ela').replace(/\\bseu filho\\b/g,'sua filha').replace(/\\bSeu filho\\b/g,'Sua filha'):t).replaceAll('~',''))
const arte=(t)=>'<svg viewBox="0 0 108 88" aria-hidden="true">'+t.arte+'</svg>'
function mostra(){const q=liso($('busca').value.trim()),g=$('grupo').value,sai=[];let n=0
for(const t of T){if(g&&g!=='*'&&t.grupo!==g)continue
const doTema=q&&liso(t.nome+' '+t.termos).includes(q),l=t.ideias.filter((i)=>(!uso||i[0]===uso)&&(!q||doTema||liso((corrido?i.slice(6):i.slice(1,6)).join(' ')).includes(q)));if(!l.length)continue;n+=l.length
sai.push('<section><h2>'+arte(t)+'<span>'+esc(t.nome)+' <small>'+l.length+(l.length>1?' ideias':' ideia')+'</small></span></h2><ul>'+l.map((i)=>{const hab=corrido?i[10]:i[3];return '<li><div class="alto">'+(NOME[i[0]]||i[0])+'</div><h3>“'+(corrido?'<mark>'+pr(i[6])+'</mark> <mark class="d">'+pr(i[7].replace('{quando}',$('quando').value))+'</mark>.':esc(i[1]))+'”</h3><div><p>'+(corrido?'<b>Repare se</b> ':'')+pr(corrido?i[8]:i[2])+'</p></div><div><div class="tela" style="margin-inline:-18px"><b>A tela permite</b>'+pr(corrido?i[9]:i[5])+'</div><div class="hab" style="margin-inline:-18px;padding-inline:18px"><p><b>'+(ela?'Ela':'Ele')+' exercita: '+esc(hab)+'</b>'+(corrido?'':pr(i[4]))+'</p><p><b>Onde isso ajuda</b>'+pr(ONDE[hab])+'</p></div></div></li>'}).join('')+'</ul></section>')}
$('lista').innerHTML=sai.join('');$('conta').textContent=n?n+(n>1?' ideias':' ideia')+' nesta lista.':'Nada com essa palavra. Tente outra ou mude o grupo.'}
const aperta=(b,v)=>b.setAttribute('aria-pressed',v)
$('usos').innerHTML=USOS.map((u)=>'<button type="button" data-u="'+u+'" aria-pressed="false">'+(NOME[u]||u)+'</button>').join('')
$('usos').onclick=(e)=>{const b=e.target.closest('button');if(!b)return;uso=uso===b.dataset.u?'':b.dataset.u;for(const x of $('usos').children)aperta(x,x.dataset.u===uso);mostra()}
$('ela').onclick=()=>{ela=!ela;aperta($('ela'),ela);mostra()};$('dia').onclick=(e)=>{const b=e.target.closest('button');if(!b)return;corrido=!!b.dataset.d;for(const x of $('dia').children)aperta(x,x===b);$('hora').hidden=!corrido;mostra()};$('quando').onchange=mostra
$('busca').oninput=()=>{if($('busca').value)$('grupo').value='*';mostra()};$('grupo').onchange=mostra
fetch('ideias.json').then((r)=>r.json()).then((d)=>{T=d;const G=[...new Set(T.map((t)=>t.grupo))].filter(Boolean);$('grupo').innerHTML='<option value="*">Todos os assuntos</option>'+G.map((g)=>'<option>'+esc(g)+'</option>').join('');$('grupo').value=G[0];$('fila').innerHTML=['janelas','gato','blocos'].map((k)=>arte(T.find((t)=>t.id===k))).join('');mostra()}).catch(()=>{$('conta').textContent='Não deu pra abrir as ideias. Recarregue a página.'})
}</script></body></html>`
writeFileSync(OUT + 'index.html', html); console.log(T.length, 'assuntos;', dados.reduce((s, d) => s + d.ideias.length, 0), 'ideias;', P.size, 'frases do dia corrido')
