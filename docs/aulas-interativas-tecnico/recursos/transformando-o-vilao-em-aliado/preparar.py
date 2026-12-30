"""Gera só a autoria local. O texto, a intenção de voz e a direção visual vêm juntos de aulas-*.txt."""
import json
from base64 import b64encode
import re
import shutil
import subprocess
import sys
from pathlib import Path
from html import escape

from ilustracoes import retratos, icone, trilhas, D, CSS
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
    if n in (2,3): estilo+='\n'+(HERE/'rotas.css').read_text(encoding='utf8')
    if n in (3,5,10): estilo+='\n'+(HERE/'participacao.css').read_text(encoding='utf8')
    if n==1: estilo+='\n'+(HERE/'mapa-interesses.css').read_text(encoding='utf8')
    paleta=(ROOT/'packages/ui/src/styles/palettes/community.css').read_text(encoding='utf8')
    base=paleta.split('[data-sz-palette="blue"]',1)[0]
    valores=dict(re.findall(r'(--sz-[\w-]+):\s*([^;]+);',base))
    usados=sorted(set(re.findall(r'var\((--sz-[\w-]+)\)',estilo)))
    tema=':root{'+''.join(token+':'+valores[token]+';' for token in usados)+'}'
    return tema+'\n'+estilo
CAST=['helena','debinha-crianca','dede-inventor','dede-inventor','julio','dede-inventor','julio','debinha-crianca','helena','helena']
# As chaves novas impedem que o editor ligue uma tomada antiga a um roteiro diferente.
KEYS=['possibilidades interesses','organizacao raciocinio','curva explicar escolhas',
      'avioes historia conferir','antes rodada vinculo','sorteio escuta audio','palpite fontes testar','interesse recado truque',
      'filhote pistas instrucoes','rotina convite semana']
RETIRED = ['video-a1-tres-usos para-casa-a1 quiz-a1 video-a1-passeio video-a1-cuidados video-a1-ferramenta video-a1-mercado video-a1-lapis video-a1-aviao', 'video-a2-por-dentro video-a2-autoria para-casa-a2 quiz-a2',
           'video-a3-rotina video-a3-caminho video-a3-erro para-casa-a3 quiz-a3',
           'video-a4-interesse video-a4-escola para-casa-a4 quiz-a4', 'video-a5-suporte para-casa-a5 quiz-a5',
           'video-a6-conversa video-a6-primeiro-passo perguntas-a6 presente certificado quiz-a6', '']
# Blocos de versões anteriores da preparação com outra distribuição de partes.
for i, nomes in enumerate(['cozinha fogo curiosidade','mochila mudanca ajuda','desenho escolha','','','interesse recado truque','filhote pistas instrucoes','rotina convite semana'],1):
    if i>len(RETIRED): RETIRED.append('certificado')
    RETIRED[i-1]=' '.join([RETIRED[i-1],*(f'video-a{i}-{nome}' for nome in nomes.split())]).strip()
TAGS = {'o':'upbeat, welcoming voice','e':'engaging, energetic, conversational voice',
        'p':'pleased, lively voice','c':'confident, clear, unhurried voice','w':'warmly',
        't':'thoughtful','i':'interested, animated voice','?':'curious','j':'warmly','b':'excited','d':'thoughtful','z':'curious'}
GUEST = {'j':'julio','b':'debinha-crianca','d':'dede-inventor','z':'zappy'}
REMIND = [
    'Se não souber o que marcar, lembre do último “Vem cá, olha isso!” do seu filho. Você pode voltar ao mapa e completar as respostas depois.',
    'Planejar, decidir e resolver problemas são habilidades que seu filho usa na escola e na vida. Ele precisa de oportunidades pra praticar. Ao rever o vídeo, a Debinha percebeu por que a cabana caiu e pôde testar uma ideia dela.',
    'Se ele quer companhia ou não sabe por onde começar, façam juntos. Se travou num detalhe, dê uma pista e espere. Se a atividade já orienta, deixe ele experimentar e depois peça pra ele mostrar como fez. Nos três jeitos, quem pensa, escolhe e testa é o seu filho.',
    'No vídeo, olhem juntos o detalhe que ele viu. Se precisar sair, deixe um palpite pra ele conferir. Ao escolher uma história, veja se há tempo pra imaginar o que vem antes da resposta.',
    'Confira idade, contatos e compras. Comparem duas jogadas, ofereça uma referência como a placa da curva ou escolha um jogo que permita rever as tentativas. Você também pode montar uma partida em Criar um jogo.',
    'Escutem um áudio sem ver o gesto. Uma pista possível é “Ouve como se você fosse a tia”. Também dá pra brincar de adivinhar um desenho só pela descrição.',
    'Comparem duas fontes juntos, peça que seu filho mostre onde encontrou a resposta ou escolha uma pesquisa guiada em que ele possa conferir o palpite.',
    'Pense no que ele gosta de fazer. Você pode participar como o primeiro a testar, dar uma pista sobre o que ficou confuso ou escolher uma aula que ensine a técnica e deixe a criação com ele.',
    'Escolha um esconderijo e teste duas pistas. Ouça por que o outro jogador escolheu aquela carta antes de mudar a regra.',
    'Participar pode ser fazer junto, dar uma pista ou escolher uma experiência que já oriente a criança. Ajuste o apoio à idade, à situação e ao que cabe na sua rotina.',
]
def put(path, content):
    path.parent.mkdir(exist_ok=True, parents=True)
    if not isinstance(content,str):
        content=json.dumps(content,ensure_ascii=False,indent=2)
    path.write_text(content.rstrip()+'\n', encoding='utf8', newline='\n')

