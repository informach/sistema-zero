"""Verificação independente de invariantes editoriais e amostra matemática por enumeração."""
import json,re,csv,math,itertools,hashlib,importlib.util
from fractions import Fraction
from collections import Counter
from pathlib import Path
from gerar_conteudo import ROOT,BASE,COMMON,BANDS,folder,bibliotecas,dump
from ilustracoes import question_figure
from cobertura_do_construtor import SEM_JOGO

def contas_refeitas(band):
    """Contas dos enunciados novos da faixa, refeitas por outro caminho (contas/README.md)."""
    path=Path(__file__).parent/'contas'/f'{band}.py'
    if not path.exists():return {}
    spec=importlib.util.spec_from_file_location(f'contas_{band}',path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module.REFERENCIAS

def oracle(q):
    s=q['prompt'];ns=[int(x) for x in re.findall(r'\d+',s)];t=q['topic'];basic=q['difficulty']=='basic'
    if t=='fracoes':return Fraction(ns[0],6) if basic else Fraction(ns[0],2)*Fraction(2,3)
    if t=='porcentagem':return Fraction(ns[1],4) if basic else Fraction(ns[0])*Fraction(120,100)*Fraction(75,100)
    if t=='perimetro':return sum([ns[0],ns[1],ns[0],ns[1]]) if basic else 6*ns[0]
    if t=='area':return len(list(itertools.product(range(ns[0]),range(ns[1])))) if basic else len(list(itertools.product(range(ns[0]),range(ns[1]))))-6
    if t=='cubos':return len(list(itertools.product(range(ns[0]),range(2),range(2)))) if basic else sum(ns[:3])
    if t=='mdc':
        if basic:return max(d for d in range(1,min(ns[:2])+1) if all(n%d==0 for n in ns[:2]))
        return next(n for n in range(1,ns[0]*ns[1]+1) if n%ns[0]==0 and n%ns[1]==0)
    if t=='contagem':return len(list(itertools.product(range(ns[0]),range(ns[1]))))-(0 if basic else 1)
    if t=='caminhos':
        if basic:return sum(ns[:2])
        x,y=ns[:2];return sum(path.count('U')==y for path in itertools.product('RU',repeat=x+y))
    if t=='probabilidade':
        a,b=ns[:2];tokens=list(range(a+b))
        outcomes=list(itertools.permutations(tokens,1 if basic else 2))
        return Fraction(sum(all(n<a for n in outcome) for outcome in outcomes),len(outcomes))
    if t=='condicional':return Fraction(sum(n==6 for n in [2,4,6]),3) if basic else Fraction(sum('H' in x for x in itertools.product('HT',repeat=2)),4)
    if t=='coordenadas':return ns[0]+3 if basic else Fraction(math.isqrt(ns[2]**2+ns[3]**2)) if len(ns)==4 else None
    if t=='potencias':return math.prod([2]*ns[1]) if basic else math.isqrt(ns[0])
    if t=='paridade':return ns[0]%2
    if t=='combinatoria':return len(list(itertools.combinations(range(ns[0]),2))) if basic else sum(sum(x)==ns[0] for x in itertools.product(range(ns[0]+1),repeat=3))
    if t=='repeticao-combinatoria':return len(set(itertools.permutations('AAB'))) if basic else sum(sum(x)==ns[0] for x in itertools.product(range(ns[0]+1),repeat=3))
    if t=='radicais':return math.isqrt(ns[0])
    if t=='trocas-posicionais':return ns[0]+ns[1] if basic else ns[0]-ns[1]
    if t=='multiplicar-decompor':return sum(ns[0] for _ in range(ns[1]))
    if t=='divisao-euclidiana':
        remainder=ns[0];quotient=0
        while remainder>=7:remainder-=7;quotient+=1
        return quotient if basic else remainder
    if t=='algoritmos':return ns[1]*2+ns[0] if basic else Fraction(ns[1]-ns[0],2)
    if t=='operacoes':return sum([ns[1]]*ns[0]) if basic else math.ceil(Fraction(ns[0],ns[1]))
    if t=='medidas-unidades':return ns[0]*100 if basic else ns[0]*1000-ns[1]
    if t=='poligonos':return ns[0]-2 if basic else (ns[0]-2)*180
    if t=='f-contar':return ns[0]
    if t=='f-operar':return ns[0]+ns[1] if basic else ns[0]-ns[1]+ns[2]
    if t=='f-padrao':return len(s.split('repetir ',1)[1].split('.',1)[0].split(','))
    if t=='f-forma':return len([(0,0),(1,0),(0,1)]) if basic else len([(0,0),(1,0),(1,1),(0,1)])
    if t=='f-caminho':return sum(ns) if basic else len(['direita']*3)-len(['esquerda'])
    if t=='f-medida':return ns[1]-ns[0] if basic else len(list(zip(range(0,6,2),range(1,6,2))))
    if t=='decimal':
        if basic:return int(''.join(str(n) for n in ns[:3]))
        return max(int(''.join(map(str,p))) for p in itertools.permutations(ns) if p[0])
    if t=='igualdade':return ns[1]-ns[0] if basic else Fraction(ns[1]-ns[0],2)
    if t=='ciclo':
        terms=[ns[0]]
        for _ in range(3):terms.append(terms[-1]+ns[1])
        return terms[-1]
    if t=='fila':return len(range(1,3)) if basic else len(range(ns[1]+1,ns[0]-ns[2]+1))
    if t=='relogio':return ns[1] if basic else (ns[2]*60+ns[3])-(ns[0]*60+ns[1])
    if t=='regua':return ns[1]-ns[0] if basic else ns[1]-ns[0]*100
    if t=='transformacoes':return 4 if basic else list(range(4))[ns[0]%4]
    if t=='dados':return sum(ns) if basic else sorted(ns)[len(ns)//2]
    if t=='calendario':return ns[0]%7 if basic else ns[0]*60+ns[1]+ns[2]-ns[3]*60
    if t=='extremos':
        if basic:return max(int(''.join(map(str,p))) for p in itertools.permutations(ns) if p[0])
        return min(2*(a+b) for a,b in itertools.product(range(1,ns[0]+1),repeat=2) if a*b==ns[0])
    if t=='gavetas':
        if basic:return next(k for k in range(1,ns[0]+1) if k*ns[1]>=ns[0])
        return next(n for n in range(1,4*ns[0]+1) if math.ceil(Fraction(n,ns[0]))>=4)
    if t=='proporcao':return Fraction(ns[1]*ns[2],ns[0]) if basic else Fraction(ns[1]*ns[2],100)
    if t=='conjuntos':
        if basic:return len(set(range(ns[0]))-set(range(ns[1])))
        return len(set(range(ns[0]))|set(range(ns[0]-ns[2],ns[0]-ns[2]+ns[1])))
    if t=='divisibilidade':
        if basic:return ns[0]%ns[1]
        residues={(3*n+1)%5 for n in range(102) if n%5==2};assert len(residues)==1
        return residues.pop()
    if t=='equacao':
        if basic:return next(x for x in range(ns[2]+1) if ns[0]*x+ns[1]==ns[2])
        return next(x for x,y in itertools.product(range(ns[0]+1),repeat=2) if x>=y and x+y==ns[0] and x-y==ns[1])
    if t=='angulos':return 180-sum(ns) if basic else sum(180 for _ in range(ns[0]-2))
    if t=='circulo':return ns[0]**2 if basic else Fraction(ns[0]**2*ns[1],360)
    if t=='quadrados-magicos':return next(n for n in range(ns[0]+1) if n+ns[1]+ns[2]==ns[0]) if basic else Fraction(sum(range(1,10)),3)
    if t=='espacial':return len(list(itertools.product(*(range(n) for n in ns)))) if basic else Fraction(ns[0]*ns[1],3)
    if t=='pitagoras':return math.isqrt(ns[0]**2+ns[1]**2) if basic else math.isqrt(ns[1]**2-ns[0]**2)
    if t=='semelhanca':return ns[0]*ns[1] if basic else ns[1]*ns[0]**2
    if t=='funcao':
        if basic:return ns[0]*ns[2]+ns[1]
        return next(x for x in range(ns[2]+1) if ns[0]*x+ns[1]==x+ns[2])
    if t=='polinomio':return 1-ns[0]+ns[1] if basic else 2**3+ns[0]*2+ns[1]
    if t=='sistemas':return next(x for x,y in itertools.product(range(ns[0]+1),repeat=2) if x+y==ns[0] and x-y==ns[1]) if basic else ns[0]-ns[1]
    if t=='recorrencia':
        if basic:return list(range(ns[0],ns[0]+30,3))[9]
        terms=[1,int(re.search(r'a2=(\d+)',s).group(1))]
        while len(terms)<5:terms.append(sum(terms[-2:]))
        return terms[-1]
    if t=='inducao':return sum(range(1,2*ns[0],2))
    if t=='trigonometria':return Fraction(ns[0],math.isqrt(ns[0]**2+ns[1]**2)) if basic else Fraction(ns[0]*ns[1],4)
    if t=='analitica3d':return math.isqrt(sum(n*n for n in ns)) if basic else Fraction(ns[-1],6)
    if t=='funcional':return sum(ns[0] for _ in range(ns[1])) if basic else sum(ns[1] for _ in range(ns[2]))
    return None

def exam_oracle(q):
    """Recalcula a questão reservada pelo enunciado, sem usar sua alternativa/gabarito."""
    s=q['prompt'];n=[int(x) for x in re.findall(r'\d+',s)]
    if s.startswith('Três caixas'):
        total,offset=n
        return next(2*x+offset for x in range(total) if x+2*x+2*x+offset==total)
    if s.startswith('Um sinal toca agora'):return sum(t%n[0]==0 and t%n[1]==0 for t in range(1,n[2]+1))
    if s.startswith('Uma coleção perde metade'):return (n[1]-n[0])*2
    if s.startswith('Uma coleção perde um quarto'):
        return next(x for x in range(1,12*n[0]+1) if Fraction(3*x,4)+n[0]==Fraction(5*x,6))
    if s.startswith('Uma montagem retangular'):return len(list(itertools.product(range(n[0]),range(n[1]))))-2
    if s.startswith('Uma construção tem duas camadas'):return 2*len(list(itertools.product(range(n[0]),range(n[1]))))-2
    if s.startswith('Um tabuleiro tem'):return sum(row>0 for row,col in itertools.product(range(n[0]),range(n[1])))
    if s.startswith('Um retângulo tem perímetro'):
        p,delta=n
        return next(w*h for w,h in itertools.product(range(1,p),repeat=2) if 2*(w+h)==p and w-h==delta)
    if 'pintado em todas as faces' in s:
        side=n[0]
        return sum(sum(c in (0,side-1) for c in point)==2 for point in itertools.product(range(side),repeat=3))
    if 'Uma cópia semelhante tem diagonal' in s:return Fraction(n[0]*n[1]*n[2]**2,n[0]**2+n[1]**2)
    if s.startswith('Num grupo de'):return n[1]+n[2]-(n[0]-4)
    if 'evitam o ponto (1,1)' in s:
        x,y=n[2:4];ways={}
        for i in range(x+1):
            for j in range(y+1):ways[i,j]=0 if (i,j)==(1,1) else 1 if (i,j)==(0,0) else ways.get((i-1,j),0)+ways.get((i,j-1),0)
        return ways[x,y]
    if s.startswith('Quantos inteiros positivos menores'):return sum(k%n[2]==n[1] and k%n[4]==n[3] for k in range(1,n[0]))
    if s.startswith('Uma urna contém'):return max(sum(pair) for pair in itertools.combinations(n[:3],2))+1
    if s.startswith('Para x real, qual é o menor valor de x²'):return Fraction(n[1])-Fraction(n[0],2)**2
    if 'a(n+1)=2a(n)+1' in s:
        target=int(re.search(r'valor de a(\d+)',s).group(1));value=2
        for _ in range(target-1):value=2*value+1
        return value
    if 'comissões de três' in s:return sum(not ({0,1}<=set(group)) for group in itertools.combinations(range(n[0]),3))
    if 'uma de cada tipo, em qualquer ordem' in s:
        a,b=n[:2];outcomes=list(itertools.permutations(range(a+b),2))
        return Fraction(sum((x<a)!=(y<a) for x,y in outcomes),len(outcomes))
    if s.startswith('Dois lados de um triângulo medem'):return Fraction(n[0]*n[1]*9,4)
    if s.startswith('Uma coleção começa'):
        total=n[0]
        for _ in range(n[3]):total=total-n[1]+n[2]
        return total
    if s.startswith('Um círculo tem raio'):return n[0]**2-n[1]**2
    return oracle(q)

def current_exams():
    catalog = json.loads((COMMON / 'producao/catalogo-staging.json').read_text(encoding='utf8'))
    libraries = {lib['slug']: lib for lib in catalog['libraries']}
    files, prompts, kinds = [], set(), Counter()
    questions = 0
    for track in catalog['tracks']:
        for item in track['items']:
            if item['kind'] != 'library':
                continue
            lib = libraries[item['slug']]
            if lib['kind'] != 'simulados':
                continue
            assert len(lib['files']) == 1, lib['slug']
            source = ROOT / lib['files'][0]
            private = source.parent.parent / (source.stem + '.privado.json')
            files.extend([private, source])
            exam = json.loads(private.read_text(encoding='utf8'))
            manifest = json.loads(source.read_text(encoding='utf8'))
            assert exam['band'] == track['ageBand'] and exam['questoes'] == len(exam['items']), private
            assert manifest['library']['slug'] == item['slug'], source
            activity, = manifest['activities']
            variant, = activity['content']['variants']
            steps = variant['steps']
            index = 0
            for number, question in enumerate(exam['items'], 1):
                key = (exam['band'], question['prompt'])
                assert key not in prompts and question['numero'] == number, (source, number)
                prompts.add(key)
                questions += 1
                for part in question.get('itens', [question]):
                    interaction = steps[index]['workspace']['interaction']
                    index += 1
                    location = (source.name, number, index)
                    solution = interaction['solution']
                    kind = interaction['kind']
                    kinds[kind] += 1
                    assert question['prompt'] in interaction['prompt'], location
                    if 'pergunta' in part:
                        assert part['pergunta'] in interaction['prompt'], location
                    if kind == 'choice':
                        assert solution['answerId'] == part['correctChoice'].lower(), location
                        choices = interaction['config']['choices']
                        correct, = [option for option in choices if option['id'] == solution['answerId']]
                        assert correct['label'] == part['answer'], location
                    elif kind == 'numeric':
                        assert Fraction(str(solution['value'])) == Fraction(str(part['answer']).replace(',', '.')), location
                    elif kind == 'justification':
                        assert solution['sampleResponse'] == part['sampleResponse'], location
                    else:
                        raise ValueError((location, kind))
            assert index == len(steps), source
    assert len(set(files)) == len(files) and files
    return dict(simulados=len(files)//2, questoes=questions, etapas=dict(kinds),
                arquivos=[dict(arquivo=p.relative_to(ROOT).as_posix(), sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in sorted(files)])


UNIDADES={'centímetros quadrados':'cm²','metros quadrados':'m²','cm²':'cm²','m²':'m²','cm³':'cm³','centímetros':'cm','milímetros':'mm','micrômetros':'µm','metros':'m','quilômetros':'km','mililitros':'mL','litros':'L','gramas':'g','quilos':'kg','toneladas':'t','minutos':'min','segundos':'s','horas':'h','dias':'dias','anos':'anos','graus':'graus °','reais':'reais R$','por cento':'%','kWh':'kWh','cm':'cm','m':'m'}

def unidades_trocadas(band):
    """A unidade ao lado do campo é a que a pergunta pede: "quantos litros" não pode mostrar cm."""
    def itens(o):
        if isinstance(o,dict):
            if o.get('kind')=='numeric' and isinstance(o.get('config'),dict) and 'prompt' in o:yield o
            for v in o.values():yield from itens(v)
        elif isinstance(o,list):
            for v in o:yield from itens(v)
    for path in sorted((bibliotecas(band)/'importacao').glob('*.json')):
        for q in itens(json.loads(path.read_text(encoding='utf8'))):
            unidade=(q['config'].get('unit') or {}).get('symbol')
            pedida=re.findall(r'quant[oa]s ([^?.,;]+)',q['prompt'],re.I)
            if not unidade or not pedida:continue
            nome=next((n for n in UNIDADES if re.match(re.escape(n)+r'(?!\w)',pedida[-1])),None)
            if not nome or unidade not in UNIDADES[nome].split():
                yield dict(faixa=band,arquivo=path.name,error='Unidade diferente da pedida na pergunta.',unidade=unidade,prompt=q['prompt'])

def main():
    errors=[];mathchecks=Counter();notchecked=Counter();closed=0;open_=0;choice_=0;allpractice=set();identities=set();counts=[];visualchecks=Counter()
    for band in BANDS:
        bank=json.loads((bibliotecas(band)/'banco-autoral.json').read_text(encoding='utf8'))
        contas=contas_refeitas(band);usadas=set()
        for q in bank:
            if band=='faisca' and q['topic']=='f-contar' and q['difficulty']=='basic':
                fig=question_figure(q,solution=True)
                circles=[e for e in fig['elements'] if e['shape']=='circle']
                assert len(circles)==int(q['value'])
                assert len({e['center'][1] for e in circles})==1,('A resolução precisa ter uma fila única.',q['id'])
                assert len({e['center'][0] for e in circles})==len(circles)
                initial=[e for e in question_figure(q)['elements'] if e['shape']=='circle']
                assert len(initial)==len(circles) and len({e['center'][1] for e in initial})>1
                assert all(b['center'][0]-a['center'][0]>a['radius']+b['radius'] for a,b in zip(circles,circles[1:]))
                visualchecks['espalhadas-para-fila-unica']+=1
            if band=='faisca' and q['topic']=='f-operar' and q['kind']=='numeric':
                circles=[e for e in question_figure(q,solution=True)['elements'] if e['shape']=='circle']
                assert len(circles)==int(q['value']) and len({e['center'][1] for e in circles})==1
                visualchecks['colecao-final-conserva-resultado']+=1
            if band=='faisca' and q['topic']=='f-padrao' and 'Crie' not in q['prompt']:
                prompt_figure=question_figure(q)
                symbols=[e for e in question_figure(q,solution=True)['elements'] if e['shape']=='circle' and e['color']!='paper']
                block=['amber','blue','blue'] if 'sol, lua, lua' in q['prompt'] else ['amber','blue']
                assert len({e['center'][1] for e in symbols})==1
                assert [e['color'] for e in symbols]==[block[i%len(block)] for i in range(len(symbols))]
                requested=re.search(r'posição (\d+)',q['prompt'])
                if requested:
                    public_symbols=[e for e in prompt_figure['elements'] if e['shape']=='circle' and e['color']!='paper']
                    x=65+(int(requested.group(1))-1)*82
                    assert not any(e['center'][0]==x for e in public_symbols),'A figura não pode revelar a posição pedida.'
                    assert any(e['shape']=='text' and e['text']=='?' for e in prompt_figure['elements'])
                visualchecks['sequencia-preserva-bloco-e-linha']+=1
            assert q['id'] not in identities,q['id'];identities.add(q['id']);allpractice.add(q['prompt'])
            if q['kind']=='numeric':
                closed+=1
                if q['prompt'] in contas:ref=contas[q['prompt']]();usadas.add(q['prompt'])
                else:
                    try:ref=oracle(q)
                    except (IndexError,StopIteration,ValueError,ZeroDivisionError,AttributeError):
                        errors.append(dict(id=q['id'],error='Enunciado novo sem conta refeita em contas/.',prompt=q['prompt']));continue
                if ref is not None:
                    mathchecks[q['topic']]+=1
                    if not math.isclose(float(ref),q['value'],rel_tol=1e-10,abs_tol=1e-10):errors.append(dict(id=q['id'],expected=str(ref),actual=q['value'],prompt=q['prompt']))
                else:notchecked[q['topic']]+=1
            elif q['kind']=='choice':
                choice_+=1;labels=[c['label'] if isinstance(c,dict) else c for c in q['choices']]
                if labels.count(q['answer'])!=1 or len(set(labels))!=len(labels) or not q['solution'].strip():errors.append(dict(id=q['id'],error='Alternativas sem uma única resposta certa.'))
            else:
                open_+=1
                if not q.get('rubric') or not q['solution'].strip():errors.append(dict(id=q['id'],error='Sem rubrica ou referência.'))
        for sobra in sorted(set(contas)-usadas):errors.append(dict(faixa=band,error='Conta refeita sem questão no banco.',prompt=sobra))
        errors+=unidades_trocadas(band)
        counts.append(dict(faixa=band,questoesNovas=len(bank)))
        comp=json.loads((bibliotecas(band)/'composicao.json').read_text(encoding='utf8'))
        for lib in comp:
            ids=[(x['namespace'],x['key']) for x in lib['atividades']]
            assert len(ids)==len(set(ids)),lib['id']
    exams=0;examquestions=0;choicechecks=0;exam_mathchecks=0;exam_prompts=set()
    # O oráculo numérico é específico do acervo inicial. Os gabaritos atuais têm
    # outros formatos, incluindo questões abertas e itens com resposta numérica.
    active = current_exams()
    originals = []
    for band in BANDS:
        for p in (folder(band)/'simulados').glob('*.privado.json'):
            exam=json.loads(p.read_text(encoding='utf8'))
            if 'versao' in exam:
                continue
            originals.append(p)
            exams+=1;examquestions+=len(exam['items'])
            assert exam['questoes']==len(exam['items'])
            for q in exam['items']:
                assert q['prompt'] not in exam_prompts,('Enunciado repetido entre simulados.',q['id'])
                exam_prompts.add(q['prompt'])
                if not exam['discursivo']:
                    assert q['prompt'] not in allpractice,q['id']
                    reference=exam_oracle(q)
                    assert reference is not None,('Sem conferência matemática do simulado.',q['id'])
                    if Fraction(reference)!=Fraction(q['answer']):errors.append(dict(id=q['id'],expected=str(reference),actual=q['answer']))
                    exam_mathchecks+=1
                    vals=[Fraction(c['label']) for c in q['choices']];correct=next(c for c in q['choices'] if c['id']==q['correctChoice'])
                    assert len(vals)==5 and len(set(vals))==5,q['id']
                    assert Fraction(correct['label'])==Fraction(q['answer']),q['id'];choicechecks+=1
            if exam['id'].startswith('canguru'):
                assert sum(q['points'] for q in exam['items'])== (96 if exam['questoes']==24 else 120)
    matrix=list(csv.DictReader((COMMON/'matriz-de-cobertura.csv').open(encoding='utf-8-sig'),delimiter=';'))
    gaps=[dict(faixa=r['faixa'],aula=r['id'],nivel=k) for r in matrix for k in ['basicas','intermediarias','avancadas'] if int(r[k])==0]
    # As duas do Construtor são conhecidas: a aula tem jogo nos outros dois níveis (`cobertura_do_construtor.py`).
    known={('construtor',r['id'],k) for r in matrix for k in ['basicas','intermediarias','avancadas'] if r['faixa']=='construtor' and (int(r['aula']),k) in SEM_JOGO}
    result=dict(questoesDePratica=len(identities),fechadas=closed,deEscolha=choice_,abertas=open_,verificadasPorReferenciaIndependente=sum(mathchecks.values()),porFamilia=mathchecks,fechadasSemRecalculoIndependente=notchecked,simulados=exams,questoesDeSimulado=examquestions,alternativasVerificadas=choicechecks,lacunasDaMatriz=gaps,errors=errors,contagens=counts,limite='A referência independente cobre as famílias listadas. As demais referências passaram pela leitura editorial da fonte; não declarar resolução independente de cada variante. Rubricas abertas exigem revisão humana; não houve ensaio com alunos.')
    result['verificacoesDaFuncaoVisual']=dict(visualchecks)
    result['questoesDeSimuladoRecalculadas']=exam_mathchecks
    result['enunciadosReservadosUnicos']=len(exam_prompts)
    inputs=sorted([p for band in BANDS for p in [bibliotecas(band)/'banco-autoral.json']]+originals)
    result['arquivosVerificados']=[dict(arquivo=p.relative_to(ROOT).as_posix(),sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in inputs]
    result['conferenciaDosPercursos'] = active
    result['limite'] += ' O recálculo dos simulados se refere ao acervo inicial. Nos percursos vigentes, verificamos a correspondência de enunciados e gabaritos entre a fonte editorial e a atividade, sem recálculo independente.'
    dump(COMMON/'pesquisa/verificacao-editorial.json',result)
    print(json.dumps({k:v for k,v in result.items() if k not in ['porFamilia','fechadasSemRecalculoIndependente','contagens','limite','arquivosVerificados','conferenciaDosPercursos']},ensure_ascii=True))
    if errors or any((g['faixa'],g['aula'],g['nivel']) not in known for g in gaps):raise SystemExit(1)

if __name__=='__main__':main()
