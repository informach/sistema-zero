from pathlib import Path
import sys,json,re,zipfile,hashlib,collections
from decimal import Decimal
from docx import Document
# Importar o gerador recompila a entrega a partir da fonte editorial.
from gerar_entrega import BASE,DOCS,PROFILES,all_courses,write_md_html,md_docx
sys.stdout.reconfigure(encoding='utf-8')

index='''# Preparatório OLITEF • Sistema Zero

Sete cursos teóricos por perfil pedagógico, com falas completas para gravação e proposta de trilhas.

## Comece por aqui

- [Projeto pedagógico e organização das trilhas](00-Projeto-pedagogico.html).
- [Estudo das fontes e limites da evidência](01-Estudo-das-fontes.html).
- [Matriz de conteúdos por faixa](02-Matriz-de-conteudos.html).
- [Integração com as bibliotecas e lacunas a criar](03-Bibliotecas-e-trilhas.html).
- [Mapa de165 questões oficiais](04-Mapa-das-questoes-oficiais.html).

## Os sete cursos

| Faixa | Curso | Aulas | Ler | Editar |
|---|---|---:|---|---|
'''
for i,(p,c) in enumerate(zip(PROFILES,all_courses),1):
    index+=f"| {p['name']} • {p['ages']} | {p['title']} | {len(c['lessons'])} | [Curso](cursos/{p['slug']}/curso.html) | [Word](documentos/{i:02d}-Curso-{p['name']}.docx) |\n"
index+='''
Cada pasta de curso contém: explicação integral em Markdown e HTML; roteiro de produção por aula; TXT só com as falas para ElevenLabs; mapa dos clipes para edição; fonte estruturada em JSON. Os Word contêm o material integral de consulta. O curso é o primeiro item de cada trilha; depois vêm as três bibliotecas e a avaliação final apropriada.

## Como interpretar a entrega

As faixas vêm do guia fornecido. O encaminhamento à prova depende da matrícula escolar: Anos Iniciais, N1, N2 ou N3. Faísca tem iniciação anterior à elegibilidade usual; Realizador inclui formação adulta e encaminhamento de EJA a confirmar com a escola.

Os Anos Iniciais foram incluídos com seus três macrotemas e regras confirmados. A adaptação dos microtemas é proposta pedagógica, porque não foi localizado um caderno público específico de2027 para esse novo nível no acervo consultado. O relatório de fontes documenta esse limite.

Os21 arquivos de planejamento de bibliotecas são uma proposta de reorganização com referências reais e lacunas identificadas. Não são21 bibliotecas de atividades novas prontas. As experiências dentro dos cursos têm especificação e alternativa com objetos ou imagens; ainda não foram implementadas na plataforma.

Gravação, geração e escuta de áudio, ensaio com estudantes e publicação são etapas posteriores. Não houve alteração no aplicativo, nos bancos ou nas trilhas publicadas.

## Arquivos para produção

- `cursos/{faixa}/*.roteiro.md`: fala de cada parte, objetivo, direção visual, referência e prática curta quando recomendada.
- `cursos/{faixa}/*.elevenlabs.txt`: somente fala e direção de áudio, com pausa entre partes.
- `cursos/{faixa}/*.edicao.json`: ordem dos clipes; nenhuma intervenção de personagem foi introduzida.
- `planejamento-bibliotecas/*.json`: proposta de destinos por faixa/dificuldade, sem soluções de questões.
- `pesquisa/inventario.json`: fontes oficiais, páginas e hashes.
- `autoria/`: fonte editorial e geradores locais, para revisar sem perder coerência entre versões.

Os arquivos editoriais de produção são destinados à equipe. O material do aluno é o curso e seu documento de consulta. Gabaritos e fontes de avaliação não devem ser publicados como prática aberta antes da tentativa de simulado.
'''
write_md_html(BASE/'README.md',index)
html_index=(BASE/'README.html').read_text(encoding='utf-8')
(BASE/'COMECE-AQUI.html').write_text(html_index,encoding='utf-8')
for stem,num in [('00-Projeto-pedagogico',0),('01-Estudo-das-fontes',8),('02-Matriz-de-conteudos',9),('03-Bibliotecas-e-trilhas',10),('04-Mapa-das-questoes-oficiais',11)]:
    path=BASE/f'{stem}.md';txt=path.read_text(encoding='utf-8')
    write_md_html(path,txt)
    md_docx(txt,DOCS/f'{num:02d}-{stem[3:]}.docx')

checks=[];errors=[]
def check(label,condition,detail=''):
    checks.append(dict(check=label,passed=bool(condition),detail=detail))
    if not condition:errors.append(label)

