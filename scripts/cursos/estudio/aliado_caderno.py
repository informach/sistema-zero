"""Segunda parte. Duas durações iguais, caderno, a apostila da aula e convite."""
from aliado_pensar import *
def paper():
    a=b(0,0,1920,1080,0,'#407280')+b(0,35,1920,14,6,'#497E86')+b(0,1009,1920,17,6,'#386474')
    a+=b(99,106,1722,862,61,'#133D59')+b(106,78,1708,862,61,'#F49C60',9,N)+b(130,86,1660,824,38,'#E1D8BF',6,N)
    for i in (0,1):
        x=140+i*843
        a+=b(x,72,795,814,28,'#FFFDF4',5,N)
        for u in range(8):a+=ln(f'M{x+40} {240+u*80}h716','#DFE9EA',3)
        for u in range(11):a+=d(905+i*110,142+u*66,14,T)
    for i in range(11):
        y=142+i*66;a+=ln(f'M905 {y}Q961 {y-27} 1015 {y}',N,18)+ln(f'M905 {y}Q961 {y-27} 1015 {y}','#AAC7D6',9)
    return a
def shoe():
    a=e(0,138,274,24,'#F4DCBF')+g(gato(),84,-57,1.04)
    a+=p('M-286 76Q-277 18 -188 10L-22 -57Q4 -61 38 -22Q160 15 204 -31L232 -29Q265 70 248 100L-268 104Z','#3776C8',10,N)
    a+=p('M-285 67Q-178 116 4 81H246Q277 88 258 130H-266Q-307 120 -285 67Z',W,9,N)
    a+=ln('M-182 13L-153 49M-131 -8L-103 28M-75 -27L-50 12',W,15)+star(149,34,1,W)
    return a+e(43,0,37,17,'#FFE9C6',5,INK)+e(182,-6,37,17,'#FFE9C6',5,INK)
def dog():
    a=b(-72,28,132,104,23,'#C48555',6,INK)
    a+=e(0,-20,112,108,'#E3A069',7,INK)
    for x in [-1,1]:
        a+=g(e(0,0,37,77,'#825045',7,INK),x*104,-47,1,-x*21)
        a+=d(x*42,-32,24,W,5,INK)+d(x*42-7,-31,12,INK)+d(x*42-11,-37,4,W)
        a+=ln(f'M{x*46-18} -72q16 -16 35 -7',INK,7)
    return a+e(0,19,68,45,'#FFE8C9',5,INK)+e(0,3,23,16,INK)+e(0,39,11,13,INK)
def cama():
    a=g(dog(),199,-21,.91)
    a+=g(bed(),-71,64,1.1)+g(gato(),-98,22,.92)
    a+=p('M-277 52Q-76 148 134 54V117Q128 171 -80 166Q-255 168 -277 116Z','#8772D9',8,INK)
    return a+g(p('M-36 -8Q-58 -39 -72 -12Q-93 -8 -66 15Q-63 36 -33 11H36Q55 37 71 12Q94 2 72 -16Q50 -37 36 -8Z',W,4,INK),-79,119,.85)+txt('?',304,-144,87,N)
def columns():
    art('livro',paper())
    for i,(verb,color) in enumerate([('Copiar',B),('Inventar um final',T)]):
        a=b(0,0,656,104,39,color)+txt(verb,328,76,72,W,0,617)+txt('O gato saiu da caixa e…',329,211,64,N,1,649)
        art('pagina'+str(i),a,670,239)
    art('tenis',txt('foi dormir no tênis',332,57,62,N,1)+txt('do pai.',332,133,62,N,1)+g(shoe(),334,357),675,521)
    art('cachorro',txt('foi dormir na cama',333,57,62,N,1)+txt('do cachorro.',333,133,62,N,1)+g(cama(),327,339,.94),672,520)
    art('incognita',b(40,118,560,196,60,'#F6EFD7')+txt('?',323,266,160,V)+star(159,169,1,O)+star(484,230,.73,T),640,358)
    art('marca-pagina',b(9,10,747,789,21,'none',12,'#F3A814'),772,811)
    art('foco',ln('M10 23Q96 4 224 20',Y,17),236,48)
