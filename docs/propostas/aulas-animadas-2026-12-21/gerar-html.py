"""Compila o estudo offline com texto, evidências locais e protótipos vetoriais."""
from pathlib import Path
from html import escape as e
import json,re,importlib.util
from texto import SECTIONS

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
RIGS=ROOT/'art/aulas/flat-2d/prototipos'
CAST=json.loads((RIGS.parent/'prototipos.json').read_text(encoding='utf-8'))['assets']
VIDEOS=json.loads((HERE/'analise-videos.json').read_text(encoding='utf-8'))['videos']
art_spec=importlib.util.spec_from_file_location('ilustracoes',RIGS.parent/'ilustracoes.py')
art=importlib.util.module_from_spec(art_spec);art_spec.loader.exec_module(art)

def inline(id,prefix,inner=False):
    s=(RIGS/f'{id}.svg').read_text(encoding='utf-8')
    s=re.sub(r'<\?xml[^>]*>','',s).strip()
    for ident in sorted(set(re.findall(r'\bid="([^"]+)"',s)),key=len,reverse=True):
        new=f'{prefix}-{ident}'
        s=s.replace(f'id="{ident}"',f'id="{new}"').replace(f'url(#{ident})',f'url(#{new})')
        s=re.sub(r'(aria-labelledby=")'+re.escape(ident)+r'(")',lambda m:m[1]+new+m[2],s)
    if inner:s=re.sub(r'^<svg\b[^>]*>|</svg>$','',s)
    return s

def actor(id,prefix,x=0,y=0,scale=1):
    return f'<g transform="translate({x} {y}) scale({scale})">{inline(id,prefix,True)}</g>'

