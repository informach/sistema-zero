"""Acende e apaga. Tempos do áudio já alinhado, incluindo a margem inicial de corte."""
from arte_barra_estudio import CONFIRMAR, ENVIAR
from arte_cena_viva import CASA
from arte_oi_gato import CENA_EM, K
from receita_cena_viva import ClipeJogo, GUIA, lisa, quadro
from receita_estrela import t, corte, anel, mov, mao, verificar, alvo
from receita_trilha import salto

A = 'acende-e-apaga'
ID = 'criacao-de-jogos-faisca-a05-p0'
D = 'debinha-crianca'
H = 'helena'


def clipe(familia=False, zappy=False):
    atores=[dict(id=H,x=295,y=78,escala=1.14)]
    if familia:
        atores.append(dict(id=D,x=712,y=187,escala=.99))
    if zappy:
        atores.append(dict(id='zappy',x=1230,y=192,escala=1.08))
    k=ClipeJogo('faisca-fin-quarto',atores)
    k.r['esperaViva']=True
    return k


def fechar(k,parte,acao,id):
    if parte in (4,5):
        # A mesma mesa e os mesmos blocos já montados persistem nos cortes do Estúdio.
        for nome in ['moldura','base','palco','cena','ator-lampada','bloco-inicio','bloco-apaga','bloco-toque','bloco-acende']:
            itens=[p for p in k.r['pecas'] if p['id'].rsplit('-',1)[0]==nome]
            primeiro=itens[0]
            primeiro.pop('ate',None)
            for p in itens[1:]:
                k.cenas[int(p['id'].split('-')[-1])-1].ids.remove(p['id'])
                k.r['pecas'].remove(p)
                for cena in k.cenas:
                    for plano in cena.planos:
                        if plano['alvo']==p['id']:
                            plano['alvo']=primeiro['id']
    k.r['situacoes']=[dict(acao=acao,ilustracao=id)]
    k.fechar(ID+str(parte))


