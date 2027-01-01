"""As páginas didáticas da apostila: quadrinhos, passos, comparações, telas e resumos.

O texto mora em `caderno-conteudo.json`. Cada bloco tem um tipo (`t`) e vira HTML aqui.
No texto, `**assim**` destaca e as falas entre aspas ganham a cor do capítulo.
"""
import json, re, subprocess
from base64 import b64encode
from html import escape
from pathlib import Path
from ilustracoes import D, icone

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
# Cor forte, clara e média de cada capítulo.
CORES={1:('#1956d6','#eaf2ff','#c9defd'),2:('#08705a','#e4f6ef','#b5e6d6'),3:('#a5480a','#fff2e0','#ffd9a3'),
 4:('#6a3bc0','#f1eafd','#d9c8f7'),5:('#b3283c','#fdebee','#f6c6cd'),6:('#0a6a86','#e3f4f9','#b4dfec'),7:('#855600','#fdf3d7','#f3dc9b'),
 8:('#a92673','#fdeaf4','#f5c3df'),9:('#2f6f1d','#ebf6e4','#c5e5b5'),10:('#3a3fb5','#eceefe','#cbd0fa')}
BUSTO=[50,16,380,424]
LARGO=[0,-30,480,470]
POSES={
 'dede-chama':dict(quem='dede-inventor',fala='E',olhar=[5,1],esquerda=[18,-70,'open'],recorte=BUSTO),
 'dede-preocupado':dict(quem='dede-inventor',rosto='cara-preocupada',olhar=[4,4],esquerda=[14,-100,'open'],recorte=BUSTO),
 'dede-pensa':dict(quem='dede-inventor',rosto='cara-curiosa',olhar=[5,3],esquerda=[34,-150,'point'],recorte=BUSTO),
 'dede-mostra':dict(quem='dede-inventor',fala='A',olhar=[6,2],direita=[-48,-46,'point'],recorte=LARGO),
 'dede-raiva':dict(quem='dede-inventor',rosto='cara-brava',olhar=[4,4],recorte=BUSTO),
 'dede-triste':dict(quem='dede-inventor',rosto='cara-triste',olhar=[2,5],recorte=BUSTO),
 'dede-surpreso':dict(quem='dede-inventor',rosto='cara-surpresa',olhar=[5,3],recorte=BUSTO),
 'dede-feliz':dict(quem='dede-inventor',rosto='cara-feliz',recorte=BUSTO),
 'dede-festa':dict(quem='dede-inventor',rosto='cara-feliz',esquerda=[146,22,'open'],direita=[-146,-22,'open'],recorte=[0,-60,480,500]),
 'julio-ouve':dict(quem='julio',rosto='cara-curiosa',olhar=[-6,3],esquerda=[26,-104,'open'],recorte=BUSTO),
 'julio-fala':dict(quem='julio',fala='E',olhar=[-5,2],direita=[-22,-66,'present'],recorte=LARGO),
 'julio-aponta':dict(quem='julio',fala='A',olhar=[-6,4],esquerda=[42,38,'point'],recorte=LARGO),
 'julio-feliz':dict(quem='julio',rosto='cara-feliz',olhar=[-3,1],recorte=BUSTO),
 'julio-espera':dict(quem='julio',olhar=[-6,2],esquerda=[-8,-86,'open'],direita=[8,86,'open'],recorte=BUSTO),
 'julio-cuida':dict(quem='julio',rosto='cara-preocupada',olhar=[-6,3],recorte=BUSTO),
 'julio-surpreso':dict(quem='julio',rosto='cara-surpresa',olhar=[-6,3],recorte=BUSTO),
 'debinha-fala':dict(quem='debinha-crianca',fala='A',olhar=[5,-3],recorte=BUSTO),
 'debinha-segura':dict(quem='debinha-crianca',rosto='cara-preocupada',olhar=[5,-1],esquerda=[14,-110,'open'],recorte=BUSTO),
 'debinha-surpresa':dict(quem='debinha-crianca',rosto='cara-surpresa',olhar=[3,3],esquerda=[36,-140,'open'],direita=[-36,140,'open'],recorte=BUSTO),
 'debinha-triste':dict(quem='debinha-crianca',rosto='cara-triste',olhar=[0,5],recorte=BUSTO),
 'debinha-ideia':dict(quem='debinha-crianca',rosto='cara-feliz',olhar=[4,-5],direita=[-34,-128,'point'],recorte=BUSTO),
 'debinha-pensa':dict(quem='debinha-crianca',rosto='cara-curiosa',olhar=[5,3],esquerda=[34,-150,'point'],recorte=BUSTO),
 'debinha-mostra':dict(quem='debinha-crianca',fala='E',olhar=[6,2],direita=[-48,-46,'point'],recorte=LARGO),
 'debinha-festa':dict(quem='debinha-crianca',rosto='cara-feliz',esquerda=[146,22,'open'],direita=[-146,-22,'open'],recorte=[0,-60,480,500]),
 'helena-fala':dict(quem='helena',fala='A',direita=[-26,-84,'present'],recorte=BUSTO),
 'helena-feliz':dict(quem='helena',rosto='cara-feliz',recorte=BUSTO),
 'helena-pensa':dict(quem='helena',rosto='cara-curiosa',olhar=[-4,-4],esquerda=[34,-150,'point'],recorte=BUSTO),
}
FUNDOS={
 'sala':ROOT/'docs/propostas/vilao-em-aliado-2026-12-30/assets/sala.svg',
 'casa':ROOT/'art/aulas/estudio/jantar-casa.svg',
}

