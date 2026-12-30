"""Ensaio de leitura local. A fala e a direção vêm da mesma fonte que os clipes."""
import json
from pathlib import Path
from ilustracoes import AULA_DOIS, APOIOS, icone
from base64 import b64encode
import sys

# Usar o mesmo desenho da prática no ensaio, com o carro e a chegada no mesmo eixo.
def quadros_estrada():
    import subprocess
    js=Path(__file__).with_name('duas-pistas.js').read_text('utf8')
    js+="""
    console.log(JSON.stringify({
        estrada:circuito(true),reta:circuito(true,1),dica:circuito(true,1,true),
        curvaErrada:circuito(true,0),chegada:circuito(true,2),subida:circuito(false),
        indicada:circuito(true), dedos:circuito(true),dedo:circuito(true)
    }))"""
    cenas=json.loads(subprocess.check_output(['bun','-'],input=js.encode()))
    # Os três encaixes ficam fora do tabuleiro, como na prática.
    for nome,svg in cenas.items():
        marca=nome=='indicada'
        mao='<circle cx="160" cy="149" r="9" fill="#fed380" stroke="#152f51" stroke-width="3"/>'
        if nome=='dedos':
            mao+='<circle cx="116" cy="105" r="9" fill="#9bd2fc" stroke="#152f51" stroke-width="3"/>'
        extras=mao if nome in ('dedo','dedos') else ''
        if nome not in ('chegada','subida'):
            svg=svg.replace('viewBox="0 0 320 210"','viewBox="0 0 320 281"')
            for i,d in enumerate(['M0 44 Q44 44 44 0','M0 44H88','M0 44 Q44 44 44 88']):
                cor='#ffce43' if marca and i==2 else '#ddf7e4'
                extras+=f'<g transform="translate({56+74*i} 216) scale(.68)"><rect width="88" height="88" rx="10" fill="{cor}" stroke="#123661" stroke-width="4"/><path d="{d}" stroke="#425775" stroke-width="30" fill="none"/><path d="{d}" stroke="#fff" stroke-width="3" stroke-dasharray="8 6" fill="none"/></g>'
        yield nome,svg.replace('</svg>',extras+'</svg>')

