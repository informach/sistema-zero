"""O caminho da estrela. As ações rápidas usam segundos da locução alinhada,
sem contar o segundo e meio reservado antes e depois de cada parte.
Execute com python -B scripts/cursos/estudio/receita_estrela.py.
"""
from arte_barra_estudio import CONFIRMAR, ENVIAR, VERIFICAR
from arte_cena_viva import CASA
from arte_oi_gato import CENA_EM, K
from receita_cena_viva import ClipeJogo, GUIA, lisa, quadro

A = 'o-caminho-da-estrela'
ID = 'criacao-de-jogos-faisca-a03-p0'
D = 'debinha-crianca'


def t(s):
    return round(s - 1.5, 3)


def clipe(familia=False):
    atores = [dict(id='helena', x=328, y=78, escala=1.16)]
    if familia:
        atores.append(dict(id=D, x=1250, y=228, escala=.96))
    return ClipeJogo('faisca-fin-quarto', atores)


def corte(c, alvo, x, y, largura, de=None, ate=None, entra=0):
    c.plano('proximo', alvo, *quadro(c.k, *c.p(x,y), largura),
            de=t(de) if de else None, ate=t(ate) if ate else None, entra=entra)


def editor(k, inicio, fim, parte, guia=False, rodando=False):
    c=k.cena(t(inicio) if inicio else None,t(fim) if fim else None,
             elenco=['helena'] if guia else [])
    c.montar(A,GUIA,'floresta',rodando=rodando,parte='dois-envio' if parte==4 else 'dois')
    lisa(c)
    for i,nome in [(0,'comecar'),(4,'encostar'),(5,'som'),(6,'cara')]:
        c.parte('bloco-'+nome,f'{A}-bloco-0{i}-{nome}')
    return c


def anel(c,nome,x,y,de,ate,k=.76):
    c.peca('contorno-'+nome,'contorno-redondo',*c.p(x-60*k,y-60*k),k*c.e,
           de=t(de),ate=t(ate),seca=True)


def seta(c,i,cima=False,de=None,ate=None):
    # A captura é a solução alternativa. O primeiro aponta para cima.
    c.peca(f'bloco-{i}-{int(cima)}',f'{A}-bloco-0{1 if cima else 2}-andar',
           *c.p(153,181+74*i),c.e,de=t(de) if de else None,ate=t(ate) if ate else None,seca=True)


def encaixar(c,i,abre,toca):
    gav=A+'-gaveta-mover'
    anel(c,'azul'+str(i),65,262,abre-.65,abre,1)
    c.parte('gaveta'+str(i),gav,de=t(abre),ate=t(toca+.03))
    c.peca('aberta'+str(i),'gaveta-escolhida',*c.p(16,213),c.e,de=t(abre),ate=t(toca),seca=True)
    c.peca('contorno-andar'+str(i),'contorno-andar',*c.p(139,88),c.e,de=t(abre+.03),ate=t(toca),seca=True)
    c.peca('sai'+str(i),A+'-bloco-02-andar',*c.p(146,95),c.e,de=t(toca),ate=t(toca+.47),seca=True,
           mover=[mov(toca+.04,c.p(153,181+74*i),.41)])
    c.k.som(t(toca+.44),'madeira',.43)
    return [(abre,65,262),(toca,182,127)]


def mov(em,ponto,dur=.4,arco=0):
    return dict(em=t(em),x=round(ponto[0],2),y=round(ponto[1],2),duracao=dur,arco=arco)


def mao(c,passos,sai):
    c.mao(t(passos[0][0]-.62),*((t(s),c.p(x,y),not extra) for s,x,y,*extra in passos),
          sai=t(sai),fora=(965,1110))


def rodada(c,verde):
    anel(c,'verde',765,199,verde-.7,verde+.2,.65)
    c.parte('selo-jogo',A+'-selo-rodando',de=t(verde))
    return [(verde,765,199),(verde+.65,682,470,False)]


