"""Duas folhas A4 para explorar os mesmos interesses da prática, com ou sem a tela."""
from html import escape

import pymupdf
from playwright.sync_api import sync_playwright

from ilustracoes import retratos
from mapa_artes import recursos
from preparar import FONT, OUT, svg

ESTILO = """
@page{size:A4;margin:8mm 9mm}
*{box-sizing:border-box}
body{margin:0;padding:0;color:#012c73;background:white;font:700 14px/1.2 Nunito,sans-serif;print-color-adjust:exact}
header{display:flex;align-items:center;gap:14px;padding:12px 18px;background:#012c73;color:white;border-radius:21px}
.marca{display:block;width:130px;height:24px;object-fit:contain;object-position:left center}
h1,h2{font-family:"Baloo 2",sans-serif;font-weight:800;letter-spacing:-.02em;line-height:1.1}
h1{font-size:31px;margin:5px 0 2px}
.familia{align-self:stretch;position:relative;flex:1;overflow:hidden;min-width:147px;margin-bottom:-12px}
.familia img{position:absolute;top:0;right:0;height:146%}
.familia img+img{top:12%;right:67px;height:126%}
.familia:before{content:"";position:absolute;bottom:-74px;right:-9px;width:155px;height:155px;border-radius:50%;background:#10439c}
h2{margin:5px 0 3px 2px;font-size:17.5px}
section{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
header:not(:first-child){break-before:page}
article{height:99px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;
 background:#edf5ff;border-radius:12px;font-size:13px;line-height:1.1;padding:3px 3px 5px;gap:3px;font-weight:800}
article:nth-child(3n+1){background:#fff3d7}
article:nth-child(3n+2){background:#def1e8}
article svg{display:block;flex:0 1 50px;min-height:25px;width:63px;height:50px}
aside{display:flex;gap:10px;margin:12px 0;align-items:center;font-weight:800}
aside svg{width:33px}
aside span{flex:1;border-bottom:1.6px dashed #769bcb;align-self:stretch}
footer{font-size:13px;background:#edf5ff;color:#102e55;padding:10px 13px;border-radius:12px}
"""
def cartaz():
    grupos,temas,imagens=recursos()
    familia=retratos()
    marca=svg('packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-escuro.svg')
    pagina=f"""<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8">
    <title>Mapa de interesses da família • Sistema Zero</title><style>{FONT}{ESTILO}</style>
    <body>"""
    for folha in range(2):
        pagina+=f"""<header><div><img class="marca" src="{marca}" alt="Sistema Zero Família">
    <h1>Do que você gosta? · {folha+1}/2</h1>Vale apontar, circular ou lembrar de outro assunto.</div>
    <div class="familia"><img alt="" src="{familia['pai']}"><img alt="" src="{familia['filho']}"></div></header>"""
        for i in range(folha*6,folha*6+6):
            pagina+='<h2>'+escape(grupos[i])+'</h2><section>'
            pagina+=''.join('<article>'+imagens[k]+escape(nome)+'</article>' for nome,k,j,*_ in temas if j==i)
            pagina+='</section>'
        pagina+='<aside>'+imagens['coracao']+'Outro assunto que eu adoro<span></span></aside>'
        pagina+='<footer><b>Pra quem está ouvindo</b> · '+(
            'Vale começar por um tema só. Se o seu filho quiser mostrar algo sobre ele, deixe que escolha o que mostrar.'
            if folha==0 else 'Na atividade da aula 1, marque os assuntos e o que ele costuma fazer na tela. Toque num interesse pra ver uma conversa.'
        )+'</footer>'
    return pagina+'</body></html>'

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        t=browser.new_page(offline=True,viewport={'width':794,'height':1122})
        t.set_content(cartaz())
        t.evaluate('document.fonts.ready')
        assert t.locator('article svg').count()==84
        assert t.locator('article').evaluate_all('xs=>xs.every(e=>e.scrollHeight<=e.clientHeight && e.scrollWidth<=e.clientWidth)')
        raw=t.pdf(prefer_css_page_size=True,print_background=True)
        browser.close()
    with pymupdf.open(stream=raw,filetype='pdf') as doc:
        assert len(doc)==2
        assert all('Outro assunto' in pagina.get_text() for pagina in doc)
    (OUT/'mapa-de-interesses.pdf').write_bytes(raw)
    print('Mapa de interesses para imprimir. 2 páginas A4, 12 grupos, 84 ilustrações.')
