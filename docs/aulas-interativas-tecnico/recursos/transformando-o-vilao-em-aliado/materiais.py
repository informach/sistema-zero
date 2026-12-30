"""Fonte única para leitura, impressão com campos e consulta rápida. Tudo funciona offline."""
import json, subprocess
from html import escape
from pathlib import Path
from base64 import b64encode
from ilustracoes import D,icone,retratos

here=Path(__file__).resolve().parent
root=here.parents[3]
title='Transformando o vilão em aliado'
D['arvore']='<path d="M47 59V76H61V59" fill="#cd8e50"/><path fill="#7ed899" d="M21 59Q8 33 32 28Q46 -9 72 21Q99 30 84 59Z"/>'
D['pedra']='<path fill="#879ac0" d="M12 64L22 39L49 22L76 27L95 65Z"/><path d="M23 40L54 42L75 28M54 42L62 65"/>'
D['rio']='<path fill="#50badd" d="M4 70Q16 63 29 70T54 70T79 70T104 70V83H4Z"/>'
for k in ('arvore','pedra'):D[k+'rio']=D[k]+D['rio']
CSS="""
*{box-sizing:border-box}html{scroll-padding:12px}body{font:600 17px/1.42 Nunito,sans-serif;color:#172e53;background:#eaf1fa;margin:0;overflow-wrap:anywhere}
h1,h2,h3,b{font-family:"Baloo 2",Nunito,sans-serif;font-weight:800;line-height:1.09}h2{font-size:36px;letter-spacing:-.02em;margin:8px 0 14px}h3{font-size:22px;margin:0 0 5px}p{margin:0}
main{max-width:806px;margin:auto}a{color:#104da7;font-weight:800;text-underline-offset:3px}
button,.acao,a.acao{font:800 16px/1.2 Nunito,sans-serif;text-decoration:none;display:inline-flex;align-items:center;padding:11px 15px;border:2px solid #bfd2ef;min-height:46px;border-radius:14px;cursor:pointer;background:white;color:#12356c;justify-content:center}
.primaria,a.primaria{background:#1956d6;color:white;border-color:#1956d6}a:focus-visible,button:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #1469fc;outline-offset:3px}
.page{background:white;position:relative;padding:34px 42px 42px;border-radius:24px;margin:18px 0}
.kicker{font:800 .86em Nunito,sans-serif;color:#1750a3;letter-spacing:.07em;text-transform:uppercase}
.linha{display:flex;gap:16px;align-items:center;justify-content:space-between}.linha>i{display:grid;place-items:center;width:104px;flex-shrink:0;background:#e4f2ff;border-radius:20px;padding:5px}
.lead{font-size:1.05em;margin:3px 0 18px;max-width:62ch}
.ontem{display:flex;justify-content:center;align-items:center;background:#dff5ff;border-radius:18px;gap:6%;padding:6px 10px}.ontem b{flex:1;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px}.ontem svg{display:block;width:98px;max-width:100%}
.vinheta{display:block;width:100%;height:auto}.caso{display:flex;align-items:center;gap:16px;padding:16px 18px;margin:13px 0;border-radius:19px;background:#edf5ff}.caso:nth-child(3n+1){background:#fff3d7}.caso:nth-child(3n+2){background:#e0f6ef}
.caso>i{flex:none;padding:6px;background:#ffffffd9;border-radius:16px;width:86px}.caso p{font-size:1em;line-height:1.39}
label{display:block;font-weight:800;margin:14px 0 4px}.blank{display:block;width:100%;min-height:77px;resize:vertical;padding:8px;font:600 16px Nunito,sans-serif;border:2px dashed #8fa5c5;border-radius:14px;background:#fafdff;color:#152e5a}
.barra{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin:14px auto}.barra a{min-height:42px;display:inline-flex;align-items:center}footer{display:none}
.sumario{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:8px 0}.sumario a,.mapa-card{display:flex;align-items:center;border-radius:11px;background:#eff5fc;color:#124785;padding:7px 10px;font-weight:800;text-decoration:none;line-height:1.15;min-height:45px;font-size:.89em;gap:10px}.sumario svg{width:35px;flex:none}
.quatro{display:grid;grid-template-columns:1fr 1fr;gap:9px}.quatro>div{display:flex;align-items:center;gap:10px;padding:10px;border:2px dashed #7094ac;border-radius:15px}.quatro .vinheta{width:39%;max-width:89px}
.mini{font-size:.9em}.marinho{background:#082d69;color:#fff;padding:24px;border-radius:22px}.marinho a{color:white}
#gravar{background:#edf4ff;border-radius:17px;padding:16px}.logo{width:220px;max-width:95%}
@media screen{.page.capa-familia{height:auto;padding-bottom:24px}.page.capa-familia .cena-familia{max-width:465px}.page.capa-familia .edicao{font-size:12px;margin-top:12px}.page.capa-familia h1{font-size:clamp(28px,7vw,54px);margin:16px 0}.page.capa-familia p{font-size:18px;padding:0 15px}.page.capa-familia .marca{width:200px;max-width:80%;margin:23px 0 0}body{padding:0 clamp(8px,2vw,20px) 12px}.page{padding:clamp(14px,4vw,30px)}}
@media screen and (max-width:540px){body{font-size:16px}h2{font-size:28px}h3{font-size:20px}.linha>i{width:69px}.sumario{grid-template-columns:1fr}.caso{display:block;padding:14px}.caso>i{display:block;width:61px;float:right;margin:0 0 8px 9px}.caso:after{display:block;content:'';clear:both}.quatro>div{display:block;font-size:14px;text-align:center}.quatro .vinheta{width:75%;margin:auto}.marinho{padding:14px}.barra>*{flex-grow:1}}
@page{size:A4;margin:0}
@media print{body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;margin:0;font-size:17.5px}.page{margin:0;width:210mm;height:297mm;break-after:page;border-radius:0;padding:12mm 13mm 0;overflow:hidden}.page:last-of-type{break-after:auto}.page.capa-familia{padding:0}.capa-familia .edicao{margin-top:19px}.capa-familia h1{margin:23px 0 14px}.capa-familia .marca{margin-top:27px}
footer{position:absolute;bottom:8mm;left:13mm;right:13mm;display:flex;justify-content:space-between;color:#466186;border-top:1px solid #bfd1e4;padding-top:7px;font-size:14px}.barra,.web,#gravar{display:none!important}
#a1 .caso{padding:9px 14px;margin:9px 0}#a1 .caso>i{width:76px}#a1 .lead{margin-bottom:10px}#a3 .caso{margin:6px 0;padding:6px 12px;gap:10px}#a3 .caso>i{width:59px}#a3 .caso p{font-size:16px}#a3 .caso h3{font-size:19px}#limites .caso{margin:9px 0;padding:11px 14px}#limites .lead{margin-bottom:8px}#limites .sumario a{min-height:41px;font-size:14px}#limites .sumario svg{width:28px}#limites .caso p{font-size:16px}#limites .caso i{width:65px}.blank{min-height:84px}#plano .blank{min-height:97px}}
"""
js="""
const campos=[...document.querySelectorAll('textarea')],aviso=document.getElementById('aviso')
function baixar(){
 const linhas=campos.map(t=>t.id+' '+t.labels[0].textContent+'\\n'+JSON.stringify(t.value))
 const url=URL.createObjectURL(new Blob(['Caderno Família v3\\n'+linhas.join('\\n')],{type:'text/plain;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='minhas-anotacoes.txt';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000);aviso.textContent='Confira o arquivo nas suas transferências. Guarde-o em local privado.'
}
document.getElementById('salvar').onclick=baixar
document.getElementById('ler').onclick=()=>document.getElementById('arquivo').click()
document.getElementById('arquivo').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
 if(f.size>60000)throw Error()
 const t=(await f.text()).replace(/\\r/g,'').split('\\n')
 if(t[0]==='Caderno Família v2'&&t.length===49){
   for(let i=1;i<t.length;i+=2)t[i]=t[i].replace(/^campo(1[0-6])_/,(_,p)=>'campo'+(Number(p)+2)+'_')
   const inicio=campos.findIndex(c=>c.id==='campo10_0')
   t.splice(1+inicio*2,0,...campos.slice(inicio,inicio+4).flatMap(c=>[c.id+' ','""']))
 }else if(t[0]!=='Caderno Família v3'||t.length!==1+campos.length*2)throw Error()
 const vals=campos.map((c,i)=>{let v=JSON.parse(t[2*i+2]);if(!t[2*i+1].startsWith(c.id+' ')||typeof v!=='string'||v.length>130)throw Error();return v})
 let n=0;campos.forEach((c,i)=>{if(!c.value&&vals[i]){c.value=vals[i];n++}})
 aviso.textContent=n+' respostas recuperadas. Mantive o que você já escreveu.'
 }catch{aviso.textContent='Confira se é o arquivo de anotações desta edição. Nada mudou.'}
 e.target.value=''
}
"""
def comparar_pistas():
    # As mesmas curvas, posições e bandeiras da prática da aula 3, inclusive na versão impressa.
    js=(here/'duas-pistas.js').read_text('utf8')
    js+='\nconsole.log(JSON.stringify([circuito(false),circuito(true),...rumos.map((_,i)=>pedaco(i))]))'
    com,sem,*partes=json.loads(subprocess.check_output(['bun','-'],input=js.encode()))
    rotulos=['A · Sobe','B · Segue','C · Desce']
    pecas=''.join(f'<span>{p}{t}</span>' for p,t in zip(partes,rotulos,strict=True))
    return f'''<div class="escolher-pista"><div>1. Use a peça A{com}</div>
        <div class="minipecas">{pecas}</div><div>2. E agora?{sem}</div></div>'''

