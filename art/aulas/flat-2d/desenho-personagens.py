"""Redesenho flat com identidade por rosto, cabelo, óculos e figurino.

Somente geometria. O cabelo posterior é uma camada ATRÁS do corpo/pescoço;
as mechas frontais deixam uma abertura central. Referências: art/aulas/catalogo.json e as imagens citadas em gerar-prototipos.py.
"""
from html import escape

INK='#34313b'; SKIN='#edb38b'; SHADE='#d4916a'; LIGHT='#f7c8a4'
WARDROBE={
 'vivi':dict(style='vestido-pregas',shirt='#31252f',inner='#231c26',sleeve='straps',pants=SKIN,shoe='#372532',label='Vestido preto de pregas, argolas e colares dourados, relógio e pulseira.'),
 # A identidade está no rosto, no cabelo e nos óculos. A roupa acompanha idade, sexo e função,
 # com uma cor-assinatura: azul-marinho e tênis vermelho na linha de Dedé; rosa na de Debinha;
 # Helena usa os tons quentes do casaco e Júlio, azul-marinho.
 'helena':dict(style='casaco-leve',shirt='#dc9043',inner='#fff1d6',sleeve='long',pants='#30494c',shoe='#a7785c',label='Casaco leve ocre com forro coral, blusa creme, pingente dourado, calça ajustada verde-petróleo e sapatilha caramelo.'),
 'julio':dict(style='overshirt',shirt='#5c6675',inner='#22304d',sleeve='rolled',pants='#a8946f',shoe='#5a3f2e',label='Professor: sobrecamisa cinza aberta sobre camiseta azul-marinho, calça cáqui e sapato marrom.'),
 'dede-crianca':dict(style='tee',shirt='#213c61',inner='#213c61',sleeve='short',pants='#2a2d33',shoe='#d9473f',badge='star',label='Camiseta azul-marinho com estrela amarela, calça escura e tênis vermelho.'),
 'debinha-crianca':dict(style='dress',shirt='#ea9aa7',inner='#fbe3e4',sleeve='short',pants='#34364b',shoe='#ec97a6',skirt=dict(color='#ea9aa7',length=.6,width=88),label='Vestido rosa com gola clara, legging azul-marinho e sapatilha rosa.'),
 'dede-inventor':dict(style='overshirt',shirt='#b8413b',inner='#213c61',sleeve='short',pants='#2f4a70',shoe='#d9473f',label='Camisa vermelha aberta sobre camiseta azul-marinho, jeans e tênis vermelho.'),
 'debinha-inventor':dict(style='jacket',shirt='#8eaccb',inner='#ea9aa7',sleeve='rolled',pants='#34364b',shoe='#ec97a6',skirt=dict(color='#c9677e',length=.62,width=80),label='Jaqueta jeans clara sobre camiseta rosa, saia rosa-escuro com legging e sapatilha rosa.'),
 'dede-arquiteto':dict(style='hoodie',shirt='#22385e',inner='#d9e2ee',sleeve='long',pants='#2f4a70',shoe='#d9473f',label='Moletom azul-marinho com capuz, jeans e tênis vermelho.'),
 'debinha-arquiteto':dict(style='cardigan',shirt='#d98fa0',inner='#f8e9df',sleeve='long',pants='#3e5679',shoe='#f1e6d6',label='Cardigã rosa sobre blusa creme, jeans e tênis claro.'),
 'dede-visionario':dict(style='jacket',shirt='#4a5a46',inner='#213c61',sleeve='long',pants='#2b2f38',shoe='#d9473f',label='Jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho.'),
 'debinha-visionario':dict(style='jacket',shirt='#c77f92',inner='#f6eadf',sleeve='long',pants='#2e3245',shoe='#f3ece2',label='Blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco.'),
 'andre':dict(style='shirt',shirt='#22355a',inner='#e9e4da',sleeve='rolled',pants='#26282e',shoe='#2c3a55',belt='#3a2c25',label='Camisa azul-marinho de manga dobrada, cinto, calça preta e tênis marinho.'),
 'debora':dict(style='shirt',shirt='#e28f9d',inner='#f6dfd9',sleeve='rolled',pants='#2e3245',shoe='#efe3cf',belt='#7a5a4c',label='Camisa rosa de manga dobrada, cinto fino, calça azul-marinho e sapatilha creme.')
}

def p(d,fill,stroke=None,sw=2,**attrs):
 a={'d':d,'fill':fill,**attrs}
 if stroke:a.update(stroke=stroke,**{'stroke-width':sw,'stroke-linecap':'round','stroke-linejoin':'round'})
 return '<path '+ ' '.join(f'{k}="{escape(str(v),quote=True)}"' for k,v in a.items())+'/>'
def ellipse(x,y,rx,ry,fill,**attrs):
 a={'cx':x,'cy':y,'rx':rx,'ry':ry,'fill':fill,**attrs}
 return '<ellipse '+' '.join(f'{k}="{v}"' for k,v in a.items())+'/>'
def line(d,color,width=2,opacity=1):return p(d,'none',color,width,opacity=opacity)

