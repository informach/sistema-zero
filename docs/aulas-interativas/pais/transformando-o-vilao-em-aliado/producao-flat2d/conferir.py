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
assert len(lookup)==len(clips)==24
assert list(lookup)==[c['clipe'] for c in clips]
assert sum('zappy' in c['elenco'] for c in clips)==0
for filename,body in lotes(clips).items():
    assert read(course/'vozes'/filename)==body
assert len(list((course/'vozes').glob('*.txt')))==3
for n in range(1,9):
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
    marks=[m for c in cs for m in c['transicoes']]
    assert len(marks)==[10,8,8,9,8,8,9,8][n-1] and marks[-1]['funcao']=='Fechamento'
    assert all(mark['texto'] in story and mark['tipo'] in ('faixa','tela') for mark in marks)
    assert len(cs)==3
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
        final=cid=='video-a8-semana'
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
            assert not re.search(r'cri(ar|ação)|funções executivas|programar|tutorial|blocos|ponte|pênalti|goleiro',speech,re.I)
        if cid in ('video-a2-mochila','video-a2-mudanca'):
            assert not re.search(r'cri(ar|ação de) (o |um |seu )?jogo',speech,re.I)
        assert raw.count('[short pause]')==sum('pausaS' in e for e in c['eventos'])>0
        assert lookup[cid]['transicoes']==c['transicoes']
        for group in ['eventos','planos','transicoes']:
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
    assert fala.count('kids')==int(n==7),n
    assert not re.search(r'\b(assine|cadastre|compre|mensalidade|clique aqui|assinante|desconto|cupom)\b',fala),n
    assert 'E se a situação mudar?' in practice['activity']['html']
    if n==1:
        assert 'sociedade brasileira de pediatria' not in fala
        assert 'apostila' not in ' '.join(texts[:2]).lower() and 'lápis' not in fala
        assert fala.count('apostila')==1
        assert all('30 min' not in text for text in texts)
        assert [e['alvo'] for e in cs[0]['eventos'] if e.get('pose')=='falando'][:2]==['dede-inventor','julio']
        assert lookup[cs[0]['clipe']]['identificacaoVisual']['ancora'].startswith('Oi, eu sou a Helena')
        assert all(t in texts[2] for t in ['página dois','página três'])
        assert all(x in practice['activity']['html'] for x in ['Mapa de interesses do meu filho','Ainda vou descobrir','Ver meu mapa','Outro assunto','Antes de ligar'])
        assert m['title']=='A tela é mesmo a vilã?'
    objetivos=[
      ['posso assistir','quando o jantar','oi, eu sou a helena','e tá tudo bem','um dia inteiro','documentário','tablet','lanchonete','avó','mal necessário','cozinha','fogo','ferramenta','gato','interesse já existe','desenvolvimento','assistem','joga','desenho','mapa de interesses','apostila','página três','aliada','toalha molhada'],
      ['toalha','memória de trabalho','controle inibitório','flexibilidade cognitiva','funções executivas','tubarão','uma pista de cada vez'],
      ['corrida gravada','acelerador','montanha','unesco','adolescente','quem decidiu','duas pistas','peça vem marcada','rir do gato'],
      ['avião','motores','meia','quero ouvir','dezessete estudos','até seis anos','pequena vantagem','ainda falta um tempão','sem convite','guia de bolso','parceria paga','assiste comigo'],
      ['partida','dá pra parar','outra','placa','estratégia','uma rodada do seu lado','meu número','denúncia','falava pouco'],
      ['dinossauro','ateliê de ideias','portão','seta','seymour papert','idit harel','página doze','pelúcia','página onze'],
      ['jogos','seta','filhote','água','fileira de cima','página treze','programando','o esconderijo do filhote','plataforma kids','passarinho','nas cartas'],
      ['primeira aula','vamos descer','partida ao vivo','hoje não','depois você me chama','meu combinado da semana','dezesseis','e se a situação mudar','certificado']
    ][n-1]
    pos=-1
    for acao in objetivos:
        pos=fala.find(acao,pos+1)
        assert pos>=0,(n,acao)
    assert ('certificado' in blocks)==(n==8)
    assert ('apostila' in blocks)==(n==1)
    assert 'Guia de bolso por idade' in practice['activity']['html']
    assert '““' not in fala and '””' not in fala
    assert not re.search(r'\b(de da|da de|de de|uma uma|o o|ele ele)\b',fala)
recursos=root/'docs/aulas-interativas-tecnico/recursos'/slug
paginas=load(recursos/'caderno-conteudo.json')
assert len(paginas)==15 and sum(len(p['fields']) for p in paginas)==24
assert [p['id'] for p in paginas]==['limites','a1','a2','a3','a4','propaganda','a5','seguranca','a6','truque','escola','a7','conversa','plano','revisao']
for p in paginas:
    assert 'id="'+p['id']+'"' in read(course/'apostila.html'),p['id']
assert not re.search('[–—]',read(course/'leitura.md'))
print('8 aulas, 24 clipes e 8 práticas opcionais. Fala, âncoras, direção, lotes, critérios e certificado conferidos.')