def wrap(s,view='0 0 1920 1080',label='Cena vetorial demonstrativa'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-label="{e(label)}">{s}</svg>'

def card(title,tag,text):
    return f'<article class="card"><span class="tag">{tag}</span><h3>{title}</h3>{text}</article>'

def profiles(kind):
    data={
    'child':[
      ('Faísca','5–6 anos','Uma relação concreta de cada vez','A entrada não depende de leitura fluente. Mostrar objeto e ação, formular pergunta curta e aceitar indicação, escolha, fala ou demonstração como resposta.','Perguntar o que pode acontecer; oferecer comparação visível e mediação para operar. Se não responde, distinguir linguagem, compreensão e dificuldade de gesto.'),
      ('Explorador','7–8 anos','Comparar e começar a registrar','Relacionar palavra, imagem e ação. Conservar dois estados simples para explicar uma diferença. Ler termos com a voz e oferecer apoio de operação quando necessário.','Pedir previsão e uma explicação curta; testar novo caso. O desenho ajuda a comparar, sem usar rótulo escrito como único caminho de entrada.'),
      ('Construtor','9–10 anos','Explicar uma regra e transferir','Introduzir sequência e representação mais explícita, com exemplo concreto disponível. Organizar pequenos registros e reduzir apoio quando a observação mostrar autonomia.','Pedir que justifique uma escolha, encontre um caso diferente ou ajuste uma regra. Não confundir leitura rápida com domínio da relação.')],
    'teen':[
      ('Inventor','11–12 anos','Do concreto à hipótese','Usar projeto próximo do cotidiano, problema com consequência e representação conectada à ação. Introduzir notação com significado explícito e espaço para experimentar.','Pedir previsão antes de executar e explicação do resultado. Oferecer apoio operacional sem constrangimento. Rosto e corpo ainda não são a variante adulta.'),
      ('Arquiteto','13–14 anos','Relacionar estados e organizar testes','Trabalhar modelos, fluxos e comparações. Manter dados e estado inicial visíveis quando sustentam a justificativa. Apresentar termos sem pressupor domínio prévio.','Pedir um teste que diferencie duas hipóteses e verificar o que mudou. A cena pode mostrar depuração sem entregar o percurso da experiência do aluno.'),
      ('Visionário','15–17 anos','Avaliar limites e consequências','Usar problemas com contexto, alternativas e restrições. Representações podem ser mais abstratas, mas continuam explicadas. Personagens e atuação próximos da maturidade do público.','Pedir transferência, crítica de uma solução e justificativa de escolha. Manter apoio para iniciantes e evitar tratar experiência técnica como consequência automática da idade.')]
    }[kind]
    return '<div class="grid">'+''.join(card(title,tag,f'<h4>{sub}</h4><p>{a}</p><h4>O que observar</h4><p>{b}</p>') for title,tag,sub,a,b in data)+'</div>'

def references():
    out=[]
    for v in VIDEOS:
        src=v['source']; sec=src['durationSeconds']; duration=f'{int(sec//60):02}:{int(sec%60):02}'
        rows=''.join(f'<tr><td>{int(t//60):02}:{int(t%60):02}</td><td><b>{e(shot)}</b></td><td>{e(obs)}</td><td>{e(how)}</td></tr>' for t,shot,obs,how in v['milestones'])
        events=''.join(f'<p><b>{e(t)}</b> · {e(txt)}</p>' for t,txt in v['detail'])
        adaptations=''.join(f'<li><b>{label}:</b> {e(v["adaptations"][key])}</li>' for key,label in [('crianca','Crianças'),('adolescente','Adolescentes'),('adulto','Adultos')])
        layers=' · '.join(e(x) for x in v['layers'])
        out.append(f'''<details class="reference" id="ref-{v['id'].lower()}"><summary><span class="ref-id">{v['id']}</span><span><span class="ref-title">{e(v['title'])}</span><span class="ref-meta" style="display:block">{duration} de captura · {e(v['audience'])}</span></span></summary><div class="ref-body">
        <p><b>O que aproveitar:</b> {e(v['use'])}</p><p>{e(v['grammar'])}</p>
        <div class="ref-media"><figure><video controls preload="none" muted playsinline poster="{v['poster']}" data-source-start="{v['detailStart']}"><source src="{v['clip']}" type="video/mp4"></video><figcaption class="clip-caption">Trecho sem áudio · original {v['detailStart']//60:02}:{v['detailStart']%60:02}–{v['detailEnd']//60:02}:{v['detailEnd']%60:02} · <span class="source-clock">relógio da captura original</span></figcaption></figure><div class="detail-events"><h4>Decomposição do movimento</h4>{events}</div></div>
        <h4>Camadas e elementos visíveis</h4><p>{layers}.</p>
        <div class="table-wrap"><table><thead><tr><th>Tempo aprox.</th><th>Plano / estado</th><th>Observação visual</th><th>Reconstrução / direção possível</th></tr></thead><tbody>{rows}</tbody></table></div>
        <div class="note green"><strong>Princípio que vale levar</strong>{e(v['takeaway'])}</div><div class="note amber"><strong>Cuidado na adaptação</strong>{e(v['caution'])}</div>
        <h4>Aplicação nos três públicos</h4><ul>{adaptations}</ul></div></details>''')
    return ''.join(out)

def gallery():
    return '<div class="gallery">'+''.join(f'<figure class="portrait"><div class="art">{inline(c["id"],"gal-"+c["id"])}</div><figcaption><b>{e(c["nome"])}</b>{e(c["idade"])} · frontal<br><span class="mini">'+('Arte oficial preservada' if c.get('kind')=='official-existing' else 'Fonte vetorial articulada')+f'</span><br><a href="../../../{c["path"]}" download>Arquivo SVG</a></figcaption></figure>' for c in CAST if c.get('kind')!='guest')+'</div>'+f'''<article id="vivi" class="vivi-guest"><div>{inline("vivi","gal-vivi")}</div><div><span class="tag">Psicóloga convidada</span><h3>Vivianne Lima · Vivi</h3><p>No treinamento para pais de crianças autistas, Vivi conduz a aula. A família pode participar das cenas que ilustram situações de casa.</p><p>Voz de produção <strong>ViviPro</strong> no ElevenLabs. <a href="evidencias/vivi-voz.mp4">Ver e ouvir a amostra sincronizada de 3 segundos</a>.</p><p>O teste manual de atuação funciona sem som.</p><p><a href="revisao-visual.html?personagem=vivi#comparar">Comparar com a referência</a> · <a href="index.html?personagem=vivi#rig">Testar a atuação</a></p><p><a href="../../../art/aulas/flat-2d/prototipos/vivi.svg" download>Baixar SVG</a> · <a href="../../../art/aulas/flat-2d/edisvg/vivi.edisvg" download>Projeto EdiSVG</a></p></div></article>'''

def cover():
    out='<rect width="1440" height="590" fill="#eaf1ff"/><path d="M0 490Q340 390 715 475T1440 440V590H0Z" fill="#d8e5f8"/>'
    for i,(name,sub,ids,shade) in enumerate([('DESCOBRIR FAZENDO','5 a 10 anos',('debinha-crianca','dede-crianca'),'#fff2c4'),('LABORATÓRIO DE IDEIAS','11 a 17 anos',('debinha-arquiteto','dede-arquiteto'),'#dbe6ff'),('ENTENDER PARA APLICAR','18+ · pais · educadores',('debora','andre'),'#e2efe9')]):
        x=30+i*475
        out+=f'<g transform="translate({x} 20)"><rect width="455" height="540" rx="24" fill="{shade}"/><text x="28" y="46" fill="#263348" font-size="22" font-family="Nunito,system-ui" font-weight="850">{name}</text><text x="28" y="76" fill="#52637e" font-size="18" font-family="Nunito,system-ui" font-weight="700">{sub}</text>'+actor(ids[0],f'cover-{i}a',-10,92,.6)+actor(ids[1],f'cover-{i}b',170,92,.6)+actor('zappy',f'cover-z-{i}',352,-14,.2)+'</g>'
    return wrap(out,'0 0 1440 590','A família flat nas três linguagens: Debinha e Dedé crianças, adolescentes e adultos, com o Zappy')

def T(x,y,label,size=28,color='#263348',weight=800,anchor='middle',extra=''):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}" font-family="Nunito,system-ui,sans-serif"{extra}>{label}</text>'