def publicar(ensaios, prod, fontes, put):
    root = Path(__file__).resolve().parents[4]
    sys.path.insert(0, str(root / 'scripts/cursos/estudio'))
    from identificacao_pais import identificacao
    faixa = identificacao('helena')
    ensaios[0]['identificacao'] = faixa
    def imagem(caminho):
        return 'data:image/svg+xml;base64,' + b64encode((root / caminho).read_bytes()).decode()
    artes = {nome: imagem('art/aulas/flat-2d/prototipos/' + slug + '.svg')
             for nome, slug in zip(['Helena','Dedé','Debinha','Júlio','Zappy'],
                                    ['helena','dede-inventor','debinha-crianca','julio','zappy'], strict=True)}
    artes['identificacao'] = imagem('art/aulas/estudio/' + faixa['arte'])
    for nome,svg in quadros_estrada():
        desenho=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
        artes[nome]='data:image/svg+xml;base64,'+b64encode(desenho.encode()).decode()
    for nome in sorted({'blocos','desenho','tablet','livro','mapa'} | set(AULA_DOIS) | set(APOIOS) | {'volta','casa','aviao2','arvorerio','pedrario','arvore','pedra'} | {c['arte'] for a in ensaios for c in a['cenas']}):
        if nome in artes: continue
        desenho=icone(nome).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
        artes[nome]='data:image/svg+xml;base64,'+b64encode(desenho.encode()).decode()
    from abertura import paineis
    paineis(artes,ensaios[0]['cenas'],icone)
    # O chinelo não aparece até a resposta da primeira pausa. A ponta da toalha só recebe destaque quando a Debinha a identifica na gravação.
    cenas2={c['texto']:c['falas'] for c in ensaios[1]['cenas']}
    cenas2['O que a criança precisa desenvolver?'][0]['painel']='app-comparar'
    for cena, objetos in {
        'A mochila da piscina': {4:'molhada',5:'seca'},
        'O que ficou faltando?': {1:'chinelos',4:'chinelos',5:'livro',6:'livro'},
        'Como ela chegou à resposta?': {1:'seca'},
        'Qual toalha levar?': {5:'seca',7:'seca'},
        'A cabana da Debinha': {n:'cabanacaiu' for n in range(5,9)},
        'Dá pra ver o que aconteceu?': {1:'cabanacaiu',6:'pontacabana',7:'cabanacaiu',8:'cabana',9:'cabanafirme',10:'cabanafirme'},
        'O que ela fez pra descobrir?': {1:'cabanacaiu'},
        'O que o celular tornou possível?': {3:'cabanafirme'},
        'Como um plano sai do papel?': {2:'livro',3:'relogio',4:'livro'},
        'Pra que ela vai usar isso na vida?': {1:'mochila',3:'cabanafirme',4:'revercabana',5:'coracao',6:'mapa'},
    }.items():
        for numero, objeto in objetos.items():
            assert objeto in artes
            cenas2[cena][numero-1]['objeto']=objeto
    cenas2['Qual toalha levar?'][5]['painel']=['molhada','seca']
    cenas2['Dá pra ver o que aconteceu?'][5]['painel']=['pontacabana']
    cenas2['O que ela fez pra descobrir?'][1]['painel']=['cabana','cabanacaiu']
    cenas2['O que ela fez pra descobrir?'][2]['painel']=['cabana','cabanafirme']
    cenas3={c['texto']:c['falas'] for c in ensaios[2]['cenas']}
    def mostrar(titulo,**itens):
        for n,imagens in itens.items():
            cenas3[titulo][int(n[1:])-1]['painel']=imagens.split()
    cenas3['Como ajudar meu filho a praticar?'][1]['objeto']='blocos'
    cenas3['Como ajudar meu filho a praticar?'][2]['objeto']='tablet'
    cenas3['Como ajudar meu filho a praticar?'][3]['objeto']='relogio'
    mostrar('Como ajudar meu filho a praticar?',f6='reta')
    mostrar('O pedaço que falta',f1='reta',f2='reta',f3='estrada',f4='estrada',f5='estrada')
    mostrar('Cada um segue uma ponta',f1='estrada',f2='dedos',f3='chegada')
    mostrar('O que cada um fez?',f1='dedos chegada',f3='tablet',f4='chegada')
    mostrar('Só um minutinho',f2='reta',f3='estrada',f4='estrada',f5='estrada')
    mostrar('Uma pista pra começar',f2='dedo',f3='curvaErrada chegada')
    mostrar('Uma pista de cada vez',f1='dedo chegada',f8='dedo')
    cenas3['Uma pista de cada vez'][5]['objeto']='chinelos'
    mostrar('O que a atividade ensina?',f4='indicada estrada',f5='indicada estrada')
    mostrar('O que acontece depois do erro?',f1='reta',f2='reta',f3='dica',f4='chegada',f5='subida',f6='subida')
    mostrar('O que fica por conta do filho?',f1='subida')
    cenas3['O que fica por conta do filho?'][1]['objeto']='desenho'
    mostrar('Como isso cabe na minha casa?',f1='dedos dedo dica',f2='dedos dedo')
    recado=next(c['falas'] for c in ensaios[5]['cenas'] if c['texto']=='Uma brincadeira que orienta')
    for fala in recado:
        if 'dois desenhos' in fala['texto'] or 'gato amarelo' in fala['texto']:
            fala['painel']=['gatoFora','gato']
    jogo=next(c['falas'] for c in ensaios[4]['cenas'] if c['texto']=='Um jogo feito por você')
    jogo[1]['painel']=['quadrodez']
    jogo[2]['painel']=['sobrou']
    jogo[3]['jogoCasa']=True
    for f in next(c['falas'] for c in ensaios[8]['cenas'] if c['texto']=='Quem já preparou o caminho'):
        f['objeto']='esconde'
    artes['ambiente']=imagem('art/aulas/estudio/jantar-casa.svg')
    for n, aula in enumerate(ensaios,1):
        cenas = aula['cenas']
        assert len(cenas)>=6 and cenas[-1]['funcao']=='Fechamento'
        roteiro = [f"# Aula {n} · {aula['titulo']}", aula['objetivo'],f"[Ensaiar a aula](ensaio.html#{n})"]
        for j, c in enumerate(cenas,1):
            assert c['falas']
            roteiro += [f"## {j}. {c['texto']}",f"Parte {c['parte']} · {c['funcao']} · [Ensaiar](ensaio.html#{n}-{j})"]
            for f in c['falas']:
                voz = 'Helena narra' if f['quem']=='Helena' and f['foco']!='Helena' else f['quem']
                roteiro.append(f"**{voz}**\n\n{f['texto']}")
                if n==1 and f['texto'].startswith('Oi, eu sou a Helena.'):
                    f['apresentacao']=True
                    roteiro.append(f"**Só na imagem, durante os primeiros {faixa['duracaoS']} segundos da fala de Helena**\n\n{faixa['nome']}<br>{faixa['formacao']}")
                if f['pausa']:
                    roteiro.append(f"Esperar {f['pausa']} segundos em silêncio.")
                if f.get('retomarMapa'):
                    roteiro.append('[Voltar ao mapa da aula 1](../index.html#1)')
            if c['parte']==aula['praticaAposParte'] and (j==len(cenas) or cenas[j]['parte']!=c['parte']):
                roteiro.append(f"[Prática · {aula['pratica']}](../index.html#{n})")
        roteiro.append('[Plano Telas Aliadas](../index.html#plano'+('-'+str(n) if n<10 else '')+')')
        put(prod/f'aula-{n}.didatica.md','\n\n'.join(roteiro))
    def js(value):
        return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('</',r'<\/')
    pagina = Path(__file__).with_name('ensaio.html').read_text(encoding='utf8')
    put(prod/'ensaio.html',pagina.replace('/*__FONTES__*/',fontes).replace('__AULAS__',js(ensaios)).replace('__ARTES__',js(artes)))
    put(prod/'aula-1.ensaio.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Ensaio da primeira aula</title><a href="ensaio.html#1">Abrir a primeira aula</a><script>location.replace("ensaio.html#1")</script></html>')
