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


DESVIOS = []  # (a partir de quando, segundos): a fala que mudou de lugar depois de corrigir as marcas da tomada


def t(s):
    return round(s - 1.5 + sum(d for em, d in DESVIOS if s >= em), 3)


def clipe(familia=False):
    atores = [dict(id='helena', x=328, y=78, escala=1.16)]
    if familia:
        atores.append(dict(id=D, x=1250, y=228, escala=.96))
    return ClipeJogo('faisca-fin-quarto', atores)


def corte(c, alvo, x, y, largura, de=None, ate=None, entra=0):
    c.plano('proximo', alvo, *quadro(c.k, *c.p(x,y), largura),
            de=t(de) if de else None, ate=t(ate) if ate else None, entra=entra)


def anel(c,nome,x,y,de,ate,k=.76):
    c.peca('contorno-'+nome,'contorno-redondo',*c.p(x-60*k,y-60*k),k*c.e,
           de=t(de),ate=t(ate),seca=True)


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


def rastro(c,coluna,de=None):
    x,y=alvo(c,coluna,2)
    c.peca('ator-rastro'+str(coluna),'estrela-rastro',*c.p(x-6,y-6),c.e,
           de=t(de) if de else None,seca=True)


def verificar(c,passos,quando):
    pos=c.foco('verificar',VERIFICAR,t(quando-1.23))
    passos.append((quando,*[(a-b)/c.e for a,b in zip(pos,(c.x0,c.y0))]))
    mao(c,passos,quando+.22)
    corte(c,'contorno-verificar',1080,785,624,quando-1.23)


def mostrar_subida(c,inicio,fim):
    x,y=alvo(c,3,1)
    anel(c,'cima',x,y,inicio,fim,.59)
    c.peca('contorno-subida','estrela-cima',*c.p(x+32,y+10),.86*c.e,
           de=t(inicio),ate=t(fim),seca=True,
           mover=[mov(inicio+.08,c.p(x+32,y-4),.47)])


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
    # A bola está longe; na hora de contar o plano, ela já está animada.
    k.gesto(D,t(2.3),'cara-preocupada',2.85)
    k.gesto(D,t(5.84),'apresentar',1.53)
    k.gesto('helena',t(8.78),'apresentar',1.68)
    k.som(t(3.24),'passarinho',.28)
    c=k.cena(a,b,elenco=['helena',D])
    quintal(c)
    trilha(c,False,[11.71,13.28,22.62])
    def some(*quem):
        c.planos[-1]['compor'].append(dict(ids=[*quem],ocultar=True))
    # Na pergunta, a Debinha de verdade fica no lugar da figura do tabuleiro.
    viva=(D,1480,500.58,.46)
    c.plano('conjunto','ator-passos',*quadro(k,1194,530,1440),ate=t(14.62))
    some('helena',D)
    c.plano('conjunto','helena',de=t(14.62),ate=t(17.42),atores=[('helena',312,150,1.06),viva])
    some('ator-passos-2')
    c.plano('proximo','cartao-bola',*quadro(k,1330,532,1148),de=t(17.42),ate=t(21.52),atores=[viva])
    some('helena','ator-passos-2')
    c.plano('conjunto','ator-passos',*quadro(k,1194,527,1440),de=t(21.52))
    some('helena',D)
    k.r['esperaViva']=True
    k.gesto('helena',t(14.95),'apontar-d',2.1,'ator-passos-2')
    k.gesto(D,t(17.5),'cara-curiosa',3.9,junto=True)
    for em in (18.3,20):
        k.gesto(D,t(em),'e-agora',1.05,junto=True)
    k.som(t(23.32),'sinal',.45)
    for i,(em,x,y) in enumerate([(26.4,1140,812),(27.18,1480,812),(28,1480,472)]):
        c.anel(f'contorno-passo{i}',x,y,.74,t(em),[])
    c=k.cena(b,None,elenco=['helena'])
    lisa(c)
    c.peca('jogo-pronto','estrela-pronto',676,116,1.2)
    pos=lambda x,y:(676+1.2*(CENA_EM[0]+K*CASA[0]*(x+.5)),116+1.2*(CENA_EM[1]+K*CASA[1]*(y+.5)))
    for nome,x,y in [('estrela',3,1),('gato',1,2)]:
        px,py=pos(x,y)
        def canto(x,y):
            a,b=pos(x,y)
            return a-55*K*1.2,b-54*K*1.2
        trilho=[mov(em,canto(x,y),.42) for em,x,y in [(35.36,2,2),(35.98,3,2),(36.58,3,1)]]
        c.peca('ator-'+nome,'ator-'+nome,*canto(x,y),K*1.2,**(dict(mover=trilho) if nome=='gato' else {}))
    c.peca('contorno-bandeira','contorno-redondo',683,116,1,de=t(33.52),ate=t(35.37),seca=True)
    c.anel('contorno-gato',*pos(3,1),1.25,t(37.04),[])
    k.som(t(35.26),'clique',.45)
    c.plano('conjunto','helena',ate=t(33.02))
    c.plano('proximo','jogo-pronto',*quadro(k,1212,490,1380),de=t(33.5),entra=.48)
    k.gesto('helena',t(30.67),'apontar-d',1.8,'ator-gato-3')
    k.fechar(ID+'1')


