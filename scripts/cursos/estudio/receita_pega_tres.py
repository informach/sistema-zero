"""Pega três estrelas! Tempos do áudio já alinhado, incluindo a margem inicial de corte."""
from arte_barra_estudio import CONFIRMAR, ENVIAR
from arte_cena_viva import CASA
from arte_oi_gato import CENA_EM, K
from receita_cena_viva import ClipeJogo, GUIA, lisa, quadro
from receita_estrela import t, corte, anel, mov, mao, verificar, alvo
from receita_trilha import salto

A = 'pega-tres-estrelas'
ID = 'criacao-de-jogos-faisca-a06-p0'
D = 'debinha-crianca'
H = 'helena'
DD = 'dede-crianca'


def clipe(familia=False, zappy=False):
    atores=[dict(id=H,x=295,y=78,escala=1.14)]
    if familia:
        atores.append(dict(id=DD,x=567,y=150,escala=1))
        atores.append(dict(id=D,x=875,y=187,escala=.99))
    if zappy:
        atores.append(dict(id='zappy',x=1230,y=192,escala=1.08))
    k=ClipeJogo('faisca-fin-quarto',atores)
    k.r['esperaViva']=True
    return k


def fechar(k,parte,acao,id,prefixo=ID):
    if parte>1:
        # A mesma mesa e os mesmos blocos já montados persistem nos cortes do Estúdio.
        for nome in ['moldura','base','palco','cena']:
            itens=[p for p in k.r['pecas'] if p['id'].rsplit('-',1)[0]==nome]
            primeiro=itens[0]
            primeiro.pop('ate',None)
            for cena in k.cenas[int(primeiro['id'].split('-')[-1]):]:
                if not hasattr(cena,'aula'):
                    for plano in cena.planos:
                        plano['compor'].append(dict(ids=[primeiro['id']],ocultar=True,firme=True))
            k.cenas[int(primeiro['id'].split('-')[-1])-1].ids.remove(primeiro['id'])
            for p in itens[1:]:
                k.cenas[int(p['id'].split('-')[-1])-1].ids.remove(p['id'])
                k.r['pecas'].remove(p)
                for cena in k.cenas:
                    for plano in cena.planos:
                        if plano['alvo']==p['id']:
                            plano['alvo']=primeiro['id']
    k.r['situacoes']=[dict(acao=acao,ilustracao=id)]
    k.fechar(prefixo+str(parte))


def parte1():
    k=clipe(True)
    k.r['dialogos']=[dict(ator=D,fala='Hoje quem começa sou eu!',tomada='fala-debinha-tres-1')]
    c=k.cena(None,t(34.89),elenco=[H,DD,D])
    c.peca('fundo','estrela-quintal',0,0,fundoIntegral=True,frente=False)
    c.peca('cartao-caixa','tres-caixa',1100,617,de=t(2.16),seca=True)
    for i,s in enumerate([21.35,23.13,32.65]):
        m=[mov(a,(1054+222*(i-j),371),.53) for j,a in enumerate([21.72,23.52][:i],1)]
        m.append(mov(s,(1150+214*i,502),.71,84))
        c.peca('cartao-papel'+str(i),'tres-papel',1054+222*i,371,de=t(2.16),seca=True,mover=m)
        k.gesto(D,t(s-.38),'pressionar',.76,'cartao-papel'+str(i)+'-1')
        k.som(t(s),'sinal',.44)
    c.peca('cartao-festa','tres-festa',1030,206,de=t(33.56))
    c.plano('medio-da-professora',H,1.91,960,325,ate=t(2.16),atores=[(H,960,50,1.16),(D,1730,187,.99),(DD,1860,150,1)])
    c.plano('conjunto',H,de=t(2.16),ate=t(6.76))
    c.plano('proximo',DD,*quadro(k,711,349,900),de=t(6.76),ate=t(9.76))
    c.plano('proximo','cartao-papel0',*quadro(k,1355,627,1100),de=t(9.76),ate=t(15.46))
    c.plano('proximo',D,*quadro(k,875,350,633),de=t(15.46),ate=t(17.74),atores=[(DD,378,150,1)])
    c.plano('conjunto',H,de=t(17.74),ate=t(20.64))
    c.plano('proximo','cartao-papel0',*quadro(k,1120,529,1560),de=t(20.64),ate=t(24.64))
    c.plano('conjunto',H,de=t(24.64),ate=t(31.72))
    c.plano('proximo','cartao-papel0',*quadro(k,1115,518,1590),de=t(31.72),ate=t(34.89))
    k.gesto(H,.1,'aceno',.78)
    k.gesto(H,t(3.15),'apresentar',1.52)
    k.gesto(DD,t(7),'cara-curiosa',2.2)
    k.gesto(D,t(15.65),'cara-feliz',1.68)
    k.gesto(DD,t(18.24),'olhar',1.79,'cartao-caixa-1')
    k.gesto(H,t(26),'e-agora',1.44)
    k.gesto(D,t(26.25),'cara-curiosa',4.76,junto=True)
    k.gesto(D,t(33.66),'maos-ao-alto',.97)
    k.gesto(DD,t(33.64),'pular',.77)
    c=k.cena(t(34.89),None,elenco=[H])
    lisa(c)
    c.peca('jogo-pronto','estrela-pronto',676,116,1.2)
    # Um encontro em câmera lenta. Depois, a bandeira reinicia o jogo inteiro.
    escala=1.2*K
    def pos(col):
        return (676+1.2*CENA_EM[0]+escala*(CASA[0]*(col+.5)-55),
                116+1.2*CENA_EM[1]+escala*(CASA[1]*1.5-54))
    for rodada,tempos in enumerate([[39.86],[45.12,46.29,47.46]]):
        inicio=t(44.55) if rodada else None
        fim=None if rodada else t(44.55)
        gato,estrela=[],[]
        for i,a in enumerate(tempos,1):
            x,y=pos(i)
            gato.append(mov(a-.42,(x,y),.4))
            gato+=salto(x,y,x,y,95,t(a+.04),.52)
            estrela.append(mov(a+.08,pos(i+1),.42))
            ponto= a+.26 if rodada else 41.82
            c.peca(f'ator-ponto{rodada}-{i}','tres-ponto',676+1.2*(796+52*(i-1)),149.6,1.1,
                   de=t(ponto),ate=fim,seca=True,junto=True)
            k.som(t(ponto),'palma-do-jogo',.69,junto=True)
        for j,(nome,passos) in enumerate([('gato',gato),('estrela',estrela)]):
            c.peca('ator-'+nome+str(rodada),'ator-'+nome,*pos(j),escala,
                   de=inicio,ate=fim,seca=True,mover=passos,junto=True)
    c.peca('ator-festa','tres-ponto',1060,352,8,de=t(48.11),seca=True,junto=True)
    k.som(t(48.11),'sinal',.43,junto=True)
    c.peca('contorno-ponto','contorno-redondo',1616,134,.7,de=t(41.74),ate=t(43.46),seca=True)
    c.peca('contorno-bandeira','contorno-redondo',683,116,1,de=t(43.6),ate=t(44.71),seca=True)
    c.mao(t(43.88),(t(44.55),(743,176),True),sai=t(44.65),fora=(519,1120))
    c.plano('conjunto',H,de=t(34.89),ate=t(37.42))
    c.plano('proximo','ator-estrela0',*quadro(k,1037,430,882),de=t(37.42),ate=t(41.38))
    c.plano('proximo','jogo-pronto',*quadro(k,1200,478,1350),de=t(41.38))
    k.gesto(H,t(35.3),'apresentar',1.46)
    fechar(k,1,'Contar encontros e guardar as estrelas','cartao-caixa-1')


