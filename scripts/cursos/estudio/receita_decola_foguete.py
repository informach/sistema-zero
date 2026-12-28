"""Decola, foguete! Uma aula por vez. Partes 1234 e 567."""
import json
import sys
import receita_cade_passaro as P
import receita_robo_explorador as R
from receita_trilha import RAIZ
from receita_cena_viva import quadro
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from relogio_da_fala import Relogio

CURSO, ID = 'decola-foguete-', 'criacao-de-jogos-explorador-a05-p0'
M = json.loads(MEDIDAS.read_text(encoding='utf8'))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads((RAIZ / 'scripts/cursos/estudio/decola-foguete-tempos.json').read_text(encoding='utf8'))

FALA = 'No escuro, pode contar comigo!'
MARCA = [[0,0],[.88,.92],[1.59,1.18],[1.6,1.23],[1.62,1.33],[1.68,1.48],[1.83,1.5],[1.85,1.66],[1.86,1.72],[1.87,1.9],[1.9,1.95],[2.1,1.97],[2.12,2.08],[2.14,2.15],[2.46,2.56],[2.88,2.88]]
AJUSTE = {}
POS = {'lampada': (1,1), 'passaro':(2,3),'foguete':(4,3)}
VEZ = 'agora é a sua vez'

def relogio(n, fala=None, quem='zappy'):
    return Relogio(
        'decola-foguete-tempos.json',
        n,
        R.CENAS[ID + str(n)],
        fala,
        AJUSTE.get(n),
        quem,
        MARCA if n == 1 else MARCAS_B if n == 6 else None,
    )


class Mesa(P.Mesa):

    def montar(self, parte):
        self.lisa()
        self.peca('moldura','robo-moldura',*self.p(-20,-20),self.e)
        self.parte('base','base-'+parte)
        self.parte('selo','selo-rodando')
        self.parte('palco','palco')
        return self

    def noite(self, de=None, ate=None, escuro=False, feliz=False, passos=0, salta=False, pronto=False, teste=False):
        area = ('pronto' if pronto else 'palco') + ('-teste' if teste else '')
        nome = ('cena-'+area if teste else 'cena-pronta' if pronto else 'cena')
        x,y,s = M[nome]
        if pronto:
            bx,by = xy('pronto')
            x,y,s = 670+(x-bx)*1.78,155+(y-by)*1.78,s*1.78
        else:
            x,y = self.p(x,y)
            s*=self.e
        s=round(s,5)
        tag=str(len(self.ids))
        self.peca('cena-noite'+tag,'cenario-noite',x,y,s,de,ate,seca=True)
        if escuro:
            self.peca('cena-escuro'+tag,'decola-sombra',x,y,s,de,ate,seca=True)
        self.onde={}
        for quem,(i,j) in POS.items():
            u=x+CASA[0]*(i+.5)*s
            v=y+CASA[1]*(j+.5)*s
            self.onde[quem]=(u,v)
            arte = 'decola-'+quem+'-noite' if escuro else 'decola-feliz' if feliz and quem=='passaro' else 'ator-'+quem
            ax,ay=u-55*s,v-54*s
            mov=[]
            if quem=='passaro' and salta:
                n=max(1,round((ate-de)/.76))
                for q in range(n):
                    mov.extend(P.pula(self,de+(ate-de)*q/n,ax,ay,70*s))
            if quem=='foguete' and passos:
                em,casas = passos
                mov = [R.mov(em+.43*q,(ax,ay-CASA[1]*(q+1)*s),.4) for q in range(casas)]
            self.peca('ator-'+quem+tag,arte,ax,ay,s,de,ate,seca=True,**({'mover':mov} if mov else {}))
        return self

    def foco(self, arte, nome, de, ate=None):
        if arte == 'gaveta':
            foco(self, arte, nome, de, ate)
        else:
            super().foco(arte, nome, de, ate)

    def escolhe(self, quem, em, desde):
        chave = 'personagem-' + quem
        self.foco('personagem', chave, desde, em)
        self.toca(em, *self.centro(chave, 0.55, 0.6))
        self.parte('arrumacao-' + quem, 'arrumacao-' + quem, de=em)
        self.marca(POS[quem], em + 0.1, em + 1.5)