def fixar(k):
    """Uma única mesa editável sobre a qual a câmera se move."""
    fixos = ['fundo','moldura','base','palco','cena','ator-estrela']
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



UM = 'pega-tres-estrelas-bloco-01-andar'
DOIS = A+'-bloco-01-andar'
CIMA = A+'-bloco-02-andar'
ENCONTRO = A+'-bloco-03-encostar'
SOM = A+'-bloco-04-som'
CARA = A+'-bloco-05-cara'


def editor(k,parte,inicio=None,fim=None):
    c=k.cena(t(inicio) if inicio else None,t(fim) if fim else None,elenco=['helena'])
    c.montar(A,GUIA,'floresta',parte={2:'dois',3:2,4:'dois',5:4}[parte])
    lisa(c)
    c.ator('estrela',3,1)
    if parte>=3:
        c.parte('bloco-comecar',A+'-bloco-00-comecar')
        c.parte('bloco-dois',DOIS)
    if parte>=4:
        c.parte('bloco-cima',CIMA)
    if parte==5:
        c.parte('bloco-encostar',ENCONTRO,dy=-60)
        c.parte('bloco-som',SOM,dy=-60)
    return c


def gaveta(c,nome,abre,toca,arte,x,y,origem=95):
    gav=A+'-gaveta-'+nome
    _,top,_,_=c.m[gav+'-botao']
    anel(c,nome,65,top+43,abre-.64,abre,1)
    c.parte('gaveta-'+nome,gav,de=t(abre),ate=t(toca))
    c.peca('aberta-'+nome,'gaveta-escolhida',*c.p(16,top-6),c.e,de=t(abre),ate=t(toca),seca=True)
    anel(c,'item-'+nome,183,origem+34,abre+.02,toca,.68)
    c.peca('sai-'+nome,arte,*c.p(146,origem),c.e,de=t(toca),ate=t(toca+.46),seca=True,
           mover=[mov(toca+.04,c.p(x,y),.41)])
    c.k.som(t(toca+.44),'madeira',.43)
    return [(abre,65,top+43),(toca,183,origem+34)]