def parte1():
    k=clipe(True)
    k.r['dialogos']=[dict(ator=D,fala='Cadê o meu chinelo neste escuro?',tomada='fala-debinha-luz-1')]
    c=k.cena(None,t(32.71),elenco=[H,D])
    c.peca('fundo','parede',0,0,fundoIntegral=True,frente=False,ate=t(2.11),seca=True)
    c.peca('fundo-quarto','luz-quarto',0,0,fundoIntegral=True,frente=False,de=t(2.11),seca=True)
    c.peca('painel-chinelo','luz-chinelo',1072,798,frente=False)
    for i,(a,b) in enumerate([(2.11,14.37),(27.92,29.07)]):
        c.peca('painel-noite'+str(i),'luz-noite',0,0,fundoIntegral=True,frente=False,de=t(a),ate=t(b),seca=True)
    for i,(a,b) in enumerate([(2.11,14.37),(14.37,27.92),(27.92,29.07),(29.07,32.71)]):
        if i%2:
            c.peca('painel-clara'+str(i),'luz-clara',0,0,frente=False,fundoIntegral=True,de=t(a),ate=t(b),seca=True)
        c.peca('painel-botao'+str(i),'luz-botao'+str(i%2),881,464,.82,frente=False,de=t(a),ate=t(b),seca=True)
    c.plano('medio-da-professora',H,1.91,960,325,ate=t(2.11),atores=[(H,960,50,1.16),(D,1760,187,.99)])
    c.plano('conjunto',H,de=t(2.11),ate=t(5.54))
    c.plano('proximo',D,*quadro(k,710,360,563),de=t(5.54),ate=t(8.31),atores=[(H,125,78,1.14)])
    c.plano('conjunto',H,*quadro(k,602,431,1200),de=t(8.31),ate=t(12.02))
    c.plano('proximo',D,*quadro(k,810,448,812),de=t(12.02),ate=t(14.86),atores=[(H,125,78,1.14)])
    c.plano('conjunto',H,de=t(14.86),ate=t(22.31))
    c.plano('proximo','painel-chinelo',*quadro(k,1219,788,835),de=t(22.31),ate=t(23.91))
    c.plano('conjunto',D,de=t(23.91),ate=t(26))
    c.plano('conjunto',D,*quadro(k,1108,465,1500),de=t(26),ate=t(30.27))
    c.plano('conjunto',H,de=t(30.27))
    c.peca('contorno-achou','contorno-redondo',1033,710,2.4,de=t(22.35),ate=t(25.61),seca=True,bordaLivre=True)
    k.gesto(H,.1,'aceno',.81)
    k.gesto(H,t(2.7),'apresentar',1.25)
    k.gesto(D,t(2.31),'cara-preocupada',11.91)
    k.gesto(D,t(5.87),'olhar',1.66,'painel-chinelo-1')
    k.gesto(H,t(8.63),'cara-curiosa',2.78)
    k.gesto(D,t(14.15),'pressionar',.74,'painel-botao0-1')
    k.som(t(14.37),'clique',.68)
    k.gesto(D,t(14.84),'cara-surpresa',1.41)
    k.gesto(D,t(16.73),'cara-curiosa',5.56)
    k.gesto(H,t(19.33),'e-agora',1.32,junto=True)
    k.gesto(H,t(20.71),'cara-curiosa',1.42,junto=True)
    k.som(t(22.47),'sinal',.38)
    k.gesto(D,t(23.92),'cara-feliz',1.89)
    k.gesto(D,t(24.35),'pular',.7)
    k.gesto(H,t(30.49),'apresentar',1.56)
    c=k.cena(t(32.71),None,elenco=[H])
    lisa(c)
    c.peca('jogo-pronto','luz-pronto',676,116,1.2)
    pos=lambda x,y:(676+1.2*(CENA_EM[0]+K*CASA[0]*(x+.5)),116+1.2*(CENA_EM[1]+K*CASA[1]*(y+.5)))
    for nome,x,y in [('lampada',4,1),('gato',1,2)]:
        px,py=pos(x,y)
        a,b=px-55*K*1.2,py-54*K*1.2
        c.peca('ator-'+nome,'ator-'+nome,a,b,K*1.2,**(dict(mover=salto(a,b,a,b,82,t(45.16),.56)) if nome=='gato' else {}))
    c.peca('ator-escuro','luz-escuro',676+1.2*CENA_EM[0],116+1.2*CENA_EM[1],1.2*K,de=t(39.08),ate=t(44.14),seca=True)
    c.peca('contorno-bandeira','contorno-redondo',683,116,1,de=t(37.74),ate=t(39.28),seca=True)
    x,y=pos(4,1)
    c.peca('contorno-lampada','contorno-redondo',x-71,y-71,1.18,de=t(41.43),ate=t(44.34),seca=True)
    c.mao(t(37.72),(t(39.08),(743,176),True),(t(39.9),(430,920),False),(t(44.14),(x,y),True),sai=t(44.33))
    c.plano('conjunto',H,ate=t(37.52))
    c.plano('proximo','jogo-pronto',*quadro(k,1212,478,1380),de=t(37.52),ate=t(46.13))
    c.plano('conjunto',H,de=t(46.13))
    k.gesto(H,t(33.58),'apontar-d',1.38,'ator-lampada-2')
    k.gesto(H,t(46.61),'apresentar',1.35)
    fechar(k,1,'Encontrar o chinelo junto à cama depois de acender a luz','painel-chinelo-1')

COMECO,APAGA,TOCAR,ACENDE,QUANDO,PULO,CARA=[A+'-bloco-'+s for s in
    ['00-comecar','01-luz','02-tocar','03-luz','04-acender','05-pular','06-cara']]


def editor(k,parte,inicio=None,fim=None,gato=None):
    c=k.cena(t(inicio) if inicio else None,t(fim) if fim else None,elenco=[H])
    c.montar(A,GUIA,'noite',parte={2:2,3:'dois',4:'dois',5:4}[parte])
    lisa(c)
    c.ator('lampada',4,1)
    if gato:
        c.parte('base-gato',A+'-base-gato',de=t(gato))
    if parte>=3:
        c.parte('bloco-inicio',COMECO)
        c.parte('bloco-apaga',APAGA)
    if parte>=4:
        c.parte('bloco-toque',TOCAR,dy=-42)
        c.parte('bloco-acende',ACENDE,dy=-42)
    if parte==5:
        c.parte('bloco-quando',QUANDO,dy=-100)
        c.parte('bloco-pulo',PULO,dy=-100)
    return c


