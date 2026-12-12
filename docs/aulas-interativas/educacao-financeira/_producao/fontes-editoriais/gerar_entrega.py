from pathlib import Path
import sys, json, re, math, collections, hashlib, html, zipfile
from datetime import date
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import markdown
from conteudos import TOPICS
from perfis import PROFILES, BRIDGES, FAISCA_TEXT, FAISCA_EXAMPLES, INITIAL_EXAMPLES, contextual_example

sys.stdout.reconfigure(encoding='utf-8')
from projeto import BASE
from projeto import REPO
COURSES=BASE/'cursos'; COURSES.mkdir(exist_ok=True)
DOCS=BASE/'documentos'; DOCS.mkdir(exist_ok=True)
REPORTS=BASE/'pesquisa'
DATE='12 de dezembro de 2026'
sources=json.loads((REPORTS/'inventario.json').read_text(encoding='utf-8'))
source_by_id={s['id']:s for s in sources}

CSS='''body{font:17px/1.65 Georgia,serif;color:#172c3b;background:#f4f5f3;margin:0}main{max-width:920px;margin:40px auto;padding:45px 55px;background:white;border-radius:12px}h1,h2,h3,h4{font-family:Calibri,Arial,sans-serif;line-height:1.2;color:#134954}h1{font-size:36px}h2{font-size:28px;margin-top:2em}h3{font-size:22px}a{color:#17636c}table{width:100%;border-collapse:collapse;font:14px/1.4 Calibri,Arial,sans-serif}td,th{padding:9px;border:1px solid #c8d6d8;text-align:left;vertical-align:top}th{background:#e5eff0}blockquote{border-left:4px solid #dcac39;margin:1em 0;padding:8px 20px;background:#fcf8ed}code{font-size:.85em;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:#f4f5f3;padding:16px}nav a{display:inline-block;padding:8px 12px;margin:5px;background:#e5eff0;border-radius:6px}p,li{overflow-wrap:anywhere}@media print{body{background:white;font-size:11pt}main{margin:0;padding:0;max-width:none}h2{page-break-before:always}h2,h3,h4{break-after:avoid}table{font-size:9pt}nav{display:none}}'''

def write_md_html(path,text):
    path.write_text(text,encoding='utf-8')
    body=markdown.markdown(text,extensions=['tables','fenced_code','toc'])
    out='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+html.escape(text.splitlines()[0].strip('# '))+'</title><style>'+CSS+'</style><main>'+body+'</main></html>'
    path.with_suffix('.html').write_text(out,encoding='utf-8')

def add_link(paragraph,label,url):
    r=paragraph.part.relate_to(url,'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',is_external=True)
    link=OxmlElement('w:hyperlink');link.set(qn('r:id'),r)
    run=OxmlElement('w:r');rp=OxmlElement('w:rPr');c=OxmlElement('w:color');c.set(qn('w:val'),'17636C');rp.append(c);run.append(rp);t=OxmlElement('w:t');t.text=label;run.append(t);link.append(run);paragraph._p.append(link)

def inline(p,text):
    parts=re.split(r'(\[[^\]]+\]\([^)]+\)|\*\*.+?\*\*|`[^`]+`)',text)
    for part in parts:
        m=re.fullmatch(r'\[([^\]]+)\]\(([^)]+)\)',part)
        if m:add_link(p,m[1],m[2])
        elif part.startswith('**') and part.endswith('**'):p.add_run(part[2:-2]).bold=True
        elif part.startswith('`') and part.endswith('`'):p.add_run(part[1:-1]).font.name='Consolas'
        else:p.add_run(part)