def flower(x,y):
    petals=''.join(f'<ellipse cx="{x+28*dx}" cy="{y+28*dy}" rx="22" ry="22" fill="#f59fb0"/>' for dx,dy in [(0,-1),(1,0),(0,1),(-1,0),(.7,-.7),(-.7,.7),(.7,.7),(-.7,-.7)])
    return f'<path d="M{x} {y+40}V{y+92}" stroke="#4f8f6e" stroke-width="7" stroke-linecap="round"/>{petals}<circle cx="{x}" cy="{y}" r="22" fill="#f6c04f"/>'

def bee(x,y):
    return (f'<ellipse cx="{x-14}" cy="{y-30}" rx="20" ry="26" fill="#e8f4fb" stroke="#9cc3d8" stroke-width="3" transform="rotate(-25 {x-14} {y-30})"/>'
            f'<ellipse cx="{x+16}" cy="{y-30}" rx="20" ry="26" fill="#e8f4fb" stroke="#9cc3d8" stroke-width="3" transform="rotate(25 {x+16} {y-30})"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="44" ry="32" fill="#f6c04f"/><path d="M{x-14} {y-30}V{y+30}M{x+12} {y-30}V{y+30}" stroke="#263348" stroke-width="11"/>'
            f'<circle cx="{x+30}" cy="{y-6}" r="5" fill="#263348"/>')

def kids_props():
    xs=[620,750,880,1010,1140,1270];y=470
    s='<path d="M560 388Q915 420 1330 388" fill="none" stroke="#b58c63" stroke-width="5"/>'
    for i,x in enumerate(xs[:4]):s+=f'<g data-lp="item" data-i="{i}">'+(flower(x,y) if i%2==0 else bee(x,y))+'</g>'
    for x in xs[4:]:s+=f'<g data-lp="empty"><circle cx="{x}" cy="{y}" r="50" fill="#fffaf0" fill-opacity=".75" stroke="#b58c63" stroke-width="4" stroke-dasharray="12 10"/>'+T(x,y+16,'?',46,'#b58c63')+'</g>'
    s+='<circle data-lp="finger" cx="620" cy="470" r="66" fill="none" stroke="#1b5cf3" stroke-width="7" opacity="0"/>'
    for a,b in [(0,1),(2,3)]:
        x0,x1=xs[a]-70,xs[b]+70
        s+=f'<path data-lp="arc" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" d="M{x0} {y+40}Q{x0} {y+110} {(x0+x1)/2} {y+110}Q{x1} {y+110} {x1} {y+40}" fill="none" stroke="#1b5cf3" stroke-width="8" stroke-linecap="round"/>'
    s+=f'<g data-lp="gest" opacity="0">'+''.join((T(x,y-104,'PALMA',22,'#1b5cf3') if i%2==0 else T(x,y-126,'MÃOS',22,'#1b5cf3')+T(x,y-100,'AO ALTO',22,'#1b5cf3')) for i,x in enumerate(xs[:4]))+'</g>'
    return s

