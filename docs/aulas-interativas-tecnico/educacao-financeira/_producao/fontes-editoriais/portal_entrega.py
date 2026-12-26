"""Navegador editorial local, sem dependência de servidor ou alteração da plataforma.
Intenção: a equipe encontra uma faixa, revisa roteiros e inspeciona a trilha inteira.
Domínio: faixas, descoberta, percurso, vídeo, tentativa, retomada e compreensão.
Mundo visual: céu e navy da comunidade, azul de ação, amarelo de descoberta,
verde de conferência; as cinco cores vêm dos tokens e do caderno canônicos.
Assinatura: percurso numerado ligado aos clipes e às três práticas da mesma faixa.
Substituições: lista solta de arquivos -> percurso; métricas genéricas -> entregas
por papel; painel denso -> caderno navegável. Profundidade por superfícies e borda
suave; botões com degrau da comunidade. Nunito/Baloo2; unidade de espaço 4px.
"""
from pathlib import Path
import json,html,base64,markdown,re
from urllib.parse import quote
from visual_educacao import DESIGN,PALETTES,cover_svg
from perfis import PROFILES
from realizador_papeis import profiles_and_courses
from projeto import BASE
from projeto import REPO
def e(s):return html.escape(str(s))
def url(s):return quote(str(s).replace('\\','/'),safe='/.:#?=-&')
CSS='''
@font-face{font-family:Nunito;src:url(data:font/woff2;base64,NUNITO) format('woff2');font-weight:200 1000;font-display:swap}
@font-face{font-family:'Baloo 2';src:url(data:font/woff2;base64,BALOO) format('woff2');font-weight:400 800;font-display:swap}
:root{--ceu:#e9eef6;--papel:#fff;--linha:#d6deea;--tinta:#0f1a33;--secundaria:#46536e;--terciaria:#596783;--navy:#121a30;--acao:#1b5cf3;--degrau:#1343b8;--amarelo:#ffc02e;--verde:#0b7a54;--menta:#dcf0e4;--raio:24px}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:100px}body{margin:0;background:var(--ceu);color:var(--tinta);font:17px/1.65 Nunito,sans-serif}a{color:var(--acao);text-decoration-thickness:1px;text-underline-offset:4px}button,input,textarea{font:inherit}a,button{touch-action:manipulation}a:focus-visible,summary:focus-visible,button:focus-visible{outline:3px solid var(--acao);outline-offset:5px}a:hover{color:var(--degrau)}.shell{max-width:1264px;margin:auto;padding:0 40px 64px}.bar{height:96px;display:flex;align-items:center;justify-content:space-between;gap:24px}.logo{display:block;width:176px;height:64px}.bar a{font-size:14px;font-weight:800}.crumb{color:var(--secundaria);font-size:14px;margin-bottom:20px}.hero{background:var(--navy);color:white;border-radius:32px;padding:44px 48px;position:relative;overflow:hidden;display:grid;grid-template-columns:1fr 260px;gap:24px}.hero h1{font:800 clamp(36px,4vw,60px)/1.05 'Baloo 2',sans-serif;margin:16px 0}.hero p{color:#cbd4e8;max-width:660px;font-size:18px}.hero .tag{color:var(--amarelo);font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:900}.hero-art{width:260px;height:250px;object-fit:cover;border-radius:24px;align-self:center}.hero-art.mascote{object-fit:contain}.hero .btn.secondary{background:#1b2540;color:white;border-color:#46536e}.eyebrow{font-size:13px;letter-spacing:.08em;font-weight:900;text-transform:uppercase;color:var(--secundaria)}h2{font:800 32px/1.2 'Baloo 2',sans-serif;margin:40px 0 12px}h3{font:800 24px/1.2 'Baloo 2',sans-serif;margin:0 0 12px}p{margin:0 0 16px}.lead{max-width:760px;color:var(--secundaria)}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}.btn{display:inline-flex;align-items:center;justify-content:center;text-decoration:none;border:1px solid transparent;border-radius:14px;padding:12px 18px;font-weight:900;font-size:15px;min-height:48px;background:var(--acao);color:white;box-shadow:0 4px 0 var(--degrau);cursor:pointer}.btn:hover{color:white;background:#164cca;transform:translateY(-1px)}.btn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--degrau)}.btn.secondary{background:white;border-color:var(--linha);color:var(--tinta);box-shadow:none}.btn.secondary:hover{background:#eff3f9}.notice{background:var(--papel);border:1px solid var(--linha);border-radius:20px;padding:20px 24px;margin:24px 0;display:flex;gap:16px}.notice b{white-space:nowrap}.notice p{margin:0;color:var(--secundaria);font-size:15px}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:28px 0}.tabs a{padding:8px 16px;border-radius:20px;background:white;text-decoration:none;font-weight:800;font-size:14px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.course-card{background:var(--papel);border:1px solid var(--linha);border-radius:var(--raio);overflow:hidden;display:flex;flex-direction:column}.course-art{height:160px;width:100%;object-fit:cover;object-position:50% 20%;background:#eff3f9}.course-info{padding:24px;flex:1;display:flex;flex-direction:column}.course-info h3{font-size:25px}.course-info p{color:var(--secundaria);font-size:15px}.course-info .actions{margin-top:auto;padding-top:8px}.profile{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:900;color:var(--secundaria);margin-bottom:12px}.dot{width:10px;height:10px;background:var(--perfil,#1b5cf3);border-radius:50%;display:inline-block}.small{font-size:13px;color:var(--terciaria)}.journey{counter-reset:etapa;display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:28px 0}.step{background:white;padding:20px;border:1px solid var(--linha);border-radius:20px;position:relative}.step:before{counter-increment:etapa;content:'0' counter(etapa);display:block;color:var(--acao);font:800 32px/1 'Baloo 2',sans-serif;margin-bottom:12px}.step strong{font-size:15px;display:block}.step p{font-size:13px;color:var(--secundaria);margin:8px 0 0}.step a{font-size:13px;font-weight:900}.panel{background:white;border:1px solid var(--linha);border-radius:var(--raio);padding:28px}.twocol{display:grid;grid-template-columns:1.35fr 1fr;gap:24px;margin-top:24px}.file-row{display:flex;justify-content:space-between;gap:20px;padding:16px 0;border-bottom:1px solid var(--linha);align-items:center}.file-row:last-child{border-bottom:0}.file-row p{margin:0;font-size:14px;color:var(--secundaria)}.file-row a{font-weight:800;font-size:14px}.pills{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.pill{font-size:12px;font-weight:800;padding:5px 10px;background:#eff3f9;border-radius:10px;color:var(--secundaria)}details.topic{background:white;border:1px solid var(--linha);border-radius:20px;margin:16px 0;overflow:hidden}summary{cursor:pointer;padding:20px 24px;font-weight:900;list-style-position:inside}summary:hover{background:#eff3f9}.question{margin:0 24px;padding:24px 0;border-top:1px solid var(--linha)}.question p{max-width:850px}.question .qnumber{font-size:12px;color:var(--secundaria);letter-spacing:.07em;font-weight:900;text-transform:uppercase}.option{border:1px solid var(--linha);border-radius:12px;padding:12px 16px;margin:8px 0;display:flex;gap:12px;max-width:900px}.option b{color:var(--acao)}.answer-space{border:1px dashed #a7b6ce;min-height:64px;border-radius:12px;background:#f8faff}.explanation{background:var(--menta);border-radius:16px;padding:20px;margin-top:12px}.explanation p{margin:0 0 8px}.explanation p:last-child{margin:0}ul{padding-left:24px}li{margin:8px 0}footer{margin-top:48px;padding-top:24px;border-top:1px solid var(--linha);color:var(--secundaria);font-size:13px}.docs-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.doclink{display:block;padding:16px 20px;background:white;border:1px solid var(--linha);border-radius:16px;text-decoration:none;font-weight:800}.prose{max-width:950px}.prose h1{font:800 38px/1.2 'Baloo 2',sans-serif}.prose table{border-collapse:collapse;width:100%;display:block;overflow:auto;font-size:14px}.prose td,.prose th{border:1px solid var(--linha);padding:12px;vertical-align:top;text-align:left}.prose th{background:#eff3f9}.prose pre{white-space:pre-wrap;background:#eff3f9;padding:20px;border-radius:12px}.prose code{font-size:13px;overflow-wrap:anywhere}.prose img{max-width:100%}.skip{position:absolute;left:-10000px}.skip:focus{left:20px;top:10px;background:white;padding:12px;z-index:10}
@media(max-width:900px){.shell{padding:0 24px 48px}.grid{grid-template-columns:1fr 1fr}.hero{padding:32px;grid-template-columns:1fr 180px}.hero-art{width:180px;height:200px}.journey{grid-template-columns:1fr 1fr}.twocol{grid-template-columns:1fr}.notice{display:block}.notice b{display:block;margin-bottom:8px}}@media(max-width:600px){.shell{padding:0 16px 36px}.bar{height:80px}.logo{width:140px}.hero{padding:28px 24px;display:block;border-radius:24px}.hero-art{width:180px;height:130px;display:block;margin:24px auto 0}.hero h1{font-size:38px}.hero p{font-size:16px}.grid,.docs-grid{grid-template-columns:1fr}.course-art{height:180px}.journey{grid-template-columns:1fr}.step{padding:16px 20px}.step:before{float:left;margin-right:16px}.file-row{align-items:flex-start;flex-direction:column;gap:8px}.actions .btn{flex-grow:1}.panel{padding:20px}h2{font-size:28px}.question{margin:0 20px}.notice{padding:20px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}@media print{body{background:white;font-size:11pt}.bar,.tabs,.actions,.btn,.hero-art,footer,.skip{display:none!important}.shell{padding:0}.hero{background:white;color:#0f1a33;padding:0}.hero p,.hero .tag{color:#46536e}.hero h1{font-size:28pt}.hero{display:block}.grid,.twocol{display:block}.course-card,.panel{break-inside:avoid}.notice{border-color:#ccc}.question{break-inside:avoid}.option{padding:8px}.answer-space{min-height:40px}details.topic{display:block!important}details.topic>*{display:block!important}summary{break-after:avoid}}
'''.replace('NUNITO',DESIGN['nunito']).replace('BALOO',DESIGN['baloo'])

