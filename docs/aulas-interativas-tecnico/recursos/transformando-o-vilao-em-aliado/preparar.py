"""Gera só a autoria local. O texto, a intenção de voz e a direção visual vêm juntos de aulas-*.txt."""
import json
from base64 import b64encode
import re
import sys
from pathlib import Path
from html import escape

from ilustracoes import icone, trilhas, D, CSS
from materiais import montar_caderno

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
SLUG = HERE.name
OUT = ROOT / 'docs/aulas-interativas/pais' / SLUG
PROD = OUT / 'producao-flat2d'
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from elenco_pais import conferir_criancas, conferir_zappy, linha_da_voz, lotes

TITLE = 'Transformando o vilão em aliado'
def svg(path):
    return 'data:image/svg+xml;base64,'+b64encode((ROOT/path).read_bytes()).decode()

def fonts():
    result=''
    for font in ['nunito','baloo2']:
        src=(ROOT/'packages/studio/src/official-extensions/gameUiFonts'/(font+'.ts')).read_text(encoding='utf8')
        data=''.join(re.findall(r"'([A-Za-z0-9+/=]+)'",src.split('base64:',1)[1]))
        assert data.startswith('d09GM') and len(data)>15000
        family='Nunito' if font=='nunito' else 'Baloo 2'
        result+=f"@font-face{{font-family:'{family}';src:url(data:font/woff2;base64,{data}) format('woff2');font-weight:400 800}}"
    return result

FONT=fonts()

def estilo_familia(n):
    # A prática também abre como documento independente, sem herdar o CSS do player.
    estilo=(HERE/'pratica-familia.css').read_text(encoding='utf8')
    estilo+='\n'+(HERE/'familia.css').read_text(encoding='utf8')
    if n==1: estilo+='\n'+(HERE/'mapa-interesses.css').read_text(encoding='utf8')
    paleta=(ROOT/'packages/ui/src/styles/palettes/community.css').read_text(encoding='utf8')
    base=paleta.split('[data-sz-palette="blue"]',1)[0]
    valores=dict(re.findall(r'(--sz-[\w-]+):\s*([^;]+);',base))
    usados=sorted(set(re.findall(r'var\((--sz-[\w-]+)\)',estilo)))
    tema=':root{'+''.join(token+':'+valores[token]+';' for token in usados)+'}'
    return tema+'\n'+estilo
CAST=['helena','debinha-crianca','dede-inventor','dede-inventor','julio','debinha-crianca','helena','helena']
# As chaves novas impedem que o editor ligue uma tomada antiga a um roteiro diferente.
KEYS=['cozinha fogo curiosidade','mochila mudanca ajuda','curva desenho escolha',
      'avioes historia conferir','antes rodada vinculo','interesse recado truque',
      'filhote pistas instrucoes','rotina convite semana']
RETIRED = ['video-a1-tres-usos para-casa-a1 quiz-a1 video-a1-passeio video-a1-cuidados video-a1-ferramenta video-a1-mercado video-a1-lapis video-a1-aviao', 'video-a2-por-dentro video-a2-autoria para-casa-a2 quiz-a2',
           'video-a3-rotina video-a3-caminho video-a3-erro para-casa-a3 quiz-a3',
           'video-a4-interesse video-a4-escola para-casa-a4 quiz-a4', 'video-a5-suporte para-casa-a5 quiz-a5',
           'video-a6-conversa video-a6-primeiro-passo perguntas-a6 presente certificado quiz-a6', '']
TAGS = {'o':'upbeat, welcoming voice','e':'engaging, energetic, conversational voice',
        'p':'pleased, lively voice','c':'confident, clear, unhurried voice','w':'warmly',
        't':'thoughtful','i':'interested, animated voice','?':'curious','j':'warmly','b':'excited','d':'thoughtful','z':'curious'}
