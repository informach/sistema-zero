"""Conferir a edição local sem chamar serviços, gerar voz ou montar vídeos."""
import hashlib
import json
import re
import sys
from pathlib import Path
here=Path(__file__).resolve().parent
course=here.parent
root=course.parents[3]
slug=course.name
sys.path.insert(0,str(root/'docs/propostas/aulas-animadas-2026-12-21'))
sys.path.insert(0,str(root/'docs/aulas-interativas-tecnico/recursos'/slug))
from elenco_pais import conferir_criancas, conferir_zappy, lotes

def read(p):
    return p.read_text(encoding='utf8')
def load(p):
    return json.loads(read(p))

clips=load(here/'cenas.json')['clipes']
direction=load(root/'art/aulas/direcao'/f'{slug}.json')
assert direction['papel']=='pais' and direction['curso']==slug
lookup={c['clipe']:c for c in direction['clipes']}
assert len(lookup)==len(clips)==29
assert list(lookup)==[c['clipe'] for c in clips]
assert sum('zappy' in c['elenco'] for c in clips)==0
for filename,body in lotes(clips).items():
    assert read(course/'vozes'/filename)==body
assert len(list((course/'vozes').glob('*.txt')))==3
for n in range(1,11):
    name=f'{slug}-aula-{n}'
    script=read(course/(name+'.roteiro.md'))
    m=load(course/(name+'.manifesto.json'))
    parts=re.split(r'^## Parte ',script,flags=re.M)[1:]
    story=read(here/f'aula-{n}.storyboard.md')
    sections=m['sections']
    cs=[c for c in clips if c['aula']==n]
    edition=load(course/(name+'.edicao.json'))
    assert edition['direcaoDeVoz']=='producao-flat2d/cenas.json'
    assert edition['clipes']==[c['clipe'] for c in cs]
    assert edition['pausaEntrePartes']['alvoDeEdicaoSegundos']==3
    marks=[m for c in cs for m in c['marcos']]
    assert not any(c['transicoes'] for c in cs)
    assert len(marks)==[13,14,27,30,43,30,33,29,34,39][n-1] and marks[-1]['funcao']=='Fechamento'
    assert all(mark['texto'] and 'segundos' not in mark and 'tipo' not in mark for mark in marks)
    assert not re.search('(?:Transição|Faixa) “',story+script)
    assert len(cs)==(2 if n<=2 else 4 if n==5 else 3)
    assert any(e.get('pose')=='falando' and e['alvo']=='julio' for c in cs for e in c['eventos'])
    assert not re.search(r'cadê todo mundo|sete dias|resgatar|ativar|assinatura|comprar o curso',script,re.I)
    blocks={b['key']:b for b in m['blocks']}
    assert not set(blocks).intersection(m.get('retireBlockKeys',[]))
    assert not any(b.get('content',{}).get('kind')=='gift' for b in blocks.values())
    practice=blocks[f'pratica-a{n}']['content']
    assert practice['required'] is False and practice['activity']['type']=='html'
    assert 'window.learning?.save' in practice['activity']['html']
    assert not re.search(r'fetch\(|localStorage|sessionStorage|XMLHttpRequest|<script src',practice['activity']['html'])
    texts=[]
    for c,section,p in zip(cs,sections,parts,strict=True):
        cid=c['clipe']
        final=cid=='video-a10-semana'
        assert section['completion']['blockIds']==[cid]+(['certificado'] if final else [])
        assert c['titulo']==section['title'] and cid in section['blockKeys'] and cid in story
        assert '**Clipe:** `'+cid+'`' in p and blocks[cid]['plannedVideo'].startswith('Título: '+c['titulo']+'\n')
        raw=p.split('```text\n')[1].split('```')[0].strip()
        texts.append(raw)
        speech=re.sub(r'\s+',' ',re.sub(r'\[[^\]]+\]',' ',raw)).strip()
        assert lookup[cid]['hashFala']==hashlib.sha256(raw.encode()).hexdigest(),cid
        assert lookup[cid]['origem'].endswith(name+'.roteiro.md')
        assert not conferir_criancas(c,speech) and not conferir_zappy(c,speech)
        receita_path=root/'art/aulas/receitas'/slug/(cid+'.json')
        if receita_path.is_file():
            receita=load(receita_path)
            atuacao=[(e['alvo'],e['ancora']) for e in c['eventos'] if e.get('pose')=='falando']
            assert [(d['ator'],d['fala']) for d in receita['dialogos']]==atuacao,cid
        if n==1:
            assert not re.search(r'cri(ar|ação de) (um )?jogo|funções executivas|programar|tutorial|blocos|ponte|pênalti|goleiro',speech,re.I)
        if n==2:
            assert 'apostila' not in speech.lower()
            assert not re.search(r'cri(ar|ação de) (o |um |seu )?jogo',speech,re.I)
        assert raw.count('[short pause]')==sum('pausaS' in e for e in c['eventos'])>0
        assert lookup[cid]['transicoes']==[] and lookup[cid]['marcos']==c['marcos']
        for group in ['eventos','planos','marcos']:
            pos=-1
            for ev in c[group]:
                a=ev['ancora']
                assert speech.count(a)==1 and speech.index(a)>=pos,(cid,a)
                pos=speech.index(a)
                assert a in story or a in p
                if 'pausaS' in ev:
                    assert ev['pose']=='escuta' and ev['alvo']=='helena'
                    assert a+' [short pause]' in raw
    assert read(course/(name+'.elevenlabs.txt')).strip()=='\n\n[long pause]\n\n'.join(texts)
    fala=' '.join(texts).casefold()
    # A locução apresenta o propósito e chama para a prática. Os controles ficam na própria atividade.
    assert not any(rotulo in fala for rotulo in ('guardar na ficha','toque em','escolha a idade','e se a situação mudar?', 'abra a cena','passe o aparelho','na sua ficha,','na ficha, você'))
    # O aplicativo aparece só pela marca, na imagem. A apostila fica nos materiais da aula 1, sem citação na fala.
    assert not re.search(r'\b(kids|sistema zero|nossa plataforma|nosso aplicativo|alunos?|unesco|estudos (mostram|dizem)|pesquisas mostram|apostila|guia de bolso|junto desta aula)\b',fala),n
    assert not re.search(r'\b(assine|cadastre|compre|mensalidade|clique aqui|assinante|desconto|cupom)\b',fala),n
    if n!=1: assert 'E se a situação mudar?' in practice['activity']['html']
    if n==1:
        assert not any(x in fala for x in ['ver situações','ainda vou descobrir','até três','toque em'])
        dialogo=[(e['alvo'],e['ancora']) for e in cs[1]['eventos'] if e.get('pose')=='falando' and e['alvo'] in ('julio','dede-inventor')]
        assert [pessoa for pessoa,_ in dialogo]==['dede-inventor' if v=='d' else 'julio' for v in 'djdjjdj']
        assert 'as grandes vilãs da infância e da adolescência?' in texts[0]
        assert 'a gente vai conversar' in texts[0] and not re.search(r'vou te (ensinar|mostrar)',fala)
        assert texts[0].rstrip().endswith('A gente só precisa aprender a usar essa ferramenta a nosso favor. E é isso que a gente vai fazer aqui.')
        parte=texts[1].casefold().strip()
        assert not any(x in parte for x in ['vídeo de dinossauros','pesquisar','quer desenhar','próxima aula','hoje a gente viu','pra te ajudar a perceber'])
        assert parte.endswith('agora, abre o mapa e marca os assuntos que interessam ao seu filho e o que ele costuma fazer nas telas.')
        assert sections[1]['blockKeys'][:2]==[cs[1]['clipe'],'pratica-a1']
        assert 'sociedade brasileira de pediatria' not in fala
        assert 'apostila' not in ' '.join(texts[:2]).lower() and 'lápis' not in fala
        assert all('30 min' not in text for text in texts)
        assert [e['alvo'] for e in cs[0]['eventos'] if e.get('pose')=='falando'][:2]==['dede-inventor','julio']
        assert lookup[cs[0]['clipe']]['identificacaoVisual']['ancora'].startswith('Oi, eu sou a Helena')
        assert all(t in practice['activity']['html'] for t in ['Assistir','Jogar','Comunicar','Pesquisar','Criar'])
        mapa=practice['activity']['html']
        assert all(x in mapa for x in ['Mapa de interesses do meu filho','Ainda vou descobrir','Outro assunto','Buscar nos','Do que seu filho gosta','Volte ao assunto outro dia','Escolha um interesse','Rever minhas escolhas'])
        assert not any(x in mapa for x in ['Ver meu guia','Guardar meu guia','Ver exemplo com','O que ele voltou a procurar', 'E na vez anterior', 'RETRATO DE AGORA','Ver cartão pra guardar','Antes de ligar','Ver situações','No site de um museu','E se a situação mudar?'])
        assert m['title']=='A tela é mesmo a vilã?'
    if n==2:
        inicio,fim=(t.casefold().strip() for t in texts)
        assert all(x in inicio for x in ['ferramenta poderosa','muito importante','volta à aula um','preenche o mapa de interesses'])
        assert 'tudo bem' not in inicio and 'no fim desta aula' not in inicio
        assert inicio.endswith('faça a atividade o que entrou em ação?')
        assert 'uma pista de cada vez' not in fala and 'que pista você daria' not in fala
        assert 'restaurarRotina' in practice['activity']['html']
        assert sections[0]['blockKeys']==[cs[0]['clipe'],'pratica-a2']
        assert sections[1]['blockKeys']==[cs[1]['clipe'],'plano-a2','resumo-a2']
        assert list(blocks)==[k for section in sections for k in section['blockKeys']]
        assert 'lembra da debinha' in fim[:75] and 'toalha seca' in fim[:300]
        assert not any(x in fim for x in ['na primeira aula','na aula passada','mapa de interesses','ficou com uma pergunta','levar esse mesmo raciocínio pra tela'])
        fechamento=fim[fim.index(cs[1]['marcos'][-1]['ancora'].casefold()):]
        assert not re.search('jogando|assistir|próximo uso|abra o mapa|faça a atividade',fechamento)
        assert fechamento.endswith('pense no seu filho e registre em que situação do dia a dia ele mais precisa da sua ajuda.')
        assert not re.search('tubarão|habitat|tênis|dedé|mochila da escola',fim)
        assert all(x in fim for x in ['hipótese','a cadeira nem se mexeu','flexibilidade','o que aconteceu lá dentro','teto fica no lugar'])
        assert 'dede-inventor' not in cs[1]['elenco']
        didatica=read(here/'aula-2.didatica.md')
        assert didatica.index('[Prática · O que entrou em ação?]')<didatica.index('Parte 2 ·')
    if n==3:
        assert all(x in practice['activity']['html'] for x in ('perguntasDaFamilia','Uma pista de cada vez','duasPistas','Quero uma pista','Jogo orientado'))
        assert [s['title'] for s in sections]==['Fazer junto','Dar uma pista e esperar','Escolher uma atividade que orienta']
        assert all('bandeir' in t.casefold() for t in texts)
        assert 'cabana' not in texts[0].casefold() and 'debinha' not in texts[0].casefold()
        assert all(x in texts[0].casefold() for x in ['as crianças e os adolescentes','da escola e da vida','habilidades precisam de treino','a gente vai conversar','rotina de vocês'])
        # Fala de mãe pra mãe: sem termo de escola e sem citar a fonte. O aplicativo aparece pela marca, na imagem.
        assert not re.search(r'\b(alunos?|unesco|sistema zero|nossa plataforma|nosso aplicativo)\b',fala)
        # Cada jeito diz o que é, como se faz em casa, a parte de cada um e como saber se deu certo.
        for texto in texts:
            assert all(x in texto for x in ['Esse jeito' if texto!=texts[2] else 'esse jeito','Então, guarda assim.','A sua parte é','A parte dele é','E sabe como você percebe que']),texto[:80]
        assert 'não precisa escolher um só' in texts[0] and 'até no meio da brincadeira' in texts[2]
        for texto,jeito in zip(texts, ['o primeiro jeito é fazer junto','o segundo jeito é dar uma pista e esperar','o terceiro jeito é escolher uma atividade que orienta'],strict=True):
            assert jeito in texto.casefold()
        assert 'o segundo jeito' not in texts[0].lower() and 'o terceiro jeito' not in texts[1].lower()
        assert texts[2].strip().endswith('Agora, faça a atividade Três jeitos de ajudar.')
        assert 'o que você põe no pé' in texts[1].lower() and 'essa mesma ideia funciona fora da tela' in texts[1].lower()
    if n>=4:
        # Cada parte é um vídeo inteiro: diz a ideia, a parte de cada um e como saber se deu certo.
        assert len(sections)==len(texts)==(4 if n==5 else 3)
        for texto in texts:
            assert all(texto.count(x)==1 for x in ['Então, guarda assim.','A sua parte é','A parte dele é','E sabe como você percebe que']),(n,texto[:80])
        # A fala chama para a atividade pelo nome e não explica como ela funciona.
        nome=('faça a atividade '+('Antes de ir' if n==10 else practice['title'])).casefold().rstrip('.?')
        assert fala.count(nome)==1,(n,nome)
    if 3 <= n <= 9:
        assert fala.rstrip('.').endswith('faça a atividade '+practice['title'].casefold().rstrip('.')),n
    if 5<=n<=9:
        # Um jeito por vídeo, do que mais pede do adulto ao que menos pede. O exemplo do aplicativo só entra no terceiro.
        baixos=[t.casefold() for t in texts]
        assert 'fazer junto' in baixos[0] and 'o segundo jeito é dar uma pista e esperar' in baixos[1] and 'o terceiro jeito' in baixos[2],n
        assert 'o segundo jeito' not in baixos[0]+''.join(baixos[3:]) and 'o terceiro jeito' not in baixos[0]+baixos[1],n
        assert 'plataformas' not in baixos[0]+baixos[1],n
        assert [any(mark['arte']=='kids-logo' for mark in c['marcos']) for c in cs]==[False,False,True]+[False]*(len(cs)-3),n
        # No terceiro, o adulto acompanha de longe e puxa o assunto depois. Com o pequeno, continua por perto.
        assert all(x in baixos[2] for x in ['de longe','no fim do dia ou no fim de semana','pequeno','por perto','os três jeitos juntos']),n
        assert re.search('na primeira (vez|aula)',baixos[2]) and 'júlio' in baixos[2],n
    if n==6: assert 'não gosta de câmera' in texts[0] and 'eu não entendo nada' in texts[1]
    if n==7: assert 'sem cabeça nenhuma' in texts[0] and 'não entendo nada' in texts[1]
    if n==8: assert 'não leva jeito nenhum' in texts[0] and 'nunca viu na vida' in texts[1]
    if n==9:
        assert 'não gosta de jogo' in texts[0] and 'não entende nada do jogo' in texts[1]
        # As sete habilidades da aula 2 aparecem na criação e voltam juntas no fim. A preferência é da Helena, não de um estudo.
        assert all(x in baixos[0] for x in ['criatividade','planejamento','memória de trabalho','controle inibitório']) and all(x in baixos[1] for x in ['regulação emocional','raciocínio','flexibilidade'])
        assert all(x in baixos[2] for x in ['criatividade','planejamento','memória de trabalho','controle inibitório','regulação emocional','raciocínio','flexibilidade'])
        assert 'pela minha experiência' in baixos[0] and 'pra mim' in baixos[0] and 'pra mim, criar um jogo é uma atividade tão completa' in baixos[2] and 'melhor coisa' not in baixos[2]
    if n==5:
        assert 'não gosta de jogar' in texts[0].lower() and 'não entendo nada de jogo' in texts[1].lower()
        assert all(x in practice['activity']['html'] for x in ['Criar um jogo','Tentar de cabeça','Quero ver o quadro'])
        # O quarto vídeo completa o terceiro jeito. Montar um jogo é um convite, e escolher um pronto vale do mesmo jeito.
        montar=baixos[3]
        assert all(x in montar for x in ['continua sendo o terceiro jeito','se você quiser','existem lugares em que você mesmo monta o jogo','fica do jeitinho dele','quando você concluir esta aula, vai liberar uma ferramenta na página do curso, em cima das aulas. é o criar um jogo','três perguntas','montando peça por peça','isso leva um tempinho','aprende a montar com os blocos','escolher um jogo que já existe ajuda do mesmo jeito','o jogo não resolve a raiva','na primeira vez, vocês jogam juntos'])
        assert not re.search(r'\b(papel|estúdio|família|plataformas?|código|programar)\b',montar)
        # A marca do lugar em que o adulto monta o jogo só aparece aqui.
        assert [any(mark['arte']=='familia-logo' for mark in c['marcos']) for c in cs]==[False,False,False,True]
    else:
        assert not any(mark['arte']=='familia-logo' for c in cs for mark in c['marcos']),n
    if n==10:
        assert 'Quanto consigo acompanhar' in practice['activity']['html']
    assert not re.search(r'página (cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito) ',fala),n
    # O plano é ferramenta: a fala apresenta e manda abrir, e a atividade da aula 10 é outra.
    if n==10:
        # Os cinco passos vêm um por vez, e quem assiste responde cada um antes do próximo. A ferramenta só entra depois dos três dias prontos.
        assert sum(e.get('pausaS',0)>0 for e in cs[0]['eventos'])==6 and texts[2].index('um do lado do outro')<texts[2].index('Plano Telas Aliadas')
        assert not re.search('triângulo|pipa',fala)
    if n==10: assert 'meu combinado da semana' not in fala and 'faça a atividade plano' not in fala
    if n==7:
        assert 'lembra do tubarão' not in fala
        assert 'tubarão-azul' in practice['activity']['html']
    objetivos=[
      ['posso assistir','quando o jantar','oi, eu sou a helena','tempo demais','vamos fazer uma experiência','documentário','tablet','lanchonete','avó','conviver com essa vilã','ferramenta muito poderosa','cozinha','fogo','parabéns','desenvolvimento','assistir, jogar, se comunicar, pesquisar e criar','por dois motivos','interessa ao nosso filho','vídeo de bicho','bem diferente','todos iguais','janelinhas','exercitando a comunicação','as janelinhas','assunto em comum','o que deixou seu filho curioso','o que ele queria te mostrar','mapa de interesses','ficar guardado','abre o mapa'],
      ['toalha','memória de trabalho','na escola','controle inibitório','regulação emocional','flexibilidade cognitiva','criatividade','funções executivas','planejamento','o que entrou em ação','primeira parte desta aula','toalha certa','organizar o pensamento','cabana','filma','apaga','empurrei a cadeira','quer ver antes de apagar','pontinha','dos dois lados','deu certo','hipótese','lógica','fez o teste','celular','o que mudou foi o uso','funções executivas e o raciocínio','vida inteira','precisam ser exercitadas','planejar','resolver problemas','aliada','interesses do seu filho','recursos da tecnologia','na próxima aula'],
      ['três jeitos','mesmo desafio','fazer junto','grama','bandeirinha','com o dedo','escolheu a peça','planejamento','fazer por ele','qual você acha que é','foi ele que descobriu','dar uma pista','um minutinho','qual dessas','bandeirinha','já era a resposta','flexibilidade','chinelos','a primeira pista','contar até dez','ah, já sei','sem entregar a resposta','dias corridos','dois de montar estrada','peça certa já vem marcada','o próprio jogo','o que eu quero ajudar meu filho a desenvolver','existem aplicativos feitos pra isso','a casa que tem o sino','que seta você trocaria','outra ordem de setas','joga uma rodada','o que seu filho precisa descobrir','o que acontece quando ele erra','quando ele pede ajuda','um filho adolescente','na primeira vez, faz junto','não tá dando conta','seguir sozinho','a sua parte é acompanhar','me mostra como você fez','até no meio da brincadeira','vira uma aliada','assistindo, jogando, se comunicando, pesquisando ou criando','três jeitos de ajudar'],
      ['três jeitos de ajudar','parar e voltar','avião','dois motores','lembrar e comparar','fez junto','volta um pouquinho','não cabe ali','argumentar','então, guarda assim','dar uma pista e esperar','esconde alguma coisa','fica de olho nele','como é que você descobriu','interpretação','como foi o desenho','me conta se eu acertei','então, guarda assim','explicar o que entendeu','terceiro jeito','agora me explica','curiosidade do mundo','assunto da escola','saquinhos de cor','essa parte eu não sei','as próprias palavras','emenda um vídeo no outro','um desenho viaja de um aparelho pro outro','logo em seguida, vem a atividade','explicar uma coisa da aula','então, guarda assim','explicar o que entendeu','os três jeitos juntos','assiste comigo'],
      ['três jeitos de ajudar com um vídeo','você não precisa saber jogar','o primeiro é o que pede mais','um minutinho','fazer junto','copiloto','chuva forte','combustível','planejamento','vira pra lá','deixa ele te ensinar','não gosta de jogar','senta do lado','por que você foi por ali','um filho adolescente','então, guarda assim','vem, copiloto','o segundo jeito é dar uma pista','placa azul','como é que você descobriu','flexibilidade','me dá aqui que eu passo','eu não entendo nada de jogo','bem antes de você cair','uma pergunta','chorando de raiva','então, guarda assim','já sei o que eu vou fazer','o terceiro jeito','um que orienta','existem plataformas com jogos assim','carimbo','quantas voltas enchem todos','quem orientou foi o jogo','idade indicada','na primeira vez, joga junto','acompanhar de longe','no fim do dia ou no fim de semana','falava pouco','meu número','ainda bem que você me contou','não apaga a conversa','cento e noventa','disque cem','então, guarda assim','os três jeitos juntos','esse jogo tem o meu avião','continua sendo o terceiro jeito','você mesmo monta o jogo','é o tamanho','o robô precisa chegar no tesouro','uma gatinha que também perdeu','contar pra você','depois, ele joga sozinho','então, guarda assim','faz mais um','uma rodada do seu lado'],
      ['conversa pela tela','o que essa pessoa ainda não sabe','o primeiro jeito é fazer junto','avião de papel','deixa a folha em pé','esse pedacinho','o canto de cima','ainda não voa','mais uma vez','fecha o livro','isso é a asa','emprestou as mãos','organizar as ideias','dá aqui, filho','primeiro, escolhe com ele uma pessoa','se esconde quando a câmera liga','quem não gosta de câmera é você','um filho mais velho','então, guarda assim','deixa eu explicar de outro jeito','o segundo jeito é dar uma pista','não vou','cheias de espuma','como se você fosse o léo','controle inibitório','escreve assim','eu não entendo nada','escuta esse áudio','foi boa','um filho adolescente','então, guarda assim','o terceiro jeito','mandou, já foi','foto de mentirinha','existem plataformas com atividades assim','todo mundo','o que ia dizer agora','quem fala no seu lugar','gente de fora também vê','quem deu a pista foi a atividade','quem vai ver isso','toma cuidado','na primeira vez, faz com ele','acompanhar de longe','no fim do dia ou no fim de semana','com os pequenos','conversa com estranhos','então, guarda assim','os três jeitos juntos','quem tá do outro lado'],
      ['resposta não falta','o primeiro jeito é fazer junto','aquele risco no céu','que palavras a gente escreve','quem estuda nuvem','vira gelo','flexibilidade cognitiva','qual avião de papel voa mais longe','não sei, vamos ver','devolve a pergunta','sem cabeça nenhuma','peixe dorme','um filho mais velho','então, guarda assim','o segundo jeito é dar uma pista','o avião mais rápido do mundo','mais rápido que quais','ele só mostrou um','motor de foguete','pensamento crítico','eu não entendo nada','quem tá dizendo isso','dinossauro vivo','isso é mentira','a inteligência artificial fez tudo','do seu jeito','um filho adolescente','então, guarda assim','o terceiro jeito','existem plataformas com atividades assim','tucano e ninho','tucano e comida','arara','enciclopédia pra criança','me dá uma pista','a máquina erra','idade mínima','na primeira vez, pesquisa com ele','acompanhar de longe','no fim do dia ou no fim de semana','então, guarda assim','os três jeitos juntos','dá pra concluir isso'],
      ['ainda não existia','desenha no tablet, com o dedo','sem estragar o que já tava pronto','o primeiro jeito é fazer junto','o ajudante','fazer esse gato sumir','apareceu a minha mão','me avisa quando pausar','planejar, testar e tentar de novo','como você quer','nem precisa ir pra internet','não leva jeito nenhum','desenhando no tablet','assustar os grandões','nem encostou no tablet','muito melhor do que você','então, guarda assim','o segundo jeito é dar uma pista','o mapa no tablet','dois portões','brigadeiro','mostra pra sua irmã','pelo laranja','do lado da árvore','foi pro celular dos convidados','ficou lindo','um pedido de verdade','nunca viu na vida','quatro por vinte e cinco','um filho adolescente','então, guarda assim','o terceiro jeito','a aula e a ferramenta ficam juntas','ia sair igualzinho','com antena','entra num jogo','três coisas','igualzinho ao da professora','na primeira aula, senta com ele','acompanhar de longe','no fim do dia ou no fim de semana','então, guarda assim','os três jeitos juntos','faça a atividade ateliê de ideias'],
      ['os próprios jogos','pela minha experiência','a melhor atividade','aquelas habilidades','o primeiro jeito é fazer junto','programa de fazer slides','três tocas','tocar na toca errada','tatu bravo','com uma seta','vou ter que chutar','pegadas','a criatividade','planejamento','memória de trabalho','controle inibitório','o que essa pessoa ainda não sabe','faz uma tela com um tatu','três perguntas','inserir link','não gosta de jogo','um filho mais velho','então, guarda assim','o segundo jeito é dar uma pista','montar a própria fase','garagem do avião','ela não abre','dá pra ganhar','nunca viu esse jogo','tá trancada','a chave tá lá dentro','lá em cima','regulação emocional','raciocínio','flexibilidade','até onde tá funcionando','não entende nada do jogo','então, guarda assim','eu não sei programar','o terceiro jeito','o que a gente quis dizer','olha uma plataforma que tem aulas assim','não voltou mais','senão a pessoa desiste','quatro sinais','travar bem no meio','na primeira aula, faz com ele','acompanha de longe','no fim do dia ou no fim de semana','então, guarda assim','os três jeitos juntos','tudo o que a gente viu até aqui','vira inspiração','pra decidir uma regra','desenha o coelho dele','a música do jogo','pra ver se funciona','uma atividade tão completa','o esconderijo do filhote'],
      ['na primeira aula','vem ver o que eu descobri','com o arroz no fogo','de câmera ligada','o que mudou de um dia pro outro','ajudar é sentar do lado','foi comprar pão','nenhum jeito vale menos que o outro','no dia com tempo, vocês fazem junto','são cinco passos','passo um. do que ele gosta?','passo dois. o que vale a pena exercitar?','trava na hora de explicar','passo três. como vai ser o meu dia?','passo quatro. o que ele vai fazer na tela? assistir, jogar, conversar, pesquisar ou criar?','qualquer um dos cinco usos','passo cinco. o que eu vou dizer?','me ensina a montar uma fase','cachorro se escondeu','o melhor pedaço','o seu dia com tempo já tá montado','espaço pra parar','aumente o desenho','então, guarda assim','o dia corrido','só faltam os três do dia','com a panela no fogo','antes de pousar','desce a roda','a frase tem duas partes','hoje não','depois você me chama','a sua hora da correria','se ele assiste','se ele joga','se ele conversa','se ele pesquisa','se ele cria','como vai ficar a sua frase','são quatro frases','uma coisa que eu não sei','então, guarda assim','nem pra uma frase','sem poder parar','uma pra cada uso','videoaula de como um desenho viaja de um aparelho pro outro','vagão que ficou vazio','quatro sinais','o que ele já consegue fazer sozinho','me mostra uma coisa que você fez hoje','os três dias do júlio, um do lado do outro','pode ser tudo corrido','tem o plano telas aliadas','quando você concluir esta aula','esses mesmos cinco passos','ler a frase de hoje','vem antes do plano','então, guarda assim','mais um pouquinho','mesmo pedido','vilão ou aliado','certificado','faça a atividade antes de ir','conclua a aula','abra o seu plano']
    ][n-1]
    pos=-1
    for acao in objetivos:
        pos=fala.find(acao,pos+1)
        assert pos>=0,(n,acao)
    plano=blocks[f'plano-a{n}']['content']
    assert not plano['required'] and plano['title']=='Plano Telas Aliadas'
    assert f'<main data-plano-telas="1" data-etapa="{n}">' in plano['activity']['html']
    assert len(plano['activity']['html']) < 500000
    assert ('banco-de-ideias' in blocks)==(n==10)
    if n==10:
        banco=blocks['banco-de-ideias']['content']
        assert not banco['required'] and banco['activity']['html'] in read(course/'banco-de-ideias.html')
        assert 'Ver situações' in banco['activity']['html']
    assert ('certificado' in blocks)==(n==10)
    assert ('apostila' in blocks)==(n==1) and (n!=1 or 'apostila' in sections[0]['blockKeys'])
    assert all('postila' not in json.dumps(b.get('content',{}),ensure_ascii=False) for k,b in blocks.items() if k!='apostila'),n
    assert ('Exemplos por idade' in practice['activity']['html'])==(n!=1)
    assert '““' not in fala and '””' not in fala
    assert not re.search(r'\b(de da|da de|de de|uma uma|o o|ele ele)\b',fala)