def logo():
    p=REPO/'packages/ui/assets/marca/sistema-zero-kids-horizontal-fundo-claro.svg'
    return 'data:image/svg+xml;base64,'+base64.b64encode(p.read_bytes()).decode()

def layout(title,body,depth=0,crumb='',home=None):
    up='../'*depth
    home = home or up+'COMECE-AQUI.html'
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+' • Sistema Zero</title><style>'+CSS+'</style><body><a class="skip" href="#conteudo">Pular para o conteúdo</a><div class="shell"><header class="bar"><a href="'+home+'"><img class="logo" src="'+logo()+'" alt="Sistema Zero Kids"></a><a href="'+home+'#trilhas">Explorar os percursos</a></header>'+('<nav class="crumb" aria-label="Localização"><a href="'+home+'">Educação financeira</a> / '+e(crumb)+'</nav>' if crumb else '')+'<main id="conteudo">'+body+'</main><footer>Sistema Zero • Educação financeira • Pacote editorial local<br>Roteiros de aulas gravadas e materiais de preparação. Vídeos e publicação pendentes.</footer></div></body></html>'

def btn(label,href,secondary=False):return f'<a class="btn{" secondary" if secondary else ""}" href="{url(href)}">{e(label)}</a>'
def art(band):return 'data:image/svg+xml;base64,'+base64.b64encode(cover_svg(band).encode()).decode()
def hero(kicker,title,desc,band=None):
    image=art(band) if band else 'data:image/png;base64,'+base64.b64encode((REPO/'docs/design/zappy-vagalume/mestres/happy.png').read_bytes()).decode()
    return f'<section class="hero"><div><span class="tag">{e(kicker)}</span><h1>{e(title)}</h1><p>{e(desc)}</p></div><img class="hero-art{(" mascote" if not band else "")}" src="{image}" alt="" aria-hidden="true"></section>'