INICIO,REPETIR,ANDAR,PULAR,ENCOSTAR,FUGIR,PREMIO,SOM,JUNTAR,FIM=[
    A+'-bloco-'+s for s in ('04-comecar','05-repetir','06-andar','07-pular','00-encostar','01-andar','02-estrela','03-som','08-juntar','10-fim')]
VAZIO='de-novo-de-novo-vazio-repetir'
DOIS='de-novo-de-novo-dois-repetir'


def editor(k,n,inicio=None,fim=None):
    c=k.cena(t(inicio) if inicio else None,t(fim) if fim else None,elenco=[H])
    c.montar(A,GUIA,'floresta',parte={2:'dois',3:2,4:'dois',5:'dois',6:'dois',7:3,8:4}[n])
    lisa(c)
    if n==7 and inicio in (10.92,58.59):
        c.peca('base-estrela','tres-faixa-estrela',*c.p(719,534),c.e,seca=True)
    if n in (5,6):
        c.parte('base-selecao',A+'-base-estrela')
    return c


def bloco(c,id,arte,x,y,de=None,ate=None,**props):
    c.peca('bloco-'+id,arte,*c.p(x,y),c.e,de=t(de) if de else None,ate=t(ate) if ate else None,seca=True,**props)


def gaveta(c,nome,abre,toca,arte,x,y,origem=95):
    gav=A+'-gaveta-'+nome
    _,top,_,_=c.m[gav.replace('gaveta-estrela','gaveta-quando')+'-botao']
    anel(c,nome,65,top+43,abre-.6,abre,1)
    c.parte('gaveta-'+nome,gav,de=t(abre),ate=t(toca))
    c.peca('aberta-'+nome,'gaveta-escolhida',*c.p(16,top-6),c.e,de=t(abre),ate=t(toca),seca=True)
    anel(c,'item-'+nome,183,origem+34,abre+.02,toca,.68)
    c.peca('sai-'+nome,arte,*c.p(146,origem),c.e,de=t(toca),ate=t(toca+.46),seca=True,
           mover=[mov(toca+.04,c.p(x,y),.41)])
    c.k.som(t(toca+.44),'madeira',.43)
    return [(abre,65,top+43),(toca,183,origem+34)]