def trechos(lines):
    """Marcos de navegação do roteiro. Nunca criam quadros ou texto sobre a cena."""
    pending=None
    for line in lines:
        if line.startswith('>'):
            assert pending is None,line
            role,title,asset,focus=line[1:].split('|')
            assert focus in ('Dedé','Debinha','Helena')
            assert title and asset
            pending=dict(funcao=role,texto=title,arte=asset,foco=focus)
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
              objetos=[obj],planos=camera,eventos=events,terminaEm=lines[-1][1].split('|')[1],transicoes=[],marcos=cards)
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

FICHAS={pg['id']:{'pagina':n,'id':pg['id'],'titulo':pg['title']} for n,pg in enumerate(json.loads((HERE/'caderno-conteudo.json').read_text(encoding='utf8')),2)}
# As páginas da apostila que cada aula abre, pelo nome: o número muda quando um capítulo cresce.
MATERIAIS=[['cap1','a1'],['cap2','a2'],['cap3','c3-junto-casa','c3-pista-casa','c3-escolher','a3'],['a4','propaganda'],['a5','seguranca'],['a6'],['a7'],['a8','truque','escola'],['a9'],['conversa','plano','revisao']]
def material(numero):
    return ('Apostila para baixar na aula 1. '+ ' • '.join('Pág. '+str(FICHAS[k]['pagina'])+' • '+FICHAS[k]['titulo'] for k in MATERIAIS[numero-1]))
def acesso(ficha):
    return ('<div class="referencia"><a target="_blank" rel="noopener" href="apostila.html#'+ficha['id']+'">Pág. '+str(ficha['pagina'])+' • '+escape(ficha['titulo'])+'</a>'
            '<a href="apostila.pdf" download target="_blank" rel="noopener">Baixar apostila</a></div>')
