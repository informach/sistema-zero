"""Índice da preparação e material para revisão no navegador."""
from html import escape
from ilustracoes import icone

def montar(prod,aulas,clips,font,logo,portrait,put):
    css=font+"""
*{box-sizing:border-box}body{margin:0;background:#f1f5fc;color:#142746;font:600 1.05rem/1.48 Nunito,sans-serif;overflow-wrap:anywhere}
main{max-width:1090px;margin:auto;padding:clamp(12px,3vw,38px)}header{border-radius:30px;background:#0a2453;color:white;position:relative;isolation:isolate;overflow:hidden;padding:clamp(20px,4vw,46px)}
h1,h2,h3{font:800 1.58rem/1.08 'Baloo 2',sans-serif;margin:.5em 0;color:#072c6d;text-wrap:balance}
h1{font-size:clamp(2rem,5.4vw,3.8rem);color:white;max-width:17ch}em{font-style:normal;color:#ffcf55}
h2{font-size:1.96rem;margin-top:1.2em}p{margin:.7em 0}header p{max-width:min(45ch,65%)}@media(max-width:960px){header p{max-width:100%}}header .marca{width:155px;max-width:100%}
header .rosto{background:#fff1c8;position:absolute;width:27%;right:4%;bottom:-7%;z-index:-1;aspect-ratio:1;border-radius:50%;border:7px solid #ffcb4a}
header .rosto img{width:100%;height:100%;object-fit:contain}
a{font-weight:800;text-underline-offset:.2em;color:#1042a2;display:inline-flex;align-items:center;justify-content:center;padding:.55rem .8rem;min-height:46px;border-radius:14px;line-height:1.26;background:#eaf1ff;text-decoration:none}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}header a:first-child{background:#ffcf55;color:#162747}
a:hover{text-decoration:underline}a:focus-visible{outline:4px solid #0a83c4;outline-offset:3px}
ol{padding:0;list-style:none;display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
ol a{background:white;color:#0a306c;height:100%;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;padding:15px;gap:10px;border-bottom:4px solid #a6c5fb}
ol span{color:#365276;font-size:.91rem}
section{display:grid;gap:16px;grid-template-columns:1fr 1fr}
article{display:flex;flex-direction:column;position:relative;background:white;border:1px solid #d8e3f2;border-radius:24px;padding:clamp(16px,2.5vw,27px)}
.k{font-size:.85rem;color:#304c76;letter-spacing:.035em;font-weight:800;text-transform:uppercase;display:flex;align-items:center;gap:14px}
svg{width:68px;flex:none;border-radius:18px;background:#fff3d4;padding:5px}article:nth-child(even) svg{background:#dcf5ed}
article p{margin:0 0 .85em}article nav{margin-top:auto}article a:first-child{background:#104bbd;color:white}
footer{margin:25px 0;padding:20px;border-radius:22px;background:#fff3d4}footer a{background:white}
@media(max-width:960px){ol{grid-template-columns:repeat(2,1fr)}ol li:last-child{grid-column:1/-1}header .rosto{display:none}}
@media(max-width:680px){section,ol{grid-template-columns:1fr}ol a{flex-direction:row;flex-wrap:wrap;justify-content:space-between;align-items:center;padding:11px 15px}article nav a{flex:1 1 82px}nav a{flex:auto}}
"""
    topo='''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Transformando o vilão em aliado • Percurso</title>'''
    h=[topo+'<style>'+css+'</style><main id="inicio"><header><img class="marca" src="'+logo+'" alt="Sistema Zero Família"><div class="rosto"><img src="'+portrait+'" alt=""></div>',
       '''<h1>Transformando <em>o vilão em aliado</em></h1><p>O que desperta a curiosidade do seu filho? Descubra como aproveitar esse interesse pra ajudar ele a pensar, fazer escolhas e mostrar as próprias ideias.</p>
       <nav><a href="ensaio.html#1">Começar pela aula 1</a><a href="../leitura.html">Ler o curso</a><a href="../index.html">Praticar</a></nav></header>
       <h2>Como uma ideia leva à outra</h2><p>Abra cada passo na fala da Helena. Se precisar parar, salve a página da cena nos favoritos. Nas práticas, experimente “E se a situação mudar?” para testar outra decisão.</p><ol>''']
    for i,(label,alvo,t) in enumerate([('A tela é mesmo a vilã?','1','Na cozinha do Júlio'),('Dá pra tirar as telas?','1-3','Um dia sem telas'),('A tela como ferramenta','1-5','O fogo e os cuidados com o uso'),('Como a criança aprende?','2','O que ela precisa decidir'),('Cada uso na família','3','Assistir, jogar, comunicar, pesquisar e criar')],1):
        h.append(f'<li><a href="ensaio.html#{alvo}">{i}. {label}<span>{t}</span></a></li>')
    h.append('</ol><h2>Dez aulas pra experimentar em casa</h2><section>')
    casos=[
     ('panela','Júlio prepara o jantar enquanto Dedé assiste a um vídeo. O que a chama do fogão ajuda a entender sobre o celular?','Veja o que o Dedé mostrou ao pai. Registre no mapa os interesses do seu filho e o que ele costuma fazer nas telas.'),
     ('mochila','O que o seu filho precisa lembrar enquanto resolve outro problema? E como o celular ajudou a Debinha a descobrir por que a cabana caiu?','Guarde dois itens na cabeça. Descubra o que acontece quando um imprevisto pede sua atenção.'),
     ('jogar','Seu filho quer levar o carro até a bandeira. Como ajudar sem tomar o controle?','Experimente fazer junto, dar uma pista ou escolher um jogo que ajude seu filho a testar o caminho.'),
     ('aviao','Pra Júlio, os dois aviões parecem iguais. O Dedé mostra onde olhar. Em outra hora, a Debinha tenta adivinhar quem pegou a meia.','Experimente entrar na conversa a partir do que seu filho já assiste.'),
     ('jogar','No jogo do avião, o Dedé pilota e o Júlio lê o mapa. E quando o carro sai da pista bem na curva?','Veja quando jogar junto, quando dar uma pista e como escolher um jogo que já orienta.'),
     ('chamada','O Dedé ensina a avó a dobrar um avião de papel, numa chamada. “Que pedacinho, meu filho?” O que faltou na explicação?','Veja como ajudar numa conversa pela tela com tempo, na correria e quando você não tá perto.'),
     ('busca','Por que o avião deixa um risco branco no céu? O Dedé e o Júlio não sabem. E o vídeo do avião mais rápido do mundo mostra um só.','Pesquise junto, faça a pergunta certa e saiba onde ele pode treinar sozinho.'),
     ('desenho','Um gato de pelúcia precisa sumir do vídeo. A seta do mapa, no tablet, ficou entre dois portões. E um bichinho verde vai parar num jogo.','Ajude uma ideia do seu filho a existir, sem que ela vire sua.'),
     ('dino','A Debinha quer fazer um jogo de achar o coelho. E se a pessoa tocar na toca errada, o que acontece? Nessa parte, ela não tinha pensado.','Crie uma rodada de um jogo, teste e sinta na pele o que seu filho exercita quando inventa o dele.'),
     ('coracao','Um sábado com tempo, uma terça-feira corrida e um dia em que não dá pra parar. O mesmo pedido do Dedé, e um jeito de ajudar pra cada um.','Responda cinco perguntas e escolha a primeira ideia pra experimentar em casa.')]
    for n,(a,(fig,hist,acao)) in enumerate(zip(aulas,casos,strict=True),1):
        s=sum(x['duracaoEstimadaS'] for x in clips if x['aula']==n)
        h.append(f'''<article id="a{n}"><div class="k">{icone(fig)} Aula {n} · cerca de {round(s/60)} min</div>
        <h3>{escape(a['titulo'])}</h3><p>{hist}</p><p><strong>{escape(a['pratica'])}</strong><br>{acao}</p>
        <nav><a href="ensaio.html#{n}">Ver cenas</a><a href="../leitura.html#a{n}">Ler aula</a><a href="../index.html#{n if n<10 else 'plano'}">{"Praticar" if n<10 else "Meu plano"}</a></nav></article>''')
    h.append('''</section><footer><h3>Na hora em que você precisar</h3><p>Os exemplos por idade ajudam a escolher uma fala. Se a criança só quer descansar, o convite pode ficar pra depois.</p>
    <nav><a href="../guia.html">Exemplos por idade</a><a href="../apostila.html">Apostila digital</a><a href="../apostila.pdf">PDF preenchível</a><a href="../certificado-modelo.pdf">Certificado modelo</a><a href="../pesquisa.html">Pesquisa</a><a href="#inicio">Início</a></nav></footer></main></html>''')
    put(prod/'percurso.html',''.join(h))
    put(prod/'aberturas.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Aberturas</title><a href="percurso.html">Escolher uma aula</a><script>location.replace("percurso.html")</script></html>')
    fonte=prod.parent/'pesquisa.md'
    if fonte.exists():
        import markdown
        body=markdown.markdown(fonte.read_text(encoding='utf8'))
        for n in range(1,11):
            body=body.replace(f'<h3>Aula {n}.',f'<h3 id="fonte{n}">Aula {n}.')
        put(prod.parent/'pesquisa.html',topo.replace('Percurso','Pesquisa')+'<style>'+css+'main{max-width:820px}h1{color:#092c66}main ol{display:block;list-style:decimal;padding-left:1.4em}main ol li{margin:0 0 1em}main h3{scroll-margin-top:1em}main p a,main li a{display:inline;padding:0;background:none;text-decoration:underline}</style><main><a href="producao-flat2d/percurso.html">Voltar ao curso</a>'+body+'</main></html>')
