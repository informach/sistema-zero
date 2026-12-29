"""Ensaio de leitura local. A fala e a direção vêm da mesma fonte que os clipes."""
import json
from pathlib import Path
from ilustracoes import icone
from base64 import b64encode
import sys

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
    for nome in sorted({'casa','aviao2','arvorerio','pedrario','arvore','pedra'} | {c['arte'] for a in ensaios for c in a['cenas']}):
        desenho=icone(nome).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
        artes[nome]='data:image/svg+xml;base64,'+b64encode(desenho.encode()).decode()
    from abertura import paineis
    paineis(artes,ensaios[0]['cenas'],icone)
    artes['ambiente']=imagem('art/aulas/estudio/jantar-casa.svg')
    for n, aula in enumerate(ensaios,1):
        cenas = aula['cenas']
        assert len(cenas)>=6 and cenas[-1]['funcao']=='Fechamento'
        roteiro = [f"# Aula {n} · {aula['titulo']}", aula['objetivo'],f"[Ensaiar a aula](ensaio.html#{n})"]
        for j, c in enumerate(cenas,1):
            assert c['falas']
            roteiro += [f"## {j}. {c['texto']}",f"Parte {c['parte']} · {c['funcao']} · {c['tipo']} de {c['segundos']} s · [Ensaiar](ensaio.html#{n}-{j})"]
            for f in c['falas']:
                voz = 'Helena narra' if f['quem']=='Helena' and f['foco']!='Helena' else f['quem']
                roteiro.append(f"**{voz}**\n\n{f['texto']}")
                if n==1 and f['texto'].startswith('Oi, eu sou a Helena.'):
                    f['apresentacao']=True
                    roteiro.append(f"**Só na imagem, durante os primeiros {faixa['duracaoS']} segundos da fala de Helena**\n\n{faixa['nome']}<br>{faixa['formacao']}")
                if f['pausa']:
                    roteiro.append(f"Esperar {f['pausa']} segundos em silêncio.")
        roteiro.append(f"[Prática · {aula['pratica']}](../index.html#{n})")
        put(prod/f'aula-{n}.didatica.md','\n\n'.join(roteiro))
    def js(value):
        return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('</',r'<\/')
    pagina = Path(__file__).with_name('ensaio.html').read_text(encoding='utf8')
    put(prod/'ensaio.html',pagina.replace('/*__FONTES__*/',fontes).replace('__AULAS__',js(ensaios)).replace('__ARTES__',js(artes)))
    put(prod/'aula-1.ensaio.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Ensaio da primeira aula</title><a href="ensaio.html#1">Abrir a primeira aula</a><script>location.replace("ensaio.html#1")</script></html>')