def alvo(c,x,y):
    cx,cy,k=c.m['cena']
    return cx+CASA[0]*(x+.5)*k,cy+CASA[1]*(y+.5)*k


def jogo(c,ponto=(1,2),passos=(),ganhou=False):
    c.ator('estrela',3,1)
    percurso=[]
    for s,x,y in passos:
        percurso.append(mov(s,c.casa(x,y),.34))
        c.k.som(t(s+.26),'passo',.48)
    fim=passos[-1][0]+.36 if ganhou else None
    c.ator('gato',*ponto,mover=percurso,ate=t(fim) if ganhou else None)
    if ganhou:
        c.peca('ator-feliz','ator-gato-2',*c.casa(3,1),round(c.m['cena'][2]*c.e,5),de=t(fim),seca=True)
        c.k.som(t(fim),'sinal',.62)
        anel(c,'feliz',*alvo(c,3,1),fim,fim+1.2,.63)


def rastro(c,coluna,de=None):
    x,y=alvo(c,coluna,2)
    c.peca('ator-rastro'+str(coluna),'estrela-rastro',*c.p(x-6,y-6),c.e,
           de=t(de) if de else None,seca=True)


def verificar(c,passos,quando):
    pos=c.foco('verificar',VERIFICAR,t(quando-1.23))
    passos.append((quando,*[(a-b)/c.e for a,b in zip(pos,(c.x0,c.y0))]))
    mao(c,passos,quando+.22)
    corte(c,'contorno-verificar',1080,785,624,quando-1.23)


def fixar(k):
    """Uma única mesa editável sobre a qual a câmera se move."""
    fixos = ['fundo','moldura','base','palco','cena','bloco-comecar',
             'bloco-encostar','bloco-som','bloco-cara','ator-estrela']
    for nome in fixos:
        partes=[p for p in k.r['pecas'] if p['id'].rsplit('-',1)[0]==nome]
        for p in partes:
            c=k.cenas[int(p['id'].split('-')[-1])-1]
            c.ids.remove(p['id'])
            if p!=partes[0]:
                k.r['pecas'].remove(p)
                for cena in k.cenas:
                    for plano in cena.planos:
                        if plano['alvo']==p['id']:
                            plano['alvo']=partes[0]['id']
        partes[0].pop('ate',None)