GUEST = {'j':'julio','b':'debinha-crianca','d':'dede-inventor','z':'zappy'}
REMIND = [
    'Guarde uma cena da sua casa. O que o seu filho quis mostrar, contar ou repetir? Se ainda não sabe, só observe na próxima vez que estiverem juntos.',
    'Dê uma pista que deixe uma decisão com seu filho. Espere e observe se ele quer mais ajuda.',
    'Complete “Eu vi meu filho...” com um detalhe que você viu ou ouviu, sem adivinhar a intenção.',
    'Veja o que ele quer mostrar. Comente uma coisa que chamou sua atenção e escute. Se ele quiser ouvir o vídeo, espere.',
    'Confira idade, contato e compras. Combinem a saída antes da partida. Depois, se ele quiser, ouça o que tentou.',
    'Pense no que ele gosta de fazer com o assunto preferido dele. Ofereça uma escolha pequena e deixe a ideia nas mãos dele.',
    'Escolha um esconderijo e teste duas pistas. Ouça por que o outro jogador escolheu aquela carta antes de mudar a regra.',
    'Volte a uma cena real. Escolha um ajuste, dê espaço para a resposta e decida o que manter, mudar ou deixar para outro dia.',
]
def put(path, content):
    path.parent.mkdir(exist_ok=True, parents=True)
    if not isinstance(content,str):
        content=json.dumps(content,ensure_ascii=False,indent=2)
    path.write_text(content.rstrip()+'\n', encoding='utf8', newline='\n')

def trechos(lines):
    """A tela pertence à fala seguinte. Uma faixa mantém a ação em andamento."""
    pending=None
    for line in lines:
        if line.startswith('>'):
            assert pending is None,line
            role,style,title,asset,focus=line[1:].split('|')
            assert focus in ('Dedé','Debinha','Helena')
            assert style in ('tela','faixa') and len(title.split())<=6,title
            pending=dict(funcao=role,tipo=style,texto=title,arte=asset,foco=focus,
                         segundos=round(max(1.8,min(3.1,0.75+len(title)/14)),1))
        else:
            yield pending,line
            pending=None
    assert pending is None

