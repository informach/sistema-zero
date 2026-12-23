"""Reconstrói derivados a partir dos JSONs canônicos de cada público.

python .../construir.py preparar | derivados | documentos | distribuir
Renderizações pesadas pertencem ao workflow remoto.
"""
from pathlib import Path
import json,shutil,sys,os
from projeto import BASE,REPO,COMMON,TARGETS

def save(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')

def copy(source,target):
    if source.is_file():target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source,target)

def prepare():
    BASE.mkdir(parents=True,exist_ok=True)
    for name in ['autoria','apostilas','documentos','pdf','avaliacoes','treinamento','cursos','pesquisa','planejamento-bibliotecas','audio-zappy','experiencias','ilustracoes']:(BASE/name).mkdir(exist_ok=True)
    for name in ['design-repositorio.json','contratos-didaticos.json']:copy(COMMON/'_producao'/name,BASE/'autoria'/name)
    for f in Path(__file__).parent.glob('*.py'):copy(f,BASE/'autoria'/f.name)
    copy(Path(__file__).with_name('simulados-conceitos.txt'), BASE/'autoria/simulados-conceitos.txt')
    for f in (COMMON/'_producao/fontes').glob('*'):copy(f,BASE/'autoria/fontes'/f.name)
    for name in ['ilustracoes','pesquisa','planejamento-bibliotecas','experiencias']:
        for f in (COMMON/name).glob('*'):copy(f,BASE/name/f.name)
    for f in (COMMON/'orientacoes').glob('0[0-9]-*.md'):copy(f,BASE/f.name)
    copy(COMMON/'README.md',BASE/'README.md')
    courses=[]
    for band,folder in TARGETS.items():
        course=json.loads((folder/'roteiros/curso.json').read_text(encoding='utf-8'));courses.append(course)
        (BASE/'cursos'/band).mkdir(exist_ok=True);(BASE/'treinamento'/band).mkdir(exist_ok=True)
        for f in (folder/'roteiros').glob('*'):copy(f,BASE/'cursos'/band/f.name)
        for f in (folder.parent/'bibliotecas/educacao-financeira').glob('*'):copy(f,BASE/'treinamento'/band/f.name)
        copy(folder.parent/'bibliotecas/educacao-financeira/atividades-de-formacao.json',BASE/'cursos'/band/'atividades-de-formacao.json')
        copy(folder/'roteiros/README-producao.md',BASE/'cursos'/band/'producao.md')
        course_name=('Pais e responsáveis' if band=='realizador-responsaveis' else 'Professores e educadores' if band=='realizador-educadores' else {'faisca':'Faísca','visionario':'Visionário'}.get(band,band.capitalize()))
        copy(folder/'apostila.pdf',BASE/'pdf'/('Apostila-Educacao-Financeira-'+course_name+'.pdf'))
        copy(folder/'apostila.docx',BASE/'documentos'/('Apostila-Educacao-Financeira-'+course_name+'.docx'))
        for src,dst in [('simulado.json',band+'.json'),('simulado.md',band+'-simulado.md'),('correcao.md',band+'-correcao.md')]:copy(folder/'avaliacao'/src,BASE/'avaliacoes'/dst)
    for ext in ['json','md','html']:copy(TARGETS['faisca']/'avaliacao'/('desafio-final.'+ext),BASE/'avaliacoes'/('faisca-desafio.'+ext))
    copy(TARGETS['realizador']/'avaliacao/configuracao.json',BASE/'avaliacoes/encaminhamento-realizador.json')
    save(BASE/'autoria/cursos-compilados.json',courses[:7]);save(BASE/'autoria/cursos-realizador-papeis.json',courses[7:])
    save(BASE/'avaliacoes/catalogo-reservado.json',[json.loads((BASE/'avaliacoes'/(b+'.json')).read_text(encoding='utf-8')) for b in ['explorador','construtor','inventor','arquiteto','visionario','realizador']])
    banks=[json.loads((BASE/'treinamento'/b/(tier+'.json')).read_text(encoding='utf-8')) for b in list(TARGETS)[:7] for tier in ['basico','intermediario','avancado']]
    save(BASE/'treinamento/catalogo.json',banks)
    counts={b:{tier:sum(len(a['questions']) for lib in banks if lib['ageBand']==b and lib['difficultyWithinBand']==tier for a in lib['activities']) for tier in ['basico','intermediario','avancado']} for b in list(TARGETS)[:7]}
    save(BASE/'treinamento/contagens.json',dict(questions=sum(sum(c.values()) for c in counts.values()),libraries=len(banks),counts=counts))
    print('Construção preparada com nove cursos e 21 bancos canônicos.')