def jogar(c,n,verde,passos,pulos=(),festa=None):
    anel(c,'verde',765,199,verde-.59,verde+.15,.66)
    c.parte('selo-jogo',A+'-selo-rodando',de=t(verde),ate=t(festa) if festa else None)
    gato,estrela=[],[]
    for i,a in enumerate(passos,1):
        x,y=c.casa(i,1)
        gato.append(mov(a-.31,(x,y),.30))
        if i in pulos:
            gato+=salto(x,y,x,y,44*c.e,t(a+.03),.41)
        if n>=4:
            estrela.append(mov(a,c.casa(i+1,1),.31))
        if n>=5:
            c.peca('ator-ponto'+str(i),'tres-ponto',*c.p(1120+49.5*(i-1),177),.9167*c.e,de=t(a+.21),seca=True)
        if n>=6:
            c.k.som(t(a+.25),'palma-do-jogo',.69)
    c.ator('gato',0,1,mover=gato)
    c.ator('estrela',1,1,**(dict(mover=estrela) if estrela else {}))
    if festa:
        c.peca('ator-festa','tres-ponto',*c.p(886,250),4.75*c.e,de=t(festa))
        c.k.som(t(festa),'sinal',.43)
    return [(verde,765,199),(verde+.58,682,480,False)]


def previa(c,tempos,voltar,*,pula=True,foge=True,pontos=False):
    # Prévia do jogo. Ao voltar à mesa, começar do zero.
    def antepor(nome,passos):
        p=next(o for o in c.k.r['pecas'] if o['id']==f'ator-{nome}-{c.n}')
        p.setdefault('mover',[])[:0]=passos+[mov(voltar,(p['x'],p['y']),.04)]
    gato,estrela=[],[]
    for i,em in enumerate(tempos,1):
        x,y=c.casa(i,1)
        gato.append(mov(em-.37,(x,y),.36))
        if pula:
            gato+=salto(x,y,x,y,51*c.e,t(em+.02),.44)
        if foge:
            estrela.append(mov(em+.04,c.casa(i+1,1),.31))
        if pontos:
            c.peca(f'ator-previa-{i}','tres-ponto',*c.p(1120+49.5*(i-1),177),.9167*c.e,
                   de=t(em+.19),ate=t(voltar),seca=True)
    antepor('gato',gato)
    if estrela:
        antepor('estrela',estrela)


def contar(c,tempos):
    for i,a in enumerate(tempos,1):
        x,y=alvo(c,i,1)
        c.peca(f'sai-conta-{i}',f'conta-{i}',*c.p(x-27,y-139),.38*c.e,
               de=t(a),ate=t(tempos[i] if i<len(tempos) else a+.71),seca=True)


def caminho(c,flag,laranja,repetir,azul,andar,verde,passos):
    c.parte('fantasma',A+'-fantasma',ate=t(flag))
    anel(c,'iniciar',202,153,flag-.79,flag,.82)
    bloco(c,'inicio',INICIO,153,111,flag)
    p=[(flag,202,153)]+gaveta(c,'repetir-e-decidir',laranja,repetir,VAZIO,153,181)
    bloco(c,'vazio',VAZIO,153,181,repetir+.45,andar+.45)
    p+=gaveta(c,'mover',azul,andar,ANDAR,169,255)
    bloco(c,'dois',DOIS,153,181,andar+.45)
    bloco(c,'andar',ANDAR,169,255,andar+.45)
    return p+jogar(c,2,verde,passos)


def parte2():
    k=clipe()
    c=editor(k,2,fim=61.15)
    p=caminho(c,19.02,23.57,24.88,34.54,36.12,54.25,[55,56.39])
    contar(c,[55,56.39])
    previa(c,[15.22,16.45],17.0,pula=False,foge=False)
    mao(c,[p[0],(19.75,540,384,False),*p[1:3],(25.62,560,400,False),*p[3:5],(36.86,602,501,False),*p[5:]],55.03)
    anel(c,'gato',*alvo(c,0,1),8.14,8.77,.56)
    anel(c,'estrela',*alvo(c,1,1),8.82,9.82,.56)
    for i in [1,2]:
        x,y=alvo(c,i,1)
        c.peca('ator-seta'+str(i),'estrela-direita',*c.p(x-70,y-15),.61*c.e,
               de=t(13.64+1.17*i),ate=t(16.94),seca=True)
        anel(c,'casa'+str(i),x,y,13.64+1.17*i,16.94,.54)
    anel(c,'quem',353,149,20.86,22.1,.62)
    anel(c,'vezes',365,219,30.25,32.21,.64)
    anel(c,'seta',352,292,38.64,40.25,.65)
    anel(c,'passo',443,292,42,43.77,.65)
    k.gesto(H,t(2),'apresentar',1.49)
    c.plano('conjunto',H,ate=t(7.87))
    corte(c,'palco',979,342,743,7.87,10.61)
    corte(c,'fantasma',364,298,894,10.61,12.33)
    corte(c,'ator-estrela',918,353,534,12.33,16.97)
    corte(c,'fantasma',295,217,614,16.97,19.02)
    corte(c,'bloco-inicio',310,189,510,19.02,22.38)
    corte(c,'bloco-inicio',282,300,784,22.38,25.5)
    corte(c,'bloco-vazio',322,238,521,25.5,32.73)
    corte(c,'bloco-inicio',279,228,659,32.73,36.71)
    corte(c,'bloco-andar',320,270,492,36.71,40.33)
    corte(c,'ator-estrela',924,357,529,40.33,41.92)
    corte(c,'bloco-andar',330,259,504,41.92,46.62)
    c.plano('conjunto',H,de=t(46.62),ate=t(51.73))
    k.gesto(H,t(46.81),'cara-curiosa',4.25,junto=True)
    corte(c,'palco',978,340,738,51.73,57.07)
    corte(c,'ator-estrela',922,351,516,57.07)
    c=editor(k,2,inicio=61.15)
    p=caminho(c,64.22,65.56,66.63,67.82,68.89,70.43,[71.04,71.88])
    c.plano('conjunto',H,ate=t(62.91))
    k.gesto(H,t(61.56),'apresentar',1.08)
    corte(c,'fantasma',315,236,740,62.91,64.22)
    corte(c,'bloco-inicio',286,300,781,64.22,67.21)
    corte(c,'bloco-inicio',285,255,623,67.21,69.56)
    corte(c,'palco',979,342,743,69.56,73.07)
    verificar(c,p,74.30)
    fechar(k,2,'Andar duas casas com um bloco dentro do Repetir','bloco-andar-1')


