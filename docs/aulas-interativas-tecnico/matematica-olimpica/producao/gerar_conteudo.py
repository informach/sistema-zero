from pathlib import Path
from copy import deepcopy
from collections import Counter, defaultdict
import csv, hashlib, json, re, sys, unicodedata
from editorial import BANDS, CURRICULA, THEORY, SUPPLEMENTS
from pedagogia import FAISCA, PARENTS, TEACHERS
from bancos import TOPICS, SKILL_TOPIC, problem, J
from linguagem import adapt_theory, COURSE_DESCRICOES, COURSE_INTROS, FAISCA_MODULES
from didatica import enrich

ROOT=Path(__file__).resolve().parents[4]
BASE=ROOT/'docs/aulas-interativas'
COMMON=ROOT/'docs/aulas-interativas-tecnico/matematica-olimpica'
OLD=ROOT/'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber'
NS='sistemazero.matematica.olimpica'
DIFF=['basic','intermediate','advanced']
LABEL=['Básico','Intermediário','Avançado']
AGES={'faisca':(5,6),'explorador':(7,8),'construtor':(9,10),'inventor':(11,12),'arquiteto':(13,14),'visionario':(15,17),'realizador':(18,24)}
GRADES={'faisca':(0,1),'explorador':(2,3),'construtor':(4,5),'inventor':(6,7),'arquiteto':(8,9),'visionario':(10,12),'realizador':(2,12)}

# Faixas cujos vídeos são aulas animadas em flat 2D (fala, Na tela e storyboard da revisão de 22/12/2026), o curso
# para pais e responsáveis (Como acompanhar a preparação matemática, fonte em pais_video/) e o curso para professores
# e educadores (Como ensinar matemática para olimpíadas, fonte em professores_video/).
FLAT2D=('faisca','explorador','construtor','inventor','arquiteto','visionario','realizador','pais','professores')
# Na conferência (`--check`), dump e write não escrevem: guardam aqui os arquivos que ficariam diferentes.
CHECK=None

def dump(path,data):
    if CHECK is not None:
        if not path.exists() or json.loads(path.read_text(encoding='utf-8'))!=json.loads(json.dumps(data,ensure_ascii=False)):CHECK.append(path)
        return
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def write(path,text):
    if CHECK is not None:
        if not path.exists() or path.read_text(encoding='utf-8')!=text.rstrip()+'\n':CHECK.append(path)
        return
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(text.rstrip()+'\n',encoding='utf-8',newline='\n')
def slug(s):
    return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def folder(band):return BASE/band/'matematica-olimpica'
def bibliotecas(band):return BASE/band/'bibliotecas/matematica-olimpica'
def bibliotecas_v2(band):
    """As bibliotecas da faixa na versão 2 ou depois (jogos gerados do catálogo, `versaoDoConteudo >= 2`).
    Os scripts de produção não as reescrevem: composição, manifestos, histórico e README ficam como estão."""
    p=bibliotecas(band)/'composicao.json'
    if not p.exists():return {}
    return {e['id']:e for e in json.loads(p.read_text(encoding='utf-8')) if e.get('versaoDoConteudo',1)>=2}
def title(topic):return topic.replace('f-','').replace('-',' ').capitalize()

SOURCES={}
for p in (ROOT/'packages/core/src/missao-saber/snapshot/teaching').glob('*.json'):
    SOURCES[p.stem]=json.loads(p.read_text(encoding='utf-8'))
review=json.loads((OLD/'revisao-pedagogica.json').read_text(encoding='utf-8'))
flagged_teaching={r['key'] for r in review['activities'] if r.get('contentNotes')}
entries={}
for p in sorted([*OLD.rglob('bibliotecas/*.json'),*BASE.glob('*/bibliotecas/missao-saber/*.json'),*BASE.glob('*/bibliotecas/missao-saber/avaliacoes-reservadas/*.json')],key=lambda p:p.name):
    d=json.loads(p.read_text(encoding='utf-8'))
    for a in d.get('activities',[]):entries[(a['sourceNamespace'],a['key'])]=a
template=deepcopy(entries[('informach.missao-saber.acervo','contar-e-comparar-1')]['content'])

def speech(text):
    text=text.replace('−',' menos ').replace('×',' vezes ').replace('÷',' dividido por ').replace('²',' ao quadrado').replace('³',' ao cubo').replace('π',' pi ').replace('θ',' teta ').replace('≤',' menor ou igual a ').replace('≥',' maior ou igual a ').replace('→',' para ')
    text=re.sub(r'(\d+)\s*/\s*(\d+)',r'\1 dividido por \2',text)
    return re.sub(r'[ \t]+',' ',text.replace('+',' mais ').replace('=',' é igual a ').replace('□',' um número escondido '))

def make_part(key,title_,text,visual=None):
    return dict(key=key,titulo=title_,fala=speech(text),naTela=visual or 'Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.')

def com_resposta(texto,resposta):
    """A resolução de um exemplo sempre diz a resposta: “só caberiam 5 peças” explica, mas não responde. O número não
    conta como dito quando vem com π (36π não é 36)."""
    junto=lambda s:re.sub(r'(?<=\d)\.(?=\d{3}\b)','',s.lower().replace('−','-'))
    r=str(resposta).strip().rstrip('.')
    dito=re.search(r'(?<![\w,/])'+re.escape(junto(r))+r'(?![\wπ,/]\S|[\wπ])',junto(texto))
    return texto if dito else texto.rstrip()+' Resposta: '+r+'.'