def teen_props():
    s='<rect x="560" y="250" width="760" height="470" rx="26" fill="#f8fbff" stroke="#b8cbe2" stroke-width="4"/>'
    s+='<g data-lp="photo"><rect x="610" y="290" width="210" height="150" rx="10" fill="#fff" stroke="#9fb4cf" stroke-width="4"/><rect x="626" y="306" width="178" height="118" fill="#cfe4f2"/><path d="M626 424L690 350L740 400L770 372L804 424Z" fill="#7fa98d"/><circle cx="772" cy="336" r="14" fill="#f6c04f"/>'+T(715,470,'SUA FOTO',22)+'</g>'
    s+='<g data-lp="shop"><rect x="1050" y="290" width="220" height="150" rx="10" fill="#e9eef8" stroke="#9fb4cf" stroke-width="4"/>'+T(1160,350,'GRÁFICA',26)+T(1160,392,'impressão',22,'#52637e',700)+'</g>'
    s+='<g data-lp="trade"><path d="M850 345H1020M1020 345l-18-14M1020 345l-18 14M1020 385H850M850 385l18-14M850 385l18 14" stroke="#7c8aa3" stroke-width="5" fill="none" stroke-linecap="round"/><path data-lp="cross" d="M905 330L965 400M965 330L905 400" stroke="#c8246f" stroke-width="9" stroke-linecap="round" opacity="0"/></g>'
    u=640/180;x=600;y=540
    s+=f'<g data-lp="budget" opacity="0"><rect x="{x}" y="{y}" width="640" height="62" rx="10" fill="#2f6fd8"/>'+T(x+320,y+42,'R$ 180',28,'white')+'</g>'
    s+=f'<g data-lp="reserve" opacity="0"><rect x="{x}" y="{y}" width="{40*u:.0f}" height="62" rx="10" fill="#f0b43c"/>'+T(x+20*u,y+42,'R$ 40',24)+T(x+20*u,y+100,'RESERVA',20,'#52637e')+f'<rect x="{x+40*u:.0f}" y="{y}" width="{140*u:.0f}" height="62" fill="#2f6fd8"/>'+T(x+110*u,y+42,'R$ 140 PARA O PEDIDO',24,'white')+'</g>'
    s+=f'<g data-lp="prints" opacity="0"><rect x="{x+40*u:.0f}" y="{y}" width="{89.5*u:.0f}" height="62" fill="#0f3d8f"/>'+T(x+(40+44.75)*u,y+42,'R$ 89,50',24,'white')+T(x+(40+44.75)*u,y+100,'IMPRESSÕES',20,'#52637e')+f'<rect x="{x+129.5*u:.0f}" y="{y}" width="{50.5*u:.0f}" height="62" rx="10" fill="#fff" stroke="#2f6fd8" stroke-width="4" stroke-dasharray="10 8"/>'+T(x+154.75*u,y+44,'?',36,'#2f6fd8')+T(x+154.75*u,y+100,'SUPORTE',20,'#52637e')+'</g>'
    return s

def adult_props():
    s='<rect x="500" y="760" width="900" height="26" rx="10" fill="#b99a78"/>'
    s+='<g transform="translate(220 0) rotate(-2 700 520)"><rect x="410" y="250" width="600" height="500" rx="14" fill="#fffdf6" stroke="#cfc7b5" stroke-width="4"/>'+T(440,312,'TRABALHO DE CIÊNCIAS · SISTEMA SOLAR',26,'#263348',850,'start')
    lines=['1. Escolher um planeta','2. Pesquisar três fatos','3. Desenhar o planeta','4. Montar o cartaz','5. Apresentar na sexta']
    for i,l in enumerate(lines):
        yy=385+i*72
        s+=T(450,yy,l,30,'#263348',700,'start')+f'<g data-lp="urgent"><circle cx="960" cy="{yy-10}" r="19" fill="#e2574c"/>'+T(960,yy,'!',26,'white')+'</g>'
    s+='<path data-lp="calm" d="M450 398H760" stroke="#2f9b6a" stroke-width="7" stroke-linecap="round" opacity="0"/>'
    s+='<g data-lp="cover"><rect x="425" y="408" width="570" height="330" rx="8" fill="#e8d3ae" stroke="#c9ad80" stroke-width="3"/>'+T(710,585,'papel',26,'#9b7d52',700)+'</g></g>'
    s+='<rect x="300" y="560" width="210" height="80" rx="14" fill="white" stroke="#cfd8d0" stroke-width="3"/>'+T(405,612,'QUINTA · 21H',26)
    return s

def lesson():
    s='<rect id="lesson-bg" width="1920" height="1080" fill="#fff5d9"/><g id="lesson-world">'
    cast={'infantil':(kids_props(),[('helena',1330,160,.97),('debinha-crianca',100,220,.88)],(1160,600,.34)),
          'juvenil':(teen_props(),[('helena',1330,160,.97),('debinha-arquiteto',60,220,.88)],None),
          'adulto':(adult_props(),[('helena',1330,160,.97)],None)}
    for kind,(props,people,zappy) in cast.items():
        s+=f'<g data-lesson-cast="{kind}"'+('' if kind=='infantil' else ' style="display:none"')+'>'+art.background(kind)+props
        for i,(cid,x,y,sc) in enumerate(people):s+=actor(cid,f'lesson-{kind}-{i}',x,y,sc)
        if zappy:s+=actor('zappy',f'lesson-{kind}-zappy',*zappy)
        s+='</g>'
    s+='</g><rect x="75" y="55" width="1770" height="110" rx="18" fill="white"/><text id="lesson-title" x="115" y="126" font-size="38" font-weight="850" fill="#0f1a33">PILOTO</text>'
    s+='<rect x="75" y="922" width="1770" height="100" rx="18" fill="#0f1a33"/><text id="lesson-caption" x="960" y="987" text-anchor="middle" fill="white" font-size="34"></text>'
    return wrap(s,label='Fragmento vetorial dos três pilotos: os primeiros segundos de cada clipe real')