def pulo(c,abre,toca,pega,solta,menu,tres,verde,passos,teste=False):
    bloco(c,'inicio',INICIO,153,111)
    bloco(c,'curto',DOIS,153,181,ate=solta)
    bloco(c,'andar',ANDAR,169,255)
    p=gaveta(c,'mover',abre,toca,PULAR,153,352,199)
    bloco(c,'pular',PULAR,153,352,toca+.45,mover=[mov(solta-.92,c.p(169,329),.9)])
    anel(c,'pegar',214,383,pega-.43,pega+.24,.64)
    bloco(c,'alto','tres-repetir-dois',153,181,solta,tres)
    c.k.som(t(solta),'madeira',.46)
    anel(c,'numero',365,219,menu-.69,menu,.73)
    c.peca('gaveta-menu','de-novo-de-novo-menu-vezes',*c.p(155,264),c.e,de=t(menu),ate=t(tres),seca=True)
    anel(c,'tres',310,321,menu+.03,tres,.84)
    bloco(c,'final',REPETIR,153,181,tres)
    if teste:
        anel(c,'fora',211,386,12.7,15.97,.72)
        anel(c,'primeira',765,199,22.68,23.47,.66)
        c.parte('selo-antes',A+'-selo-rodando',de=t(23.32),ate=t(verde))
        p.extend([(11.54,562,545,False),(23.32,765,199),(23.92,640,470,False)])
    p.extend([(pega,214,383),(solta+.03,230,360,False),(solta+.73,584,502,False),
              (menu,365,219),(tres,310,321)])
    if teste:
        p.append((40.93,596,459,False))
    p+=jogar(c,3,verde,passos,[1,2,3])
    if teste:
        x,y=c.casa(2,1)
        antes=[mov(23.77,c.casa(1,1),.31),mov(24.51,(x,y),.32)]
        antes+=salto(x,y,x,y,53*c.e,t(25.67),.58)+[mov(verde,c.casa(0,1),.08)]
        next(o for o in c.k.r['pecas'] if o['id']=='ator-gato-1')['mover'][:0]=antes
    return p


def parte3():
    k=clipe()
    c=editor(k,3,fim=48.12)
    p=pulo(c,9.53,10.82,31.43,33.19,39.24,40.28,42.03,[43.16,44.72,46.49],True)
    mao(c,p,42.78)
    # O dedo segura a peça até chegar ao encaixe.
    dedo=c.k.r['pecas'][-1]['mover'][6]
    dedo.update(em=t(32.27),duracao=.90)
    previa(c,[6.26,7.91],8.62,foge=False)
    previa(c,[2.28,3.07],3.78,pula=False,foge=False)
    contar(c,[43.16,44.72,46.49])
    corte(c,'ator-estrela',905,338,497,ate=3.8)
    corte(c,'bloco-andar',329,251,516,3.8,5.76)
    corte(c,'ator-estrela',905,338,497,5.76,8.68)
    corte(c,'bloco-inicio',285,259,691,8.68,11.37)
    corte(c,'bloco-pular',315,303,582,11.37,16.18)
    c.plano('conjunto',H,de=t(16.18),ate=t(21.63))
    k.gesto(H,t(16.41),'cara-curiosa',4.61,junto=True)
    corte(c,'palco',984,342,748,21.63,23.77)
    corte(c,'ator-estrela',905,338,494,23.77,27.77)
    corte(c,'bloco-andar',323,306,566,27.77,36.31)
    corte(c,'bloco-inicio',331,255,539,36.31,40.87)
    corte(c,'palco',981,341,748,40.87,42.67)
    corte(c,'ator-estrela',922,338,526,42.67)
    c=editor(k,3,inicio=48.12)
    p=pulo(c,50.51,51.34,52.45,54.13,57.19,58.54,60.15,[60.6,61.41,62.24])
    c.plano('conjunto',H,ate=t(49.75))
    k.gesto(H,t(48.41),'apresentar',1.13)
    corte(c,'bloco-inicio',281,258,650,49.75,51.94)
    corte(c,'bloco-pular',305,310,538,51.94,56.11)
    corte(c,'bloco-inicio',330,254,549,56.11,59.24)
    corte(c,'palco',981,341,748,59.24,62.84)
    verificar(c,p,64.07)
    next(o for o in k.r['pecas'] if o['id']=='mao-2')['mover'][3].update(em=t(53.21),duracao=.9)
    fechar(k,3,'Comparar um pulo no fim com um em cada volta','bloco-pular-1')


