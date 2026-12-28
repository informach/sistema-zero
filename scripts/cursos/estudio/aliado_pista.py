"""Receitas flat 2D da aula 2. Rodar depois de aliado_falas2.py."""
from aliado_mapa import *
import sys
H,J,D,E,Z='helena','julio','dede-inventor','debinha-crianca','zappy'
recipes=root/'art/aulas/receitas'/course
clips=json.loads((root/'art/aulas/direcao'/(course+'.json')).read_text('utf8'))['clipes']
text=(root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-1-3.txt').read_text('utf8').splitlines()
def at(i,o=0,fim=False):
    if isinstance(i,int):i=text[i-1].split(' ',1)[1].split('|')[0].replace('“','').replace('”','')
    return dict(fala=i,offset=round(o,4),fim=fim)
def span(a,t):return {n:v for n,v in [('de',a),('ate',t)] if v!=None}
def present(a,t,x=501,y=68,z=2.29):return dict(x=x,y=y,escala=z,**span(a,t))
def start(idx):
    global r,cid
    cid=clips[idx+1]['clipe']
    r=dict(versao=1,cenario='aliado-estudio',esperaViva=True,atores=[],pecas=[],camera=[],gestos=[],situacoes=[],dialogos=json.loads((cache/(cid+'-aliado-dialogos.json')).read_text('utf8')),som=dict(ambiente='nenhum',volume=.73,efeitos=[]))
def actor(name,*where):
    r['atores'].append(dict(id=name,**where[0],retornos=list(where[1:])))
def piece(n,x,y,a,t,z=1,front=True,key='',pop=False,**opts):
    name=key or n
    used={o['id'] for o in r['pecas']}
    while name in used:name+='-r'
    r['pecas'].append(dict(id=name,arte='aliado-'+n,**present(a,t,x,y,z),frente=front,entrada='crescer' if pop else 'fixa',seca=True,**opts))
    return name
def layer(n,a,t,front=True,key=''):return piece(n,0,0,a,t,front=front,key=key,fundoIntegral=True)
def gest(who,ts,pose,dur=1.3,goal=None):
    r['gestos'].append(dict(ator=who,em=ts,pose=pose,segundos=dur,**(dict(alvo=goal) if goal else {})))
def fx(t,k='tecido',v=.10):r['som']['efeitos'].append(dict(em=t,efeito=k,volume=v))
def move(t,x,y,dur=.65,arc=0,**opts):return dict(em=t,x=round(x,2),y=round(y,2),duracao=round(dur,4),arco=arc,**opts)
def capitulo(i,t,a=None):
    key=layer('pista-cap'+str(i),a,t)
    r['situacoes'].append(dict(acao=['A mesma tela','Seguir o manual','Inventar uma saída','Um atalho na pista','Dividir a meia hora'][i],ilustracao=key))
def save():
    (recipes/(cid+'.json')).write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
def plano(who,a,t,cx,cy,z):
    r['camera'].append(dict(alvo=who,zoom=z,centroX=cx,centroY=cy,entradaS=0,saidaS=0,plano='medio-da-professora' if who==H else 'medio',**span(a,t)))
def perto(a,t):plano(H,a,t,607,364,1.59)
def quadro(key,a,t,pop=False):piece(key,863,196,a,t,1,front=False,pop=pop)
def sofa(a,t):
    layer('sala',a,t,False)
    layer('manta',a,t)
def pos(q,lane,ox=189,oy=64,z=3.38,car=1):
    # Parâmetro das duas curvas cúbicas de pista.js, com deslocamento normal de cada faixa.
    if q<=0:x,y,ang=196+q*160,129,0
    elif q>=2:x,y,ang=411+(q-2)*160,129,0
    else:
        u=q if q<1 else q-1
        vs=[(196,129),(260,129),(228,55),(307,55)] if q<1 else [(307,55),(386,55),(353,129),(411,129)]
        def coord(v):
            a,c,h,j=v
            return ((1-u)**3*a+3*(1-u)**2*u*c+3*(1-u)*u*u*h+u**3*j,3*((1-u)**2*(c-a)+2*(1-u)*u*(h-c)+u**2*(j-h)))
        (x,dx),(y,dy)=map(coord,zip(*vs))
        ang=atan2(dy,dx)
    x,y=ox+z*x,oy+z*y
    return x-64*car*cos(ang)-(lane*z-38*car)*sin(ang),y-64*car*sin(ang)+(lane*z-38*car)*cos(ang),round(degrees(ang),2)
def ride(n,a,t,ref,lane,way):
    x,y,_=pos(way[0][1],lane)
    moves=[]
    for (t0,q0),(t1,q1) in zip(way,way[1:]):
        steps=1 if q1<=0 or q0>=2 else max(1,round(abs(q1-q0)*10))
        dt=(t1-t0)/steps
        if q0==q1:continue
        for i in range(steps):
            px,py,giro=pos(q0+(q1-q0)*(i+1)/steps,lane)
            moves.append(move(at(ref,t0+i*dt),px,py,dt,graus=giro))
    piece('auto-'+n,round(x,2),round(y,2),a,t,mover=moves)
def detalhe_tv(a,t,play=True):
    layer('tv-pista',a,t)
    if play:
        layer('tv-controle',a,t)
        piece('pilotar',247,105,a,t)
    else:
        layer('tv-filme',a,t)
        piece('ver',247,105,a,t)
def piloto():
    start(1)
    a=at(53,-.30); y=at(55,2.47); j=at(56,-.36); fim=at(58,.48)
    actor(H,present(None,a),present(at(55,1.97),j),present(at('Mas tem uma coisa',-.55),at(61,.98,True)))
    actor(J,present(a,at(55,1.87),452,53,2.35),present(j,fim,452,53,2.35))
    actor(D,present(a,at(55,1.87),1339,207,2.10),present(j,fim,1339,207,2.1))
    perto(at(50,-.05),at('Pra responder',-.18))
    quadro('pista-escolha',at('Pra responder',-.07),at(51,-.05),True)
    layer('livro',at(51,-.03),at('Vamos fazer uma',.44))
    for i,(img,x) in enumerate([('tenis',211),('cachorro',1053)]):
        piece('pagina'+str(i),x,113,at(51,-.03),at('Vamos fazer uma',.44))
        piece(img,x,330,at(51,-.03),at('Vamos fazer uma',.44))
    quadro('pista-corrida',at('Vamos fazer uma',.46),a)
    sofa(a,at(55,1.87));sofa(j,fim)
    piece('pronto',558,81,a,at(53,2.06))
    inicio=at('tá vendo um vídeo',.19)
    # O amarelo larga na frente. O vermelho ganha por dentro, visível na fala do filho.
    detalhe_tv(inicio,y,False)
    ride('amarelo',inicio,y,54,-10,[(-3.6,-.82),(-.32,-.10),(.10,0),(1.06,1),(2.10,2),(2.63,2.07)])
    ride('vermelho',inicio,y,54,10,[(-3.6,-1.01),(-.32,-.34),(.33,0),(.98,1),(1.64,2),(2.16,2.15)])
    piece('tv-tempo',451,702,inicio,y,mover=[move(at(54,-3.59),1540,702,6.2)])
    quadro('pista-volante',y,j)
    piece('no-sofa',0,0,at(57,.40),fim,fundoIntegral=True)
    layer('passe',at(56,1.03),at(57,.59))
    joga=at(58,-.11);sai=at('Mas tem uma coisa',-.22)
    detalhe_tv(joga,sai)
    # Parar na aproximação durante a pergunta. Os dois voltam a andar depois da resposta.
    ride('amarelo',joga,sai,60,-10,[(0,-.45),(3.47,-.45),(5.05,-.06),(5.72,0),(6.84,1),(7.92,2),(8.13,2.1)])
    ride('vermelho',joga,sai,60,10,[(0,-.245),(3.47,-.245),(4.72,0),(5.83,1),(6.93,2),(7.39,2.15)])
    for name,lane,prev,stop in [('amarelo',-10,-.99,-.45),('vermelho',10,-.81,-.245)]:
        item=next(o for o in r['pecas'] if o['id']=='auto-'+name+'-r')
        x0,y0,_=pos(prev,lane);x1,y1,_=pos(stop,lane)
        item['x']=x0;item['y']=y0
        item['mover'].insert(0,move(at(58,.3),x1,y1,7.18))
    piece('pensaria',249,260,at(59,.11),at(60,1.06),.93)
    layer('tv-freio',at('freia um pouquinho',-.1),at('consegue fazer',.18))
    quadro('pista-fazer',sai,at(61,1.48))
    quadro('lista-usos',at(61,1.48),at('Pra você sentir',.12))
    for i,(word,t) in enumerate([('ver',at(61,1.62)),('jogo',at(61,2.31)),('criar',at('tela criar',-.48,True))]):
        piece('item-'+word,950,248+i*162,t,at('Pra você sentir',.12),.93,pop=True)
    perto(at('Pra você sentir',.17),at(61,-1.02,True))
    layer('mesa-livre',at(61,-.98,True),None)
    gest(H,at(50,.04),'cara-curiosa',2.1)
    gest(H,at('Pra responder'),'apresentar',1.9)
    gest(H,at(51),'cara-feliz',1.61)
    gest(D,at(54),'cara-feliz',1.18);gest(D,at(54,1.62),'cara-surpresa',1.45)
    gest(J,at(56),'cara-curiosa',1.40);gest(D,at(57,.24),'cara-feliz',1.8)
    gest(H,at('Pode até ter'),'pensar',1.6)
    gest(H,at('Quem pôs'),'cara-curiosa',1.39)
    gest(H,at('terceiro jeito'),'mostrar-tres',1.97)
    gest(H,at('Pra você sentir',.56),'cara-feliz',1.48)
    capitulo(0,at(50,-.12))
    save()

def funcoes():
    from aliado_curral import montar
    montar()
    start(2)
    a=at(64,-.06);o=at(66,-.23);u=at(68,-.44);v=at(73,-.25)
    actor(H,present(at(66,-.48),at(68,-2.58)),present(at(73,-.21),at('Lembra do Dedé',-.31)),present(at(75,-.41),at(79,1.05,True)))
    actor(J,present(.19,at(66,-.28),496,69,2.2),present(u,at(73,.31),496,69,2.20))
    actor(E,present(.19,at(66,-.28),1382,116,2.06),present(u,at(73,.38),1382,116,2.06))
    actor(D,present(at('Lembra do Dedé',-.31),at('Ele queria acelerar',.39),1339,207,2.1))
    r['cenario']='aliado-sala'
    layer('bancada-mini',a,o)
    capitulo(1,a)
    t=at('que vêm com',.34); z=at(65,-.45)
    layer('mesa-livre',t,z)
    piece('manual',126,139,t,z)
    piece('curral-vazio',851,248,t,z,.676)
    for i in (0,2,3):
        piece('madeira-'+str(i),851+(120+300*i)*.676,248+380*.676,at(64,3.39+i*.38),z,.676,pop=True)
    piece('madeira-1',1135,700,at('Ela procura',-.32),z,.676,mover=[move(at('e encaixa'),1135,505,.67,14)])
    piece('encaixe',331,471,at('confere a posição',-.01),z,.41)
    fx(at('e encaixa',.65),'clique',.105)
    piece('manual',128,590,z,o,.44)
    piece('potro',853,742,z,o,.33)
    perto(at(66,.03),at('Agora vamos',-.17))
    camada=at('Agora vamos',-.1)
    layer('mesa-livre',camada,at(68,-2.51))
    piece('manual',126,139,camada,at('e usar as mesmas',.18),mover=[move(at('guardar o manual',.11),3,145,.57)])
    piece('curral-base',851,248,camada,at(68,-2.51),.676,mover=[move(at('e usar as mesmas',.21),483,248,.76)])
    capitulo(2,at(68,-.04),at(68,-2.53))
    layer('bancada-mini',u,at(73,.32))
    piece('nova-peca',321,767,u,at(70,-.14),.62)
    piece('madeira-0',1421,767,u,at(69,.12),.62)
    piece('cavalo',1287,757,at(69,.17),at(70,-.14),.53,pop=True)
    m=at(70,-.19); n=at(72,.42); q=at(73,-.08)
    layer('tabuleiro',m,n)
    piece('curral-vazio',240,84,m,n)
    for i in (0,2,3):piece('madeira-'+str(i),360+300*i,464,m,n)
    piece('madeira-1',660,464,m,at(70,.96),mover=[move(at(70,.28),660,503,.56,proporcao=.10)])
    piece('potro',681,685,m,at('Esse que ela',.08),mover=[move(at(70,1.13),681,178,1.2)])
    piece('cavalo',678,688,at('Esse que ela',.09),n,mover=[move(at('Esse que ela',.52),678,650,.63)])
    piece('vao',634,237,at('A entrada tem',-.1),n,.98,pop=True)
    piece('exige',678,855,at('e o cavalo ocupa',.17),n)
    piece('encaixe',658,460,at('A entrada tem',.14),n)
    layer('tabuleiro',q,at('É como ir',-.06))
    piece('curral-vazio',240,84,q,at('É como ir',-.06))
    for i in [0,3]:piece('madeira-'+str(i),360+300*i,464,q,at('É como ir',-.06))
    piece('madeira-1',660,464,q,at(73,5.08),mover=[move(at(73,4.37),660,496,.65,proporcao=.07)])
    piece('madeira-2',960,464,q,at(73,1.35),mover=[move(at(73,.39),1577,331,.84,47)])
    piece('porta-2',1559,646,at(73,1.46),at(73,5.08),mover=[move(at(73,2.03),960,464,.82,48),move(at(73,4.37),1229,496,.65,proporcao=.07)])
    piece('duas-portas',660,465,at(73,3.02),at(73,4.16))
    piece('cavalo',678,650,q,at('É como ir',-.06),mover=[move(at(73,5.56),678,178,1.38)])
    for i,key in enumerate(['madeira-1','porta-2']):
        piece(key,660+300*i,464,at(73,7.57),at('É como ir',-.06),pop=True)
    piece('confirmar',895,692,at(73,8.13),at('É como ir',-.06),pop=True)
    fx(at(73,2.88),'clique',.12);fx(at(73,7.81),'clique',.12)
    quadro('procurar',at('É como ir',-.06),at('Isso é memória',-.09))
    piece('meias',1375,353,at('par de meias',-.04),at('Isso é memória',-.09),.95,pop=True)
    quadro('ideia-memoria',at('Isso é memória',-.09),at(74,-.17))
    quadro('ideia-escutar',at(74,-.05),at('A gente chama esse freio',.47),True)
    quadro('ideia-freio',at('A gente chama esse freio',.47),at('Lembra do Dedé',-.25))
    # A lembrança é um plano do sofá, com o mesmo controle da primeira parte.
    # Mesmo sofá na lembrança do controle.
    layer('manta',at('Lembra do Dedé',-.3),at('Ele queria acelerar',.28))
    layer('no-sofa',at('Lembra do Dedé',-.3),at('Ele queria acelerar',.28))
    piece('pilotar',275,350,at('Lembra do Dedé',-.18),at('Ele queria acelerar',.24))
    detalhe_tv(at('Ele queria acelerar',.25),at(75,-.15))
    ride('amarelo',at('Ele queria acelerar',.25),at(75,-.15),'Ele queria acelerar',-10,[(.4,-.77),(1.56,-.25),(2.53,0),(3.45,1),(4.46,2)])
    layer('tv-freio',at('segurar essa vontade',.04),at('pra fazer a curva',.01))
    quadro('ideia-chuva',at(75,-.07),at('Tem que pensar',.15),True)
    quadro('ideia-sala',at('Tem que pensar',.15),at('Essa capacidade',.34))
    quadro('ideia-mudar',at('Essa capacidade',.34),at('Foi o que a',.05))
    layer('mesa-livre',at('Foi o que a',.05),at(76,-.19))
    for i,item in enumerate(['curral-base','curral-pronto']):
        x=95+i*881
        piece(item,x,295,at('Foi o que a',.05),at(76,-.19),.58)
        piece('cavalo',x+254,625,at('Foi o que a',.05),at(76,-.19),.58)
        piece('vao' if i==0 else 'dois-vaos',x+226,144,at('Foi o que a',.05),at(76,-.19))
    quadro('ideia-pensar',at(76,-.14),at('Vamos ver se',-.15),True)
    perto(at('Vamos ver se',-.1),at(77,-.22))
    quadro('novidade',at(77,.05),at(78,-.12))
    quadro('ideia-vez',at(78,-.05),at(79,.35))
    quadro('ideia-resposta',at(79,.35),at('É aquele freio',-.09))
    quadro('ideia-freio',at('É aquele freio',-.09),at('O outro só queria',-.06))
    quadro('ideia-resposta',at('O outro só queria',-.06),None)
    gest(J,at(65),'cara-feliz',1.54)
    gest(J,at(68,.04),'cara-curiosa',2.19)
    gest(E,at(69),'cara-feliz',2.10)
    gest(E,at(72,.43),'cara-surpresa',1.5)
    gest(H,at(66,.28),'cara-feliz',2.17)
    gest(H,at('Mesmo procurando'),'pensar',1.7)
    gest(H,at('A gente chama esse freio'),'mao-pare',1.41)
    gest(H,at(75,.25),'cara-curiosa',1.93)
    gest(H,at('Essa capacidade'),'apresentar',2.02)
    gest(H,at(76,.14),'mostrar-tres',1.7)
    gest(H,at(77,.57),'mao-pare',2.74)
    gest(H,at(78),'cara-curiosa',1.32)
    gest(H,at(79,.37),'cara-feliz',1.71)
    art('novidade',card(['Ele tem uma','novidade'],g(dialogo(),475,191,1.04)),962,630)
    art('dois-vaos',bloco('2 espaços',383,T),383,106)
    save()


def tempo():
    start(4)
    actor(H,present(None,at(102,-.18)),present(at('E se ele preferir',-.31),at(106,1.14,True)))
    actor(Z,dict(x=1382,y=198,escala=1.22,de=at(100,-.88),ate=at(101,-.13)))
    actor(D,present(at(102,-.16),at('E se ele preferir',-.41),1365,135,2.03))
    gest(H,at(100,.1),'olhar',3.13,Z);gest(H,at(101,.06),'cara-feliz',1.5)
    perto(at(101,.17),at('Lembra do nosso',-.19))
    # O filho reaparece ao lado da folha. O exemplo de tempo conserva 1404 px de largura.
    m=at('Lembra do nosso',-.1); t=at(102,-.12); ini=at('em que momento',-.08)
    layer('duracao-30',m,t);piece('trinta',258,461,m,t)
    layer('sala',t,ini,False)
    layer('mapinha-pronto',t,ini)
    piece('fazer-hoje',110,228,t,ini)
    layer('duracao-30',ini,at('E se ele preferir',-.13))
    piece('trinta',258,461,ini,at('jogar vinte minutos',.22))
    piece('um-tempo',613,776,ini,at(103,.45))
    piece('vinte',258,461,at('jogar vinte minutos',.22),at('E se ele preferir',-.13))
    piece('dez',1194,461,at('os últimos dez',.13),at('E se ele preferir',-.13))
    quadro('hoje-ou-amanha',at('E se ele preferir',.05),at('Dá até pra',.08),True)
    quadro('documento',at('Dá até pra',.08),at(104,-.14))
    quadro('consultar',at(104,-.09),at('Como eu posso participar',.43,True))
    quadro('exemplo-jogar',at('Como eu posso participar',.43,True),at('Tem exemplos pra',.26))
    quadro('conversa-tempo',at('Tem exemplos pra',.26),at(106,-.19))
    gest(H,at('Pode combinar',.07),'cara-feliz',1.23)
    gest(H,'Dá até pra','cara-feliz',1.94)
    gest(H,'Como eu posso participar','cara-curiosa',1.42)
    gest(H,at('Tem exemplos pra',.27),'mostrar-tres',1.85)
    gest(H,at(106,.31),'cara-curiosa',1.61)
    gest(H,'Na próxima aula','cara-feliz',2.32)
    gest(H,'como encontrar','apresentar',1.75)
    quadro('inicio-em-casa',at(106,-.08),at('ninguém der a mínima',1.55),True)
    perto(at('ninguém der a mínima',1.69),at(106,.98,True))
    capitulo(4,at(100,-.06))
    art('inicio-em-casa',card(['Por onde começar','com meu filho?'],g(txt('?',0,91,262,T)+star(96,10,.92),475,173)),962,630)
    art('fazer-hoje',bloco('E se ele quiser testar?',787,N),787,108)
    save()


def main():
    jogo()
    mapa()
    # O mapa é animado diretamente pela receita video-a2-criar.json, no diretório de receitas.
    art('pista-corrida',card(['Uma corrida','de carros'],g(veiculo(),476,194,2.32)),962,630)
    funcoes()
    tempo()
    piloto()
if __name__=='__main__':main()
