"""Manifestos privados para os importadores reais. Não são DTOs do aluno."""
from pathlib import Path
import json,copy,math,re,textwrap,os
from faisca_pratica import incluir_pratica
from perfis import PROFILE_NAMES
from projeto import REPO,COMMON,TARGETS

NS='informach.educacao-financeira'
TIERS={'basico':'basic','intermediario':'intermediate','avancado':'advanced'}
AGES={'faisca':(5,6,0,1),'explorador':(7,8,2,3),'construtor':(9,10,4,5),'inventor':(11,12,6,7),'arquiteto':(13,14,8,9),'visionario':(15,17,10,12),'realizador':(18,24,0,12)}
# O nome do curso no cadastro é só o próprio ("Descobrindo o dinheiro"): a matéria é da trilha e a faixa tem campo.
# Cada faixa tem a sua frase curta, nunca uma só para todas.
SUBTITULOS={
    'faisca': 'Faça compras com fichas, compare preços e guarde um pouco para depois.',
    'explorador': 'Confira o troco, compare preços e descubra por que o dinheiro guardado pode crescer.',
    'construtor': 'Anote o que entra e o que sai, confira os descontos e planeje suas compras.',
    'inventor': 'Confira promoções, entenda parcelas e juros e saiba o que perguntar antes de decidir.',
    'arquiteto': 'Compare poupança, títulos e ações pelo risco, pelo prazo e pelo que sobra de verdade.',
    'visionario': 'Calcule os juros, entenda as notícias da economia e decida sem se deixar pressionar.',
    'realizador': 'Organize as contas do mês, compare parcelas e investimentos e confira cada resposta.',
    'realizador-responsaveis': 'Entenda o seu dinheiro e converse sobre ele em casa, do jeito de cada idade.',
    'realizador-educadores': 'Planeje aulas sobre dinheiro para cada idade, sem expor a vida de nenhuma família.',
}
# A descrição abre com um caso que está nas aulas; nada de recado da equipe ("em produção", "staging").
DESCRICOES={
    'faisca': 'O que dá para comprar com as fichas que você tem? Acompanhe a Helena e o Zappy para comparar preços, fazer escolhas e descobrir como guardar para depois. Em cada aula, assista a dois vídeos e brinque na tela. Você pode ouvir as instruções sem precisar ler.',
    'explorador': 'O pão custa 6 reais, e você paga com uma nota de 10. Quanto volta de troco? Comece pelas moedas e pelas cédulas e descubra como funcionam o Pix, os descontos, os juros, a poupança e a bolsa. Em cada aula, assista aos vídeos e pratique na tela. Você pode ouvir as instruções. No 3º ano, o curso também prepara para a OLITEF, a olimpíada de educação financeira.',
    'construtor': 'A loja dá 10% de desconto e, na outra semana, mais 10%. No fim, são 20%? Faça as contas e descubra. Aprenda a planejar uma compra, a entender juros e parcelas e a conhecer a poupança, os títulos e a bolsa. Em cada aula, assista a dois vídeos e pratique na tela. O curso também prepara para a OLITEF, a olimpíada de educação financeira.',
    'inventor': 'O anúncio diz “só hoje!”, e o relógio está piscando. Mas qual loja é mais barata com o frete na conta? Compare ofertas, veja para onde vai cada parte da prestação e entenda as notícias sobre juros e preços. Depois, conheça a renda fixa, as ações e os fundos. Em cada aula, assista a dois vídeos e pratique na tela. O curso também prepara para a OLITEF, a olimpíada de educação financeira.',
    'arquiteto': 'O seu dinheiro rendeu, mas o preço do que você queria também subiu. Você ganhou ou não? Calcule juros e inflação, compare investimentos pelo risco e pelo prazo e confira o que sobra depois das taxas. Em cada aula, assista a dois vídeos e pratique na tela. O curso também prepara para a OLITEF, a olimpíada de educação financeira.',
    'visionario': 'Receber R$ 700 hoje ou R$ 960 ao longo de dois anos: qual proposta vale mais? Aprenda a comparar valores em datas diferentes, a ler as notícias sobre juros e inflação e a analisar títulos do Tesouro, ações e fundos. Em cada aula, assista a dois vídeos e pratique na tela. O curso também prepara para a OLITEF, a olimpíada de educação financeira.',
    'realizador': 'A parcela cabe no mês. Mas quanto a compra custa no total? Organize entradas e saídas, compare o preço à vista com o parcelado e entenda a poupança, os títulos, as ações e os fundos. Em cada aula, assista a dois vídeos e pratique na tela, no seu ritmo. Para quem vai participar da OLITEF, a olimpíada de educação financeira, o curso também prepara para a prova.',
    'realizador-responsaveis': 'A mesada acabou no sábado. Na quarta, veio o pedido: “só dessa vez, me dá o dinheiro do brinquedo?”. O que você responde? Nas 14 primeiras aulas, organize o seu próprio dinheiro: orçamento, parcelas, juros e investimentos, com uma ideia para levar para casa em cada aula. Nas seis últimas, veja como lidar com mesada, pedidos no mercado, compras em jogos e promessas de ganho fácil. No fim, faça um simulado.',
    'realizador-educadores': 'A turma copiou a fórmula do quadro e acertou a lista inteira. Na prova, quase todo mundo errou. O que faltou? Nas 14 primeiras aulas, revise orçamento, juros, inflação e investimentos, com uma ideia para levar para a sala em cada aula. Nas seis últimas, aprenda a planejar, a adaptar para cada idade, a criar problemas, a dar pistas sem entregar a resposta e a avaliar. O curso também ajuda a preparar a turma para a OLITEF, a olimpíada de educação financeira. No fim, faça um simulado.',
}


