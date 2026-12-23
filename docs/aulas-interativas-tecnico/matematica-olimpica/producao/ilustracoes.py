"""Desenhos matemáticos autorais, usados no PDF, Word e player por dados seguros."""
from pathlib import Path
from math import cos,sin,pi
import base64,io,re,json,shutil
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from gerar_conteudo import ROOT,COMMON,BASE,folder,dump,write,BANDS,NS

ASSETS=COMMON/'assets';ASSETS.mkdir(parents=True,exist_ok=True)
COLORS={'ink':'#20334b','primary':'#0b6b74','teal':'#0b6b74','amber':'#a34a00','blue':'#1b5cf3','violet':'#7036a7','green':'#0b7a3e','red':'#a3271f','paper':'#fafbf7'}

def fonts():
    out=ASSETS/'fontes';out.mkdir(exist_ok=True)
    for name,filename in [('baloo2','Baloo2'),('nunito','Nunito')]:
        s=(ROOT/f'packages/studio/src/official-extensions/gameUiFonts/{name}.ts').read_text(encoding='utf-8')
        tail=s.split('base64:',1)[1];parts=re.findall(r"'([A-Za-z0-9+/=]+)'",tail);b=base64.b64decode(''.join(parts))
        (out/(filename+'.woff2')).write_bytes(b)
        f=TTFont(io.BytesIO(b));f.flavor=None
        if 'fvar' in f:f=instantiateVariableFont(f,{'wght':700 if name=='baloo2' else 500},inplace=True)
        f.save(out/(filename+'.ttf'))
    for n in ['bricolage','atkinson']:
        p=ROOT/f'docs/familias-e-escolas/proposta-recomendada/assets/fonts/{n}.woff2'
        shutil.copy2(p,out/(n+'.woff2'));f=TTFont(p);f.flavor=None
        if 'fvar' in f:
            axes={a.axisTag:(700 if a.axisTag=='wght' and n=='bricolage' else 400 if a.axisTag=='wght' else a.defaultValue) for a in f['fvar'].axes};f=instantiateVariableFont(f,axes,inplace=True)
        f.save(out/(n+'.ttf'))
    shutil.copy2(ROOT/'packages/community-kids/public/zappy/thinking.webp',ASSETS/'zappy.webp')
    shutil.copy2(ROOT/'packages/ui/assets/marca/sistema-zero-kids-horizontal-fundo-claro.svg',ASSETS/'marca-kids.svg')
    refs=ASSETS/'personagens';refs.mkdir(exist_ok=True)
    for name in ['dede','debinha']:
        source=ROOT/f'packages/funnel/public/img/desafio-primeiro-jogo/{name}-fala.webp'
        shutil.copy2(source,refs/(name+'.webp'))
        Image.open(source).save(refs/(name+'.png'))
    write(out/'FONTES.md','Fontes canônicas do Sistema Zero, extraídas dos assets versionados. Baloo 2 e Nunito: SIL Open Font License; licenças em packages/studio/src/official-extensions/fonts/. Bricolage e Atkinson: assets do catálogo visual. Nenhuma fonte foi substituída por uma recomendação genérica.\n')