recursos=root/'docs/aulas-interativas-tecnico/recursos'/slug
paginas=load(recursos/'caderno-conteudo.json')
assert sum(len(p['fields']) for p in paginas)==30
# Os capítulos prontos abrem com a cena, explicam com páginas próprias e fecham com o que o adulto anota.
ids=[p['id'] for p in paginas]
capitulos=[p for p in paginas if 'abertura' in p]
assert ids[0]=='indice' and ids[-1]=='consultar' and ids[1]=='indice2' and [p['n'] for p in capitulos]==list(range(1,11))
for capitulo in capitulos:
    do_capitulo=[p for p in paginas if p['n']==capitulo['n']]
    assert do_capitulo[0] is capitulo and len(do_capitulo)>=7
    assert any(b['t']=='quadrinhos' for p in do_capitulo for b in p.get('blocos',[]))
apostila_texto=json.dumps(paginas,ensure_ascii=False)
assert not re.search('[–—]',apostila_texto) and not re.search(r'\b(alunos?|unesco|pais)\b',apostila_texto,re.I)
assert [i for i in ids if not re.match('c(ap)?[0-9]',i) and i not in ('indice','indice2','consultar')]==['a1','a2','a3','a4','propaganda','a5','seguranca','a6','a7','truque','a8','escola','a9','conversa','plano','revisao']
for p in paginas:
    assert 'id="'+p['id']+'"' in read(course/'apostila.html'),p['id']
leitura=read(course/'leitura.md')
assert not re.search('[–—]',leitura)
assert 'Guardar na ficha' not in leitura
for n in range(3,10):
    assert f'](index.html#{n})' in leitura and f'](index.html#plano-{n})' in leitura
print('10 aulas, 29 clipes, 10 práticas opcionais e 10 registros do plano. Fala, âncoras, direção, lotes, critérios e certificado conferidos.')