def capa():
    # Reutilizar os paths do PDF preenchível. As letras da chamada precisam de leitura a 360 px.
    import pymupdf
    doc=pymupdf.open(root/'docs/aulas-interativas/pais'/course/'apostila.pdf')
    def xy(t):return f'{t.x:.1f} {t.y:.1f}'
    def cor(rgb):return '#'+''.join('%02x'%round(255*v) for v in rgb[:3]) if rgb else 'none'
    a=''
    for q in doc[0].get_drawings():
        if q['rect'].y0>=520 and q['rect'].y1<750:continue
        parts=[];last=None
        for item in q['items']:
            if item[0]=='re':
                r=item[1]
                parts.append('M'+xy(r.tl)+'L'+xy(r.tr)+'L'+xy(r.br)+'L'+xy(r.bl)+'Z');last=None
            elif item[0] in ('c','l'):
                if last!=item[1]:parts.append('M'+xy(item[1]))
                parts.append(item[0].upper()+' '.join(xy(t) for t in item[2:]));last=item[-1]
        if parts:
            if q['closePath']:parts.append('Z')
            a+=p(''.join(parts),cor(q['fill']),round(q['width'] or 0,2),cor(q['color']))
    a+=b(0,510,595,251,0,'#10254C')+txt('APOSTILA DO CURSO PARA PAIS',297,555,19,'#FFE395',1)
    a+=txt('Transformando',297,614,58,W)+txt('o vilão em aliado',297,671,58,Y)
    a+=txt('Como aproveitar o tempo de tela para ajudar seu',297,718,19,W,1)+txt('filho a pensar, fazer escolhas e criar.',297,743,19,W,1)
    art('capa',a,596,843)
    art('baixar',b(0,0,548,110,39,N)+txt('Baixe a apostila',274,79,69,W),548,114)
    a=panel()+b(68,62,820,88,36,N)+txt('Apostila   •   Página 3',476,125,67,W)
    a+=b(72,188,814,337,28,'#FFF8DE',7,'#EEAE23')+txt('O que ele mais gosta',479,282,68,N,1)+txt('de assistir ou jogar?',479,365,68,N,1)+ln('M147 454H816','#998D7A',5)
    art('folha',a,962,630)
    a=panel()+txt('Prática da aula',477,106,60,A)+txt('O tempo de tela',477,213,91,N)+txt('aí em casa',477,297,91,N)
    a+=b(101,370,746,131,24,W,6,'#9BB9CE')+d(175,436,25,'none',6,'#6594B2')+txt('Ver vídeos curtos',513,458,65,N,1)
    art('pratica',a,962,630)
def pad():
    a=p('M-132 -57Q-204 -47 -211 91Q-198 179 -119 96L-76 56H83L133 109Q216 170 208 65Q197 -39 138 -57Z','#6854AE',10,N)
    a+=ln('M-110 -24V43M-144 10H-77',W,23)+d(87,20,17,Y)+d(130,-16,17,R)+ln('M-25 30H30',N,12)
    return a
def timelines():
    a=b(0,0,1920,1080,0,'#E6F5FF')+d(75,0,384,'#D2ECFF')+d(1738,912,355,'#D2ECFF')
    a+=txt('A mesma meia hora',959,181,108)+star(288,129,1.12,O)+star(1653,158,1.2,M)
    art('duas',a)
    for k,verb,day,ic,col in [('antes','?','Ontem',txt('?',0,68,180,B),B),('vendo','Assistindo','Ontem',g(phone(),0,0,.69),B),('jogando','Jogando','Hoje',g(pad(),0,-12,.62),T)]:
        a=b(0,0,1550,282,50,W)+txt(day,493,103,79,N)+g(ic,167,143)
        a+=b(334,143,1130,105,45,col)+txt('30 min',919,217,73,W)
        if k!='antes':a+=txt(verb,1218,104,83,col)
        art(k,a,1562,285)
    art('duracao',b(15,22,993,99,38,N)+txt('O que ele fez nesse tempo?',508,96,71,W),1024,137)
    art('relogio-grande',g(clock(),196,194,1.28),392,391)
    art('observa',ln('M0 5H328',Y,10),331,12)
def objetos():
    columns();timelines();capa()
