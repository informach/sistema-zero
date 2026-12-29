"""Ilustrações conceituais nativas: objetos, movimentos e relações, não ícones decorativos."""
import html,math,base64
from functools import lru_cache
from PIL import Image
from pathlib import Path
from projeto import REPO
from projeto import BASE
ZAPPY=(BASE/'ilustracoes/zappy.png').as_uri()
def e(s):return html.escape(str(s))
def text(x,y,s,size=27,color='#153E46',weight=800,anchor='middle'):
    return f'<text x="{x}" y="{y}" font-family="Nunito,sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{e(s)}</text>'
def rect(x,y,w,h,fill='#E8F6ED',r=24):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'
def arrow(x,y,w=100,color='#16849A'):
    head='m-17-15 17 15-17 15' if w>=0 else 'm17-15-17 15 17 15'
    return f'<path d="M{x} {y}h{w}{head}" stroke="{color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
def coin(x,y,r=27,fill='#FFC02E'):
    return f'<ellipse cx="{x+3}" cy="{y+r+8}" rx="{r*.9}" ry="7" fill="#143B45" opacity=".08"/><circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="#B8810D" stroke-width="2"/><circle cx="{x}" cy="{y}" r="{r*.72}" fill="none" stroke="#FFEA9F" stroke-width="3"/><path d="M{x-r*.12} {y-r*.3}v{r*.6}" stroke="#B8810D" stroke-width="4" stroke-linecap="round"/>'
