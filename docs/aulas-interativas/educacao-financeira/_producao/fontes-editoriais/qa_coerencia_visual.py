"""Cruza os dados falados com as quantidades realmente desenhadas, além da geometria."""
import json
import xml.etree.ElementTree as ET
from projeto import BASE,TARGETS
from cenas_didaticas import scene,captions
from nativo import figure,givens

SVG='{http://www.w3.org/2000/svg}'
checks=[]
def check(name,condition):
    checks.append(dict(name=name,passed=bool(condition)))
    if not condition:raise AssertionError(name)
def count(root,role):
    return sum(len(list(g.iter(SVG+'ellipse'))) for g in root.iter(SVG+'g') if g.attrib.get('data-count-role')==role)
def parts(band):
    course=json.loads((TARGETS[band]/'roteiros/curso.json').read_text(encoding='utf-8'))
    return {p['topic']:p for l in course['lessons'] for p in l['parts']}
for band in ['explorador','construtor']:
    source=parts(band)
    cases=[('pagamentos',{'initial':10,'spent':4,'remaining':6},['dez reais','quatro por pix','passa para seis']),('orcamento',{'initial':8,'spent':5,'remaining':3},['oito','três para um item','duas para outro']),('precos',{'price-a':4,'price-b':3},['suco custa quatro','custa três']),('poupar',{'initial':3,'addition':2},['três fichas','acrescenta duas','tem cinco'])]
    for topic,expected,anchors in cases:
        root=ET.fromstring(scene(topic,band));spoken=source[topic]['script'].casefold()
        check(band+'/'+topic+'/fonte-falada',all(a in spoken for a in anchors))
        for role,value in expected.items():check(band+'/'+topic+'/'+role,count(root,role)==value)
        if topic=='precos':check(band+'/mesmo-suco-em-duas-lojas',sum(g.attrib.get('data-object')=='suco' for g in root.iter(SVG+'g'))==2)
        if topic=='poupar':check(band+'/aporte-gera-cinco','3 + 2 = 5' in ''.join(root.itertext()))
    root=ET.fromstring(scene('necessidades',band))
    check(band+'/necessidade-na-chuva','chuva' in source['necessidades']['script'] and any(g.attrib.get('data-object')=='protecao-chuva' for g in root.iter(SVG+'g')))
    root=ET.fromstring(scene('descontos',band));selected=[g for g in root.iter(SVG+'g') if g.attrib.get('data-portion')=='selected'];remaining=[g for g in root.iter(SVG+'g') if g.attrib.get('data-portion')=='remaining']
    check(band+'/metade-do-preco-de-dez','dez fichas' in source['descontos']['script'] and len(selected)==5 and len(remaining)==5)
    root=ET.fromstring(scene('inflacao',band));spoken=source['inflacao']['script']
    check(band+'/poder-de-compra-fonte',all(a in spoken for a in ['dez fichas','cinco itens','duas fichas','compram dois']))
    for state,value in [('Antes',5),('Depois',2)]:check(band+'/poder-de-compra/'+state,sum(g.attrib.get('data-item-unit')=='true' and g.attrib.get('data-state')==state for g in root.iter(SVG+'g'))==value)
    model=captions('dinheiro',dict(slug=band),source['dinheiro'])
    check(band+'/troca-exemplo-identificado','Neste desenho' in model['main'] and all(str(n) in model['main'] for n in [5,3,2]))
root=ET.fromstring(scene('juros-compostos','explorador'))
for row,values in enumerate([[2,4,6],[2,4,8]]):
    for col,value in enumerate(values):check(f'explorador/crescimento/{row}/{col}',count(root,f'growth-{row}-{col}')==value)
check('explorador/crescimento-sem-porcentagem','%' not in ''.join(root.itertext()))
spoken=parts('explorador')['juros-compostos']['script'].casefold()
check('explorador/crescimento-fala-concreta',all(t in spoken for t in ['duas fichas','chegamos a seis','quatro dobram para oito','aporte']) and 'centavos' not in spoken)
for band in ['inventor','arquiteto','visionario','realizador']:
    source=parts(band);root=ET.fromstring(scene('descontos',band));groups=list(root.iter(SVG+'g'))
    selected=sum(g.attrib.get('data-portion')=='selected' for g in groups);remaining=sum(g.attrib.get('data-portion')=='remaining' for g in groups)
    check(band+'/desconto-vinte-por-cento','vinte por cento' in source['descontos']['script'] and selected/(selected+remaining)==.2)
    check(band+'/preco-final-oitenta','final: 80' in ''.join(root.itertext()))

experiences=json.loads((BASE/'experiencias/atividades-experimentais.json').read_text(encoding='utf-8'))
for item in [x for x in experiences if x['ageBand']=='explorador' and x['family']=='juros']:
    for index,case in enumerate(item['cases']):
        check(item['key']+'/caso-'+str(index+1)+'/grupos-contaveis',case['principal']==2+index and case['rate']==100 and case['periods']==2)
        check(item['key']+'/caso-'+str(index+1)+'/pergunta-concreta',any(w in case['exam']['prompt'] for w in ['grupo','combinados']) and 'capital' not in case['exam']['prompt'] and '%' not in case['exam']['prompt'])
        visual=figure('juros',givens(item,case),case|dict(concreteGroups=True))
        check(item['key']+'/caso-'+str(index+1)+'/figura-nativa-cor-e-contagem',sum(e['shape']=='circle' and e['color']=='blue' for e in visual['elements'])==6*case['principal'] and sum(e['shape']=='circle' and e['color']=='teal' for e in visual['elements'])==7*case['principal'] and {'Azul','Verde'}<={e['text'] for e in visual['elements'] if e['shape']=='text'})
check('explorador/experiencia-crescimento/demandas-distintas-por-dificuldade',len({x['cases'][0]['exam']['prompt'] for x in experiences if x['ageBand']=='explorador' and x['family']=='juros'})==3)
target=BASE/'autoria/qa-coerencia-visual.json';target.write_text(json.dumps(dict(checks=len(checks),errors=[],details=checks),ensure_ascii=False,indent=2),encoding='utf-8')
print(len(checks),'conferências de correspondência entre fala, figura, objeto, quantidade e regra; zero erro.')