def render_bank(path):
    from ilustrar_atividades import question_scene
    lib=json.loads(path.read_text(encoding='utf-8'));band=lib['ageBand'];tier=lib['difficultyWithinBand'];name=lib['name']
    for correction in [False,True]:
        body=hero('Respostas comentadas' if correction else 'Praticar e compreender',name,'Confira a explicação depois de tentar.' if correction else 'Faça uma situação por vez. Você pode usar os apoios de estudo e voltar à explicação em vídeo.',band)
        body+='<div class="actions">'+btn('Voltar ao percurso','percurso.html',True)+btn('Abrir atividades' if correction else 'Correção após a tentativa',f'{tier}-'+('atividades' if correction else 'mediacao')+'.html',True)+'</div>'
        if lib.get('experiences'):
            body+='<h2>Experimentar esta relação</h2><p class="lead">Atividades experimentais desta biblioteca. A prévia local demonstra os motores; a integração nativa será feita depois da revisão.</p><div class="docs-grid">'+''.join('<a class="doclink" href="'+url(x['prototype'])+'">'+e(x['title'])+' →</a>' for x in lib['experiences'])+'</div><h2>Aplicar e explicar</h2>'
        for n,a in enumerate(lib['activities'],1):
            body+=f'<details class="topic"{(" open" if n==1 else "")}><summary>{n:02d} · {e(a["title"])}</summary>'
            for j,q in enumerate(a['questions'],1):
                body+=f'<section class="question"><p class="qnumber">Situação {j}</p>'
                if band=='faisca' or (band=='explorador' and a['concept'] in ['orcamento','precos','metas','descontos','porcentagem','juros-simples','juros-compostos','credito','inflacao','cdb','bolsa']):body+=question_scene(q,a,band,a['questions'][j-2] if j>1 else None)
                chunks=q.get('spokenInstructionChunks',[q['prompt']]) if band in ['faisca','explorador'] and not correction else [q['prompt']]
                body+='<div class="instruction-sequence" data-steps="'+e(json.dumps(chunks,ensure_ascii=False))+'" data-index="0"><div class="instruction-history"></div><p class="spoken-prompt">'+e(chunks[0])+'</p><button class="btn secondary question-listen" type="button" onclick="readInstruction(this)" aria-label="Ouvir a instrução desta situação"><img src="../../ilustracoes/zappy.png" width="36" height="36" alt=""> Ouvir</button>'
                if len(chunks)>1:body+='<div class="instruction-controls"><button class="btn secondary" onclick="instructionStep(this,-1)" aria-label="Voltar uma instrução">←</button><span class="small instruction-counter">1 / '+str(len(chunks))+'</span><button class="btn secondary" onclick="instructionStep(this,1)" aria-label="Próxima instrução">Próxima instrução →</button></div>'
                body+='</div>'
                if correction:
                    body+='<div class="explanation"><p><strong>'+e(q['correctAnswer'])+'</strong></p><p>'+e(q['explanation'])+'</p></div>'
                    if q.get('rubric'):body+='<ul>'+''.join('<li>'+e(r)+'</li>' for r in q['rubric'])+'</ul>'
                elif q['responseType']=='choice':body+=''.join(f'<div class="option"><b>{chr(65+i)}</b><span>{e(o)}</span></div>' for i,o in enumerate(q['options']))
                else:body+='<p class="small">'+('Resposta em '+e(q.get('unit','')) if q['responseType']=='numeric' else 'Responda por fala, desenho, demonstração ou escrita.')+'</p><div class="answer-space" aria-hidden="true"></div>'
                if correction and q.get('reflection'):body+='<p class="small">'+e(q['reflection'])+'</p>'
                body+='</section>'
            body+='</details>'
        body+='<style>.question-illustration,.question>.cena-didatica{display:block;width:100%;height:auto;margin:12px 0 24px}.question-listen{margin:0 0 16px}.instruction-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px}.instruction-history{color:var(--secundaria);font-size:16px}.instruction-history p{margin:0 0 8px}.spoken-prompt{font-size:'+('22' if band=='faisca' else '19' if band=='explorador' else '17')+'px}</style><script>function instructionStep(button,delta){if(window.speechSynthesis)window.speechSynthesis.cancel();const box=button.closest(".instruction-sequence"),steps=JSON.parse(box.dataset.steps);let i=Math.max(0,Math.min(steps.length-1,Number(box.dataset.index)+delta));box.dataset.index=i;box.querySelector(".spoken-prompt").textContent=steps[i];const history=box.querySelector(".instruction-history");history.replaceChildren(...steps.slice(0,i).map(t=>{const p=document.createElement("p");p.textContent=t;return p}));box.querySelector(".instruction-counter").textContent=(i+1)+" / "+steps.length}function readInstruction(button){if(!window.speechSynthesis)return;window.speechSynthesis.cancel();const text=button.previousElementSibling.textContent;const speech=new SpeechSynthesisUtterance(text);speech.lang="pt-BR";speech.rate=.95;window.speechSynthesis.speak(speech)}</script>'
        if band in ['faisca','explorador']:body+='<p class="small">Prévia local: áudio do navegador. A produção usará os textos revisados na voz do Zappy no ElevenLabs.</p>'
        target=path.parent/(tier+('-mediacao' if correction else '-atividades')+'.html')
        target.write_text(layout(name,body,2,name),encoding='utf-8',newline='\n')