def hair(kind):
 """Retorna silhueta posterior e mechas frontais distintas por identidade."""
 if kind=='helena':
  dark='#211814';mid='#2e221c';lit='#5a4234'
  outer='M-87-47C-98-75-65-111-34-108C-13-124 25-111 42-97C73-107 102-83 101-54C120-40 119-17 110-4C129 12 120 38 112 47C129 66 115 87 112 96C122 118 100 134 83 130C70 149 41 142 30 130H-32C-49 143-72 142-82 128C-106 138-122 117-116 100C-133 86-125 64-114 55C-132 40-128 17-114 4C-126-15-111-39-101-43Z'
  back=p(outer,dark)
  front=p('M-92-39C-97-75-64-102-29-98C-9-112 23-102 37-88C-1-91-24-62-47-46C-64-34-78-25-91-22Z',mid)
  front+=p('M33-88C64-100 91-77 92-48C88-27 89-16 100-1C81-10 69-29 70-48C58-53 44-68 33-88Z',mid)
  # Mechas ficam nas laterais; nunca fazem uma faixa escura sob o queixo.
  for d in ['M-88-24C-111-4-97 9-96 22C-106 41-91 43-96 62C-113 78-97 94-78 94C-89 102-83 119-68 125C-100 128-111 110-103 95C-124 82-110 68-107 58C-124 37-111 22-110 15C-125-1-109-20-101-24Z',
            'M86-21C110-10 103 11 100 21C116 36 108 48 100 56C117 71 105 86 96 91C109 105 95 125 76 124C87 108 80 98 79 92C91 77 83 66 81 56C97 44 89 29 86 22C98 5 85-3 86-21Z']:
   front+=p(d,mid)
  front+=line('M-72-53C-54-64-35-94-6-98M-88-7C-101 9-87 15-90 28M-89 45C-100 58-86 65-90 78M91 9C103 27 89 30 90 42M93 65C106 79 88 88 92 99',lit,3,.55)
  front+=line('M-59-57C-38-70-26-91-10-95M55-74Q79-62 81-44',lit,2,.55)
  return back,front
 if kind=='debinha':
  dark='#3d2a20';mid='#593a29';lit='#805334'
  outer='M-90-47C-95-88-54-112-16-109C20-122 71-102 88-75C109-61 109-37 103-22C122-1 114 18 108 28C127 48 112 70 112 82C121 107 97 127 75 119C59 137 29 121 10 124C-8 132-33 129-46 119C-67 132-92 117-95 103C-122 111-130 84-115 67C-128 51-117 29-108 22C-123 5-110-19-102-27Z'
  back=p(outer,dark)
  # Franja característica com curvas largas e divisão reconhecível.
  front=p('M-89-42C-91-78-56-106-19-101C15-113 61-95 79-71C86-58 87-45 84-30C72-32 61-44 58-56C51-39 40-33 27-34C31-44 32-55 29-61C19-40 5-31-9-30C-6-40-5-48-7-58C-22-37-36-28-54-30C-47-39-40-50-41-59C-52-44-69-35-89-30Z',mid)
  for d in ['M-88-30C-102-10-95 3-94 16C-108 32-96 48-91 53C-106 72-94 93-76 94C-87 106-73 121-60 119C-83 131-105 116-102 99C-122 92-115 70-109 61C-124 44-111 23-108 19C-118 0-106-21-99-27Z',
            'M86-27C105-15 102 3 98 15C113 29 106 44 100 51C116 68 103 89 93 92C107 105 91 124 70 118C87 110 80 95 78 90C90 78 83 63 82 55C96 39 89 29 86 22C99 7 87-8 86-27Z']:
   front+=p(d,mid)
  front+=line('M-74-56C-63-74-44-89-23-92M-8-91Q15-88 17-63M39-85Q60-78 65-59M-91 0Q-102 15-90 28M-96 60Q-106 77-91 87M96 30Q106 42 95 55M94 75Q103 89 90 101',lit,3,.65)
  return back,front
 if kind=='julio':
  dark='#38291f';mid='#593f2c';lit='#846043'
  back=p('M-78-13C-92-37-84-73-66-87C-51-102-29-101-16-97C-6-112 16-108 31-101C54-109 79-90 80-74C98-63 92-37 80-12L67-6L60-50C47-59 24-58 10-66C-3-52-27-56-37-65C-51-55-63-55-65-38L-65-7Z',dark)
  front=p('M-73-51C-76-80-52-96-30-91C-12-109 12-99 21-89C34-99 52-91 57-78C35-83 30-73 20-70C5-67-5-73-13-80C-29-72-38-77-47-77C-52-66-61-57-73-51Z',mid)
  front+=p('M-77-36L-63-28L-64 0L-75 3Z',mid)+p('M77-36L64-28L65 0L75 3Z',mid)
  front+=line('M-58-73Q-38-91-22-85M-8-91Q3-97 15-85M-69-50L-70-28',lit,3,.65)
  return back,front
 # Dedé → adolescente → André: onda lateral; não o cabelo de Júlio.
 dark='#1f1814';mid='#2c221c';lit='#54433a'
 back=p('M-79-12C-92-40-88-76-72-94C-65-109-44-114-31-111C-21-128 1-120 12-113C31-125 57-116 67-103C88-103 101-81 91-63C96-42 84-24 79-9L65-6L60-39C36-39 20-52 6-57C-16-40-48-47-64-39L-64-8Z',dark)
 front=p('M-77-44C-81-71-64-95-44-97C-36-112-14-110-4-102C15-117 44-105 48-94C68-100 85-87 83-73C61-82 45-68 29-67C11-62-2-73-10-77C-29-64-48-66-58-63C-64-52-68-47-77-44Z',mid)
 front+=line('M-62-78Q-42-97-23-93M-26-78Q-9-93 9-91M14-99Q32-104 43-92M47-82Q60-91 73-81',lit,3.3,.7)
 return back,front

