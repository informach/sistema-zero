from pathlib import Path
import json,base64,html,re,io,sys,uuid,zipfile
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from projeto import BASE
from projeto import REPO
DESIGN=json.loads((BASE/'autoria/design-repositorio.json').read_text(encoding='utf-8'))
PALETTES={
'faisca':('#104B3C','#0D8D61','#E8F6ED','#FFD253'),
'explorador':('#153E70','#286BCC','#EBF3FF','#FFCC4C'),
'construtor':('#46306F','#7955B8','#F2EDFA','#FFD261'),
'inventor':('#124B5B','#16849A','#E8F6F6','#FFC958'),
'arquiteto':('#163B5E','#256A9E','#EFF5FA','#EBC45C'),
'visionario':('#21364B','#287F91','#EFF5F5','#E8BE61'),
'realizador':('#1D443F','#367F70','#F0F5F1','#DFB95E'),
'realizador-responsaveis':('#403528','#98702F','#FAF4E7','#F1CD73'),
'realizador-educadores':('#243C58','#3A729F','#EDF3F9','#EEC56D')}
TAKE={
'dinheiro':'O dinheiro facilita trocas; o valor disponível muda quando é usado.',
'pagamentos':'Saldo, meio de pagamento e crédito têm funções diferentes.',
'necessidades':'A escolha precisa ser analisada pela situação, finalidade e recursos.',
'orcamento':'Entradas menos saídas, no mesmo período, mostram o saldo.',
'precos':'Compare a mesma quantidade e inclua o custo completo.',
'metas':'O que já existe, o que falta e o prazo precisam caber no mesmo plano.',
'porcentagem':'A porcentagem é uma relação com um total: primeiro identifique a base.',
'descontos':'Valor do desconto e preço final são grandezas diferentes.',
'juros-simples':'A taxa usa o mesmo capital inicial em cada período.',
'juros-compostos':'O saldo atualizado pode se tornar a nova base.',
'credito':'Uma parcela pequena pode formar um compromisso total maior.',
'inflacao':'Mais reais não garantem maior poder de compra.',
'selic':'Selic é referência de juros; não é inflação nem produção.',
'pib':'Produção agregada não explica sozinha a distribuição da renda.',
'poupar':'Um depósito novo é aporte; não é automaticamente rendimento.',
'risco':'Prazo, acesso, oscilação e devedor entram na comparação.',
'renda-fixa':'A regra é conhecida; isso não elimina todos os riscos.',
'indexadores':'Índices e taxas têm funções, períodos e métodos diferentes.',
'poupanca':'O hábito de poupar é diferente do produto caderneta de poupança.',
'titulos-publicos':'Reconheça o devedor, a regra e o fluxo de pagamentos.',
'cdb':'Credor e sócio têm relações diferentes com a instituição ou empresa.',
'garantias':'Proteção depende de produto, emissor, limites e condições.',
'acoes':'Preço e distribuições precisam ser considerados no resultado.',
'bolsa':'A instituição, o índice e os ativos não são a mesma coisa.',
'retorno-real':'Compare dinheiro e preços no mesmo período e explicite os custos.',
'valor-tempo':'Coloque os fluxos na mesma data sob hipóteses claras.',
'digital':'A oferta precisa mostrar custo e condições; urgência não substitui verificação.',
'prova':'Leia o que se pede, represente, resolva e confira.'}

def esc(s):return html.escape(str(s))
def icon(name):return DESIGN['icons'][name]
def card(title,text,tone='azul',ico='livro'):
    paras=''.join('<p>'+esc(x)+'</p>' for x in text.split('\n\n') if x)
    return f'<div class="cartao cartao--{tone}">{icon(ico)}<div class="cartao-corpo"><h3>{esc(title)}</h3>{paras}</div></div>'