def md_docx(text,dest):
    doc=Document(); sec=doc.sections[0]
    sec.page_width=Cm(21);sec.page_height=Cm(29.7)
    sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.7);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
    for name in ['Normal','Body Text']:
        s=doc.styles[name];s.font.name='Calibri';s.font.size=Pt(11)
        s.paragraph_format.space_after=Pt(6);s.paragraph_format.line_spacing=1.08
        s.paragraph_format.keep_together=True
    for name,size in [('Title',27),('Heading 1',21),('Heading 2',16),('Heading 3',12)]:
        s=doc.styles[name];s.font.name='Calibri';s.font.size=Pt(size);s.font.color.rgb=RGBColor.from_string('134954');s.paragraph_format.keep_with_next=True
    doc.styles['Heading 1'].paragraph_format.page_break_before=False
    for s in doc.styles:
        for border in list(s.element.findall('.//'+qn('w:pBdr'))):border.getparent().remove(border)
    doc.styles['Title'].paragraph_format.space_after=Pt(18)
    footer=sec.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    footer.add_run('Sistema Zero  |  ')
    field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
    lines=text.splitlines();i=0
    while i<len(lines):
        l=lines[i].strip()
        if not l:i+=1;continue
        if l.startswith('|') and i+1<len(lines) and re.match(r'^\|[ :|\-]+\|$',lines[i+1].strip()):
            rows=[]
            while i<len(lines) and lines[i].strip().startswith('|'):
                if not re.match(r'^\|[ :|\-]+\|$',lines[i].strip()):rows.append([x.strip() for x in lines[i].strip().strip('|').split('|')])
                i+=1
            cols=max(map(len,rows));table=doc.add_table(rows=1,cols=cols);table.style='Light Shading Accent 1'
            for j,row in enumerate(rows):
                cells=table.rows[0].cells if j==0 else table.add_row().cells
                for c,val in zip(cells,row):
                    inline(c.paragraphs[0],val)
                    for r in c.paragraphs[0].runs:r.font.size=Pt(9)
                trPr=table.rows[j]._tr.get_or_add_trPr();noSplit=OxmlElement('w:cantSplit');trPr.append(noSplit)
                if j==0:
                    repeat=OxmlElement('w:tblHeader');trPr.append(repeat)
            continue
        if l.startswith('# '):doc.add_paragraph(l[2:],'Title')
        elif l.startswith('## '):doc.add_paragraph(l[3:],'Heading 1')
        elif l.startswith('### '):doc.add_paragraph(l[4:],'Heading 2')
        elif l.startswith('#### '):doc.add_paragraph(l[5:],'Heading 3')
        elif l.startswith('- '):inline(doc.add_paragraph(style='List Bullet'),l[2:])
        elif l.startswith('> '):inline(doc.add_paragraph(style='Quote'),l[2:])
        else:
            paragraph=doc.add_paragraph();inline(paragraph,l)
            if l.startswith('**Uma pergunta') or l.startswith('**Se quiser observar'):paragraph.paragraph_format.keep_with_next=True
        i+=1
    doc.core_properties.title=text.splitlines()[0].strip('# ')
    doc.core_properties.author='Sistema Zero'
    doc.save(dest)