def render_assessment(path, destination=None):
    data = json.loads(path.read_text(encoding='utf-8'))
    band = data['ageBand']
    local = destination is not None
    destination = destination or path.parent
    stem = '' if local else f'{band}-'
    home = '../../educacao-financeira/index.html' if local else None
    back = '../index.html' if local else f'../treinamento/{band}/percurso.html'
    for correction in [False, True]:
        title = 'Correção comentada' if correction else data['publicName']
        guide = (f'Leia depois da tentativa. A correção em papel vale até {data["maximumPoints"]} pontos.' if correction else
                 'Escolha uma das cinco alternativas. Você pode voltar a uma questão antes de entregar.')
        if not correction and band != 'realizador':
            guide += ' Para ensaiar as condições da OLITEF, faça a tentativa sem consulta ou calculadora.'
        body = hero('Revisão final', title,
                    f'{len(data["questions"])} questões. Tempo sugerido: {data["durationMinutes"]} minutos. ' + guide, band)
        body += '<div class="actions">' + btn('Voltar ao percurso', back, True)
        link = 'simulado' if correction else 'correcao'
        body += btn('Tentativa' if correction else 'Correção depois de responder', stem+link+'.html', True)
        body += '</div><div class="panel" style="margin-top:28px">'
        for i, q in enumerate(data['questions'], 1):
            body += f'<section class="question"><h2 class="qnumber">Questão {i:02d}</h2><p>{e(q["prompt"])}</p>'
            if correction:
                body += f'<p class="small">{q["points"]} pontos</p>'
                letter = chr(65+q['options'].index(q['correctAnswer']))
                body += f'<div class="explanation"><p><strong>{letter}. {e(q["correctAnswer"])}</strong></p><p>{e(q["explanation"])}</p></div>'
            else:
                body += ''.join(f'<div class="option"><b>{chr(65+j)}</b><span>{e(o)}</span></div>'
                                for j, o in enumerate(q['options']))
            body += '</section>'
        body += '</div>'
        name = stem + ('correcao' if correction else 'simulado') + '.html'
        (destination/name).write_text(layout(title, body, 1, title, home), encoding='utf-8', newline='\n')