def scene(n, j, cid, part):
    head,*lines = part.splitlines()
    title,goal,place,obj = head.split('|')
    rows=[]; camera=[]; events=[]; voice=[]; cues=[]; acting=[]
    cast=['helena']
    for name,who in [('Júlio','julio'),('Dedé','dede-inventor'),('Debinha','debinha-crianca'),('Zappy','zappy')]:
        # A memória da família é narrada em primeira pessoa. Citar o filho não o põe em cena.
        if cid!='video-a3-historia' and name in part: cast.append(who)
    lines=list(trechos(lines))
    cards=[]
    for ix,(card,line) in enumerate(lines):
        prefix,body=line.split(' ',1)
        say,img=body.split('|')
        # As aspas separam os exemplos na leitura. A locução e suas âncoras usam o mesmo texto limpo.
        assert say.count('“')==say.count('”'),say
        for excerpt in re.findall('“([^”]+)”',say):
            acting.append(f'- Linha {ix+1}. “{excerpt}”')
        say=say.replace('“','').replace('”','')
        assert not re.search(r'[!?]\.',say),say
        prefix,framing=prefix.split('@')
        key=prefix[0]
        pause=int(prefix[1:]) if key=='?' else 0
        actor=GUEST.get(key)
        if actor and actor not in cast: cast.append(actor)
        if actor: assert '“' not in body.split('|')[0]
        tag='['+('curious' if actor and say.endswith('?') else TAGS[key])+']'
        voice.append(tag+' '+say+(' [short pause]' if pause else ''))
        anchor=say if actor or pause else re.split(r'(?<=[.!?]) ',say)[0]
        if len(anchor.split())<4 and not actor and not pause:
            anchor=' '.join(re.split(r'(?<=[.!?]) ',say)[:2])
        # Plano escolhido por fala, independente do vocabulário da descrição.
        plan={'m':'medio-da-professora','c':'conjunto','p':'proximo',
              'd':'detalhe','s':'superior','x':'comparacao'}[framing]
        if actor: assert plan=='proximo',cid
        if pause and ix<len(lines)-1: assert plan==camera[-1]['plano'],cid
        shot=dict(ancora=anchor,plano=plan)
        if plan in ('proximo','detalhe'): shot['alvo']=actor or obj
        if not pause or ix==len(lines)-1:
            if not camera or (plan,shot.get('alvo'))!=(camera[-1]['plano'],camera[-1].get('alvo')):
                camera.append(shot)
        if card:
            role=card['funcao']
            card.update(ancora=anchor,linha=ix+1)
            cards.append(card)
            label='Transição' if card['tipo']=='tela' else 'Faixa'
            label+=f" “{card['texto']}” ({card['segundos']} s)"
            if n==1 and key=='o':
                img+=' Após a identificação, '+label.lower()[:1]+label[1:]+'.'
            else:
                img=label+'. '+img
        direto=plan=='medio-da-professora' or cards[-1]['foco']=='Helena'
        if not direto and not actor:
            for who in ('julio',{'Dedé':'dede-inventor','Debinha':'debinha-crianca'}[cards[-1]['foco']]):
                if who not in cast: cast.append(who)
        pose='escuta' if pause or actor else 'palma' if key=='o' else 'pensar' if key=='t' else 'apresentar'
        expr='curiosa' if pause or actor else 'satisfeita' if key=='p' else 'atencao' if key=='c' else 'neutra'
        h=dict(ancora=anchor,alvo='helena',pose=pose,expressao=expr)
        if pause: h['pausaS']=pause
        if not actor: events.append(h)
        if actor:
            events.append(dict(ancora=anchor,alvo=actor,pose='falando',tom=tag))
        if not pause or ix==len(lines)-1:
            mech='comparar-lado-a-lado' if plan=='comparacao' else 'trajeto' if ' de 0 a ' in img else 'troca-de-estado' if ix else 'aparecer'
            events.append(dict(ancora=anchor,alvo=obj,mecanismo=mech,detalhe=img))
        stop='Tudo, sem pista ou som' if pause else 'Cenário e objetos fora do gesto' if not actor else 'Boca dos ouvintes'
        action={'julio':'Júlio','dede-inventor':'Dedé','debinha-crianca':'Debinha','zappy':'Zappy'}[actor]+' fala. Só a boca de quem fala se move.' if actor else ('Helena em '+pose+', '+expr if direto else 'Helena narra fora de quadro. Júlio e '+cards[-1]['foco']+' em cena')
        if pause: img+=' Pausa de '+str(pause)+' s após a fala.'
        rows.append(f'| {ix+1} | “{anchor}” | {plan} | {img} | {action} | {stop} | {role} |')
        cues.append(f'No "{anchor}", [na edição: {img}]')
    raw='\n\n'.join(voice)
    speech=re.sub(r'\s+',' ',re.sub(r'\[.*?\]','',raw)).strip()
    d=round(len(speech)/13.5+sum(ev.get('pausaS',0) for ev in events))
    clip=dict(clipe=cid,aula=n,titulo=title,duracaoEstimadaS=d,elenco=cast,cenario=place,
              objetos=[obj],planos=camera,eventos=events,terminaEm=lines[-1][1].split('|')[1],transicoes=cards)
    errors=conferir_criancas(clip,speech)+conferir_zappy(clip,speech)
    assert not errors,(cid,errors)
    assert all(speech.count(ev['ancora'])==1 for ev in events),(cid,[ev['ancora'] for ev in events if speech.count(ev['ancora'])!=1])
    assert any(ev.get('pausaS') for ev in events)
    script=[f'## Parte {j}. {title}',f'**Clipe:** `{cid}`','**Na tela:** '+' '.join(cues),
            '**Fala para ElevenLabs:**\n```text\n'+raw+'\n```']
    story=[f'## {cid} · {title}',f'{goal} Cerca de {d} s com as pausas. Cenário `{place}`. Grupo de objetos `{obj}`. Elenco '+', '.join(cast)+'.',
           '| Ordem | Âncora literal | Plano | Movimento | Atuação | Fica parado | Função |\n|---|---|---|---|---|---|---|\n'+'\n'.join(rows),
           *(['**Exemplos que a Helena propõe ao público.** Os diálogos da família têm vozes próprias.', '\n'.join(acting)] if acting else []),
           *linha_da_voz(events),'**Último quadro.** '+clip['terminaEm']]
    return clip,script,story,goal,speech