def eyes(cid,kind,adult=False):
 female=kind in ('helena','debinha','vivi'); child='crianca' in cid
 ry=19 if child and female else 17 if child else 13 if adult else 14.7
 rx=25 if child else 23 if adult else 24
 iris=14 if child and female else 13 if child else 10.4 if adult else 11.6
 out=[]
 for side,x in [('e',-36),('d',36)]:
  eye=f'{cid}-olho-{side}';shape=f'M{-rx} 0C{-rx+6} {-ry-5} {rx-7} {-ry-4} {rx} 0C{rx-5} {ry+4} {-rx+7} {ry+4} {-rx} 0Z'
  out.append(f'<g data-eye="{side}" transform="translate({x} 0)"><defs><clipPath id="{eye}-clip"><rect data-lid="{side}" x="-29" y="-20" width="58" height="40"/></clipPath><clipPath id="{eye}-shape">{p(shape,"white")}</clipPath></defs><g clip-path="url(#{eye}-clip)">{p(shape,"#fff8ed")}<g clip-path="url(#{eye}-shape)"><g data-pupil="{side}">{ellipse(1,1,iris,ry+1,"#7a4b2b")}{ellipse(1,2,iris*.68,ry-1,"#36261f")}{ellipse(1,2,iris*.43,ry-2,"#171b24")}{ellipse(-3,-5,4.5,5,"#fffdf3")}{ellipse(6,6,1.7,2,"#c69b61")}</g></g>{line(f"M{-rx} 0C{-rx+6} {-ry-5} {rx-7} {-ry-4} {rx} 0",'#4b342d',2.4 if female else 2)}'+(line(f'M{-rx} 0l-4-3M{rx} 0l4-3','#4b342d',1.7) if female else '')+f'</g><path data-closed-eye="{side}" d="M-23 0Q0 13 23 0" fill="none" stroke="#4b342d" stroke-width="2.7" stroke-linecap="round" opacity="0"/></g>')
 return '<g data-part="olhos">'+''.join(out)+'</g>'

def glasses(kind):
 if kind=='helena':
  shape='M-73-16C-60-26-22-28-8-17C-6-8-11 12-22 20C-36 29-59 22-66 12ZM8-17C22-28 60-26 73-16L66 12C59 22 36 29 22 20C11 12 6-8 8-17Z'
  color='#593827';width=4.2
 elif kind=='debinha':
  shape='M-74-16C-59-27-26-27-10-15C-6-3-11 17-23 24C-38 33-60 24-66 13ZM10-15C26-27 59-27 74-16L66 13C60 24 38 33 23 24C11 17 6-3 10-15Z'
  color='#a13665';width=5
 else:
  shape='M-72-19Q-40-27-9-19L-10 16Q-40 28-68 17ZM9-19Q40-27 72-19L68 17Q40 28 10 16Z'
  color='#25313a';width=5.2 if kind=='dede' else 4.8
 out='<g data-part="oculos">'+p(shape,'none',color,width)+line('M-9-9Q0-15 9-9M-73-13L-82-9M73-13L82-9',color,width)
 if kind=='helena':out+=line('M-66-16L-57-19M-24-21L-17-18M20-20L27-21M56-19L66-16','#b9804a',3)
 else:out+=ellipse(-70,-14,1.6,1.6,'#c9b7a4')+ellipse(70,-14,1.6,1.6,'#c9b7a4')
 out+=line('M-61-16Q-47-21-36-20M23-18Q35-22 45-21','#fff9ee',1.4,.5)
 return out+'</g>'

def mouths(cid,kind):
 female=kind in ('helena','debinha','vivi');lip='#9b584c' if female else '#925940'
 shapes={
 'rest':line('M-24 0Q0 15 25-1',lip,2.5)+line('M-14 13Q1 18 16 12','#cf8c74',1.8),
 'MBP':p('M-24 2Q-10-4 0 0Q12-5 25 1Q10 13 0 9Q-12 13-24 2Z',lip),
 'A':p('M-24-3Q0-13 24-3Q22 28 0 29Q-22 28-24-3Z','#703239')+p('M-16 21Q0 10 16 21Q0 35-16 21Z','#e78283')+p('M-21-2Q0-8 21-2L18 5Q0 9-18 5Z','#fff8eb'),
 'E':p('M-29-2Q0 6 29-2Q21 23 0 24Q-21 23-29-2Z','#703239')+p('M-26 0Q0 8 26 0L21 8Q0 14-21 8Z','#fff8eb')+p('M-12 19Q0 13 12 19Q0 26-12 19','#e78283'),
 'I':p('M-28-1Q0 3 28-1L23 12Q0 23-23 12Z','#fff8eb',lip,1.7),
 'O':ellipse(0,8,15,20,'#703239')+ellipse(0,21,8,4,'#e78283'),
 'U':ellipse(0,6,10,13,'#703239'),
 'FV':p('M-23 1Q0 9 23 1Q16 18 0 19Q-16 18-23 1Z','#703239')+p('M-19 2Q0 8 19 2L13 8H-13Z','#fff8eb'),
 'L':ellipse(0,7,19,18,'#703239')+p('M-10 21V4Q0-5 10 4V21Z','#e78283'),
 'SZ':p('M-25-1Q0-8 25-1L20 12Q0 18-20 12Z','#fff8eb',lip,1.5)+line('M-18 5H18',lip,1.3)}
 if cid=='vivi':
  shapes['rest']=p('M-28-3Q-13 0-6-1L0 1Q6-1 12 0Q21 0 27-4C15 16-12 18-28-3Z','#cd6060')+line('M-28-3Q-3 7 27-4','#883d39',1.8)+line('M-14 7Q-5 11 5 9','#ff9790',1.6)
  shapes['MBP']=p('M-24 1Q-6-5 0-1Q6-5 24 1Q0 18-24 1Z','#c75a58')+line('M-23 1Q0 5 23 1','#803d38',1.7)
 if cid in ('debinha-crianca','dede-crianca'):
  shapes['rest']=p('M-25-1Q-1 8 25-3C20 12 10 22-2 21C-13 20-22 10-25-1Z','#713438')+p('M-22 1Q0 9 23-1L18 7Q-1 14-18 7Z','#fff9ec')+p('M-11 17Q0 11 11 17Q-1 24-11 17Z','#eb9990')+line('M-28-2Q-25-5-22-3M22-5Q25-7 28-4','#b8755d',1.6)
 if cid=='debinha-crianca':
  # O lábio acompanha a curva do sorriso. No L, a língua encosta atrás dos dentes.
  shapes['L']=p('M-21 0Q0 4 21 0C18 14 10 21 0 21S-18 14-21 0Z','#713438')+p('M-11 16C-9 3 9 3 11 16Q0 23-11 16Z','#eb9990')+p('M-18 2Q0 6 18 2L14 7Q0 10-14 7Z','#fff9ec')
  shapes['O']=p('M-14 8C-14-8 14-8 14 8C14 29-14 29-14 8Z','#713438')+p('M-8 17Q0 11 8 17Q0 25-8 17Z','#eb9990')
  shapes['U']=p('M-10 7C-10-4 10-4 10 7C10 22-10 22-10 7Z','#713438')
  shapes['A']=p('M-23-1Q0-5 23-1C21 15 11 25 0 25S-21 15-23-1Z','#713438')+p('M-12 19Q0 11 12 19Q0 27-12 19Z','#eb9990')+p('M-20 1Q0-2 20 1L17 6Q0 9-17 6Z','#fff9ec')
  shapes['I']=p('M-25 0Q0 7 25-1Q19 16 0 16Q-18 16-25 0Z','#fff9ec',lip,1.7)
 return '<g data-part="boca" transform="translate(0 53)">'+''.join(f'<g data-viseme="{key}" id="{cid}-boca-{key}"'+('' if key=='rest' else ' style="display:none"')+'>'+shape+'</g>' for key,shape in shapes.items())+'</g>'

def face(cid,kind,adult):
 child='crianca' in cid
 if kind=='vivi':jaw='M-72-46C-74-89-30-95 1-91Q78-96 73-39L69 22Q67 49 42 68Q15 91 1 90Q-19 91-46 67Q-70 47-71 21Z'
 elif kind=='julio':jaw='M-72-48C-73-76-40-91 0-88C44-90 72-72 73-43L69 31C64 62 41 91 5 96C-30 96-59 72-66 43Z'
 elif kind=='helena':jaw='M-72-43C-78-74-40-90-2-88C37-91 74-71 74-40L70 21C67 53 40 85 6 90C-28 92-57 68-65 41Z'
 elif kind=='debinha':jaw='M-78-42C-81-76-40-93 0-92C41-94 81-73 80-42L80 25C78 57 40 84 1 85C-40 85-76 60-80 29Z' if child else 'M-74-43C-77-74-41-92 0-90C43-94 76-72 76-42L70 26C63 56 39 86 3 90C-32 89-62 64-69 35Z'
 else:jaw='M-77-43C-80-77-39-96 1-93C43-94 78-74 77-41L74 21C70 53 42 82 5 86C-32 88-64 64-72 35Z' if child else 'M-73-44C-76-77-39-96 1-92C44-94 76-73 76-42L70 24C65 57 39 88 5 93C-30 92-61 64-68 34Z'
 s=ellipse(-76,10,12,20,SKIN)+ellipse(76,10,12,20,SKIN)
 s+=line('M-79 1Q-69 8-76 19M79 1Q69 8 76 19',SHADE,2)
 s+=p(jaw,SKIN)
 s+=p('M-71-28C-72 9-64 47-39 65Q-12 86 12 81C-28 102-62 62-69 33Z','#dca27a',opacity='.6')
 s+=ellipse(-50,36,18,9,'#dd8c7b',opacity='.22' if child else '.08')+ellipse(50,36,18,9,'#dd8c7b',opacity='.22' if child else '.08')
 s+=eyes(cid,kind,adult)
 if kind=='julio':s+=p('M-7 9C-12 23-15 34-9 39Q3 46 14 36Q8 30 5 28L2 11Z','#e2a17a')+line('M-9 37Q3 44 14 36','#bb7c5c',1.7)
 else:s+=p('M-5 11Q-8 25-12 31Q-1 40 12 31Q5 27 4 14Z','#e3a47d')+line('M-10 32Q1 37 11 30','#bc7c5b',1.6)
 if kind=='vivi':
  brows=('M-58-29Q-44-38-17-27','M17-27Q44-38 58-29');bw=5.6
  for x in (-76,76):
   s+=f'<g transform="translate({x} 0)">'+p('M0 24C-9 23-8 45 0 45C8 45 9 23 0 24Z','none','#ae6926',3)+line('M-5 31Q-6 44 1 44','#ffda85',2)+'</g>'
 elif kind=='helena':brows=('M-58-32Q-38-44-17-33','M17-33Q36-43 56-32');bw=4.8
 elif kind=='debinha':brows=('M-58-31Q-39-45-19-33','M19-33Q39-45 58-31');bw=4.1
 elif kind=='julio':brows=('M-57-33Q-37-44-16-36','M17-36Q40-45 59-34');bw=6.5
 else:brows=('M-59-33Q-37-46-17-36','M17-36Q38-46 59-33');bw=6
 for side,d in zip(['e','d'],brows):s+=f'<g data-part="sobrancelha-{side}">{line(d,"#483022",bw)}</g>'
 if adult:s+=line('M-63 29Q-56 24-51 27M52 27Q58 24 63 28','#bc886b',1.2,.5)
 s+=mouths(cid,kind)+('' if cid=='vivi' else glasses(kind))
 return s

def hand(side,scale):
 # Repouso: dedos juntos para baixo; polegar interno. Cada lado é espelhado
 # anatomicamente, em vez de colar a mesma mão nos dois punhos.
 resting=p('M-9-7H9C11-2 13 4 12 11L11 25C11 30 7 33 5 30L3 32C0 35-3 33-4 30C-7 31-10 28-10 24L-11 12C-13 18-17 18-18 14C-18 10-13 4-12 0Z',SKIN)
 resting+=line('M-5 16L-4 27M1 17L2 28M7 16L7 26M-11 10L-7 16','#c48662',1.1)
 presenting=p('M-9-6L8-6L10 5L14-10Q18-15 21-10L17 13L25-2Q30-6 32-1L23 22Q19 35 7 36L-10 27L-25 11Q-29 6-24 3Q-20 2-12 11L-14-9Q-14-15-10-12Z',SKIN)
 presenting+=line('M-8 13Q1 8 9 17M8 26L15 22','#c48662',1.2)
 # Indicador na borda externa da mão, alinhado ao antebraço. Desenho próprio:
 # nenhuma inversão vertical da mão de repouso para fabricar o apontar.
 # Recupera a construção 3e, cujo indicador o usuário considerou proporcional.
 # O punho, a palma superior, o indicador e o polegar são preservados literalmente.
 # Somente o trecho entre L4 25 e L-11 12 (dedos recolhidos) é ajustado.
 stable_wrist_index='M-9-7H9C11-2 13 4 12 11L11 41C11 46 5 46 5 41L4 25'
 folded_fingers='Q3 29 0 28Q-3 28-3 24L-3 21Q-4 26-7 25Q-10 25-10 21L-10 18Q-11 23-13 21Q-15 20-13 16L-11 12'
 stable_thumb='C-13 18-17 18-18 14C-18 10-13 4-12 0Z'
 pointing=p(stable_wrist_index+folded_fingers+stable_thumb,SKIN)
 pointing+=line('M-11 10L-7 16M-3 20L2 21M-9 17L-5 19M8 31V39','#c48662',1.1)
 # Mão frontal, polegar radial voltado para o centro quando o braço sobe.
 raised=p('M-9-7H9L11 6Q13 12 18 14C25 17 23 23 18 22L10 18L12 35C12 40 6 41 5 36L3 24L4 41C4 46-2 46-3 41L-4 24L-6 38C-7 43-13 42-12 37L-11 22L-15 31C-17 35-22 33-21 29L-15 13Q-11 4-9-7Z',SKIN)
 raised+=line('M10 8Q3 9 2 17M-10 16Q-5 20 1 19M-6 4Q-2 6 1 5','#bc7757',1.25)
 # Um perfil por mão. A borda interna é reta dos dedos à base da palma.
 # Mantém a escala, o punho e o contorno externo da família durante a batida.
 clap=p('M-4.6 6.6Q-8.6 5.6-8.6 1.5V-42.55C-8.6-45-4.1-45.3-3.35-42.1Q.5-43.6 1-39.1Q4.1-40 4.7-35.4Q7.2-35.8 7.8-26.3C10.45-20.9 9.7-16.1 9.45-10.5L9.25-5C9.1-1 10 1 8 4Q6 8.5 2.1 8.5Q-2.8 8.5-4.6 6.6Z',SKIN)
 # Os mesmos traços simples da mão em repouso, sem vincos nas articulações.
 clap+=line('M-3.35-42.1L-1.75-24M1-39.1L2.5-24.5M4.7-35.4L6-25','#c48662',1.08)
 clap+=line('M-8.6-42.55C-8.6-45-4.1-45.3-3.35-42.1Q.5-43.6 1-39.1Q4.1-40 4.7-35.4Q7.2-35.8 7.8-26.3','#c48662',.83,.84)
 clap+=line('M-8.6-42.1V1.5Q-8.6 4.6-6 6','#b97350',1.02)
 # O contato fica a 10 unidades do punho em todas as escalas do elenco.
 clap=f'<g transform="translate({8.6-10/scale:.4f} 0)">{clap}</g>'
 return '<g data-hand-anatomy="'+side+'"'+(' transform="scale(-1 1)"' if side=='e' else '')+'>'+f'<g data-hand="open">{resting}</g><g data-hand="present" style="display:none">{presenting}</g><g data-hand="point" data-point-tip-x="8" data-point-tip-y="44" style="display:none">{pointing}</g><g data-hand="alto" style="display:none">{raised}</g><g data-hand="palma" style="display:none">{clap}</g></g>'

def shoes(side,color,female=False):
 # Vista FRONTAL: biqueira centralizada; nenhuma extensão lateral de perfil.
 shoe=p('M-17-10H17Q20 0 22 9L24 20C24 33-24 33-24 20L-22 9Q-20 0-17-10Z',color)
 shoe+=p('M-23 17Q0 10 23 17L24 24Q0 35-24 24Z','#fff8ec')
 shoe+=p('M-24 24Q0 34 24 24V30Q0 40-24 30Z','#f5e9d6')
 shoe+=line('M-22 30Q0 37 22 30','#c5bcae',1.1)
 if not female:
  shoe+=line('M-10-3H10M-11 4H11M-12 11H12','#fff7e9',2.4)
 else:shoe+=p('M-18 1Q0 7 18 1L19 7Q0 13-19 7Z',color)+ellipse(15,5,2,2,'#e7d4b8')
 return shoe

def calca_helena(x,side,hip,leg,pants,shoe):
 # Os mesmos pivôs da pelve, do joelho e do pé. Do lado de fora, a curva
 # do tecido acompanha a coxa e a panturrilha e afunila acima da sapatilha.
 sign=1 if side=='d' else -1
 s=f'<g data-part="coxa-{side}" transform="translate({x:.1f} {hip})"><g transform="scale({sign} 1)">'
 s+=p('M-27.5-32H25C35-2 27 31 22 63C19 82 15 103 17 119Q1 127-16 121C-18 92-26 64-27.5 19Z',pants)
 s+=p('M24-13Q30 13 18 76L15 99Q21 30 19 14Z','#fff5dc',opacity='.07')
 s+=line('M-8 1Q6-1 15-12','#193537',1.3,.48)
 s+=f'</g><g data-part="canela-{side}" transform="translate(0 {leg})"><g transform="scale({sign} 1)">'
 s+=p('M-11 88H11L10 121Q0 131-10 121Z',SKIN)
 s+=p('M-16.5-6Q0-13 16.7-6C23 20 16 52 12 100Q1 102-12 100Q-14 62-17 31Q-18 8-16.5-6Z',pants)
 s+=p('M15 3Q18 27 11 90L9 89Q14 40 12 12Z','#ffeaca',opacity='.08')
 s+=line('M-11 96Q0 98 12 96M-14 1Q-8-3 0-2M-12 4L-5 3','#193537',1.35,.54)
 s+=line('M-13-3Q-8-6-2-6','#d4e9d8',1,.42)
 s+=f'</g><g data-part="pe-{side}" transform="translate(0 {leg+1}) scale(1.18)">'
 s+=p('M-13-5C-16 2-20 12-20 21Q-19 33 0 33Q19 33 20 21C20 11 16 2 13-5Z','#744832')
 s+=p('M-13-7C-17 2-21 14-20 20C-19 32 19 32 20 20Q20 11 13-7Z',shoe)
 s+=p('M-9-10H9Q15 10 0 10Q-15 10-9-10Z',SKIN)
 s+=line('M-16 20Q0 24 16 20','#f7d8a5',1,.65)
 return s+'</g></g></g>'

def cabelo_vivi():
 # A massa de trás e as mechas da testa seguem a cabeça. A onda longa
 # repousa no ombro e fica atrás dos antebraços durante os gestos.
 back=p('M-100 39C-87-39-75-119 7-118C89-119 92-51 105 31C111 76 139 117 113 190Q89 223 34 201L-24 192Q-83 210-117 169C-129 130-108 89-100 39Z','#985333')
 back+=p('M-77-17C-61 54-98 101-59 176L-16 150L40 148Q92 104 74-34Z','#653525')
 back+=p('M-97 25C-112 102-143 127-105 174Q-117 134-92 103Q-67 64-74-4Z','#e4a356')
 back+=p('M-92 54C-96 113-117 113-104 153Q-103 135-87 108Q-74 83-78 43Z','#ffd48a')
 back+=p('M76 14Q120 106 105 167Q137 136 110 61L89-17Z','#db8a46')
 front=p('M9-74C-40-96-54-45-69-2C-84 47-94 86-116 113Q-97 43-90-21C-80-98-34-135 9-117C62-126 90-77 93-24Q97 22 116 76Q91 60 77 33C51-14 71-82 9-74Z','#bd713c')
 front+=p('M7-79C-20-110-58-79-70-36Q-83 35-109 89Q-92 44-85-24C-82-80-36-128 7-79Z','#f0ae5c')
 front+=p('M6-85C-45-143-92-48-90-4C-83-88-27-138 6-85Z','#ffe09c')
 front+=p('M6-76C-49-102-55-25-85 34C-66-20-66-102-9-85Z','#ffcf79')
 front+=p('M9-74Q-16-95-41-64Q-24-89 9-82Q43-105 65-49Q43-84 9-74Z','#824327')
 front+=p('M11-81C40-118 77-71 80-33C82 9 91 29 107 54C77 39 75 10 68-36Q57-95 11-81Z','#ffcf79')
 front+=p('M12-91Q53-141 85-44Q48-117 12-91Z','#ec9f54')
 front+=p('M9-77Q-10-110-48-99Q-8-119 9-91Q34-121 62-93Q31-106 9-77Z','#8f4a2d')
 front+=p('M4-83Q-26-106-54-74Q-33-100 4-83ZM14-83Q42-103 66-69Q50-106 14-83Z','#713926')
 front+=p('M-58-69C-77-39-75-3-103 60Q-89 10-83-22Q-75-55-58-69ZM66-64C83-38 78 8 106 43Q86 9 84-21Q80-53 66-64Z','#ffe099')
 front+=line('M5-81Q-13-104-38-99M15-91Q32-109 47-102','#db9052',1.7)
 front+=line('M15-87Q57-117 75-40M-73-42Q-51-97-18-90','#ffe7a9',2.6,.84)
 return back,front

def vestido_vivi(sy):
 # Decote quadrado, alças, cintura da própria peça e pregas da saia.
 s=f'<g transform="translate(240 {sy})">'
 s+=p('M-72-8Q-65-21-48-24Q-38-26-22-31H22Q38-26 48-24Q65-21 72-8L64 44H-64Z',SKIN)
 # A alça nasce na curva superior do ombro e entra por baixo do corpete.
 for sign in (-1,1):
  s+=f'<g transform="scale({sign} 1)">'
  s+=p('M48-24.4Q41-25.8 36-27.6Q30 1 31 31H43Q41-2 48-24Z','#30242c')
  s+=line('M38-24Q33-3 33 23','#493642',1.15)+'</g>'
 s+=p('M-67 37Q-59 25-41 23L-15 22L-14 28H14L15 22L41 23Q59 25 67 37C76 62 51 85 52 120H-52C-51 85-76 62-67 37Z','#31252f')
 s+=p('M-17 30H17L7 100H-7Z','#231c26')
 s+=line('M-41 30Q-46 64-28 103M41 30Q46 64 28 103M-51 95Q0 100 51 95','#1c1823',1.5,.7)
 s+=p('M-51 112Q-87 171-94 255Q0 270 94 255Q87 171 51 112Z','#302531')
 for sign in [-1,1]:
  s+=f'<g transform="scale({sign} 1)">'
  s+=p('M16 118Q12 153 18 260L6 261Q5 172 16 118ZM38 115Q64 157 79 257L65 258Q58 159 38 115Z','#201a24')
  s+=p('M18 122Q11 205 20 260L43 259Q37 159 18 122Z','#53404c',opacity='.43')
  s+=p('M42 119Q71 166 81 256L89 255Q77 165 42 119Z','#69525c',opacity='.24')+'</g>'
 s+=p('M-52 105Q0 109 52 105L53 119Q0 123-53 119Z','#241e2a')
 s+=line('M-52 106Q0 110 52 106','#53424a',1.4)
 s+=line('M-25-28Q-20-11 1-5Q18-11 24-27M-26-28Q-16-6 10 8Q24-1 29-25','#b17338',1.6)
 s+=line('M-25-29Q-20-12 1-6Q18-12 24-28M-26-29Q-16-7 10 7Q24-2 29-26','#ffe096',1.25)
 s+=ellipse(10,8,4.3,4.3,'#b57035')+ellipse(10,7.5,3.7,3.7,'#ffdc89')
 s+=line('M-3-3Q-1-11 1-4Q4-11 5-4','#ffe49c',1.9)
 s+=p('M58-79C86-46 51-13 54 10C58 39 80 65 26 104C54 54 18 47 25 10Q34-15 58-79Z','#a35c37')
 s+=p('M61-66C52-18 9 1 41 43Q54 63 31 95C59 73 58 44 43 21C27-13 70-21 61-66Z','#f3b160')
 s+=p('M63-62C73-28 35-9 46 20Q62 51 46 75C73 38 42 23 54-6Q72-27 63-62Z','#ffd589')
 s+=p('M39-9Q19 8 39 35Q55 58 36 85Q50 59 34 38Q13 10 39-9Z','#ffe199')
 return s+'</g>'

def body(row):
 cid,label,age,gender,hs,shirt=row
 child=age=='criança';adult=age in ('adulto','docente');female=gender=='f'
 kind=cid if cid in ('vivi','helena','julio') else 'debinha' if female else 'dede'
 outfit=WARDROBE[cid];shirt=outfit['shirt'];style=outfit['style']
 # Adapta proporção, sem trocar os marcadores faciais da família.
 hs=1.04 if child and female else 1.0 if child else .94 if age=='11–12' else .87 if age=='13–14' else .82 if age=='15–17' else .79
 hy=147 if child else 137 if age=='11–12' else 132
 chin=hy+hs*(96 if kind=='julio' else 90 if adult else 86)
 sy=chin+44 if adult else chin+34
 hip=443 if adult else 430 if not child else 417
 leg=119 if adult else 120 if not child else 110
 floor=hip+leg*2+40
 silhouettes={
 'vivi':(71,52,68),'helena':(74,55,69),'julio':(91,76,69),'andre':(87,69,65),'debora':(71,53,67),
 'dede-crianca':(64,56,56),'debinha-crianca':(60,52,56),
 'dede-inventor':(70,60,59),'debinha-inventor':(62,53,58),
 'dede-arquiteto':(76,64,62),'debinha-arquiteto':(65,54,61),
 'dede-visionario':(82,67,64),'debinha-visionario':(69,54,65)}
 sw,waist,hips=silhouettes[cid]
 back,front=cabelo_vivi() if cid=='vivi' else hair(kind)
 head_transform=f'translate(240 {hy}) scale({hs})'
 s=ellipse(240,floor+4,104,9,'#112d49',opacity='.1')
 s+=f'<g data-part="cabelo-tras" data-head-x="240" data-head-y="{hy}" data-head-scale="{hs}" transform="{head_transform}">{back}</g>'
 pants=outfit['pants'];pants_light='#fff8e8'
 skirt=outfit.get('skirt')
 tw=max(25,waist*.5);kw=tw*.8;aw=tw*.64;c=waist*.5
 # Pelve contínua até as coxas: nenhuma faixa mais larga que a cintura acima das pernas.
 top=waist if cid=='helena' else waist-3
 s+=p(f'M{240-top} {hip-40}H{240+top}Q{240+waist+3} {hip} {240+c+tw-2} {hip+30}H{240-c-tw+2}Q{240-waist-3} {hip} {240-top} {hip-40}Z',pants)
 for side,x in [('e',240-c),('d',240+c)]:
  if cid=='vivi':
   s+=f'<g data-part="coxa-{side}" transform="translate({x:.1f} {hip})">'+p('M-26-22H26L16 121H-16Z',SKIN)
   s+=f'<g data-part="canela-{side}" transform="translate(0 {leg})">'+p('M-16-4H16Q21 17 16 47L10 122H-10L-16 47Q-21 17-16-4Z',SKIN)
   s+=line('M-10 4Q-5 8 4 6','#d68b64',1.4,.65)
   s+=f'<g data-part="pe-{side}" transform="translate(0 {leg+1}) scale(1.18)">'
   s+=p('M-14-6L-20 17C-25 39 25 39 20 17L14-6Z',outfit['shoe'])+p('M-10-9H10Q14 10 0 10Q-14 10-10-9Z',SKIN)+line('M-17 25Q0 31 17 25','#b79265',1.5)+'</g></g></g>'
   continue
  if cid=='helena':
   s+=calca_helena(x,side,hip,leg,pants,outfit['shoe'])
   continue
  s+=f'<g data-part="coxa-{side}" transform="translate({x:.1f} {hip})">'
  s+=p(f'M{-tw:.1f}-25Q0-33 {tw:.1f}-24L{kw*.96:.1f} {leg+3}Q0 {leg+12} {-kw:.1f} {leg+1}Z',pants)
  s+=p(f'M{-tw+5:.1f}-20L{-tw+15:.1f}-21L{-kw+12:.1f} {leg-8}L{-kw+3:.1f} {leg}Z',pants_light,opacity='.07')
  s+=line(f'M{-kw+4:.1f} {leg-4}Q-6 {leg-13} {kw-8:.1f} {leg-6}',pants_light,1.4,.1)
  s+=f'<g data-part="canela-{side}" transform="translate(0 {leg})">'
  s+=p(f'M{-kw:.1f}-5Q0-12 {kw*.96:.1f}-5L{aw:.1f} {leg+2}Q0 {leg+9} {-aw*1.05:.1f} {leg+2}Z',pants)
  s+=p(f'M{-kw+4:.1f}-2L{-kw+13:.1f}-2L{-aw+9:.1f} {leg}H{-aw+1:.1f}Z',pants_light,opacity='.07')
  s+=line(f'M{-aw-1:.1f} {leg-3}Q0 {leg+3} {aw+1:.1f} {leg-3}','#10182a',1.6,.25)
  shoe=outfit['shoe']
  s+=f'<g data-part="pe-{side}" transform="translate(0 {leg+1}) scale({1.12 if child else 1.18})">{shoes(side,shoe,female)}</g></g></g>'
 if not skirt and cid not in ('helena','vivi'):
  s+=line(f'M{240-waist+3} {hip-36}H{240+waist-3}','#10182a',2,.22)+line(f'M240 {hip-34}V{hip+6}','#10182a',1.6,.22)
 # Braços preenchidos, mangas e mãos; sem membros formados por um traço grosso.
 sleeve_dark='#17323c'
 torso=s
 s=''
 for side,x,angle in [('e',240-sw+4,10),('d',240+sw-4,-10)]:
  s+=f'<g data-part="braco-{side}" data-rest-angle="{angle}" data-shoulder-x="{x}" data-shoulder-y="{sy}" transform="translate({x} {sy}) rotate({angle})">'
  covered=outfit['sleeve'] in ('long','rolled')
  if not covered:
   s+=p('M-19 11Q-23 18-18 43L-14 91Q0 105 15 91L20 38Q23 13 11 9Z',SKIN)
   s+=p('M-18 25L-10 28L-7 88Q-7 98 0 99Q-15 102-15 90Z','#d69972')
  if cid=='vivi':
   s+=p('M-20 22C-23-1-15-17 0-17C14-17 19-2 19 22L15 91H-15Z',SKIN)
   if side=='e':s+=line('M-12 53Q-7 51-6 54L-2 53L1 55L8 53M-8 58L-2 59L5 58','#7d4a40',.85,.73)
  else:s+=p('M-24-10Q-2-25 24-10Q27 12 22 35Q0 45-21 35Q-27 12-24-10Z',shirt)
  if not covered and cid!='vivi':s+=p('M-22 25Q0 34 22 24L22 35Q0 45-21 35Z',sleeve_dark,opacity='.18')
  if outfit['sleeve'] in ('long','rolled'):
   s+=p('M-23 12Q0 24 23 12L18 89H-18Z',shirt)
   s+=line('M-18 29L-14 71',sleeve_dark,1.4,.13)
  bend=-5 if side=='e' else 5
  s+=ellipse(0,89,18,18,shirt) if covered else ellipse(0,89,16,16,SKIN)
  s+=f'<g data-part="antebraco-{side}" transform="translate(0 89) rotate({bend})">'
  end=68 if outfit['sleeve']=='long' else 34 if covered else 0
  w=11 if end==68 else 14 if covered else 16
  s+=p(f'M{-w} {end-2}H{w}L10 85H-10Z',SKIN)
  if cid=='vivi':
   if side=='d':
    s+=line('M0 48C-15 36-3 31 0 38C3 31 15 36 0 48Z','#915549',1.2)
    s+=p('M-12 60H12V69H-12Z','#acacae')+line('M-11 62H11M-11 66H11','#faf2df',1.1)
    s+=ellipse(0,64,7,7,'#806747')+ellipse(0,64,5.5,5.5,'#fff6de')+line('M-3 62L0 64L2 61','#755640',1.1)
   else:
    s+=line('M-12 66Q0 70 12 65','#a16a3a',3)+line('M-12 65Q0 69 12 64','#ffe3a1',2.2)
  if covered:
   s+=p(f'M-18 0H18L{w+2} {end}Q0 {end+7} {-w-2} {end}Z',shirt)
   s+=line(f'M{-w-1} {end-5}Q0 {end+1} {w+1} {end-5}',sleeve_dark,1.2,.18)
  s+=f'<g data-part="mao-{side}" transform="translate(0 84) scale({1.14 if child else 1.2})">{hand(side,1.14 if child else 1.2)}</g></g></g>'
 arms=s
 s=torso
 if cid=='vivi':shirt=SKIN
 # Uma única barra por peça. A camisa por dentro termina sob o cinto.
 tucked=bool(outfit.get('belt'))
 opened=style in ('cardigan','overshirt','jacket')
 hem_x=waist+1 if tucked else max(hips,waist+1)
 hem_y=hip-19 if tucked else hip-11
 if style=='casaco-leve':
  hem_y=hip-22
  edge=f'Q309 {hip-13} 264 {hip-9}L267 {hip-68}H213L216 {hip-9}Q171 {hip-13} 171 {hem_y}'
 elif tucked:
  edge=f'H{240-hem_x}'
 elif opened:
  # O recorte central do casaco deixa a camiseta chegar ao cós.
  edge=f'Q{240+hem_x-12} {hip-5} 269 {hip-3}L268 {hip-24}H212L211 {hip-3}Q{240-hem_x+12} {hip-5} {240-hem_x} {hip-11}'
 else:
  edge=f'Q240 {hip+9} {240-hem_x} {hem_y}'
 s+=p(f'M{240-sw} {sy-8}Q190 {sy-25} 216 {sy-31}H264Q290 {sy-25} {240+sw} {sy-8}Q{240+sw-12} {sy+60} {240+waist} {sy+111}L{240+hem_x} {hem_y}{edge}L{240-waist} {sy+111}Q{240-sw+12} {sy+60} {240-sw} {sy-8}Z',shirt)
 s+=p(f'M{240+sw-4} {sy-6}Q{240+sw-12} {sy+60} {240+waist} {sy+111}L{240+hem_x} {hem_y}L{240+hem_x-9} {hem_y+2}L{240+waist-9} {sy+108}Q{240+sw-20} {sy+58} {240+sw-13} {sy-2}Z',sleeve_dark,opacity='.07')
 if style in ('tee','hoodie'):
  s+=line(f'M{240-waist+5} {hip-17}Q240 {hip-5} {240+waist-5} {hip-17}',sleeve_dark,1.3,.35)
 # O decote é uma única curva compartilhada pela pele e pela roupa.
 # A sombra fica sob o queixo, sem atravessar o acabamento da gola.
 s+=f'<g data-part="pescoco">'+p(f'M218 {chin-24}H262V{sy-18}Q240 {sy+3} 218 {sy-18}Z',SKIN)
 s+=p(f'M218 {chin-23}H262V{chin+1}Q242 {chin+13} 218 {chin+2}Z','#d69872',opacity='.73')+'</g>'
 if cid=='vivi':
  s+=vestido_vivi(sy)
 elif style=='casaco-leve':
  # Casaco aberto sobre blusa de malha. A modelagem usa a base do corpo,
  # sem mudar ombros, cintura, quadril ou os pivôs dos braços.
  s+=f'<g transform="translate(240 {sy})">'
  s+=p('M-28-20Q0 5 28-20L35 64Q30 96 35 145H-35Q-30 96-35 64Z',outfit['inner'])
  s+=line('M-26-14Q0 8 26-14','#edcc9f',1.45)
  s+=p('M-34 137Q0 141 34 137L23 197H-23Z',pants)
  s+=line('M-29 144Q0 147 29 144M-3 146V176Q4 175 4 168V146','#203a3c',1.2,.54)
  for sign in (-1,1):
   s+=f'<g transform="scale({sign} 1)">'
   s+=p('M23-28L45-23L51 89L59 174Q45 185 23 187C27 138 21 111 25 79Q32 33 23-28Z',shirt)
   s+=p('M22-31Q34-28 46-23C40 7 35 39 25 79Q29 25 22-31Z','#da745d')
   s+=p('M22-31L34-27L23-13Z','#c65e50')
   s+=line('M46-23C40 7 35 39 25 79','#fff2d8',1.5)
   s+=p('M34 122Q44 121 56 117L60 143Q47 149 35 149Z','#f1ab59',opacity='.38')
   s+=line('M34 122Q44 121 56 117L60 143Q47 149 35 149Z','#ffe5b4',1.25,.95)
   s+=line('M25 87Q22 109 26 130M29 177Q42 176 50 173','#b66a32',1,.51)+'</g>'
  # A corrente começa nas duas bordas do pescoço e repousa sobre a blusa.
  s+=line('M-22-34C-19-18-12-3 0 5C12-3 19-18 22-34','#975d2b',1.65)
  s+=line('M-21-33Q-16-10 0 4Q16-10 21-33','#f6c568',.74)
  s+=ellipse(0,5,1.7,1.7,'#ad6b32')
  s+=p('M0 5C-2 7-5 9-5 12A5 5 0 0 0 5 12Q5 9 0 5Z','#ffcd68','#ac6a32',1.15)
  s+=ellipse(-1.4,11.1,1.3,1.7,'#fff1b2')+'</g>'
 elif style in ('shirt','blouse'):
  s+=f'<g transform="translate(240 {sy})">'
  s+=p('M-22-31L0-5L22-31V-20H-22Z',SKIN)
  for sign in (-1,1):
   s+=f'<g transform="scale({sign} 1)">'
   s+=p('M22-30L37-19L19 13L0-4Z',sleeve_dark,opacity='.22')
   s+=p('M22-31L37-20L19 10L0-5Z',shirt)
   s+=p('M22-31L37-20L19 10L0-5Z','#ffffff',opacity='.1')
   s+=line('M0-5L19 10L37-20',sleeve_dark,1.1,.36)+'</g>'
  s+='</g>'
  s+=line(f'M240 {sy-5}V{hip-10}',sleeve_dark,1.3,.6)
  for y in range(int(sy+28),int(hip-14),31):s+=ellipse(248,y,2,2,'#f6e5d6')
  s+=line(f'M{240+waist-27} {sy+40}H{240+waist-3}',sleeve_dark,1.2,.4)
 elif style in ('cardigan','overshirt','jacket'):
  s+=p(f'M218 {sy-19}Q240 {sy+2} 262 {sy-19}L269 {hip-14}Q240 {hip-9} 211 {hip-14}Z',outfit['inner'])
  for sign in (-1,1):
   s+=f'<g transform="translate(240 {sy}) scale({sign} 1)">'
   s+=p(f'M22-31L15 2L29 {hip-sy-3}L39 {hip-sy-6}L39-20Z',shirt)
   s+=line(f'M22-30L15 2L29 {hip-sy-4}',sleeve_dark,1.4,.3)+'</g>'
  if style in ('jacket','overshirt'):
   for sign in (-1,1):
    s+=f'<g transform="translate(240 {sy}) scale({sign} 1)">'
    s+=p('M22-30L33-19L28 15L14 0Z',sleeve_dark,opacity='.21')
    s+=p('M22-31L33-20L28 12L14 0Z',shirt)
    s+=p('M22-31L33-20L28 12L14 0Z','#fff9eb',opacity='.12')
    s+=line('M22-30L14 0L28 12L33-20',sleeve_dark,1.12,.38)+'</g>'
   s+=line(f'M186 {sy+44}H214V{sy+66}Q200 {sy+76} 186 {sy+66}Z',sleeve_dark,1.2,.35)
  for y in range(int(sy+38),int(hip-14),35):s+=ellipse(281 if style=='cardigan' else 273,y,1.7,1.7,'#eee1c9')
 elif style=='hoodie':
  s+=p(f'M206 {sy-25}L218 {sy-19}Q240 {sy+2} 262 {sy-19}L274 {sy-25}Q280 {sy-7} 267 {sy+1}Q240 {sy+21} 213 {sy+1}Q201 {sy-7} 206 {sy-25}Z',outfit['inner'])
  s+=line(f'M222 {sy-3}V{sy+42}M258 {sy-3}V{sy+42}',outfit['inner'],2.5)
  s+=ellipse(222,sy+43,2.5,3.5,outfit['inner'])+ellipse(258,sy+43,2.5,3.5,outfit['inner'])
  s+=p(f'M205 {hip-64}H275L287 {hip-26}Q240 {hip-9} 193 {hip-26}Z',shirt,sleeve_dark,1.2)
  s+=line(f'M209 {hip-59}L203 {hip-36}M271 {hip-59}L277 {hip-36}',outfit['inner'],1.5,.45)
 elif style=='tee':
  # A ribana encosta no pescoço sem deixar uma faixa de pele por baixo.
  s+=f'<g transform="translate(240 {sy})">'
  s+=p('M-22-19Q0 2 22-19L27-16Q0 12-27-16Z','#35557e')
  s+=line('M-22-19Q0 2 22-19','#162e52',1.6)+'</g>'
 if style not in ('casaco-leve','vestido-pregas'):
  s+=line(f'M{240-sw+12} {sy+45}l14 13M{240+sw-12} {sy+45}l-14 13',sleeve_dark,1.2,.3)
 if style=='dress':
  s+=f'<g transform="translate(240 {sy})">'
  for sign in (-1,1):
   s+=f'<g transform="scale({sign} 1)">'
   s+=p('M0-7Q10-7 22-18Q29-16 27-8C23 5 7 10 0-4Z','#c66a80',opacity='.45')
   s+=p('M0-8Q11-8 22-19Q29-17 27-10C24 3 8 8 0-6Z','#fff1e5')+'</g>'
  s+=ellipse(0,5,2,2,'#fff0e2')+'</g>'
  s+=line(f'M{240-waist+4} {hip-30}Q240 {hip-24} {240+waist-4} {hip-30}',sleeve_dark,1.6,.3)
 if outfit.get('badge')=='star':
  cx,cy=240,sy+62
  pts=' '.join(f'{cx+(17 if i%2==0 else 7)*__import__("math").sin(i*3.14159/5):.1f},{cy-(17 if i%2==0 else 7)*__import__("math").cos(i*3.14159/5):.1f}' for i in range(10))
  s+=f'<polygon points="{pts}" fill="#f6c04f"/>'
 if outfit.get('belt') and not skirt:
  # Camisa por dentro: o cós da calça cobre a barra, e o cinto fica no cós.
  s+=p(f'M{240-waist-1} {hip-20}H{240+waist+1}Q{240+waist+3} {hip} {240+waist-2} {hip+12}H{240-waist+2}Q{240-waist-3} {hip} {240-waist-1} {hip-20}Z',pants)+line(f'M240 {hip-8}V{hip+12}','#10182a',1.6,.22)
  s+=p(f'M{240-waist-1} {hip-20}H{240+waist+1}V{hip-9}H{240-waist-1}Z',outfit['belt'])+p(f'M233 {hip-21}H247V{hip-8}H233Z','none','#d9c08a',2)
 if skirt:
  hem=hip+int(leg*skirt['length']);hw=skirt['width']
  s+=p(f'M{240-hips} {hip-21}Q240 {hip-11} {240+hips} {hip-21}L{240+hw} {hem}Q240 {hem+16} {240-hw} {hem}Z',skirt['color'])
  for x in [-.55,-.18,.18,.55]:s+=line(f'M{240+x*hips:.1f} {hip-12}L{240+x*hw*1.05:.1f} {hem-4}',sleeve_dark,1.2,.16)
  s+=line(f'M{240-hw+6} {hem-3}Q240 {hem+11} {240+hw-6} {hem-3}','#ffffff',1.6,.3)
 # Antebraços passam diante do peito no contato.
 s+=arms
 s+=f'<g data-part="cabeca" data-head-x="240" data-head-y="{hy}" data-head-scale="{hs}" transform="{head_transform}">{face(cid,kind,adult)}<g data-part="cabelo-frente">{front}</g></g>'
 if cid=='vivi':
  s=s.replace(SKIN,'#f2a374').replace('#d69972','#df875c').replace('#d69872','#da8056').replace('#e3a47d','#e79265').replace('#7a4b2b','#683820')
 return f'<g id="{cid}-corpo" data-character="{cid}" data-age="{age}" data-label="{label}" data-floor-y="{floor}" data-art-source="acervo-canonico; figurino-por-idade-e-funcao">{s}</g>'