def make_script(t,p):
    key=t['key'];mode=p['mode']
    if p['slug']=='explorador':
        from falas_explorador import SCRIPTS as EXPLORADOR
        if key in EXPLORADOR:return EXPLORADOR[key]
    if mode=='concreto':
        from falas_faisca import SCRIPTS
        return SCRIPTS[key]
    if mode=='concreto':
        core=FAISCA_TEXT.get(key,t['simple']);ex=FAISCA_EXAMPLES[key]
    elif mode in ['inicial','ponte']:
        core=t['simple']
        if mode=='ponte' or key in ['pagamentos','pib','renda-fixa','indexadores','poupanca','titulos-publicos','cdb','garantias','bolsa']:core+='\n\n'+BRIDGES.get(key,'')
        ex=INITIAL_EXAMPLES.get(key,contextual_example(key,p)) if mode=='inicial' else contextual_example(key,p)
        if mode=='ponte' and key=='juros-compostos':ex=INITIAL_EXAMPLES[key]
    else:
        core=t['core'];ex=contextual_example(key,p)
        if mode in ['comparar','modelar','adulto']:
            extra={
            'descontos':'Também podemos fazer o caminho inverso. Se o preço final é oitenta depois de vinte por cento de desconto, o original é oitenta dividido por zero vírgula oito: cem. Acrescentar vinte por cento a oitenta daria noventa e seis e não desfaz o desconto.',
            'juros-compostos':'Se o saldo final é duzentos e quarenta e dois após dois períodos de dez por cento, o capital é duzentos e quarenta e dois dividido por um vírgula vinte e um: duzentos. O caminho inverso usa a mesma regra, não uma subtração arbitrária.',
            'metas':'Quando os aportes mudam a cada período, use uma soma acumulada. Aportes de vinte, trinta e quarenta formam noventa ao final de três períodos, sem rendimento. Não use uma média sem conferir se ela conserva o calendário pedido.',
            'risco':'Mais retorno potencial não basta para ordenar todas as opções. Uma restrição de liquidez pode excluir uma alternativa antes da comparação de taxas. Uma garantia de crédito também não cobre automaticamente perdas de mercado.',
            'pagamentos':'No mapa do sistema, relacione o Banco Central à supervisão do seu campo de atuação, CVM ao mercado de valores mobiliários, Susep a seguros e previdência aberta e Previc à previdência complementar fechada. São supervisores com escopos diferentes.',
            'indexadores':'Para uma comparação simplificada de um único período, cem e cinco por cento de nove vírgula setenta e cinco por cento são dez vírgula duzentos e trinta e sete cinco por cento. Essa conta permite comparar o modelo de dez por cento prefixado, sem afirmar que uma classe sempre supera a outra.'
            }.get(key)
            if extra:core+='\n\n'+extra
    # Um exemplo varia por público, mesmo quando a explicação conceitual pode ser comum.
    if mode=='adulto':
        core=core.replace('E nenhuma criança precisa ganhar dinheiro ou resolver o orçamento da família para participar destas aulas.','Aqui, você pode estudar com as situações inventadas do curso, sem contar quanto ganha ou como organiza o seu dinheiro.')
        core=core.replace('Para crianças, o cuidado com despesas essenciais continua sendo responsabilidade dos adultos.','O estudo pode usar dados fictícios, com respeito às responsabilidades e às condições reais de cada pessoa.')
    openers={
    'dinheiro':'Veja essa troca.','pagamentos':'Acompanhe este movimento.','necessidades':'Agora olhe a situação.',
    'orcamento':'Vamos separar os movimentos.','precos':'Compare as ofertas.','metas':'Vamos conferir o plano.',
    'porcentagem':'Olhe a parte e o todo.','descontos':'Compare as duas etiquetas.','juros-simples':'Vamos acompanhar os períodos.',
    'juros-compostos':'Confira o que muda em cada período.','credito':'Vamos somar o compromisso.','inflacao':'Olhe o dinheiro e os preços.',
    'selic':'Veja uma notícia fictícia.','pib':'Vamos observar a cidade.','poupar':'Confira de onde veio o aumento.',
    'risco':'Compare a necessidade e os prazos.','renda-fixa':'Olhe o que cada regra informa.','indexadores':'Vamos organizar as referências.',
    'poupanca':'Veja o que muda com a data.','titulos-publicos':'Compare os objetivos.','cdb':'Vamos identificar os papéis.',
    'garantias':'Olhe as condições da proteção.','acoes':'Vamos contar os movimentos.','bolsa':'Organize os cartões.',
    'retorno-real':'Vamos comparar os resultados.','valor-tempo':'Coloque os valores na linha do tempo.',
    'digital':'Confira o custo completo.','prova':'Volte ao que a pergunta pede.'}
    return core+'\n\n'+openers[key]+' '+ex

def title_for(t,p):
    if p['slug']=='faisca':
        return {'dinheiro':'Dinheiro nas trocas','pagamentos':'Como um pagamento muda o saldo',
        'necessidades':'O que a personagem precisa?','orcamento':'O que saiu e o que ficou',
        'precos':'O mesmo item com dois preços','metas':'Um pouco de cada vez',
        'poupar':'Guardar para depois','risco':'Quando vou precisar?',
        'renda-fixa':'Conhecer o combinado','titulos-publicos':'Quem recebeu o empréstimo?',
        'acoes':'Um valor que pode mudar','bolsa':'O lugar da negociação'}[t['key']]
    return t['title']