CSS=r"""
.didatica{--cor:#1956d6;--claro:#eaf2ff;--medio:#c9defd;border-top:12px solid var(--cor);line-height:1.42}
.didatica .kicker{color:var(--cor)}.didatica h2{margin:5px 0 9px;font-size:35px}.didatica .lead{margin:0 0 15px;font-size:1.1em;max-width:none}
.didatica h3{font-size:22px;margin:0 0 5px}.didatica .secao{margin:20px 0 9px;font-size:24px;color:var(--cor)}
.dito{color:var(--cor);font-weight:800}.boneco{display:block;width:100%;height:auto}.sprites{position:absolute;width:0;height:0;overflow:hidden}
.quadrinhos{display:grid;gap:13px;margin:13px 0}.quadrinhos.dois{grid-template-columns:repeat(2,minmax(0,1fr))}.quadrinhos.tres{grid-template-columns:repeat(3,minmax(0,1fr))}
.quadro{position:relative;display:flex;flex-direction:column;border:3px solid #14305c;border-radius:18px;overflow:hidden;background:#ffeed8;break-inside:avoid}
.quadro .falas{padding:11px 11px 4px 40px;display:grid;gap:8px;z-index:2}.quadro .num{position:absolute;left:8px;top:8px;width:26px;height:26px;border-radius:50%;background:#14305c;color:#fff;display:grid;place-items:center;font-size:15px;font-weight:800;z-index:3}
.balao{position:relative;background:#fff;border:2.5px solid #14305c;border-radius:16px;padding:7px 11px;font-size:.97em;font-weight:700;line-height:1.28;color:#14305c;width:fit-content;max-width:100%}
.balao:after{content:'';position:absolute;bottom:-9px;width:14px;height:14px;background:#fff;border:solid #14305c;border-width:0 2.5px 2.5px 0;transform:rotate(45deg);left:24px}
.balao.d{justify-self:end}.balao.d:after{left:auto;right:24px}.balao b{display:block;font-size:.78em;color:#4a5f82;font-family:Nunito,sans-serif}
.cena{position:relative;margin-top:auto;aspect-ratio:16/8.7;overflow:hidden}.cena>.fundo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%}
.cena>i{position:absolute;bottom:0}.cena>.objeto{position:absolute;bottom:5%;background:#fffdf6;border:2.5px solid #14305c;border-radius:14px;padding:5px;transform:translateX(-50%)}.cena>.objeto svg{display:block;width:100%;height:auto}
.legenda{background:#fff;border-top:3px solid #14305c;padding:8px 12px;font-size:.93em;line-height:1.3}
.passos{display:grid;gap:9px;margin:10px 0;padding:0;list-style:none;counter-reset:p}.passos>li{display:grid;grid-template-columns:44px 1fr 64px;gap:13px;align-items:center;background:var(--claro);border-radius:18px;padding:10px 14px;counter-increment:p;break-inside:avoid}
.passos>li:before{content:counter(p);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--cor);color:#fff;font:800 24px "Baloo 2",Nunito,sans-serif}.passos i svg{display:block;width:100%;height:auto}.passos.grande>li{grid-template-columns:44px 1fr 92px;padding-top:5px;padding-bottom:5px}
.comparar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:12px 0}.lado{border:3px solid #d4deec;border-radius:20px;padding:13px 15px;background:#f6f8fc;break-inside:avoid}.lado.bom{border-color:var(--cor);background:var(--claro)}
.lado>.selo{display:inline-flex;gap:7px;align-items:center;border-radius:99px;font-weight:800;font-size:.87em;padding:3px 12px;background:#dfe6f0;color:#39496a;margin-bottom:7px}.lado.bom>.selo{background:var(--cor);color:#fff}.lado>.desenho{display:block;margin:4px auto 8px}.lado>.desenho svg{display:block;width:100%;height:auto;margin:auto}.lado>.icone{float:right;width:70px;margin:0 0 4px 8px}.lado>.icone svg{display:block;width:100%;height:auto}
.cartoes{display:grid;gap:11px;margin:11px 0}.cartoes.dois{grid-template-columns:repeat(2,minmax(0,1fr))}.cartoes.tres{grid-template-columns:repeat(3,minmax(0,1fr))}.cartao{background:var(--claro);border-radius:18px;padding:13px 14px;break-inside:avoid}.cartao:nth-child(even){background:#f2f5fb}.cartao>i{display:block;width:62px;margin-bottom:7px}.cartoes.grande .cartao>i{width:100%;max-width:190px;margin:0 auto 9px}.cartao>i svg{display:block;width:100%;height:auto}.cartao.largo:has(>i){display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;align-content:start}.cartao.largo>i{grid-row:1/3;margin:0}.cartao>.boneco{width:112px;margin:-4px auto 5px}
.onde.dois{grid-template-columns:repeat(2,minmax(0,1fr))}.onde{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:3px solid var(--medio);border-radius:18px;overflow:hidden;margin:12px 0}.onde>div{padding:9px 13px 11px}.onde>div+div{border-left:3px solid var(--medio)}.onde b{display:block;color:var(--cor);font-size:1.07em;margin-bottom:2px}
.dica{display:grid;grid-template-columns:52px 1fr;gap:13px;align-items:center;border-radius:18px;padding:11px 15px;margin:12px 0;background:#fff6d3;border:3px solid #ffdc77;break-inside:avoid}.dica>i svg{display:block;width:100%;height:auto}.dica b{display:block;font-size:1.1em}
.helena{display:grid;grid-template-columns:104px 1fr;gap:17px;align-items:end;margin:14px 0 6px;break-inside:avoid}.helena>div{position:relative;align-self:center;background:var(--claro);border-radius:20px;padding:13px 17px;font-weight:700}.helena>div:before{content:'';position:absolute;left:-13px;bottom:24px;border:solid transparent;border-width:9px 15px 9px 0;border-right-color:var(--claro)}
.tabela{width:100%;border-collapse:separate;border-spacing:0 6px;margin:7px 0}.tabela th{text-align:left;font:800 .9em Nunito,sans-serif;color:var(--cor);padding:0 12px 2px}.tabela td{background:var(--claro);padding:9px 12px;vertical-align:middle;line-height:1.3}.tabela tr:nth-child(even) td{background:#f2f5fb}.tabela td:first-child{border-radius:14px 0 0 14px;font-weight:800}.tabela td:last-child{border-radius:0 14px 14px 0}.tabela.trocar td:first-child .dito{color:#5a6884}.com-icone{display:flex;align-items:center;gap:9px}.com-icone>span{min-width:0}.tabela td svg{display:block;flex:none;width:38px;height:auto}.tabela td:first-child{min-width:7.4em}.tabela td:first-child:has(svg){min-width:13.5em}
.guarda{background:#10254c;color:#fff;border-radius:22px;padding:17px 20px;margin:15px 0 4px;break-inside:avoid}.guarda h3{color:#ffd45c;font-size:20px;margin:0 0 3px}.guarda p{font-size:1.1em;font-weight:700}.guarda .dito{color:#ffe08a}.guarda .partes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin:11px 0 0}.guarda .partes>div{background:#23407a;border-radius:15px;padding:9px 13px;font-size:.95em}.guarda .partes b{display:block;color:#a9ccff;font-size:.92em}.guarda .sinal{margin-top:10px;padding-top:9px;border-top:2px solid #38558f;font-size:1em}
.frases{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.frases span{border:2.5px solid var(--cor);border-radius:99px;padding:5px 14px;font-weight:800;color:var(--cor);background:#fff;line-height:1.2}
.troca{display:grid;grid-template-columns:1fr 46px 1fr;gap:8px;align-items:center;margin:12px 0;font-weight:800;line-height:1.25}.troca>div{border-radius:18px;padding:13px 15px;background:#eef1f6;color:#55637d}.troca>div:last-child{background:var(--cor);color:#fff;font-size:1.05em}.troca>b{font-size:36px;text-align:center;color:var(--cor)}
.regua{display:grid;gap:6px;margin:8px 0}.regua>div{display:grid;grid-template-columns:104px 1fr;gap:10px;align-items:center;font-weight:800}.regua span{display:flex;align-items:center;min-height:31px;border-radius:99px;background:var(--medio);padding:2px 13px;font-size:.95em}
.semana{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin:12px 0}.semana>div{position:relative;background:var(--claro);border-radius:16px;padding:10px 12px;text-align:center;line-height:1.25}.semana>div+div:before{content:'←';position:absolute;left:-21px;top:28%;font-size:21px;font-weight:800;color:var(--cor)}.semana b{display:block;color:var(--cor);font-size:1.06em}.semana i svg{display:inline-block;width:54px;height:auto}
.ciclo{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin:12px 0}.ciclo>div{position:relative;background:var(--claro);border-radius:16px;padding:10px 12px;line-height:1.27;font-size:.95em}.ciclo>div+div:before{content:'→';position:absolute;left:-21px;top:33%;font-size:21px;font-weight:800;color:var(--cor)}.ciclo b{display:block;color:var(--cor);font-size:1.12em}
.telas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px;margin:9px 0}.tela{break-inside:avoid}.tela img{margin-bottom:7px}.tela img,.fotos img{display:block;width:100%;height:auto;border:3px solid #14305c;border-radius:14px;background:#fff}.tela .txt{position:relative;padding-left:39px;line-height:1.32}.tela .txt:before{content:attr(data-n);position:absolute;left:0;top:0;width:29px;height:29px;border-radius:50%;background:var(--cor);color:#fff;display:grid;place-items:center;font-weight:800}
.fotos{display:grid;gap:11px;margin:10px 0}.fotos.tres{grid-template-columns:repeat(3,minmax(0,1fr))}.fotos.dois{grid-template-columns:repeat(2,minmax(0,1fr))}.fotos figure{margin:0;break-inside:avoid}.fotos figcaption{padding:5px 3px 0;font-size:.95em;line-height:1.3}.fotos figcaption b{display:block}
.marca-do-app{display:block;width:240px;max-width:70%;margin:2px 0 12px}
.pergunta{border:3px solid var(--medio);border-radius:18px;overflow:hidden;margin:9px 0;break-inside:avoid}.pergunta>b{display:block;background:var(--claro);padding:8px 14px;font-size:1.13em}.pergunta>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.pergunta p{padding:8px 14px;line-height:1.3}.pergunta p+p{border-left:3px solid var(--medio)}.pergunta strong{display:block;font-size:.85em}.pergunta .sim strong{color:#0b7353}.pergunta .nao strong{color:#a03737}
.caminho{display:grid;gap:7px;margin:10px 0}.caminho>div{display:grid;grid-template-columns:minmax(0,1.1fr) 62px minmax(0,1fr);gap:8px;align-items:center}.caminho .ask{background:#fff;border:3px solid var(--cor);border-radius:18px;padding:11px 14px;font-weight:800;line-height:1.25}.caminho .go{text-align:center;color:var(--cor);font-weight:800;line-height:1}.caminho .go b{display:block;font-size:30px}.caminho .do{background:var(--cor);color:#fff;border-radius:18px;padding:11px 14px;line-height:1.27}.caminho .do b{display:block;font-size:1.12em}.caminho>p{padding-left:26px;color:var(--cor);font-weight:800;line-height:1}
.escada{display:grid;gap:7px;margin:10px 0}.escada>div{background:var(--claro);border-radius:14px;padding:8px 14px;line-height:1.3;border-left:9px solid var(--cor)}.escada>div:nth-child(2){margin-left:5%}.escada>div:nth-child(3){margin-left:10%}.escada>div:nth-child(4){margin-left:15%;background:#fff6d3;border-color:#efb93a}
.tabuleiro{display:grid;grid-template-columns:300px 1fr;gap:18px;align-items:center;margin:9px 0}.tabuleiro svg{display:block;width:100%;height:auto;border-radius:16px}
.indice{columns:3 215px;column-gap:20px;margin:12px 0}.indice section{break-inside:avoid;margin:0 0 12px}.indice h3{font-size:17px;margin:0 0 3px;color:#0d3f91}.indice a{display:flex;gap:9px;align-items:center;text-decoration:none;color:#172e53;font-weight:700;font-size:14.5px;line-height:1.15;padding:3px 0;min-height:27px;border-bottom:1.5px dotted #b9c9e0}.indice a b{flex:none;width:27px;color:#1956d6;text-align:right;font-family:Nunito,sans-serif}
.page.abre{padding:0;overflow:hidden;background:#10254c;color:#fff;border:0;display:flex;flex-direction:column}.abre .cena{margin:0;aspect-ratio:16/12.4;border-radius:0 0 50% 50%/0 0 9% 9%}.abre .texto{padding:34px 46px 40px}.abre .aula{display:inline-block;background:#ffd45c;color:#10254c;border-radius:99px;padding:5px 20px;font:800 21px "Baloo 2",Nunito,sans-serif}.abre h2{font-size:49px;line-height:1.04;color:#fff;margin:13px 0 17px}.abre ul{list-style:none;margin:0;padding:0;display:grid;gap:9px;font-size:1.17em}.abre li{padding-left:35px;position:relative;line-height:1.3}.abre li:before{content:'';position:absolute;left:0;top:.18em;width:21px;height:21px;border-radius:50%;background:#ffd45c}.abre li:after{content:'';position:absolute;left:7px;top:.41em;width:5px;height:9px;border:solid #10254c;border-width:0 3px 3px 0;transform:rotate(45deg)}.abre .vai{font-weight:800;color:#a9ccff;margin-bottom:9px}
@media screen and (max-width:640px){.quadrinhos.dois,.quadrinhos.tres,.cartoes.dois,.cartoes.tres,.comparar,.fotos.tres,.fotos.dois,.onde,.onde.dois,.telas,.tabuleiro,.guarda .partes,.pergunta>div{grid-template-columns:minmax(0,1fr)}.onde>div+div{border:0;border-top:3px solid var(--medio)}.pergunta p+p{border:0;border-top:3px solid var(--medio)}.semana,.ciclo{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.semana>div+div:before,.ciclo>div+div:before{display:none}.troca{grid-template-columns:1fr}.troca>b{transform:rotate(90deg);line-height:1}.caminho>div{grid-template-columns:1fr}.caminho .go b{transform:rotate(90deg)}.passos>li{grid-template-columns:36px 1fr;padding:11px}.passos>li:before{width:36px;height:36px;font-size:20px}.passos>li>i{display:none}.helena{grid-template-columns:72px 1fr;gap:14px}.indice{columns:1}.indice a{font-size:16px}.indice a{min-height:44px}.abre .texto{padding:22px 20px 26px}.abre h2{font-size:34px}.didatica h2{font-size:29px}.tabela td:first-child:first-child{min-width:0}.tabela,.tabela tbody,.tabela tr,.tabela td{display:block}.tabela thead{display:none}.tabela tr{margin:9px 0;border-radius:14px;overflow:hidden}.tabela td:first-child,.tabela td:last-child{border-radius:0}.tabela td{padding:6px 13px}.tabela td[data-r]:not(:first-child):before{content:attr(data-r);display:block;font-size:.83em;font-weight:800;color:var(--cor)}.regua>div{grid-template-columns:92px 1fr}}
@media print{.didatica{font-size:var(--letra,15.6px);line-height:1.38;padding-top:8mm!important}.didatica .secao{margin:15px 0 7px;font-size:1.42em}.didatica h3{font-size:1.28em}.guarda h3{font-size:1.2em!important}.didatica h2{font-size:33px}.page.abre{padding:0!important}.page.abre footer{color:#c4d6f5;border-color:#38558f}.indice a{min-height:0}}
"""