def oi(k,fim):
    c=k.cena(None,t(fim),elenco=[H])
    lisa(c)
    c.plano('medio-da-professora',H,1.91,960,325,atores=[(H,960,50,1.16)])
    k.gesto(H,.09,'aceno',.89)


def percurso(c,y=111):
    for id,art,x,dy in [('inicio',INICIO,153,0),('repetir',REPETIR,153,70),('andar',ANDAR,169,144),('pulo',PULAR,169,218)]:
        bloco(c,id,art,x,y+dy)


def fugir(c,selecao,amarela,encosta,azul,anda,verde,passos):
    percurso(c)
    anel(c,'selecao',820,604,selecao-.76,selecao+.25,.59)
    c.parte('base-estrela',A+'-base-estrela',de=t(selecao))
    p=[(selecao,820,604),(selecao+.6,702,719,False)]
    p+=gaveta(c,'estrela',amarela,encosta,ENCOSTAR,153,454,199)
    bloco(c,'contato',ENCOSTAR,153,454,encosta+.45)
    p+=[(encosta+.63,596,680,False)]
    p+=gaveta(c,'mover',azul,anda,FUGIR,153,524)
    bloco(c,'fuga',FUGIR,153,524,anda+.45)
    return p+jogar(c,4,verde,passos,[1,2,3])


def parte4():
    k=clipe()
    # A vogal de "Olha" começa em 45,65 s na tomada, antes do silêncio indicado pelo alinhador.
    # Corrigir os fonemas antes da pausa mantém a palavra inteira e desloca a ação seguinte em 0,49 s.
    k.r['tratamentoVoz'] = dict(
        sha256='329496d1decd4d6b422d6bfe73f7322fadebfce75e3e7c6050c0328912ecd5e2',
        tempos=[[45.32, 45.32], [46.139999, 45.65], [46.16, 45.75], [46.18, 45.81],
                [46.25, 45.93], [46.32, 46.03], [46.360001, 46.27], [46.450001, 46.42],
                [46.599998, 46.599998]])
    oi(k,4.31)
    c=editor(k,4,4.31,12.68)
    percurso(c)
    mao(c,jogar(c,3,5.32,[6.36,7.31,8.25],[1,2,3]),6.02)
    corte(c,'palco',980,341,749,ate=6.08)
    corte(c,'ator-estrela',920,345,526,6.08)
    anel(c,'parada',*alvo(c,1,1),9.58,12.3,.62)
    c=editor(k,4,12.68,58.91)
    p=fugir(c,22.14,26.56,28.11,35.58,36.93,52.40,[53.31,55.07,56.82])
    previa(c,[16.06],19.65)
    mao(c,[*p[:7],(37.68,602,698,False),*p[7:]],53.22)
    anel(c,'quem',*alvo(c,2,1),17.6,19.36,.59)
    anel(c,'personagem',381,493,29.53,30.28,.57)
    anel(c,'gato',487,493,30.35,31.22,.57)
    anel(c,'direita',336,561,42.25,43.67,.64)
    c.plano('conjunto',H,ate=t(14.91))
    k.gesto(H,t(13.07),'apresentar',1.6)
    corte(c,'ator-estrela',906,343,500,14.91,19.64)
    corte(c,'ator-estrela',956,488,642,19.64,25.23)
    corte(c,'bloco-inicio',310,319,861,25.23,28.67)
    corte(c,'bloco-contato',362,502,513,28.67,33.72)
    corte(c,'bloco-contato',294,357,959,33.72,37.47)
    corte(c,'bloco-fuga',363,540,507,37.47,43.82)
    c.plano('conjunto',H,de=t(43.82),ate=t(50.80))
    k.gesto(H,t(44.35),'cara-curiosa',5.38,junto=True)
    corte(c,'palco',982,340,735,50.80,52.87)
    corte(c,'ator-estrela',958,345,522,52.87)
    c=editor(k,4,58.91)
    p=fugir(c,61.97,64.05,65.19,66.43,67.26,68.67,[69.10,69.89,70.68])
    c.plano('conjunto',H,ate=t(60.63))
    k.gesto(H,t(59.16),'apresentar',1.13)
    corte(c,'ator-estrela',956,488,642,60.63,63.03)
    corte(c,'bloco-inicio',309,323,847,63.03,65.71)
    corte(c,'bloco-contato',304,363,932,65.71,67.92)
    corte(c,'palco',978,340,738,67.92,71.07)
    verificar(c,p,72.30)
    fechar(k,4,'Dar à estrela uma reação ao encontro com o gato','bloco-contato-3')


def encontro(c,n,escolher,abrir,tocar,verde,passos):
    # Os dois grupos ficam separados como no Estúdio. A segunda pilha é a da estrela.
    percurso(c,86)
    bloco(c,'contato',ENCOSTAR,153,423)
    bloco(c,'fuga',FUGIR,153,493)
    if n==5:
        gav,art,id,y='cena',PREMIO,'ganho',567
    else:
        bloco(c,'ganho',PREMIO,153,567)
        gav,art,id,y='som',SOM,'palma',632
    x0,y0=206,y-39
    anel(c,'origem',x0,y0,escolher-.67,escolher+.42,.69)
    p=[(escolher,x0,y0),(escolher+.66,612,718,False)]
    p+=gaveta(c,gav,abrir,tocar,art,153,y)
    bloco(c,id,art,153,y,tocar+.45)
    return p+jogar(c,n,verde,passos,[1,2,3])