def goal_for(t,p):
    if p['slug']=='faisca':
        return {
        'dinheiro':'Reconhecer uma troca e indicar que os recursos disponíveis mudam quando são usados.',
        'pagamentos':'Acompanhar, numa imagem, que o pagamento movimenta um saldo e não cria dinheiro.',
        'necessidades':'Escolher entre duas opções por uma necessidade visível na história.',
        'orcamento':'Indicar o que saiu e o que ficou numa pequena coleção.',
        'precos':'Comparar dois preços representados por fichas para a mesma quantidade.',
        'metas':'Relacionar o que já foi guardado ao que falta numa meta visual.',
        'poupar':'Reconhecer que uma nova ficha pode vir de um novo aporte, e não da caixa.',
        'risco':'Relacionar o momento da necessidade à possibilidade de acesso.',
        'renda-fixa':'Reconhecer que um empréstimo tem um combinado a conhecer.',
        'titulos-publicos':'Identificar quem recebeu um empréstimo no desenho de um título público.',
        'acoes':'Perceber que o valor de uma participação pode aumentar ou diminuir.',
        'bolsa':'Distinguir o que é negociado do ambiente organizado de negociação.'}[t['key']]
    if p['slug']=='explorador':
        return {
        'porcentagem':'Reconhecer metade de um todo por grupos iguais e conhecer a correspondência com50%.',
        'descontos':'Distinguir desconto e preço final por duas quantidades visíveis.',
        'juros-simples':'Distinguir o valor inicial e os acréscimos constantes numa sequência preparada.',
        'juros-compostos':'Comparar duas tabelas prontas e reconhecer que o saldo atualizado pode virar a nova base.',
        'selic':'Reconhecer a Selic como referência de juros e distinguir de preços e produção.',
        'indexadores':'Relacionar CDI e Selic a juros, e IPCA e IGP-M a inflação, com quadro de consulta.',
        'garantias':'Reconhecer que a proteção depende de produto e condições, sem memorizar limites.',
        'bolsa':'Distinguir ambiente e indicador e reconhecer os exemplos com apoio de imagens.',
        'titulos-publicos':'Reconhecer o empréstimo ao governo e a existência de objetivos e prazos diferentes.',
        'cdb':'Relacionar, com consulta, um título à instituição que recebeu o empréstimo.'}.get(t['key'],t['goal'])
    return t['goal']