def make_course(band):
    meta=deepcopy(BANDS[band]);meta.update(band=band,slug='matematica-olimpica-'+band,estado='autoria-local',pasta=str(folder(band).relative_to(ROOT)).replace('\\','/'))
    lessons=[]
    if band=='faisca':
        for i,(key,t,th,example,error,topic) in enumerate(FAISCA,1):
            related={'um-a-um':'f-contar','juntar-retirar':'f-operar','igual-diferente':'f-operar','bloco':'f-padrao','formas':'f-forma','caminho':'f-caminho','comprimento':'f-medida','pistas':'f-pistas','chance':'f-chance','mostrar':'f-contar'}
            q=problem(related.get(key,'f-forma'),2 if key in ['igual-diferente','mostrar'] else 0,3)
            if key=='tempo':q=J('f-tempo','Mostre: primeiro a semente, depois o broto, por último a planta. O que ajuda a ordenar?','Ordenar os três estados pelo crescimento observado e apontar uma mudança.',['Ordena os estados.','Mostra uma mudança.'])
            if key=='montagem':q=J('f-montagem','Junte as duas peças para cobrir o quadrado. Ficou algum buraco?','Duas peças retangulares de dois quadradinhos cobrem o quadrado de quatro quadradinhos, sem sobreposição.',['Usa as duas peças.','Confere buracos e sobreposições.'])
            # Os dois vídeos de cada aula (situação com Dedé ou Debinha, pergunta e pausa) e o Na tela
            # preso à fala vêm de FAISCA_VIDEO; a teoria continua como resumo editorial da relação.
            from pedagogia import FAISCA_VIDEO
            video=FAISCA_VIDEO[key]
            p=[make_part(k,parte['titulo'],parte['fala'],parte['naTela']) for k,parte in zip(['ideia','exemplo'],video['partes'])]
            lessons.append(dict(id=key,numero=i,titulo=t,assunto=topic,teoria=th,erro=error,partes=p,experiencia='Manipulação breve com peças e representação grande; o adulto lê sem escolher a resposta.',verificacao=q,objetivo=video['objetivo'],prerequisitos='Observar o repertório antes de apresentar números, formas e instruções novos.'))
    elif band=='construtor':
        # As 45 aulas do plano de 27/12/2026 (BNCC do 4º e do 5º ano, OBMEP Mirim 2 e Canguru): a fala, o resumo da apostila,
        # o engano comum e a verificação de cada aula estão juntos em construtor_video/ (m1.py a m9.py).
        from construtor_video import CONSTRUTOR_VIDEO as VIDEO,TITULOS,id_da_aula,montar,na_tela,chaves
        faltam=[n for n in TITULOS if n not in VIDEO]
        if faltam:raise ValueError(f'construtor_video: faltam as aulas {faltam}')
        for n,titulo_ in TITULOS.items():
            v=VIDEO[n];partes=[]
            for key,clipe in zip(chaves(n),v['clipes'],strict=True):
                fala,linhas=montar(clipe);partes.append(make_part(key,clipe['titulo'],fala,na_tela(linhas)))
            lessons.append(dict(id=id_da_aula(n),numero=n,titulo=titulo_,assunto=id_da_aula(n),teoria=v['teoria'],erro=v['erro'],partes=partes,unidades=[],experiencia=v['experiencia'],verificacao=v['verificacao'],objetivo=v['objetivo'],prerequisitos=v['prerequisitos'],falaDoVideo=True))
    else:
        skills=CURRICULA[band] if band!='realizador' else list(dict.fromkeys(k for b in ['explorador','construtor','inventor','arquiteto','visionario'] for k in CURRICULA[b]))
        for i,k in enumerate(skills,1):
            th=THEORY[k];adapted=adapt_theory(band,k,th['explicacao']);parts=[make_part('ideia','A ideia que organiza a solução',adapted)]
            units=[]
            for ix,source in enumerate(SOURCES[k][:5],1):
                valid=[it for it in source.get('items',[]) if it.get('type') in ['numeric','choice'] and not it.get('figure') and not re.search(r'\b(figura|gráfico|grafico|tabela abaixo|ao lado|imagem|desenho abaixo)\b',it.get('prompt',''),re.I)]
                if source['id'] in flagged_teaching:valid=[]
                # Exemplos autorais novos evitam depender de figuras ausentes na gravação.
                topic=SKILL_TOPIC[k][(ix-1)%len(SKILL_TOPIC[k])]
                ex=problem(topic,0 if band=='explorador' or ix<=2 else 2 if ix==5 and band in ['inventor','arquiteto','visionario','realizador'] else 1,ix+7)
                # O Explorador fica como está enquanto as aulas dele passam pela revisão (dezembro de 2026).
                example=dict(pergunta=ex['prompt'],resolucao=ex['solution'] if band=='explorador' else com_resposta(ex['solution'],ex['answer']),origem='autoral-novo',topic=topic)
                intro=source['introduction'] if band!='explorador' else ['Eu vou mostrar uma maneira de começar.','Agora vamos conferir uma relação.','Olhe o que a pergunta pede.','Compare este novo caso.','Você pode mostrar como pensou.'][ix-1]
                text=intro+' '+('Observe um exemplo. ')+example['pergunta']+' '+example['resolucao']
                if valid:
                    it=valid[0]
                    extra=dict(pergunta=it['prompt'],resolucao=com_resposta(it['explanation'],it['answer'] if 'answer' in it else str(it['grading']['value']).replace('.',',')),origem='acervo-local:'+source['id']+':'+it['id'])
                    # Adultos usam exemplos novos e contextos neutros, não a troca mecânica de nomes.
                    if band not in ['realizador','explorador']:text+=' Agora compare outro caso. '+extra['pergunta']+' '+extra['resolucao']
                    else:extra=None
                else:extra=None
                parts.append(make_part('ideia-'+str(ix),source['title'],text))
                units.append(dict(titulo=source['title'],explicacao=source['introduction'],exemplo=example,segundoExemplo=extra,referenciaLocal='packages/core/src/missao-saber/snapshot/teaching/'+k+'.json#'+source['id']))
            parts.append(make_part('conferir','Uma escolha sua',th['erro']+' Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.'))
            q=problem(SKILL_TOPIC[k][0],1,17)
            lessons.append(dict(id=k,numero=i,titulo=th['titulo'],assunto=k,teoria=adapted,erro=th['erro'],partes=parts,unidades=units,experiencia=th['tecnologia'],verificacao=q,objetivo='Explicar e aplicar '+th['titulo'].lower()+', conferindo condições e resultado.',prerequisitos='Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade.'))
        additions=SUPPLEMENTS.get(band,[])
        if band=='realizador':additions=list({x[0]:x for b in ['explorador','construtor','inventor','arquiteto','visionario'] for x in SUPPLEMENTS.get(b,[])}.values())
        for k,t,th,tech in additions:
            th=adapt_theory(band,k,th)
            q=problem(SKILL_TOPIC[k][0],1,14)
            lessons.append(dict(id=k,numero=len(lessons)+1,titulo=t,assunto=k,teoria=th,erro='Conferir domínio, unidade, condições e a validade da transformação usada.',partes=[make_part('ideia',t,th),make_part('aplicar','Um exemplo para conferir',q['prompt']+' '+q['solution']+' Quando terminar, clique em Concluir aula.')],unidades=[],experiencia=tech,verificacao=q,objetivo='Aplicar e justificar a relação apresentada no complemento.',prerequisitos='Conferir o domínio dos fundamentos indicados no mapa do curso.'))
        if band=='explorador':
            # O conteúdo da BNCC do 2º e do 3º ano e da prova (24/12/2026): aulas 19 a 32, só desta faixa.
            from explorador_ano import AULAS_DO_ANO
            for extra in AULAS_DO_ANO:
                lessons.append(dict(numero=len(lessons)+1,assunto=extra['id'],partes=[],unidades=[],objetivo='',**extra))
        if band in ('explorador','inventor','arquiteto','visionario','realizador'):
            # Os vídeos do Explorador, do Inventor, do Arquiteto, do Visionário e do Realizador (revisão de
            # 22/12/2026, flat 2D): fala, objetivo, títulos e Na tela vêm de explorador_video/, inventor_video/,
            # arquiteto_video/, visionario_video/ e realizador_video/, frase a frase com a folha do storyboard. Teoria,
            # unidades e verificação continuam como resumo editorial e fonte da apostila; `falaDoVideo` impede o
            # enrich de reescrever as partes.
            if band=='explorador':from explorador_video import EXPLORADOR_VIDEO as VIDEO,montar,na_tela,chaves
            elif band=='inventor':from inventor_video import INVENTOR_VIDEO as VIDEO,montar,na_tela,chaves
            elif band=='arquiteto':from arquiteto_video import ARQUITETO_VIDEO as VIDEO,montar,na_tela,chaves
            elif band=='visionario':from visionario_video import VISIONARIO_VIDEO as VIDEO,montar,na_tela,chaves
            else:from realizador_video import REALIZADOR_VIDEO as VIDEO,montar,na_tela,chaves
            for a in lessons:
                v=VIDEO[a['numero']];partes=[]
                for key,clipe in zip(chaves(a['numero']),v['clipes']):
                    fala,linhas=montar(clipe);partes.append(make_part(key,clipe['titulo'],fala,na_tela(linhas)))
                a.update(partes=partes,objetivo=v['objetivo'],falaDoVideo=True)
                if band=='inventor':
                    from inventor_video.editorial import TITULOS, TEORIA, EXPERIENCIAS
                    numero=a['numero']
                    a.update(titulo=TITULOS.get(numero,a['titulo']),teoria=TEORIA.get(numero,a['teoria']),
                             experiencia=EXPERIENCIAS[numero])
                    if numero==21:
                        a['erro']='Conferir só a soma. O par também precisa ter a diferença pedida.'
                if band=='explorador':
                    from explorador_video.verificacoes import ERRO,VERIFICACAO
                    a['verificacao']={**a['verificacao'],**VERIFICACAO.get(a['numero'],{})}
                    a['erro']=ERRO.get(a['numero'],a['erro'])
                    # O tema do banco pode ser mais amplo que a experiência da faixa.
                    for campo in ('titulo','teoria','erro'):
                        if campo in v:a[campo]=v[campo]
    meta['apresentador']=('Helena, desenhada em flat 2D e com a voz do ElevenLabs; André, Débora e o Zappy dizem frases curtas com a própria voz.' if band=='realizador' else 'Helena, desenhada em flat 2D e com a voz do ElevenLabs; Dedé, Debinha e o Zappy dizem frases curtas com a própria voz.') if band in FLAT2D else 'A definir pela direção: Helena ou Júlio. Avatar em vídeo; nenhuma voz foi atribuída.'
    meta['aulas']=lessons
    return meta