check('Sete perfis completos',len(all_courses)==7)
keys=[];lessons=0;parts=0;experiences=0
for p,c in zip(PROFILES,all_courses):
    lessons+=len(c['lessons']);topicset=set()
    for l in c['lessons']:
        rp=BASE/'cursos'/p['slug']/f"{l['key']}.roteiro.md";vp=rp.with_name(f"{l['key']}.elevenlabs.txt")
        voice=vp.read_text(encoding='utf-8');prod=rp.read_text(encoding='utf-8')
        expected='\n\n[long pause]\n\n'.join(a['audioScript'] for a in l['parts'])
        check('Fala sincronizada '+l['key'],voice==expected)
        check('TXT sem instrução visual '+l['key'],not any(x in voice for x in ['Na tela:','**Clipe:**','```','<break','[na edição:']))
        for a in l['parts']:
            parts+=1;keys.append(a['key']);topicset.add(a['topic'])
            check('Parte com objetivo e explicação '+a['key'],bool(a['objective']) and len(a['script'].split())>=70)
            check('Clipes presentes no roteiro '+a['key'],a['key'] in prod)
            anchors=re.findall(r'No "([^"]+)"',a['screenDirection'])
            check('Âncoras literais '+a['key'],len(anchors)==2 and all(x in a['script'] for x in anchors))
            if a['optionalActivity']:experiences+=1
    if p['slug']!='faisca':
        check('Três macrotemas '+p['slug'],{'renda-fixa','acoes','orcamento'}<=topicset)
        check('Conteúdos oficiais essenciais '+p['slug'],{'pagamentos','selic','pib','titulos-publicos','garantias','bolsa','juros-compostos'}<=topicset)
check('Identificadores únicos',len(keys)==len(set(keys)))
plans=list((BASE/'planejamento-bibliotecas').glob('olitef-*.json'))
check('21 recortes de bibliotecas',len(plans)==21)
for f in plans:
    d=json.loads(f.read_text(encoding='utf-8'))
    check('Rótulo editorial '+f.stem,d['state']=='proposta-editorial-sem-publicacao')
    for a in d['existingActivityReferences']:
        check('Faixa e dificuldade explícitas '+a['key'],a['band']==d['ageBand'] and a['from']==a['to']==d['difficultyWithinBand'])
check('165 referências oficiais',len(json.loads((BASE/'pesquisa/mapa-questoes.json').read_text(encoding='utf-8')))==165)

# Conferência independente de resultados numéricos usados no texto.
D=Decimal
arithmetic={
'aporte semanal corrigido':D(1)*52*8==416,
'juros simples':D(200)*(1+D('.05')*3)==230,
'juros compostos':D(100)*(1+D('.1'))**2==121,
'retorno bruto ação':D(48)+4-50==2,
'percentuais sucessivos':D(100)*D('1.1')*D('.9')==99,
'fator híbrido':D('1.04')*D('1.05')-1==D('.092'),
'caminho inverso juros':D(242)/D('1.1')**2==200,
'caminho inverso desconto':D(80)/D('.8')==100,
'comparação CDI simplificada':D('1.05')*D('9.75')==D('10.2375'),
'real líquido arredondado':round((D('1.08')/D('1.04')-1)*100,2)==D('3.85'),
'equivalência anual':round((D('1.01')**12-1)*100,2)==D('12.68')}
for label,result in arithmetic.items():check('Aritmética: '+label,result)
for p in PROFILES:
    n=p['units'];a=p['initial'];d=p['deposit'];g=p['goal'];m=(g-a+d-1)//d
    check('Meta e menor número de aportes '+p['slug'],a+d*m>=g and (m==0 or a+d*(m-1)<g))
for f in DOCS.glob('*.docx'):
    doc=Document(f);text='\n'.join(p.text for p in doc.paragraphs)
    check('Word legível '+f.name,len(text)>500)
    check('Word sem marcadores de ferramenta '+f.name,not any(x in text for x in ['turn0search','cite','TODO','PLACEHOLDER']))

metrics=dict(courses=len(all_courses),lessons=lessons,parts=parts,embeddedExperiences=experiences,proposedLibraries=len(plans),checks=len(checks),errors=errors,visualReview='a-realizar-sobre-pdfs-exportados',testedOn='2026-12-12')
(BASE/'autoria/checagens.json').write_text(json.dumps(dict(metrics=metrics,checks=checks),ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(metrics,ensure_ascii=False,indent=2))
if errors:raise SystemExit('Falhas: '+'; '.join(errors))
