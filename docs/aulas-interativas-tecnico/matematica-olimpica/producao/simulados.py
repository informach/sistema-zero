from copy import deepcopy
from fractions import Fraction
from math import comb
import random,json
from gerar_conteudo import COMMON,BASE,ROOT,folder,bibliotecas,dump,write,entry,DIFF,NS
from bancos import problem,N
from discursivos import problem as discursive_problem

def hard(topic,v,young=False):
    a=3+v%43;b=2+(v//43)%13
    if young:
        a=2+v%9;b=2+(v//9)%6
        if topic in ['fracoes','porcentagem','proporcao']:
            return N(topic,f'Uma coleção perde metade das peças. Depois recebe {b} peças e fica com {a*b+b}. Quantas peças tinha antes da retirada?',2*a*b,f'Antes de receber as {b}, havia {a*b}. Essa era a metade: o total inicial era {2*a*b}.')
        if topic in ['perimetro','area','angulos']:
            return N(topic,f'Uma montagem retangular tem {a} linhas com {b} quadradinhos em cada. Retiram-se dois quadradinhos de um canto. Quantos ficam?',a*b-2,f'Antes havia {a}×{b}={a*b} quadradinhos. Depois da retirada, restam {a*b-2}.')
        if topic in ['cubos','espacial','analitica3d']:
            return N(topic,f'Uma construção tem duas camadas completas. Em cada camada há {a} fileiras de {b} cubinhos. Retiram-se dois cubinhos da camada de cima. Quantos ficam?',2*a*b-2,f'Cada camada contém {a*b} cubinhos. As duas têm {2*a*b}; retirando dois, ficam {2*a*b-2}.')
        if topic in ['conjuntos','dados','contagem']:
            return N(topic,f'Um tabuleiro tem {a} linhas de {b} casas. Uma linha inteira ficou bloqueada; as outras estão livres. Quantas casas livres há?',(a-1)*b,f'Restam {a-1} linhas de {b} casas: {(a-1)*b}.')
    if topic in ['decimal','igualdade','fila']:
        return N(topic,f'Três caixas têm juntas {5*a+b} peças. A segunda tem o dobro da primeira; a terceira tem {b} a mais que a segunda. Quantas peças há na terceira?',2*a+b,f'Se a primeira tem x, o total é x+2x+(2x+{b})=5x+{b}. Logo x={a}; a terceira tem {2*a+b}.')
    if topic in ['ciclo','relogio','regua']:
        repeats=2+(v//3)%4
        return N(topic,f'Um sinal toca agora e depois a cada {a} minutos; outro toca agora e depois a cada {a*b} minutos. Quantas vezes tocarão juntos nos próximos {a*b*repeats} minutos, sem contar agora e incluindo o último instante?',repeats,f'Coincidem a cada {a*b} minutos. Os instantes são '+', '.join(str(a*b*i) for i in range(1,repeats+1))+f'. São {repeats} coincidências.')
    if topic in ['fracoes','porcentagem','proporcao']:
        return N(topic,f'Uma coleção perde um quarto das peças. Depois recebe {3*a} peças e fica com cinco sextos do total inicial. Quantas peças tinha no início?',36*a,f'Se N é o inicial, 3N/4+{3*a}=5N/6. A diferença é N/12={3*a}; N={36*a}.')
    if topic in ['perimetro','area','angulos']:
        return N(topic,f'Um retângulo tem perímetro {6*a+4} cm. Seu comprimento é {a+2} cm maior que a largura. Qual é sua área?',a*(2*a+2),f'Soma dos lados={3*a+2}. Com diferença {a+2}, a largura é {a}, o comprimento {2*a+2}; área={a*(2*a+2)}.',unit='cm²')
    if topic in ['cubos','espacial','analitica3d']:
        return N(topic,f'Um cubo {a}×{a}×{a} é pintado em todas as faces e dividido em cubinhos unitários. Quantos cubinhos têm exatamente duas faces pintadas?',12*(a-2),f'Precisam estar nas arestas, excluindo vértices: 12 arestas com {a-2} posições cada. Total {12*(a-2)}.')
    if topic in ['transformacoes','coordenadas','pitagoras','semelhanca']:
        return N(topic,f'Um retângulo tem lados {3*a} e {4*a}. Uma cópia semelhante tem diagonal {10*a}. Qual é a área da cópia?',48*a*a,f'A diagonal original é {5*a}; o fator linear é dois. Área original={12*a*a}; a cópia tem área quatro vezes maior: {48*a*a}.')
    if topic in ['conjuntos','dados','contagem']:
        return N(topic,f'Num grupo de {30+a} pessoas, 20 usam A e {18+a} usam B. Exatamente quatro não usam nenhum. Quantas usam ambos?',12,f'A união tem {26+a}. Interseção=20+{18+a}−{26+a}=12.')
    if topic=='caminhos':
        x=2+v%5 if young else a;y=2+(v//5)%3 if young else 3
        return N(topic,f'Quantos caminhos de (0,0) a ({x},{y}), só para a direita ou para cima, evitam o ponto (1,1)?',comb(x+y,y)-2*comb(x+y-2,y-1),f'Total C({x+y},{y})={comb(x+y,y)}. Pelo ponto proibido: 2×C({x+y-2},{y-1})={2*comb(x+y-2,y-1)}. Subtraia os proibidos.')
    if topic in ['divisibilidade','mdc','paridade','potencias']:
        vals=[n for n in range(1,100+a) if n%3==1 and n%5==2]
        return N(topic,f'Quantos inteiros positivos menores que {100+a} deixam resto 1 por 3 e resto 2 por 5?',len(vals),f'Os números são da forma 15k+7; no intervalo, são {", ".join(map(str,vals))}. Total {len(vals)}.')
    if topic=='gavetas':
        return N(topic,f'Uma urna contém {a} peças A, {a+2} peças B e {a+4} peças C. Sem olhar, qual é o menor número de retiradas que garante pelo menos uma peça de cada tipo?',2*a+7,f'Para evitar A, podem sair todas as B e C: {2*a+6}. A retirada seguinte garante A e, por consequência, os três tipos. Com {2*a+6}, ainda é possível faltar A.')
    if topic in ['equacao','funcao','polinomio','funcional']:
        return N(topic,f'Para x real, qual é o menor valor de x²−{2*a}x+{a*a+b}?',b,f'Complete o quadrado: (x−{a})²+{b}. O quadrado é não negativo e zera em x={a}; mínimo {b}.')
    if topic in ['recorrencia','inducao']:
        return N(topic,f'Uma sequência tem a1=2 e a(n+1)=2a(n)+1. Qual é o valor de a{b+3}?',3*2**(b+2)-1,f'Faça bn=an+1. Então b(n+1)=2bn e b1=3. Logo an=3·2^(n−1)−1; para n={b+3}, vale {3*2**(b+2)-1}.')
    if topic=='combinatoria':
        people=a+4
        return N(topic,f'Entre {people} pessoas, formam-se comissões de três. Duas pessoas específicas não podem participar juntas. Quantas comissões são permitidas?',comb(people,3)-(people-2),f'Total C({people},3)={comb(people,3)}. Proibidas: as duas fixas e uma das outras {people-2}. Restam {comb(people,3)-(people-2)}.')
    if topic in ['probabilidade','condicional']:
        return N(topic,f'Uma urna tem {a} peças A e {b} peças B, todas igualmente prováveis em cada retirada. Duas são retiradas sem reposição. Qual é a chance de sair uma de cada tipo, em qualquer ordem?',Fraction(2*a*b,(a+b)*(a+b-1)),f'AB tem chance {a}/{a+b}×{b}/{a+b-1}; BA tem a mesma chance. Some os casos disjuntos.')
    if topic=='trigonometria':
        return N(topic,f'Dois lados de um triângulo medem {2*a} e {2*b} e formam ângulo de 30°. Um triângulo semelhante tem lados correspondentes três vezes maiores. Qual é a área do maior?',9*a*b,f'Área menor=({2*a})({2*b})sen30°/2={a*b}. Fator de área=3²=9; área maior={9*a*b}.')
    if topic in ['invariante','logica']:
        return N(topic,f'Uma coleção começa com {2*a+1} peças. Em cada jogada, retiram-se 2 e acrescentam-se 4. Após {b} jogadas, quantas peças há?',2*a+1+2*b,f'Cada jogada aumenta o total em dois. Após {b}, total={2*a+1}+{2*b}={2*a+1+2*b}; a paridade continua ímpar.')
    if topic=='circulo':
        return N(topic,f'Um círculo tem raio {2*a}. Retira-se dele um círculo interno de raio {a}. Qual é a área restante dividida por π?',3*a*a,f'Área restante=π({2*a})²−π({a})²={3*a*a}π.')
    raise ValueError(topic)

EXAMS=[
 ('mirim-1-fase-1','explorador','Mirim 1 · 1ª fase',15,90,['decimal','igualdade','ciclo','fila','relogio','regua','contagem','caminhos'],False),
 ('mirim-1-fase-2','explorador','Mirim 1 · 2ª fase',15,90,['decimal','igualdade','ciclo','fila','relogio','regua','contagem','caminhos'],False),
 ('mirim-2-fase-1','construtor','Mirim 2 · 1ª fase',15,90,['decimal','igualdade','ciclo','fila','relogio','regua','fracoes','perimetro','area','cubos','contagem'],False),
 ('mirim-2-fase-2','construtor','Mirim 2 · 2ª fase',15,90,['decimal','igualdade','ciclo','fila','relogio','regua','fracoes','perimetro','area','cubos','contagem'],False),
 ('canguru-p','construtor','Canguru P · 3º–4º anos',24,100,['decimal','igualdade','ciclo','fila','relogio','regua','area','cubos','contagem','caminhos'],False),
 ('canguru-e','inventor','Canguru E · 5º–6º anos',24,100,['decimal','igualdade','ciclo','fila','relogio','regua','area','cubos','contagem','caminhos','conjuntos'],False),
 ('canguru-b','arquiteto','Canguru B · 7º–8º anos',30,100,['fracoes','porcentagem','divisibilidade','paridade','gavetas','equacao','potencias','angulos','cubos','contagem'],False),
 ('canguru-c','arquiteto','Canguru C · 9º ano',30,100,['fracoes','proporcao','divisibilidade','equacao','potencias','angulos','circulo','coordenadas','contagem','dados'],False),
 ('canguru-j','visionario','Canguru J · 1º–2º EM',30,100,['funcao','polinomio','recorrencia','combinatoria','gavetas','angulos','coordenadas','probabilidade','potencias','divisibilidade'],False),
 ('canguru-s','visionario','Canguru S · 3º EM',30,100,['espacial','analitica3d','trigonometria','combinatoria','condicional','funcao','polinomio','recorrencia','gavetas','divisibilidade'],False),
 ('obmep-1-fase-1','inventor','OBMEP 1 · 1ª fase',20,150,['fracoes','porcentagem','proporcao','divisibilidade','paridade','equacao','area','cubos','contagem','probabilidade'],False),
 ('obmep-2-fase-1','arquiteto','OBMEP 2 · 1ª fase',20,150,['equacao','potencias','divisibilidade','pitagoras','circulo','semelhanca','contagem','probabilidade','gavetas','dados'],False),
 ('obmep-3-fase-1','visionario','OBMEP 3 · 1ª fase',20,150,['funcao','polinomio','recorrencia','combinatoria','probabilidade','condicional','trigonometria','espacial','divisibilidade','gavetas'],False),
 ('obmep-1-fase-2','inventor','OBMEP 1 · 2ª fase',6,180,['fracoes','divisibilidade','area','contagem','gavetas','paridade'],True),
 ('obmep-2-fase-2','arquiteto','OBMEP 2 · 2ª fase',6,180,['equacao','pitagoras','semelhanca','caminhos','probabilidade','invariante'],True),
 ('obmep-3-fase-2','visionario','OBMEP 3 · 2ª fase',6,180,['funcao','polinomio','recorrencia','combinatoria','condicional','logica'],True),
]

def generate():
    rng=random.Random(4026);exams=[];practice=set();reserved=set()
    for b in ['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']:
        practice.update(q['prompt'] for q in json.loads((bibliotecas(b)/'banco-autoral.json').read_text(encoding='utf-8')))
    for ix,(key,band,t,count,minutes,topics,discursive) in enumerate(EXAMS):
        items=[];seen=set();steps=[]
        for i in range(count):
            topic=topics[i%len(topics)];v=70+ix*17+i
            lv=min(2,i//(count//3))
            if discursive:
                q=discursive_problem(key,i,topic)
            else:
                young=band in ['explorador','construtor']
                q=hard(topic,0,young) if lv==2 else problem(topic,lv,v)
                tries=0
                while q['kind']!='numeric' or q['prompt'] in practice or q['prompt'] in reserved or q['prompt'] in seen:
                    v+=1;tries+=1;q=hard(topic,tries,young) if lv==2 or tries>3 else problem(topic,lv,v)
                    if tries>1000:raise ValueError('Sem questão inédita para '+key+':'+topic)
                val=Fraction(q['answer']);deltas=[-2,-1,1,2,3,4];opts={val}
                for delta in deltas:
                    candidate=val+delta if val.denominator==1 else val+Fraction(delta,val.denominator+2)
                    if candidate>=0:opts.add(candidate)
                    if len(opts)==5:break
                if len(opts)<5:raise ValueError('Alternativas insuficientes')
                options=list(sorted(opts));rng.shuffle(options)
                q['choices']=[dict(id=chr(65+j),label=str(x)) for j,x in enumerate(options)];q['correctChoice']=chr(65+options.index(val))
            q.update(id='exam.mo.'+key+'.'+str(i+1),number=i+1,difficulty=DIFF[lv],usage='assessment',points=20 if discursive else [3,4,5][lv] if key.startswith('canguru') else 1)
            items.append(q);seen.add(q['prompt']);reserved.add(q['prompt'])
        e=dict(id=key,titulo=t,band=band,questoes=count,minutos=minutes,discursivo=discursive,items=items,nota='Simulado autoral de formato correspondente. Não é prova oficial nem instrumento com dificuldade ou nota de corte calibradas.',regra='Canguru: cada erro desconta 25% dos pontos da questão; branco vale zero; acrescentam-se 24 pontos (P/E) ou 30 (demais).' if key.startswith('canguru') else 'Cada questão objetiva vale um ponto.' if not discursive else 'Seis questões de até 20 pontos; a=4, b=6, c=10 na rubrica deste simulado. Métodos alternativos corretos são aceitos.')
        out=folder(band)/'simulados';dump(out/(key+'.privado.json'),e)
        acts=[]
        for q in items:
            act=entry(q,band,DIFF.index(q['difficulty']),q['id'],assessment=True)
            if not discursive:
                it=act['content']['variants'][0]['steps'][0]['workspace']['interaction'];it.update(kind='choice',config=dict(choices=[dict(id=c['id'].lower(),label=c['label']) for c in q['choices']]+[dict(id='blank',label='Deixar esta questão em branco')]),solution=dict(answerId=q['correctChoice'].lower(),feedbackByChoiceId={**{c['id'].lower():q['solution'] for c in q['choices']},'blank':'Questão deixada em branco: zero ponto. '+q['solution']},explanation=q['solution']))
            acts.append(act)
        # Uma prova é UMA tentativa com todas as questões. Separar cada questão
        # em uma atividade liberaria sua correção antes de encerrar a prova.
        exam_activity=deepcopy(acts[0]);exam_activity['key']='exam.mo.'+key
        content=exam_activity['content'];content['title']='Simulado · '+t;content['description']=e['nota']
        content['startingInstructions']=f'Tempo de referência: {minutes} minutos. Responda às questões nesta tentativa. Nas objetivas, você pode marcar Deixar esta questão em branco. A correção aparece somente depois de encerrar o simulado inteiro. O tempo é uma orientação de aplicação; não há encerramento automático pelo relógio.'
        content['professionalGuidance']+=[e['regra'],'A conclusão registra a entrega, não uma nota de aprovação. A pontuação ponderada Canguru deve ser calculada pela regra acima após encerrar; o player nativo não soma esses pesos automaticamente.']
        content['criteria']=[];steps=[]
        for i,act in enumerate(acts,1):
            criterion=deepcopy(act['content']['criteria'][0]);criterion['key']=f'questao-{i:02d}';criterion['statement']=f'Questão {i}: '+criterion['statement'];content['criteria'].append(criterion)
            step=deepcopy(act['content']['variants'][0]['steps'][0]);step.update(key=f'questao-{i:02d}',title=f'Questão {i}',criterionKeys=[criterion['key']]);steps.append(step)
        content['objectives'][0]['observableResult']='Registrar as respostas do simulado e revisar as relações matemáticas depois do encerramento.'
        content['objectives'][0]['criterionKeys']=[c['key'] for c in content['criteria']]
        content['learning'].update(sourceKey=exam_activity['key'],skillKeys=topics)
        classification=content['record']['pedagogicalClassifications'][0];classification['difficulty']['to']='advanced';classification['rationale']='Simulado autoral com itens de demandas variadas; classificação editorial sem calibração com alunos.'
        content['variants'][0].update(key='prova',title=t,estimatedMinutes=minutes,steps=steps)
        dump(out/'importacao'/(key+'.json'),dict(schemaVersion=1,kind='library',sourceNamespace=NS+'.avaliacoes',key='avaliacao-'+key,contentVersion=1,library=dict(slug='avaliacao-'+key,title='Avaliação reservada · '+t,description=e['nota'],curriculumFramework=None),activities=[exam_activity]))
        e['atividadeNativa']=exam_activity['key']
        exams.append({k:v for k,v in e.items() if k!='items'})
    dump(COMMON/'indice-simulados.json',exams)
    # Um mesmo nível pode servir a duas faixas. Referenciar não duplica o banco reservado.
    mappings={'faisca':[],'explorador':['mirim-1-fase-1','mirim-1-fase-2','canguru-p'],'construtor':['mirim-2-fase-1','mirim-2-fase-2','canguru-p','canguru-e'],'inventor':['canguru-e','canguru-b','obmep-1-fase-1','obmep-1-fase-2'],'arquiteto':['canguru-b','canguru-c','obmep-2-fase-1','obmep-2-fase-2'],'visionario':['canguru-j','canguru-s','obmep-3-fase-1','obmep-3-fase-2'],'realizador':[e['id'] for e in exams]}
    # O Realizador tem provas próprias (base, intermediária, questão aberta e olímpica), geradas por
    # `realizador/.../simulados/gerar-simulados-realizador.ts`: o percurso dele não sai daqui.
    mappings.pop('realizador',None)
    for band,keys in mappings.items():dump(folder(band)/'simulados/percursos.json',[e for e in exams if e['id'] in keys])
    print('Simulados autorais:',len(exams),'questões:',sum(e['questoes'] for e in exams))

if __name__=='__main__':generate()