def parte2():
    k=clipe()
    c=editor(k,None,6.7,2,True)
    jogo(c)
    anel(c,'estrela',*alvo(c,3,1),1.62,2.95)
    anel(c,'gato',*alvo(c,1,2),3.04,4.25)
    corte(c,'ator-estrela',978,363,696,ate=4.25)
    c.plano('conjunto','helena',de=t(4.25))
    k.gesto('helena',t(4.42),'apontar-d',1.6,'ator-estrela-1')
    c=editor(k,6.7,31.97,2)
    anel(c,'inicio',210,150,6.86,8.36,.89)
    p=encaixar(c,0,9.62,10.83)
    seta(c,0,de=11.29)
    anel(c,'direita',334,218,11.55,12.92,.85)
    x,y=alvo(c,1,2)
    destino,_=alvo(c,2,2)
    # A mão aponta sem clicar. O movimento começa com "este lado", não depois.
    mao(c,p+[(12.02,336,256,False),(12.91,x,y+32,False),
             (13.78,destino,y+32,False),(15.81,684,505,False)]+rodada(c,17.32),18.16)
    c.peca('contorno-direcao','estrela-direita',*c.p(x+20,y-23),c.e,
           de=t(12.94),ate=t(15.94),seca=True,
           mover=[mov(13.18,c.p(destino-48,y-23),.52),mov(14.15,c.p(x+20,y-23),.35),
                  mov(14.54,c.p(destino-48,y-23),.42)])
    rastro(c,1,18.86)
    anel(c,'parou',*alvo(c,2,2),29.87,31.96,.61)
    jogo(c,passos=[(18.53,2,2)])
    corte(c,'bloco-comecar',273,182,710,ate=11.54)
    corte(c,'bloco-0-0',322,227,512,11.54,12.92)
    corte(c,'ator-gato',949,411,486,12.92,15.96)
    corte(c,'palco',987,341,761,15.96,20.09)
    corte(c,'ator-gato',979,394,519,20.09,27.84)
    corte(c,'palco',980,345,700,27.84)
    c=editor(k,31.97,37.12,2,True,True)
    seta(c,0)
    anel(c,'verde',765,199,32.55,34.11)
    jogo(c,ponto=(2,2),passos=[(34.38,1,2)])
    c.plano('conjunto','helena',ate=t(33.87))
    corte(c,'palco',996,342,690,33.87)
    k.gesto('helena',t(32.12),'apresentar',1.42)
    c=editor(k,37.12,None,2,True)
    p=encaixar(c,0,38.57,39.46)
    seta(c,0,de=39.92)
    p+=rodada(c,40.98)
    p+=encaixar(c,1,42.36,43.08)
    seta(c,1,de=43.54)
    p.append((44.06,765,199))
    jogo(c,passos=[(41.09,2,2),(44.08,1,2),(44.45,2,2),(44.84,3,2)])
    anel(c,'embaixo',*alvo(c,3,2),45.24,46.23,.6)
    k.gesto('helena',t(37.32),'apresentar',1)
    c.plano('conjunto','helena',ate=t(38.13))
    corte(c,'bloco-comecar',264,210,685,38.13,40.31)
    corte(c,'palco',979,354,680,40.31,41.95)
    corte(c,'bloco-comecar',269,243,734,41.95,43.59)
    corte(c,'palco',976,350,700,43.59,45.91)
    verificar(c,p,47.14)
    k.r['situacoes']=[dict(acao='dois passos para ficar embaixo da estrela',ilustracao='bloco-1-0-4')]
    fixar(k)
    k.fechar(ID+'2')


def menu(c,i,abrir,tocar,cima=True):
    # Posição relativa ao campo medida no editor: +32,+82. A opção atual
    # muda o contorno azul. Para abrir o menu, o centro é (187,38).
    y=181+74*i
    c.peca('gaveta-setas'+str(i), 'oi-gato-menu-setas' if cima else 'estrela-menu-cima',
           *c.p(185,y+82),c.e,de=t(abrir),ate=t(tocar),seca=True)
    anel(c,'seta'+str(i),341,y+38,abrir-.58,abrir,.81)
    return [(abrir,343,y+38),(tocar,341 if cima else 439,y+(139 if cima else 237))]


def mostrar_subida(c,inicio,fim):
    x,y=alvo(c,3,1)
    anel(c,'cima',x,y,inicio,fim,.59)
    c.peca('contorno-subida','estrela-cima',*c.p(x+32,y+10),.86*c.e,
           de=t(inicio),ate=t(fim),seca=True,
           mover=[mov(inicio+.08,c.p(x+32,y-4),.47)])