def quantidade(c,flag,abre,toca,numero,dois):
    c.parte('fantasma',A+'-fantasma',ate=t(flag))
    anel(c,'iniciar',202,153,flag-1,flag,.82)
    c.parte('bloco-comecar',A+'-bloco-00-comecar',de=t(flag))
    p=[(flag,202,153)]+gaveta(c,'mover',abre,toca,UM,153,181)
    c.peca('bloco-um',UM,*c.p(153,181),c.e,de=t(toca+.45),ate=t(dois),seca=True)
    anel(c,'numero',427,218,numero-.66,numero,.75)
    c.peca('gaveta-numeros',A+'-menu-casas',*c.p(145,264),c.e,de=t(numero),ate=t(dois),seca=True)
    anel(c,'escolha',286,321,numero+.03,dois,.85)
    c.parte('bloco-dois',DOIS,de=t(dois))
    return p,[(numero,427,218),(dois,286,321)]


def percurso(c,passos,reacao=None):
    # A reação depende do último passo, nunca do toque na bandeira.
    trajeto=[mov(em,c.casa(x,y),.36) for em,x,y in passos]
    chegada=passos[-1][0]+.36
    sorri=reacao=='carinha'
    c.ator('gato',1,2,mover=trajeto,ate=t(chegada) if sorri else None,seca=True)
    if reacao:
        c.k.som(t(chegada),'palma-do-jogo',.94)
        anel(c,'chegada',*alvo(c,3,1),chegada,chegada+.86,.64)
    if sorri:
        c.peca('ator-feliz','ator-gato-2',*c.casa(3,1),round(c.m['cena'][2]*c.e,5),de=t(chegada),seca=True)


def caminho(a,b,c):
    return [(a,2,2),(b,3,2),(c,3,1)]


def apresentar(c,inicio,fim):
    c.plano('conjunto','helena',ate=t(fim))
    c.k.gesto('helena',t(inicio),'apresentar',min(1.63,fim-inicio-.06))


def fechar(k,n,acao,alvo):
    k.r['situacoes']=[dict(acao=acao,ilustracao=alvo+'-1')]
    fixar(k)
    k.fechar(ID+str(n))


def parte2():
    k=clipe()
    c=editor(k,2,fim=49.73)
    apresentar(c,1.76,4.29)
    corte(c,'ator-estrela',982,376,635,4.29,6.86)
    corte(c,'fantasma',302,215,780,6.86,10.43)
    corte(c,'bloco-comecar',305,166,498,10.43,14.48)
    corte(c,'palco',978,341,730,14.48,17.03)
    corte(c,'bloco-comecar',271,208,713,17.03,19.97)
    corte(c,'bloco-um',337,210,494,19.97,21.55)
    corte(c,'ator-gato',961,403,510,21.55,23.08)
    corte(c,'bloco-um',334,212,511,23.08,24.99)
    corte(c,'palco',964,337,741,24.99,27.35)
    corte(c,'ator-gato',980,393,507,27.35,32.78)
    corte(c,'bloco-comecar',365,250,756,32.78,36.87)
    corte(c,'palco',965,334,741,36.87,38.73)
    corte(c,'ator-gato',978,397,510,38.73)
    p,q=quantidade(c,10.43,18.07,19.43,35.12,36.28)
    anel(c,'gato',365,149,12.47,13.65,.68)
    anel(c,'bandeira',765,199,15.1,16.86,.69)
    anel(c,'direita',338,217,20.03,21.55,.78)
    anel(c,'uma',425,218,23.09,24.89,.74)
    x,y=alvo(c,1,2)
    destino,_=alvo(c,2,2)
    c.peca('contorno-direcao','estrela-direita',*c.p(x+20,y-23),c.e,
           de=t(21.55),ate=t(23.08),seca=True,mover=[mov(21.9,c.p(destino-46,y-23),.62)])
    mao(c,p+[(20.47,336,252,False),(21.7,x,y+36,False),(22.66,destino,y+36,False),
          (23.8,427,248,False)]+rodada(c,26.39)+q+[(37.89,765,199)],38.05)
    anel(c,'reteste',765,199,37.16,38.23,.67)
    anel(c,'falta',*alvo(c,3,2),29.58,32.61,.61)
    percurso(c,[(27.6,2,2),(38.91,1,2),(40.81,2,2),(41.45,3,2)])
    # A mão mostra como se aponta, com a ponta do dedo embaixo do gato, e sai antes da segunda pergunta.
    x,y=alvo(c,3,2)
    c.mao(t(42.55),(t(43.1),c.p(x,y+26),False),sai=t(44.3),fora=(1180,1110),id='mao-mostra')
    rastro(c,1,41.2)
    rastro(c,2,41.86)
    c=editor(k,2,inicio=49.73)
    apresentar(c,49.8,50.79)
    p,q=quantidade(c,51.86,53.34,54.27,55.42,56.22)
    p+=q+[(57.45,765,199)]
    c.parte('selo-jogo',A+'-selo-rodando',de=t(57.45))
    anel(c,'verde',765,199,56.86,57.7,.64)
    percurso(c,[(57.48,2,2),(57.92,3,2)])
    corte(c,'fantasma',303,220,773,50.79,51.86)
    corte(c,'bloco-comecar',303,220,773,51.86,54.98)
    corte(c,'bloco-comecar',370,256,751,54.98,56.84)
    corte(c,'palco',972,346,758,56.84,58.54)
    verificar(c,p,59.77)
    fechar(k,2,'escolher duas casas no mesmo Andar','bloco-dois')