def gaveta(c,nome,abre,toca,arte,x,y,origem=95):
    gav=A+'-gaveta-'+nome
    _,top,_,_=c.m[gav.replace('gaveta-gato','gaveta-quando')+'-botao']
    anel(c,nome,65,top+43,abre-.6,abre,1)
    c.parte('gaveta-'+nome,gav,de=t(abre),ate=t(toca))
    c.peca('aberta-'+nome,'gaveta-escolhida',*c.p(16,top-6),c.e,de=t(abre),ate=t(toca),seca=True)
    anel(c,'item-'+nome,183,origem+34,abre+.02,toca,.68)
    c.peca('sai-'+nome,arte,*c.p(146,origem),c.e,de=t(toca),ate=t(toca+.46),seca=True,
           mover=[mov(toca+.04,c.p(x,y),.41)])
    c.k.som(t(toca+.44),'madeira',.43)
    return [(abre,65,top+43),(toca,183,origem+34)]


def testar(c,verde,luz=None,pulo=None):
    c.parte('selo-jogo',A+'-selo-rodando',de=t(verde))
    anel(c,'verde',765,199,verde-.62,verde+.16,.66)
    x,y=c.casa(1,2)
    c.ator('gato',1,2,**(dict(mover=salto(x,y,x,y,51*c.e,t(pulo),.53)) if pulo else {}))
    x,y,s=c.m['cena']
    c.peca('ator-noite','luz-escuro',*c.p(x,y),s*c.e,de=t(verde),ate=t(luz) if luz else None,seca=True)
    p=[(verde,765,199),(verde+.63,682,475,False)]
    if luz:
        anel(c,'lampada',*alvo(c,4,1),luz-.83,luz+.23,.62)
        p.extend([(luz,*alvo(c,4,1)),(luz+.65,1239,570,False)])
    return p


def apagar(c,flag,abre,toca,menu,escolhe,verde):
    c.parte('fantasma',A+'-fantasma',ate=t(flag))
    anel(c,'iniciar',202,153,flag-.94,flag,.82)
    c.parte('bloco-inicio',COMECO,de=t(flag))
    p=[(flag,202,153)]+gaveta(c,'jeito',abre,toca,ACENDE,153,181,199)
    c.parte('bloco-aceso',ACENDE,dy=-236,de=t(toca+.45),ate=t(escolhe))
    anel(c,'campo',300,219,menu-.7,menu,.75)
    c.parte('gaveta-menu',A+'-menu-luz',de=t(menu),ate=t(escolhe))
    anel(c,'apagada',350,321,escolhe-.85,escolhe,.87)
    c.parte('bloco-apaga',APAGA,de=t(escolhe))
    return p+[(menu,300,219),(escolhe,350,321)]+testar(c,verde)


def parte2():
    k=clipe()
    c=editor(k,2,fim=52.48)
    p=apagar(c,11.79,19.78,21.28,34.69,39.45,49.79)
    mao(c,[p[0],(12.64,495,385,False),*p[1:3],(22.13,499,378,False),p[3],(35.47,497,395,False),
           p[4],(40.18,483,364,False),*p[5:]],50.55)
    anel(c,'gato',*alvo(c,1,2),4.32,5.85,.62)
    anel(c,'lampada',*alvo(c,4,1),3.67,4.43,.62)
    anel(c,'personagem',356,149,13.8,14.96,.67)
    anel(c,'desenho',300,219,24.38,27.12,.68)
    anel(c,'acesa',250,321,36.18,37.33,.84)
    k.gesto(H,t(1.67),'apresentar',1.54)
    c.plano('conjunto',H,ate=t(3.46))
    corte(c,'palco',979,349,745,3.46,6.35)
    corte(c,'fantasma',373,289,898,6.35,11.79)
    corte(c,'bloco-inicio',298,190,547,11.79,18.62)
    corte(c,'bloco-inicio',277,260,718,18.62,21.98)
    corte(c,'bloco-inicio',316,199,502,21.98,27.27)
    corte(c,'palco',978,340,738,27.27,29.42)
    c.plano('conjunto',H,de=t(29.42),ate=t(32.31))
    k.gesto(H,t(29.81),'cara-curiosa',2.27)
    corte(c,'bloco-aceso',310,275,539,32.31,39.45)
    corte(c,'bloco-apaga',303,207,490,39.45,42.65)
    corte(c,'palco',980,339,737,42.65)
    c=editor(k,2,inicio=52.48)
    p=apagar(c,55.46,56.95,58.14,60.02,61.51,63.39)
    c.plano('conjunto',H,ate=t(54.24))
    k.gesto(H,t(52.79),'apresentar',1.1)
    corte(c,'fantasma',315,236,740,54.24,55.46)
    corte(c,'bloco-inicio',303,254,768,55.46,58.86)
    corte(c,'bloco-inicio',315,260,585,58.86,62.27)
    corte(c,'palco',985,340,749,62.27,65.25)
    verificar(c,p,66.48)
    fechar(k,2,'Fazer o palco escurecer ao tocar na bandeira','bloco-apaga-1')

