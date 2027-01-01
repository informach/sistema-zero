/** As 26 situações de “O que eu digo agora?”, lidas de situacoes.txt, e a página de leitura. node gen/situacoes.mjs → out/situacoes/index.html */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { RAIZ, REPO, miolo } from './base.mjs'

const ARQ = REPO + 'docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/situacoes.txt'
const USOS = ['Assistir', 'Jogar', 'Comunicar', 'Pesquisar', 'Criar']
/** Campos de cada linha e quantas partes ela tem. */
const PARTES = { 7: 2, 8: 2, 12: 2, depois: 2, senao: 2, cuidado: 1, permite: 1, exercita: 2 }

export const leSituacoes = () => {
  const lista = [], hab = {}
  for (const l of readFileSync(ARQ, 'utf8').split(/\r?\n/)) {
    if (l.startsWith('## ')) { const [id, uso, nome, ...resto] = l.slice(3).split('|'); if (!nome || resto.length || !USOS.includes(uso)) throw Error('título: ' + l); lista.push({ id, uso, nome }); continue }
    if (l.startsWith('= ')) { const [n, x] = l.slice(2).split('|'); if (!x || hab[n]) throw Error('habilidade: ' + l); hab[n] = x; continue }
    if (!l.trim() || l.startsWith('#')) continue
    const [campo, ...v] = l.split('|'), s = lista.at(-1)
    if (PARTES[campo] !== v.length || v.some((x) => !x.trim()) || s[campo]) throw Error('linha: ' + l)
    s[campo] = v
  }
  for (const s of lista) for (const c of Object.keys(PARTES)) if (c !== 'cuidado' && !s[c]) throw Error(`falta ${c} em ${s.id}`)
  for (const s of lista) { s.oque = hab[s.exercita[0]]; if (!s.oque) throw Error('sem explicação: ' + s.exercita[0]) }
  if (new Set(lista.map((s) => s.id)).size !== lista.length) throw Error('id repetido')
  const todas = lista.flatMap((s) => [7, 8, 12].flatMap((f) => s[f])), rep = todas.filter((x, i) => todas.indexOf(x) !== i)
  if (rep.length) throw Error('frase repetida: ' + rep.join(' / '))
  const ruim = lista.flatMap((s) => Object.values(s).flat()).filter((x) => /[—–]|\bpais\b|\baluno|não é culpa minha/i.test(x))
  if (ruim.length) throw Error('palavra fora do combinado: ' + ruim.join(' / '))
  return lista
}

/** ele → ela quando é filha. ~ele e ~ela não são o filho. {o/a} escolhe pelo filho. */
export const pronome = (t, filha) => (filha ? t.replace(/(?<!~)\b([Dd]?)ele\b/g, '$1ela').replace(/(?<!~)\bEle\b/g, 'Ela') : t).replace(/\{([^/{}]*)\/([^{}]*)\}/g, filha ? '$2' : '$1').replaceAll('~', '')