FICHAS={n:{'pagina':n,'id':pg['id'],'titulo':pg['title']} for n,pg in enumerate(json.loads((HERE/'caderno-conteudo.json').read_text(encoding='utf8')),2)}
MATERIAIS=[[2,3],[4],[5],[6,7],[8,9],[10,11,12],[13],[14,15,16]]
def material(numero):
    refs=[str(k) for k in MATERIAIS[numero-1]]
    return ('Apostila para baixar na aula 1. '+ ' • '.join('Pág. '+str(k)+' • '+FICHAS[int(k)]['titulo'] for k in refs))
def acesso(ficha):
    return ('<div class="referencia"><a target="_blank" rel="noopener" href="apostila.html#'+ficha['id']+'">Pág. '+str(ficha['pagina'])+' • '+escape(ficha['titulo'])+'</a>'
            '<a href="apostila.pdf" download target="_blank" rel="noopener">Baixar apostila</a></div>')
def generate():
    src='\n'.join(x.read_text(encoding='utf8').strip() for x in sorted(HERE.glob('aulas-*.txt')))
    montar_caderno(OUT,FONT,put)
    course=re.split('^# ',src,flags=re.M)[1:]
    assert len(course)==8
    recursos={}
    chamadas=set()
    catalog=[f'# {TITLE}',f'**Título do curso:** {TITLE}',
        '**Descrição curta:** Entenda os riscos e descubra como apoiar o pensamento do seu filho quando ele assiste, joga ou cria.',
        '**Descrição longa:** Seu filho está na tela. O que ele está fazendo ali? Em oito aulas, Helena mostra como conversar sobre um vídeo, acompanhar uma partida e apoiar ideias da criança. Experimente na hora e escolha o que funciona na sua família.',
        '## Módulo 1 · As telas na nossa rotina',
        '**Resumo:** Descubra o que interessa ao seu filho, observe como ele pensa e experimente formas de participar. As práticas e a apostila acompanham o curso.']
    clips=[]; index=[]; reading=['# '+TITLE,'Versão de leitura. As perguntas são convites para pensar. Para testar cada ideia, abra as [práticas](index.html) ou use a [apostila](apostila.pdf).']
    ensaios=[]
    for n,lesson in enumerate(course,1):
        meta,*parts=re.split('^## ',lesson.strip(),flags=re.M)
        title,goal,name,instructions=meta.strip().split('|')
        ensaio=dict(titulo=title,objetivo=goal,pratica=name,cenas=[])
        ensaios.append(ensaio)
        slug=f'{SLUG}-aula-{n}'
        desc=[f'# Aula {n}. {title}',goal,f'[Percorrer as cenas](producao-flat2d/ensaio.html#{n})','| Parte | O que você vai experimentar |\n|---|---|']
        script=['# Roteiro de produção · '+slug,'<!-- vozes: elenco-flat2d -->','Helena apresenta e orienta os responsáveis. Júlio demonstra as situações com Dedé e Debinha em flat 2D. Helena conduz a observação e explica o que mudou. Cada personagem fala com a própria voz. O texto integral guia a montagem. Grave por personagem, seguindo os turnos, as pausas e a câmera no [storyboard](producao-flat2d/aula-'+str(n)+'.storyboard.md).']
        story=[f'# Aula {n} · {title}',goal,'[Fala integral](../'+slug+'.roteiro.md) · [Direção e continuidade](README.md) · [Alinhamento](ALINHAMENTO.md)']
        reading.extend([f'## {n}. {title}',goal])
        manifest=dict(version=5,courseSlug=SLUG,lessonSlug=slug,title=title,blocks=[],sections=[])
        blocks=manifest['blocks']
        if n<=len(RETIRED) and RETIRED[n-1]: manifest['retireBlockKeys']=RETIRED[n-1].split()
        for j,(part,key) in enumerate(zip(parts,KEYS[n-1].split(),strict=True),1):
            cid=f'video-a{n}-{key}'
            clip,ss,sc,obj,speech=scene(n,j,cid,part.strip())
            clips.append(clip);script+=ss;story+=sc
            t=clip['titulo']
            reading.append('### '+t)
            cards=iter(clip['transicoes'])
            for mark,line in trechos(part.strip().splitlines()[1:]):
                if mark:
                    card=next(cards)
                    beat=dict(**card,parte=j,clipe=cid,falas=[])
                    ensaio['cenas'].append(beat)
                    reading.append('#### '+card['texto'])
                character={'j':'Júlio','z':'Zappy','b':'Debinha','d':'Dedé'}.get(line[0])
                sentence=line.split('|')[0].split(' ',1)[1]
                em_quadro=character or ('Helena' if line.split('|')[0].split(' ')[0].endswith('@m') else beat['foco'])
                beat['falas'].append(dict(quem=character or 'Helena',foco=em_quadro,texto=sentence,
                    gesto=line.split('|')[1],pausa=int(line.split('@')[0][1:]) if line.startswith('?') else 0))
                sinal=re.match(r'Apoio (\d+)\. ',line.split('|')[1])
                if sinal:
                    numero=int(sinal[1])
                    assert numero in MATERIAIS[n-1] and numero not in chamadas,(n,numero)
                    chamadas.add(numero)
                    beat['falas'][-1]['ficha']=FICHAS[numero]
                    recursos[len(reading)]=acesso(FICHAS[numero])
                elif 'guia de bolso' in sentence:
                    recursos[len(reading)]='<a href="guia.html">Abrir o guia ilustrado</a>'
                if any(x in sentence for x in ('A gente continua de olho no tempo','na escola é pra guardar','UNESCO','dezessete estudos','daquele filho que largou','Seymour Papert','você tá programando')):
                    rotulo={1:'Cuidados com as telas e escolhas da família',2:'O que a pesquisa nas escolas mostrou',3:'O relatório da UNESCO',4:'O que os estudos mostram',5:'O que já vinha acontecendo antes do jogo?',6:'A ideia de Papert e Harel',7:'O que sabemos sobre aprender a programar'}[n]
                    recursos[len(reading)]=f'<div class="referencia"><a href="pesquisa.html#fonte{n}" target="_blank" rel="noopener">{rotulo}</a></div>'
                reading.append(f'{character} pergunta “{sentence}”' if character and sentence.endswith('?') else f'{character} diz “{sentence}”' if character else sentence)
            desc[-1]+=f'\n| {j}. {t} | {obj} |'
            blocks.append(dict(key=cid,plannedVideo=f'Título: {t}\n\n{obj} Nova gravação flat 2D. Ver {slug}.roteiro.md, parte {j}.'))
            section=dict(key=key,title=t,objective=obj,intent='delivery' if n==8 and j==3 else 'explanation',
                         blockKeys=[cid],workspaceKey=None,externalTool=None,pendingMedia=[],completion=dict(version=1,blockIds=[cid]))
            manifest['sections'].append(section)
        def add(key,**content):
            blocks.append(dict(key=key,content=content))
            section['blockKeys'].append(key)
        practice=(HERE/'pratica.html').read_text('utf8')
        from abertura import ICONES
        imagens={k:icone(k) for k in D if n==1 or k not in ICONES}
        comuns=['antes.js'] if n==1 else ['variacoes.js','antes.js']
        modulos=['mapa-interesses.js'] if n==1 else ['demonstracoes.js','semana.js',*(['duas-pistas.js'] if n==3 else [])]
        modulos=['componentes.js',*modulos] if n==1 else [*modulos,'componentes.js','familia.js']
        codigo='\n'.join((HERE/nome).read_text('utf8').rstrip('\n') if nome=='componentes.js' else (HERE/nome).read_text('utf8') for nome in comuns+modulos)
        from guia_familia import bolso,casos
        valores={'BOLSO':bolso(n),'FICHAS':json.dumps([x.split('|') for x in casos.splitlines()],ensure_ascii=False),'NUM':str(n),'TITLE':escape(name),'OBJETOS':json.dumps(imagens,ensure_ascii=False),
                 'ATOR':svg('art/aulas/flat-2d/edisvg/'+CAST[n-1]+'-preview.svg'),
                 'FONT':FONT,'FAMILIA':estilo_familia(n),'ATIVIDADE':codigo}
        for token, value in valores.items():
            placeholder = f'__{token}__'
            if token in ('FONT', 'FAMILIA'):
                placeholder = f'/*{placeholder}*/'
            practice = practice.replace(placeholder, value)
        assert len(practice)<500000 and not re.search(r"__[A-Z_]+__",practice)
        index.append((name,practice))
        add('pratica-a'+str(n),kind='interactive',title=name,instructions=instructions+(' Com o mapa pronto, abra “E se a situação mudar?” para pensar num imprevisto.' if n==1 else ' Depois da primeira tentativa, toque em “E se a situação mudar?” para experimentar outro caso.')+' Prática opcional, sem nota. '+material(n),hints=[],required=False,activity=dict(type='html',html=practice))
        add('resumo-a'+str(n),kind='rich_text',markdown='## Para experimentar em casa\n\n'+REMIND[n-1]+'\n\n**'+material(n)+'**')
        if n==1: add('apostila',kind='materials',title='Apostila do curso: '+TITLE,bookPreview=True,items=[])
        if n==8:
            receipt=json.loads((ROOT/'docs/qa/certificados-2026-11-30/vilao-producao.json').read_text(encoding='utf8'))
            assert receipt['slug']==SLUG and receipt['workloadHours']==2
            official=receipt['configuration']
            add('certificado',kind='certificate',title='Certificado de conclusão',introLine='Certificamos que',coursePhrase='concluiu o curso '+TITLE,
                signatures=official['signatures'],accentColor=official['accentColor'],baseImageUrl=official['baseImageUrl'],
                bodyText='Explorou limites e formas de apoiar o desenvolvimento ao assistir, jogar e criar.')
            section['completion']['blockIds'].append('certificado')
        end=['### '+name,instructions,REMIND[n-1]]
        desc.append(material(n))
        desc+=end+['[Experimentar a prática](index.html#'+str(n)+') · [Roteiro](%s.roteiro.md) · [Apostila](apostila.pdf)'%slug,
            'Para concluir, assista aos vídeos'+(' e emita seu certificado' if n==8 else '')+'. A prática é opcional.']
        reading+=end
        catalog.extend([f'### Aula {n}. {title}',goal+f' [Abrir aula]({slug}.md)'])
        for suffix,lines in [('.md',desc),('.roteiro.md',script)]: put(OUT/(slug+suffix),'\n\n'.join(lines))
        put(PROD/f'aula-{n}.storyboard.md','\n\n'.join(story))
        put(OUT/(slug+'.manifesto.json'),manifest)
    assert chamadas==set(range(2,17)),chamadas
    from ensaio_didatica import publicar
    publicar(ensaios,PROD,FONT,put)
    put(OUT/'modulos.md','\n\n'.join(catalog))
    put(OUT/'leitura.md','\n\n'.join(reading))
    put(PROD/'cenas.json',dict(curso=SLUG,versao=1,clipes=clips))
    for file,words in lotes(clips).items(): put(OUT/'vozes'/file,words)
    links=''.join(f'<a href="#{i}"><span>{i:02}</span>{name}</a>' for i,(name,_) in enumerate(index,1))
    # Cada prática fica em seu próprio iframe, com as restrições do player.
    frames=''.join(f'<iframe title="{escape(name)}" id="a{i}" sandbox="allow-scripts" hidden srcdoc="{escape(frame(code))}"></iframe>' for i,(name,code) in enumerate(index,1))
    logo=svg('packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-escuro.svg')
    put(OUT/'index.html',(HERE/'previa.html').read_text(encoding='utf8').replace('__LINKS__',links).replace('__FRAMES__',frames).replace('/*__FONT__*/',FONT).replace('__LOGO__',logo).replace('__FICHAS__',json.dumps(FICHAS,ensure_ascii=False)).replace('__PAGINAS__',json.dumps(MATERIAIS)))
    chunks=['<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+TITLE+'</title><style>'+FONT+
       'body{font:600 1.1rem/1.65 Nunito,sans-serif;color:#0f1a33;margin:auto;padding:5%;max-width:64ch;overflow-wrap:anywhere}h1,h2,h3{color:#012c73;font:800 1.6rem/1.15 "Baloo 2",sans-serif}h1{font-size:2.1rem}h2{border-top:2px solid #c3cedf;padding-top:1em}h3{font-size:1.3rem;color:#0062d6}a{color:#0062d6;display:block;padding:10px 0;min-height:24px}p{margin:.85rem 0}strong{font-weight:800;color:#012c73}nav{background:#eef3fa;padding:12px 20px;border-radius:16px}</style><main id="inicio"><a href="index.html">Voltar às práticas</a>']
    k=0
    tiras=trilhas()
    chunks[0]=chunks[0].replace('</style>',CSS+'.referencia{background:#eef4ff;padding:12px 16px;border-radius:16px;display:flex;align-items:center;flex-wrap:wrap;gap:8px 20px}.referencia a{min-height:44px;display:flex;align-items:center}</style>')
    for num,line in enumerate(reading):
        if line.startswith('# '):
            chunks+=['<h1>'+escape(TITLE)+'</h1><nav>'+''.join(f'<a href="#a{i}">{escape(x[3:])}</a>' for i,x in enumerate((x for x in reading if x.startswith('## ')),1))+'</nav>']
        elif line.startswith('## '):
            k+=1
            chunks.append(f'<h2 id="a{k}">{escape(line[3:])}</h2>'+tiras[k-1])
        elif line.startswith('#### '):
            chunks.append('<h4>'+escape(line[5:])+'</h4>')
        elif line.startswith('### '):
            chunks.append('<h3>'+escape(line[4:])+'</h3>')
        elif line.startswith('Versão de leitura.'):
            chunks.append('<p>Faça as pausas no seu ritmo. Se quiser, use a <a href="apostila.html">apostila no celular</a></p>')
        else:
            html=re.sub(r'“([^”]+)”',r'<strong>“\1”</strong>',escape(line))
            chunks.append('<p>'+html+'</p>')
            if num in recursos: chunks.append(recursos[num])
            if line in REMIND: chunks.append(f'<a href="index.html#{k}">Experimentar a prática {k}</a><a href="#inicio">Voltar ao índice</a>')
    put(OUT/'leitura.html','\n'.join(chunks+['</main></html>']))
    from percurso import montar
    montar(PROD,ensaios,clips,FONT,logo,svg('art/aulas/flat-2d/edisvg/dede-inventor-preview.svg'),put)
    print('Preparação local:',len(clips),'clipes,',sum(c['duracaoEstimadaS'] for c in clips),'s estimados.')

def frame(code):
    return """<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';font-src data:;img-src data:"><body><script>window.learning={save(){},resize(h){parent.postMessage({h},'*')}}</script>"""+code+'</body></html>'

if __name__=='__main__': generate()
