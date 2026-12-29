"""A imagem da atividade usa os dados do enunciado, sem inserir a solução."""
import re
from cenas_didaticas import rect,text,coin,coins,person,box,calendar,pencil,arrow,scene
WORDS={'duas':2,'dois':2,'três':3,'quatro':4,'cinco':5,'seis':6,'sete':7,'oito':8,'nove':9,'dez':10}
def numbers(prompt):
    prompt=re.sub(r'\b('+'|'.join(WORDS)+r')\b',lambda m:str(WORDS[m[0]]),prompt.lower())
    return [int(n) for n in re.findall(r'(?<!\d)\d+(?!\d)',prompt) if int(n)<=20]

def question_scene(q,a,band,previous=None):
    key=a['concept'];s=rect(0,0,960,560,'#F1F7F3',30);ns=numbers(q['prompt'])
    if not ns and previous:ns=numbers(previous['prompt'])
    if band=='explorador':
        explicit=[int(n) for n in re.findall(r'\d+',q['prompt']) if int(n)<=20]
        if not explicit and previous:explicit=[int(n) for n in re.findall(r'\d+',previous['prompt']) if int(n)<=20]
        if explicit:ns=explicit
        if key=='porcentagem':
            collections=[int(n) for n in re.findall(r'\d+',q['prompt']) if int(n)<=24]
            if collections:ns=collections[:2]
    if key=='pagamentos' and 'vazia' in q['prompt'].lower():
        s+=rect(100,90,310,365,'#153E70')+rect(122,118,266,299,'white')+text(255,295,'0',110)+text(255,495,'Conta vazia',29)
        s+=rect(535,195,330,210,'#1B5CF3')+rect(575,255,54,42,'#FFC02E',8)+text(700,353,'Cartão',34,color='white')
    elif key=='titulos-publicos' and 'banco' in q['prompt'].lower():return scene(key,band).replace('Governo','Banco')
    elif key=='renda-fixa' and len(ns)>=3:
        for i,(n,label) in enumerate(zip(ns[:3],['Devolve A','Devolve B','Precisa'])):s+=calendar(170+i*310,260,label,str(n),1.35)
    elif key in ['dinheiro','pagamentos','orcamento','precos','poupar','acoes'] and ns:
        if key=='precos' and len(ns)>=3 and 'agora a cobra' in q['prompt'].lower():ns=[ns[0],ns[2],ns[1]]
        if key=='acoes' and len(ns)>=4:ns=[ns[0],ns[1],ns[3]]
        ns=ns[:3];cols=len(ns);width=880/cols
        labels={'dinheiro':['Disponível','Primeira escolha','Outra escolha'],'pagamentos':['Na conta','Pagamento','Depois'],'orcamento':['Chegou','Saiu','Novo movimento'],'precos':['Oferta A','Entrega / dado 2','Oferta B'],'poupar':['Já tinha','Chegou','Na história'],'acoes':['Antes','Outro valor','Outro caminho']}[key]
        if key=='dinheiro' and len(ns)==2:labels=['Tinha','Usou']
        if key=='precos' and len(ns)==2:labels=['Oferta A','Oferta B']
        for i,n in enumerate(ns):
            cx=40+width*(i+.5);s+=rect(cx-width*.45,45,width*.9,430,'white')+text(cx,107,labels[i],25)
            columns=2 if n<=6 else 3;radius=27 if n<=9 else 19;spacing=2*radius+14
            start=cx-(min(n,columns)-1)*spacing/2
            s+=coins(start,185,n,columns,radius)
        s+=text(480,535,'Dados da história • escolha antes de conferir',23)
    elif key=='metas' and ns:
        goal=ns[0];already=ns[1] if len(ns)>1 else 0
        if goal>12:return ''
        s+=text(480,80,'O caminho até a meta',32)
        for i in range(goal):
            x=180+(i%4)*190;y=185+(i//4)*120
            s+=f'<circle cx="{x}" cy="{y}" r="40" fill="{("#FFC02E" if i<already else "white")}" stroke="#0B7A54" stroke-width="3"/>'
        s+=text(480,520,'Mostre o que já existe e o que ainda falta.',26)
    elif key=='descontos' and len(ns)>=2:
        values=ns[:3];w=880/len(values)
        for i,n in enumerate(values):
            cx=40+w*(i+.5);s+=rect(cx-w*.45,50,w*.9,440,'white')+text(cx,112,['Antes','Depois','Nova mudança'][i],26)
            s+=coins(cx-65,190,n,3,23)
    elif key=='porcentagem' and ns:
        values=ns[:2]
        for index,total in enumerate(values):
            if total%2:return scene(key,band)
            left=35+index*465 if len(values)==2 else 245;s+=rect(left,65,440,420,'white')+text(left+220,120,f'Todo: {total}',30)
            half=total//2
            for j in range(total):
                group=j//half;within=j%half;cols=3 if half>8 else 2;x=left+45+group*220+(within%cols)*60;y=190+(within//cols)*66
                s+=coin(x,y,24,'#FFC02E' if group==0 else '#B5D5EF')
            s+=text(left+220,460,'Duas partes iguais',25)
    elif key=='credito' and len(ns)>=3:
        cash,count,installment=ns[:3];s+=rect(30,50,410,450,'white')+text(235,112,'À vista',31)+coins(130,230,cash,3,29)
        s+=rect(500,50,430,450,'white')+text(715,112,f'{count} pagamentos',29)
        for row in range(count):s+=coins(605,190+row*105,installment,3,25)
    elif key=='credito':s+=calendar(245,260,'Hoje','?',1.4)+calendar(715,260,'Depois','?',1.4)
    elif key=='inflacao' and len(ns)>=3:
        balance,before,after=ns[:3];s+=text(480,75,f'As mesmas {balance} fichas',34)
        for cx,n,label in [(245,before,'Antes'),(715,after,'Depois')]:
            s+=rect(cx-200,110,400,375,'white')+text(cx,165,label,29)
            for j in range(n):s+=pencil(cx-100+(j%3)*100,270+(j//3)*110,.65)
            s+=text(cx,460,f'{n} itens',30)
    elif key=='necessidades':
        rain='chuva' in q['prompt'].lower()
        if rain:
            s+=person(180,290,1.3)
            for x,y in [(105,85),(185,105),(255,60),(320,130)]:s+=f'<path d="m{x} {y}-10 30" stroke="#6E9BFF" stroke-width="8" stroke-linecap="round"/>'
            s+=f'<path d="M470 160q80-75 160 0l55 185-60 20-18-115v185H487V250l-18 115-60-20Z" fill="#FFC02E" stroke="#B8810D" stroke-width="4"/><circle cx="790" cy="280" r="65" fill="#F368A6"/>'+text(550,495,'Proteção',28)+text(790,495,'Brinquedo',28)
        else:s+=person(180,290,1.3)+box(375,250,155,110)+f'<circle cx="760" cy="280" r="68" fill="#F368A6"/>'+text(480,500,'A situação mudou. Qual é o objetivo agora?',29)
    elif key=='risco':
        result=scene('risco','faisca')
        if 'só precisa depois' in q['prompt'].lower():result=result.replace('PRECISA AMANHÃ','PRECISA DEPOIS')
        if 'segunda rodada' in q['prompt'].lower():result=result.replace('PRECISA AMANHÃ','PRECISA NA 2ª').replace('Só depois','Na 3ª rodada')
        return result
    else:
        # Relações qualitativas: a imagem mostra os papéis, sem inventar valor.
        return scene(key,band)
    return '<svg class="question-illustration" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" role="img" aria-label="Dados representados por objetos. '+('Quantidades informadas: '+', '.join(map(str,ns))+'.' if ns else 'Compare a finalidade dos objetos.')+'">'+s+'</svg>'