# A trilha leva só a matéria: a faixa tem campo próprio. A de adultos não tem faixa, então diz para quem é.
def nome_da_trilha(perfil):
    publico = {'realizador-responsaveis': 'Pais e responsáveis', 'realizador-educadores': 'Professores e educadores'}.get(perfil)
    return 'Educação Financeira' + (f' · {publico}' if publico else '')


def nome_do_curso(c, band):
    return c['name'].split(': ' if band in AGES else ' • ', 1)[1]

def read(path):return json.loads(path.read_text(encoding='utf-8'))
def save(path,value):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8',newline='\n')

def prerequisite_text(key):
    if not key:return []
    for folder in TARGETS.values():
        course=read(folder/'roteiros/curso.json')
        for lesson in course['lessons']:
            for part in lesson['parts']:
                if part['key']==key:return ['Assista à parte de vídeo “'+part['title']+'” do curso de educação financeira.']
    raise ValueError('Parte de vídeo não encontrada: '+key)

def figure(topic,prompt,case=None,family=''):
    """Somente dados do enunciado: nenhuma quantidade derivada nem resposta marcada."""
    elements=[]
    def label(x,y,s,size=22,color='ink'):
        for i,line in enumerate(textwrap.wrap(s,34)[:3]):elements.append(dict(shape='text',origin=[x,y+i*28],text=line,size=size,color=color))
    def box(x,y,w,h,color='teal'):elements.append(dict(shape='rect',origin=[x,y],width=w,height=h,color=color,outline=True))
    def coins(x,y,n):
        for i in range(min(n,12)):elements.append(dict(shape='circle',center=[x+(i%6)*40,y+(i//6)*44],radius=15,color='amber',outline=False))
    def facts(items):
        width=560/len(items)
        for i,(title,value) in enumerate(items):
            x=20+i*width;box(x,25,width-12,225);label(x+10,65,title,18)
            if isinstance(value,int) and 0<=value<=12:
                for j in range(value):elements.append(dict(shape='circle',center=[x+28+(j%3)*30,100+(j//3)*29],radius=10,color='amber',outline=False))
                label(x+10,235,str(value),24)
            else:label(x+10,145,str(value),30)
    def arrow():elements.append(dict(shape='line',points=[[260,145],[325,145],[311,133],[325,145],[311,157]],color='teal',dashed=False))
    numbers=[int(n) for n in re.findall(r'(?<![\d,])\b\d{1,3}\b(?![\d,])',prompt)]
    progressions=[list(map(int,m)) for m in re.findall(r'(\d+)\s*→\s*(\d+)\s*→\s*(\d+)',prompt)]
    if family.startswith('concreto-') and family.endswith('-avancado-explicar'):
        words={'uma':'1','um':'1','duas':'2','dois':'2','três':'3','quatro':'4','cinco':'5','seis':'6','sete':'7','oito':'8'}
        normalized=re.sub(r'\b('+'|'.join(words)+r')\b',lambda m:words[m[0].lower()],prompt,flags=re.I)
        numbers=[int(n) for n in re.findall(r'\b\d+\b',normalized)]
    if not case and topic in ['juros-simples','juros-compostos'] and progressions:
        named_colors='Azul:' in prompt and 'Verde:' in prompt
        for row,values in enumerate(progressions[:2]):
            y=15+row*140 if len(progressions)>1 else 85
            label(20,y+50,('Azul' if row==0 else 'Verde') if named_colors else 'Tabela '+('A' if row==0 else 'B') if len(progressions)>1 else 'Grupo',18)
            for col,value in enumerate(values):
                x=135+col*150;box(x,y,135,100)
                if value<=12:
                    for j in range(value):elements.append(dict(shape='circle',center=[x+25+(j%4)*24,y+25+(j//4)*20],radius=7,color=('blue' if row==0 else 'teal') if named_colors else 'amber',outline=False))
                    label(x+16,y+90,str(value),18)
                else:label(x+16,y+65,str(value),28)
    elif not case and family=='saldo-movimentos' and len(numbers)>=3:
        facts([('Entraram',numbers[0]),('Saíram',numbers[1]),('Entrou depois',numbers[2])])
    elif not case and family=='concreto-orcamento-avancado-explicar' and len(numbers)>=3:
        facts([('Começo',numbers[0]),('Saem primeiro',numbers[1]),('Saem depois',numbers[2])])
    elif not case and family=='concreto-precos-avancado-explicar' and len(numbers)>=3:
        facts([('A: item',numbers[0]),('B: incluída',numbers[1]),('A: entrega',numbers[2])])
    elif not case and family=='concreto-metas-avancado-explicar' and len(numbers)>=3:
        facts([('Meta',numbers[0]),('Já tem',numbers[1]),('Por cartão',numbers[2])])
    elif not case and family=='meta-prazo-aporte' and len(numbers)>=3:
        facts([('Meta',numbers[0]),('Já tem',numbers[1]),('Por rodada',numbers[2])])
    elif not case and family=='preco-custo-completo' and len(numbers)>=3:
        facts([('A: item',numbers[0]),('A: entrega',numbers[1]),('B: incluída',numbers[2])])
    elif not case and family=='mudancas-sucessivas':
        capital=re.search(r'R\$\s*([\d.]+,\d{2})',prompt)
        rate=re.search(r'aumenta\s*(\d+)%',prompt)
        if capital and rate:facts([('Preço inicial',capital[1]),('Aumento',rate[1]+'%'),('Desconto depois',rate[1]+'%')])
        else:facts([('Antes','Preço'),('Depois','Nova base')])
    elif not case and family=='metade-outro-total' and numbers:
        facts([('Coleção inteira',numbers[0]),('Parte pedida','Metade')])
    elif not case and topic=='dinheiro' and 'escolha custa' in prompt and len(numbers)>=3:
        facts([('Disponível',numbers[0]),('Escolha A',numbers[1]),('Escolha B',numbers[2])])
    elif not case and topic=='pagamentos' and 'vazia' in prompt:
        box(25,65,220,140,'blue');label(65,135,'Cartão');box(335,40,240,190);label(360,85,'Conta vazia');label(420,155,'0',36)
    elif not case and topic=='acoes' and len(numbers)>=4:
        facts([('Valor inicial',numbers[0]),('Pode diminuir',numbers[1]),('Pode aumentar',numbers[3])])
    elif case and topic=='orcamento':
        box(20,20,545,235);coins(55,80,case['blocks']);label(40,182,'Usar: '+str(case['spend'])+'  •  Guardar: '+str(case['save']))
    elif topic=='necessidades' and ('chuva' in prompt or 'proteção' in prompt):
        for x in [70,125,180]:elements.append(dict(shape='line',points=[[x,35],[x-12,70]],color='blue',dashed=False))
        elements.append(dict(shape='polygon',points=[[80,125],[120,100],[160,125],[180,170],[155,180],[160,240],[80,240],[85,180],[60,170]],color='blue',outline=True))
        elements.append(dict(shape='circle',center=[425,150],radius=65,color='teal',outline=True))
        label(50,275,'Proteção');label(370,250,'Brinquedo')
    elif topic=='necessidades' and 'bicicleta' in prompt:
        for x,title in [(35,'Deslocamento'),(340,'Modelo extra')]:
            for cx in [x+45,x+175]:elements.append(dict(shape='circle',center=[cx,160],radius=34,color='teal',outline=True))
            elements.append(dict(shape='line',points=[[x+45,160],[x+95,80],[x+140,160],[x+45,160],[x+160,100],[x+175,160]],color='blue',dashed=False))
            label(x,245,title)
    elif topic=='necessidades':
        for x,title in [(30,'Situação'),(330,'Escolha')]:
            box(x,35,240,190);label(x+20,80,title)
        if 'brinde' in prompt:
            box(365,110,140,85,'blue');label(375,150,'Brinde');label(50,170,'Total da compra',18)
        else:
            label(50,170,'O que precisa?',18);label(350,170,'O que permite?',18)
    elif topic in ['dinheiro','pagamentos','orcamento','poupar','metas','porcentagem','acoes']:
        first_label='Meta' if topic=='metas' else 'Antes'
        second_label='Já tem' if topic=='metas' else 'Depois' if topic=='acoes' else 'Entraram' if topic=='poupar' else 'Movimento'
        if topic in ['dinheiro','pagamentos','orcamento'] and re.search(r'usa|usad|sa[ií]|gast|pagamento',prompt,re.I):second_label='Saíram'
        box(20,20,260,235);label(40,60,first_label)
        if numbers:
            if numbers[0]<=12:coins(55,110,numbers[0])
            else:label(55,142,str(numbers[0]),36)
        box(330,20,250,235);label(350,60,second_label)
        if topic=='acoes':arrow()
        if numbers and len(numbers)>1:
            if numbers[1]<=12:coins(360,110,numbers[1])
            else:label(360,142,str(numbers[1]),36)
        else:label(355,142,'Usar, guardar\nou comparar')
    elif topic in ['renda-fixa','titulos-publicos']:
        box(20,50,220,170);coins(110,115,1);arrow()
        box(345,90,230,145)
        for x in [375,435,495]:box(x,115,30,90,'blue')
        label(35,35,'Fichas emprestadas');label(355,70,'Governo' if 'governo' in prompt else 'Quem recebe')
    elif topic in ['risco','liquidez','credito']:
        box(20,30,240,210);box(340,30,240,210);label(40,75,'Alternativa A');label(360,75,'Alternativa B')
        if case and topic=='liquidez':
            label(40,135,'Abre após '+str(case['options'][0]['release'])+' rodadas');label(360,135,'Abre após '+str(case['options'][1]['release'])+' rodadas')
            label(35,267,'Precisa após '+str(case['need'])+' rodadas')
        else:label(40,135,'Quando pode usar?');label(360,135,'Quando pode usar?')
    elif topic in ['acoes','bolsa','contratos']:
        box(20,30,240,210);box(340,30,240,210);label(40,75,'Empréstimo');label(360,75,'Participação')
        label(40,142,'Regra de devolução');label(360,142,'Valor pode mudar')
    elif topic in ['precos','ofertas','inflacao','cesta','juros']:
        if case and topic=='juros':
            if case.get('concreteGroups'):
                return figure('juros-compostos',prompt,family='grupos-contaveis')
            facts([('Capital',case['principal']),('Taxa por rodada',str(case['rate'])+'%'),('Rodadas',case['periods'])])
            return dict(kind='illustration',title='Dados do mesmo caso',description=prompt[:3900],width=600,height=280,elements=elements)
        box(20,30,240,210);box(340,30,240,210);label(40,75,'Situação A');label(360,75,'Situação B')
        if case:
            pairs=( [('Pacote',case['packA']),('Pacote',case['packB']),('Preço',case['priceA']),('Preço',case['priceB']),('Entrega',case['shippingA']),('Entrega',case['shippingB'])] if topic=='ofertas' else [('Saldo',case['cash']),('Saldo',case['newCash']),('Preço',case['price']),('Preço',case['newPrice'])] if topic=='cesta' else [('Capital',case['principal']),('Taxa por rodada',str(case['rate'])+'%'),('Rodadas',case['periods'])])
            for i,(k,v) in enumerate(pairs):label(40 if i%2==0 else 360,130+(i//2)*50,str(k)+': '+str(v),18)
        else:
            if numbers:label(40,150,str(numbers[0]),36)
            if len(numbers)>1:label(360,150,str(numbers[1]),36)
    else:
        box(25,25,550,220);label(50,75,'O que foi informado?');label(50,135,'Compare a função e as condições.')
    return dict(kind='illustration',title='Observe os dados',description=prompt[:3900],width=600,height=280,elements=elements)

def interaction(q,topic,band,previous=None):
    prompt=q['prompt']
    depends=previous and ('anterior' in prompt or prompt.startswith(('Mude uma condição pertinente da situação','Mostre, com dois cartões ou exemplos','Explique qual regra e qual período')))
    if depends:
        prompt=previous['prompt']+'\n\n'+prompt
    result=dict(version=1,prompt=prompt,hints=[])
    source=previous if depends else q
    if band in ['faisca','explorador','construtor']:result['figure']=figure(topic,source['prompt'],family=source.get('family',''))
    if q['responseType']=='choice':
        options=q['options'];answer=options.index(q['correctAnswer'])
        result.update(kind='choice',config=dict(choices=[dict(id='opcao-'+str(i+1),label=o) for i,o in enumerate(options)]),solution=dict(answerId='opcao-'+str(answer+1),explanation=q['explanation'],feedbackByChoiceId={'opcao-'+str(i+1):q.get('feedbackByChoice',{}).get(o,q['explanation']) for i,o in enumerate(options)}))
    elif q['responseType']=='numeric':
        result.update(kind='numeric',config=dict(answerLabel='Qual é o resultado?',acceptedForms=['integer','decimal'],unit=dict(symbol=q.get('unit','reais'))),solution=dict(value=q['correctAnswer'],tolerance=.005,unitAliases=[],misreads=[],explanation=q['explanation']))
    else:
        answer_label=('Conte ou mostre. Um adulto pode registrar o que você disser.' if band in ['faisca','explorador'] else 'Explique como pensou. Você pode falar ou escrever.' if band in ['construtor','inventor'] else 'Justifique com os dados e as condições do caso.' if band in ['arquiteto','visionario'] else 'Explique sua decisão e as condições consideradas.')
        result.update(kind='justification',config=dict(answerLabel=answer_label,maxLength=4000),solution=dict(sampleResponse=str(q['correctAnswer']),rubric=q.get('rubric',['Relacionar a conclusão aos dados ou à condição do caso.']),explanation=q['explanation']))
    return result

def givens(x,case):
    f=x['family']
    if f=='orcamento':return f"Há {case['blocks']} peças. Serão usadas {case['spend']} e guardadas {case['save']}."
    if f=='liquidez':return f"O recurso é necessário após {case['need']} rodadas. A abre após {case['options'][0]['release']}; B abre após {case['options'][1]['release']}."
    if f=='ofertas':return f"São necessários {case['need']} itens. A oferece {case['packA']} por {case['priceA']}, mais {case['shippingA']} de entrega. B oferece {case['packB']} por {case['priceB']}, mais {case['shippingB']} de entrega."
    if f=='contratos':return f"O cartão de participação vale {case['buy']}. Em trajetórias diferentes, pode valer {case['low']} ou {case['high']}."
    if f=='juros':
        if x['ageBand']=='explorador':
            n=case['principal']
            return f"Neste modelo de brincadeira, o azul recebe sempre mais {n} fichas por rodada; o verde dobra o grupo. Começam com {n}. Azul: {n}→{n*2}→{n*3}. Verde: {n}→{n*2}→{n*4}. Ninguém colocou fichas de fora."
        return f"O capital é {case['principal']}, a taxa hipotética por rodada é {case['rate']}% e são {case['periods']} rodadas, sem aportes."
    if f=='cesta':return f"Antes havia {case['cash']} e cada item custava {case['price']}. Depois há {case['newCash']} e o mesmo item custa {case['newPrice']}."
    raise ValueError(f)

def entry(key,title,objective,band,tier,steps,prerequisite='',assessment=False,source_kind='mission'):
    actual_band=band if band in AGES else 'realizador';age=AGES[actual_band]
    criteria=[dict(key='criterio-'+str(i+1),statement='Conferir a resposta e a relação com os dados da etapa '+str(i+1)+'.',verification='interactive_check',scope='creator_action',requiresAuthorialChange=False,ruleRef='interactive-response-v1') for i in range(len(steps))]
    native_steps=[]
    for i,(step_key,definition) in enumerate(steps):
        native_steps.append(dict(key='etapa-'+str(i+1),title='Situação '+str(i+1),learnerDocument=None,workspace=dict(kind='interactive',interaction=definition),criterionKeys=[criteria[i]['key']],assets=[],learning=dict(skillKey=objective[:200],problemFamilyKey=step_key[:200],purpose='assessment' if assessment else 'guided-practice',domain='olitef',sourceItemId=step_key[:200])))
    supports=['Leitura, apontar, fala ou ditado com a decisão de quem aprende.','Dados do caso permanecem disponíveis; apoio motor não decide a resposta.']
    alternative='Fazer uma pausa e retomar; usar fala, gesto ou ditado com apoio.'
    if actual_band=='construtor':
        supports[0]='Reler o caso e marcar a escolha na própria atividade.'
        alternative='Rever as informações do desafio e escolher uma resposta na tela.'
    content=dict(title=title,description=objective,objectives=[dict(key='objetivo',observableResult=objective,criterionKeys=[c['key'] for c in criteria])],criteria=criteria,skillsPracticed=['planejar','testar'],curricularReferences=[],startingInstructions=('Veja a situação. Você pode ouvir e mostrar sua escolha.' if band=='faisca' else 'Faça uma situação por vez. Leia ou ouça os dados e confira o que a pergunta pede.'),playtestProcedure=[],homeGuide=None,professionalGuide=None,homeGuidance=supports,professionalGuidance=['Observe a relação que foi compreendida e os apoios utilizados. Uma explicação aberta requer revisão; não recebe nota automática.','BNCC não foi atribuída por analogia de tema. A classificação é editorial e não valida aprendizagem com estudantes.'],record=dict(levels={'from':age[2],'to':age[3]},suggestedAges={'from':age[0],'to':age[1]} if actual_band!='realizador' else None,ageBand=actual_band,primaryArea='ma-tempo-dinheiro',secondaryAreas=[],learningArea='matematica',pedagogicalClassifications=[dict(ageBand=actual_band,topic='Educação financeira',difficulty=dict(from_=TIERS.get(tier,'advanced')),status='reviewed')]),learning=dict(sourceNamespace=NS,sourceKey=key,sourceKind='assessment-bank' if assessment else source_kind,skillKeys=[objective[:200]],prerequisiteKeys=[prerequisite] if prerequisite else [],trackKeys=['educacao-financeira-'+band],stage='assessment' if assessment else 'practice'),variants=[])
    content['record']['pedagogicalClassifications']=[dict(ageBand=actual_band,topic='Educação financeira',difficulty={'from':TIERS.get(tier,'advanced'),'to':TIERS.get(tier,'advanced')},status='reviewed',rationale='Revisão editorial por faixa: '+objective,objective=objective,prerequisites=['Explicação da parte de vídeo indicada na fonte.'],supports=supports,rubricVersion=1)]
    for audience in ['home','professional']:
        content['variants'].append(dict(key='familia' if audience=='home' else 'educador',title='Praticar' if audience=='home' else 'Praticar com mediação',modality='interactive',interactionPolicy=dict(mode='assessment' if assessment else 'practice'),audience=audience,devices=['desktop','tablet','phone'],format='solve',authorialContribution='Escolher uma resposta e explicar a relação com o caso, sem substituir a decisão de quem aprende.',requiredChanges=[],baseline=None,solution=None,estimatedMinutes=min(240,max(5,len(steps)*4)),prerequisites=prerequisite_text(prerequisite),supports=supports,alternatives=[alternative],steps=copy.deepcopy(native_steps)))
    return dict(sourceNamespace=NS,key=key,contentVersion=2,content=content)

def library_manifest(slug, title, entries, version=2):
    return dict(schemaVersion=1, kind='library', sourceNamespace=NS, key=slug,
                contentVersion=version, library=dict(
                    slug=slug, title=title[:120],
                    description='Autoria Sistema Zero. Preparação e retomadas com dificuldade relativa à faixa. Importação cria rascunhos; publicação é uma etapa distinta.',
                    curriculumFramework=None), activities=entries)


def final_activity(data):
    band = data['ageBand']
    young = band == 'faisca'
    slug = 'educacao-financeira-' + band + ('-desafio' if young else '-avaliacao')
    objective = ('Mostrar o que mudou e escolher com apoio de imagens, fichas ou fala.'
                 if young else 'Resolver situações novas de orçamento, escolhas de investimento e participação no mercado.')
    steps = []
    for question in data['questions']:
        if 'jogo' in question:
            # O desafio da Faísca abre na tela dos jogos: a pergunta, o desenho e as três cartas.
            steps.append((question['key'], dict(version=1, kind='faisca_game', prompt=question['prompt'], **question['jogo'])))
            continue
        definition = interaction(question, 'avaliacao', band)
        definition.pop('figure', None)
        # Campos opcionais da questão: estimativa, partes do enunciado, outro caminho, "E se…?" e figura.
        definition['config'].update(question.get('config', {}))
        extras = dict(question.get('solution', {}))
        if 'errorKindByChoice' in extras:
            tipos = extras.pop('errorKindByChoice')
            extras['errorKindByChoiceId'] = {choice['id']: tipos[choice['label']]
                                             for choice in definition['config']['choices'] if choice['label'] in tipos}
        definition['solution'].update(extras)
        if 'figure' in question:
            definition['figure'] = question['figure']
        if not young:
            definition['config']['choices'].append(dict(id='blank', label='Deixar esta questão em branco'))
            definition['solution']['feedbackByChoiceId']['blank'] = 'Ficou em branco.'
        if band == 'realizador' and 'readingParts' not in definition['config']:
            given, separator, asks = question['prompt'].rpartition('. ')
            if separator and asks.endswith('?'):
                definition['config']['readingParts'] = dict(know=[given+'.'], asks=asks)
        steps.append((question['key'], definition))
    activity = entry(slug, data['publicName'], objective, band, 'avancado', steps, assessment=not young)
    activity['contentVersion'] = data['version'] + 1
    content = activity['content']
    if not young:
        content['startingInstructions'] = (
            'Escolha uma alternativa por questão. Você pode deixar uma em branco e voltar antes da entrega. '
            'Depois de entregar, confira a correção comentada.')
    else:
        content['startingInstructions'] = (
            'São seis histórias, uma de cada vez. Ouça, olhe o desenho e toque numa carta. '
            'Pode tentar quantas vezes quiser.')
        content['homeGuidance'] = ['A criança faz sozinha: o Zappy lê a pergunta, as cartas e a dica.',
                                   'Pode parar e voltar depois. Não tem nota nem tempo.']
    for variant in content['variants']:
        variant['title'] = data['publicName']
        variant['estimatedMinutes'] = data.get('durationMinutes', 15)
        if young:
            # A estrela da rodada vem quando a criança acerta.
            variant['interactionPolicy'] = dict(mode='mastery')
        for i, (step, question) in enumerate(zip(variant['steps'], data['questions'], strict=True), 1):
            step['title'] = f'{"Situação" if young else "Questão"} {i}'
            if not young:
                step['learning']['skillKey'] = 'educacao-financeira-' + question['macro'].lower()
                step['learning']['problemFamilyKey'] = f'simulado-{band}:educacao-financeira:{question["family"]}:peso-{question["points"]}'
                if question.get('missao'):
                    step['learning']['problemFamilyKey'] += f':missao-{question["missao"]:02d}'
    for criterion, question in zip(content['criteria'], data['questions'], strict=True):
        criterion['statement'] = question.get('tema', criterion['statement'])
    if not young:
        content['learning']['skillKeys'] = list(dict.fromkeys(
            'educacao-financeira-' + question['macro'].lower() for question in data['questions']))
    title = 'Educação financeira · ' + PROFILE_NAMES[band] + (' · Desafio final' if young else ' · Simulado final')
    return library_manifest(slug, title, [activity], version=activity['contentVersion'])


def library(folder,slug,title,entries):
    paths=[]
    for i in range(0,len(entries),40):
        manifest=library_manifest(slug,title,entries[i:i+40])
        path=folder.parent/'bibliotecas/educacao-financeira'/'importacao'/f'{slug}-parte-{i//40+1:02d}.biblioteca.json';save(path,manifest);paths.append(path.relative_to(REPO).as_posix())
    return paths

def courses(catalog):
    foundation=read(TARGETS['realizador']/'roteiros/curso.json')
    for band,folder in TARGETS.items():
        c=read(folder/'roteiros/curso.json');slug='educacao-financeira-'+band
        lessons=(foundation['lessons']+c['lessons']) if c.get('foundationModule') else c['lessons']
        # Nas formações, cada aula de fundação pode ganhar um terceiro vídeo próprio do papel (Em casa, nos pais),
        # depois dos dois clipes reaproveitados do Realizador.
        extras={p['foundationLesson']:p for p in (c.get('foundationModule') or {}).get('homeParts',[])}
        native=[];video_parts=[]
        for li,l in enumerate(lessons,1):
            blocks=[];sections=[]
            for pi,p in enumerate(l['parts']+([extras[li]] if li in extras else []),1):
                video='video-'+str(pi);bridge='ponte-'+str(pi)
                blocks.extend([dict(key=video,plannedVideo='Título: '+p['title']+'\n\n'+p['objective']+'\n\nVídeo ainda não gravado. Fala integral: '+p['key']),dict(key=bridge,content=dict(kind='dialogue',pose='speaking',text='Você pode rever a explicação. A prática continua nas atividades deste percurso.'))])
                video_parts.append(dict(lessonSlug=slug+'-aula-'+str(li),videoKey=video,partKey=p['key'],title=p['title'],topic=p['topic'],plannedPoster=f'capas-das-aulas/aula-{li:02d}-parte-{pi:02d}.png'))
                sections.append(dict(key='parte-'+str(pi),title=p['title'],objective=p['objective'],intent='explanation',blockKeys=[video,bridge],workspaceKey=None,externalTool=None,pendingMedia=[],completion=dict(version=1,blockIds=[video])))
            if li==1 and band!='faisca':
                blocks.append(dict(key='consulta',content=dict(kind='materials',title='Apostila do curso',items=[],bookPreview=True)))
                sections[0]['blockKeys'].append('consulta')
            manifest=dict(version=5,courseSlug=slug,lessonSlug=slug+'-aula-'+str(li),title=l['title'],blocks=blocks,sections=sections)
            if band in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'): incluir_pratica(manifest,li,band)
            path=folder/'nativo'/f'aula-{li}.manifesto.json';save(path,manifest);native.append(path.relative_to(REPO).as_posix())
        md=['# '+c['name'],'','**Título do curso:** '+nome_do_curso(c,band),'','**Descrição curta:** '+SUBTITULOS[band],'','**Descrição longa:** '+DESCRICOES[band],'','## Módulo 1 · Fundamentos de educação financeira','','**Resumo:** Conhecer as relações, observar exemplos e preparar a aplicação em situações novas.','']
        for li,l in enumerate(lessons,1):
            if c.get('foundationModule') and li==15:md += ['','## Módulo 2 · '+('Acompanhamento em família' if band.endswith('responsaveis') else 'Ensino e mediação'),'','**Resumo:** Aplicar os fundamentos ao papel, com apoios e avaliação coerentes.','']
            md += ['### Aula '+str(li)+'. '+l['title'],'']
        if c.get('foundationModule'):
            final = folder/'nativo/simulado-final-formacao.manifesto.json'
            avaliacao = read(final)
            if avaliacao['courseSlug'] != slug:
                raise ValueError(f'Simulado de outra formação: {final}')
            native.append(final.relative_to(REPO).as_posix())
            md += [f"### Aula {len(lessons) + 1}. {avaliacao['title']}", '']
        (folder/'nativo/modulos.md').write_text('\n'.join(md),encoding='utf-8',newline='\n');save(folder/'nativo/blocos.json',[])
        save(folder/'nativo/curso.json',dict(schemaVersion=1,courseSlug=slug,learner='parents' if band=='realizador-responsaveis' else 'child',lessonFiles=[Path(p).name for p in native]))
        source=Path(os.path.relpath(COMMON/'orientacoes/01-Estudo-das-fontes.md',folder)).as_posix()
        (folder/'fontes.md').write_text('# Fontes internas de produção\n\n[Estudo e limites das fontes]('+source+'). A correspondência por parte de vídeo está no JSON canônico de roteiro. Este arquivo é da equipe.\n',encoding='utf-8',newline='\n')
        catalog['courses'].append(dict(profile=band,slug=slug,title=nome_do_curso(c,band),subtitle=SUBTITULOS[band],description=DESCRICOES[band],folder=(folder/'nativo').relative_to(REPO).as_posix(),audience='adult' if band=='realizador-educadores' else 'kids',learner='parents' if band=='realizador-responsaveis' else 'child',ageBand=band if band in AGES else None,lessons=native,videoParts=video_parts,videoState='planned-not-recorded'))

def generate():
    catalog=dict(schemaVersion=1,namespace=NS,state='portable-source-registration-separate',courses=[],libraries=[],tracks=[])
    labs_path=COMMON/'_producao/laboratorios-nativos.json';labs=read(labs_path) if labs_path.exists() else {}
    experiments=read(COMMON/'experiencias/atividades-experimentais.json')
    for band,folder in TARGETS.items():
        for tier in TIERS:
            # A versão 3 vem do catálogo de jogos. O manifesto v2 fica como histórico.
            if (band in ('realizador','visionario','faisca','explorador','construtor','inventor','arquiteto') and tier in ('basico','intermediario','avancado')):
                slug = 'educacao-financeira-' + band + '-' + tier
                file = folder.parent/'bibliotecas/educacao-financeira' / 'importacao' / (slug + '-jogos-03.biblioteca.json')
                games = read(file)
                catalog['libraries'].append(dict(profile=band, tier=tier, slug=slug,
                    activities=len(games['activities']), files=[file.relative_to(REPO).as_posix()]))
                continue
            source=folder.parent/'bibliotecas/educacao-financeira'/(tier+'.json')
            if source.exists():
                lib=read(source);entries=[]
                for a in lib['activities']:
                    steps=[(q['key'],interaction(q,a['concept'],band,a['questions'][i-1] if i else None)) for i,q in enumerate(a['questions'])]
                    entries.append(entry(a['key'],a['title'],a['objective'],band,tier,steps,a['prerequisiteVideoPart']))
                for x in [x for x in experiments if x['ageBand']==band and x['difficultyWithinBand']==tier]:
                    if x['key'] in labs:steps=[(x['key'],labs[x['key']])]
                    else:
                        if band not in ['faisca','explorador','construtor']:raise RuntimeError('Falta laboratório nativo: '+x['key'])
                        steps=[]
                        for i,case in enumerate(x['cases']):
                            q=dict(responseType='choice',prompt=givens(x,case)+' '+case['exam']['prompt'],options=case['exam']['options'],correctAnswer=case['exam']['options'][case['exam']['correct']],explanation=case['exam']['explanation'])
                            case_figure=case|dict(concreteGroups=True) if band=='explorador' and x['family']=='juros' else case
                            d=interaction(q,x['family'],band);d['figure']=figure(x['family'],q['prompt'],case_figure);steps.append((x['key']+'-caso-'+str(i+1),d))
                    entries.append(entry(x['key'],x['title'],x['objective'],band,tier,steps,x['prerequisiteVideoPart'],source_kind='lab'))
                slug='educacao-financeira-'+band+'-'+tier
                files=library(folder,slug,lib['name'],entries);catalog['libraries'].append(dict(profile=band,tier=tier,slug=slug,activities=len(entries),files=files))
            elif band not in AGES:
                data=read(folder.parent/'bibliotecas/educacao-financeira/atividades-de-formacao.json');entries=[]
                for a in [a for a in data['activities'] if a['difficultyWithinBand']==tier]:
                    q=dict(responseType='justification',prompt=a['prompt'],correctAnswer=a['expectedAnswer'],explanation=a['explanation'],rubric=a['rubric'])
                    entries.append(entry(a['key'],a['title'],a['objective'],band,tier,[(a['key'],interaction(q,'mediacao',band))]))
                slug='educacao-financeira-'+band+'-'+tier;files=library(folder,slug,'Educação financeira · '+('Famílias' if band.endswith('responsaveis') else 'Educadores')+' · '+{'basico':'Básico','intermediario':'Intermediário','avancado':'Avançado'}[tier],entries);catalog['libraries'].append(dict(profile=band,tier=tier,slug=slug,activities=len(entries),files=files))
        assessment = folder/'avaliacao'/('desafio-final.json' if band=='faisca' else 'simulado.json')
        if assessment.exists():
            manifest = final_activity(read(assessment))
            slug = manifest['library']['slug']
            path = folder.parent/'bibliotecas/educacao-financeira'/'importacao'/f'{slug}-parte-01.biblioteca.json'
            save(path, manifest)
            catalog['libraries'].append(dict(profile=band, tier='desafio' if band=='faisca' else 'avaliacao',
                                             slug=slug, activities=1, files=[path.relative_to(REPO).as_posix()],
                                             officialTimedExam=False))
    courses(catalog)
    for c in catalog['courses']:
        items=[dict(kind='course',slug=c['slug'])]+[dict(kind='library',slug=x['slug']) for x in catalog['libraries'] if x['profile']==c['profile']]
        audience='adult' if c['learner']=='parents' else c['audience']
        catalog['tracks'].append(dict(key='educacao-financeira-'+c['profile'],profile=c['profile'],title=nome_da_trilha(c['profile']),audience=audience,ageBand=c['ageBand'],items=items))
    save(COMMON/'_producao/catalogo-nativo.json',catalog)
    print('Contratos nativos:',len(catalog['courses']),'cursos,',len(catalog['libraries']),'bibliotecas,',len(catalog['tracks']),'trilhas.')

if __name__=='__main__':generate()