def camera():
    s='<rect width="1920" height="1080" fill="#edf3fc"/><g id="camera-world"><rect x="-400" y="-300" width="2700" height="1700" fill="#edf3fc"/><path d="M-400 850H2400V1400H-400Z" fill="#dce8f5"/>'
    s+='<rect x="210" y="320" width="820" height="420" rx="24" fill="white" stroke="#b7c9e2" stroke-width="4"/><text x="250" y="400" font-size="38" fill="#263348" font-weight="800">MESMA REGRA · DOIS ESTADOS</text><g fill="#e9f0fc"><rect x="250" y="445" width="330" height="240" rx="16"/><rect x="650" y="445" width="330" height="240" rx="16"/></g><circle cx="415" cy="540" r="43" fill="#1b5cf3"/><path d="M760 540L797 575L860 500" fill="none" stroke="#0b7a54" stroke-width="15" stroke-linecap="round"/><text x="415" y="640" text-anchor="middle" font-size="28" fill="#263348">VERIFICAR</text><text x="815" y="640" text-anchor="middle" font-size="28" fill="#263348">RESULTADO</text>'
    s+=actor('julio','cam-julio',1320,100,1)+actor('zappy','cam-zappy',1030,480,.43)+'</g>'
    s+='<g id="camera-top" style="display:none"><rect width="1920" height="1080" fill="#e7eef8"/><rect x="440" y="260" width="1040" height="570" rx="24" fill="white" stroke="#a7bdd9" stroke-width="5"/><path d="M610 670V420H1240V680" fill="none" stroke="#b2c9ef" stroke-width="65" stroke-linecap="round" stroke-linejoin="round"/><circle cx="610" cy="670" r="64" fill="#ffc02e"/><path d="M1195 670L1235 710L1310 625" fill="none" stroke="#0b7a54" stroke-width="22" stroke-linecap="round"/><text x="960" y="950" text-anchor="middle" fill="#263348" font-size="35">VISTA PRÓPRIA PARA POSIÇÃO E TRAJETO</text></g>'
    s+='<g id="camera-guides-layer" fill="none" stroke="#c8246f" stroke-width="3" stroke-dasharray="15 12" opacity=".7"><rect x="84" y="92" width="1752" height="916"/><path d="M960 92V1008M84 540H1836" opacity=".4"/></g><rect x="84" y="25" width="670" height="52" rx="8" fill="#0f1a33"/><text id="camera-shot-label" x="110" y="61" font-size="27" fill="white">PLANO GERAL</text>'
    return wrap(s,label='Demonstração de planos de câmera em uma cena 2D')

def transition():
    s='<defs><clipPath id="transition-clip"><circle id="transition-iris" cx="960" cy="540" r="1400"/></clipPath></defs><g id="transition-new"><rect width="1920" height="1080" fill="#e2efe9"/><text x="130" y="170" font-size="65" font-weight="850" fill="#0f1a33">NOVA SITUAÇÃO</text><rect x="250" y="350" width="930" height="440" rx="30" fill="white"/><path d="M440 570L570 700L900 440" fill="none" stroke="#0b7a54" stroke-width="45" stroke-linecap="round"/>'+actor('debora','trans-debora',1290,200,.9)+'</g><g id="transition-old"><rect width="1920" height="1080" fill="#e7efff"/><text x="130" y="170" font-size="65" font-weight="850" fill="#0f1a33">SITUAÇÃO INICIAL</text><circle cx="710" cy="580" r="230" fill="#ffc02e"/><text x="710" y="670" text-anchor="middle" font-size="260" font-weight="850" fill="#0f1a33">?</text>'+actor('helena','trans-helena',1290,200,.9)+'</g>'
    return wrap(s,label='Comparação de transições entre duas cenas vetoriais')

def clip_paragraphs(rel,clip):
    """Falas do clipe, lidas do bloco ElevenLabs do roteiro, sem as tags de voz."""
    text=(ROOT/rel).read_text(encoding='utf-8')
    block=text[text.index(f'`{clip}`'):]
    block=block[block.index('```text')+7:]
    block=block[:block.index('```')]
    return [re.sub(r'\s+',' ',re.sub(r'\[[^\]]*\]','',p)).strip() for p in block.strip().split('\n\n') if p.strip()]