def parte3():
    k=clipe()
    c=editor(k,None,12.22,3,True,True)
    seta(c,0)
    seta(c,1)
    rastro(c,1)
    rastro(c,2)
    jogo(c,(3,2))
    corte(c,'ator-gato',1002,392,572,ate=3.49)
    c.plano('conjunto','helena',de=t(3.49),ate=t(5.05))
    k.gesto('helena',t(3.63),'apresentar',1.16)
    corte(c,'ator-estrela',1000,392,535,5.05)
    mostrar_subida(c,11.12,12.22)
    c=editor(k,12.22,37.9,3)
    seta(c,0)
    seta(c,1)
    anel(c,'vaga',210,367,12.25,13.0,.84)
    p=encaixar(c,2,12.99,13.84)
    seta(c,2,de=14.3,ate=22.84)
    seta(c,2,True,de=22.84)
    anel(c,'direita',340,365,15.63,17.82,.82)
    abre,escolhe=menu(c,2,18.97,22.84)
    mao(c,p+[(15.25,540,413,False),abre,(19.6,549,500,False),escolhe],23.04)
    anel(c,'opcao-cima',341,468,21.18,22.84,.84)
    c.peca('contorno-ultimo','contorno-andar',*c.p(146,322),c.e,de=t(24.32),ate=t(26.6),seca=True)
    c.ator('estrela',3,1)
    c.ator('gato',1,2,ate=t(35.44),seca=True)
    # Retomar o ponto embaixo da estrela depois de a criança responder.
    c.peca('ator-retomada','ator-gato',*c.casa(3,2),round(c.m['cena'][2]*c.e,5),de=t(35.44),seca=True)
    mostrar_subida(c,35.48,37.86)
    anel(c,'encostar',498,558,28.04,29.39,.65)
    anel(c,'carinha',296,705,29.41,30.18,.68)
    anel(c,'som',310,635,30.19,31.32,.68)
    corte(c,'bloco-comecar',260,248,727,ate=15.09)
    corte(c,'bloco-2-0',337,346,533,15.09,18.23)
    corte(c,'bloco-2-0',340,487,780,18.23,22.84)
    corte(c,'bloco-2-1',317,278,664,22.84,27.44)
    corte(c,'bloco-encostar',339,637,603,27.44,31.42)
    corte(c,'bloco-comecar',627,325,1205,31.42,35.44)
    corte(c,'ator-estrela',1000,390,500,35.44)
    c=editor(k,37.9,None,3,True)
    seta(c,0)
    seta(c,1)
    p=encaixar(c,2,39.17,39.97)
    seta(c,2,de=40.43,ate=42.06)
    seta(c,2,True,de=42.06)
    p+=menu(c,2,41.19,42.06)
    anel(c,'opcao-cima',341,468,41.23,42.06,.84)
    p+=rodada(c,43.84)
    jogo(c,passos=[(43.91,2,2),(44.3,3,2),(44.69,3,1)],ganhou=True)
    k.gesto('helena',t(38.04),'apresentar',1.1)
    c.plano('conjunto','helena',ate=t(38.68))
    corte(c,'bloco-comecar',273,241,767,38.68,40.56)
    corte(c,'bloco-2-0',334,489,784,40.56,42.06)
    corte(c,'bloco-2-1',567,315,1090,42.06,43.27)
    corte(c,'palco',986,351,720,43.27,44.49)
    corte(c,'ator-estrela',1000,384,488,44.49,46.6)
    verificar(c,p,47.83)
    k.r['situacoes']=[dict(acao='mudar a seta do último Andar para subir',ilustracao='bloco-2-1-2')]
    fixar(k)
    k.fechar(ID+'3')


def quintal(c):
    c.peca('fundo','estrela-quintal',0,0,fundoIntegral=True,frente=False)
    c.peca('cartao-bola','estrela-bola',1484,330,.8,entrada='fixa')


def trilha(c,outra,tempos,fixa=False):
    azul=[(800,812),(1140,812),(1480,812),(1480,472)]
    laranja=[(800,812),(800,472),(1140,472),(1480,472)]
    rota=laranja if outra else azul
    cor='laranja' if outra else 'azul'
    movimentos=[]
    for i,((x,y),(a,b)) in enumerate(zip(rota,rota[1:])):
        eixo='sobe' if a==x else 'lado'
        campos={}
        if not fixa:
            s=tempos[i]
            campos.update(de=t(s+.2),seca=True)
            movimentos.append(mov(s,(a-110.4,b-311.42),.52,41))
            c.k.som(t(s+.46),'passo',.63)
        c.peca(f'painel-{cor}{i}',f'estrela-{cor}-{eixo}',x-25,b-25,**campos)
    if not fixa:
        c.peca('ator-passos','estrela-debinha',689.6,500.58,.46,mover=movimentos)