def acender(c,amarela,toca,roxa,acao,verde,luz):
    p=gaveta(c,'quando',amarela,toca,TOCAR,153,305,199)
    c.parte('bloco-toque',TOCAR,dy=-42,de=t(toca+.45))
    p+=gaveta(c,'jeito',roxa,acao,ACENDE,153,375,199)
    c.parte('bloco-acende',ACENDE,dy=-42,de=t(acao+.45))
    return p+testar(c,verde,luz)


def parte3():
    k=clipe()
    c=editor(k,3,fim=46.81)
    p=acender(c,15.08,16.59,24.48,25.98,39.59,45.52)
    mao(c,[*p[:2],(17.37,514,455,False),*p[2:4],(26.76,503,532,False),*p[4:]],46.26)
    anel(c,'apaga',289,218,8.01,10.02,.72)
    anel(c,'espera',368,342,18.63,20.06,.68)
    anel(c,'acesa',299,407,26.65,28.63,.71)
    anel(c,'onde',*alvo(c,4,1),31.22,32.67,.7)
    k.gesto(H,t(1.9),'apresentar',1.42)
    k.gesto(H,t(4.22),'apontar-d',1.8,'ator-lampada-1')
    c.plano('conjunto',H,ate=t(6.83))
    corte(c,'bloco-apaga',325,208,559,6.83,10.51)
    corte(c,'bloco-inicio',298,282,844,10.51,17.15)
    corte(c,'bloco-toque',316,357,527,17.15,22.49)
    corte(c,'bloco-toque',276,322,783,22.49,26.58)
    corte(c,'bloco-acende',311,378,524,26.58,30.81)
    corte(c,'palco',984,340,735,30.81,44.03)
    corte(c,'ator-lampada',1002,364,522,44.03)
    c=editor(k,3,inicio=46.81)
    p=acender(c,49.13,50.14,51.12,52.14,53.88,56.28)
    c.plano('conjunto',H,ate=t(48.26))
    k.gesto(H,t(47.03),'apresentar',.98)
    corte(c,'bloco-apaga',298,294,815,48.26,52.81)
    corte(c,'palco',987,336,728,52.81,58.01)
    verificar(c,p,59.24)
    fechar(k,3,'Acender a luz com um toque na lâmpada do palco','bloco-acende-1')

def pular(c,seleciona,amarela,quando,azul,pular,verde,luz,pulo):
    anel(c,'escolha-gato',820,604,seleciona-.78,seleciona+.21,.7)
    p=[(seleciona,820,604)]
    p+=gaveta(c,'gato',amarela,quando,QUANDO,153,483,303)
    c.parte('bloco-quando',QUANDO,dy=-100,de=t(quando+.45))
    p+=gaveta(c,'mover',azul,pular,PULO,153,553)
    c.parte('bloco-pulo',PULO,dy=-100,de=t(pular+.45))
    return p+testar(c,verde,luz,pulo)