def derivatives():
    import markdown,html
    from visual_educacao import DESIGN
    from ampliar_bibliotecas import write_views
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))+json.loads((BASE/'autoria/cursos-realizador-papeis.json').read_text(encoding='utf-8'))
    for c in courses:
        folder=BASE/'cursos'/c['profile']
        for lesson in c['lessons']:
            md=['# '+lesson['title'],'','Fonte de produção. A aula do aluno acontece em vídeo.',''];voice=[]
            if c['profile'] in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'):md[2]='Fonte de produção. Depois dos dois vídeos, a criança participa da seção Faça você.'
            if c['profile'] in ('realizador-responsaveis', 'realizador-educadores'):md[2]='Fonte de produção. A aula combina videoaulas e prática no player.'
            if c['profile'] in ('arquiteto', 'visionario', 'realizador'):md[2]=md[2].replace('a criança', 'o estudante')
            for i,part in enumerate(lesson['parts'],1):
                paragraphs=part['script'].split('\n\n')
                anchors=[p.split('. ')[0].rstrip('.') for p in paragraphs]
                # Os pais e os educadores têm Na tela próprio, montado das cenas do storyboard (producao-flat2d de cada formação).
                if c['profile'] not in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador', 'realizador-responsaveis', 'realizador-educadores'):
                    part['screenDirection']=' '.join('No "'+a+'", destacar somente os objetos, dados e a relação deste trecho [na edição: uma representação por vez].' for a in anchors)
                # voiceTags (opcional, hoje na Faísca, no Explorador e no Construtor): uma direção de voz por parágrafo da fala.
                tags=part.get('voiceTags')
                if tags is not None and len(tags)!=len(paragraphs):raise ValueError('voiceTags fora do número de parágrafos: '+part['key'])
                part['audioScript']='\n\n'.join(((tags[n]+' ') if tags else ('[curious] ' if n==0 else '[engaging, conversational voice] '))+p for n,p in enumerate(paragraphs))
                if part.get('presentationPlan'):part['presentationPlan']['visualBeats']=anchors
                md += ['## Parte '+str(i)+'. '+part['title'],'','**Objetivo:** '+part['objective'],'','**Clipe:** `'+part['key']+'`','','**Na tela:** '+part['screenDirection'],'','**Fala para ElevenLabs:**','','```text',part['audioScript'],'```','']
                voice.append(part['audioScript'])
            source='\n'.join(md);(folder/(lesson['key']+'.roteiro.md')).write_text(source,encoding='utf-8')
            (folder/(lesson['key']+'.elevenlabs.txt')).write_text('\n\n[long pause]\n\n'.join(voice),encoding='utf-8')
            page='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+html.escape(lesson['title'])+'</title><style>'+DESIGN['css']+'body{padding:24px}main{max-width:900px;margin:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere}p{line-height:1.6}</style><main>'+markdown.markdown(source,extensions=['fenced_code','tables'])+'</main></html>'
            (folder/(lesson['key']+'.roteiro.html')).write_text(page,encoding='utf-8')
        save(folder/'curso.json',c)
    save(BASE/'autoria/cursos-compilados.json',courses[:7]);save(BASE/'autoria/cursos-realizador-papeis.json',courses[7:])
    for path in (BASE/'treinamento').glob('*/*.json'):
        if path.stem in ['basico','intermediario','avancado']:write_views(json.loads(path.read_text(encoding='utf-8')),path)
    from cartoes_consulta import generate as cards
    from zappy_falas import generate as voices
    from visual_por_faixa import generate as books
    from portal_entrega import generate as portal
    from experiencias import generate as experiences
    experiences(json.loads((BASE/'experiencias/atividades-experimentais.json').read_text(encoding='utf-8')))
    cards();voices();books();portal()
    from acessibilidade import finish_html
    for path in BASE.rglob('*.html'):
        path.write_text(finish_html(path.read_text(encoding='utf-8')),encoding='utf-8')
    print('Derivados de roteiro, voz, consulta, livros e portal atualizados.')

if __name__=='__main__':
    action=sys.argv[1] if len(sys.argv)>1 else 'preparar'
    if action=='preparar':prepare()
    elif action=='derivados':derivatives()
    elif action=='documentos':
        from gerar_word_final import generate_word,admin_documents
        generate_word();admin_documents()
    elif action=='distribuir':
        from organizar_repositorio import generate
        generate()
    else:raise SystemExit('Etapa desconhecida: '+action)