def parte1():
    k=clipe(True)
    k.r['dialogos']=[dict(ator=D,fala='Eu vou até lá pisando nos quadrados!',tomada='fala-debinha-estrela-1')]
    k.r['situacoes']=[dict(acao='pisar em cada casa para chegar até a bola',ilustracao='cartao-bola-2')]
    a,b=t(10.98),t(30.22)
    c=k.cena(None,a,elenco=['helena',D])
    quintal(c)
    c.plano('medio-da-professora','helena',1.97,960,324,ate=t(2.11),
            atores=[('helena',960,53,1.16),(D,1755,260,.8)])
    juntos=[(D,800,311,.74)]
    c.plano('conjunto','helena',de=t(2.11),ate=t(5.23),atores=juntos)
    c.plano('proximo',D,*quadro(k,800,458,654),de=t(5.23),ate=t(8.62),
            atores=[*juntos,('helena',168,78,1.16)])
    c.plano('conjunto','helena',de=t(8.62),atores=juntos)
    c.peca('contorno-bola','contorno-redondo',1466,312,1.64,de=t(2.85),ate=t(4.55),seca=True)
    k.gesto('helena',.04,'aceno',.81)
    k.gesto('helena',t(2.55),'apresentar',1.55)
    k.gesto(D,t(5.84),'apresentar',1.53)
    k.gesto('helena',t(8.78),'apresentar',1.68)
    k.som(t(3.24),'passarinho',.28)
    c=k.cena(a,b)
    quintal(c)
    trilha(c,False,[11.71,13.28,22.62])
    c.plano('conjunto','ator-passos',*quadro(k,1194,530,1440),ate=t(15.00))
    c.plano('proximo','cartao-bola',*quadro(k,1330,532,1148),de=t(15.00),ate=t(21.52))
    c.plano('conjunto','ator-passos',*quadro(k,1194,527,1440),de=t(21.52))
    k.som(t(23.32),'sinal',.45)
    for i,(em,x,y) in enumerate([(26.4,1140,812),(27.18,1480,812),(28,1480,472)]):
        c.anel(f'contorno-passo{i}',x,y,.74,t(em),[])
    c=k.cena(b,None,elenco=['helena'])
    lisa(c)
    c.peca('jogo-pronto','estrela-pronto',676,116,1.2)
    pos=lambda x,y:(676+1.2*(CENA_EM[0]+K*CASA[0]*(x+.5)),116+1.2*(CENA_EM[1]+K*CASA[1]*(y+.5)))
    for nome,x,y in [('gato',1,2),('estrela',3,1)]:
        px,py=pos(x,y)
        c.peca('ator-'+nome,'ator-'+nome,px-55*K*1.2,py-54*K*1.2,K*1.2)
    c.peca('contorno-bandeira','contorno-redondo',683,116,1,de=t(33.52),ate=t(35.37),seca=True)
    c.anel('contorno-gato',*pos(1,2),1.25,t(35.39),[])
    c.plano('conjunto','helena',ate=t(33.02))
    c.plano('proximo','jogo-pronto',*quadro(k,1212,490,1380),de=t(33.5),entra=.48)
    k.gesto('helena',t(30.67),'apontar-d',1.8,'ator-gato-3')
    k.fechar(ID+'1')