def svg_diagram(key,band):
    dark,accent,light,gold=PALETTES[band];young=band in ['faisca','explorador']
    boxes={
    'dinheiro':['5 disponíveis','3 usadas','2 ficaram'],
    'pagamentos':['Saldo','Pagamento','Novo saldo'],
    'necessidades':['Situação','Finalidade','Escolha'],
    'orcamento':['Entradas','Saídas','Saldo'],
    'precos':['Produto + quantidade','Outros custos','Custo completo'],
    'metas':['Já tenho','Quanto falta?','Próximo aporte'],
    'porcentagem':['Um todo','Duas partes iguais','Uma metade'],
    'descontos':['Preço inicial','Parte retirada','Preço final'],
    'credito':['Preço à vista','Parcelas e datas','Total e condições'],
    'inflacao':['Mesma cesta','Preços novos','O que posso comprar?'],
    'selic':['Copom','Meta da Selic','Efeitos nos juros'],
    'pib':['Bens e serviços','Produção final','Um período'],
    'poupar':['Valor inicial','Novo depósito','Saldo atualizado'],
    'risco':['Quando preciso?','Quando posso usar?','A condição atende?'],
    'renda-fixa':['Quem recebeu?','Qual combinado?','Quando devolve?'] if young else ['Prefixada','Pós-fixada','Híbrida'],
    'indexadores':['Juros: Selic / CDI','Preços: IPCA / IGP-M','Qual referência?'],
    'poupanca':['Valor depositado','Período e regra','Crédito de rendimento'],
    'titulos-publicos':['Pessoa que empresta','Tesouro Nacional','Compromisso'],
    'cdb':['CDB: banco','Debênture: empresa','Ação: participação'],
    'garantias':['Qual produto?','Qual instituição?','Quais condições?'],
    'acoes':['Participação: 5','Pode valer 4','Pode valer 6'] if young else ['Compra: 50','Venda: 48 + renda: 4','Resultado bruto: 2'],
    'bolsa':['B3: instituição','Ibovespa: índice','Ativos negociados'] if band!='faisca' else ['O que é negociado','Quem compra ou vende','Onde se organiza'],
    'retorno-real':['Resultado bruto','Resultado líquido','Poder de compra'],
    'valor-tempo':['Hoje','Data de cada fluxo','Uma referência'],
    'digital':['Preço anunciado','Condições e custos','Verificar antes'],
    'prova':['O que se pede?','Quais dados?','Conferir o resultado']}
    labels=boxes.get(key,['Observar a situação','Escolher um critério','Conferir e retomar'])
    if band=='faisca' and key=='metas':labels=['Começo: 2','Rodada 1: 4','Rodada 2: 6']
    if key in ['juros-simples','juros-compostos']:
        labels=['Inicial: 100','Período 1: 110','Período 2: '+('120' if key=='juros-simples' else '121')]
    content=''
    for i,label in enumerate(labels):
        x=12+i*222
        content+=f'<rect x="{x}" y="28" width="205" height="94" rx="18" fill="{light}" stroke="{accent}" stroke-width="1.4"/><circle cx="{x+27}" cy="52" r="13" fill="{accent}"/><text x="{x+27}" y="57" fill="white" text-anchor="middle" font-size="14" font-weight="800">{i+1}</text>'
        words=label.split();lines=[];line=''
        for w in words:
            if len(line+' '+w)>23:lines.append(line);line=w
            else:line=(line+' '+w).strip()
        lines.append(line)
        for j,l in enumerate(lines):content+=f'<text x="{x+102}" y="{88+j*20}" text-anchor="middle" fill="{dark}" font-size="16" font-weight="800">{esc(l)}</text>'
        if i<2 and key in ['dinheiro','pagamentos','orcamento','metas','descontos','poupar','juros-simples','juros-compostos','valor-tempo']:
            content+=f'<path d="M{x+207} 78h13m-5-5 5 5-5 5" fill="none" stroke="{accent}" stroke-width="2"/>'
    if band=='faisca' and key in ['dinheiro','metas','acoes']:
        counts={'dinheiro':[5,3,2],'metas':[2,4,6],'acoes':[5,4,6]}[key]
        for i,count in enumerate(counts):
            for j in range(count):content+=f'<circle cx="{42+i*222+j*25}" cy="111" r="8" fill="{gold}" stroke="{accent}" stroke-width="1"/>'
    return f'<svg class="diagrama" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 140" role="img" aria-label="{esc("; ".join(labels))}" style="font-family:Nunito,Arial,sans-serif">{content}</svg>'