def render_young_challenge(path, destination=None):
    data = json.loads(path.read_text(encoding='utf-8'))
    title = data['publicName']
    body = hero('Faísca', title, 'Leia, observe e deixe a criança escolher. Sem nota ou limite de tempo.', 'faisca')
    for i, q in enumerate(data['questions'], 1):
        body += f'<section class="panel" style="margin-top:20px"><h2>Situação {i}</h2><p>{e(q["prompt"])}</p>'
        if q.get('visualCards'):
            body += '<ul>' + ''.join(f'<li>{e(label)}: {e(value)}</li>' for label, value in q['visualCards']) + '</ul>'
        body += ''.join(f'<div class="option"><b>{chr(65+j)}</b><span>{e(o)}</span></div>'
                        for j, o in enumerate(q['options']))
        body += f'<details><summary>Conferir depois da escolha</summary><p>{e(q["correctAnswer"])} {e(q["explanation"])}</p></details></section>'
    home = '../../educacao-financeira/index.html' if destination is not None else None
    output = destination or path.with_suffix('.html')
    output.write_text(layout(title, body, 1, 'Faísca', home), encoding='utf-8', newline='\n')


def generate():
    core=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'));pairs=list(zip(PROFILES,core))+profiles_and_courses()
    counts=json.loads((BASE/'treinamento/contagens.json').read_text(encoding='utf-8'))['counts']
    # Intenção: localizar cada público e reconhecer imediatamente curso, prática e consulta.
    cards=[]
    for p,c in pairs:
        band=p['slug'];folder=BASE/'treinamento'/band;folder.mkdir(exist_ok=True)
        shared=c.get('foundationModule');own=len(c['lessons']);total=own+(14 if shared else 0)
        card=f'<article class="course-card" style="--perfil:{PALETTES[band][1]}"><img class="course-art" src="{art(band)}" alt=""><div class="course-info"><div class="profile"><span class="dot"></span>{e(p["name"])} · {e(p["ages"].split(";")[0])}</div><h3>{e(p["title"])}</h3><p>{e(p["promise"])}</p><div class="pills"><span class="pill">{total} aulas em vídeo</span><span class="pill">'+('Fundamentos + formação do papel' if shared else 'Três dificuldades de prática')+'</span></div><div class="actions">'+btn('Explorar percurso',f'treinamento/{band}/percurso.html')+'</div></div></article>'
        cards.append(card)
        body=hero(p['name'],p['title'],p['promise'],band)
        body+='<div class="notice"><b>Produção das aulas</b><p>'+('Veja os dois vídeos de cada aula e experimente a atividade na tela.' if band=='faisca' else 'Os roteiros estão escritos. Os vídeos ainda serão gravados. O aluno terá aulas em vídeo; as apostilas são consultas opcionais.')+'</p></div>'
        body+='<nav class="tabs" aria-label="Neste percurso"><a href="#aulas">Aulas</a><a href="#pratica">Prática</a>'+('' if band=='faisca' else '<a href="#consulta">Apostila</a>')+'<a href="#revisao">Revisão final</a></nav>'
        if not shared:
            body+='<div class="journey"><div class="step"><strong>Aprender</strong><p>'+str(own)+' aulas teóricas</p><a href="#aulas">Ver os roteiros</a></div>'
            for tier,label in [('basico','Básico'),('intermediario','Intermediário'),('avancado','Avançado')]:body+=f'<div class="step"><strong>{label}</strong><p>{counts[band][tier]} questões e passos</p><a href="{tier}-atividades.html">Abrir atividades</a></div>'
            body+='<div class="step"><strong>Revisar</strong><p>'+('Desafio de compreensão' if band=='faisca' else 'Simulado e retomada')+'</p><a href="#revisao">Ver avaliação</a></div></div>'
        body+='<h2 id="aulas">As aulas em vídeo</h2><p class="lead">Roteiros integrais para produção, com explicação, exemplos e direção visual.</p><div class="panel">'
        if shared:body+='<div class="notice"><b>Módulo 1 · Fundamentos</b><p>14 aulas / 28 partes financeiras comuns aos três cursos adultos, até o Ensino Médio. Acessar o <a href="../realizador/percurso.html#aulas">módulo de fundamentos</a>. A mesma gravação será reutilizada.</p></div><h3>Módulo 2 · Formação específica</h3>'
        for i,l in enumerate(c['lessons'],1):
            body+=f'<div class="file-row"><div><strong>{i:02d} · {e(l["title"])}</strong><p>'+e(' · '.join(a['title'] for a in l['parts']))+'</p></div><a href="'+url(f'../../cursos/{band}/{l["key"]}.roteiro.html')+'">Revisar roteiro →</a></div>'
            md=(BASE/'cursos'/band/f'{l["key"]}.roteiro.md').read_text(encoding='utf-8')
            (BASE/'cursos'/band/f'{l["key"]}.roteiro.html').write_text(layout(l['title'],'<article class="panel prose">'+markdown.markdown(md,extensions=['tables','fenced_code'])+'</article>',2,l['title']),encoding='utf-8',newline='\n')
        body+='</div><h2 id="pratica">Praticar o que foi explicado</h2>'
        if shared:
            body+='<p class="lead">Os fundamentos usam as três bibliotecas adultas. A formação do papel acrescenta 36 estudos de caso, com respostas e critérios próprios.</p><div class="actions">'+btn('Prática de fundamentos','../realizador/percurso.html#pratica')+btn('Estudos de caso do papel','formacao-atividades.html',True)+btn('Mediação dos casos','formacao-mediacao.html',True)+'</div>'
            items=json.loads((BASE/'cursos'/band/'atividades-de-formacao.json').read_text(encoding='utf-8'))['activities']
            for correction in [False,True]:
                section=hero(p['name'],'Casos para '+('conferir e retomar' if correction else 'praticar o acompanhamento'),p['title'],band)
                for tier in ['basico','intermediario','avancado']:
                    section+='<h2>'+e({'basico':'Básico','intermediario':'Intermediário','avancado':'Avançado'}[tier])+'</h2>'
                    for a in [a for a in items if a['difficultyWithinBand']==tier]:
                        section+='<details class="topic"><summary>'+e(a['title'])+'</summary><div class="question"><p>'+e(a['prompt'])+'</p><button class="btn secondary" onclick="readInstruction(this)" aria-label="Ouvir esta situação">Ouvir</button>'
                        if correction:section+='<div class="explanation"><p><b>'+e(a['expectedAnswer'])+'</b></p><p>'+e(a['explanation'])+'</p><p><b>Caso de referência:</b> '+e(a['modelCase'])+'</p></div><ul>'+''.join('<li>'+e(x)+'</li>' for x in a['rubric'])+'</ul>'
                        else:section+='<div class="answer-space" aria-hidden="true"></div>'
                        section+='</div></details>'
                section+='<p class="small">Nesta prévia, Ouvir usa a voz do navegador. A voz do Zappy será produzida no ElevenLabs.</p><script>function readInstruction(b){if(!window.speechSynthesis)return;window.speechSynthesis.cancel();const s=new SpeechSynthesisUtterance(b.previousElementSibling.textContent);s.lang="pt-BR";window.speechSynthesis.speak(s)}</script>'
                (folder/('formacao-'+('mediacao' if correction else 'atividades')+'.html')).write_text(layout(p['title'],section,2,p['name']),encoding='utf-8',newline='\n')
        else:
            body+='<p class="lead">Básico: reconhecer e construir a base. Intermediário: aplicar. Avançado: combinar, justificar e conferir uma condição nova.</p><div class="actions">'+''.join(btn(label,f'{tier}-atividades.html',tier!='basico') for tier,label in [('basico','Básico'),('intermediario','Intermediário'),('avancado','Avançado')])+'</div>'
        if band!='faisca':body+='<h2 id="consulta">Apostila para consultar</h2><p class="lead">Material opcional com ideias essenciais e exemplos dos vídeos. Word editável e PDF diagramado.</p><div class="actions">'+btn('Abrir PDF',f'../../pdf/Apostila-Educacao-Financeira-{p["name"]}.pdf')+btn('Abrir Word',f'../../documentos/Apostila-Educacao-Financeira-{p["name"]}.docx',True)+'</div>'
        body+='<div class="actions">'+btn('Cartões de consulta','cartoes-consulta.html',True)+'</div>'
        body+='<h2 id="revisao">Revisão final</h2>'
        if shared:body+='<p class="lead">Revise um plano de acompanhamento ou de ensino usando os casos avançados. Para verificar os próprios fundamentos financeiros, use a revisão final da trilha adulta.</p>'
        elif band=='faisca':body+='<p class="lead">Desafio oral e visual de seis situações, sem nota e sem tempo de prova. Um adulto pode ler e operar seguindo a escolha da criança.</p>'+btn('Abrir desafio','../../avaliacoes/faisca-desafio.html',True)
        else:
            assess=band
            body+='<p class="lead">'+('Percurso único até o Ensino Médio: simulado final com situações da vida adulta, sem selecionar série. Os demais conjuntos podem ser usados como revisão complementar.' if band=='realizador' else 'Tentativa reservada, com correção comentada depois. A participação oficial segue a etapa escolar e o regulamento.')+'</p><div class="actions">'+btn('Abrir simulado',f'../../avaliacoes/{assess}-simulado.html')+btn('Correção após a tentativa',f'../../avaliacoes/{assess}-correcao.html',True)+'</div>'
            if band=='realizador':body+='<div class="pills">'+''.join(f'<a class="pill" href="../../avaliacoes/{b}-simulado.html">Revisão complementar · {label}</a>' for b,label in [('explorador','Anos Iniciais'),('inventor','N1'),('arquiteto','N2')])+'</div>'
        (folder/'percurso.html').write_text(layout(p['title'],body,2,p['name']),encoding='utf-8',newline='\n')
    for path in (BASE/'treinamento').glob('*/*.json'):
        if path.stem in ['basico','intermediario','avancado']:render_bank(path)
    from simulados import LEVELS
    for band in LEVELS:
        render_assessment(BASE/'avaliacoes'/f'{band}.json')
    render_young_challenge(BASE/'avaliacoes/faisca-desafio.json')
    home=hero('Sistema Zero • Cursos e trilhas','Educação financeira','Aprender a olhar, comparar e compreender. Uma preparação completa em vídeo, com prática progressiva para cada perfil.')
    home+='<div class="notice"><b>Pacote para produção</b><p>Roteiros e materiais escritos para 9 cursos. As aulas serão em vídeo; gravação, integração e publicação são etapas seguintes. OLITEF é a referência interna de preparação.</p></div>'
    home+='<nav class="tabs" aria-label="Nesta página"><a href="#trilhas">Crianças e adolescentes</a><a href="#adultos">Três cursos adultos</a><a href="#equipe">Documentos da equipe</a></nav><h2 id="trilhas">Um percurso para cada faixa</h2><p class="lead">Explicação em vídeo → prática básica → intermediária → avançada → revisão final. A volta ao vídeo continua disponível.</p><div class="grid">'+''.join(cards[:6])+'</div>'
    home+='<h2 id="adultos">Três cursos para o público adulto</h2><p class="lead">A base financeira é comum. O estudante se prepara até o Ensino Médio; famílias aprendem a acompanhar; educadores aprendem a ensinar e avaliar.</p><div class="grid">'+''.join(cards[6:])+'</div>'
    home+='<h2>Experiências para compreender</h2><p class="lead">Montar, comparar, testar e explicar: seis motores didáticos com casos por faixa, ligados às bibliotecas.</p><div class="actions">'+btn('Explorar as experiências','experiencias/laboratorio.html')+'</div>'
    home+='<h2 id="equipe">Pesquisa e organização pedagógica</h2><p class="lead">Fontes oficiais, cobertura, produção e limites documentados para revisão.</p><div class="docs-grid">'
    for stem,label in [('00-Projeto-pedagogico','Projeto pedagógico'),('01-Estudo-das-fontes','Estudo das fontes oficiais'),('02-Matriz-de-conteudos','Matriz de conteúdos por faixa'),('03-Bibliotecas-e-trilhas','Bibliotecas e integração'),('04-Mapa-das-questoes-oficiais','Mapa de 165 questões oficiais'),('05-Realizador-tres-cursos','Três cursos para o público adulto'),('06-Cobertura-e-verificacao','Cobertura e verificações')]:home+=f'<a class="doclink" href="{stem}.html">{label} →</a>'
    home+='<a class="doclink" href="07-Experiencias-e-tecnologia.html">Experiências, didática e tecnologia →</a><a class="doclink" href="08-Adequacao-por-perfil-e-voz.html">Apresentação por perfil e voz →</a><a class="doclink" href="09-Linguagem-e-conversa.html">Linguagem e tom de conversa →</a></div><div class="notice"><b>Anos Iniciais</b><p>Estrutura e macrotemas confirmados no regulamento de 2027. Os microtemas foram adaptados pedagogicamente do acervo disponível; não foi localizado um caderno público específico desse novo nível na consulta registrada.</p></div>'
    (BASE/'COMECE-AQUI.html').write_text(layout('Educação financeira',home),encoding='utf-8',newline='\n')
    for path in BASE.glob('0[0-9]-*.md'):
        body='<article class="panel prose">'+markdown.markdown(path.read_text(encoding='utf-8'),extensions=['tables','fenced_code'])+'</article>'
        path.with_suffix('.html').write_text(layout(path.stem[3:],body,0),encoding='utf-8',newline='\n')
    print('Portal, nove percursos, 21 bibliotecas, casos adultos e avaliações gerados.')

if __name__=='__main__':generate()
