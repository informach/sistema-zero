from pathlib import Path
from decimal import Decimal,ROUND_CEILING
from collections import Counter
from urllib.parse import urlsplit,unquote
import re,json,hashlib,zipfile,sys
from docx import Document
from projeto import BASE
sys.stdout.reconfigure(encoding='utf-8')
checks=[];errors=[]
def ck(name,condition,detail=None):
    checks.append(dict(name=name,passed=bool(condition),detail=detail))
    if not condition:errors.append(name)
D=Decimal
def decimals(text):return [D(x.replace(',','.')) for x in re.findall(r'-?\d+(?:[.,]\d+)?',text)]
def currency(text):return D(re.search(r'R\$\s*([\d.]+,\d{2})',text)[1].replace('.','').replace(',','.'))
courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))+json.loads((BASE/'autoria/cursos-realizador-papeis.json').read_text(encoding='utf-8'))
ck('Nove cursos',len(courses)==9)
allparts={a['key']:a for c in courses for l in c['lessons'] for a in l['parts']};keys=[]
for c in courses:
    ck('Entrega em vídeo '+c['profile'],c['format']=='video-gravado-teorico' and c['learnerTextLessons'] is False)
    for l in c['lessons']:
        path=BASE/'cursos'/c['profile'];voice=(path/f'{l["key"]}.elevenlabs.txt').read_text(encoding='utf-8');script=(path/f'{l["key"]}.roteiro.md').read_text(encoding='utf-8')
        ck('Fala integral sincronizada '+l['key'],voice=='\n\n[long pause]\n\n'.join(a['audioScript'] for a in l['parts']))
        ck('Fala sem direção visual '+l['key'],not any(x in voice for x in ['Na tela:','[na edição:','```']))
        for a in l['parts']:
            keys.append(a['key']);anchors=re.findall(r'No "([^"]+)"',a['screenDirection'])
            ck('Âncoras literais '+a['key'],len(anchors)>=2 and all(x in a['script'] for x in anchors))
            ck('Objetivo e ensino '+a['key'],len(a['script'].split())>=65 and bool(a['objective']) and a['key'] in script)
ck('198 partes únicas',len(keys)==198 and len(set(keys))==198)
ck('99 aulas originais',sum(len(c['lessons']) for c in courses)==99)
for c in courses[-2:]:ck('Módulo financeiro comum obrigatório '+c['profile'],c['foundationModule']['required'] and len(c['foundationModule']['lessonKeys'])==14)
coreAdult=courses[6];ck('Realizador de 18 a 24',coreAdult['ages'].startswith('18 a 24'))
route=json.loads((BASE/'avaliacoes/encaminhamento-realizador.json').read_text(encoding='utf-8'));ck('Adulto sem seleção de série',route['requiresSchoolYearSelection'] is False)
written=0;numeric=0;activitykeys=[];allqkeys=[];promptset=set();libs=[]
for path in (BASE/'treinamento').glob('*/*.json'):
    if path.stem not in ['basico','intermediario','avancado']:continue
    lib=json.loads(path.read_text(encoding='utf-8'));libs.append(lib)
    ck('Três níveis e faixa '+lib['key'],lib['difficultyWithinBand'] in ['basico','intermediario','avancado'] and lib['ageBand']==path.parent.name)
    ck('Experiências vinculadas '+lib['key'],len(lib.get('experiences',[]))==(4 if lib['ageBand']=='faisca' else 6))
    for a in lib['activities']:
        ck('Situações diferentes no par '+a['key'],len({q['prompt'] for q in a['questions']})==len(a['questions']))
        activitykeys.append(a['key']);ck('Pré-requisito ensinado '+a['key'],a['prerequisiteVideoPart'] in allparts)
        for q in a['questions']:
            written+=1;allqkeys.append(q['key']);promptset.add(q['prompt']);ck('Resposta e explicação '+q['key'],q.get('correctAnswer') is not None and bool(q.get('explanation')))
            ck('Instrução de voz sincronizada '+q['key'],q['promptAudioText']==q['prompt'] and 'instruction' in q['zappyVoiceKeys'])
            if q['responseType']=='choice':ck('Alternativas inequívocas '+q['key'],len(q['options'])==len(set(q['options'])) and q['options'].count(q['correctAnswer'])==1)
            if q['responseType']=='justification':ck('Rubrica explícita '+q['key'],len(q['rubric'])>=2)
            if q['responseType']=='numeric':
                numeric+=1;f=q['family'];s=q['prompt'];ns=decimals(s);expected=None
                if f=='saldo-movimentos':expected=ns[0]-ns[1]+ns[2]
                elif f=='preco-custo-completo':expected=ns[2]-(ns[0]+ns[1])
                elif f=='meta-prazo-aporte':expected=((ns[0]-ns[1])/ns[2]).to_integral_value(rounding=ROUND_CEILING)
                elif f=='metade-outro-total':expected=ns[0]/2
                elif f=='mudancas-sucessivas':
                    capital=currency(s);r=D(re.search(r'aumenta\s*(\d+)%',s)[1])/100;expected=capital*(1+r)*(1-r)
                elif f.startswith('calculo-'):
                    capital=currency(s);r=D(re.search(r'taxa de\s*(\d+)%',s)[1])/100;n=int(re.search(r',\s*(\d+)\s*períodos',s)[1]);expected=capital*(1+r*n) if f.endswith('simples') else capital*(1+r)**n
                elif f.startswith('inverso-'):
                    future=currency(s);n=int(re.search(r'após\s*(\d+)\s*períodos',s)[1]);r=D(re.search(r'de\s*(\d+)%',s)[1])/100;expected=future/(1+r*n) if f.endswith('simples') else future/(1+r)**n
                elif f=='credito-total':expected=ns[1]*ns[2]-ns[0]
                elif f=='retorno-real-fatores':expected=((1+ns[0]/100)/(1+ns[1]/100)-1)*100
                elif f=='cdi-modelo-periodo':expected=ns[0]*ns[1]/100
                elif f=='acao-retorno-total':expected=ns[1]+ns[2]-ns[0]
                elif f=='valor-presente':expected=currency(s)/(D('1.1')**2)
                elif f=='poupanca-adicional-modelo':
                    data=q['calculationData'];expected=D(str(data['referencePercent']))*D(str(data['sharePercent']))/100
                elif f=='fgc-teto-modelo':
                    data=q['calculationData'];expected=min(D(str(data['first']))+D(str(data['second'])),D(str(data['limit'])))
                ck('Família numérica conferida '+q['key'],expected is not None)
                if expected is not None:ck('Aritmética independente '+q['key'],abs(D(str(q['correctAnswer']))-expected.quantize(D('.01')))<=D('.005'),dict(expected=str(expected),actual=q['correctAnswer']))