def cover_svg(band):
    dark,accent,light,gold=PALETTES[band]
    kid=band in ['faisca','explorador','construtor']
    circles=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{gold if j%2 else "#ffffff"}" opacity=".12"/>' for j,(x,y,r) in enumerate([(80,100,100),(710,150,150),(610,530,95),(180,490,125)]))
    lines=f'<path d="M95 480C200 510 220 300 345 365S530 210 695 300" fill="none" stroke="{gold}" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 23" opacity=".8"/>'
    figures=''
    for i,(x,y,title,small) in enumerate([(85,150,'ESCOLHER','o que faz sentido'),(315,245,'PLANEJAR','um passo de cada vez'),(535,125,'COMPREENDER','olhar, comparar e conferir')]):
        figures+=f'<g transform="translate({x} {y}) rotate({[-8,5,-4][i]} 90 100)"><rect width="185" height="225" rx="28" fill="white" opacity=".97"/><rect x="25" y="30" width="135" height="72" rx="14" fill="{light}"/>'
        if i==0:figures+=f'<circle cx="70" cy="66" r="22" fill="{gold}"/><path d="m112 53 12 13-12 13" fill="none" stroke="{accent}" stroke-width="7" stroke-linecap="round"/>'
        if i==1:figures+=f'<path d="M40 82h22V62h22V45h25V30h23" fill="none" stroke="{accent}" stroke-width="9" stroke-linejoin="round"/><circle cx="136" cy="31" r="10" fill="{gold}"/>'
        if i==2:figures+=f'<circle cx="85" cy="61" r="23" fill="none" stroke="{accent}" stroke-width="8"/><path d="m105 80 22 18" stroke="{accent}" stroke-width="9" stroke-linecap="round"/>'
        figures+=f'<text x="92" y="140" fill="{dark}" text-anchor="middle" font-family="Nunito,Arial" font-weight="800" font-size="16">{title}</text><text x="92" y="168" fill="{dark}" text-anchor="middle" font-family="Nunito,Arial" font-size="11">{small}</text></g>'
    mascot=''
    if kid:
        p=REPO/'docs/design/zappy-vagalume/mestres/happy.png'
        if p.exists():mascot=f'<image href="data:image/png;base64,{base64.b64encode(p.read_bytes()).decode()}" x="45" y="385" width="240" height="240"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1588" height="1380" viewBox="0 0 794 690"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="{accent}"/><stop offset="1" stop-color="{dark}"/></linearGradient></defs><rect width="794" height="690" fill="url(#bg)"/>{circles}{lines}{figures}{mascot}</svg>'

def cover(p):
    art='data:image/svg+xml;base64,'+base64.b64encode(cover_svg(p['slug']).encode()).decode()
    photo=BASE/'ilustracoes/troca-no-mercado.png'
    if p['slug'] in ['faisca','explorador'] and photo.exists():art='data:image/png;base64,'+base64.b64encode(photo.read_bytes()).decode()
    logo=(REPO/'packages/ui/assets/marca/sistema-zero-kids-vertical-fundo-escuro.svg').read_text(encoding='utf-8')
    logo=logo[logo.find('<svg'):].replace('<svg','<svg class="capa-logo"',1)
    if p['slug'].startswith('realizador'):logo='<div class="capa-logo marca-adulta">SISTEMA<br><strong>ZERO</strong></div>'
    if p['slug'] in ['realizador-responsaveis','realizador-educadores']:
        mark='familia' if p['slug']=='realizador-responsaveis' else 'escola'
        logo=(REPO/f'packages/ui/assets/marca/sistema-zero-{mark}-vertical-fundo-escuro.svg').read_text(encoding='utf-8')
        logo=logo[logo.find('<svg'):].replace('<svg','<svg class="capa-logo"',1)
    return f'<section class="page capa capa-financas" data-id="capa"><div class="capa-arte" style="background-image:url({art})"></div><div class="capa-painel"></div><div class="capa-selo">{icon("livro")}<span>Apostila do curso</span></div><h1 class="capa-titulo"><span>Educação</span><em>financeira</em></h1><p class="capa-frase">{esc(p["title"])}</p><p class="capa-frase-baixo">{esc(p["name"])} • {esc(p["ages"].split(";")[0])}</p>{logo}</section>'

