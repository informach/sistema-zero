"""Fonte única para leitura, impressão com campos e consulta rápida. Tudo funciona offline."""
import json, subprocess
from html import escape
from pathlib import Path
from base64 import b64encode
from ilustracoes import D,icone,retratos
from apostila import Apostila,CORES,CSS as DIDATICA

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
.quatro{display:grid;grid-template-columns:1fr 1fr;gap:9px}.quatro>div{display:flex;align-items:center;gap:10px;padding:10px;border:2px dashed #7094ac;border-radius:15px}.quatro .vinheta{width:39%;max-width:89px}
.mini{font-size:.9em}.marinho{background:#082d69;color:#fff;padding:24px;border-radius:22px}.marinho a{color:white}
#gravar{background:#edf4ff;border-radius:17px;padding:16px}.logo{width:220px;max-width:95%}
@media screen{.page.capa-familia{height:auto;padding-bottom:24px}.page.capa-familia .cena-familia{max-width:465px}.page.capa-familia .edicao{font-size:12px;margin-top:12px}.page.capa-familia h1{font-size:clamp(28px,7vw,54px);margin:16px 0}.page.capa-familia p{font-size:18px;padding:0 15px}.page.capa-familia .marca{width:200px;max-width:80%;margin:23px 0 0}body{padding:0 clamp(8px,2vw,20px) 12px}.page{padding:clamp(14px,4vw,30px)}}
@media screen and (max-width:540px){body{font-size:16px}h2{font-size:28px}h3{font-size:20px}.linha>i{width:69px}.caso{display:block;padding:14px}.caso>i{display:block;width:61px;float:right;margin:0 0 8px 9px}.caso:after{display:block;content:'';clear:both}.quatro>div{display:block;font-size:14px;text-align:center}.quatro .vinheta{width:75%;margin:auto}.marinho{padding:14px}.barra>*{flex-grow:1}}
@page{size:A4;margin:0}
@media print{body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;margin:0;font-size:17.5px}.page{margin:0;width:210mm;height:297mm;break-after:page;border-radius:0;padding:12mm 13mm 0;overflow:hidden}.page:last-of-type{break-after:auto}.page.capa-familia{padding:0}.capa-familia .edicao{margin-top:19px}.capa-familia h1{margin:23px 0 14px}.capa-familia .marca{margin-top:27px}
footer{position:absolute;bottom:8mm;left:13mm;right:13mm;display:flex;justify-content:space-between;color:#466186;border-top:1px solid #bfd1e4;padding-top:7px;font-size:14px}.barra,.web,#gravar{display:none!important}
.blank{min-height:84px}#plano .blank{min-height:97px}}
"""
js="""
const campos=[...document.querySelectorAll('textarea')],aviso=document.getElementById('aviso')
function baixar(){
 const linhas=campos.map(t=>t.id+' '+t.labels[0].textContent+'\\n'+JSON.stringify(t.value))
 const url=URL.createObjectURL(new Blob(['Caderno Família v4\\n'+linhas.join('\\n')],{type:'text/plain;charset=utf-8'}))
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
 // As edições antigas davam ao campo o número da página. A ordem delas está aqui pra ninguém perder o que escreveu.
 const antigas={'Caderno Família v2':'a1 a2 a3 a4 propaganda a5 seguranca a8 truque escola a9 conversa plano revisao','Caderno Família v3':'a1 a2 a3 a4 propaganda a5 seguranca a6 a7 a8 truque escola a9 conversa plano revisao'}
 const ordem=antigas[t[0]]?.split(' ')
 if(!ordem&&t[0]!=='Caderno Família v4'||t.length%2===0||t.length<3)throw Error()
 const guardadas={}
 for(let i=1;i<t.length;i+=2){
   let id=t[i].split(' ')[0]
   if(ordem)id=id.replace(/^campo(\\d+)_/,(_,p)=>ordem[Number(p)-3]+'_')
   const v=JSON.parse(t[i+1])
   if(typeof v!=='string'||v.length>130||!campos.some(c=>c.id===id))throw Error()
   guardadas[id]=v
 }
 let n=0;campos.forEach(c=>{if(!c.value&&guardadas[c.id]){c.value=guardadas[c.id];n++}})
 aviso.textContent=n+' respostas recuperadas. Mantive o que você já escreveu.'
 }catch{aviso.textContent='Confira se é o arquivo de anotações desta edição. Nada mudou.'}
 e.target.value=''
}
"""
def montar_caderno(out,font,put):
    pages=json.loads((here/'caderno-conteudo.json').read_text('utf8'))
    images=retratos()
    images.update(assistir=D['aviao'],jogar=D['jogar'],comunicar=D['fala'],pesquisar=D['busca'],criar=D['desenho'])
    capa=json.loads(subprocess.check_output(['bun',str(here/'gerar-caderno.ts')],input=json.dumps(images).encode()))
    logo='data:image/svg+xml;base64,'+b64encode((root/'packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-escuro.svg').read_bytes()).decode()
    head='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+font+capa['estilo']+CSS+DIDATICA+'</style><main id="inicio">'
    bar='<nav class="barra"><a class="acao" href="index.html">Práticas</a><a class="acao" href="leitura.html">Ler aulas</a><a class="acao" href="guia.html">Guia de bolso</a><a class="acao primaria" href="apostila.pdf" download>Baixar PDF</a></nav>'
    cover='<section class="page capa-familia">'+capa['imagem']+'<div class="edicao">Apostila para a família</div><h1>Transformando<span>o vilão em aliado</span></h1><p>Cinco maneiras de ajudar seu filho a pensar com as telas.</p><img class="marca" src="'+logo+'" alt="Sistema Zero Família"></section>'
    html=[head,bar,cover,'''<aside id="gravar"><h3>Seu caderno particular</h3>Escreva sem nomes nem dados pessoais. Nada sai deste aparelho. Antes de fechar, baixe as anotações. Para continuar depois, abra o arquivo salvo. Só espaços em branco serão preenchidos. Se usar o PDF, salve uma cópia preenchida.<div class="barra"><button type="button" id="salvar" class="primaria">Baixar anotações</button><button type="button" id="ler">Continuar de onde parei</button><input type="file" id="arquivo" accept=".txt" hidden></div><p id="aviso" role="status"></p></aside>''']
    apostila=Apostila(pages)
    ultima=len(pages)+1
    corpo=[]
    for n,p in enumerate(pages,2):
        rodape=f'''<footer><span>Sistema Zero Família · Transformando o vilão em aliado</span><b>{n} / {ultima}</b></footer></section>'''
        if 'abertura' in p:
            corpo.append(apostila.abertura(p)+rodape)
            continue
        folha=[]
        aula=f"Aula {p['n']} · " if p['n'] else ''
        if 'blocos' in p:
            cor,claro,medio=CORES.get(p['n'],CORES[1])
            letra=f";--letra:{p['letra']}px" if p.get('letra') else ''
            folha.append(f'''<section class="page didatica" id="{p['id']}" style="--cor:{cor};--claro:{claro};--medio:{medio}{letra}"><div class="content"><div class="kicker">{aula}Página {n}</div><h2>{escape(p['title'])}</h2><p class="lead">{apostila.texto(p['lead'])}</p>''')
            folha+=[apostila.bloco(b) for b in p['blocos']]
        else:
            folha.append(f'''<section class="page" id="{p['id']}"><div class="content"><div class="linha"><div><div class="kicker">{aula}Página {n}</div><h2>{escape(p['title'])}</h2></div><i>{icone(p['icon'])}</i></div><p class="lead">{escape(p['lead'])}</p>''')
        if p['id']=='a9':
            folha.append('<div class="quatro">'+''.join(f'<div>{icone(key)}{x}</div>' for key,x in zip(['arvorerio','pedrario','arvore','pedra'],['Árvore com água','Pedra com água','Árvore sem água','Pedra sem água']))+'</div>')
        for k,t,msg in p.get('items',[]):
            folha.append(f'<div class="caso"><i>{icone(k)}</i><div><h3>{escape(t)}</h3><p>{escape(msg)}</p></div></div>')
        # O nome do campo segue a página, não o número dela: a resposta guardada não se perde quando a apostila cresce.
        for m,field in enumerate(p['fields']):
            key=f"{p['id']}_{m}"
            folha.append(f'<label for="{key}">{escape(field)}</label><textarea class="blank" id="{key}" rows="3" maxlength="130"></textarea>')
        folha+=[apostila.bloco(b) for b in p.get('fim',[])]
        ligacoes=[('#indice','Índice')]
        if p['n'] and p['fields']:
            ligacoes=[(f"index.html#{p['n'] if p['n']<10 else 'plano'}",f"Prática {p['n']}" if p['n']<10 else 'Meu plano'),*ligacoes,('#gravar','Guardar anotações')]
        if p['id']!='indice':
            folha.append('<nav class="barra">'+''.join(f'<a class="acao" href="{a}">{t}</a>' for a,t in ligacoes)+'</nav>')
        corpo.append(''.join(folha)+'</div>'+rodape)
    html+=[apostila.sprites(),*corpo]
    put(out/'apostila.html','\n'.join(html)+f'</main><script>{js}</script></html>')
    from guia_familia import guia
    put(out/'guia.html',guia(head,logo))