def embed_activity(key,p):
    if key not in p['embedded']:return None
    if key=='orcamento':return dict(title='O que saiu e o que ficou',format='escolha visual ou objetos',
      reason='Separar fisicamente grupos permite observar saldo sem depender de leitura ou cálculo mental.',
      instructions='Apresente oito fichas grandes desenhadas e duas áreas marcadas por texto e imagem: saiu e ficou. Na história, três fichas são usadas. Convide a indicar quais saíram e quais ficaram; o adulto pode mover segundo a indicação. Ofereça outra rodada com duas fichas usadas.',
      feedback='Ficaram cinco na primeira rodada. Na segunda, com oito iniciais e duas usadas, ficaram seis. Se houver dúvida, pareie as fichas; não retire a decisão de quem aprende.',
      evidence='Mostra que uma ficha usada não permanece disponível e repete a ideia em outra rodada.')
    if key=='metas':return dict(title='O caminho até seis',format='sequência visual manipulável',
      reason='Torna prazo e aporte visíveis, sem exigir um plano abstrato ou teste de espera.',
      instructions='Mostre um alvo de seis marcas, duas preenchidas e cartões de mais duas. Convide a escolher quantos cartões completam o alvo. Permita indicar, falar, desenhar ou pedir que um adulto mova os cartões.',
      feedback='Dois cartões completam quatro marcas que faltam. O adulto nomeia os passos e mantém visível o antes e o depois.',evidence='Relaciona o que já existe ao que falta; não avaliar tolerância à espera ou capacidade de ficar sentado.')
    if key=='porcentagem':return dict(title='Duas metades do mesmo todo',format='objetos ou escolha de imagem',
      reason='A equivalência metade/50% precisa de referência concreta antes de virar cálculo.',
      instructions='Apresente oito marcas e duas divisões: quatro/quatro e três/cinco. Pergunte qual mostra duas metades. Depois mude o total para dez e deixe que escolha uma representação de cinco/cinco.',
      feedback='As duas partes da metade têm a mesma quantidade. O número muda quando o todo muda.',evidence='Escolhe grupos iguais em dois totais; resposta oral ou por apontar é válida.')
    if key=='juros-compostos':return dict(title='Qual saldo serviu de base?',format='comparação de tabelas, com controle de um período por vez',
      reason='Distingue regra de soma constante e atualização da base; evita decorar uma fórmula sem compreender.',
      instructions='Disponibilize tabelas preparadas: simples 100→110→120; composto 100→110→121. Mostre uma transição por vez. Convide a indicar a base do segundo período e o tamanho do segundo acréscimo. Não exigir digitação nem cálculo percentual nesta experiência.',
      feedback='No composto a base passa a 110 e o segundo acréscimo é 11. No simples a referência continua em 100 e o acréscimo é 10.',evidence='Aponta a mudança de base e compara um terceiro estado mostrado; se apenas copiou, retomar a transição.')
    if key=='risco':return dict(title='Precisa amanhã ou depois?',format='comparação de dois cartões de prazo',
      reason='Acesso ao dinheiro é uma relação temporal; uma comparação concreta esclarece liquidez.',
      instructions='Mostre necessidade de usar o recurso amanhã. Cartão A permite retirada nas condições necessárias; B só depois de 90 dias. Pergunte qual atende ao prazo. Depois troque a necessidade para 120 dias e discuta o que ainda precisa ser verificado.',
      feedback='A atende ao primeiro prazo. No segundo, o prazo sozinho já não exclui B; outras condições precisam ser analisadas.',evidence='Usa o prazo para justificar e percebe que mudar a necessidade pode mudar a comparação.')

def course_title(p):return f"Educação financeira • {p['name']}: {p['title']}"