def parte5():
    k=clipe()
    c=editor(k,5,fim=47.49)
    p=encontro(c,5,22.62,28.55,30.25,41.86,[42.95,44.54,46.52])
    c.parte('selo-retomada',A+'-selo-rodando',ate=t(5.42))
    c.parte('selo-exemplo',A+'-selo-rodando',de=t(12.21),ate=t(15.25))
    previa(c,[12.64],15.25)
    previa(c,[2.21,3.19,4.15],5.42)
    mao(c,[*p[:4],(31.01,602,704,False),*p[4:]],42.65)
    for i in range(3):
        anel(c,'vazio'+str(i),1142+49*i,199,6+.43*i,8.32,.39)
    anel(c,'alvo',*alvo(c,1,1),9.47,12.98,.61)
    anel(c,'premio',1142,199,13.43,15.24,.41)
    anel(c,'quando',190,461,18.9,21.15,.68)
    corte(c,'ator-estrela',953,338,508,ate=4.29)
    corte(c,'palco',981,342,747,4.29,5.63)
    corte(c,'palco',981,342,747,5.63,8.63)
    corte(c,'ator-estrela',913,339,494,8.63,11.34)
    corte(c,'palco',981,342,747,11.34,15.3)
    c.plano('conjunto',H,de=t(15.3),ate=t(18.14))
    k.gesto(H,t(15.67),'apresentar',1.84)
    corte(c,'bloco-contato',351,519,555,18.14,26.82)
    corte(c,'bloco-fuga',304,369,942,26.82,30.85)
    corte(c,'bloco-ganho',356,537,499,30.85,32.44)
    c.plano('conjunto',H,de=t(32.44),ate=t(40.17))
    k.gesto(H,t(34.27),'cara-curiosa',5.16,junto=True)
    corte(c,'palco',983,341,721,40.17)
    c=editor(k,5,47.49)
    p=encontro(c,5,50.02,52.32,53.74,55.21,[55.62,56.42,57.21])
    c.plano('conjunto',H,ate=t(48.96))
    k.gesto(H,t(47.71),'apresentar',1.04)
    corte(c,'bloco-fuga',351,519,534,48.96,51.43)
    corte(c,'bloco-contato',310,362,944,51.43,54.46)
    corte(c,'palco',983,341,721,54.46,58.33)
    verificar(c,p,59.56)
    fechar(k,5,'Ganhar uma estrela no placar a cada encontro','bloco-ganho-1')


def parte6():
    k=clipe()
    c=editor(k,6,fim=29.14)
    p=encontro(c,6,9.77,15.85,16.99,25.89,[26.42,27.26,28.31])
    c.parte('selo-retomada',A+'-selo-rodando',ate=t(6.06))
    previa(c,[2.04,2.91,3.78],6.06,pontos=True)
    mao(c,[*p[:4],(17.71,595,726,False),*p[4:]],26.63)
    anel(c,'som-escolhido',296,670,18.04,18.88,.66)
    corte(c,'palco',981,342,729,ate=6.07)
    c.plano('conjunto',H,de=t(6.07),ate=t(8.41))
    k.gesto(H,t(6.32),'apresentar',1.52)
    corte(c,'bloco-ganho',359,555,574,8.41,14.12)
    corte(c,'bloco-ganho',310,403,1084,14.12,17.52)
    corte(c,'bloco-palma',322,622,512,17.52,19.06)
    c.plano('conjunto',H,de=t(19.06),ate=t(24.37))
    k.gesto(H,t(19.36),'cara-curiosa',4.27,junto=True)
    corte(c,'palco',981,342,729,24.37)
    c=k.cena(t(29.14),t(35.98),elenco=[H])
    lisa(c)
    c.plano('medio-da-professora',H,1.72,960,350,atores=[(H,960,70,1.16)])
    for i,s in enumerate([31.89,33.04,34.19],1):
        k.gesto(H,t(s),'palma',junto=True)
        c.peca('sai-junto-'+str(i),'conta-'+str(i),1290,190,.82,de=t(s-.05),ate=t(s+1),seca=True,junto=True)
    k.gesto(H,t(35.09),'repouso',junto=True)
    k.gesto(H,t(31.67),'cara-feliz',3.54,junto=True)
    c=editor(k,6,35.98,41.04)
    encontro_pronto(c)
    c.ator('gato',3,1)
    c.ator('estrela',4,1)
    corte(c,'bloco-som',340,565,575)
    anel(c,'premio',192,599,38.54,39.66,.59)
    anel(c,'audio',296,670,39.76,40.91,.62)
    c=editor(k,6,41.04)
    p=encontro(c,6,43.48,44.94,45.79,47.03,[47.45,48.23,49.02])
    c.plano('conjunto',H,ate=t(42.53))
    k.gesto(H,t(41.23),'apresentar',1.15)
    corte(c,'bloco-ganho',341,551,545,42.53,44.13)
    corte(c,'bloco-ganho',316,409,1089,44.13,46.47)
    corte(c,'palco',982,340,732,46.47,49.62)
    verificar(c,p,50.85)
    fechar(k,6,'Ouvir e acompanhar as três palmas','bloco-palma-1')