ESTILO_PISTAS=""".escolher-pista{display:grid;grid-template-columns:1fr .8fr 1fr;align-items:center;gap:12px;text-align:center;font-size:16px;color:#0b3466;font-weight:800;margin:10px 0}
.escolher-pista .circuito{display:block;width:100%;max-height:130px;margin:5px auto 0}
.escolher-pista .minipecas{display:grid;gap:6px}
.minipecas span{display:flex;align-items:center;gap:9px;padding:3px 6px;background:#eef4fb;border-radius:10px;line-height:1.15;text-align:left}
.escolher-pista .minipecas svg{width:37px;height:37px;flex-shrink:0}
@media screen and (max-width:650px){.escolher-pista{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:.95rem}.escolher-pista .minipecas{grid-area:2/1/3/-1;grid-template-columns:repeat(3,minmax(0,1fr))}.minipecas span{flex-direction:column;text-align:center;padding:7px 2px;overflow-wrap:anywhere}}
"""

def montar_caderno(out,font,put):
    pages=json.loads((here/'caderno-conteudo.json').read_text('utf8'))
    images=retratos()
    images.update(assistir=D['aviao'],jogar=D['jogar'],comunicar=D['fala'],pesquisar=D['busca'],criar=D['desenho'])
    capa=json.loads(subprocess.check_output(['bun',str(here/'gerar-caderno.ts')],input=json.dumps(images).encode()))
    logo='data:image/svg+xml;base64,'+b64encode((root/'packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-escuro.svg').read_bytes()).decode()
    head='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+font+capa['estilo']+CSS+ESTILO_PISTAS+'</style><main id="inicio">'
    bar='<nav class="barra"><a class="acao" href="index.html">Práticas</a><a class="acao" href="leitura.html">Ler aulas</a><a class="acao" href="guia.html">Guia de bolso</a><a class="acao primaria" href="apostila.pdf" download>Baixar PDF</a></nav>'
    cover='<section class="page capa-familia">'+capa['imagem']+'<div class="edicao">Apostila para a família</div><h1>Transformando<span>o vilão em aliado</span></h1><p>Cinco maneiras de ajudar seu filho a pensar com as telas.</p><img class="marca" src="'+logo+'" alt="Sistema Zero Família"></section>'
    html=[head,bar,cover,'''<aside id="gravar"><h3>Seu caderno particular</h3>Escreva sem nomes nem dados pessoais. Nada sai deste aparelho. Antes de fechar, baixe as anotações. Para continuar depois, abra o arquivo salvo. Só espaços em branco serão preenchidos. Se usar o PDF, salve uma cópia preenchida.<div class="barra"><button type="button" id="salvar" class="primaria">Baixar anotações</button><button type="button" id="ler">Continuar de onde parei</button><input type="file" id="arquivo" accept=".txt" hidden></div><p id="aviso" role="status"></p></aside>''']
    for n,p in enumerate(pages,2):
        html.append(f'''<section class="page" id="{p['id']}"><div class="content"><div class="linha"><div><div class="kicker">Aula {p['n']:02} · Página {n}</div><h2>{escape(p['title'])}</h2></div><i>{icone(p['icon'])}</i></div><p class="lead">{escape(p['lead'])}</p>''')
        if p['id']=='a1':
            html.append('<div class="ontem" role="img" aria-label="Dois aviões iguais na cor e nas asas. O de ontem tinha duas janelinhas. O de hoje tem oito."><b>Ontem'+icone('poucas')+'</b><b>Hoje'+icone('janelas')+'</b></div>')
            html.append('<div class="barra"><a class="acao" href="mapa-de-interesses.pdf" target="_blank" rel="noopener">Ver os 84 interesses para imprimir</a></div>')
        if n==5:
            html.append(comparar_pistas())
        if n==15:
            html.append('<div class="quatro">'+''.join(f'<div>{icone(key)}{x}</div>' for key,x in zip(['arvorerio','pedrario','arvore','pedra'],['Árvore com água','Pedra com água','Árvore sem água','Pedra sem água']))+'</div>')
        for k,t,msg in p['items']:
            html.append(f'<div class="caso"><i>{icone(k)}</i><div><h3>{escape(t)}</h3><p>{escape(msg)}</p></div></div>')
        if n==2:
            html.append('<h3>Onde encontrar</h3><div class="sumario">'+''.join(f'<a class="mapa-card" href="#{q["id"]}">{icone(q["icon"])}Página {i} · {q["title"]}</a>' for i,q in enumerate(pages[1:],3))+'</div>')
        for m,field in enumerate(p['fields']):
            key=f'campo{n}_{m}'
            html.append(f'<label for="{key}">{escape(field)}</label><textarea class="blank" id="{key}" rows="3" maxlength="130"></textarea>')
        if n==18:
            html.append('<div class="caso mini"><i>'+icone('livro')+'</i><div><h3>Para consultar</h3>SBP (2024 e 2025), guia federal (2025) e AAP (2026). A consulta opcional da prática 1 adapta os 5 Cs da AAP. Harvard, UNESCO (2023), Taylor e colaboradores (2024), Papert e Harel (1991). Veja as fontes por aula no curso. Para orientação individual, procure a equipe de saúde da criança.</div></div>')
        html.append(f'''<nav class="barra"><a class="acao" href="index.html#{p['n'] if p['n']<10 else 'plano'}">{"Prática "+str(p['n']) if p['n']<10 else "Meu plano"}</a><a class="acao" href="#limites">Índice</a><a class="acao" href="#gravar">Guardar anotações</a><a class="acao" href="pesquisa.html">Ver fontes</a></nav></div><footer><span>Sistema Zero Família · Transformando o vilão em aliado</span><b>{n} / 18</b></footer></section>''')
    put(out/'apostila.html','\n'.join(html)+f'</main><script>{js}</script></html>')
    from guia_familia import guia
    put(out/'guia.html',guia(head,logo))