class Drawing:
    def __init__(self,title,description='',width=800,height=440):self.data=dict(kind='illustration',title=title,description=description or title,width=width,height=height,elements=[])
    def add(self,**x):self.data['elements'].append(x);return self
    def text(self,x,y,s,size=26,color='ink'):return self.add(shape='text',origin=[x,y],text=str(s),size=size,color=color)
    def circle(self,x,y,r=18,color='teal',outline=False):return self.add(shape='circle',center=[x,y],radius=r,color=color,outline=outline)
    def rect(self,x,y,w,h,color='teal',outline=False):return self.add(shape='rect',origin=[x,y],width=w,height=h,color=color,outline=outline)
    def polygon(self,pts,color='blue',outline=False):return self.add(shape='polygon',points=pts,color=color,outline=outline)
    def line(self,pts,color='ink',dashed=False):return self.add(shape='line',points=pts,color=color,dashed=dashed)
    def star(self,x,y,r=23,color='amber'):
        return self.polygon([[round(x+cos(-pi/2+i*pi/5)*(r if i%2==0 else r*.44),2),round(y+sin(-pi/2+i*pi/5)*(r if i%2==0 else r*.44),2)] for i in range(10)],color)
    def sun(self,x,y,r=23):
        self.circle(x,y,r,'amber')
        for i in range(8):self.line([[x+cos(i*pi/4)*(r+6),y+sin(i*pi/4)*(r+6)],[x+cos(i*pi/4)*(r+16),y+sin(i*pi/4)*(r+16)]],'amber')
        return self
    def moon(self,x,y,r=26):
        return self.circle(x,y,r,'blue').circle(x+r*.48,y-r*.28,r*.83,'paper')
    def dots(self,n,x,y,columns=5,color='teal',gap=50,r=16):
        for i in range(n):self.circle(x+i%columns*gap,y+i//columns*gap,r,color)
        return self
    def grid(self,w,h,x=80,y=85,size=45,color='teal'):
        for row in range(h):
            for col in range(w):self.rect(x+col*size,y+row*size,size,size,color,True)
        return self
    def cube(self,x,y,size=38,color='blue'):
        a=size;b=size*.55
        self.polygon([[x,y],[x+a,y-b],[x+2*a,y],[x+a,y+b]],color,True)
        self.polygon([[x,y],[x+a,y+b],[x+a,y+b+a],[x,y+a]],color,True)
        self.polygon([[x+a,y+b],[x+2*a,y],[x+2*a,y+a],[x+a,y+b+a]],color,True)
        return self

def concept(skill,band='inventor'):
    d=Drawing('Uma ideia para enxergar');small=band=='faisca';size=32 if small else 25
    if skill=='trocas-posicionais':
        d.data.update(title='Uma troca conserva o valor',description='Uma placa representa uma centena. Ao lado, dez barras representam dez dezenas. As duas representações valem cem unidades.')
        d.rect(90,100,180,180,'teal',True).text(145,330,'100',32).text(350,210,'=',45)
        for i in range(10):d.rect(460+i%5*52,100+i//5*110,35,90,'blue',True)
        d.text(480,370,'10 dezenas',29)
        return d.data
    if skill=='multiplicar-decompor':
        d.data.update(title='Quatro partes, um mesmo retângulo',description='Retângulo de dimensões 26 e 14, com lados decompostos em vinte mais seis e dez mais quatro. As partes representam produtos parciais que não se sobrepõem.')
        d.rect(170,100,340,180,'teal',True).rect(510,100,105,180,'blue',True).rect(170,280,340,80,'amber',True).rect(510,280,105,80,'violet',True)
        d.text(310,75,'20',30).text(550,75,'6',30).text(90,200,'10',30).text(100,335,'4',30)
        return d.data
    if skill=='divisao-euclidiana':
        d.data.update(title='Grupos completos e sobra',description='Dezesseis unidades: dois grupos completos de sete e duas unidades fora dos grupos. O resto precisa ser menor que sete.')
        for i in range(2):d.rect(55+i*280,80,250,230,'teal',True).dots(7,100+i*280,135,3,'blue',75,18)
        d.circle(685,155,23,'amber').circle(685,245,23,'amber').text(90,390,'Grupos de sete. O que sobra?',30)
        return d.data
    if skill=='operacoes':
        d.data.update(title='Grupos iguais, duas perguntas',description='Quatro bandejas com seis peças em cada. A mesma coleção pode ser contada por grupos ou repartida entre as quatro bandejas.')
        for j in range(4):
            x=60+(j%2)*385;y=55+(j//2)*195;d.rect(x,y,305,155,'teal',True).dots(6,x+50,y+45,3,'amber',85,19)
        return d.data
    if skill=='medidas-unidades':
        d.data.update(title='O comprimento não mudou',description='A mesma fita de seis unidades pequenas corresponde a três unidades grandes, cada uma com o dobro do comprimento. Os começos estão alinhados.')
        d.rect(90,65,600,60,'violet')
        for j,n in enumerate([6,3]):
            for i in range(n):d.rect(90+i*600/n,175+j*110,600/n,60,'teal' if j==0 else 'amber',True)
        d.text(90,400,'Mesma fita. Unidades diferentes.',28)
        return d.data
    if skill=='calendario':
        d.data.update(title='Um movimento por dia',description='Uma semana com sete dias, de segunda a domingo; a seta mostra que depois de domingo vem outra segunda. Marcar o dia inicial não conta como um dia transcorrido.')
        for i,label in enumerate(['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']):d.rect(40+i*103,110,98,125,'teal',True).text(52+i*103,180,label,27)
        d.line([[720,265],[720,325],[80,325],[80,265]],'blue');d.text(140,390,'Sete movimentos: volta à segunda.',28)
        return d.data
    if skill=='extremos':
        d.data.update(title='Comparar todas as possibilidades permitidas',description='Três retângulos de área doze: um por doze, dois por seis e três por quatro. As áreas são iguais e os contornos diferem.')
        for j,(w,h) in enumerate([(12,1),(6,2),(4,3)]):d.grid(w,h,75,55+j*125,42,'teal').text(635,95+j*125,str(w)+' × '+str(h),28)
        return d.data
    if skill=='poligonos':
        d.data.update(title='De um vértice aos outros',description='Um hexágono convexo dividido em quatro triângulos por diagonais a partir do mesmo vértice. Os triângulos não se sobrepõem.')
        pts=[[400+175*cos(-pi/2+i*pi/3),220+175*sin(-pi/2+i*pi/3)] for i in range(6)]
        d.polygon(pts,'teal',True)
        for i in [2,3,4]:d.line([pts[0],pts[i]],'blue')
        return d.data
    if skill=='quadrados-magicos':
        d.data.update(title='Conferir em todas as direções',description='Quadrado com linhas 8,1,6; 3,5,7; 4,9,2. Cada linha, coluna e diagonal principal soma quinze.')
        values=[8,1,6,3,5,7,4,9,2]
        for i,n in enumerate(values):d.rect(220+i%3*90,70+i//3*90,90,90,'teal',True).text(251+i%3*90,126+i//3*90,n,34)
        d.text(550,225,'15',40,'blue');d.line([[240,385],[470,385]],'violet');d.text(285,425,'15',28)
        return d.data
    if skill=='sistemas':
        d.data.update(title='O mesmo par respeita as duas condições',description='Duas barras representam x+y=10 e x−y=2, com x=6 e y=4. A parte que sobra na comparação vale dois.')
        d.rect(100,95,360,65,'teal').rect(460,95,240,65,'amber').text(110,75,'x + y = 10',30)
        d.rect(100,230,360,65,'teal').rect(100,320,240,65,'amber').line([[340,305],[460,305]],'blue').text(380,345,'2',30)
        return d.data
    if skill=='algoritmos':
        d.data.update(title='Desfazer na ordem inversa',description='Procedimento direto: entrada quatro, dobrar, somar três, saída onze. A volta começa retirando três e depois dividindo por dois.')
        for j,vals in enumerate([['4','× 2','8','+ 3','11'],['4','÷ 2','8','− 3','11']]):
            for i,t in enumerate(vals):d.rect(40+i*150,70+j*200,135,100,'teal',True).text(60+i*150,135+j*200,t,29)
        d.text(90,220,'Ir →              ← Voltar',28)
        return d.data
    if skill=='repeticao-combinatoria':
        d.data.update(title='Peças iguais, caixas diferentes',description='Quatro peças idênticas distribuídas como 1,2,1 em três caixas identificadas. A mesma distribuição é representada por quatro estrelas e duas barras separadoras.')
        for j,n in enumerate([1,2,1]):
            d.rect(65+j*250,55,210,150,'teal',True).dots(n,125+j*250,125,2,'amber',75,23).text(125+j*250,250,chr(65+j),30)
        for i,t in enumerate('S|SS|S'):
            if t=='S':d.star(140+i*105,345,28)
            else:d.line([[140+i*105,305],[140+i*105,385]],'blue')
        return d.data
    if skill=='radicais':
        d.data.update(title='Comparar quadrados para localizar uma raiz',description='Quadrados de lados quatro e cinco têm áreas dezesseis e vinte e cinco. A raiz de vinte está entre quatro e cinco.')
        d.grid(4,4,90,60,60).grid(5,5,440,60,60,'blue').text(130,370,'16 < 20',30).text(470,400,'20 < 25',30)
        return d.data
    if band in ['pais','professores']:
        d.data.update(title='Da observação ao próximo passo',description='Um percurso em cinco etapas: observar, compreender a dificuldade, apoiar uma decisão, propor um caso novo e acompanhar a retomada.')
        for i,t in enumerate(['Observe','Compreenda','Apoie','Novo caso','Retome']):
            x=45+(i%3)*250;y=60+(i//3)*190;d.rect(x,y,215,110,['teal','blue','amber','violet','green'][i],True);d.text(x+15,y+65,t,25)
            if i<2:d.line([[x+220,y+55],[x+243,y+55]],'ink')
        return d.data
    if small and skill=='tempo':
        d.data.update(title='Primeiro, depois, por último',description='Três etapas de uma planta: uma semente no vaso, um broto e uma planta com caule e folhas. A ordem representa o crescimento ao longo do tempo.')
        for i,t in enumerate(['Primeiro','Depois','Por último']):
            x=65+i*250;d.rect(x+25,270,140,95,'amber',True);d.circle(x+95,300,14,'amber');d.text(x+5,80,t,29)
            if i>0:d.line([[x+95,280],[x+95,210 if i==1 else 160]],'green');d.polygon([[x+95,230],[x+45,205],[x+65,250]],'green')
            if i==2:d.polygon([[x+95,195],[x+150,165],[x+125,215]],'green')
        return d.data
    if small and skill=='juntar-retirar':
        d.data.update(title='O que chegou?',description='Quatro peças em uma coleção e duas peças novas se juntam. A coleção final contém seis peças. As duas peças novas mantêm uma marca visual diferente para acompanhar a transformação.')
        d.dots(4,100,140,4,'teal',70,24).text(400,153,'+',45).dots(2,540,140,2,'amber',90,24)
        d.dots(4,180,310,6,'teal',75,24).dots(2,480,310,2,'amber',75,24)
        d.line([[400,185],[400,230]],'violet');d.text(140,55,'Veja as peças que chegaram.',30)
        return d.data
    if small and skill=='montagem':
        d.data.update(title='Como as peças se juntam?',description='Duas peças formadas por dois quadradinhos cada estão separadas. O alvo é um quadrado formado por quatro quadradinhos. É preciso juntar as duas peças sem sobrepor nem deixar buracos.')
        d.rect(80,120,80,80,'teal',True).rect(160,120,80,80,'teal',True)
        d.rect(80,270,80,80,'amber',True).rect(160,270,80,80,'amber',True)
        d.line([[300,225],[390,225],[365,205]],'violet');d.grid(2,2,470,145,95,'blue')
        return d.data
    if small and skill=='bloco':
        d.data.update(title='Uma parte que recomeça',description='A regra repete bola e cubo. Três pares aparecem separados por molduras. Falta a última peça do terceiro par.')
        for i in range(3):
            x=55+i*250;d.rect(x,140,220,145,'teal',True).circle(x+55,212,30,'amber')
            if i<2:d.rect(x+120,180,65,65,'blue',True)
            else:d.text(x+135,230,'?',48,'blue')
        d.text(80,65,'Qual parte recomeça?',31)
        return d.data
    if small and skill in ['chance','f-chance']:
        d.data.update(title='O que pode sair de cada caixa?',description='Na caixa da esquerda há três estrelas. Na caixa da direita há uma estrela e dois círculos. Somente na segunda é possível tirar um círculo.')
        for i in range(2):d.rect(70+i*380,95,290,240,'teal',True)
        d.star(140,180,32).star(235,180,32).star(190,270,32)
        d.star(520,180,32).circle(630,180,30,'blue').circle(575,270,30,'blue')
        d.text(100,390,'Só estrelas',30).text(460,390,'Estrela e círculos',30)
        return d.data
    if skill in ['um-a-um','contar-e-comparar','contagem-inicial','contagem','decimal','f-contar']:
        d.data.update(title='Um par de cada vez',description='À esquerda, seis círculos; à direita, seis estrelas. As linhas relacionam uma peça de cada coleção, sem sobras.')
        for i in range(6):
            y=90+i*48;d.circle(220,y,17);d.star(560,y,20);d.line([[255,y],[520,y]],'blue',True)
        d.text(130,42,'Faça pares.',size)
    elif skill in ['juntar-retirar','igual-diferente','problemas-com-desenho','f-operar']:
        d.data.update(title='Veja o que mudou',description='Um grupo tem cinco peças e outro três. A seta mostra a transferência de uma peça do grupo maior para o menor; ambos passam a ter quatro.')
        d.dots(5,135,120).dots(3,490,120,color='amber');d.line([[335,170],[450,170],[430,150]],'violet');d.text(320,215,'1 peça',size)
        d.dots(4,135,290).dots(4,490,290,color='amber');d.text(155,380,'Compare de novo.',size)
    elif skill in ['bloco','sequencias-iniciais','padroes-iniciais','padroes','ciclo','f-padrao']:
        d.data.update(title='A parte que recomeça',description='A regra declarada é repetir estrela, círculo, círculo. São mostrados três blocos de três posições; o terceiro contém uma posição a descobrir.')
        for b in range(3):
            x=70+b*240;d.rect(x,130,210,120,'teal',True);d.star(x+40,190);d.circle(x+105,190,23,'blue')
            if b<2:d.circle(x+170,190,23,'blue')
            else:d.text(x+157,201,'?',38,'violet')
        d.text(73,88,'Qual parte recomeça?',size);d.text(80,320,'1',26);d.text(320,320,'2',26);d.text(560,320,'3',26)
    elif skill in ['formas','formas-e-posicoes','f-forma']:
        d.data.update(title='A posição muda. A forma continua.',description='Dois quadrados iguais, um apoiado numa base e outro girado; os quatro lados permanecem iguais. Ao lado, um triângulo e um círculo para comparar.')
        d.rect(110,100,110,110,'teal',True).polygon([[430,80],[510,160],[430,240],[350,160]],'blue',True)
        d.polygon([[120,360],[200,270],[280,360]],'amber',True).circle(570,315,55,'violet',True);d.text(100,50,'Olhe os lados.',size)
    elif skill in ['caminho','caminhos','orientacao-espacial','f-caminho']:
        d.data.update(title='Do começo ao destino',description='Uma malha de quatro colunas e três linhas. O começo fica no canto inferior esquerdo e o destino no superior direito. Dois caminhos de sete passos seguem ordens diferentes, usando apenas direita e cima.')
        d.grid(4,3,150,110,70);d.line([[150,320],[430,320],[430,110]],'blue');d.line([[150,320],[150,110],[430,110]],'amber',True)
        d.circle(150,320,12,'green').star(430,110,18,'red');d.text(75,380,'Mude a ordem. Confira o destino.',size)
    elif skill in ['comprimento','medir-e-comparar','f-medida','regua']:
        d.data.update(title='Começos alinhados, unidade igual',description='Duas fitas começam na mesma marca. A primeira cobre quatro unidades; a segunda, seis. A régua usa intervalos iguais.')
        d.rect(160,100,280,55,'teal').rect(160,205,420,55,'amber');d.line([[160,75],[160,340]],'violet',True)
        for i in range(8):d.line([[160+i*70,300],[160+i*70,325]]);d.text(153+i*70,360,i,22)
        d.text(90,50,'Alinhe os começos.',size)
    elif skill in ['tempo','tempo-e-medidas','relogio']:
        d.data.update(title='O tempo entre os acontecimentos',description='Relógio às três horas. Ao lado, uma linha do tempo de três a quatro horas, dividida em quatro intervalos de quinze minutos.')
        d.circle(200,205,125,'teal',True)
        for i in range(1,13):d.text(190+sin(i*pi/6)*99,215-cos(i*pi/6)*99,i,20)
        d.line([[200,205],[200,125]],'blue').line([[200,205],[260,205]],'amber')
        d.line([[430,200],[730,200]],'teal')
        for i,label in enumerate(['3h','3h15','3h30','3h45','4h']):d.line([[430+i*75,190],[430+i*75,212]]);d.text(414+i*75,245,label,17)
        d.text(430,310,'4 intervalos',24)
    elif skill in ['montagem','composicao-de-figuras','medidas','area','perimetro']:
        d.data.update(title='Por dentro e pela borda',description='Um retângulo de quatro colunas e três linhas tem doze quadradinhos unitários. O contorno externo está destacado. Ao lado, as mesmas doze unidades formam um retângulo de seis por dois.')
        d.grid(4,3,65,120,60).grid(6,2,430,150,45,'blue');d.line([[65,120],[305,120],[305,300],[65,300],[65,120]],'red');d.text(65,80,'Superfície',size);d.text(430,80,'Outra montagem',size);d.text(70,370,'Conte por dentro. Compare a borda.',size)
    elif skill in ['pistas','logica','logica-n2','logica-em','argumentacao-em','f-pistas','mostrar']:
        d.data.update(title='Duas pistas ao mesmo tempo',description='Três cartões: um triângulo listrado, um quadrado listrado e um círculo sem listras. A pista todos os triângulos são listrados não impede um quadrado de ser listrado.')
        d.polygon([[90,240],[165,100],[240,240]],'teal',True).rect(340,100,140,140,'blue',True).circle(650,170,75,'amber',True)
        for y in [155,180,205]:d.line([[140-(y-155)*.45,y],[190+(y-155)*.45,y]],'teal');d.line([[350,y],[470,y]],'blue')
        d.text(55,320,'Triângulo',23).text(325,320,'Quadrado',23).text(600,320,'Círculo',23)
    elif skill in ['chance','probabilidade','probabilidade-em','condicional','f-chance']:
        d.data.update(title='O que pode sair?',description='Uma caixa contém três peças marcadas A e duas marcadas B. Todas têm a mesma chance de retirada. A tabela separa as cinco peças possíveis, sem equiparar categorias de tamanhos diferentes.')
        d.rect(95,85,340,265,'teal',True)
        for i in range(5):
            x=160+i%3*95;y=155+i//3*115;d.circle(x,y,32,'teal' if i<3 else 'amber',True);d.text(x-9,y+9,'A' if i<3 else 'B',25)
        d.text(490,130,'3 peças A',28).text(490,210,'2 peças B',28).text(490,290,'Mesma chance',23)
    elif skill=='fracoes':
        d.data.update(title='O mesmo inteiro, partes diferentes',description='Três barras com o mesmo comprimento. A primeira está dividida em dois meios, a segunda em seis sextos e a terceira em quatro quartos. Uma metade, três sextos e dois quartos estão destacados, representando a mesma quantidade.')
        for y,parts,label in [(90,2,'1/2'),(205,6,'3/6'),(320,4,'2/4')]:
            for i in range(parts):d.rect(150+i*440/parts,y,440/parts,65,'teal' if i<parts//2 else 'blue',i>=parts//2)
            d.text(640,y+43,label,32)
    elif skill in ['balancas','equacoes','equacoes-em','igualdade','equacao','codigos']:
        d.data.update(title='A mesma mudança dos dois lados',description='Dois lados de uma igualdade: duas peças X e quatro unidades equivalem a dezoito unidades. Retirar quatro unidades de cada lado conserva a igualdade.')
        d.line([[90,260],[700,260]],'ink').polygon([[350,350],[420,260],[490,350]],'violet',True)
        d.rect(130,110,65,65,'teal',True).text(148,153,'X',30).rect(215,110,65,65,'teal',True).text(233,153,'X',30)
        d.dots(4,145,215,4,'amber',40,12);d.dots(18,490,125,6,'blue',32,10)
        d.text(85,405,'Retire a mesma quantidade dos dois lados.',23)
    elif skill in ['simetria','transformacoes']:
        d.data.update(title='Um ponto de cada lado do espelho',description='Uma linha vertical funciona como eixo. Uma peça em L e sua imagem refletida estão a distâncias iguais do eixo e com orientação invertida.')
        d.line([[400,50],[400,385]],'violet',True)
        for x,y in [(160,100),(160,160),(160,220),(220,220)]:d.rect(x,y,60,60,'teal',True);d.rect(800-x-60,y,60,60,'blue',True)
        d.text(110,365,'Compare as distâncias ao eixo.',25)
    elif skill in ['proporcao','semelhanca','porcentagem','porcentagem-n2']:
        d.data.update(title='Dobrar lados não é dobrar área',description='Um quadrado 2 por 2 e outro 4 por 4. O lado dobra; a quantidade de quadradinhos unitários passa de quatro para dezesseis.')
        d.grid(2,2,110,220,55).grid(4,4,420,110,55,'blue');d.text(110,180,'2 × 2',30).text(430,75,'4 × 4',30).text(85,390,'O lado dobra. O que acontece por dentro?',25)
    elif skill in ['restos','estruturas-numericas','paridade','mdc','divisibilidade','inteiros-racionais']:
        d.data.update(title='Grupos completos e sobra',description='Treze peças são organizadas em quatro grupos de três e uma peça fica fora. A igualdade representa 13=4×3+1, com resto menor que o divisor.')
        for i in range(4):d.rect(65+i*165,100,140,160,'teal',True);d.dots(3,95+i*165,145,2,'blue',65,16)
        d.circle(720,310,19,'amber');d.text(105,370,'13 = 4 × 3 + 1',37)
    elif skill in ['gavetas']:
        d.data.update(title='Quando uma repetição é inevitável',description='Sete peças estão distribuídas em três caixas. As contagens são três, duas e duas: se cada caixa tivesse no máximo duas, só haveria seis peças.')
        for i,num in enumerate([3,2,2]):d.rect(65+i*240,110,200,210,'teal',True);d.dots(num,110+i*240,170,2,['blue','amber','violet'][i],85,22)
        d.text(110,385,'Sete peças. Três caixas.',30)
    elif skill in ['tabelas','estatistica','dados']:
        d.data.update(title='Os dados têm escala e unidade',description='Gráfico de colunas com três categorias A, B e C, de frequências 3, 5 e 8. A escala vertical começa em zero e avança de uma em uma unidade.')
        for j in range(9):d.line([[100,350-j*32],[700,350-j*32]],'ink',True);d.text(58,358-j*32,j,20)
        for i,num in enumerate([3,5,8]):d.rect(155+i*180,350-num*32,100,num*32,['teal','blue','amber'][i]);d.text(195+i*180,390,chr(65+i),27)
    elif skill in ['pitagoras','geometria-plana','trigonometria','angulos']:
        d.data.update(title='Um triângulo, relações para conferir',description='Triângulo retângulo com catetos três e quatro, e hipotenusa cinco. O ângulo reto fica entre os dois catetos; o ângulo teta está no vértice junto ao cateto quatro e à hipotenusa.')
        d.polygon([[160,340],[560,340],[560,100]],'teal',True).line([[530,340],[530,310],[560,310]],'amber');d.text(350,390,'4',32).text(600,230,'3',32).text(330,170,'5',32).text(205,325,'θ',29)
    elif skill in ['polinomios','polinomio','funcoes','funcao','funcoes-funcionais','funcional']:
        d.data.update(title='Uma regra, vários valores',description='Gráfico da regra y=x+1 nos pontos de x igual a zero, um, dois e três. A tabela relaciona cada entrada à saída correspondente.')
        d.line([[100,340],[470,340]],'ink').line([[100,340],[100,70]],'ink')
        pts=[[100+x*90,340-(x+1)*55] for x in range(4)];d.line(pts,'blue')
        for x,p in enumerate(pts):d.circle(*p,7,'blue');d.text(92+x*90,373,x,20)
        d.text(540,100,'x     y',27)
        for x in range(4):d.text(540,155+x*55,f'{x}     {x+1}',27)
    elif skill in ['recorrencias','recorrencia','inducao','potencias','reais-potencias']:
        d.data.update(title='A parte antiga e a parte nova',description='Um quadrado de três por três tem nove unidades. Para chegar ao quadrado quatro por quatro, acrescentam-se sete unidades numa borda em L: uma coluna com quatro e uma linha com três novas unidades.')
        d.grid(3,3,100,155,55)
        for y in range(4):
            for x in range(4):d.rect(440+x*55,100+y*55,55,55,'amber' if x==3 or y==3 else 'teal',True)
        d.text(100,375,'3 × 3',30).text(440,375,'4 × 4',30)
    elif skill in ['conjuntos']:
        d.data.update(title='Contar a parte comum uma vez',description='Dois conjuntos em aros sobrepostos. Somente A contém quatro objetos; a interseção contém dois; somente B contém três.')
        d.circle(310,210,145,'teal',True).circle(500,210,145,'blue',True);d.dots(4,230,160,2,'teal',60,12).dots(2,400,180,1,'violet',60,12).dots(3,550,160,1,'blue',55,12);d.text(190,65,'A',32).text(600,65,'B',32)
    elif skill in ['contagem-casos','combinacoes','combinatoria']:
        d.data.update(title='Uma escolha em cada etapa',description='Árvore de possibilidades: primeiro A ou B; depois 1, 2 ou 3. Cada um dos seis caminhos produz um par diferente.')
        d.circle(100,220,16,'ink')
        for i,l in enumerate(['A','B']):
            y=130+i*190;d.line([[120,220],[300,y]],'teal');d.text(310,y+5,l,30)
            for j in range(3):
                yy=y-55+j*55;d.line([[350,y],[590,yy]],'blue');d.text(610,yy+7,l+str(j+1),27)
    elif skill in ['invariantes','invariante']:
        d.data.update(title='A regra de cada passo',description='Tabuleiro quatro por quatro, alternando peças marcadas A e B. Uma seta liga casas vizinhas de cores diferentes: cada passo horizontal ou vertical troca o tipo de casa.')
        for y in range(4):
            for x in range(4):d.rect(210+x*70,70+y*70,70,70,'teal' if (x+y)%2==0 else 'blue',True);d.text(233+x*70,115+y*70,'A' if (x+y)%2==0 else 'B',23)
        d.line([[245,105],[315,105],[315,175],[385,175]],'red');d.text(100,410,'Cada passo troca o tipo de casa.',27)
    else:
        d.data.update(title='Combine vistas para compreender',description='Três cubos unitários apoiados na mesa, com um quarto cubo apoiado sobre um dos anteriores. A vista frontal pode esconder parte da profundidade.')
        d.cube(250,210,55,'teal').cube(360,210,55,'blue').cube(305,150,55,'violet').cube(305,95,55,'amber');d.text(100,390,'Olhe de frente, de cima e de lado.',28)
    return d.data

def save_png(fig,path,scale=2):
    w,h=fig['width'],fig['height'];im=Image.new('RGB',(w*scale,h*scale),COLORS['paper']);draw=ImageDraw.Draw(im)
    for e in fig['elements']:
        c=COLORS[e['color']];p=lambda q:tuple(round(z*scale) for z in q)
        if e['shape']=='circle':
            x,y=e['center'];r=e['radius'];box=(round((x-r)*scale),round((y-r)*scale),round((x+r)*scale),round((y+r)*scale));draw.ellipse(box,outline=c,width=3*scale,fill=None if e['outline'] else c)
        elif e['shape']=='rect':
            x,y=e['origin'];draw.rectangle([p([x,y]),p([x+e['width'],y+e['height']])],outline=c,width=3*scale,fill=None if e['outline'] else c)
        elif e['shape']=='polygon':draw.polygon([p(q) for q in e['points']],outline=c,fill=None if e['outline'] else c,width=3*scale)
        elif e['shape']=='line':draw.line([p(q) for q in e['points']],fill=c,width=3*scale,joint='curve')
        else:
            fp=ASSETS/'fontes/Nunito.ttf'
            if any(ord(c)>255 and ord(c) not in TTFont(fp).getBestCmap() for c in e['text']):fp=Path(r'C:\Windows\Fonts\arial.ttf')
            font=ImageFont.truetype(str(fp),e['size']*scale);x,y=e['origin'];draw.text((x*scale,(y-e['size']*.82)*scale),e['text'],font=font,fill=c)
    path.parent.mkdir(parents=True,exist_ok=True);im.save(path)

def question_figure(q,solution=False):
    topic=q['topic'];nums=[int(x) for x in re.findall(r'\b\d+\b',q['prompt'])]
    d=Drawing('Observe e mostre sua ideia',q['prompt'])
    if topic=='f-tempo':return concept('tempo','faisca')
    if topic=='f-montagem':return concept('montagem','faisca')
    if topic=='f-contar':
        n=int(q.get('value',nums[0] if nums else 4))
        if q['kind']=='justification':
            if solution:
                gap=min(95,600/max(n-1,1))
                for i in range(n):
                    x=100+i*gap;d.circle(x,125,23,'teal').circle(x,300,23,'amber').line([[x,160],[x,265]],'blue')
                d.data['description']='Os dois grupos estão em filas únicas, um acima do outro. Cada linha liga um par de peças, uma de cada grupo; não sobra peça.'
            else:
                gap=min(52,290/max(n-1,1));d.dots(n,55,125,n,'teal',gap,17)
                spots=[(445,110),(670,295),(560,205),(715,125),(450,325),(650,205)]
                for x,y in spots[:n]:d.circle(x,y,23,'amber')
                d.data['description']='Um grupo forma uma fila única. O outro está espalhado, com a mesma quantidade de peças, para comparar por pares.'
        elif solution and 'Espalhe' in q['prompt']:
            spots=[(150,120),(635,310),(380,170),(195,320),(650,115),(460,320)]
            for x,y in spots[:n]:d.circle(x,y,30,'teal')
            d.data['description']=f'As mesmas {n} peças estão espalhadas depois de mudar as posições. Nenhuma foi acrescentada nem retirada.'
        elif solution:
            gap=min(110,610/max(n-1,1));left=(800-gap*(n-1))/2
            for i in range(n):d.circle(left+i*gap,220,30,'teal')
            d.data['description']=f'{n} peças em uma única fila horizontal, todas alinhadas e sem quebra para outra linha.'
        elif 'Espalhe' in q['prompt']:
            gap=min(110,610/max(n-1,1));left=(800-gap*(n-1))/2
            for i in range(n):d.circle(left+i*gap,220,30,'teal')
            d.data['description']=f'{n} peças numa fila única antes de mudar suas posições. Mover as peças não acrescenta nem retira nenhuma.'
        else:
            spots=[(150,120),(635,310),(380,170),(195,320),(650,115),(460,320)]
            for x,y in spots[:n]:d.circle(x,y,30,'teal')
            d.data['description']=f'{n} peças espalhadas para o estudante organizar em uma fila única.'
    elif topic=='f-operar':
        a=nums[0] if nums else 5;b=nums[1] if len(nums)>1 else 3
        if solution and q['kind']=='numeric':
            n=int(q['value']);gap=min(90,610/max(n-1,1));left=(800-gap*(n-1))/2
            for i in range(n):d.circle(left+i*gap,220,25,'amber' if 'Chegam' in q['prompt'] and i>=a else 'teal')
            d.data['description']=f'A coleção final tem {n} peças, todas em uma fila única, depois das transformações descritas.'
            return d.data
        d.dots(a,105,140,4,'teal',65,20)
        if q['kind']=='justification':d.dots(b,475,140,4,'amber',65,20)
        else:
            if 'Saem' in q['prompt']:d.text(450,105,'Saem:',28).circle(485,165,23,'red').circle(565,165,23,'red').text(450,260,'Chega:',28).circle(485,320,23,'amber')
            else:d.text(450,110,'Chegam:',28).circle(485,190,23,'amber').circle(575,190,23,'amber')
            d.text(110,390,'Mostre o que mudou.',28)
    elif topic=='f-padrao':
        if 'Crie' in q['prompt']:
            for i in range(3):d.rect(130+i*190,140,140,140,'teal',True);d.text(178+i*190,230,'?',45)
        else:
            length=3 if 'sol, lua, lua' in q['prompt'] else 2
            requested=re.search(r'posição (\d+)',q['prompt'])
            hidden=int(requested.group(1))-1 if requested and not solution else None
            for i in range(9 if length==3 else 8):
                x=65+i*82;y=215
                if i==hidden:d.rect(x-29,y-37,58,74,'teal',True).text(x-12,y+15,'?',40)
                elif i%length==0:d.sun(x,y,20)
                else:d.moon(x,y,25)
                d.text(x-8,y+65,i+1,22)
            if hidden is not None:d.data['description']=q['prompt']+f' A posição {hidden+1} está coberta por um ponto de interrogação; use o bloco declarado para descobri-la.'
    elif topic=='f-forma':return concept('formas','faisca')
    elif topic=='f-caminho':
        if q['kind']=='justification':return concept('caminhos','faisca')
        for i in range(8):d.rect(50+i*88,160,80,100,'teal',True);d.text(77+i*88,222,i+1,30)
        d.star(90,110,25,'amber');d.text(65,360,'Comece aqui. Mostre os passos.',30)
    elif topic=='f-medida':
        if 'seis blocos pequenos' in q['prompt']:
            d.grid(6,1,100,100,90).rect(100,290,180,65,'amber',True).text(330,335,'Um bloco grande',29)
            return d.data
        if 'começa mais à frente' in q['prompt']:
            d.rect(80,110,430,65,'teal').rect(250,270,380,65,'amber').text(100,410,'Como você pode conferir?',30)
            return d.data
        lengths=[nums[0] if nums else 4,nums[1] if len(nums)>1 else 6];m=max(lengths)
        if m>10:lengths=[4,6];m=6
        for j,n in enumerate(lengths):
            for i in range(n):d.rect(100+i*(560/m),100+j*150,560/m,65,'teal' if j==0 else 'amber',True)
    elif topic=='f-pistas':
        d.polygon([[75,270],[145,120],[215,270]],'teal',True).rect(300,125,140,140,'blue',True).circle(600,195,70,'amber',True)
        if 'retângulo' in q['prompt']:d.rect(340,330,240,70,'violet',True)
    elif topic=='f-chance':
        if 'Monte duas caixas' in q['prompt']:
            d.rect(70,90,290,250,'teal',True).rect(440,90,290,250,'blue',True);d.text(105,385,'Sua escolha',30).text(475,385,'Sua escolha',30)
            return d.data
        d.rect(155,70,470,290,'teal',True)
        if 'somente' in q['prompt']:
            for x,y in [(250,160),(470,160),(360,275)]:d.star(x,y,40,'amber')
        else:d.star(250,160,40,'amber').star(470,160,40,'amber').moon(360,275,36)
    elif topic=='decimal' and len(nums)>=3 and 'centenas' in q['prompt']:
        gap=min(105,700/max(nums[:3]))
        for i in range(nums[0]):d.rect(40+i*gap,80,gap-10,65,'teal',True);d.text(44+i*gap,124,'100',22)
        for i in range(nums[1]):d.rect(40+i*gap,210,gap-10,65,'blue',True);d.text(48+i*gap,254,'10',22)
        d.dots(nums[2],65,355,10,'amber',gap,18)
    elif topic=='regua' and len(nums)>=2 and 'começa na marca' in q['prompt']:
        start,end=nums[:2];gap=650/(end+1)
        d.rect(65+start*gap,145,(end-start)*gap,65,'teal')
        for i in range(end+2):d.line([[65+i*gap,240],[65+i*gap,270]]);d.text(60+i*gap,310,i,22)
    elif topic=='area' and len(nums)>=2 and 'linhas' in q['prompt']:
        h,w=nums[:2];d.grid(w,h,100,70,min(65,290/max(h,w)))
    elif topic=='contagem' and len(nums)>=2 and 'símbolos' in q['prompt']:
        rows,cols=nums[:2];size=min(60,290/max(rows,cols));d.grid(cols,rows,170,80,size);d.text(100,400,'Uma possibilidade por casa. Confira as regras.',24)
    elif topic in ['perimetro','area'] and 'retângulo tem lados' in q['prompt'] and len(nums)>=2:
        d.rect(170,110,420,210,'teal',True).text(345,365,str(nums[0])+' cm',30).text(620,230,str(nums[1])+' cm',30)
    elif topic=='area' and 'retângulo tem perímetro' in q['prompt'] and len(nums)>=2:
        d.rect(170,100,420,210,'teal',True).text(140,365,'Perímetro: '+str(nums[0])+' cm',28).text(100,410,'Comprimento = largura + '+str(nums[1])+' cm',27)
    elif topic=='cubos' and 'três colunas de alturas' in q['prompt'] and len(nums)>=3:
        scale=min(40,260/max(nums[:3]))
        for i,n in enumerate(nums[:3]):
            for j in range(n):d.rect(140+i*220,350-(j+1)*scale,80,scale,'teal' if i!=1 else 'blue',True)
            d.text(165+i*220,405,str(n),28)
    elif topic in ['cubos','espacial'] and 'bloco tem' in q['prompt'] and len(nums)>=3:
        d.polygon([[180,150],[460,150],[560,80],[280,80]],'blue',True).polygon([[180,150],[460,150],[460,330],[180,330]],'teal',True).polygon([[460,150],[560,80],[560,260],[460,330]],'violet',True)
        d.text(285,390,str(nums[0]),31).text(575,190,str(nums[1]),31).text(100,250,str(nums[2]),31)
    elif topic=='angulos' and 'Um triângulo tem ângulos' in q['prompt'] and len(nums)>=2:
        d.polygon([[120,335],[650,335],[500,70]],'teal',True).text(165,310,str(nums[0])+'°',30).text(545,310,str(nums[1])+'°',30).text(480,125,'?',35)
    elif topic=='circulo' and 'círculo de raio' in q['prompt'] and nums:
        d.circle(370,220,160,'teal',True).line([[370,220],[530,220]],'blue').text(410,205,'r = '+str(nums[0]),29)
    elif topic=='coordenadas' and q['kind']=='numeric' and 'anda três unidades' in q['prompt'] and len(nums)>=2:
        a,b=nums[:2];gap=min(45,510/(a+4));d.line([[110,355],[710,355]]).line([[110,355],[110,55]])
        d.circle(110+a*gap,355-b*35,10,'blue').text(120+a*gap,342-b*35,'('+str(a)+'; '+str(b)+')',24)
        d.line([[110+a*gap,355-b*35],[110+(a+3)*gap,355-b*35]],'amber').text(285,410,'Três unidades para a direita',28)
    else:return None
    return d.data

def generate():
    fonts();count=0
    courses=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf-8'))
    for c in courses:
        out=ROOT/c['pasta'];source=json.loads((out/'curso-editorial.json').read_text(encoding='utf-8'))
        for a in source['aulas']:
            fig=concept(a['id'],c['band']);name=f'{a["numero"]:02d}-{a["id"]}'
            save_png(fig,out/'materiais/ilustracoes'/(name+'.png'));dump(out/'materiais/ilustracoes'/(name+'.json'),fig);a['ilustracao']='materiais/ilustracoes/'+name+'.png';a['descricaoIlustracao']=fig['description'];count+=1
        dump(out/'curso-editorial.json',source)
    print('Ilustrações pedagógicas de aula:',count)

if __name__=='__main__':generate()