def parte4():
    k=clipe(True)
    c=k.cena(None,t(23.4),elenco=['helena'])
    quintal(c)
    trilha(c,False,[],fixa=True)
    trilha(c,True,[10.19,16.19,17.37])
    c.plano('conjunto','helena',ate=t(4.49))
    k.gesto('helena',t(1.73),'apresentar',1.92)
    c.plano('conjunto','ator-passos',*quadro(k,1230,512,1374),de=t(4.49),ate=t(19.64))
    for i,(em,x,y) in enumerate([(5.36,1140,812),(6.85,1480,812),(7.88,1480,472)]):
        c.peca(f'contorno-volta{i}','contorno-redondo',x-52,y-52,.87,de=t(em),ate=t(em+.86),seca=True)
    k.som(t(18.07),'sinal',.48)
    c.plano('conjunto','helena',de=t(19.64))
    k.gesto('helena',t(19.74),'apresentar',1.63)
    c=editor(k,23.4,None,4,True)
    seta(c,0,ate=30.07)
    seta(c,0,True,de=30.07)
    seta(c,1)
    seta(c,2,True,ate=38.57)
    seta(c,2,de=38.57)
    for i in range(3):
        anel(c,'escolha'+str(i),341,219+74*i,26.26+i*.54,26.78+i*.54,.8)
    abre,escolhe=menu(c,0,28.68,30.07)
    p=[abre,(29.28,551,378,False),escolhe]
    anel(c,'opcao-cima',341,320,29.11,30.07,.83)
    anel(c,'trocada',341,219,30.16,30.88,.79)
    p.extend([(30.84,560,475,False),(33.21,510,415,False)])
    p+=rodada(c,34.86)
    anel(c,'parou',*alvo(c,2,0),36.22,37.54,.59)
    p+=menu(c,2,37.72,38.57,False)
    anel(c,'opcao-lado',439,566,37.79,38.57,.83)
    anel(c,'corrigida',341,367,38.6,39.09,.78)
    anel(c,'de-novo',765,199,38.7,39.43,.65)
    p.extend([(39.23,765,199),(39.96,666,482,False)])
    jogo(c,passos=[(34.94,1,1),(35.35,2,1),(35.76,2,0),
                   (39.24,1,2),(39.62,1,1),(40,2,1),(40.38,3,1)],ganhou=True)
    envia,confirma=41.08,42.93
    c.foco('enviar',ENVIAR,t(envia),t(confirma))
    p.extend([(42.87,1236,-20),(43.62,930,655,False),(47.55,855,606)])
    mao(c,p,47.81)
    c.peca('verificar-sombra','escurecer-estudio',*c.p(-17,-57),c.e,de=t(confirma),seca=True)
    c.peca('verificar-janela','janela-convite',*c.p(384,194),c.e,de=t(confirma),seca=True)
    c.peca('verificar-pergunta','estrela-convite',*c.p(389,322),c.e,de=t(43.45),ate=t(45.94),seca=True)
    x,y,_,_=CONFIRMAR
    c.peca('verificar-foco','foco-confirmar',*c.p(x-14,y-14),c.e,de=t(46.05),seca=True)
    c.plano('conjunto','helena',ate=t(25.77))
    k.gesto('helena',t(23.82),'apresentar',1.46)
    corte(c,'bloco-comecar',319,253,757,26.25,28.05,entra=.48)
    corte(c,'bloco-0-0',340,346,743,28.05,30.07)
    corte(c,'bloco-0-1',326,265,719,30.07,30.90)
    c.plano('conjunto','helena',de=t(30.9),ate=t(32.40))
    k.gesto('helena',t(30.96),'apresentar',1.26)
    corte(c,'bloco-0-1',326,265,719,32.4,33.76)
    corte(c,'palco',977,341,722,33.76,37.30)
    corte(c,'bloco-2-1',340,487,780,37.3,38.57)
    corte(c,'bloco-2-0',479,285,836,38.57,39.24)
    corte(c,'palco',980,349,717,39.24,40.04)
    corte(c,'ator-estrela',1007,362,494,40.04,41.08)
    corte(c,'contorno-enviar',1058,74,640,envia,confirma)
    corte(c,'verificar-janela',640,414,808,confirma)
    k.r['situacoes']=[dict(acao='ir primeiro para a frente e depois duas vezes para o lado',ilustracao='painel-laranja1-1')]
    k.fechar(ID+'4')


def gerar():
    import arte_estrela
    arte_estrela.gerar()
    parte1()
    parte2()
    parte3()
    parte4()


if __name__ == '__main__':
    gerar()