def dados(mime,bruto):
    return f'data:{mime};base64,'+b64encode(bruto).decode()

def rico(texto):
    """Destaques e falas. O texto vem do JSON, sem HTML."""
    limpo=escape(texto,quote=False)
    limpo=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',limpo)
    return re.sub(r'“([^”]+)”',r'<span class="dito">“\1”</span>',limpo)

class Apostila:
    def __init__(self,paginas):
        from ensaio_didatica import quadros_estrada
        self.paginas=paginas
        self.numero={p['id']:n for n,p in enumerate(paginas,2)}
        self.estrada=dict(quadros_estrada())
        self.usadas=set()

    def texto(self,x):
        # `{pag:seguranca}` vira o número da página, que muda quando um capítulo cresce.
        return rico(re.sub(r'\{pag:([\w-]+)\}',lambda m:str(self.numero[m[1]]),x))

    def boneco(self,nome):
        self.usadas.add(nome)
        x,y,w,h=POSES[nome]['recorte']
        return f'<svg class="boneco" viewBox="0 0 {w} {h}" aria-hidden="true"><use href="#b-{nome}" width="{w}" height="{h}"/></svg>'

    def desenho(self,nome):
        return self.estrada.get(nome) or icone(nome)

    def tela(self,nome,alt):
        arquivo=HERE/'telas'/(nome+'.webp')
        return f'<img src="{dados("image/webp",arquivo.read_bytes())}" alt="{escape(alt)}">'

    def cena(self,c):
        """`bonecos`: [pose, esquerda %, largura %]. `objeto`: [desenho, centro %, largura %]."""
        partes=[f'<svg class="fundo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><use href="#f-{c.get("fundo","casa")}" width="1600" height="900"/></svg>']
        self.usadas.add('fundo:'+c.get('fundo','casa'))
        for nome,x,w in c['bonecos']:
            partes.append(f'<i style="left:{x}%;width:{w}%">{self.boneco(nome)}</i>')
        if c.get('objeto'):
            nome,x,w=c['objeto']
            partes.append(f'<div class="objeto" style="left:{x}%;width:{w}%">{self.desenho(nome)}</div>')
        return '<div class="cena">'+''.join(partes)+'</div>'

    def bloco(self,b):
        t,tx=b['t'],self.texto
        if t=='texto': return ''.join(f'<p style="margin:0 0 10px">{tx(p)}</p>' for p in b['p'])
        if t=='titulo': return f'<h3 class="secao">{tx(b["texto"])}</h3>'
        if t=='quadrinhos':
            quadros=[]
            for n,q in enumerate(b['quadros'],1):
                falas=''.join(f'<div class="balao {lado}"><b>{quem}</b>{escape(fala)}</div>' for quem,fala,lado in q.get('falas',[]))
                legenda=f'<div class="legenda">{tx(q["legenda"])}</div>' if q.get('legenda') else ''
                quadros.append(f'<div class="quadro"><span class="num">{n}</span><div class="falas">{falas}</div>{self.cena(q)}{legenda}</div>')
            return f'<div class="quadrinhos {b.get("colunas","dois")}">'+''.join(quadros)+'</div>'
        if t=='passos':
            return f'<ol class="passos{" grande" if b.get("grande") else ""}">'+''.join(f'<li><div><h3>{tx(a)}</h3><p>{tx(c)}</p></div><i>{self.desenho(i)}</i></li>' for i,a,c in b['itens'])+'</ol>'
        if t=='comparar':
            lados=[]
            for x in b['lados']:
                bom=bool(x.get('bom'))
                fig=f'<div class="desenho" style="max-width:{x.get("largura",165)}px">{self.desenho(x["desenho"])}</div>' if x.get('desenho') else f'<i class="icone">{self.desenho(x["icone"])}</i>' if x.get('icone') else ''
                lados.append(f'<div class="lado{" bom" if bom else ""}"><span class="selo">{tx(x["selo"])}</span>{fig}<p>{tx(x["texto"])}</p></div>')
            return '<div class="comparar">'+''.join(lados)+'</div>'
        if t=='cartoes':
            saida=[]
            for i,a,c in b['itens']:
                fig=self.boneco(i) if i in POSES else f'<i>{self.desenho(i)}</i>' if i else ''
                saida.append(f'<div class="cartao{" largo" if b.get("largo") else ""}">{fig}<h3>{tx(a)}</h3><p>{tx(c)}</p></div>')
            return f'<div class="cartoes {b.get("colunas","tres")}{" grande" if b.get("grande") else ""}">'+''.join(saida)+'</div>'
        if t=='onde':
            return f'<div class="onde{" dois" if len(b["itens"])==2 else ""}">'+''.join(f'<div><b>{r}</b>{tx(x)}</div>' for r,x in zip(b.get('rotulos',['Em casa','Na escola','Na tela']),b['itens'],strict=True))+'</div>'
        if t=='dica':
            return f'<div class="dica"><i>{self.desenho(b.get("icone","estrela"))}</i><div><b>{tx(b.get("titulo","Pra experimentar"))}</b>{tx(b["texto"])}</div></div>'
        if t=='helena':
            return f'<div class="helena">{self.boneco(b.get("pose","helena-fala"))}<div>{tx(b["texto"])}</div></div>'
        if t=='tabela':
            cab=b['cab']
            linhas=''.join('<tr>'+''.join(f'<td data-r="{escape(cab[i])}">{self.celula(x)}</td>' for i,x in enumerate(l))+'</tr>' for l in b['linhas'])
            return f'<table class="tabela{" trocar" if b.get("trocar") else ""}"><thead><tr>'+''.join(f'<th>{tx(x)}</th>' for x in cab)+'</tr></thead><tbody>'+linhas+'</tbody></table>'
        if t=='guarda':
            partes=f'<div class="partes"><div><b>A sua parte</b>{tx(b["sua"])}</div><div><b>A parte do seu filho</b>{tx(b["dele"])}</div></div>' if b.get('sua') else ''
            sinal=f'<p class="sinal">{tx(b["sinal"])}</p>' if b.get('sinal') else ''
            return f'<div class="guarda"><h3>{tx(b.get("titulo","Guarda assim"))}</h3><p>{tx(b["texto"])}</p>{partes}{sinal}</div>'
        if t=='frases': return '<div class="frases">'+''.join(f'<span>{escape(x)}</span>' for x in b['itens'])+'</div>'
        if t=='troca': return f'<div class="troca"><div>{escape(b["de"])}</div><b aria-hidden="true">→</b><div>{escape(b["para"])}</div></div>'
        if t=='regua': return '<div class="regua">'+''.join(f'<div>{a}<span style="width:{w}%">{c}</span></div>' for a,c,w in b['itens'])+'</div>'
        if t in ('semana','ciclo'):
            return f'<div class="{t}">'+''.join(f'<div>{"<i>"+self.desenho(x[2])+"</i>" if len(x)>2 else ""}<b>{tx(x[0])}</b>{tx(x[1])}</div>' for x in b['itens'])+'</div>'
        if t=='telas':
            return '<div class="telas">'+''.join(f'<div class="tela">{self.tela(k,a)}<div class="txt" data-n="{n}"><h3>{tx(a)}</h3><p>{tx(c)}</p></div></div>' for n,(k,a,c) in enumerate(b['itens'],1))+'</div>'
        if t=='fotos':
            return f'<div class="fotos {b.get("colunas","tres")}">'+''.join(f'<figure>{self.tela(k,a)}<figcaption><b>{tx(a)}</b>{tx(c)}</figcaption></figure>' for k,a,c in b['itens'])+'</div>'
        if t=='marca':
            familia=b.get('qual')=='familia'
            logo=ROOT/('packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-claro.svg' if familia else 'packages/community-kids/public/marca/sistema-zero-kids-horizontal-fundo-claro.svg')
            return f'<img class="marca-do-app" src="{dados("image/svg+xml",logo.read_bytes())}" alt="Sistema Zero {"Família" if familia else "Kids"}">'
        if t=='pergunta':
            sim,nao=b.get('rotulos',['Bom sinal','Procure outra'])
            return ''.join(f'<div class="pergunta"><b>{tx(q)}</b><div><p class="sim"><strong>{sim}</strong>{tx(s)}</p><p class="nao"><strong>{nao}</strong>{tx(n)}</p></div></div>' for q,s,n in b['itens'])
        if t=='caminho':
            linhas=[]
            for ask,do,como in b['itens']:
                linhas.append(f'<div><div class="ask">{tx(ask)}</div><div class="go">Sim<b aria-hidden="true">→</b></div><div class="do"><b>{tx(do)}</b>{tx(como)}</div></div>')
            return '<div class="caminho">'+'<p>Não ↓</p>'.join(linhas)+'</div>'
        if t=='escada': return '<div class="escada">'+''.join(f'<div><strong>{tx(a)}</strong> {tx(c)}</div>' for a,c in b['itens'])+'</div>'
        if t=='tabuleiro': return f'<div class="tabuleiro">{self.desenho(b["desenho"])}<div>'+''.join(f'<p style="margin:0 0 9px">{tx(p)}</p>' for p in b['p'])+'</div></div>'
        if t=='quatro':
            lugares=[('arvorerio','Árvore com água'),('pedrario','Pedra com água'),('arvore','Árvore sem água'),('pedra','Pedra sem água')]
            return '<div class="quatro">'+''.join(f'<div>{icone(k)}{x}</div>' for k,x in lugares)+'</div>'
        if t=='interesses': return '<div class="barra"><a class="acao" href="mapa-de-interesses.pdf" target="_blank" rel="noopener">Ver os 84 interesses para imprimir</a></div>'
        if t=='indice': return self.indice(b['de'],b['ate'])
        raise ValueError('Bloco desconhecido: '+t)

    def celula(self,x):
        # `#busca Texto` põe o desenho antes do texto.
        m=re.match(r'#([\w-]+) (.*)',x,re.S)
        return '<span class="com-icone">'+self.desenho(m[1])+'<span>'+self.texto(m[2])+'</span></span>' if m else self.texto(x)

    def indice(self,de,ate):
        from itertools import groupby
        saida=[]
        for n,grupo in groupby([p for p in self.paginas if de<=p['n']<=ate or ate==10 and p['id']=='consultar'],key=lambda p:p['n']):
            links=''.join(f'<a class="mapa-link" data-pagina="{self.numero[p["id"]]}" href="#{p["id"]}"><b>{self.numero[p["id"]]}</b>{escape(p.get("curto",p["title"]))}</a>' for p in grupo)
            saida.append(f'<section><h3>{f'Aula {n}' if n else 'No fim'}</h3>{links}</section>')
        return '<div class="indice">'+''.join(saida)+'</div>'

    def abertura(self,p):
        a=p['abertura']
        return (f'<section class="page abre" id="{p["id"]}">{self.cena(a["cena"])}<div class="content texto"><span class="aula">Aula {p["n"]}</span>'
                f'<h2>{escape(p["title"])}</h2><p class="vai">Neste capítulo, você vai entender</p><ul>'+''.join(f'<li>{escape(x)}</li>' for x in a['vai'])+'</ul></div>')

    def sprites(self):
        poses={k:POSES[k] for k in sorted(self.usadas) if k in POSES}
        desenhos=json.loads(subprocess.check_output(['bun',str(HERE/'bonecos.ts')],input=json.dumps(poses).encode()))
        saida=[]
        for nome,svg in desenhos.items():
            caixa=re.search(r'viewBox="([^"]+)"',svg)[1]
            saida.append(f'<symbol id="b-{nome}" viewBox="{caixa}">'+re.sub(r'^.*?<svg[^>]*>|</svg>\s*$','',svg,flags=re.S)+'</symbol>')
        for chave in sorted(self.usadas):
            if not chave.startswith('fundo:'): continue
            nome=chave[6:]
            svg=re.sub(r'<\?xml[^>]*>|<title.*?</title>|<desc.*?</desc>','',FUNDOS[nome].read_text('utf8'),flags=re.S)
            caixa=re.search(r'viewBox="([^"]+)"',svg)[1]
            miolo=re.sub(r'^.*?<svg[^>]*>|</svg>\s*$','',svg,flags=re.S)
            # Do lado de cá da porta, a maçaneta ficava na altura da orelha do pai e parecia um brinco.
            if nome=='casa': miolo=miolo.replace('cx="1555"','cx="1752"').replace('cx="1553"','cx="1750"')
            miolo=re.sub(r'\bid="([^"]+)"',rf'id="{nome}-\1"',miolo)
            miolo=re.sub(r'url\(#([^)]+)\)',rf'url(#{nome}-\1)',miolo)
            miolo=re.sub(r'href="#([^"]+)"',rf'href="#{nome}-\1"',miolo)
            saida.append(f'<symbol id="f-{nome}" viewBox="{caixa}" preserveAspectRatio="xMidYMax slice">{miolo}</symbol>')
        return '<svg class="sprites" aria-hidden="true">'+''.join(saida)+'</svg>'
