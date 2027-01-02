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
    # A marca e as telas do aplicativo que as aulas mostram como exemplo.
    marca=imagem('packages/community-kids/public/marca/sistema-zero-kids-horizontal-fundo-claro.svg')
    logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#fff"/><image href="'+marca+'" x="350" y="330" width="900" height="240"/></svg>'
    artes['kids-marca']=marca
    artes['kids-logo']='data:image/svg+xml;base64,'+b64encode(logo.encode()).decode()
    # O lugar em que o adulto monta o jogo aparece uma vez só, no quarto vídeo da aula 5, também sem ser nomeado.
    familia=imagem('packages/familia/public/marca/sistema-zero-familia-horizontal-fundo-claro.svg')
    artes['familia-marca']=familia
    artes['familia-logo']='data:image/svg+xml;base64,'+b64encode(logo.replace(marca,familia).encode()).decode()
    for tela in sorted(Path(__file__).with_name('telas').glob('*.webp')):
        artes[tela.stem]='data:image/webp;base64,'+b64encode(tela.read_bytes()).decode()
    from imagens_aulas import aplicar, nomes
    for nome in sorted(nomes() | {'blocos','desenho','tablet','livro','mapa','loja','relogio','fala','coracao'} | set(AULA_DOIS) | set(APOIOS) | {'volta','casa','aviao2','arvorerio','pedrario','arvore','pedra'} | {c['arte'] for a in ensaios for c in a['cenas']}):
        if nome in artes: continue
        desenho=icone(nome).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
        artes[nome]='data:image/svg+xml;base64,'+b64encode(desenho.encode()).decode()
    for aula in ensaios:
        aula['partes']=[p for p in aula.pop('titulos')]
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
    def objetos(titulo,**itens):
        for n,nome in itens.items():
            assert nome in artes,nome
            cenas3[titulo][int(n[1:])-1]['objeto']=nome
    objetos('Como ajudar meu filho a praticar?',f2='blocos',f3='tablet',f4='relogio')
    mostrar('Como ajudar meu filho a praticar?',f6='reta')
    mostrar('O que é fazer junto?',f1='dedos')
    objetos('O que é fazer junto?',f2='tablet')
    mostrar('O pedaço que falta',f1='reta',f2='reta',f3='estrada',f4='estrada',f5='estrada')
    mostrar('Cada um segue uma ponta',f1='estrada',f2='dedos',f3='chegada')
    mostrar('O que cada um fez?',f1='dedos chegada',f2='chegada')
    mostrar('Fazer junto ou fazer por ele?',f1='estrada',f2='estrada')
    objetos('Fazer junto ou fazer por ele?',f3='coracao')
    mostrar('Como fazer junto na sua casa?',f1='fala',f2='dedos',f3='chegada')
    mostrar('Fazer junto, em poucas palavras',f1='dedos chegada')
    objetos('O que é dar uma pista?',f2='relogio')
    mostrar('Só um minutinho',f1='reta',f2='estrada',f3='estrada',f4='estrada')
    mostrar('Uma pista pra começar',f2='dedo',f3='dedo',f4='curvaErrada chegada')
    mostrar('Pista ou resposta?',f1='dedo',f2='curvaErrada chegada',f3='curvaErrada')
    objetos('Uma pista de cada vez',f5='chinelos')
    mostrar('Uma pista de cada vez',f6='chinelos')
    mostrar('Como dar uma boa pista?',f1='fala',f2='dedo')
    objetos('Como dar uma boa pista?',f3='relogio',f4='chinelos')
    mostrar('Dar uma pista, em poucas palavras',f1='dedo')
    objetos('O que é uma atividade que orienta?',f2='relogio')
    mostrar('Qual deles faz pensar?',f1='indicada estrada',f2='indicada estrada',f3='estrada',f4='reta',f5='dica',f6='chegada',f7='dedo dica')
    objetos('O que eu quero que ele desenvolva?',f1='loja',f3='blocos')
    # As telas são fotos do aplicativo. A narração não diz o nome: só a marca aparece.
    for n,tela in enumerate(['kids-logo','carta-comeco','carta-plano','carta-parou','carta-parou','carta-parou','carta-parou','carta-dica','carta-trocou','carta-chegou','carta-chegou']):
        cenas3['Um aplicativo feito pra isso'][n]['painel']=tela
        if n: cenas3['Um aplicativo feito pra isso'][n]['marca']='kids-marca'
    mostrar('O que ela exercitou ali?',f1='carta-parou carta-chegou',f3='mapa-matematica mapa-financas mapa-computacao',f4='jogo-rodando jogo-pronto')
    mostrar('O que olhar antes de escolher?',f2='indicada carta-comeco')
    cenas3['O que olhar antes de escolher?'][2]['painel']='carta-parou'
    cenas3['O que olhar antes de escolher?'][3]['painel']='carta-dica'
    objetos('E qual é a minha parte?',f1='tablet',f3='relogio')
    mostrar('Atividade que orienta, em poucas palavras',f1='carta-parou carta-dica')
    mostrar('Como isso cabe na minha casa?',f1='dedos dedo dica',f3='chegada carta-chegou',f5='cel-liberou-dizer cel-curso-dizer cel-dizer-lista cel-dizer-frase')
    aplicar(ensaios,artes)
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