all_courses=[]
for pi,p in enumerate(PROFILES,1):
    folder=COURSES/p['slug'];folder.mkdir(exist_ok=True)
    p['courseKey']='olitef-'+p['slug']+'-fundamentos'
    p['libraryKeys']={d:f"olitef-{p['slug']}-{d}" for d in ['basico','intermediario','avancado']}
    course=dict(key=p['courseKey'],profile=p['slug'],name=course_title(p),internalAlignment='OLITEF2027',ages=p['ages'],examRouting=p['level'],format='video-gravado-teorico',learnerTextLessons=False,scriptAudience='equipe-de-producao',presenterAvatar='a-definir-Helena-ou-Julio',activityGuide='Zappy, com Ouvir sob demanda e voz ElevenLabs; sem áudio gerado nesta autoria',lessons=[],publicationState='editorial-local')
    opening=f"# {course_title(p)}\n\n{p['ages']} • Curso teórico gravado • Sistema Zero\n\n{p['promise']}\n\n"
    opening+='## Como acompanhar\n\nAssista às explicações e acompanhe os exemplos. Você pode pausar, repetir e consultar o material. Algumas partes oferecem uma pequena experiência para tornar uma relação visível. Não é necessário realizar compras, ter mesada, abrir conta ou informar renda familiar.\n\n'
    opening+='Depois do curso, a trilha segue para atividades básicas, intermediárias e avançadas e para a revisão final. As atividades ajudam a observar o que você consegue aplicar. Ter assistido a um vídeo, sozinho, não comprova domínio do assunto.\n\n'
    if p['slug']=='faisca':opening+='Nesta faixa, a proposta é conhecer ideias financeiras por histórias e escolhas. Uma pessoa próxima pode acompanhar e operar o aparelho a partir das decisões da criança. O encerramento da trilha é um desafio de compreensão, sem simulado formal de prova.\n\n'
    elif p['slug']=='realizador':opening+='Você pode partir de um objetivo pessoal e usar casos fictícios. A preparação percorre os fundamentos e chega aos conteúdos do Ensino Médio, numa trilha única, sem seleção de série. As três dificuldades permitem retomar o que precisar. Não é preciso ser responsável por uma criança ou ter experiência com investimentos.\n\n'
    elif p['slug']=='explorador':opening+='Você vai conhecer o dinheiro por histórias, imagens e situações do cotidiano. Uma pessoa próxima pode ajudar a ler e usar o aparelho, mantendo suas escolhas.\n\n'
    opening+='## O que vamos estudar\n\n'
    for j,(title,keys) in enumerate(p['pairs'],1):opening+=f"- Aula {j:02d}. {title}: "+'; '.join(title_for(TOPICS[k],p) for k in keys)+'.\n'
    student=opening
    teacher=f"# Produção do curso • {p['name']}\n\nFormato aprovado na conversa: teórico, no estilo dos cursos dos pais; prática curta apenas quando acrescenta compreensão. Curso primeiro na trilha; bibliotecas básica, intermediária e avançada depois; simulado ao final quando elegível.\n\n"
    teacher+=f"**Ponto de partida:** {p['entry']}\n\n**Apoios:** {p['support']}\n\n**Limites de exigência:** {p['limit']}\n\n**Evidência:** {p['evidence']}\n\n"
    teacher+='A conclusão do curso registra percurso de vídeos; as experiências são recomendadas, sem nota de personalidade ou requisito financeiro real. A prontidão é observada nas bibliotecas e na aplicação em outra situação. As durações são estimativas de produção pela extensão do texto, não limites de atenção definidos pela idade.\n\n'
    for li,(lesson_title,keys) in enumerate(p['pairs'],1):
        lk=f"{p['courseKey']}-a{li:02d}";lesson=dict(key=lk,title=lesson_title,delivery='video-gravado',videoState='a-gravar',parts=[])
        lesson_md=f"# Aula {li:02d}. {lesson_title}\n\nCurso: {course_title(p)}\n\n"
        student+=f"\n## Aula {li:02d}. {lesson_title}\n\n"
        voice=[];edits=[]
        for si,k in enumerate(keys,1):
            t=TOPICS[k];script=make_script(t,p);activity=embed_activity(k,p);objective=goal_for(t,p);public_title=title_for(t,p)
            clip=f"{lk}-p{si:02d}";paras=script.split('\n\n')
            tagged='\n\n'.join(('[curious] ' if x==1 else '[confident, clear, unhurried voice] ' if x==len(paras)-1 else '[engaging, energetic, conversational voice] ' if x==0 else '')+paragraph for x,paragraph in enumerate(paras))
            voice.append(tagged)
            anchors=[paragraph.split('. ')[0].rstrip('.') for paragraph in paras]
            visual=' '.join(f'No "{anchor}", '+('mostrar só os objetos e a ação desta frase, com quantidade visível' if p['slug']=='faisca' else 'destacar a relação deste trecho na ilustração, mantendo os dados necessários')+' [na edição: uma mudança por vez; ilustração conceitual, sem parágrafo escrito sobre a fala].' for anchor in anchors)
            part=dict(key=clip,topic=k,title=public_title,objective=objective,macro=t['macro'],script=script,audioScript=tagged,screenDirection=visual,optionalActivity=activity,source=t['source'])
            part['presentationPlan']=dict(learnerIndependentReadingRequired=False,teacherGuidanceInAudio=False,visualBeats=anchors,primaryRepresentation=('cena ilustrada, objetos e uma mudança por vez' if p['slug']=='faisca' else 'imagem, sequência curta e leitura de apoio' if p['slug']=='explorador' else 'imagem ligada a tabela e conta' if p['slug']=='construtor' else 'diagrama, exemplo resolvido e comparação de condições'),writtenAnswerRequired=False)
            lesson['parts'].append(part);edits.append(dict(clipKey=clip,topic=k,interventions=[]))
            lesson_md+=f"## Parte {si}. {public_title}\n\n**Objetivo:** {objective}\n\n**Referência:** {t['macro']} • {t['source']}.\n\n**Clipe:** `{clip}`\n\n**Na tela:** {visual}\n\n**Fala para ElevenLabs:**\n\n```text\n{tagged}\n```\n\n"
            lesson_md+=f"**Erro a observar na prática posterior:** {t['error']}\n\n"
            student+=f"### {public_title}\n\n{script}\n\n"
            if activity:
                lesson_md+=f"### Experiência recomendada: {activity['title']}\n\n**Por que entra:** {activity['reason']}\n\n**Formato:** {activity['format']}.\n\n{activity['instructions']}\n\n**Devolutiva:** {activity['feedback']}\n\n**Observar:** {activity['evidence']}\n\n"
                student+=f"**Se quiser observar a ideia:** {activity['instructions']}\n\n**Para conferir depois da tentativa:** {activity['feedback']}\n\n"
            # Reflexão não é bateria de treino nem bloqueio de avanço.
            if p['slug'] not in ['faisca','explorador'] and k in {'orcamento','porcentagem','descontos','juros-compostos','credito','risco','renda-fixa','garantias','acoes','retorno-real','valor-tempo','prova'}:
                student+=f"**Uma pergunta para conferir a ideia:** {t['practice']}\n\n**Explicação:** {t['answer']}\n\n"
                lesson_md+=f"**Verificação breve opcional:** {t['practice']}\n\n**Devolutiva:** {t['answer']}\n\n"
        lesson_md+='## Continuidade na trilha\n\nDepois do curso, pratique esta relação na biblioteca da sua faixa. Comece pela situação em que precisa de apoio e avance para aplicação e combinação de conceitos. A ligação editorial com as atividades existentes está no documento 03; o curso não exige realizar toda a biblioteca para continuar assistindo.\n'
        write_md_html(folder/f'{lk}.roteiro.md',lesson_md)
        (folder/f'{lk}.elevenlabs.txt').write_text('\n\n[long pause]\n\n'.join(voice),encoding='utf-8')
        (folder/f'{lk}.edicao.json').write_text(json.dumps(dict(lessonKey=lk,clips=edits,characters=[],state='texto-sem-audio-gerado'),ensure_ascii=False,indent=2),encoding='utf-8')
        course['lessons'].append(lesson)
        teacher+=f"## Aula {li:02d}. {lesson_title}\n\n**Roteiro:** [{lk}.roteiro.md]({lk}.roteiro.md).\n\n"
        teacher+='; '.join(f"{x['title']} ({x['macro']})" for x in lesson['parts'])+'.\n\n'
    student+='## Depois do curso\n\nRetome a explicação quando uma atividade mostrar uma dúvida. Nas bibliotecas, você vai encontrar problemas que pedem reconhecer, aplicar e combinar as ideias. Registrar o apoio usado ajuda a escolher a próxima atividade. O objetivo é compreender a relação e conseguir usá-la novamente.\n'
    teacher+='## Produção e conferência\n\nA fala integral de cada aula está no TXT correspondente. Direção visual e atividade recomendada ficam fora do áudio. Não foram introduzidos personagens com frases substituídas. Os arquivos de edição registram os clipes e a ausência de intervenções. Não há áudio gerado, vídeo gravado ou publicação nestes arquivos.\n\nConferir: exemplos numéricos; sincronia entre palavra e representação; nenhuma instrução de compra real; legendas e alternativa de acesso; números falados com clareza; uma representação nova por vez. Ensaiar com pessoas da faixa e registrar apoios e compreensão antes da gravação em lote.\n'
    write_md_html(folder/'curso.md',student)
    write_md_html(folder/'producao.md',teacher)
    (folder/'curso.json').write_text(json.dumps(course,ensure_ascii=False,indent=2),encoding='utf-8')
    production_docs=BASE/'autoria/producao';production_docs.mkdir(exist_ok=True)
    md_docx('# Roteiros de gravação • '+p['name']+'\n\nMaterial da equipe. Não é uma apostila do aluno.\n\n'+student,production_docs/f'Roteiros-{p["name"]}.docx')
    all_courses.append(course)
    print(p['name'],len(course['lessons']),'aulas',sum(len(x['parts']) for x in course['lessons']),'partes',len(student.split()),'palavras')

(BASE/'autoria'/'cursos-compilados.json').write_text(json.dumps(all_courses,ensure_ascii=False,indent=2),encoding='utf-8')