def generate():
    src='\n'.join(x.read_text(encoding='utf8').strip() for x in sorted(HERE.glob('aulas-*.txt')))
    montar_caderno(OUT,FONT,put)
    course=re.split('^# ',src,flags=re.M)[1:]
    assert len(course)==10
    recursos={}
    chamadas=set()
    catalog=[f'# {TITLE}',f'**Título do curso:** {TITLE}',
        '**Descrição curta:** Entenda os riscos e descubra como apoiar o pensamento do seu filho quando ele assiste, joga, se comunica, pesquisa e cria.',
        '**Descrição longa:** Seu filho está na tela. O que ele está fazendo ali? Em dez aulas, Helena mostra como conversar sobre um vídeo, acompanhar uma partida, dar espaço ao filho numa conversa, conferir fontes e apoiar ideias da criança. Experimente na hora e escolha o que funciona na sua família.',
        '## Módulo 1 · As telas na nossa rotina',
        '**Resumo:** Descubra o que interessa ao seu filho, entenda o que ele precisa exercitar e experimente três jeitos de ajudar. As práticas e a apostila acompanham o curso.']
    clips=[]; index=[]; reading=['# '+TITLE,'Versão de leitura. As perguntas são convites para pensar. Para testar cada ideia, abra as [práticas](index.html) ou use a [apostila](apostila.pdf).']
    ensaios=[]
    for n,lesson in enumerate(course,1):
        meta,*parts=re.split('^## ',lesson.strip(),flags=re.M)
        title,goal,name,instructions=meta.strip().split('|')
        parte_pratica=1 if n==2 else len(parts)
        ensaio=dict(titulo=title,objetivo=goal,pratica=name,praticaAposParte=parte_pratica,cenas=[])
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
            cards=iter(clip['marcos'])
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
                sinal=re.match(r'Apoio ([\w-]+)\. ',line.split('|')[1])
                if sinal:
                    numero=sinal[1]
                    assert numero in MATERIAIS[n-1] and numero not in chamadas,(n,numero)
                    chamadas.add(numero)
                    beat['falas'][-1]['ficha']=FICHAS[numero]
                    recursos[len(reading)]=acesso(FICHAS[numero])
                elif 'guia de bolso' in sentence:
                    recursos[len(reading)]='<a href="guia.html">Abrir o guia ilustrado</a>'
                if n==5 and '“Criar um jogo”' in sentence:
                    recursos[len(reading)]='<a href="index.html#5-jogo">Criar um jogo</a>'
                if n==3 and 'O que seu filho precisa descobrir?' in sentence:
                    recursos[len(reading)]='<a href="index.html#3-perguntas">Cinco perguntas</a>'
                if any(x in sentence for x in ('Ela é uma ferramenta.','três das mais importantes','Quando seu filho conta uma coisa','E ela também erra','O que eu quero ajudar meu filho a desenvolver?','dezessete estudos','chateado antes de jogar','Seymour Papert','você tá programando')):
                    rotulo={1:'Cuidados com as telas e escolhas da família',2:'Organização, flexibilidade e raciocínio',3:'De onde vem essa ideia de começar pelo filho',4:'O que os estudos mostram',5:'O que já vinha acontecendo antes do jogo?',6:'Conversa em família',7:'Como conferir uma resposta',8:'A ideia de Papert e Harel',9:'O que sabemos sobre aprender a programar'}[n]
                    recursos[len(reading)]=f'<div class="referencia"><a href="pesquisa.html#fonte{n}" target="_blank" rel="noopener">{rotulo}</a></div>'
                reading.append(f'{character} pergunta “{sentence}”' if character and sentence.endswith('?') else f'{character} diz “{sentence}”' if character else sentence)
                if n==2 and j==1 and 'Mapa de Interesses do Meu Filho' in sentence:
                    beat['falas'][-1]['retomarMapa']=True
                    reading.append('[Voltar ao mapa da aula 1](index.html#1)')
            if j==parte_pratica and j<len(parts):
                beat['falas'][-1]['praticar']=True
                reading.append(f'[Fazer a atividade {name}](index.html#{n})')
            desc[-1]+=f'\n| {j}. {t} | {obj} |'
            blocks.append(dict(key=cid,plannedVideo=f'Título: {t}\n\n{obj} Nova gravação flat 2D. Ver {slug}.roteiro.md, parte {j}.'))
            section=dict(key=key,title=t,objective=obj,intent='delivery' if n==10 and j==3 else 'explanation',
                         blockKeys=[cid],workspaceKey=None,externalTool=None,pendingMedia=[],completion=dict(version=1,blockIds=[cid]))
            manifest['sections'].append(section)
        def add(key, *, apos=len(parts), **content):
            destino=manifest['sections'][apos-1]
            pos=sum(len(s['blockKeys']) for s in manifest['sections'][:apos])
            blocks.insert(pos,dict(key=key,content=content))
            destino['blockKeys'].append(key)
        practice=(HERE/'pratica.html').read_text('utf8')
        from abertura import ICONES
        imagens={k:icone(k) for k in D if n==1 or k not in ICONES or k=='chamada'}
        if n==2: imagens.update({k:icone(k) for k in ['chinelos','garrafa','telefone']})
        catalogo=None
        if n==1:
            from mapa_artes import recursos as catalogar
            grupos,temas,artes=catalogar()
            from plano import montar as montar_plano, CONVITES
            plano=montar_plano(FONT,temas,artes,icone)
            imagens.update(artes)
            imagens['retratoDede']=svg('art/aulas/flat-2d/edisvg/dede-inventor-preview.svg')
            catalogo=json.dumps([grupos,temas],ensure_ascii=False)
            pistas={}
            for linha in (HERE/'pistas-familia.txt').read_text('utf8').splitlines():
                chave,*falas=linha.split('|')
                assert chave not in pistas and len(falas)==5 and all(falas)
                pistas[chave]=falas
            assert set(pistas)==set(artes)
        from guia_familia import bolso,casos
        def montar_atividade(banco=False):
            if n==1:
                modulos=['componentes.js','seletor-interesses.js',*(['antes.js','mapa-interesses.js'] if banco else ['conversa-interesses.js','retrato.js'])]
            else:
                modulos=['variacoes.js','antes.js','demonstracoes.js','semana.js',*({2:['reconhecer.js'],3:['duas-pistas.js','cinco-perguntas.js','tres-formas.js'],5:['jogo-em-casa.js']}.get(n,[])),'componentes.js','familia.js']
            codigo='\n'.join((HERE/nome).read_text('utf8').rstrip('\n') if nome=='componentes.js' else (HERE/nome).read_text('utf8') for nome in modulos)
            resumo=n==1 and not banco
            titulo='Banco de ideias da família' if banco else name
            if n==1:
                # A prática de abertura nem recebe as propostas do fim do curso.
                dados=json.dumps([grupos,[t[:4]+pistas[t[1]] for t in temas]],ensure_ascii=False) if resumo else catalogo
                codigo=codigo.replace('__CATALOGO__',dados)
                if resumo:
                    familia={k:v for k,v in retratos().items() if k in ('pai','filho')}
                    codigo=codigo.replace('__FAMILIA__',json.dumps(familia))
            estilo=estilo_familia(n)
            if resumo: estilo+='\n'+(HERE/'retrato.css').read_text(encoding='utf8')
            valores={'BOLSO':'' if resumo else bolso(n),'FICHAS':'[]' if resumo else json.dumps([x.split('|') for x in casos.splitlines()],ensure_ascii=False),
                'NUM':str(n),'TITLE':escape(titulo),'OBJETOS':json.dumps(imagens,ensure_ascii=False),
                'ATOR':svg('art/aulas/flat-2d/edisvg/'+CAST[n-1]+'-preview.svg'),
                'FONT':FONT,'FAMILIA':estilo,'ATIVIDADE':codigo}
            html=practice
            if resumo: html=html.replace('<button type="button" class="reset"', '<button hidden type="button" class="reset"')
            if banco: html=html.replace('<main>','<main data-mapa-interesses="7">').replace('EM FAMÍLIA · __NUM__ / 10','EM FAMÍLIA · AULA 10')
            for token, value in valores.items():
                placeholder=f'__{token}__'
                if token in ('FONT','FAMILIA'): placeholder=f'/*{placeholder}*/'
                html=html.replace(placeholder,value)
            assert len(html)<500000 and not re.search(r"__[A-Z_]+__",html)
            return html
        if n==1:
            banco_html=montar_atividade(True)
            put(OUT/'banco-de-ideias.html',frame(banco_html).replace('<body>','<title>Banco de ideias da família</title><body>'))
        practice=montar_atividade()
        index.append((name,practice))
        def incluir_plano():
            atividade=plano.replace('data-etapa="10"',f'data-etapa="{n}"',1)
            add('plano-a'+str(n),kind='interactive',title='Plano Telas Aliadas',
                instructions=CONVITES[n-1]+' Registro opcional, sem nota. As escolhas ficam no progresso do responsável.',
                hints=[],required=False,activity=dict(type='html',html=atividade))
        if n==10: incluir_plano()
        add('pratica-a'+str(n),apos=parte_pratica,kind='interactive',title=name,instructions=instructions+('' if n==1 else ' Depois da primeira tentativa, toque em “E se a situação mudar?” para experimentar outro caso.')+' Prática opcional, sem nota. '+material(n),hints=[],required=False,activity=dict(type='html',html=practice))
        if n!=10: incluir_plano()
        add('resumo-a'+str(n),kind='rich_text',markdown=('## O que fica desta aula\n\n' if n==2 else '## Para experimentar em casa\n\n')+REMIND[n-1]+'\n\n**'+material(n)+'**')
        if n==1: add('apostila',kind='materials',title='Apostila do curso: '+TITLE,bookPreview=True,items=[])
        if n==10:
            add('banco-de-ideias',kind='interactive',title='Banco de ideias da família',
                instructions='Se quiser outro exemplo para o seu combinado, busque o assunto do seu filho e escolha só uma das ideias.',hints=[],required=False,activity=dict(type='html',html=banco_html))
            receipt=json.loads((ROOT/'docs/qa/certificados-2026-11-30/vilao-producao.json').read_text(encoding='utf8'))
            assert receipt['slug']==SLUG and receipt['workloadHours']==2
            official=receipt['configuration']
            add('certificado',kind='certificate',title='Certificado de conclusão',introLine='Certificamos que',coursePhrase='concluiu o curso '+TITLE,
                signatures=official['signatures'],accentColor=official['accentColor'],baseImageUrl=official['baseImageUrl'],
                bodyText='Explorou como apoiar o filho ao assistir, jogar, se comunicar, pesquisar e criar.')
            section['completion']['blockIds'].append('certificado')
        end=['### '+name,instructions,REMIND[n-1]]
        if parte_pratica<len(parts): end[0]+=f' · Após a parte {parte_pratica}'
        desc.append(material(n))
        desc+=end+['[Experimentar a prática](index.html#'+str(n)+') · [Roteiro](%s.roteiro.md) · [Apostila](apostila.pdf)'%slug,
            'Para concluir, assista aos vídeos'+(' e emita seu certificado' if n==10 else '')+'. A prática é opcional.']
        if n==10: desc.append('[Banco de ideias da família](banco-de-ideias.html)')
        if n==1:
            reading.append('[Abrir o mapa](index.html#1)')
        elif parte_pratica==len(parts) and n!=10:
            reading.append(f'[Fazer a atividade {name}](index.html#{n})')
        plano_url='index.html#plano'+('-'+str(n) if n<10 else '')
        rotulo='Guardar meu mapa' if n==1 else 'Abrir meu Plano Telas Aliadas' if n==10 else 'Registrar minha resposta da aula '+str(n)
        plano_link=f'[{rotulo}]({plano_url})'
        desc.extend([plano_link,CONVITES[n-1]])
        reading.append(plano_link)
        if n==10: reading.append(f'[{name}](index.html#10)')
        catalog.extend([f'### Aula {n}. {title}',goal+f' [Abrir aula]({slug}.md)'])
        for suffix,lines in [('.md',desc),('.roteiro.md',script)]: put(OUT/(slug+suffix),'\n\n'.join(lines))
        put(PROD/f'aula-{n}.storyboard.md','\n\n'.join(story))
        put(OUT/(slug+'.manifesto.json'),manifest)
    assert chamadas=={k for lista in MATERIAIS[2:] for k in lista if not k.startswith('cap')},chamadas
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
    retomada=next(i for i,c in enumerate(ensaios[1]['cenas'],1) if c['parte']==2)
    put(OUT/'index.html',(HERE/'previa.html').read_text(encoding='utf8').replace('__RETOMADA_A2__',str(retomada)).replace('__LINKS__',links).replace('__FRAMES__',frames).replace('__PLANO__',escape(frame(plano))).replace('/*__FONT__*/',FONT).replace('__LOGO__',logo).replace('__FICHAS__',json.dumps(FICHAS,ensure_ascii=False)).replace('__PAGINAS__',json.dumps(MATERIAIS)))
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
        elif link:=re.fullmatch(r'\[([^\]]+)\]\((index\.html#(?:\d+|plano(?:-\d+)?))\)',line):
            chunks.append(f'<a href="{link[2]}">{escape(link[1])}</a>')
            if link[2].startswith('index.html#plano'):
                chunks.append('<a href="#inicio">Voltar ao índice</a>')
        elif line.startswith('Versão de leitura.'):
            chunks.append('<p>Faça as pausas no seu ritmo. Se quiser, use a <a href="apostila.html">apostila no celular</a></p>')
        else:
            html=re.sub(r'“([^”]+)”',r'<strong>“\1”</strong>',escape(line))
            chunks.append('<p>'+html+'</p>')
            if num in recursos: chunks.append(recursos[num])
    put(OUT/'leitura.html','\n'.join(chunks+['</main></html>']))
    from percurso import montar
    montar(PROD,ensaios,clips,FONT,logo,svg('art/aulas/flat-2d/edisvg/dede-inventor-preview.svg'),put)
    # O Biome da esteira confere estes arquivos: saem daqui já no formato dele.
    biome=shutil.which('biome',path=str(ROOT/'node_modules/.bin'))
    if biome: subprocess.run([biome,'format','--write',*map(str,[*OUT.glob('*.manifesto.json'),HERE/'caderno-conteudo.json',PROD/'cenas.json'])],check=True,capture_output=True)
    print('Preparação local:',len(clips),'clipes,',sum(c['duracaoEstimadaS'] for c in clips),'s estimados.')

def frame(code):
    return """<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';font-src data:;img-src data:"><body><script>window.learning={save(state){if(parent!==window)parent.postMessage({state},'*')},resize(h){parent.postMessage({h},'*')}};addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='repor-mapa'){dispatchEvent(new CustomEvent('learning:restore',{detail:e.data.state}));if(e.data.familyInterests)dispatchEvent(new CustomEvent('learning:family-interests',{detail:e.data.familyInterests}))}})</script>"""+code+'</body></html>'

if __name__=='__main__': generate()