def direcao(c,abre,toca,seta,cima):
    p=gaveta(c,'mover',abre,toca,UM,153,255)
    c.peca('bloco-novo',UM,*c.p(153,255),c.e,de=t(toca+.45),ate=t(cima),seca=True)
    anel(c,'seta',341,293,seta-.62,seta,.83)
    c.peca('gaveta-setas',A+'-menu-setas',*c.p(185,337),c.e,de=t(seta),ate=t(cima),seca=True)
    anel(c,'opcao',341,394,seta+.37,cima,.86)
    c.parte('bloco-cima',CIMA,de=t(cima))
    return p+[(seta,341,293),(cima,341,394)]


def parte3():
    k=clipe()
    c=editor(k,3,fim=49.97)
    apresentar(c,1.7,3.26)
    anel(c,'distancia',438,217,5.44,7,.79)
    p=rodada(c,8.09)
    mostrar_subida(c,13.21,15.59)
    p+=direcao(c,18.88,20.24,27.34,29.73)
    anel(c,'baixo',338,293,24.66,26.47,.8)
    anel(c,'um',422,293,30.34,32.37,.77)
    anel(c,'teste',765,199,33.52,34.63,.69)
    mao(c,p[:4]+[(21.74,530,387,False),p[4],(28.12,550,527,False),p[5],
        (30.67,423,325,False),(34.31,765,199)],34.53)
    percurso(c,[(11.01,2,2),(11.86,3,2),(34.57,1,2),*caminho(36.95,37.72,39.43)])
    anel(c,'parou',*alvo(c,3,1),40.16,42.63,.65)
    corte(c,'bloco-dois',310,215,626,3.26,7.12)
    corte(c,'palco',975,348,703,7.12,10.78)
    corte(c,'ator-estrela',977,391,498,10.78,15.65)
    corte(c,'bloco-comecar',284,223,743,15.65,23.75)
    corte(c,'bloco-novo',323,251,513,23.75,26.79)
    corte(c,'bloco-novo',333,438,835,26.79,29.73)
    corte(c,'bloco-cima',328,253,527,29.73,32.63)
    corte(c,'palco',973,341,723,32.63,35.62)
    corte(c,'ator-estrela',977,391,510,35.62,40.89)
    corte(c,'ator-estrela',1028,359,484,40.89,44.45)
    corte(c,'bloco-dois',307,225,581,44.45)
    c=editor(k,3,inicio=49.97)
    apresentar(c,50.06,51.1)
    p=direcao(c,51.99,53.12,55.66,57.18)
    p.append((58.39,765,199))
    anel(c,'teste',765,199,57.81,58.62,.7)
    c.parte('selo-jogo',A+'-selo-rodando',de=t(58.39))
    percurso(c,caminho(58.43,58.85,59.26))
    corte(c,'bloco-comecar',282,228,738,51.1,53.72)
    corte(c,'bloco-novo',330,252,531,53.72,55.61)
    corte(c,'bloco-novo',338,439,825,55.61,57.18)
    corte(c,'bloco-cima',323,248,567,57.18,57.88)
    corte(c,'palco',981,340,720,57.88,59.87)
    verificar(c,p,61.1)
    fechar(k,3,'subir uma casa depois de andar duas para a direita','bloco-cima')