ck('21 bibliotecas escritas',len(libs)==21);ck('1524 passos escritos',written==1524);ck('Identidades de questão únicas',len(allqkeys)==len(set(allqkeys)))
for c in courses[:7]:
    topics={a['topic'] for l in c['lessons'] for a in l['parts']}
    for tier in ['basico','intermediario','avancado']:
        lib=next(x for x in libs if x['ageBand']==c['profile'] and x['difficultyWithinBand']==tier)
        ck('Cobertura de todos os tópicos '+c['profile']+' '+tier,topics<={a['concept'] for a in lib['activities']})
sets=json.loads((BASE/'avaliacoes/catalogo-reservado.json').read_text(encoding='utf-8'));ck('Cinco simulados',len(sets)==5)
for d in sets:
    qs=d['questions'];n=len(qs);ck('Distribuição de macrotemas '+d['ageBand'],Counter(q['macro'] for q in qs)==({'MA01':8,'MA02':5,'MA03':2} if n==15 else {'MA01':10,'MA02':8,'MA03':2}))
    ck('Tempo e pontuação '+d['ageBand'],d['durationMinutes']==(90 if n==15 else 100) and d['maximumPoints']==(54 if n==15 else 74))
    for q in qs:
        ck('Cinco escolhas e gabarito '+q['key'],len(q['options'])==5 and len(set(q['options']))==5 and q['options'].count(q['correctAnswer'])==1)
        ck('Reserva separada '+q['key'],q['reservedForAssessment'] and q['key'] not in allqkeys and q['prompt'] not in promptset)
ck('165 questões oficiais mapeadas',len(json.loads((BASE/'pesquisa/mapa-questoes.json').read_text(encoding='utf-8')))==165)
experiences=json.loads((BASE/'experiencias/atividades-experimentais.json').read_text(encoding='utf-8'));ck('120 atividades e 240 casos',len(experiences)==120 and sum(len(x['cases']) for x in experiences)==240)
for x in experiences:
    ck('Experiência com base ensinada '+x['key'],x['prerequisiteVideoPart'] in allparts)
    ck('Experiência identificada como prévia '+x['key'],x['nativePlatformImported'] is False)
    for c in x['cases']:ck('Transferência adequada '+x['key']+c['id'],len(c['exam']['options'])==(3 if x['ageBand']=='faisca' else 5) and len(c['exam']['options'])==len(set(c['exam']['options'])))
for path in (BASE/'apostilas').glob('*-conteudo.json'):
    band=path.stem.removesuffix('-conteudo');rows=json.loads(path.read_text(encoding='utf-8'))
    for r in rows:
        words=len((r['summary']+' '+r['example']+' '+r['takeaway']).split())
        ck('Densidade textual '+r['part']['key'],words<=r['wordBudget'],dict(words=words,budget=r['wordBudget']))
    ck('Fonte de imagens por parte '+band,'cena-didatica' in (BASE/'apostilas'/f'{band}.html').read_text(encoding='utf-8'))
word_files=list((BASE/'documentos').glob('Apostila-*.docx'))
ck('Nove apostilas Word',len(word_files)==9)
for f in word_files:
    doc=Document(f);ck('Word com ilustrações '+f.name,len(doc.inline_shapes)>=10)
    with zipfile.ZipFile(f) as z:ck('Fontes incorporadas '+f.name,len([n for n in z.namelist() if n.startswith('word/fonts/')])==4)
report=dict(metrics=dict(courses=len(courses),uniqueLessons=sum(len(c['lessons']) for c in courses),uniqueParts=len(keys),writtenPracticeSteps=written,numericItemsIndependentlyChecked=numeric,experimentalActivities=len(experiences),experimentalCases=240,checks=len(checks),errors=errors),checks=checks,limits=['Não valida aprendizagem ou dificuldade com estudantes.','Não demonstra publicação ou importação nativa.','Vídeos, vozes ElevenLabs e escuta ainda não produzidos.'])
(BASE/'autoria/verificacao-final.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report['metrics'],ensure_ascii=False,indent=2))
if errors:raise SystemExit(1)