def encontro_pronto(c):
    for id,art,y in [('contato',ENCOSTAR,423),('fuga',FUGIR,493),('ganho',PREMIO,567),('som',SOM,632)]:
        bloco(c,id,art,153,y)


def regra(c,escolhe,abre,junta,verde,fim):
    # Na visão geral, as pilhas anteriores ficam reduzidas à esquerda.
    if c.n==3:
        for nome,art,x,y in [('inicio',INICIO,0,0),('repetir',REPETIR,0,70),('andar',ANDAR,16,144),('pulo',PULAR,16,218),
                            ('contato',ENCOSTAR,0,395),('fuga',FUGIR,0,465),('ganho',PREMIO,0,539),('som',SOM,0,604)]:
            c.peca('bloco-'+nome,art,*c.p(143+x*.45,116+y*.45),.45*c.e,seca=True).pop('ate')
            c.ids.pop()
    next(o for o in c.k.r['pecas'] if o['id']==f'base-estrela-{c.n}')['ate']=t(escolhe)
    anel(c,'selecao',756,604,escolhe-.82,escolhe+.27,.62)
    p=[(escolhe,756,604),(escolhe+.62,690,718,False)]
    p+=gaveta(c,'quando',abre,junta,A+'-um-juntar',352,141,303)
    bloco(c,'um',A+'-um-juntar',352,141,junta+.45)
    p+=[(junta+.66,664,528,False)]
    p+=gaveta(c,'cena',verde,fim,FIM,352,215,199)
    bloco(c,'fim',FIM,352,215,fim+.45)
    return p


def numero(c,menu,tres):
    anel(c,'numero',635,179,menu-.67,menu,.66)
    c.parte('gaveta-menu',A+'-menu-juntar',de=t(menu),ate=t(tres))
    anel(c,'tres',654,282,menu+.08,tres,.82)
    bloco(c,'tres',JUNTAR,334,141,tres)
    return [(menu,635,179),(tres,654,282)]


def parte7():
    k=clipe()
    oi(k,3.81)
    c=editor(k,7,3.81,10.92)
    mao(c,jogar(c,6,4.44,[5.01,6.05,7.2],[1,2,3]),5.18)
    corte(c,'palco',983,341,728)
    c=editor(k,7,10.92,50.78)
    p=regra(c,19.65,22.49,23.75,32.74,33.85)
    p+=jogar(c,7,38.64,[39.66],[1],40.98)
    mao(c,[*p[:7],(34.62,649,519,False),*p[7:]],39.41)
    anel(c,'gato',544,177,24.79,25.42,.56)
    anel(c,'estrela',387,179,25.48,26.18,.55)
    anel(c,'um',619,179,26.32,29.86,.42)
    c.plano('conjunto',H,ate=t(16.89))
    k.gesto(H,t(12.65),'apresentar',1.53)
    corte(c,'ator-gato',940,490,639,16.89,21.41)
    corte(c,'bloco-inicio',323,272,741,21.41,24.25)
    corte(c,'bloco-um',504,196,491,24.25,30.85)
    corte(c,'bloco-um',370,364,948,30.85,34.38)
    corte(c,'bloco-fim',512,208,490,34.38,37.83)
    corte(c,'palco',981,341,733,37.83,42.13)
    c.plano('conjunto',H,de=t(42.13))
    k.gesto(H,t(42.3),'cara-surpresa',1.14)
    k.gesto(H,t(43.57),'cara-curiosa',6.35,junto=True)
    c=editor(k,7,50.78,58.59)
    bloco(c,'um',A+'-um-juntar',352,141,ate=52.69)
    bloco(c,'fim',FIM,352,215)
    p=numero(c,51.63,52.69)
    p+=jogar(c,7,54.03,[54.81,55.72,56.87],[1,2,3],57.64)
    mao(c,p,54.73)
    corte(c,'bloco-fim',526,237,558,ate=53.24)
    corte(c,'palco',982,341,733,53.24)
    c=editor(k,7,58.59)
    p=regra(c,61.03,63.31,64.38,65.67,66.44)
    next(o for o in k.r['pecas'] if o['id']=='bloco-um-5')['ate']=t(69.76)
    p+=numero(c,68.04,69.76)
    p+=jogar(c,7,71.02,[71.48,72.29,73.08],[1,2,3],73.62)
    c.plano('conjunto',H,ate=t(60.12))
    k.gesto(H,t(58.95),'apresentar',1.04)
    corte(c,'ator-gato',940,490,639,60.12,62.39)
    corte(c,'bloco-inicio',322,270,736,62.39,64.93)
    c.planos[-1]['alvo']='bloco-inicio-3'
    corte(c,'bloco-um',370,364,948,64.93,67.09)
    corte(c,'bloco-fim',526,237,558,67.09,70.29)
    corte(c,'palco',981,341,735,70.29,74.38)
    verificar(c,p,75.61)
    fechar(k,7,'Testar a festa cedo demais e corrigir a quantidade','bloco-tres-4')