def festa(c,amarela,encostar,rosa,som):
    p=gaveta(c,'quando',amarela,encostar,ENCONTRO,153,375,199)
    c.parte('bloco-encostar',ENCONTRO,dy=-60,de=t(encostar+.45))
    p+=gaveta(c,'som',rosa,som,SOM,153,445)
    c.parte('bloco-som',SOM,dy=-60,de=t(som+.45))
    return p


def parte4():
    k=clipe()
    c=editor(k,4,fim=50.53)
    c.plano('medio-da-professora','helena',1.9,960,325,ate=t(3.47),
            atores=[('helena',960,51,1.16)])
    k.gesto('helena',.21,'aceno',.96)
    c.plano('conjunto','helena',de=t(3.47),ate=t(5.91))
    k.gesto('helena',t(3.6),'apresentar',1.82)
    p=rodada(c,9.7)
    anel(c,'comecar',202,148,16.69,18.48,.84)
    q=festa(c,23.5,25.18,35.63,36.82)
    anel(c,'gato',359,411,26.23,27.12,.71)
    anel(c,'estrela',503,411,27.13,28.12,.72)
    anel(c,'vaga',197,480,31.39,34.29,.69)
    anel(c,'palma',303,481,39.13,40.67,.72)
    anel(c,'reteste',765,199,41.67,42.69,.65)
    mao(c,p+q[:2]+[(26.28,573,530,False),(31.79,202,511,False)]+q[2:]+[
        (37.58,553,550,False),(42.34,765,199)],42.57)
    percurso(c,[*caminho(10.41,11.17,12.42),(42.49,1,2),*caminho(43.16,43.82,44.55)],'som')
    # Só depois de montar o percurso temos todas as camadas, inclusive o gato.
    # No cumprimento ficam apenas a parede e a Helena.
    mesa = [p['id'] for p in k.r['pecas'] if p.get('frente') and not p.get('de')]
    c.planos[0]['compor'].append(dict(ids=mesa, ocultar=True, firme=True))
    corte(c,'bloco-comecar',302,222,578,5.91,8.39)
    corte(c,'palco',981,344,723,8.39,10.31)
    corte(c,'ator-estrela',982,391,519,10.31,16.48)
    corte(c,'bloco-comecar',309,221,598,16.48,18.78)
    corte(c,'ator-estrela',1025,367,495,18.78,22.48)
    corte(c,'bloco-comecar',291,239,727,22.48,25.67)
    corte(c,'bloco-encostar',354,402,529,25.67,28.24)
    corte(c,'bloco-comecar',322,286,737,28.24,31.29)
    corte(c,'bloco-encostar',337,443,569,31.29,34.52)
    corte(c,'bloco-encostar',284,322,869,34.52,37.34)
    corte(c,'bloco-som',320,448,532,37.34,40.77)
    corte(c,'palco',981,341,715,40.77,42.99)
    corte(c,'ator-estrela',979,389,508,42.99)
    c=editor(k,4,inicio=50.53)
    apresentar(c,50.63,51.79)
    p=festa(c,52.52,53.56,54.69,55.53)
    p.append((56.89,765,199))
    c.parte('selo-jogo',A+'-selo-rodando',de=t(56.89))
    anel(c,'teste',765,199,56.26,57.15,.69)
    percurso(c,caminho(56.92,57.34,57.78),'som')
    corte(c,'bloco-comecar',292,284,770,51.79,54.21)
    corte(c,'bloco-encostar',289,314,870,54.21,56.31)
    corte(c,'palco',981,343,718,56.31,58.43)
    verificar(c,p,59.66)
    fechar(k,4,'ligar o som ao encontro do gato com a estrela','bloco-encostar')