P3=clip_paragraphs('docs/aulas-interativas/pais/pensar-tambem-se-treina/pensar-tambem-se-treina-aula-1.roteiro.md','video-a1-abertura')
PILOTS=[
 ('p1','Piloto 1 · Computação · Faísca 5–6','“Quem vem depois?”, aula 1, clipes computacao-faisca-a01-p01 e -p02','docs/aulas-interativas/faisca/computacao/roteiros/aula-1.md','Helena conduz; Debinha no jardim e Dedé no céu, crianças. Descobrir fazendo.',[
  ('Conjunto','Debinha enfeitou o jardim.','Helena à direita, Debinha à esquerda, o cordão do jardim entre as duas. Nada se move além da entrada de Debinha.','Apresentar a situação antes da ideia.'),
  ('Detalhe da fila','Uma flor, uma abelha. Outra flor, outra abelha.','Cada figura aparece no cordão quando é nomeada, da esquerda para a direita. Os dois últimos lugares já estão vazios e marcados.','Montar a sequência no ritmo da fala.'),
  ('Mesmo detalhe','Percebeu o pedacinho que volta?','O dedo de Helena percorre a fila da esquerda para a direita. Um arco envolve o primeiro par e depois o segundo. Pausa de 2 s com a imagem parada.','Tornar o par visível sem dizer a regra pronta.'),
  ('Médio de Helena','Vou bater uma palma para a flor e levantar as mãos para a abelha. Palma, mãos ao alto.','Helena faz as duas poses com o corpo inteiro: palma (as duas mãos juntas) e mãos ao alto. Cada pose acende a figura correspondente, que aparece num canto.','Dar à criança um gesto para cada figura: resposta sem leitura.'),
  ('Conjunto','Vamos repetir?','Helena repete palma e mãos ao alto, devagar, com o dedo passando de figura em figura. Debinha imita os gestos.','Convidar a criança a fazer junto.'),
  ('Detalhe dos lugares vazios','Agora faltam dois enfeites.','Os dois lugares vazios pulsam uma vez e ficam vazios. Helena volta ao repouso, olhando para a fila.','Passar a vez: completar é o Faça você.'),
  ('Fusão para a noite','Já anoiteceu. Dedé fez um cordão com luas e estrelas.','O jardim escurece numa fusão de 1 s e vira céu. Dedé entra pela esquerda; o cordão novo ocupa o mesmo lugar do anterior.','Mesma estrutura, figuras novas.'),
  ('Detalhe do cordão','Vamos descobrir o que volta? Olhe duas figuras de cada vez.','Um arco envolve lua e estrela. Os outros pares ficam sem marca.','Olhar o par antes de continuar.'),
  ('Mesmo detalhe','Aponte a primeira. E agora a segunda.','O dedo de Helena para na lua, espera 1,5 s, passa para a estrela e espera de novo. A lacuna não é preenchida.','Dar tempo para a criança apontar junto.'),
  ('Médio + cordão','Você pode usar os mesmos gestos de antes com as novas figuras.','Helena faz palma na lua e mãos ao alto na estrela. Corte para o cordão com a lacuna; repouso.','Transferir o gesto para o caso novo.')]),
 ('p2','Piloto 2 · Educação financeira · Arquiteto 13–14','“Para que existe dinheiro?”, aula 1, clipe olitef-arquiteto-fundamentos-a01-p01','docs/aulas-interativas/arquiteto/educacao-financeira/roteiros/olitef-arquiteto-fundamentos-a01.roteiro.md','Helena narra; Debinha, versão Arquiteto, monta uma mostra de fotos. Laboratório de ideias. Storyboard completo em docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/aula-01.storyboard.md.',[
  ('Geral da bancada','O clube de fotografia da escola vai montar uma mostra no pátio, e Debinha ficou com as compras.','Debinha Arquiteto organiza fotos na bancada; Helena entra pela direita. A bancada tem três áreas fixas: fotos, gráfica e verba.','Situação com consequência real.'),
  ('Médio no balcão','Na gráfica, ela teve uma ideia ousada: pagar as impressões com uma das fotos da mostra. Será que a gráfica topou?','Meme vetorial de 2 s: Debinha estende a foto e o dono da gráfica levanta uma sobrancelha. Pausa de 3 s com a imagem parada.','Humor da situação e uma previsão rápida.'),
  ('Comparação','É para isso que o dinheiro existe: em vez de procurar alguém que queira exatamente o que você tem, todo mundo aceita a mesma medida, o real.','A seta foto ⇄ impressão é riscada; etiquetas em reais aparecem lado a lado, do mesmo tamanho. Helena sai do quadro para liberar a leitura.','O dinheiro como medida comum.'),
  ('Detalhe da verba','O caixa da mostra tem cento e oitenta reais. Antes de escolher qualquer coisa, o clube protege quarenta para a próxima mostra.','Barra de R$ 180 em escala fixa. A parte de R$ 40 se separa, ganha um cadeado e o rótulo RESERVA.','A reserva sai primeiro.'),
  ('Mesmo detalhe','Sobram cento e quarenta para o pedido. As impressões custam oitenta e nove reais e cinquenta centavos, e com elas o pedido já ocupa boa parte desse espaço.','A parte de impressões ocupa R$ 89,50 da barra. O que sobra fica pontilhado, sem número.','Mostrar o gasto sem fazer a conta.'),
  ('Comparação de propostas','Falta o suporte para pendurar as fotos, e há duas propostas: um painel, por cinquenta reais, ou um varal, por trinta e dois.','Painel e varal lado a lado, na mesma escala, encostados ao trecho pontilhado, sem entrar nele.','Duas hipóteses com o mesmo estado inicial.'),
  ('Mesma comparação','Arrisque um palpite antes da conta: sem mexer na reserva, quais suportes cabem no que sobrou, testando um de cada vez?','Os dois cartões fora da barra e o trecho livre pontilhado. Helena em escuta, pausa de 4 s; nada é riscado nem calculado.','A previsão fica com o estudante; mudar a reserva é o teste do Faça você.')]),
 ('p3','Piloto 3 · Pais · Pensar também se treina','Aula 1, clipe video-a1-abertura','docs/aulas-interativas/pais/pensar-tambem-se-treina/pensar-tambem-se-treina-aula-1.roteiro.md','Helena narra como mãe. Júlio, Debinha (8) e Dedé (12) participam das cenas.',[
  ('Médio de Helena',P3[0],'Helena de frente, fundo claro da sala. Um aceno curto na saudação e repouso.','Vínculo com quem conduz.'),
  ('Geral da casa',P3[1],'Sala da casa. Júlio, Debinha e Dedé entram um de cada vez quando são nomeados; nome e idade num cartão discreto.','Apresentar quem é quem.'),
  ('Quinta à noite',P3[2],'Júlio recolhe a louça. Mostrar o Sistema Solar e o caderno de Dedé. Debinha fecha seu livro. Nas citações, alternar a voz e a boca para cada filho.','Reconhecer as cenas da própria casa.'),
  ('Três quadros',P3[3],'Três quadros em sequência, com o dia escrito: mesada, figurinhas, brinquedo. O último fica.','Terceira situação: escolha e espera.'),
  ('Médio de Helena',P3[4],'Helena relembra o caderno, os planetas e o álbum antes de fazer a pergunta.','Nomear o rótulo que a aula vai desmontar.'),
  ('Detalhe da folha',P3[5],'Pausa de 2 s na pergunta. Depois a folha com cinco pedidos marcados como urgentes; um papel desliza e cobre quatro; a primeira linha fica em destaque.','Mostrar a ajuda que não faz pelo filho.'),
  ('Diagrama',P3[6],'Ciclo de quatro passos desenhado em sequência: escolher, tentar, ver, ajustar. Helena aponta uma vez e sai.','Definir o termo pelo que se faz.'),
  ('Médio + percurso',P3[7],'Percurso das oito aulas em três grupos ao lado de Helena. Repouso no convite.','Dar confiança e fechar a parte.')])]