class Clipe(P.ClipePassaro):
    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        if int(nome[-1]) in AJUSTE:
            self.r['tratamentoVoz'] = AJUSTE[int(nome[-1])]
        R.ClipeRobo.fechar(self, nome)
        if nome.endswith(('2', '3', '4', '5', '6', '7')):
            self.emendar(('mao', 'contorno', 'halo', 'gaveta', 'ator', 'toque'))
            P.salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


def xy(nome):
    return M[CURSO + nome][:2]


def foco(c, tipo, lugar, de, ate=None):
    x, y = xy(lugar) if isinstance(lugar, str) else lugar
    c.peca(
        'contorno-' + tipo + str(len(c.ids)),
        'decola-foco-' + tipo,
        *c.p(x - 14, y - 14),
        c.e,
        round(de, 3),
        None if ate is None else round(ate, 3),
        seca=True,
    )


def pega(c, nome, tipo, arte, toque, desde, ate=None, lugar=None, destaque=None):
    x, y = xy('pega-' + nome)
    destino = lugar or xy(arte)
    if destaque:
        foco(c, tipo, (x, y), desde, destaque[0])
        foco(c, tipo, (x, y), destaque[1], toque)
    else:
        foco(c, tipo, (x, y), desde, toque)
    if nome.startswith('tres-'):
        # Em trajetos longos, sair pela lateral deixa o encaixe à vista.
        c.dedo([(round(toque,3),x+67,y+46,True,.45)], round(toque+.04,3),
               id=f'mao-{len(c.ids)}',entra=round(toque-.52,3),fora=(364,830))
    else:
        c.toca(toque, x + 67, y + 46)
    c.peca(
        'sai-' + nome,
        CURSO + arte,
        *c.p(x, y),
        c.e,
        toque,
        round(toque + 0.72, 3),
        seca=True,
        mover=[R.mov(toque + 0.04, c.p(*destino), 0.64)],
    )
    c.k.som(toque + 0.68, 'madeira', 0.4)
    c.peca('bloco-' + nome, CURSO + arte, *c.p(*destino), c.e, round(toque + 0.69, 3), ate, seca=True)



def demonstrar(c, luz, voo, verde=None, tentativa=None):
    x,y,e=670,155,1.78
    if verde:
        c.peca('palco-espera',CURSO+'pronto',x,y,e,ate=verde,seca=True)
        c.noite(ate=verde,pronto=True)
        c.peca('contorno-bandeira','contorno-redondo',x+56*e-84,y+50*e-84,1.4,verde-1.13,verde,seca=True)
    c.peca('palco-pronto',CURSO+'pronto-teste',x,y,e,verde,seca=True)
    c.noite(verde or c.de,luz,True,salta=True,pronto=True,teste=True)
    c.noite(luz,feliz=True,passos=(voo,3),pronto=True,teste=True)
    c.peca('halo-acendeu','decola-sim',x+167*e,y+111*e,e,luz,seca=True)
    dedos=[]
    if verde:
        dedos.extend([(verde,(x+59*e,y+56*e),True,.56),(tentativa,c.onde['foguete'],True,.55)])
    dedos.extend([(luz,c.onde['lampada'],True,.51),(voo,c.onde['foguete'],True,.54)])
    c.mao(round(dedos[0][0]-.66,3),*dedos,sai=voo+.21,id='mao-joga',fora=(1570,1130))