def sorriso(c,selecao,abre,toca,verde):
    anel(c,'som',207,481,selecao-.67,selecao+.38,.73)
    p=[(selecao,207,481)]+gaveta(c,'jeito',abre,toca,CARA,153,519)
    c.parte('bloco-cara',CARA,dy=-60,de=t(toca+.45))
    return p+rodada(c,verde)


def parte5():
    k=clipe()
    c=editor(k,5,fim=40.61)
    apresentar(c,1.7,6.94)
    anel(c,'caminho',207,147,8.88,10.25,.79)
    anel(c,'chegou',207,410,10.36,13.09,.79)
    p=sorriso(c,14.26,21.03,22.48,26.72)
    anel(c,'vaga',202,557,17.35,19.86,.69)
    anel(c,'sorriso',304,554,23.38,24.96,.75)
    mao(c,[p[0],(15.38,468,609,False),(18.39,201,596,False),*p[1:3],
          (23.33,490,622,False),*p[3:]],27.47)
    percurso(c,caminho(28.98,29.55,30.03),'carinha')
    corte(c,'bloco-comecar',318,308,803,6.94,13.16)
    corte(c,'bloco-som',342,469,540,13.16,16.28)
    corte(c,'bloco-som',307,486,644,16.28,20.09)
    corte(c,'bloco-som',265,335,947,20.09,23.08)
    corte(c,'bloco-cara',326,479,535,23.08,25.12)
    corte(c,'palco',980,339,737,25.12,27.27)
    corte(c,'ator-estrela',974,380,502,27.27,30.46)
    corte(c,'ator-estrela',1039,368,483,30.46,33.81)
    corte(c,'bloco-encostar',337,472,574,33.81)
    c=editor(k,5,inicio=40.61)
    apresentar(c,40.69,41.78)
    p=sorriso(c,42.49,43.8,44.75,46.26)
    percurso(c,caminho(46.32,46.86,47.4),'carinha')
    envia,confirma=48.77,50.6
    c.foco('enviar',ENVIAR,t(envia),t(confirma))
    p.extend([(50.52,1236,-20),(51.37,930,655,False),(55.32,855,606)])
    mao(c,p,55.62)
    c.peca('verificar-sombra','escurecer-estudio',*c.p(-17,-57),c.e,de=t(confirma),seca=True)
    c.peca('verificar-janela','janela-convite',*c.p(384,194),c.e,de=t(confirma),seca=True)
    c.peca('verificar-pergunta','estrela-convite',*c.p(389,322),c.e,de=t(51.26),ate=t(53.66),seca=True)
    x,y,_,_=CONFIRMAR
    c.peca('verificar-foco','foco-confirmar',*c.p(x-14,y-14),c.e,de=t(53.78),seca=True)
    corte(c,'bloco-som',322,451,580,41.78,43.04)
    corte(c,'bloco-som',281,344,944,43.04,45.49)
    corte(c,'palco',980,343,720,45.49,46.89)
    corte(c,'ator-estrela',1024,367,482,46.89,envia)
    corte(c,'contorno-enviar',1058,74,640,envia,confirma)
    corte(c,'verificar-janela',640,414,808,confirma)
    fechar(k,5,'fazer o gato sorrir na chegada','bloco-cara')



def gerar():
    import arte_estrela
    arte_estrela.gerar()
    parte1()
    parte2()
    parte3()
    parte4()
    parte5()


if __name__ == '__main__':
    gerar()