def sheet(title,kicker,subtitle,body,p,id):
    return f'<section class="page" data-id="{id}"><div class="inner"><header class="topo"><div class="kicker">{esc(kicker)}</div><h2>{esc(title)}</h2><p>{esc(subtitle)}</p></header><div class="content">{body}</div></div><footer class="page-no"><span class="brand">Educação financeira • {esc(p["name"])} | Apostila do curso</span><span class="contador"></span></footer></section>'

def summary(script):
    paras=script.split('\n\n')[:-1]
    # A explicação integral está na fala do vídeo; a apostila conserva as ideias de consulta.
    selected=[]
    for p in paras:
        sentences=re.split(r'(?<=[.!?])\s+',p)
        text=' '.join(sentences[:2])
        if text:selected.append(text)
    return '\n\n'.join(selected)

def style(p):
    dark,accent,light,gold=PALETTES[p['slug']]
    size=14 if p['slug']=='faisca' else 12.6 if p['slug']=='explorador' else 12 if p['slug']=='construtor' else 11.2
    return DESIGN['css']+f'''
body{{--fundo:#fafbf8;--tinta:{dark};--texto:#354550;--destaque:{accent};--destaque-claro:{light};--caminho:{accent};--entrega-fundo:{light};--entrega-borda:{accent};--entrega-texto:{dark};--entrega-rotulo:{accent};--entrega-forte:{dark};--capa-painel:{dark};--capa-amarelo:{gold};--capa-frase:#e9f2f4;--selo-fundo:{accent};--selo-topo:592px;--selo-altura:73px;--selo-largura:440px;--selo-letra:23px;--titulo-topo:692px;--frase-largura:620px}}
.capa-selo .icone{{width:30px;height:30px}}.marca-adulta{{font:800 26px/1 'Baloo 2';color:white;text-align:center;letter-spacing:.04em}}.marca-adulta strong{{color:{gold};font-size:42px}}
.topo{{margin-bottom:17px;flex:none}}.topo h2{{font-size:29pt;margin:8px 0 9px;text-wrap:balance}}.topo>p{{font-size:11pt;line-height:1.4;max-width:620px}}.topo .kicker{{display:flex;align-items:center;gap:8px}}
.cartao p,.nota p,.entrega p{{font-size:{size}pt;line-height:1.43;font-weight:500}}.cartao h3{{font-size:16pt}}.cartao .icone{{flex:none;width:25px;height:25px}}.cartao{{padding:16px 18px;gap:13px}}.diagrama{{display:block;width:100%;height:140px;flex:none}}.mapa{{display:grid;grid-template-columns:1fr 1fr;gap:11px}}.mapa-item{{background:white;border:1px solid #dae4e5;border-radius:15px;padding:13px 15px;display:flex;gap:12px;align-items:center;min-height:73px}}.mapa-num{{background:{light};color:{accent};font:800 24px 'Baloo 2';width:39px;height:39px;text-align:center;border-radius:12px;flex:none}}.mapa-item p{{font-size:10.5pt;line-height:1.3;font-weight:700}}.content>.texto{{font-size:{size}pt;line-height:1.43}}.content>.texto p+p{{margin-top:8px}}.cartao--azul{{background:{light};border-color:#d5e5eb}}.cartao--azul h3{{color:{dark}}}.page-no{{font-size:8.5pt}}.guarde{{font-size:{size}pt;background:{dark};color:white;border-radius:18px;padding:17px 20px;line-height:1.4;font-weight:700}}.continua .topo h2{{font-size:24pt}}.practice-block{{background:white;border:1px solid #d9e4e6;border-radius:16px;padding:17px 20px}}.practice-block h3{{font-size:15pt;margin-bottom:9px}}.practice-block p,.practice-block li{{font-size:{size}pt;line-height:1.42}}.practice-block ul{{padding-left:24px;margin:10px 0 0}}.practice-block li+li{{margin-top:6px}}.resposta-livre{{border-bottom:2px dotted #c3d4d8;height:55px;margin-top:12px}}.apoio-video{{background:{light};border-radius:12px;padding:13px 17px;font-size:10.6pt;line-height:1.4}}
'''