def storyboards():
    out=[]
    for pid,title,clip,src,cast,rows in PILOTS:
        t=0.0;body=''
        for plano,fala,imagem,funcao in rows:
            words=len(fala.replace('…',' ').split());dur=words/2.6+.8
            body+=f'<tr><td>{t:.0f}–{t+dur:.0f} s</td><td>{e(plano)}</td><td>{e(fala)}</td><td>{e(imagem)}</td><td>{e(funcao)}</td></tr>';t+=dur
        out.append(f'<article class="story" id="{pid}"><h3>{e(title)}</h3><p class="mini">{e(clip)} · ≈ {t:.0f} s pela fala · roteiro: <a href="../../../{src}">{e(src.split("/")[-1])}</a></p><p>{e(cast)}</p><div class="table-wrap"><table><thead><tr><th>Tempo</th><th>Plano</th><th>Fala do roteiro</th><th>Imagem e movimento</th><th>Função</th></tr></thead><tbody>{body}</tbody></table></div></article>')
    return ''.join(out)

def main():
    tokens={
     'REFERENCES':references(),'CHILD_PROFILES':profiles('child'),'TEEN_PROFILES':profiles('teen'),
     'CAST_GALLERY':gallery(),'LESSON_STAGE':lesson(),'CAMERA_STAGE':camera(),'TRANSITION_STAGE':transition(),
     'RIG_INITIAL':inline('helena','rig-inicial',True),
     'CAST_OPTIONS':''.join(f'<option value="{c["id"]}">{e(c["nome"])} · {e(c.get("papel",c["idade"]))}</option>' for c in CAST if c.get('kind')!='official-existing'),
     'RIG_TEMPLATES':''.join(f'<template id="rig-template-{c["id"]}">{inline(c["id"],"rig-tpl-"+c["id"])}</template>' for c in CAST if c.get('kind')!='official-existing'),
     'STORYBOARDS':storyboards()}
    chapters=[];nav=[]
    for i,(id,title,body) in enumerate(SECTIONS,1):
        for key,val in tokens.items():body=body.replace('@@'+key+'@@',val)
        chapters.append(f'<section class="chapter" id="{id}"><p class="chapter-number">{i:02} / {len(SECTIONS):02}</p><h2>{title}</h2>{body}</section>')
        short={'decisao':'A proposta','metodo':'Método e limites','referencias':'Análise dos 11 vídeos','anatomia':'Estrutura de uma aula','publicos':'Os três públicos','criancas':'Crianças · 5–10','adolescentes':'Adolescentes · 11–17','adultos':'Adultos e pais','familia':'A família em flat 2D','rig':'Olhos, boca e rig','camera':'Planos de câmera','movimento':'Movimento e transições','roteiros':'Três pilotos reais','producao':'EdiSVG → EdiAula','acervo':'Acervo e contratos','qualidade':'Qualidade e validação','economia':'Implantação e custo','fontes':'Fontes'}[id]
        nav.append(f'<a href="#{id}"><span>{i:02}</span>{short}</a>')
    css=(HERE/'estudo.css').read_text(encoding='utf-8');js=(HERE/'estudo.js').read_text(encoding='utf-8')
    html=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Proposta de aulas animadas do Sistema Zero em flat 2D: família vetorial articulada, três linguagens, pilotos reais e produção no EdiSVG e no EdiAula."><title>Aulas animadas em flat 2D · Sistema Zero</title><style>{css}</style></head><body>
    <header class="masthead"><a class="brand" href="#inicio"><img src="../../../packages/ui/assets/marca/icon-kids.svg" alt=""><span>SISTEMA ZERO<small>AULAS ANIMADAS · PROPOSTA</small></span></a><span class="edition">22 DEZ 2026 · PROPOSTA</span><button type="button" id="imprimir">Imprimir / salvar PDF</button></header>
    <div class="layout"><nav class="toc" aria-label="Capítulos do estudo"><div class="label">CADERNO DE DIREÇÃO</div>{''.join(nav)}</nav><main><section id="inicio" class="cover"><p class="eyebrow">Família · pedagogia · movimento</p><h1>O pensamento ganha movimento.</h1><p class="lead">As aulas do Sistema Zero passam a ser animações flat 2D feitas por nós: a nossa família desenhada em vetor, três linguagens para sete faixas e a fala que já escrevemos no ElevenLabs. Começamos por Pensamento computacional, Computação, Matemática, Educação financeira e o curso dos pais.</p><div class="facts"><div class="fact"><b>11</b><span>vídeos de referência</span></div><div class="fact"><b>919</b><span>quadros examinados</span></div><div class="fact"><b>3</b><span>linguagens · 7 perfis</span></div><div class="fact"><b>5</b><span>cursos na primeira onda</span></div></div><div class="cover-art">{cover()}</div><p class="mini" style="margin-top:16px">Base: 11 vídeos de referência (56 min 17 s), o Guia de Perfis Pedagógicos, o acervo da família e o código do EdiSVG e do EdiAula.</p></section>{''.join(chapters)}<footer class="footer">Sistema Zero · proposta de aulas animadas · 22/12/2026<br>Fonte editorial, geometria e evidências consultáveis no repositório. <a href="README.md">Leia-me</a> · <a href="VERIFICACAO.md">Estado de verificação</a></footer></main></div><script>{js}</script></body></html>'''
    html=html.replace('<title>Aulas', '<link rel="icon" href="../../../packages/ui/assets/marca/icon-kids.svg"><title>Aulas')
    html=html.replace('<g id="rig-host">','<g id="rig-host" transform="translate(90 0)">')
    html=html.replace('x="555"','x="655"')
    html=html.replace('M340 117H525M295 164H525M285 211H525M358 350H525M352 397H525M285 614H525','M430 117H625M385 164H625M375 211H625M448 350H625M442 397H625M375 614H625')
    html=html.replace('<div class="facts">','<p style="margin-top:22px"><a href="revisao-visual.html" class="primary" style="display:inline-block;padding:12px 20px;border-radius:9px;text-decoration:none">Ver a família lado a lado com o acervo →</a></p><div class="facts">',1)
    html=html.replace('<div class="table-wrap">','<div class="table-wrap" role="region" aria-label="Tabela de referência; pode rolar horizontalmente" tabindex="0">')
    if re.search(r'@@[A-Z_]+@@',html):raise ValueError('Marcador sem substituição')
    (HERE/'index.html').write_text(html,encoding='utf-8')
    print(f'index.html: {len(html):,} caracteres; {len(SECTIONS)} capítulos; {len(CAST)} personagens; {len(VIDEOS)} referências')

if __name__=='__main__':main()