def coins(x,y,n,cols=5,r=25):
    return ''.join(coin(x+(i%cols)*(r*2+14),y+(i//cols)*(r*2+18),r) for i in range(n))

def counted(role,x,y,n,cols=5,r=25):
    return f'<g data-count-role="{role}">'+coins(x,y,n,cols,r)+'</g>'

def juice(x,y):
    return f'<g data-object="suco" transform="translate({x} {y})"><path d="M-48-60h96L34 65h-68Z" fill="#FFCF67" stroke="#287E99" stroke-width="5"/><path d="M-42-25h84L31 60h-62Z" fill="#F4A52A"/><path d="m18-54 15-56h40" fill="none" stroke="#287E99" stroke-width="7" stroke-linecap="round"/><ellipse cy="-60" rx="48" ry="9" fill="#F9E4AD" stroke="#287E99" stroke-width="4"/></g>'
@lru_cache(maxsize=12)
def character_asset(band,boy):
    if band in ['faisca','explorador','construtor']:
        path=BASE/'ilustracoes'/('dede-canonico.webp' if boy else 'debinha-canonica.webp');paired=False
    elif band in ['inventor','arquiteto','visionario']:
        path=BASE/'ilustracoes/personagens-adolescentes.png';paired=True
    else:path=BASE/'ilustracoes/personagens-adultos.png';paired=True
    with Image.open(path) as im:w,h=im.size
    return path.as_uri(),w,h,paired

def person(x,y,scale=1,shirt='#1B5CF3',skin=None,band='faisca'):
    boy=shirt=='#0B7A54';href,w,h,paired=character_asset(band,boy)
    view_width=w/2 if paired else w;view_x=0 if boy or not paired else w/2
    return f'<g transform="translate({x} {y}) scale({scale})"><svg x="-100" y="-90" width="200" height="260" viewBox="{view_x} 0 {view_width} {h}" preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href="{href}" width="{w}" height="{h}"/></svg></g>'
def pencil(x,y,scale=1):
    return f'<g transform="translate({x} {y}) rotate(-25) scale({scale})"><rect x="-13" y="-62" width="26" height="112" rx="6" fill="#FFC02E" stroke="#B8810D" stroke-width="2"/><path d="M-13 50 0 78 13 50" fill="#D5AC7A"/><path d="M-4 69 0 78 4 69" fill="#25323E"/><rect x="-13" y="-65" width="26" height="18" rx="5" fill="#F368A6"/><path d="M-3-42v84" stroke="#FFE393" stroke-width="5"/></g>'
def box(x,y,w=180,h=120,fill='#E6BA73'):
    return f'<g><path d="M{x} {y+20}l{w*.25}-25h{w}l-{w*.25} 25Z" fill="#F3D4A0"/><path d="M{x+w} {y+20}l{w*.25}-25v{h}l-{w*.25} 25Z" fill="#BA874B"/><rect x="{x}" y="{y+20}" width="{w}" height="{h}" rx="10" fill="{fill}"/></g>'
def building(x,y,label,kind='bank',scale=1):
    color='#16849A' if kind!='public' else '#0B7A54'
    return f'<g transform="translate({x} {y}) scale({scale})"><path d="M-86-12 0-70 86-12Z" fill="{color}"/><rect x="-80" y="-12" width="160" height="120" rx="9" fill="#D7E9F2"/>'+''.join(f'<rect x="{a}" y="8" width="22" height="80" rx="5" fill="white"/>' for a in [-58,-11,36])+f'<rect x="-91" y="100" width="182" height="19" rx="6" fill="{color}"/>'+text(0,158,label,25)+'</g>'
def calendar(x,y,label,day='?',scale=1):
    return f'<g transform="translate({x} {y}) scale({scale})">'+rect(-75,-65,150,145,'white',18)+f'<path d="M-75-28h150" stroke="#1B5CF3" stroke-width="32"/><path d="M-42-80v28m84-28v28" stroke="#1D443F" stroke-width="10" stroke-linecap="round"/>'+text(0,46,day,53)+text(0,119,label,24)+'</g>'
def graph(x,y,w=290,h=180):
    values=[100,110,121,133.1];mini=95;maxi=137
    pts=' '.join(f'{x+i*w/3},{y+h-(v-mini)/(maxi-mini)*h}' for i,v in enumerate(values))
    simple=' '.join(f'{x+i*w/3},{y+h-(v-mini)/(maxi-mini)*h}' for i,v in enumerate([100,110,120,130]))
    return f'<path d="M{x} {y}v{h}h{w+10}" stroke="#82949D" stroke-width="3" fill="none"/><polyline points="{simple}" fill="none" stroke="#1B5CF3" stroke-width="5" stroke-dasharray="10 7"/><polyline points="{pts}" fill="none" stroke="#0B7A54" stroke-width="6"/>'

FAISCA={
'dinheiro':('Na troca, Debinha dá fichas e recebe o lápis.','Quantas fichas ficaram na carteira?','Cinco → usa três → ficam duas.'),
'pagamentos':('Pagar pelo celular também tira fichas.','Quantas bolinhas ficaram na tela?','Cinco → paga duas → ficam três. O celular não faz ficha nova.'),
'necessidades':('Debinha escolhe pelo que quer fazer agora.','O que ajuda a desenhar? E a brincar no quintal?','Três fichas dão para uma coisa só.'),
'orcamento':('Usar menos fichas deixa mais fichas na carteira.','Sobrou mais antes ou agora?','Cinco → usa três → ficam duas. Cinco → usa duas → ficam três.'),
'precos':('É o mesmo lápis, com preços diferentes.','Qual barraca pede menos fichas?','Sol: duas fichas. Lua: três fichas. Compare por pares.'),
'metas':('Um pouco de cada vez até chegar à bola.','Quantos lugares ainda estão vazios?','Duas → quatro → seis.'),
'poupar':('A ficha nova veio de quem a colocou.','A caixa faz fichas sozinha?','Duas guardadas + uma colocada = três.'),
'risco':('Uma caixa abre hoje. A outra só abre depois de três dias.','Qual caixa ajuda quando a ficha é para hoje?','Relacione quando a caixa abre e quando a ficha é necessária.'),
'renda-fixa':('Emprestar não é dar: a ficha volta no dia combinado.','Para quem a ficha volta?','Entregar hoje e devolver no dia combinado são dois acontecimentos.'),
'titulos-publicos':('Quem recebe o empréstimo combina devolver.','Para onde a seta leva as fichas?','Indicar quem recebeu e quem combinou devolver; a caixa só guarda.'),
'acoes':('O cartão valia cinco. Talvez suba, talvez desça.','Onde o cartão vale menos? E onde vale mais?','Ninguém sabe com certeza o valor de amanhã.'),
'bolsa':('Uma coisa é o que se vende. Outra é o lugar.','Mostre o que está à venda e o lugar.','Na feira, quem vende encontra quem compra.')}

def scene(key,band):
    tiny=band=='faisca';young=band in ['faisca','explorador'];early=band in ['explorador','construtor'];W=960;H=620
    s=rect(0,0,W,H,'#F1F7F3',34)
    s+='<defs><filter id="shadow"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#173D4C" flood-opacity=".09"/></filter></defs>'
    # Toda cena mostra uma relação específica, com objetos e estados correspondentes.
    if key in ['dinheiro','pagamentos','orcamento']:
        start=10 if early and key=='pagamentos' else 8 if early and key=='orcamento' else 5
        used=4 if early and key=='pagamentos' else 5 if early and key=='orcamento' else 2 if key=='pagamentos' else 3;remain=start-used
        s+=rect(28,38,430,500,'white')+rect(500,38,430,500,'white')
        s+=text(244,90,'ANTES',26)+text(715,90,'DEPOIS',26)
        s+=person(135,245,.8,band=band)+counted('initial',225,192,start,3 if early else 2,25)+arrow(430,295,86)
        s+=box(557,342,215,105)+counted('remaining',587,353,remain,3,25)
        s+=pencil(797,220,1.1)+counted('spent',600,175,used,3,25)
        s+=text(258,468,f'{start} disponíveis',25)+text(710,310,'3 + 2 usadas' if early and key=='orcamento' else f'{used} usadas',25)+text(680,505,f'{remain} ficaram',28)
    elif key=='necessidades':
        s+=person(160,280,1.3,band=band)+rect(265,85,630,400,'white')
        if early:
            s+='<g data-object="protecao-chuva"><path d="m365 210 55-35 55 35 35 85-42 20-8-42v110h-80V273l-8 42-42-20Z" fill="#6BA8E5" stroke="#28618F" stroke-width="4"/><path d="M404 208h32v160" fill="none" stroke="white" stroke-width="6"/>'+''.join(f'<path d="m{x} 115-14 30" stroke="#16849A" stroke-width="7" stroke-linecap="round"/>' for x in [365,420,475])+'</g>'
        else:s+=f'<rect x="310" y="220" width="155" height="145" rx="12" fill="#EDF3F9"/><path d="M334 324q42-70 110-15" fill="none" stroke="#1B5CF3" stroke-width="9"/>'+pencil(578,235,1.15)
        s+=f'<circle cx="765" cy="255" r="65" fill="#F368A6"/><path d="M705 233q65-43 120 10m-70-52q-26 68 30 123" fill="none" stroke="white" stroke-width="7"/>'
        if early:s+=text(425,440,'PROTEÇÃO',28)+text(765,440,'BRINCAR',28)
        else:
            s+=text(592,428,'DESENHAR',31)+pencil(354,115,.55)
            s+=f'<path d="m372 150 13-13m-22-6 13-13" stroke="#D45437" stroke-width="8"/>'
    elif key=='precos':
        for cx,n,label in [(255,4 if early else 2,'A'),(705,3,'B')]:
            s+=rect(cx-190,45,380,470,'white')+text(cx,103,label,35)+(juice(cx,240) if early else pencil(cx,222,1.2))+counted('price-'+label.lower(),cx-(n-1)*38,410,n,4,29)
        if not tiny:s+=text(480,571,'Mesma quantidade • conferir outros custos',24)
    elif key=='metas':
        for i,n in enumerate([2,4,6]):
            cx=165+i*315;s+=rect(cx-136,72,272,425,'white')
            for j in range(6):s+=f'<circle cx="{cx-60+(j%2)*110}" cy="{205+(j//2)*88}" r="31" fill="{("#FFC02E" if j<n else "#E9EEF6")}" stroke="{("#B8810D" if j<n else "#B5C8CB")}" stroke-width="2"/>'
            s+=text(cx,127,['Começo','Mais duas','Mais duas'][i],26)+text(cx,465,str(n),38)
            if i<2:s+=arrow(cx+137,295,36)
        s+=text(480,562,'META: 6',32)
    elif key=='poupar':
        initial,addition=(3,2) if early else (2,1)
        s+=person(140,285,1.2,band=band)+box(337,257,250,165)+counted('initial',390,310,initial,3 if early else 2,33)+counted('addition',665 if early else 697,160,addition,2,33 if early else 38)+arrow(700,235 if early else 225,-100)
        s+=text(480,93,'GUARDAR',34)+text(717,280 if early else 250,'mais duas' if early else 'mais uma',25)+text(482,510,f'{initial} + {addition} = {initial+addition}',38)
    elif key in ['risco','garantias']:
        if key=='risco':
            s+=calendar(480,100,'PRECISA AMANHÃ','1',.9)
            s+=box(130,284,210,125,'#87BFAD')+box(604,284,210,125,'#9EB7E9')
            s+=f'<path d="M168 318v-48q64-70 110 0v48" stroke="#0B7A54" stroke-width="18" fill="none"/>'
            s+=f'<rect x="660" y="300" width="95" height="78" rx="13" fill="#46536E"/><path d="M680 300v-22a29 29 0 0 1 58 0v22" fill="none" stroke="#46536E" stroke-width="14"/>'
            s+=text(246,485,'Abre hoje',30)+text(722,485,'Só depois',30)
        else:
            s+=building(180,240,'Emissor')+f'<path d="M480 155 580 190v106q-6 87-100 127-94-40-100-127V190Z" fill="#D7EEDD" stroke="#0B7A54" stroke-width="8"/>'+text(480,287,'FGC',42)
            s+=coins(705,225,5,2,27)+text(730,435,'Produto + regras',25)+text(480,530,'Cobertura tem condições e limites',28)
    elif key in ['renda-fixa','titulos-publicos','cdb']:
        if key=='cdb':
            for x,label in [(170,'CDB: banco'),(480,'RDC: cooperativa'),(790,'Debênture: empresa')]:s+=building(x,230,label,scale=.9)
            s+=text(480,510,'Identificar quem assume o compromisso',29)
        else:
            s+=person(135,277,1.1,band=band)+coins(255,211,3,1,25)+arrow(325,260,210)
            s+=(person(710,260,1.25,shirt='#0B7A54',band=band)+text(710,525,'Dedé',28)) if tiny and key=='renda-fixa' else building(710,240,'Governo' if key=='titulos-publicos' else 'Quem recebeu','public' if key=='titulos-publicos' else 'bank',1.35)
            s+=rect(340,370,260,130,'white')+text(470,425,'COMBINADO',28)+text(470,467,'Quando devolve?',24)
            if not tiny and key=='titulos-publicos':s+=text(480,568,'Regra • prazo • fluxo de pagamentos',26)
    elif key=='acoes':
        for i,(n,label) in enumerate([(5,'Antes'),(4,'Pode diminuir'),(6,'Pode aumentar')]):
            cx=166+i*315;s+=rect(cx-134,60,270,440,'white')+text(cx,120,label,25)+coins(cx-55,205,n,2,25)+text(cx,466,str(n),39)
        if not tiny:s+=text(480,565,'Preço e distribuições entram no resultado',25)
    elif key=='bolsa':
        s+=rect(65,100,830,390,'#DBE9FA',30)+f'<path d="M48 130 480 45 912 130Z" fill="#1B5CF3"/>'
        s+=text(480,200,'Lugar da negociação' if tiny else 'B3: ambiente organizado',33)
        s+=person(245,325,.85,band=band)+person(730,325,.85,shirt='#0B7A54',band=band)
        s+=rect(400,252,160,120,'white')+text(480,326,'Cartão' if tiny else 'Ativo',31)+arrow(335,310,50)+arrow(580,310,50)
        if not tiny:s+=text(480,562,'Ibovespa: índice • fundos e ativos têm regras próprias',24)
    elif key in ['porcentagem','descontos']:
        n=10 if young or (early and key=='descontos') else 20;cols=5;size=56;gap=12;x0=150;y0=150;selected=n//2 if key=='porcentagem' or early else n//5
        for i in range(n):s+=f'<g data-portion="{"selected" if i<selected else "remaining"}">'+rect(x0+(i%cols)*(size+gap),y0+(i//cols)*(size+gap),size,size,'#FFC02E' if i<selected else '#C7DBEA',12)+'</g>'
        s+=text(320,95,'Um mesmo todo',31)+text(730,210,'Metade' if key=='porcentagem' else 'Parte retirada',34)
        s+=text(730,270,'50%' if key=='porcentagem' or early else '20%',58,color='#0B7A54')
        if key=='descontos' and young:
            s=rect(0,0,W,H,'#F1F7F3',34)+text(480,80,'10 ANTES',33)
            for i in range(10):s+=f'<g data-portion="{"selected" if i<5 else "remaining"}">'+coin(115+(i%5)*180,210+(i//5)*155,52,fill='#DFE7EC' if i<5 else '#FFC02E')+'</g>'
            s+=text(480,535,'5 saíram • 5 ficaram',34)
        elif key=='descontos':s+=text(480,552,'Preço: 10 • metade: 5 • final: 5' if early else 'Preço: 100 • desconto: 20 • final: 80',29)
        else:s+=text(480,552,'A parte depende do tamanho do todo',28)
    elif key in ['juros-simples','juros-compostos']:
        if young or band=='construtor':
            for i,label in enumerate(['Começo','Rodada 1','Rodada 2']):s+=text(280+i*270,95,label,29)
            rows=[('Simples',[10,11,12])] if key=='juros-simples' else [('Somar 2',[2,4,6]),('Dobrar',[2,4,8])] if band=='explorador' else [('Simples',[200,220,240]),('Composto',[200,220,242])]
            for row,(label,values) in enumerate(rows):
                y=145+row*210;s+=text(88,y+90,label,28)
                for i,n in enumerate(values):
                    cx=280+i*270;s+=rect(cx-112,y,225,160,'white')
                    if band=='explorador' and key=='juros-compostos':s+=counted(f'growth-{row}-{i}',cx-60,y+40,n,4,12)+text(cx,y+143,str(n),27)
                    else:s+=text(cx,y+103,str(n),53,color='#0B7A54' if row else '#1B5CF3')
                    if i<2:s+=arrow(cx+116,y+80,37)
            s+=text(480,580,'Acréscimo de uma ficha a cada rodada' if key=='juros-simples' else 'Modelo de brincadeira: regras para comparar.' if band=='explorador' else 'Modelo hipotético: 200 fichas • 10% por rodada',26)
        else:
            s+=graph(110,125,720,280)
            for i in range(4):s+=text(110+i*240,455,str(i),25)
            s+=text(480,510,'Períodos • capital inicial: 100 • taxa: 10%',25)
            s+=text(480,568,'Azul tracejado: simples • verde: composto',25)
    elif key in ['inflacao','retorno-real']:
        model=[(248,'Antes',10,2),(710,'Depois',10,5)] if early else [(248,'Antes',100,10),(710,'Depois',110,12)]
        for cx,label,cash,price in model:
            s+=rect(cx-200,65,400,430,'white')+text(cx,120,label,32)+text(cx,185,f'Saldo: {cash}',29)
            s+=f'<path d="M{cx-110} 285h220l-24 110h-172Z" fill="#D6EDE2" stroke="#0B7A54" stroke-width="5"/><path d="m{cx-70} 280 34-66m106 66-34-66" stroke="#0B7A54" stroke-width="8" stroke-linecap="round"/>'
            quantity=cash//price if early else 3
            for j in range(quantity):
                dx=(j-(quantity-1)/2)*(48 if early else 66)
                s+=f'<g data-item-unit="true" data-state="{label}"><circle cx="{cx+dx}" cy="306" r="{20 if early else 25}" fill="#F08C60"/><path d="m{cx+dx} 281 6-12" stroke="#0B7A54" stroke-width="5"/></g>'
            s+=text(cx,450,f'Cada item: {price}' if early else f'Mesma cesta: {price}',27)
            if early:s+=text(cx,485,f'Compra {quantity} itens',25)
        s+=text(480,562,'As mesmas 10 fichas. Quantos itens compram?' if early else 'Mais dinheiro. E a quantidade que pode comprar?',27)
    elif key in ['selic','indexadores','pib']:
        if key=='pib':
            s+=building(245,250,'Bens finais')+person(690,265,1.2,shirt='#0B7A54',band=band)+pencil(788,255,.8)+text(715,510,'Serviços',29)+text(480,565,'Produção em um território e período',29)
        else:
            s+=building(220,240,'Copom / BC' if key=='selic' else 'Referências de juros')+arrow(340,255,200)+calendar(725,255,'Selic' if key=='selic' else 'Preços: IPCA / IGP-M','%',1.35)
            s+=text(480,553,'Selic / CDI: juros • IPCA / IGP-M: preços',26)
    elif key=='poupanca':
        s+=box(100,280,180,125)+coins(135,315,3,3,25)+arrow(340,300,150)+calendar(705,275,'Data de aniversário','20',1.4)
        s+=text(480,115,'Sacar e receber rendimento são coisas diferentes',28)+text(480,557,'Conheça a regra e o período do depósito',28)
    elif key in ['credito','valor-tempo']:
        s+=f'<path d="M100 335h760" stroke="#7E9CA7" stroke-width="8"/>'
        labels=['Hoje','Mês 1','Mês 2'];values=['0','330','440'] if key=='valor-tempo' else ['Entrada','Parcela','Parcela']
        for i,(label,value) in enumerate(zip(labels,values)):
            x=160+i*320;s+=f'<circle cx="{x}" cy="335" r="18" fill="#1B5CF3"/>'+calendar(x,190,label,str(i),.85)+text(x,420,value,36)
        s+=text(480,548,'Cada valor precisa ficar na sua data',30)
    elif key=='digital':
        s+=rect(75,70,370,440,'white')+rect(510,70,370,440,'#FFF0DC')
        s+=pencil(260,215,1.1)+text(260,355,'Preço + entrega',31)+text(260,420,'Conferir o total',25)
        s+=text(696,190,'!',80,color='#B55A00')+text(696,294,'Pede um código?',30)+text(696,355,'Pare e peça apoio.',29)
    elif key=='prova':
        s+=rect(100,75,760,430,'white')+text(480,150,'O que a pergunta quer descobrir?',33)
        s+=coins(275,270,5,5,34)+text(480,395,'5 − 3 = 2',55,color='#0B7A54')+text(480,455,'O que saiu? O que ficou?',28)
    else:
        number=int(key.rsplit('-',1)[-1]) if key.rsplit('-',1)[-1].isdigit() else 1
        s+=person(170,285,1.2,shirt='#0B7A54' if number%2==0 else '#1B5CF3',band=band)+rect(315,100,550,370,'white')+text(590,180,'OBSERVAR',34)+arrow(430,260,250)+text(590,330,'APOIAR',34)+text(590,420,'TESTAR OUTRO CASO',29)
    # Mascote é apoio de companhia e não encobre a relação ou as quantidades.
    if tiny:s+=f'<image href="{ZAPPY}" x="825" y="498" width="118" height="118"/>'
    return f'<svg class="cena-didatica" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{e(FAISCA[key][2] if tiny and key in FAISCA else "Representação visual do conceito: "+key)}">{s}</svg>'

def captions(key,profile,part):
    band=profile['slug']
    if band=='faisca':
        main,question,description=FAISCA[key]
        return dict(main=main,question=question,example='',adult=description,maxWords=35)
    paragraphs=part['script'].split('\n\n')
    if band in ['explorador','construtor'] and key=='dinheiro':
        return dict(main='Neste desenho, há 5 fichas e o lápis custa 3. Após a troca, ficam 2.',example='As fichas usadas mudam de mãos. Confira o que permaneceu.',question='Mostre o pagamento e o que ficou.',adult='A imagem apresenta outro exemplo concreto de pagamento; o vídeo também apresenta a troca direta de objetos.',maxWords=85 if band=='explorador' else 130)
    if band in ['explorador','construtor'] and key=='descontos':
        return dict(main='Neste exemplo, o preço é 10 fichas. Retirar a metade tira 5; ficam 5 para pagar.',example='Desconto e preço final são iguais aqui porque o preço foi dividido ao meio.',question='Se a parte retirada mudar, os dois valores continuam iguais?',adult='Relacionar cada grupo ao valor inicial, ao desconto e ao valor pago; retomar a nova base em outro exemplo do vídeo.',maxWords=85 if band=='explorador' else 130)
    if band=='explorador' and key=='juros-compostos':
        return dict(main='Duas trilhas começam com 2 fichas cada uma.',example='Em cima, entram sempre 2: 2, 4, 6. Embaixo, o grupo dobra, como uma bola de neve: 2, 4, 8. As regras servem para comparar o que entra.',question='Em qual trilha a quantidade que entra também mudou?',adult='Modelo com poucas peças, sem exigir porcentagem ou fórmula. As regras de brincadeira não descrevem rendimentos reais.',maxWords=85)
    if band=='construtor' and key=='juros-compostos':
        # Números diferentes dos do vídeo e do Faça você (100, 110, 120 e 121), para a apostila não dar a resposta.
        return dict(main='Neste exemplo da apostila, comparamos 200 fichas e uma taxa hipotética de 10% por rodada, sem novos depósitos.',example='Nos dois casos, a primeira rodada termina em 220. Depois, são 240 no simples e 242 no composto, como uma bola de neve. Observe a base de cada acréscimo.',question='Qual foi a base do segundo acréscimo em cada regra?',adult='Exibir um período de cada vez; este modelo usa outros números, diferentes dos do vídeo e da atividade.',maxWords=130)
    # Frases completas curtas preservam relações; o vídeo contém a explicação integral.
    sentence=lambda s: __import__('re').split(r'(?<=[.!?])\s+',s)[0]
    if band=='explorador':
        main=sentence(paragraphs[0]);example=sentence(paragraphs[-1])
        return dict(main=main,example=example,question='Mostre o que mudou. Depois, explique sua escolha.',adult='Leitura compartilhada e resposta por fala, apontar, desenho ou comunicação assistida.',maxWords=85)
    if band=='construtor':
        return dict(main=' '.join(sentence(x) for x in paragraphs[:2]),example=sentence(paragraphs[-1]),question='Qual dado sustenta sua resposta? Mostre com uma representação.',adult='Ligar imagem, tabela e conta; oferecer uma representação nova de cada vez.',maxWords=130)
    return None

def case_diagram(key,p):
    n=p['units'];v=p['price'];a=p['initial'];g=p['goal']
    cases={
    'dinheiro':[('Disponível',n),('Pagamento',v),('Ficou',n-v)],
    'pagamentos':[('Na conta',n),('Saiu por Pix',v),('Novo saldo',n-v)],
    'orcamento':[('Entradas',n),('Duas saídas',int(n*.4)+int(n*.3)),('Saldo',n-int(n*.4)-int(n*.3))],
    'precos':[('A, com entrega',v+6),('B, com entrega',v+4)],
    'metas':[('Meta',g),('Já existe',a),('Falta',g-a)],
    'porcentagem':[('Todo',v),('Metade',v/2),('Um quarto',v/4)],
    'descontos':[('Preço',v),('Metade retirada',v/2),('Preço final',v/2)],
    'juros-simples':[('Capital',n),('Um período',n*1.1),('Dois períodos',n*1.2)],
    'juros-compostos':[('Capital',n),('Um período',n*1.1),('Dois períodos',n*1.21)],
    'credito':[('À vista',n),('Total parcelado',n+20),('Diferença nominal',20)]}
    rows=cases.get(key)
    if not rows:return ''
    maximum=max(x[1] for x in rows);s=rect(0,0,960,240,'#F1F7F3',22)
    for i,(label,value) in enumerate(rows):
        y=48+i*64;s+=text(260,y+12,label,27,anchor='end')+rect(285,y-15,430*value/maximum,34,['#1B5CF3','#D49B19','#0B7A54'][i],10)+text(890,y+12,'R$ '+f'{value:.2f}'.replace('.',','),27,anchor='end')
    return '<svg class="case-diagram" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 240" role="img" aria-label="Dados do exemplo resolvido: '+e('; '.join(label+' '+str(value) for label,value in rows))+'">'+s+'</svg>'