def generate_html_legacy():
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))
    from perfis import PROFILES
    target=BASE/'apostilas';target.mkdir(exist_ok=True);manifest=[]
    from realizador_papeis import profiles_and_courses
    for p,c in list(zip(PROFILES,courses))+profiles_and_courses():
        pages=[cover(p)]
        welcome=card('A aula acontece em vídeo','Esta apostila é uma consulta opcional para acompanhar as explicações e retomar uma ideia. Você pode ouvir, pausar e repetir. O material escrito não é uma aula obrigatória.',ico='filme')
        welcome+=card('Seu caminho','Curso em vídeo → atividades básicas → atividades intermediárias → atividades avançadas → revisão final. As atividades mostram o que você já consegue usar em situações novas.','amarelo','mapa')
        if c.get('foundationModule'):welcome+=card('Primeiro, os fundamentos','Este curso começa pelas 14 aulas comuns de fundamentos financeiros do Realizador. Depois vêm as seis aulas próprias deste papel. Consulte também a apostila do estudante adulto.','verde','livro')
        if p['slug']=='faisca':welcome+=card('Com uma pessoa próxima','A criança escolhe, aponta, fala, desenha ou usa seus meios de comunicação. O adulto pode ler e operar o aparelho seguindo a decisão dela. Conhecer dinheiro não depende de ter dinheiro próprio.','verde','pessoa')
        pages.append(sheet('Para acompanhar e descobrir','Educação financeira',p['promise'],welcome,p,'abertura'))
        overview='<div class="mapa">'+''.join(f'<div class="mapa-item"><span class="mapa-num">{j:02d}</span><p>{esc(l["title"])}</p></div>' for j,l in enumerate(c['lessons'],1))+'</div>'
        pages.append(sheet('O caminho das aulas','Mapa do curso','Uma ideia por parte. Volte ao vídeo sempre que precisar.',overview,p,'mapa'))
        content_pages=[]
        for li,l in enumerate(c['lessons'],1):
            for si,a in enumerate(l['parts'],1):
                core=summary(a['script']);example=a.get('resolvedExample',a['script'].split('\n\n')[-1]);take=a.get('takeaway',TAKE.get(a['topic'],a['objective']))
                body=svg_diagram(a['topic'],p['slug'])+card('Entenda a ideia',core,ico='livro')+card('Veja no exemplo',example,'amarelo','olho')+f'<div class="guarde">{esc(take)}</div>'
                pages.append(sheet(a['title'],f'Aula {li:02d} • Parte {si} • Consulta do vídeo','',body,p,a['key']))
                content_pages.append(dict(part=a,lesson=li,position=si,summary=core,example=example,takeaway=take))
                if a['optionalActivity']:
                    x=a['optionalActivity']
                    body=card('O que comparar',x['instructions'],'amarelo','toque')+card('Confira depois de tentar',x['feedback'],'verde','certo')+card('O que observar',x['evidence'],ico='olho')
                    pages.append(sheet(x['title'],f'Aula {li:02d} • Uma experiência curta','O vídeo ensina a ideia. Esta experiência ajuda a observá-la.',body,p,a['key']+'-experiencia'))
        pages.append(sheet('Aprender, praticar e voltar','Seu próximo passo','Uma dúvida indica o que pode ser retomado.',card('Na prática','Nas bibliotecas, escolha uma situação, faça uma tentativa e confira a explicação. Se aparecer uma dúvida, volte à parte do vídeo ligada ao assunto.','amarelo','mapa')+card('Depois de uma tentativa','Observe se a dificuldade foi ler, calcular, escolher a regra ou interpretar o que se pede. Registre o apoio que ajudou e tente uma situação diferente.','verde','lista'),p,'fechamento'))
        document=f'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Apostila de consulta • Educação financeira • {esc(p["name"])}</title><style>{style(p)}</style><body>'+''.join(pages)+'</body></html>'
        path=target/f'{p["slug"]}.html';path.write_text(document,encoding='utf-8')
        (target/f'{p["slug"]}-conteudo.json').write_text(json.dumps(content_pages,ensure_ascii=False,indent=2),encoding='utf-8')
        manifest.append(dict(profile=p['slug'],name=p['name'],html=str(path),pdf=str(BASE/'pdf'/f'Apostila-Educacao-Financeira-{p["name"]}.pdf'),screenshots=str(BASE/'autoria/visual-final'/p['slug']),kind='apostila',theme=PALETTES[p['slug']]))
    (BASE/'autoria/manifesto-visual.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    return manifest

def generate_html():
    from visual_por_faixa import generate
    return generate()

def make_fonts():
    dest=BASE/'autoria/fontes';dest.mkdir(exist_ok=True);result=[]
    for name,key in [('Nunito','nunito'),('Baloo 2','baloo')]:
        for weight,kind in [(400,'Regular'),(800,'Bold')]:
            cached=dest/(name.replace(' ','')+'-'+kind+'.ttf')
            if cached.exists():
                result.append((name,kind,cached));continue
            original=dest/'originais'/(name.replace(' ','')+'.ttf')
            font=TTFont(original) if original.exists() else TTFont(io.BytesIO(base64.b64decode(DESIGN[key])))
            if 'fvar' in font:font=instantiateVariableFont(font,{'wght':weight},inplace=True)
            if 'STAT' in font:del font['STAT']
            # Instâncias estáticas preservam glifos, métricas e composição da
            # família canônica; o Word recebe os pesos 400 e 800 incorporados.
            font.flavor=None
            values={1:name,2:kind,3:'SistemaZero-static-'+name.replace(' ','')+'-'+kind,4:name+' '+kind,6:name.replace(' ','')+'-'+kind,16:name,17:kind}
            for record in list(font['name'].names):
                if record.nameID in values:font['name'].setName(values[record.nameID],record.nameID,record.platformID,record.platEncID,record.langID)
            for nid,value in values.items():font['name'].setName(value,nid,3,1,0x409)
            font['OS/2'].usWeightClass=weight
            font['OS/2'].fsSelection=(font['OS/2'].fsSelection & ~0x60) | (0x20 if kind=='Bold' else 0x40)
            font['head'].macStyle=(font['head'].macStyle & ~1) | (1 if kind=='Bold' else 0)
            path=dest/(name.replace(' ','')+'-'+kind+'.ttf');font.save(path);result.append((name,kind,path))
    return result

def embed_fonts(path,fonts):
    from lxml import etree
    ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    P='http://schemas.openxmlformats.org/package/2006/relationships'
    with zipfile.ZipFile(path) as z:files={n:z.read(n) for n in z.namelist()}
    table=etree.fromstring(files['word/fontTable.xml'])
    relfile='word/_rels/fontTable.xml.rels';rels=etree.fromstring(files[relfile]) if relfile in files else etree.Element('{'+P+'}Relationships',nsmap={None:P})
    types=etree.fromstring(files['[Content_Types].xml'])
    if not any(x.get('Extension')=='odttf' for x in types):etree.SubElement(types,'{http://schemas.openxmlformats.org/package/2006/content-types}Default',Extension='odttf',ContentType='application/vnd.openxmlformats-officedocument.obfuscatedFont')
    for idx,(name,kind,f) in enumerate(fonts,1):
        font=next((x for x in table if x.get('{'+ns['w']+'}name')==name),None)
        if font is None:font=etree.SubElement(table,'{'+ns['w']+'}font',{'{'+ns['w']+'}name':name})
        guid=uuid.uuid5(uuid.NAMESPACE_URL,'sistema-zero:'+name+kind);key=guid.bytes[::-1];data=bytearray(f.read_bytes())
        for i in range(32):data[i]^=key[i%16]
        filename=f'font{idx}.odttf';files['word/fonts/'+filename]=bytes(data);rid='rIdFinancas'+str(idx)
        etree.SubElement(rels,'{'+P+'}Relationship',Id=rid,Type=R+'/font',Target='fonts/'+filename)
        etree.SubElement(font,'{'+ns['w']+'}embed'+('Bold' if kind=='Bold' else 'Regular'),{'{'+R+'}id':rid,'{'+ns['w']+'}fontKey':'{'+str(guid).upper()+'}'})
    files['word/fontTable.xml']=etree.tostring(table,xml_declaration=True,encoding='UTF-8',standalone=True)
    files[relfile]=etree.tostring(rels,xml_declaration=True,encoding='UTF-8',standalone=True)
    files['[Content_Types].xml']=etree.tostring(types,xml_declaration=True,encoding='UTF-8',standalone=True)
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for n,data in files.items():z.writestr(n,data)

def word_card(doc,title,text,bg,dark,font_size):
    table=doc.add_table(rows=1,cols=1);cell=table.cell(0,0)
    pr=cell._tc.get_or_add_tcPr();sh=OxmlElement('w:shd');sh.set(qn('w:fill'),bg.lstrip('#'));pr.append(sh)
    margins=OxmlElement('w:tcMar')
    for side in ['top','left','bottom','right']:
        x=OxmlElement('w:'+side);x.set(qn('w:w'),'180');x.set(qn('w:type'),'dxa');margins.append(x)
    pr.append(margins)
    par=cell.paragraphs[0];r=par.add_run(title);r.bold=True;r.font.name='Baloo 2';r.font.size=Pt(font_size+2);r.font.color.rgb=RGBColor.from_string(dark.lstrip('#'))
    par.paragraph_format.keep_with_next=True
    if len(text.split())<80:
        no_split=OxmlElement('w:cantSplit');table.rows[0]._tr.get_or_add_trPr().append(no_split)
    for body in text.split('\n\n'):
        par=cell.add_paragraph(body);par.paragraph_format.space_after=Pt(6)
    doc.add_paragraph().paragraph_format.space_after=Pt(1)
    return table

def generate_word():
    from perfis import PROFILES
    from realizador_papeis import profiles_and_courses
    fonts=make_fonts()
    for p in PROFILES+[p for p,c in profiles_and_courses()]:
        band=p['slug'];dark,accent,light,gold=PALETTES[band];pages=json.loads((BASE/'apostilas'/f'{band}-conteudo.json').read_text(encoding='utf-8'))
        doc=Document();sec=doc.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.left_margin=sec.right_margin=Cm(1.7);sec.top_margin=Cm(2.3);sec.bottom_margin=Cm(3.2);sec.header_distance=Cm(.8);sec.footer_distance=Cm(1)
        size=18 if band=='faisca' else 15 if band=='explorador' else 13 if band=='construtor' else 11
        normal=doc.styles['Normal'];normal.font.name='Nunito';normal.font.size=Pt(size);normal.paragraph_format.line_spacing=1.1;normal.paragraph_format.space_after=Pt(6)
        for name,sz in [('Title',31),('Heading 1',25),('Heading 2',19),('Heading 3',15)]:
            s=doc.styles[name];s.font.name='Baloo 2';s.font.size=Pt(sz);s.font.color.rgb=RGBColor.from_string(dark[1:]);s.paragraph_format.keep_with_next=True
        for s in doc.styles:
            for border in list(s.element.findall('.//'+qn('w:pBdr'))):border.getparent().remove(border)
            for fonts_node in s.element.findall('.//'+qn('w:rFonts')):
                for attribute in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:
                    fonts_node.attrib.pop(qn('w:'+attribute),None)
        header=sec.header.paragraphs[0];header.text='SISTEMA ZERO  /  EDUCAÇÃO FINANCEIRA';header.runs[0].font.name='Nunito';header.runs[0].font.size=Pt(9);header.runs[0].font.color.rgb=RGBColor.from_string(accent[1:])
        footer=sec.footer.paragraphs[0];footer.text='Apostila opcional • '+p['name']+'   |   ';field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
        for par in [header,footer]:
            par.paragraph_format.line_spacing=1
            par.paragraph_format.space_before=Pt(0);par.paragraph_format.space_after=Pt(0)
            for run in par.runs:run.font.size=Pt(9)
        for name in ['Header','Footer']:doc.styles[name].font.name='Nunito';doc.styles[name].font.size=Pt(9)
        hero=BASE/'autoria/visual-final'/band/'capa-arte.png'
        if hero.exists():
            from PIL import Image
            with Image.open(hero) as im:hero_ratio=im.width/im.height
            doc.add_picture(str(hero),width=Cm(min(17.3,11.5*hero_ratio)));doc.paragraphs[-1].alignment=WD_ALIGN_PARAGRAPH.CENTER
        doc.add_paragraph('Educação financeira','Title');doc.add_paragraph(p['title'],'Heading 2');doc.add_paragraph(p['name']+' • '+p['ages'])
        if band=='faisca':
            doc.add_paragraph('Veja. Ouça. Mostre sua escolha.')
        else:word_card(doc,'Apostila do curso','As aulas acontecem em vídeo. Este material é uma consulta opcional para acompanhar, conversar e retomar as ideias.',light,dark,size)
        for i,page in enumerate(pages):
            a=page['part'];doc.add_page_break();doc.add_paragraph(f"Aula {page['lesson']:02d} • Parte {page['position']}",'Subtitle');doc.add_paragraph(a['title'],'Heading 1')
            image=BASE/'autoria/visual-final'/band/f'diagrama-{a["topic"]}.png'
            if image.exists():
                from PIL import Image
                with Image.open(image) as im:ratio=im.width/im.height
                max_height=11.6 if band=='faisca' else 10.7
                width=min(17.2,max_height*ratio);doc.add_picture(str(image),width=Cm(width));doc.paragraphs[-1].alignment=WD_ALIGN_PARAGRAPH.CENTER
            if band in ['faisca','explorador','construtor']:
                para=doc.add_paragraph(page['summary']);para.runs[0].bold=True
                if page['example']:doc.add_paragraph(page['example'])
                word_card(doc,'Mostre sua ideia',page['takeaway'],'E3F3EA',dark,size)
            else:
                word_card(doc,'Entenda a ideia',page['summary'],light,dark,size)
                example_image=BASE/'autoria/visual-final'/band/f'caso-{a["topic"]}.png'
                if example_image.exists():
                    doc.add_picture(str(example_image),width=Cm(17.2));doc.paragraphs[-1].alignment=WD_ALIGN_PARAGRAPH.CENTER;doc.paragraphs[-1].paragraph_format.keep_with_next=True
                example_table=word_card(doc,'Outro exemplo resolvido',page['example'],'FFF4DC',dark,size)
                example_table.cell(0,0).paragraphs[-1].paragraph_format.keep_with_next=True
                doc.paragraphs[-1].paragraph_format.keep_with_next=True
                word_card(doc,'Para lembrar',page['takeaway'],'E3F3EA',dark,size)
            if a['optionalActivity'] and band not in ['faisca','explorador','construtor']:
                x=a['optionalActivity'];word_card(doc,'Uma experiência curta',x['instructions'],'F0EAFD',dark,size)
                word_card(doc,'Confira depois',x['feedback'],'E3F3EA',dark,size)
        dest=BASE/'documentos'/f'Apostila-Educacao-Financeira-{p["name"]}.docx';doc.save(dest);embed_fonts(dest,fonts)
    print('Nove apostilas Word editáveis, com cards e fontes incorporadas.')

if __name__=='__main__':
    print('HTMLs:',len(generate_html()))