const pagina = (S) => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>O que eu digo agora?</title>
<meta name="claude:search" content="Lista das 26 situações da ferramenta O que eu digo agora?, do curso Transformando o vilão em aliado. Cada situação mostra a frase pra falar quando dá pra sentar e a frase de um minutinho, o que fazer depois, o que dizer se não funcionar e o que o filho exercita. Dá pra escolher o uso da tela, a idade e ler com ele ou com ela.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800;900&display=swap">
<style>
:root{color-scheme:light;--navy:#002a73;--blue:#0b5cd6;--claro:#eaf2ff;--linha:#cfdcf2;--ink:#10264d;--ink2:#4a5d80;--sol:#fdb002}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:150px}body{margin:0;background:#fff;color:var(--ink);font:500 17px/1.5 Nunito,system-ui,sans-serif;overflow-x:clip}
.dentro{max-width:1240px;margin:auto;padding-inline:clamp(16px,3vw,32px)}header{background:var(--navy);color:#fff}
header .dentro{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center;padding-block:34px}h1{font-size:clamp(34px,4.6vw,52px);line-height:1.05;font-weight:900;margin:0 0 12px;text-wrap:balance}header p{margin:0;max-width:52ch;color:#d5e3ff}
.cena{display:grid;gap:12px;justify-items:start}.cena div{background:#fff;color:var(--ink);border-radius:20px 20px 20px 5px;padding:14px 20px;font-weight:800;font-size:19px;line-height:1.3}.cena div+div{justify-self:end;background:var(--sol);border-radius:20px 20px 5px 20px}.cena small{display:block;font-size:15px;font-weight:700;opacity:.8}
.barra{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid var(--linha);padding-block:12px}.barra .dentro,.grupo{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center}.grupo{gap:6px}
button{font:700 16px Nunito,system-ui,sans-serif;color:var(--ink);min-height:44px;border:1.5px solid var(--linha);border-radius:12px;background:#fff;padding:8px 14px;cursor:pointer}button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}:focus-visible{outline:3px solid var(--sol);outline-offset:2px}
main section{padding-block:34px;border-bottom:1px solid var(--linha)}main section:last-child{border:0}h2{display:flex;align-items:center;gap:14px;font-size:30px;line-height:1.1;font-weight:900;margin:0 0 18px}h2 svg{width:62px;flex:none}
.lista{display:grid;gap:18px}article{border:1.5px solid var(--linha);border-radius:20px;overflow:hidden}h3{font-size:23px;line-height:1.2;font-weight:900;margin:0;padding:18px 20px 14px}
.falas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--linha)}.falas>div{padding:16px 20px;background:var(--claro)}.falas>div+div{border-left:1px solid var(--linha);background:#fff8e3}
.falas b{display:block;font-size:15px;color:var(--ink2);font-weight:800}blockquote{margin:4px 0 10px;font-size:20px;line-height:1.35;font-weight:800;text-wrap:pretty}.falas p{margin:0}
.fim{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--linha)}.fim>div{padding:16px 20px}.fim p{margin:0 0 10px}.fim p:last-child{margin:0}.fim b{display:block}.fim .tela{background:var(--navy);color:#fff}.fim .tela b{color:#ffd77a}.aviso{margin:0;padding:12px 20px;background:#ffe4dc;font-weight:700}
@media(max-width:800px){header .dentro{grid-template-columns:minmax(0,1fr)}.barra{position:static}html{scroll-padding-top:0}.falas,.fim{grid-template-columns:minmax(0,1fr)}.falas>div+div{border-left:0;border-top:1px solid var(--linha)}.falas>div,.fim>div,h3{padding-inline:16px}}
</style></head><body>
<header><div class="dentro"><div><h1>O que eu digo agora?</h1><p>Aconteceu alguma coisa na tela, e você não sabe o que falar. Aqui tem 26 situações. Em cada uma, você vê a frase pra dizer, o que fazer depois e o que dizer se não funcionar.</p></div><div class="cena" aria-hidden="true"><div><small>Quer apagar tudo</small>“Ficou horrível. Vou apagar!”</div><div><small>Você diz</small>“Espera um pouquinho! O que já ficou do jeito que você queria?”</div></div></div></header>
<div class="barra"><div class="dentro"><div class="grupo" id="usos" role="group" aria-label="Uso da tela"></div><div class="grupo" id="idades" role="group" aria-label="Idade"><button type="button" id="i7" data-f="7" aria-pressed="false">Até 7 anos</button><button type="button" id="i8" data-f="8" aria-pressed="true">8 a 11 anos</button><button type="button" id="i12" data-f="12" aria-pressed="false">12 ou mais</button></div><button type="button" id="ela" aria-pressed="false">Ler com “ela”</button></div></div>
<main class="dentro" id="lista"></main>
<script>{
const S=${JSON.stringify(S).replaceAll('<', '\\u003c')}
const USOS=${JSON.stringify(USOS.map((u) => [u, { Comunicar: 'Conversar' }[u] ?? u]))},ARTE=${JSON.stringify(Object.fromEntries(USOS.map((u) => [u, `<svg viewBox="0 0 108 88" aria-hidden="true">${miolo({ Assistir: 'filme', Jogar: 'jogar', Comunicar: 'fala', Pesquisar: 'busca', Criar: 'desenho' }[u])}</svg>`]))).replaceAll('</', '<\\/')}
const $=(i)=>document.getElementById(i)
let uso='',idade='8',ela=false
const pr=${pronome.toString()}
const t=(x)=>pr(x.replace('{assunto}','bichos'),ela).replace(/[&<>]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
const cartao=(s)=>'<article><h3>'+t(s.nome)+'</h3><div class="falas">'+['Dá pra sentar','Só um minutinho'].map((h,i)=>'<div><b>'+h+'</b><blockquote>“'+t(s[idade][i])+'”</blockquote><p>'+t(s.depois[i])+'</p></div>').join('')+'</div>'+(s.cuidado?'<p class="aviso">'+t(s.cuidado[0])+'</p>':'')+'<div class="fim"><div><p><b>'+t(s.senao[0])+'</b>“'+t(s.senao[1])+'”</p></div><div class="tela"><p><b>A tela permite</b>'+t(s.permite[0])+'</p><p><b>'+t('Ele exercita: ')+t(s.exercita[0])+'</b>'+t(s.oque)+'</p><p><b>Onde isso ajuda</b>'+t(s.exercita[1])+'</p></div></div></article>'
function mostra(){$('lista').innerHTML=USOS.filter(([u])=>!uso||u===uso).map(([u,n])=>'<section><h2>'+ARTE[u]+n+'</h2><div class="lista">'+S.filter((s)=>s.uso===u).map(cartao).join('')+'</div></section>').join('')}
const marca=(c,f)=>{for(const b of c.children)b.setAttribute('aria-pressed',f(b))}
$('usos').innerHTML=USOS.map(([u,n])=>'<button type="button" id="u'+u+'" data-u="'+u+'" aria-pressed="false">'+n+'</button>').join('')
$('usos').onclick=(e)=>{const b=e.target.closest('button');if(!b)return;uso=uso===b.dataset.u?'':b.dataset.u;marca($('usos'),(x)=>x.dataset.u===uso);mostra();if(uso)$('lista').scrollIntoView()}
$('idades').onclick=(e)=>{const b=e.target.closest('button');if(!b)return;idade=b.dataset.f;marca($('idades'),(x)=>x===b);mostra()}
$('ela').onclick=()=>{ela=!ela;$('ela').setAttribute('aria-pressed',ela);mostra()}
mostra()
}</script></body></html>`

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = leSituacoes(), OUT = RAIZ + 'out/situacoes/'
  mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + 'index.html', pagina(S))
  console.log(S.length, 'situações;', S.length * 6, 'frases;', USOS.map((u) => `${u} ${S.filter((s) => s.uso === u).length}`).join(', '))
}