AJUSTE[1]=dict(sha256='148fe47ee58fa111f4f665127b759808a0bb6cc6ce4d59269408b02e2cf14efb',tempos=[[0,0],[0.22,0.04],[0.48,0.46],[1.58,1.58],[16.83,16.83],[16.94,17.17],[17.15,17.41],[17.72,17.72],[41.08,41.08],[41.6,41.45],[42.25,42.27],[42.48,42.76],[43.12,43.11],[43.5,43.54],[43.68,44.12],[43.71,44.33],[43.94,44.52],[44.49,44.55],[44.91,44.91]])


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i('o zappy', -0.09),
        t.i('no escuro', -0.05),
        t.i('você vai', -0.13),
        t.i('vamos começar', -0.06),
        t.p('vamos começar'),
    )
    k = Clipe(
        dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - 0.35, 3), ate=round(promessa + 0.32, 3)),
        dict(id=DEDE,x=736,y=252,escala=1.07,de=round(chamada-.43,3)),
        dict(id=DEBINHA,x=355,y=294,escala=1.02,de=round(chamada-.43,3)),
    )
    k.r['dialogos'] = [dict(ator='zappy', fala=FALA, tomada=TEMPOS['zappy']['tomada'], retiming=MARCA)]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=('helena', 'zappy'))
    c.plano('conjunto', 'zappy', ate=perto, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=perto, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', round(entra + 0.27, 3), 'apontar-d', 1.05, 'zappy')
    k.gesto('helena', round(perto + 0.35, 3), 'olhar', 1.7, 'zappy')
    c = k.cena(promessa, chamada)
    demonstrar(c,t.i('se a luz',-.65), t.i('estiver',-.43))
    c.plano('conjunto','helena')
    k.gesto('helena',promessa+.3,'apresentar',1.68)
    c = k.cena(chamada,sala)
    c.plano('medio-da-professora','helena',1.97,960,324,atores=[('helena',960,53,1.16)])
    k.gesto('helena',chamada+.14,'bracos-abertos',.61)
    jogo=t.i('o foguete também',-.08)
    urso=t.i('agora chegou',-.1)
    abriu=t.i('a porta abre',.5)
    voltou=t.i('olha o dedé',-.14)
    novo=t.i('e pode entrar',-.06)
    c=k.cena(sala,jogo,antes=chamada,elenco=(DEDE,DEBINHA))
    c.peca('fundo','decola-clube',0,0,fundoIntegral=True,frente=False)
    c.peca('plaquinha-porta','decola-porta',1170,171,ate=abriu,seca=True,frente=False)
    c.peca('plaquinha-fechada','decola-porta',1170,171,de=urso,ate=novo,seca=True,frente=False)
    c.peca('halo-cracha','decola-cracha',685,574,.63,ate=abriu,seca=True)
    c.peca('halo-entrou','decola-cracha',1377,561,.51,abriu,urso,seca=True)
    c.peca('ator-urso','decola-urso-espera',557,500,.94,urso,voltou+1.39,seca=True,
           mover=[R.mov(urso+.13,(731,488),.91,32)])
    c.peca('ator-feliz','decola-urso-feliz',731,488,.94,voltou+1.39,seca=True,
           mover=[R.mov(novo,(1268,432),.91,66)])
    c.peca('halo-presente','decola-cracha',526,559,.54,voltou+.55,seca=True,
           mover=[R.mov(voltou+.68,(837,755),.73,82),R.mov(novo,(1374,699),.91,66)])
    k.gesto(DEBINHA,sala+.4,'apresentar',1.6)
    k.gesto(DEBINHA,t.i('você está',-.26),'apontar-d',1.36,'halo-cracha-5')
    k.gesto(DEDE,t.i('sim',.06),'cara-feliz',1.88)
    k.gesto(DEDE,abriu+.12,'comemorar',1.21)
    k.gesto(DEDE,voltou+.18,'apresentar',1.68)
    k.som(abriu+.02,'sinal',.21)
    k.som(novo+.02,'sinal',.21)
    c.plano('conjunto', DEBINHA,ate=t.i('você está',-.2))
    c.plano('proximo','halo-cracha',*quadro(k,678,460,1180),de=t.i('você está',-.2),ate=abriu)
    c.plano('conjunto',DEDE,de=abriu,ate=urso,atores=[(DEDE,1418,300,.89)])
    c.plano('proximo','ator-urso',*quadro(k,1160,562,1480),de=urso,ate=voltou)
    c.planos[-1]['compor'].append(dict(ids=[DEDE,DEBINHA],ocultar=True,firme=True))
    c.plano('conjunto',DEDE,de=voltou,atores=[(DEDE,425,252,1.07)])
    c.planos[-1]['compor'].append(dict(ids=[DEBINHA],ocultar=True,firme=True))
    c=k.cena(jogo,None)
    c.lisa()
    demonstrar(c,t.f('toque na lâmpada',-.16),t.f('de novo no foguete',-.26),t.f('bandeira verde',-.15),t.f('toque no foguete',-.1))
    zoom = t.i('toque na bandeira', -.27)
    c.plano('conjunto','helena',ate=zoom)
    c.plano('proximo','palco-espera',*quadro(k,1210,516,1400),de=zoom,ate=t.f('bandeira verde',-.15))
    c.plano('proximo','palco-pronto',*quadro(k,1210,516,1400),de=t.f('bandeira verde',-.15))
    k.gesto('helena',jogo+.26,'apresentar',1.8)
    k.r['situacoes']=[dict(acao='conferir o crachá para abrir a porta',ilustracao='halo-cracha-5'),dict(acao='tocar no foguete antes e depois de acender a luz',ilustracao='palco-pronto-6')]
    k.fechar(ID+'1')


PALCO=(1066,391,625)
FILA=(1056,600,551)
GAVETA=(318,252,637)
MESA=(363,298,538)
ROXA=(331,319,656)
UM='bloco-um-0-sz-frame-cv-comecar'
LUZ='bloco-um-1-sz-cv-luz'
APAGA='bloco-apaga-1-sz-cv-luz'
DOIS='bloco-dois-2-sz-frame-cv-tocar'
ACENDE='bloco-dois-3-sz-cv-luz'
TRES='bloco-tres-4-sz-frame-cv-acender'
CARA='bloco-tres-5-sz-cv-cara'
ROSTO=(1020,522,480)


def grupos(c,n):
    for a in [UM,APAGA,DOIS,ACENDE,TRES,CARA][:2*n]:
        c.parte(a,a)
    return c


def vez(k,t,n):
    etapa='passo-'+str(n+1)
    vira=t.i(VEZ,-.08)
    fala=t.proxima(VEZ,-.04)
    c=grupos(k.cena(vira,fala).montar(etapa),n)
    c.noite()
    if not n:
        c.parte('bloco-tracejado','fantasma')
    k.gesto('helena',vira+.25,'apresentar',1.06,junto=True)
    c.corta((vira,'H'))
    return grupos(k.cena(fala,None,antes=vira).montar(etapa),n)


def programar(c,t,n,sua=False):
    figura,tipo,botao,tema,cmd,bloco = [
        ('lampada','comecar','um-0','luz','um-1',LUZ),
        ('lampada','tocar','dois-2','luz','dois-3',ACENDE),
        ('passaro','acender','tres-4','cara','tres-5',CARA)
    ][n]
    vez=2 if sua else 1
    inicio=t.i('escolha '+('o pássaro' if n==2 else 'a lâmpada'),-.11,1) if sua else t.i(['quem cuida','quem vai receber','eu toco no pássaro'][n],-.1)
    item=t.f('embaixo do palco',-.14,vez)
    amarelo=t.f('a da bandeira',-.13,vez)
    m=t.i('gaveta amarela',-.28,vez)
    v=t.i('gaveta roxa',-.3,vez)
    roxa=t.f('a da carinha',-.17,vez)
    b=t.f(['o da bandeirinha verde','o da mãozinha','o da lâmpada'][n],-.22,vez if n==0 else 1) if sua else t.f(['toco no começar','toco no ao tocar','eu toco nele'][n],-.07)
    d=t.f(['toque no acender','toque no acender','toque na carinha'][n] if sua else ['eu toco nele','toco no acender','toco na carinha'][n],-.07)
    c.escolhe(figura,item,inicio)
    c.abre('quando',amarelo,m,b,'quando-'+figura)
    if not n:
        c.parte('bloco-tracejado','fantasma',ate=b+.69)
    if n==2 and not sua:
        troca=t.i('o ao tocar espera',-.01)
        volta=t.i('o ao acender espera',-.08)
        foco(c,'tocar','pega-dois-2',troca,volta)
    pega(c,botao,tipo,[UM,DOIS,TRES][n],b,amarelo+.13,destaque=(troca,volta) if n==2 and not sua else None)
    c.abre('jeito',roxa,v,d)
    a=t.f('agora toque na lâmpada do bloco',-.18) if not n and sua else t.f('eu toco na lâmpada do bloco',-.2) if not n else None
    q=t.f('escolha a lâmpada apagada' if sua else 'eu escolho a apagada',-.2) if not n else None
    pega(c,cmd,tema,bloco,d,roxa+.13,q)
    if not n:
        foco(c,'campo','campo-luz',t.i('agora toque na lâmpada' if sua else 'olha a lâmpada'),a)
        c.toca(a,*c.centro('campo-luz'),fica=.11)
        c.parte('menu-luz','menu-luz',de=a,ate=q)
        if not sua:
            foco(c,'item','item-luz-0',t.i('duas a acesa',.1),t.i('a apagada',-.04,1))
        foco(c,'item','item-luz-1',a+.19 if sua else t.i('a apagada',0,1),q)
        c.toca(q,*c.centro('item-luz-1'))
        c.parte('bloco-apagar',APAGA,de=q)
        if not sua:
            foco(c,'apagar',APAGA,t.i('o nome do bloco'),t.i('quando o jogo começar'))
    return inicio,m,v,d


def testar(c,t,play,acende=None,feliz=False):
    c.noite(ate=play)
    c.roda(play,play-1)
    c.noite(play,acende,True)
    if acende:
        c.toca(acende,*c.alvo(1,1),fica=.18)
        c.noite(acende,feliz=feliz)


AJUSTE[2]=dict(sha256='1f8c6c121e8e494c9bf8f7809f1ecc5e1a3e25618aece6f3924b35a5c1741bb1',tempos=[[0,0],[0.26,0.36],[0.67,0.42],[0.76,0.85],[1.41,1.41],[2.11,2.11],[2.51,2.38],[2.96,3.08],[3.42,3.29],[4.83,4.83],[19.03,19.03],[20.17,20.46],[20.83,20.74],[21.4,21.4],[42.14,42.14],[42.8,42.5],[43.2,42.98],[43.72,43.64],[44.06,43.84],[45.5,45.5],[51.84,51.72],[52.34,52.01],[52.61,52.7],[52.98,52.98],[60.23,60.23],[61.08,60.55],[61.4,60.91],[61.63,61.65],[61.95,61.95],[70.93,71.27],[71.7,71.7],[80.8,80.8],[81.46,81.53],[81.76,81.57],[82.4,82.4],[83.13,83.27],[83.58,83.58],[84.68,84.91],[85.4,85.31],[86.4,86.4]])


def parte2():
    frase='Abra a gaveta roxa, a da carinha.'
    marcas=[[0,0],[.09,.04],[.31,.35],[.71,.79],[1.33,1.32],[1.7,1.67],[1.96,1.76],[2.22,2.32],[2.64,2.64]]
    t=Relogio('decola-foguete-tempos.json',2,R.CENAS[ID+'2'],frase,AJUSTE[2],'gaveta',marcas)
    k=Clipe()
    k.r['dialogos']=[dict(ator='helena',fala=frase,tomada=TEMPOS['gaveta']['tomada'],regravacao=True,retiming=marcas)]
    c=k.cena(None,t.i(VEZ,-.08)).montar('passo-1')
    inicio,m,v,d=programar(c,t,0)
    k.gesto('helena',.12,'apresentar',1.51)
    c.marca(POS['lampada'],t.i('olhe o palco',.36),t.i('quando a gente'))
    c.anel(*c.centro('botao-rodar',.5,.5),.66,t.i('apertar rodar'),t.i('o palco precisa'))
    play=t.f('em cima do jogo',-.28)
    testar(c,t,play)
    c.corta((None,'H'),(t.i('olhe o palco',-.17),*PALCO),(inicio,*FILA),(m,*GAVETA),
            (t.i('o que fica'),371,190,522,.45),(t.i('agora vem'), 'H'),(v,*ROXA),
            (t.i('olha a lâmpada',-.22),*MESA,.54),(t.i('quando o jogo começar',-.08),'H'),(t.i('eu aperto rodar',.08),*PALCO))
    c=vez(k,t,0)
    inicio,m,v,d=programar(c,t,0,True)
    testar(c,t,t.f('o botão verde',-.15,2))
    c.corta((c.de,*FILA),(m,*GAVETA),(v,*ROXA),(d+.84,*MESA,.42),(t.i('aperte rodar',-.21),*PALCO),c.verifica(t))
    k.r['situacoes']=[dict(acao='apagar a luz no início do jogo',ilustracao='bloco-apagar-1')]
    k.fechar(ID+'2')


AJUSTE[3]=dict(sha256='bb209131f452bc7a67de022d4cb09caf2a8d2d06f26432b70b67910703b4953c',tempos=[[0,0],[0.74,0.66],[1.13,0.93],[1.19,0.98],[1.34,1.47],[1.96,1.96],[4.83,4.8],[5.65,5.21],[5.92,5.79],[6.17,6.04],[7,7],[10.2,10.2],[10.24,10.53],[11,11],[14.17,14.08],[14.62,14.52],[15.99,16],[16.16,16.42],[16.64,16.51],[16.9,16.99],[18,18],[44,44],[44.67,44.79],[45.97,45.97],[48.5,48.5],[48.99,48.93],[49.23,49.75],[50.16,50.13],[51,51],[65.24,65.24],[65.54,65.92],[66.36,66.23],[67.09,67.25],[67.59,67.63],[68,68]])


def parte3():
    t=relogio(3)
    k=Clipe()
    c=grupos(k.cena(None,t.i(VEZ,-.08)).montar('passo-2'),1)
    escuro=t.f('já apaga a luz',-.06)
    normal=t.i('você já conhece',-.04)
    play=t.f('aperto rodar',-.09)
    luz=t.f('aqui no palco',-.14)
    c.noite(ate=escuro)
    c.roda(escuro,escuro-1.2)
    c.noite(escuro,normal,True)
    c.toca(t.f('se eu tocar na lâmpada',-.1),*c.alvo(1,1))
    c.noite(normal,play)
    c.noite(play,luz,True)
    c.noite(luz)
    c.roda(play,t.i('aperto rodar'))
    c.toca(luz,*c.alvo(1,1),fica=.16)
    inicio,m,v,d=programar(c,t,1)
    mao=t.i('a mãozinha',.04)
    c.parte('gaveta-memoria','gaveta-quando-lampada',de=mao,ate=inicio)
    foco(c,'tocar','pega-dois-2',mao,inicio)
    foco(c,'apaga-grupo',UM,t.i('o de cima'),t.i('o outro acende'))
    foco(c,'acende-grupo',DOIS,t.i('o outro acende'),t.i('aperto rodar'))
    c.corta((None,*PALCO),(normal,'H'),(mao,*GAVETA),(inicio,*FILA),(m,*GAVETA),
            (t.i('e começa outro'),361,317,705,.43),(v,323,355,670),
            (d+.79,367,426,552,.48),(t.i('agora são dois'),363,319,662,.58),
            (t.i('aperto rodar'),*PALCO))
    c=vez(k,t,1)
    inicio,m,v,d=programar(c,t,1,True)
    testar(c,t,t.f('o botão verde',-.15),t.f('lá no palco',-.22))
    c.corta((c.de,*FILA),(m,*GAVETA),(v,323,355,670),(t.i('aperte rodar',-.21),*PALCO),c.verifica(t))
    k.r['situacoes']=[dict(acao='acender a luz ao tocar',ilustracao='bloco-dois-3-1')]
    k.fechar(ID+'3')

AJUSTE[4]=dict(sha256='50ef6a1ec5399a687f90bbc09743ef5e14aa720a2697886fc2d4a418502f8f56',tempos=[[0,0],[1.83,1.83],[2.23,2.05],[3.7,3.7],[4.59,4.53],[5.27,4.84],[5.73,5.62],[6.06,6],[7,7],[9.25,9.22],[9.84,9.65],[10.98,11],[11.94,12.07],[12.49,12.35],[13.82,13.77],[16,16],[27.58,27.54],[28.21,27.97],[28.95,28.8],[30,30],[47,47],[47.4,47.54],[47.9,47.92],[49,49],[52.44,52.43],[52.96,52.86],[54,54],[56.19,56.14],[56.44,56.21],[56.91,56.89],[58,58],[76.85,76.84],[77.41,77.22],[78,78],[81.55,81.72],[82,82.04],[83,83],[86.29,86.38],[86.96,86.77],[88.49,88.64],[88.88,88.88]])


def parte4():
    t=relogio(4)
    k=Clipe()
    c=grupos(k.cena(None,t.i(VEZ,-.08)).montar('passo-3'),2)
    play1=t.f('aperto rodar',-.17)
    luz1=t.f('e toco na lâmpada',-.14)
    play=t.f('vou apertar rodar',-.16)
    luz=t.i('a luz acendeu',.59)
    c.noite(ate=play1)
    c.noite(play1,luz1,True)
    c.noite(luz1,play)
    c.noite(play,luz,True)
    c.noite(luz,feliz=True)
    c.roda(play1,play1-1)
    c.toca(luz1,*c.alvo(1,1),fica=.13)
    c.roda(play,play-1)
    c.marca(POS['passaro'],t.i('agora o pássaro',.15),t.i('eu toco no pássaro',-.16))
    c.marca(POS['lampada'],t.i('eu vou tocar só'),t.i('o que o pássaro'))
    c.toca(luz,*c.alvo(1,1),fica=.12,leva=.43)
    inicio,m,v,d=programar(c,t,2)
    foco(c,'campo','campo-cara',t.i('eu vou deixar'),t.i('vou apertar'))
    c.corta((None,'H'),(t.i('aperto rodar',-.25),*PALCO),
            (inicio,*FILA),(m,*GAVETA),(t.i('este bloco'),326,269,549,.51),
            (t.f('eu toco nele',.01),361,610,563,.61),(v,322,241,633),
            (d+.13,365,653,537,.59),
            (t.i('vou apertar',-.18),*PALCO),(t.i('e ele ficou'),*ROSTO,.5),
            (t.i('eu toquei na'),*PALCO,.45),(t.i('mas quem mudou'),*ROSTO,.58))
    c=vez(k,t,2)
    inicio,m,v,d=programar(c,t,2,True)
    a=t.f('ou tocar nele',-.1)
    fim=t.i('aperte rodar',.04)
    foco(c,'campo','campo-cara',t.i('pode deixar o rosto'),a)
    c.toca(a,*c.centro('campo-cara'),fica=.1)
    c.parte('menu-cara','menu-cara',de=a,ate=fim)
    testar(c,t,t.f('o botão verde',-.15),t.f('lá no palco',-.22),True)
    c.corta((c.de,*FILA),(m,*GAVETA),(v,322,241,633),(d+.13,376,688,554,.59),(fim,*PALCO),(t.i('o rosto do pássaro'),*ROSTO,.47),c.verifica(t))
    k.r['situacoes']=[dict(acao='a luz muda o rosto do pássaro',ilustracao='bloco-tres-5-1')]
    k.fechar(ID+'4')

if __name__ == '__main__':
    for n in sys.argv[1] if len(sys.argv)>1 else '1234':
        globals()['parte'+n]()