def adult_course(kind,rows):
    parents=kind=='pais';loc=BASE/('pais' if parents else 'professores')/('apoiar-a-preparacao-matematica' if parents else 'ensinar-matematica-olimpica')
    title_='Como acompanhar a preparação matemática' if parents else 'Como ensinar matemática para olimpíadas'
    d=dict(nome='Pais e responsáveis' if parents else 'Professores e educadores',idade='Formação adulta',cor='#0b6b74' if parents else '#121a30',curso=title_,band=kind,slug=loc.name,estado='autoria-local',pasta=str(loc.relative_to(ROOT)).replace('\\','/'),anos='Formação de mediação',provas='Acompanhamento da preparação; não é curso de aluno.',apoio='Casos comentados, perguntas de reflexão e planos de ação.',evidencia='Escolher e justificar intervenções adequadas ao objetivo, perfil e evidência do estudante.',aulas=[])
    for i,(t,th,case,task,rubric) in enumerate(rows,1):
        d['aulas'].append(dict(id=slug(t),numero=i,titulo=t,assunto=kind,teoria=th,erro='Não inferir capacidade, domínio ou causa de erro com uma observação isolada.',partes=[make_part('ideia',t,th),make_part('caso','Uma situação para analisar',case),make_part('aplicar','Leve a ideia para sua prática',task+' Confira sua proposta por este critério: '+rubric+' Quando terminar, clique em Concluir aula.')],unidades=[],experiencia=task,verificacao=dict(kind='justification',prompt=task,answer=rubric,solution=rubric,rubric=[rubric]),objetivo=rubric,prerequisitos='Conhecer o papel de mediação e a faixa acompanhada; não exige formação matemática avançada.'))
    return d

def pais_course():
    """O curso para pais e responsáveis em flat 2D (revisão de 22/12/2026): títulos e números das aulas continuam os do
    `PARENTS`; a fala, os títulos dos clipes, o Na tela, o objetivo, o resumo e a prática da apostila vêm de
    `pais_video/`, frase a frase com a folha do storyboard (`pais/apoiar-a-preparacao-matematica/producao-flat2d/`)."""
    from pais_video import PAIS_VIDEO as VIDEO,montar,na_tela,chaves
    c=adult_course('pais',PARENTS)
    for a in c['aulas']:
        v=VIDEO[a['numero']]
        if v['id']!=a['id']:raise ValueError(f'pais_video: a aula {a["numero"]} é {a["id"]}, não {v["id"]}')
        partes=[]
        for key,clipe in zip(chaves(a['numero']),v['clipes'],strict=True):
            fala,linhas=montar(clipe);partes.append(make_part(key,clipe['titulo'],fala,na_tela(linhas)))
        a.update(partes=partes,objetivo=v['objetivo'],teoria=v['teoria'],experiencia=v['experiencia'],verificacao=dict(kind='justification',prompt=v['experiencia'],answer=v['criterio'],solution=v['criterio'],rubric=[v['criterio']]),prerequisitos='Não é preciso saber resolver os problemas: o curso ensina a acompanhar, não a dar a resposta.',falaDoVideo=True)
    c['apresentador']='Helena, desenhada em flat 2D e com a voz do ElevenLabs, como professora e mãe; Debinha, Dedé e o Zappy dizem frases curtas com a própria voz.'
    return c

def professores_course():
    """O curso para professores e educadores em flat 2D (revisão de 22/12/2026): títulos e números das aulas continuam os
    do `TEACHERS`; a fala, os títulos dos clipes, o Na tela, o objetivo, o resumo e a prática da apostila vêm de
    `professores_video/`, frase a frase com a folha do storyboard (`professores/ensinar-matematica-olimpica/producao-flat2d/`)."""
    from professores_video import PROFESSORES_VIDEO as VIDEO,montar,na_tela,chaves
    c=adult_course('professores',TEACHERS)
    for a in c['aulas']:
        v=VIDEO[a['numero']]
        if v['id']!=a['id']:raise ValueError(f'professores_video: a aula {a["numero"]} é {a["id"]}, não {v["id"]}')
        partes=[]
        for key,clipe in zip(chaves(a['numero']),v['clipes'],strict=True):
            fala,linhas=montar(clipe);partes.append(make_part(key,clipe['titulo'],fala,na_tela(linhas)))
        a.update(partes=partes,objetivo=v['objetivo'],teoria=v['teoria'],experiencia=v['experiencia'],verificacao=dict(kind='justification',prompt=v['experiencia'],answer=v['criterio'],solution=v['criterio'],rubric=[v['criterio']]),prerequisitos='Não exige formação em matemática olímpica: cada aula mostra o problema, a pergunta que o professor faz e o que observar.',falaDoVideo=True)
    c['apresentador']='Júlio, professor de matemática, desenhado em flat 2D e com a voz do ElevenLabs; o Dedé e a Debinha da turma de cada aula e o Zappy, na abertura, dizem frases curtas com a própria voz.'
    return c

def paginas_do_construtor(c,out,index):
    """O `modulos.md` (os nove módulos de `construtor_video.MODULOS`, com a descrição que a criança lê) e a lista de aulas
    do README. O resto do README, com os endereços da publicação, fica como está."""
    from construtor_video import MODULOS
    md=[f'# {c["curso"]}\n',f'**Título do curso:** {c["curso"]}\n',f'**Descrição curta:** {COURSE_INTROS[c["band"]]}\n',f'**Descrição longa:** {COURSE_DESCRICOES[c["band"]]}\n',f'**Para quem:** {c["nome"]}, {c["idade"]}.\n',f'**Provas (só para a equipe):** {c["provas"]}\n',f'**O que observar (só para a equipe):** {c["evidencia"]}\n']
    aulas=iter(c['aulas'])
    for m,(nome,descricao,titulos) in enumerate(MODULOS,1):
        md+=[f'## Módulo {m} · {nome}\n',f'**Resumo:** {descricao}\n']
        for titulo_ in titulos:
            a=next(aulas)
            if a['titulo']!=titulo_:raise ValueError(f'módulo {m}: esperava "{titulo_}", veio "{a["titulo"]}"')
            md.append(f'- [{titulo_}](aulas/{a["numero"]:02d}-{a["id"]}.roteiro.md)')
        md.append('')
    write(out/'modulos.md','\n'.join(md)+'\n')
    readme=(out/'README.md').read_text(encoding='utf-8')
    antes,resto=readme.split('\n## Aulas\n',1);_,depois=resto.split('\n## Materiais\n',1)
    lista=index[index.index('\n## Aulas\n')+1:]
    write(out/'README.md',antes+'\n## Aulas\n\n'+'\n'.join(lista)+'\n\n## Materiais\n'+depois)