def praia(c,escolhe,verde,passos,festa):
    bloco(c,'esquerda','tres-lateral',132,95)
    bloco(c,'tres',JUNTAR,334,141)
    bloco(c,'fim',FIM,334,215)
    c.peca('base-praia','tres-faixa-praia',*c.p(719,534),c.e,de=t(escolhe),seca=True)
    x,y,s=c.m['cena']
    c.peca('cena-praia','cenario-praia',*c.p(x,y),s*c.e,de=t(verde),seca=True)
    anel(c,'praia',1096,604,escolhe-.69,escolhe+.17,.6)
    return [(escolhe,1096,604),(escolhe+.61,1245,784,False)]+jogar(c,8,verde,passos,[1,2,3],festa)


def parte8():
    k=clipe(zappy=True)
    k.r['dialogos']=[dict(ator='zappy',fala='Na praia, ainda precisa de três estrelas?',tomada='fala-zappy-tres-1')]
    c=editor(k,8,fim=20.89)
    bloco(c,'esquerda','tres-lateral',132,95)
    bloco(c,'tres',JUNTAR,334,141)
    bloco(c,'fim',FIM,334,215)
    c.ator('gato',3,1)
    c.ator('estrela',4,1)
    for i in range(3):
        c.peca('ator-ponto'+str(i),'tres-ponto',*c.p(1120+49.5*i,177),.9167*c.e,seca=True)
    for i,(x,y,a,b) in enumerate([(1097,604,11.14,12),(1165,604,12.05,12.97),(1232,604,13.05,13.86),(1097,670,13.94,14.77)]):
        anel(c,'lugar'+str(i),x,y,a,b,.58)
    anel(c,'selecao',1097,604,15.06,15.89,.59)
    c.peca('base-praia','tres-faixa-praia',*c.p(719,534),c.e,de=t(15.79),seca=True)
    mao(c,[(15.79,1097,604)],16.05)
    anel(c,'verde',765,199,18.12,19.54,.68)
    c.plano('conjunto',H,ate=t(8.55))
    k.gesto(H,t(2.04),'apresentar',1.55)
    corte(c,'ator-estrela',1014,497,679,8.55,10.76)
    corte(c,'ator-estrela',1045,484,682,10.76,17.55)
    corte(c,'palco',983,341,748,17.55)
    c=k.cena(t(20.89),t(33.69),elenco=[H,'zappy'])
    lisa(c)
    c.plano('proximo','zappy',*quadro(k,1240,545,1220),ate=t(24.33))
    c.plano('conjunto',H,de=t(24.33),atores=[(H,595,76,1.14)])
    k.gesto(H,t(24.42),'olhar',1.47,'zappy')
    k.gesto(H,t(26.28),'e-agora',1.43)
    k.gesto(H,t(27.8),'cara-curiosa',4.86,junto=True)
    c=editor(k,8,33.69,41.18)

    x,y,s=c.m['cena']
    c.peca('cena-praia','cenario-praia',*c.p(x,y),s*c.e,de=t(34.6),seca=True)
    mao(c,jogar(c,8,34.6,[36.35,37.16,37.99],[1,2,3],38.85),35.36)
    corte(c,'palco',982,342,730)
    c=editor(k,8,41.18,54.89)
    p=praia(c,43.53,44.83,[45.26,46.05,46.84],47.34)
    c.foco('enviar',ENVIAR,t(47.76),t(49.33))
    mao(c,[*p,(49.17,1236,-20),(49.94,947,612,False),(54.27,855,606)],54.42)
    c.peca('verificar-sombra','escurecer-estudio',*c.p(-17,-57),c.e,de=t(49.33),seca=True)
    c.peca('verificar-janela','janela-convite',*c.p(384,194),c.e,de=t(49.33),seca=True)
    c.peca('verificar-pergunta','estrela-convite',*c.p(389,322),c.e,de=t(49.98),ate=t(52.81),seca=True)
    x,y,_,_=CONFIRMAR
    c.peca('verificar-foco','foco-confirmar',*c.p(x-14,y-14),c.e,de=t(53.18),seca=True)
    c.plano('conjunto',H,ate=t(42.68))
    k.gesto(H,t(41.38),'apresentar',1.02)
    corte(c,'ator-estrela',1027,490,670,42.68,44.18)
    corte(c,'palco',982,342,730,44.18,47.76)
    corte(c,'contorno-enviar',1058,74,640,47.76,49.33)
    corte(c,'verificar-janela',640,414,808,49.33)
    c=k.cena(t(54.89),None,elenco=[H])
    lisa(c)
    c.plano('medio-da-professora',H,1.85,960,333,atores=[(H,960,50,1.16)])
    k.gesto(H,t(55.33),'aceno',1.31)
    fechar(k,8,'Escolher um lugar e enviar o projeto pronto','verificar-janela-4')


def gerar():
    import arte_pega_tres
    arte_pega_tres.gerar()
    parte1()
    parte2()
    parte3()
    parte4()
    parte5()
    parte6()
    parte7()
    parte8()


if __name__ == '__main__':
    gerar()