def parte4():
    k=clipe()
    c=k.cena(None,t(2.14),elenco=[H])
    lisa(c)
    c.plano('medio-da-professora',H,1.94,960,323,atores=[(H,960,55,1.15)])
    k.gesto(H,.08,'aceno',.83)
    c=editor(k,4,2.14,15.04)
    c.plano('conjunto',H,ate=t(4.22))
    k.gesto(H,t(2.39),'apresentar',1.54)
    mao(c,testar(c,5.28,8.04),8.85)
    corte(c,'palco',977,340,735,4.22,9.29)
    corte(c,'ator-gato',935,405,488,9.29,11.41)
    anel(c,'parado',*alvo(c,1,2),9.61,11.26,.58)
    c.plano('conjunto',H,de=t(11.41))
    k.gesto(H,t(11.72),'apontar-d',2.65,'ator-gato-2')
    c=editor(k,4,15.04,55.25,19.55)
    p=pular(c,19.55,23.81,28.43,32.23,33.39,48.89,53.25,54.05)
    mao(c,[p[0],(20.23,962,716,False),p[1],(24.63,536,481,False),p[2],(29.28,541,618,False),
           *p[3:5],(34.21,501,683,False),*p[5:]],54.06)
    anel(c,'quem',*alvo(c,1,2),15.36,16.95,.66)
    anel(c,'marcado',820,604,21.17,22.29,.71)
    anel(c,'luz',187,341,25.01,27.84,.64)
    anel(c,'no-bloco',404,520,29.17,30.44,.65)
    anel(c,'ao-tocar',205,344,36.64,38.42,.69)
    anel(c,'ao-acender',205,517,38.63,40.34,.69)
    corte(c,'ator-gato',954,404,518,ate=17.21)
    corte(c,'ator-gato',917,515,580,17.21,22.49)
    corte(c,'bloco-inicio',296,283,799,22.49,28.98)
    corte(c,'bloco-quando',315,509,535,28.98,30.55)
    corte(c,'bloco-toque',267,365,973,30.55,33.96)
    corte(c,'bloco-pulo',314,565,542,33.96,36.48)
    corte(c,'bloco-acende',327,454,762,36.48,40.37)
    c.plano('conjunto',H,de=t(40.37),ate=t(47.85))
    k.gesto(H,t(41.82),'cara-curiosa',5.09)
    k.gesto(H,t(45.13),'e-agora',1.18,junto=True)
    corte(c,'palco',984,347,748,47.85,50.12)
    corte(c,'ator-gato',998,384,539,50.12)
    c=editor(k,4,55.25,gato=58.39)
    p=pular(c,58.39,60.07,61.28,62.52,63.43,64.97,67.28,67.46)
    c.plano('conjunto',H,ate=t(56.92))
    k.gesto(H,t(55.52),'apresentar',1.11)
    corte(c,'ator-gato',921,519,580,56.92,59.22)
    corte(c,'bloco-toque',284,365,983,59.22,64.05)
    corte(c,'palco',984,339,735,64.05,66.22)
    corte(c,'ator-gato',996,387,511,66.22,69.14)
    verificar(c,p,70.37)
    fechar(k,4,'Programar o gato para pular quando a luz acender','bloco-pulo-3')

def sorriso(c,toque,roxa,cara,verde,luz,pulo):
    anel(c,'pulo',200,587,toque-.69,toque+.16,.7)
    c.peca('vaga-cara','luz-vaga',*c.p(153,622),c.e,de=t(toque+.17),ate=t(roxa),seca=True)
    p=[(toque,200,587)]+gaveta(c,'jeito',roxa,cara,CARA,153,618)
    c.parte('bloco-cara',CARA,dy=-100,de=t(cara+.45))
    p+=testar(c,verde,luz,pulo)
    # A carinha entra assim que o pulo termina.
    x,y=alvo(c,1,2)
    c.peca('ator-sorriso','luz-sorriso',*c.p(x+8,y-32),.4275*c.e,de=t(pulo+.53),seca=True)
    c.peca('ator-sorriu','ator-gato-2',*c.casa(1,2),.4275*c.e,de=t(pulo+.53),seca=True)
    for item in c.k.r['pecas']:
        if item['id']=='ator-gato-'+str(c.n):
            item.update(ate=t(pulo+.53),seca=True)
    return p