def export_course(c,so_aulas=False):
    """Escreve curso-editorial, roteiros, falas e manifestos. `so_aulas` deixa README, modulos e fontes como estão."""
    if c['band'] in ('pais','professores'):
        def normalize_parent(v):
            if isinstance(v,str):return v.replace('–',' a ').replace(chr(0x2014),', ')
            if isinstance(v,list):return [normalize_parent(x) for x in v]
            if isinstance(v,dict):return {k:normalize_parent(x) for k,x in v.items()}
            return v
        c=normalize_parent(c)
    c=enrich(c)
    for a in c['aulas']:
        for p in a['partes']:p['fala']=speech(p['fala'])
    out=ROOT/c['pasta']
    faisca=c['band'] in FLAT2D
    if faisca and (out/'curso-editorial.json').exists():
        # A ilustração de cada aula vem depois, do ilustracoes.py; regerar só a faixa não a perde.
        before={a['id']:a for a in json.loads((out/'curso-editorial.json').read_text(encoding='utf-8'))['aulas']}
        for a in c['aulas']:
            for k in ['ilustracao','descricaoIlustracao']:
                if k in before.get(a['id'],{}) and k not in a:a[k]=before[a['id']][k]
    dump(out/'curso-editorial.json',c)
    index=[f'# {c["curso"]}',f'\n{c["nome"]} · {c["idade"]}\n',c['provas'],'\n## Como ensinar\n',c['apoio'],c['evidencia'],'\n## Aulas\n']
    for lesson in c['aulas']:
        number=lesson['numero'];stem=f'{number:02d}-{lesson["id"]}'
        path=out/(c['slug']+'-'+stem) if c['band']=='pais' else out/'aulas'/stem
        ref=str(path.relative_to(out)).replace('\\','/')
        index.append(f'- {number}. [{lesson["titulo"]}]({ref}.roteiro.md)')
        script=[f'# Aula {number} · {lesson["titulo"]}\n',f'**Objetivo observável:** {lesson["objetivo"]}\n',f'**Pré-requisitos e apoio:** {lesson["prerequisitos"]} {c["apoio"]}\n','**Produção:** fala integral, com ilustrações matemáticas próprias. Nenhuma voz ou gravação é declarada pronta.\n','**Personagens:** toda criança ilustrada é Dedé ou Debinha, conforme as referências oficiais em `matematica-olimpica/assets/personagens/`. Preservar rosto, cabelo, óculos, proporções e estilo. Pose, expressão e figurino podem variar. O Zappy conduz as instruções da atividade; o avatar docente explica a matéria.\n']
        if faisca:
            # O registro da produção acompanha as entregas sem precisar regenerar os roteiros.
            situacao_voz = 'A equipe guarda as tomadas e o projeto editável no acervo de produção.' if c['band'] == 'faisca' and number in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) else 'Nenhuma voz ou gravação está pronta.'
            if c['band']=='explorador':
                situacao_voz='Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).'
            script[3:5]=[f'**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-{number:02d}.storyboard.md) e `producao-flat2d/cenas.json`. {situacao_voz}\n','**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        if c['band']=='inventor' and faisca:
            # Inventor em flat 2D: a versão Inventor (11 e 12 anos) do acervo, e a vez é de quem assiste.
            script[4:6]=['**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band']=='arquiteto' and faisca:
            # Arquiteto em flat 2D: a versão Arquiteto (13 e 14 anos) do acervo, e a vez é de quem assiste.
            script[4:6]=['**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band']=='visionario' and faisca:
            # Visionário em flat 2D: a versão Visionário (15 a 17 anos) do acervo; o Zappy só onde o storyboard indica.
            script[4:6]=['**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band']=='realizador' and faisca:
            # Realizador em flat 2D: André e Débora, as versões adultas do Dedé e da Debinha; o Zappy raramente no vídeo.
            script[4:6]=['**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band']=='pais' and faisca:
            # Pais e responsáveis em flat 2D: a Helena como professora e mãe; o storyboard fica ao lado dos roteiros.
            script[3:6]=[f'**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](producao-flat2d/aula-{number:02d}.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.\n','**Personagens:** Helena conduz e fala, como professora e como mãe. A família é a dos cursos para pais: o Júlio, pai, atua sem fala; a Debinha (8 anos) usa a versão criança do acervo flat 2D (`art/aulas/flat-2d/`); o Dedé (12 anos), a versão Inventor. Nos clipes que o storyboard indica, a Debinha ou o Dedé dizem uma frase curta com a própria voz (o que sentem, querem ou planejam, nunca a resposta); toda criança ilustrada é um dos dois. O Zappy entra só na abertura do curso e onde o storyboard indica, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta para quem assiste é a vez de pensar na própria casa. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band']=='professores' and faisca:
            # Professores e educadores em flat 2D: o Júlio conduz; os alunos são o Dedé e a Debinha da faixa da turma.
            script[3:6]=[f'**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz do Júlio gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-{number:02d}.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.\n','**Personagens:** o Júlio, professor de matemática, conduz e fala, com o figurino de professor do acervo flat 2D (`art/aulas/flat-2d/`). Os alunos da cena são o Dedé e a Debinha na versão da faixa da turma (criança até o Construtor, depois Inventor, Arquiteto e Visionário); a turma em volta aparece em silhuetas, sem rosto. No clipe que o storyboard indica, um deles diz uma frase curta com a própria voz (o que sente, aposta ou objeta, nunca a resposta). O Zappy só entra na abertura do curso, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.\n','**Pausas:** cada `[short pause]` depois de uma pergunta para quem assiste é a vez de pensar na própria turma. A imagem fica parada, o Júlio fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.\n']
        elif c['band'] in ['inventor','arquiteto','visionario']:
            script.append('**Evolução dos personagens:** usar Dedé e Debinha em transição ou versão adolescente adequada a esta faixa. Preservar a fisionomia reconhecível dos originais; amadurecer proporções, postura, expressão e figurino. Conferir lado a lado com as referências oficiais antes de aprovar a arte.\n')
        if c['band'] in ['realizador','pais','professores'] and not faisca:
            script.append('**Personagens adultos:** usar André e Débora como evoluções adultas do Dedé e da Debinha, mantendo fisionomia reconhecível. No Realizador aluno, representar adultos jovens de 18 a 24 anos; nos casos de mediação, ajustar ao papel da cena. A escolha do avatar docente Helena ou Júlio permanece independente.\n')
        if lesson.get('planoDidatico'):
            labels=dict(entrada='Entrada',modelo='Modelo',participacao='Participação',retirada='Retirada',evidencia='Evidência',formaDeRegistro='Forma de registro') if faisca else {}
            script+=['## Como ensinar nesta faixa\n']+[f'**{labels.get(k,k.capitalize())}:** {v}\n' for k,v in lesson['planoDidatico'].items() if k not in ['perfil','objetivoDaAula']]
        blocks=[];sections=[];audio=[]
        old_manifest=path.with_suffix('.manifesto.json')
        old_manifest=json.loads(old_manifest.read_text(encoding='utf-8')) if old_manifest.exists() else {}
        game=next((b['content']['activity'] for b in old_manifest.get('blocks',[]) if b.get('key')=='faca-voce' and b.get('content',{}).get('activity',{}).get('type')=='faisca-game'),None)
        facavoce=None
        if faisca and game:
            # O "Faça você" é o jogo do catálogo do core (AULAS_FAISCA ou AULAS_EXPLORADOR), posto no manifesto pelo faca-voce-<faixa>.ts.
            antes='Depois do vídeo 2, o jogo da '+('Faísca' if c['band']=='faisca' else 'aula')+', acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.'
            if c['band']=='faisca' and number==10:
                antes='Depois do vídeo 2, a criança toca na peça que combina com a pista. Na segunda rodada, a peça precisa atender às duas pistas. O vídeo mostra as peças em suas posições iniciais sem indicar a resposta.'
            if c['band']=='faisca' and number==9:
                antes='Depois do vídeo 2, o Zappy acompanha o jogo na página. O vídeo mostra as duas tarefas da semente, com as figuras misturadas e o calendário sem marcas. A criança decide a ordem e conta quantos dias passaram até o broto aparecer.'
            if c['band']=='construtor':
                ultimo=len(lesson['partes'])-1
                antes=f'Depois do vídeo {ultimo}, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo {ultimo} para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles.'
                antes+=f' Todos seguem o plano que o vídeo {ultimo} apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo {ultimo+1} (“Olho no engano”) mostra o engano comum da aula e fecha a aula.'
            if c['band']=='inventor':antes+=' Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.'
            if c['band']=='arquiteto':antes+=' Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.'
            if c['band'] in ('explorador','inventor') and any(p['key']=='conferir' for p in lesson['partes']):antes+=' Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.'
            if c['band']=='arquiteto' and any(p['key']=='conferir' for p in lesson['partes']):antes+=' Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.'
            if c['band']=='visionario':antes+=' Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.'
            if c['band']=='visionario' and any(p['key']=='conferir' for p in lesson['partes']):antes+=' Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.'
            if c['band']=='realizador':antes+=' Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.'
            if c['band']=='realizador' and any(p['key']=='conferir' for p in lesson['partes']):antes+=' Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.'
            apostila='\n**Verificação da apostila:** '
            facavoce=['## Faça você\n',antes+'\n']+[f'{k}. **{m["title"]}:** {m["interaction"]["prompt"]} Rever: “{m["rever"]}”' for k,m in enumerate(game['momentos'],1)]+([''] if c['band']=='faisca' else [apostila+lesson['verificacao']['prompt']+' Referência para quem acompanha: '+lesson['verificacao']['solution']+'\n'])+['**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.\n']
        for j,part in enumerate(lesson['partes'],1):
            if facavoce and part['key']=='conferir':script.extend(facavoce);facavoce=[]
            clip='video-'+str(number)+'-'+part['key'];text=part['fala'];anchor=' '.join(text.split('.')[0].split()[:16]).replace('"','').replace('“','').replace('”','')
            if isinstance(part['naTela'],list):
                # Faísca: cada imagem presa a um trecho literal da fala desta parte.
                for quote,_ in part['naTela']:
                    if quote not in text:raise ValueError(f'{stem}/{clip}: o Na tela cita "{quote}", que não está na fala.')
                screen=' '.join(f'No "{quote}", {what}.' for quote,what in part['naTela'])
            else:screen=f'No "{anchor}", apresentar a relação desta parte [na edição: {part["naTela"]}].'
            spoken=text if text.startswith('[') else '[engaging, energetic, conversational voice] '+text
            script.extend([f'## Parte {j} · {part["titulo"]}\n',f'**Clipe:** `{clip}`\n',f'**Na tela:** {screen}\n',f'**Fala para ElevenLabs:**\n\n```text\n{spoken}\n```\n'])
            audio.append(spoken)
            blocks.append(dict(key=clip,plannedVideo='Título: '+part['titulo']+'\n\nFala integral e direção visual no roteiro '+path.name+'.roteiro.md, Parte '+str(j)+'.'))
            sections.append(dict(key=part['key'],title=part['titulo'],objective=lesson['objetivo'],intent='explanation',blockKeys=[clip],workspaceKey=None,externalTool=None,pendingMedia=[],completion=dict(version=1,blockIds=[clip])))
        if facavoce:script.extend(facavoce)
        elif facavoce is None:
            script.extend(['## Verificação formativa\n',lesson['verificacao']['prompt'],'\n**Referência para quem acompanha:** '+lesson['verificacao']['solution'],'\n## Experiência ou aplicação breve\n',lesson['experiencia'],'\n**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.\n'])
        # Quiz fechado somente quando há resposta verificável; as justificativas permanecem revisão humana.
        q=lesson['verificacao']
        # Faísca, Explorador, Construtor, Inventor, Arquiteto, Visionário e Realizador: sem pergunta
        # de múltipla escolha (as alternativas saíam "5.0", "541.0", "1.214285714", "0.214285714"). A
        # verificação vira o momento 2 do jogo "Faça você", posto depois deste script por
        # faca-voce-faisca.ts, faca-voce-explorador.ts, faca-voce-construtor.ts, faca-voce-inventor.ts,
        # faca-voce-arquiteto.ts, faca-voce-visionario.ts e faca-voce-realizador.ts.
        if q['kind']=='numeric' and c['band'] not in ['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']:
            value=q['value'];vals=[value,value+1,value+2,value+3,value+4]
            shift=number%5;vals=vals[shift:]+vals[:shift]
            quiz=dict(kind='quiz',passingScore=100,questions=[dict(id='q1',prompt=q['prompt'],choices=[dict(id=chr(97+k),label=str(round(v,9))) for k,v in enumerate(vals)],correctChoiceIds=[chr(97+vals.index(value))],explanation=q['solution'])])
            blocks.append(dict(key='verificacao',content=quiz))
            # A resposta é formativa e acompanha o último vídeo, sem criar uma parte sem critério.
            sections[-1]['blockKeys'].append('verificacao')
        if c['band'] in ('pais','professores') and CHECK is not None:
            # Pais e professores: o praticas-adultos/gerar.ts troca a verificação pelo Faça você no fim do roteiro (e tem o próprio
            # --check); aqui vale tudo o que vem antes.
            antes=lambda t:t.split('\n## Faça você na aula\n')[0].split('\n## Verificação formativa\n')[0].rstrip()
            atual=path.with_suffix('.roteiro.md')
            if not atual.exists() or antes(atual.read_text(encoding='utf-8'))!=antes('\n'.join(script)):CHECK.append(atual)
        else:write(path.with_suffix('.roteiro.md'),'\n'.join(script))
        write(path.with_suffix('.elevenlabs.txt'),'\n\n[long pause]\n\n'.join(audio)+'\n')
        manifest=dict(version=5,courseSlug=c['slug'],lessonSlug=c['slug']+'-'+stem,title=lesson['titulo'],blocks=blocks,sections=sections)
        # Faísca e Explorador: a aposentadoria da pergunta antiga continua; o faca-voce-<faixa>.ts põe o jogo depois.
        retire=list(old_manifest.get('retireBlockKeys',[])) if faisca else []
        if c['band'] in ('explorador','construtor','inventor','arquiteto','visionario','realizador'):
            # Os exemplos resolvidos que saíram na revisão de 22/12/2026 (vídeos 3 a 6 das aulas 1 a 13 do
            # Explorador, das aulas 1 a 15 do Construtor, das aulas 1 a 18 do Inventor, das aulas 1 a 22 do
            # Arquiteto, das aulas 1 a 23 do Visionário e das aulas 1 a 47 do Realizador).
            if c['band']=='explorador':from explorador_video import aposentados
            elif c['band']=='construtor':from construtor_video import aposentados
            elif c['band']=='inventor':from inventor_video import aposentados
            elif c['band']=='arquiteto':from arquiteto_video import aposentados
            elif c['band']=='visionario':from visionario_video import aposentados
            else:from realizador_video import aposentados
            retire+=[k for k in aposentados(number) if k not in retire]
        if retire:manifest['retireBlockKeys']=retire
        if CHECK is not None and path.with_suffix('.manifesto.json').exists():
            # Conferência: o jogo do Faça você é do faca-voce-<faixa>.ts (que tem o próprio --check).
            # Nos pais, as duas práticas (faca-voce-explorar e faca-voce-aplicar) são do praticas-adultos/gerar.ts.
            sem_jogo=dict(old_manifest,blocks=[b for b in old_manifest['blocks'] if not b['key'].startswith('faca-voce')],sections=[s for s in old_manifest['sections'] if s['key']!='faca-voce'])
            if sem_jogo!=json.loads(json.dumps(manifest,ensure_ascii=False)):CHECK.append(path.with_suffix('.manifesto.json'))
        else:dump(path.with_suffix('.manifesto.json'),manifest)
    if c['band']=='construtor':paginas_do_construtor(c,out,index)
    if so_aulas:return c
    index+=['\n## Materiais\n','- [Apostila em Word](materiais/apostila.docx) · [PDF](materiais/apostila.pdf)','- [Fonte editorial completa](curso-editorial.json)','\n## Estado de produção\n','Conteúdo e manifestos locais. Gravação de voz, vídeos, importação no Admin, ensaio com alunos e publicação não foram executados. As experiências executáveis e os desafios nativos estão no pacote; a matriz distingue cada formato.','\nO certificado, a carga horária oficial e o ministrante não foram inventados. A duração de fala pode ser estimada pelo texto, mas precisa de ensaio na voz selecionada.']
    if c['band']=='faisca':index=[x for x in index if 'materiais/apostila' not in x]
    write(out/'README.md','\n'.join(index)+'\n')
    modules=[f'# {c["curso"]}\n',f'**Título do curso:** {c["curso"]}\n',f'**Descrição curta:** {COURSE_INTROS[c["band"]]}\n',f'**Descrição longa:** '+COURSE_DESCRICOES[c['band']]+'\n',f'**Para quem:** {c["nome"]}, {c["idade"]}.\n']
    modules += [f'**Provas (só para a equipe):** {c["provas"]}\n',f'**O que observar (só para a equipe):** {c["evidencia"]}\n']
    if c['band']=='construtor':return c
    for start in range(0,len(c['aulas']),4):
        group=c['aulas'][start:start+4];title_=group[0]['titulo']
        if c['band']=='faisca':title_=['Contar e perceber padrões','Formas, caminhos e medidas','Tempo, pistas e descobertas'][start//4]
        summary = FAISCA_MODULES[start//4] if c['band']=='faisca' else group[0]['objetivo']+' Aplique e confira as relações nas aulas deste módulo, com os apoios do perfil.'
        modules += [f'## Módulo {start//4+1} · {title_}\n',f'**Resumo:** {summary}\n']
        for lesson in group:
            stem=f'{lesson["numero"]:02d}-{lesson["id"]}';ref=c['slug']+'-'+stem if c['band']=='pais' else 'aulas/'+stem
            modules.append(f'- [{lesson["titulo"]}]({ref}.roteiro.md)')
        modules.append('')
    write(out/'modulos.md','\n'.join(modules)+'\n')
    write(out/'fontes.md','# Fontes internas de produção\n\nGuia de Perfis Pedagógicos Sistema Zero fornecido pelo usuário; programa e regulamento Canguru; regulamentos, provas e soluções OBMEP e Mirim; materiais teóricos do Portal da OBMEP e acervo versionado da plataforma.\n\nInventário e recortes estudados: `docs/aulas-interativas-tecnico/matematica-olimpica/pesquisa/fontes.json` e `estudo-do-acervo.md`. As questões novas são autorais. Exemplos de missões com observações editoriais foram retirados; o curso mantém os exemplos autorais e as referências sem observação.\n\nMídia: '+('professor Júlio, em flat 2D, com a voz do ElevenLabs' if c['band']=='professores' else 'professora Helena')+'. Falas prontas para produção, sem declarar gravações realizadas.\n')

AREA={
 'decimal':'ma-contagem-numeracao','igualdade':'ma-padroes-igualdade','ciclo':'ma-padroes-igualdade','fila':'ma-localizacao-caminhos','relogio':'ma-tempo-dinheiro','regua':'ma-medidas',
 'fracoes':'ma-fracoes-decimais','porcentagem':'ma-fracoes-decimais','proporcao':'ma-operacoes-calculo','perimetro':'ma-medidas','area':'ma-medidas','cubos':'ma-formas-transformacoes',
 'transformacoes':'ma-formas-transformacoes','conjuntos':'ma-contagem-numeracao','contagem':'ma-contagem-numeracao','caminhos':'ma-localizacao-caminhos','divisibilidade':'ma-operacoes-calculo','mdc':'ma-operacoes-calculo','paridade':'ma-padroes-igualdade','gavetas':'ma-contagem-numeracao','equacao':'ma-padroes-igualdade','potencias':'ma-operacoes-calculo','angulos':'ma-formas-transformacoes','pitagoras':'ma-medidas','circulo':'ma-medidas','coordenadas':'ma-localizacao-caminhos','semelhanca':'ma-formas-transformacoes','funcao':'ma-padroes-igualdade','polinomio':'ma-padroes-igualdade','recorrencia':'ma-padroes-igualdade','inducao':'ma-padroes-igualdade','combinatoria':'ma-contagem-numeracao','probabilidade':'ma-acaso-chances','condicional':'ma-acaso-chances','trigonometria':'ma-medidas','espacial':'ma-formas-transformacoes','analitica3d':'ma-localizacao-caminhos','funcional':'ma-padroes-igualdade','invariante':'ma-padroes-igualdade','logica':'pc-logica-decisoes','dados':'ma-dados-graficos',
 'f-contar':'ma-contagem-numeracao','f-operar':'ma-operacoes-calculo','f-padrao':'ma-padroes-igualdade','f-forma':'ma-formas-transformacoes','f-caminho':'ma-localizacao-caminhos','f-medida':'ma-medidas','f-pistas':'pc-logica-decisoes','f-chance':'ma-acaso-chances'}
AREA.update({'operacoes':'ma-operacoes-calculo','medidas-unidades':'ma-medidas','calendario':'ma-tempo-dinheiro','extremos':'pc-logica-decisoes','poligonos':'ma-formas-transformacoes','quadrados-magicos':'ma-padroes-igualdade','sistemas':'ma-padroes-igualdade','algoritmos':'pc-logica-decisoes','repeticao-combinatoria':'ma-contagem-numeracao','radicais':'ma-operacoes-calculo'})
AREA.update({'f-tempo':'ma-tempo-dinheiro','f-montagem':'ma-formas-transformacoes'})
AREA.update({k:'ma-operacoes-calculo' for k in ['trocas-posicionais','multiplicar-decompor','divisao-euclidiana']})

def interaction(q):
    result=dict(version=1,prompt=q['prompt'],hints=q['hints'])
    if q['kind']=='numeric':
        result.update(kind='numeric',config=dict(answerLabel='Sua resposta',acceptedForms=['integer','decimal','fraction']),solution=dict(value=q['value'],tolerance=1e-9 if not q['value'].is_integer() else 0,misreads=[],explanation=q['solution']))
        if q.get('unit'):result['config']['unit']=dict(symbol=q['unit'])
    else:
        result.update(kind='justification',config=dict(answerLabel='Mostre ou explique sua ideia',maxLength=4000),solution=dict(sampleResponse=q['solution'],rubric=q['rubric'],explanation=q['solution']))
    return result

def entry(q,band,level,key,assessment=False):
    c=deepcopy(template);age=AGES[band];grade=GRADES[band];diff=DIFF[level]
    c.update(title=q.get('title',title(q['topic'])+' · '+LABEL[level]),description='Resolver, conferir e explicar uma relação de '+title(q['topic']).lower()+'.',objectives=[dict(key='objetivo',observableResult=q.get('objective','Selecionar uma representação, resolver o problema e conferir sua resposta.'),criterionKeys=['resposta'])],criteria=[dict(key='resposta',statement='Resolver e conferir a resposta; justificativas abertas exigem revisão humana.',verification='interactive_check',scope='creator_action',requiresAuthorialChange=False,ruleRef='interactive-response-v1')],skillsPracticed=['planejar','testar'],curricularReferences=[],startingInstructions='Leia ou ouça a pergunta. Registre sua previsão e procure uma representação. Você pode salvar e continuar depois. Ajuda para ler ou operar é diferente de pista sobre a solução.',playtestProcedure=[],homeGuide=None,professionalGuide=None,homeGuidance=['Leia sem enfatizar a resposta. Peça que a pessoa mostre sua estratégia.','Depois da correção, proponha outro caso e registre o apoio utilizado.'],professionalGuidance=['Conferir a relação matemática e as condições do enunciado.','Usar a rubrica para justificativas; quantidade de texto não determina correção.'],record=dict(levels=dict(from_=grade[0],to=grade[1]),suggestedAges=None if band=='realizador' else dict(from_=age[0],to=age[1]),primaryArea=AREA[q['topic']],secondaryAreas=[],ageBand=band,learningArea='matematica',pedagogicalClassifications=[dict(ageBand=band,topic=title(q['topic']),difficulty=dict(from_=diff,to=diff),status='reviewed',rationale=['Uma relação central explícita.','Combina relações ou condições e exige organizar a representação.','Exige justificar uma relação geral, limite, construção ou contraexemplo.'][level],objective='Resolver e conferir a relação deste problema.',prerequisites=['Retomar o conceito correspondente no curso.'],supports=[BANDS[band]['apoio']],rubricVersion=1)]),learning=dict(sourceNamespace=NS,sourceKey=key,sourceKind='assessment-bank' if assessment else 'deep-challenge' if level==2 else 'mission',skillKeys=[q['topic']],prerequisiteKeys=[],trackKeys=[],stage='assessment' if assessment else 'challenge' if level==2 else 'practice',gradeRange=dict(from_=grade[0],to=grade[1])))
    def fix(obj):
        if isinstance(obj,dict):return {('from' if k=='from_' else k):fix(v) for k,v in obj.items()}
        if isinstance(obj,list):return [fix(v) for v in obj]
        return obj
    c=fix(c)
    step=dict(key='resolver',title='Sua solução',learnerDocument=None,workspace=dict(kind='interactive',interaction=interaction(q)),learning=dict(skillKey=q['topic'],problemFamilyKey='mo:'+q['topic']+':'+diff,purpose='assessment' if assessment else 'independent-practice',domain='common',sourceItemId=key),criterionKeys=['resposta'],assets=[])
    c['variants']=[dict(key='individual',title='Uma solução sua',modality='interactive',interactionPolicy=dict(mode='assessment' if assessment else 'practice'),audience='home',devices=['desktop','tablet','phone'],format='solve',authorialContribution='Construir uma solução, registrar o raciocínio e conferir as condições.',requiredChanges=[],baseline=None,solution=None,estimatedMinutes=12 if level==2 else 6,prerequisites=[],supports=[BANDS[band]['apoio']],alternatives=['Responder por desenho ou fala com registro fiel por quem acompanha.','Usar botões e teclado quando o gesto motor não é o objetivo.'],steps=[step])]
    return dict(sourceNamespace=NS,key=key,contentVersion=1,content=c)

def chunks(out,key,title_,acts,namespace=NS):
    refs=[]
    for start in range(0,len(acts),35):
        part=start//35+1;fn=f'{key}-{part:02d}.json';data=dict(schemaVersion=1,kind='library',sourceNamespace=namespace,key=key,contentVersion=1,library=dict(slug=key,title=title_,description='Composição editorial de matemática por faixa e dificuldade. Importar como rascunho e conferir identidades e vínculos na prévia.',curriculumFramework=None),activities=acts[start:start+35]);dump(out/fn,data);refs.append(fn)
    return refs

def curate():
    result=defaultdict(list);excluded=[]
    allowed=set(THEORY)
    for r in review['activities']:
        ident=(r['sourceNamespace'],r['key']);e=entries.get(ident)
        if not e:continue
        learning=e['content'].get('learning',{});skills=learning.get('skillKeys',[])
        if r['reserved']:excluded.append(dict(identidade=ident,motivo='Banco reservado, separado da prática.'));continue
        if not any(s in allowed for s in skills) and not r['sourceNamespace'].endswith('.pecas'):excluded.append(dict(identidade=ident,motivo='Tema fora do recorte matemático desta frente.'));continue
        if r.get('contentNotes'):excluded.append(dict(identidade=ident,motivo='Observação editorial na versão existente; não usar automaticamente.',observacoes=r['contentNotes']));continue
        for cl in r['classifications']:
            band=cl['ageBand'];difficulty=cl['difficulty']['from']
            if band in BANDS and band!='realizador':result[(band,DIFF.index(difficulty))].append(deepcopy(e))
    dump(COMMON/'pesquisa/quarentena-e-exclusoes.json',excluded)
    return result

def regerar_faixa(band,check=False):
    """Só as aulas de uma faixa em flat 2D (Faísca, Explorador, Construtor, Inventor, Arquiteto, Visionário ou Realizador): curso-editorial, roteiros, falas e manifestos; a
    linha da faixa no catálogo comum recebe os metadados novos. Roda o faca-voce-<faixa>.ts (o jogo do catálogo do
    core volta aos manifestos), escreve os roteiros de novo para o Faça você deles citar o jogo de agora e formata os
    JSON com o Biome. Não mexe nas outras faixas, na apostila nem em README, modulos e fontes.
    Com `check`, não escreve nada: confere que os arquivos da faixa estão em dia com a fonte e roda o
    faca-voce-<faixa>.ts --check. Com `pais` (o curso para pais e responsáveis, fonte em pais_video/), o Faça você são as
    duas práticas do praticas-adultos/gerar.ts, e os manifestos ficam na pasta do curso. Com `professores` (o curso para
    professores e educadores, fonte em professores_video/), o Faça você também vem do praticas-adultos/gerar.ts, e os
    manifestos ficam em `aulas/`."""
    global CHECK
    import subprocess
    facavoce=['bun',str(Path(__file__).with_name('praticas-adultos')/'gerar.ts')] if band in ('pais','professores') else ['bun',str(Path(__file__).with_name(f'faca-voce-{band}.ts'))]
    curso=pais_course if band=='pais' else professores_course if band=='professores' else lambda:make_course(band)
    linha=lambda c:{k:v for k,v in c.items() if k!='aulas'}|dict(aulas=len(c['aulas']),partes=sum(len(a['partes']) for a in c['aulas']))
    if check:
        CHECK=[]
        try:
            c=export_course(curso(),so_aulas=True)
            catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf-8'))
            if next(r for r in catalog if r.get('band')==band)!=json.loads(json.dumps(linha(c),ensure_ascii=False)):CHECK.append(COMMON/'catalogo-cursos.json')
            diferentes=[str(p.relative_to(ROOT)).replace('\\','/') for p in CHECK]
        finally:
            CHECK=None
        jogo=subprocess.run([*facavoce,'--check'],cwd=ROOT).returncode
        if diferentes:print('Fora da fonte (rode sem --check):','\n  '+'\n  '.join(diferentes))
        if diferentes or jogo:sys.exit(1)
        print(json.dumps(dict(faixa=band,conferido=True,aulas=len(c['aulas']),partes=sum(len(a['partes']) for a in c['aulas'])),ensure_ascii=False))
        return
    for _ in range(2):
        c=export_course(curso(),so_aulas=True)
        subprocess.run(facavoce,cwd=ROOT,check=True)
    catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf-8'))
    for i,row in enumerate(catalog):
        if row.get('band')==band:catalog[i]=linha(c)
    dump(COMMON/'catalogo-cursos.json',catalog)
    out=ROOT/c['pasta']
    jsons=[str(p.relative_to(ROOT)) for p in sorted((out if band=='pais' else out/'aulas').glob('*.manifesto.json'))]+[str((out/'curso-editorial.json').relative_to(ROOT)),str((COMMON/'catalogo-cursos.json').relative_to(ROOT))]
    subprocess.run(['bunx','biome','format','--write',*jsons],cwd=ROOT,check=True,shell=__import__('os').name=='nt')
    print(json.dumps(dict(faixa=band,aulas=len(c['aulas']),partes=sum(len(a['partes']) for a in c['aulas'])),ensure_ascii=False))

def regerar_faisca():
    """Atalho de antes: `--so-faisca` é `--faixa faisca`."""
    regerar_faixa('faisca')

def main():
    courses=[make_course(b) for b in BANDS]+[pais_course(),professores_course()]
    for c in courses:export_course(c)
    old=curate();bank=[];summary=[];refs=[]
    for bi,band in enumerate(BANDS):
        out=folder(band);new=[];seen=set()
        for topic in TOPICS[band]:
            for lv in range(3):
                for variant in range(1,5):
                    q=problem(topic,lv,variant+bi*7)
                    signature=(topic,lv,q['prompt'])
                    if signature in seen:continue
                    seen.add(signature);key=f'mo.{band}.{topic}.{DIFF[lv]}.{variant}'
                    q.update(id=key,band=band,difficulty=DIFF[lv],variant=variant,usage='practice')
                    new.append(q);bank.append(q)
        dump(bibliotecas(band)/'banco-autoral.json',new)
        compose=[];v2=bibliotecas_v2(band)
        for lv in range(3):
            key='matematica-'+band+'-'+['basico','intermediario','avancado'][lv]
            if key in v2:
                # Versão 2: a composição e os manifestos vêm do gerador dos jogos; os arquivos antigos ficam como histórico.
                kept=v2[key];compose.append(kept)
                acts=[a for f in kept['arquivos'] for a in json.loads((bibliotecas(band)/'importacao'/f).read_text(encoding='utf-8'))['activities']]
                summary.append(dict(faixa=band,dificuldade=DIFF[lv],existentes=kept['existentes'],novas=kept['novas'],total=len(acts)))
                for a in acts:refs.append(dict(faixa=band,dificuldade=DIFF[lv],namespace=a['sourceNamespace'],key=a['key'],titulo=a['content']['title'],biblioteca=key))
                continue
            selected=old[(band,lv)];added=[entry(q,band,lv,q['id']) for q in new if q['difficulty']==DIFF[lv]]
            acts=selected+added
            files=chunks(bibliotecas(band)/'importacao',key,'Matemática · '+BANDS[band]['nome']+' · '+LABEL[lv],acts)
            compose.append(dict(id=key,faixa=band,dificuldade=DIFF[lv],existentes=len(selected),novas=len(added),atividades=[dict(namespace=a['sourceNamespace'],key=a['key']) for a in acts],arquivos=files))
            summary.append(dict(faixa=band,dificuldade=DIFF[lv],existentes=len(selected),novas=len(added),total=len(acts)))
            for a in acts:refs.append(dict(faixa=band,dificuldade=DIFF[lv],namespace=a['sourceNamespace'],key=a['key'],titulo=a['content']['title'],biblioteca=key))
        dump(bibliotecas(band)/'composicao.json',compose)
        # O README de uma faixa com biblioteca v2 tem as seções da versão 2: fica como está.
        if not v2:write(bibliotecas(band)/'README.md',f'# Bibliotecas de matemática · {BANDS[band]["nome"]}\n\nTrês níveis de dificuldade, com perguntas autorais e seleção do acervo existente. Os arquivos em `importacao/` são manifestos nativos em partes. `composicao.json` registra cada identidade.\n\nAs atividades existentes conservam origem e chave. Importar um pacote local não comprova migração de bibliotecas persistidas; conferir a prévia antes de aplicar. Não apagar bibliotecas antigas nem retirar direitos ou tentativas. Itens reservados não entram na prática. Os exemplos didáticos dos cursos não usam as sementes dos simulados.\n\nOs tópicos ausentes no banco novo continuam cobertos por atividades curadas e pelas experiências; a matriz geral mostra as referências.\n')
    dump(COMMON/'catalogo-cursos.json',[{k:v for k,v in c.items() if k!='aulas'}|dict(aulas=len(c['aulas']),partes=sum(len(a['partes']) for a in c['aulas'])) for c in courses])
    dump(COMMON/'pesquisa/resumo-bibliotecas.json',summary)
    dump(COMMON/'pesquisa/indice-atividades.json',refs)
    # A matriz usa nomes concretos de aula e referências existentes, não marca domínio do estudante.
    rows=[]
    for c in courses[:7]:
        b=c['band']
        for a in c['aulas']:
            ftopics={'um-a-um':['f-contar'],'juntar-retirar':['f-operar'],'igual-diferente':['f-operar'],'bloco':['f-padrao'],'formas':['f-forma'],'caminho':['f-caminho'],'montagem':['f-montagem'],'comprimento':['f-medida'],'tempo':['f-tempo'],'pistas':['f-pistas'],'chance':['f-chance'],'mostrar':['f-contar','f-padrao','f-montagem']}
            topics=ftopics.get(a['id'],[]) if b=='faisca' else SKILL_TOPIC.get(a['id'],[])
            matching=[r for r in refs if r['faixa']==b and (any(t in r['key'] for t in topics) or a['id'] in r['key'])]
            rows.append(dict(faixa=b,aula=a['numero'],id=a['id'],conteudo=a['titulo'],teoria='aulas/'+f'{a["numero"]:02d}-{a["id"]}.roteiro.md',basicas=sum(r['dificuldade']=='basic' for r in matching),intermediarias=sum(r['dificuldade']=='intermediate' for r in matching),avancadas=sum(r['dificuldade']=='advanced' for r in matching),tecnologia=a['experiencia']))
    with (COMMON/'matriz-de-cobertura.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';');w.writeheader();w.writerows(rows)
    print(json.dumps(dict(cursos=len(courses),aulas=sum(len(c['aulas']) for c in courses),partes=sum(len(a['partes']) for c in courses for a in c['aulas']),novas=len(bank),curadas=sum(len(x) for x in old.values())),ensure_ascii=False))

if __name__=='__main__':
    # --faixa faisca|explorador|construtor|inventor|arquiteto|visionario|realizador|pais|professores  regera só essa faixa (pais: o curso para pais e responsáveis; professores: o curso para professores e educadores) (--so-faisca = --faixa faisca); com --check, só confere.
    faixa='faisca' if '--so-faisca' in sys.argv else sys.argv[sys.argv.index('--faixa')+1] if '--faixa' in sys.argv else None
    if faixa and faixa not in FLAT2D:sys.exit(f'--faixa aceita {", ".join(FLAT2D)}; as outras faixas regeram com o gerador completo.')
    regerar_faixa(faixa,'--check' in sys.argv) if faixa else main()