def parte5():
    k=clipe(True,True)
    k.r['dialogos']=[dict(ator='zappy',fala='Eu também acendo, olha só!',tomada='fala-zappy-luz-1')]
    c=k.cena(None,t(6.89),elenco=[H,'zappy'])
    lisa(c)
    c.peca('painel-luz','luz-zappy',889,177,.89,frente=False,de=t(2.47))
    dupla=[(H,631,75,1.14)]
    c.plano('proximo','zappy',*quadro(k,1240,545,1220),ate=t(4.47),atores=[(H,295,75,1.14)])
    c.plano('conjunto',H,de=t(4.47),atores=dupla)
    k.som(t(2.69),'sinal',.38)
    k.gesto(H,t(4.72),'olhar',1.74,'zappy')
    k.gesto(H,t(4.79),'cara-feliz',1.77)
    c=k.cena(t(6.89),t(18.56),elenco=[H,D])
    lisa(c)
    dupla=[(H,618,93,1.12),(D,1220,154,1.03)]
    c.plano('conjunto',H,ate=t(8.61),atores=dupla)
    c.plano('proximo',D,*quadro(k,1220,336,583),de=t(8.61),ate=t(13.65),atores=dupla)
    c.plano('conjunto',D,*quadro(k,932,505,1560),de=t(13.65),atores=dupla)
    k.gesto(H,t(7.24),'apresentar',1.19)
    k.gesto(D,t(8.68),'cara-surpresa',4.44)
    k.gesto(D,t(9.23),'e-agora',2.68)
    k.gesto(D,t(13.31),'cara-feliz',4.72,junto=True)
    k.gesto(H,t(14.57),'cara-feliz',3.56,junto=True)
    k.gesto(H,t(15.03),'maos-ao-alto',1.63,junto=True)
    k.gesto(D,t(15.54),'pular',.74,junto=True)
    c=editor(k,5,18.56,57.1)
    p=sorriso(c,27.55,33.86,35.11,39.41,42.02,42.28)
    mao(c,[p[0],(28.47,499,710,False),(30.26,235,685,False),*p[1:3],(36.01,486,682,False),
           *p[3:],(46.77,295,654)],46.93)
    c.plano('conjunto',H,ate=t(21.01))
    k.gesto(H,t(18.84),'apresentar',1.53)
    for i,(y,a,b) in enumerate([(218,22.05,23.16),(410,23.2,24.34),(514,24.37,26.24)]):
        anel(c,'grupo'+str(i),205,y,a,b,.68)
    anel(c,'embaixo',232,658,29.69,31.72,.68)
    anel(c,'sorriso',295,655,36.09,37.44,.68)
    anel(c,'trocar',295,655,45.51,46.77,.73)
    c.parte('gaveta-caras',A+'-menu-caras',dy=-100,de=t(46.77))
    tempos=[47.57,48.45,49.12,49.94,50.82]
    for i,x in enumerate([160,258,356,454]):
        a,b=tempos[i:i+2]
        anel(c,'cara'+str(i),x,541,a,b,.69)
        c.peca('contorno-exemplo'+str(i),'luz-gato'+str(i),*c.p(540,473),1.29*c.e,de=t(a),ate=t(b),seca=True)
    corte(c,'bloco-toque',299,366,932,21.01,26.32)
    corte(c,'bloco-pulo',305,586,533,26.32,32.26)
    corte(c,'bloco-quando',279,372,975,32.26,35.81)
    corte(c,'bloco-cara',326,586,539,35.81,37.62)
    corte(c,'palco',977,342,733,37.62,40.94)
    corte(c,'ator-lampada',989,383,510,40.94,44.04)
    corte(c,'bloco-cara',314,642,518,44.04,47.23)
    corte(c,'gaveta-caras',389,561,606,47.23,50.94)
    corte(c,'gaveta-caras',320,558,496,50.94)
    c=editor(k,5,57.1)
    p=sorriso(c,59.18,61.17,62.18,65.42,67.96,68.09)
    c.parte('gaveta-caras',A+'-menu-caras',dy=-100,de=t(63.32),ate=t(64.68))
    c.foco('enviar',ENVIAR,t(70.51),t(72.1))
    mao(c,[*p[:3],(63.32,295,655),(63.93,156,570,False),(64.52,453,570,False),*p[3:],
           (71.97,1236,-20),(72.7,947,612,False),(76.48,855,606)],76.72)
    c.peca('verificar-sombra','escurecer-estudio',*c.p(-17,-57),c.e,de=t(72.1),seca=True)
    c.peca('verificar-janela','janela-convite',*c.p(384,194),c.e,de=t(72.1),seca=True)
    c.peca('verificar-pergunta','estrela-convite',*c.p(389,322),c.e,de=t(72.63),ate=t(75.03),seca=True)
    x,y,_,_=CONFIRMAR
    c.peca('verificar-foco','foco-confirmar',*c.p(x-14,y-14),c.e,de=t(75.29),seca=True)
    c.plano('conjunto',H,ate=t(58.21))
    k.gesto(H,t(57.17),'apresentar',.91)
    corte(c,'bloco-pulo',312,585,527,58.21,60.26)
    corte(c,'bloco-quando',302,378,965,60.26,62.8)
    corte(c,'bloco-cara',315,594,574,62.8,64.68)
    corte(c,'palco',978,343,739,64.68,66.29)
    corte(c,'ator-lampada',987,382,514,66.29,70.51)
    corte(c,'contorno-enviar',1058,74,640,70.51,72.1)
    corte(c,'verificar-janela',640,414,808,72.1)
    fechar(k,5,'Testar e escolher a expressão do gato depois do pulo','bloco-cara-3')


def gerar():
    import arte_acende_e_apaga
    arte_acende_e_apaga.gerar()
    parte1()
    parte2()
    parte3()
    parte4()
    parte5()


if __name__ == '__main__':
    gerar()
