"""Gera aula-NN.storyboard.md, cenas.json e o lotes de voz do Zappy, do André e da Débora do Realizador a partir de cenas_dados.py.

Uso, na raiz do repositório:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/gerar_storyboards.py

A fala vem de roteiros/curso.json; cenas_dados.py guarda só a cena, a atuação, as pausas, o Zappy e o último quadro
de cada clipe, e o mesmo conjunto monta o Na tela do curso.json (aplicar_revisao_20261222.py). Cada âncora precisa
existir literalmente na fala: o gerador recusa a âncora que não está lá. A fala do Zappy, do André e da Débora (pose `falando`) vai também
para vozes/zappy-videos, andre-videos e debora-videos.elevenlabs.txt, pelas regras comuns de zappy_no_video.py. Depois de gerar, rode conferir.py.
"""
import json
import subprocess
import sys
from pathlib import Path

SAIDA = Path(__file__).resolve().parent
RAIZ = SAIDA.parents[4]
sys.path.insert(0, str(SAIDA))
sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
from cenas_dados import AULAS, CENARIOS, NOMES  # noqa: E402
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PASTA = SAIDA.parent
curso = json.loads((PASTA / 'roteiros/curso.json').read_text(encoding='utf-8'))
partes = {p['key']: (li, p) for li, l in enumerate(curso['lessons'], 1) for p in l['parts']}


def duracao(parte, linhas):
    palavras = len(parte['script'].split())
    return round(palavras / 2.3 + sum(l['pausa'] or 0 for l in linhas))


def objetos_md(objs):
    return ', '.join('`' + o + '`' for o in objs)


cenas = dict(curso='olitef-realizador-fundamentos', versao=1, clipes=[])
for n, aula in AULAS.items():
    licao = curso['lessons'][n - 1]
    matriz = ' e '.join(dict.fromkeys(p['macro'] for p in licao['parts']))
    md = [f'# Aula {n} · {licao["title"]}', '',
          f'**Objetivo observável:** {aula["objetivo"]} · **BNCC:** {aula["bncc"].replace(" · ", ", ")} · **Faça você:** {aula["faca"]}', '',
          f'**Matriz do curso:** {matriz}. A OLITEF só recebe estudantes matriculados na educação básica (Nível 3 no Ensino Médio, também na EJA); para quem já concluiu a escola, o curso é estudo e aplicação, sem prova. [Alinhamento](ALINHAMENTO.md)', '',
          'A fala vem de `roteiros/curso.json` e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Texto na cena só em números, letras de opção, siglas e rótulos curtos (no mínimo 56 px, até seis palavras); a fala explica.', '']
    for chave, clipe in aula['clipes'].items():
        li, parte = partes[chave]
        assert li == n, chave
        linhas = clipe['linhas']
        for l in linhas:
            assert l['ancora'] in parte['script'], (chave, l['ancora'])
        seg = duracao(parte, linhas)
        pausas = [l['pausa'] for l in linhas if l['pausa']]
        md += [f'## Clipe {chave} · {parte["title"]}',
               f'Duração estimada: {seg} s (pela fala, com {sum(pausas)} s de pausas) · Elenco: ' + ', '.join(NOMES[e] for e in clipe['elenco']) + f' · Cenário: {CENARIOS[clipe["cenario"]]}', '',
               '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
               '| --- | --- | --- | --- | --- | --- | --- |']
        for i, l in enumerate(linhas, 1):
            md.append(f'| {i} | “{l["ancora"]}” | {l["plano"]} | {l["imagem"]} | {l["atuacao"]} | {l["fica"]} | {l["funcao"]} |')
        md += linha_da_voz([dict(alvo=l['voz'] or 'zappy', pose='falando' if l['voz'] else l['zappy'], ancora=l['ancora']) for l in linhas if l['zappy'] or l['voz']])
        md += ['', f'**Pausas de participação:** {len(pausas)}, somando {sum(pausas)} s. Nelas a imagem fica parada, Helena fica em escuta com a boca em repouso e nada se revela antes do fim.',
               '', f'**Último quadro:** {clipe["termina"]}', '',
               '**Acervo usado:** elenco ' + ', '.join('`' + e + '`' for e in clipe['elenco']) + f'; cenário `{clipe["cenario"]}`; objetos {objetos_md(clipe["objetos"])}. O que ainda falta desenhar está no [README](README.md).', '']
        planos, eventos, ultimo = [], [], None
        for l in linhas:
            if (l['plano'], l['plano_alvo']) != ultimo:
                p = dict(ancora=l['ancora'], plano=l['plano'])
                if l['plano_alvo']:
                    p['alvo'] = l['plano_alvo']
                planos.append(p)
                ultimo = (l['plano'], l['plano_alvo'])
            if l['alvo'] != 'helena':
                eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
            if l['zappy']:
                eventos.append(dict(ancora=l['ancora'], alvo='zappy', pose=l['zappy'], **({'tom': l['tom']} if l.get('tom') else {})))
            if l['voz']:
                eventos.append(dict(ancora=l['ancora'], alvo=l['voz'], pose='falando', **({'tom': l['tom']} if l.get('tom') else {})))
            if l['pose']:
                e = dict(ancora=l['ancora'], alvo='helena', pose=l['pose'])
                if l['pausa']:
                    e['pausaS'] = l['pausa']
                eventos.append(e)
            elif l['pausa']:
                raise ValueError('pausa sem pose: ' + chave)
        cenas['clipes'].append(dict(clipe=chave, aula=n, duracaoEstimadaS=seg, elenco=clipe['elenco'], cenario=clipe['cenario'], objetos=clipe['objetos'], planos=planos, eventos=eventos, terminaEm=clipe['termina']))
    (SAIDA / f'aula-{n:02d}.storyboard.md').write_bytes(('\n'.join(md)).encode('utf-8'))
(SAIDA / 'cenas.json').write_bytes((json.dumps(cenas, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
for arquivo, texto in lotes(cenas['clipes']).items():
    (PASTA / 'vozes' / arquivo).write_bytes(texto.encode('utf-8'))
# O repositório formata JSON com o Biome; sem ele o cenas.json sai válido, só com outra quebra de linha.
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if not biome.exists():
    biome = RAIZ / 'node_modules/.bin/biome'
if biome.exists():
    subprocess.run([str(biome), 'format', '--write', (SAIDA / 'cenas.json').relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True, capture_output=True, shell=sys.platform == 'win32')
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
com_zappy = sum('zappy' in c['elenco'] for c in cenas['clipes'])
vozes = sum(any(e.get('pose') == 'falando' and e['alvo'] != 'zappy' for e in c['eventos']) for c in cenas['clipes'])
print(f"{len(cenas['clipes'])} clipes; duração total estimada {total} s; de {min(c['duracaoEstimadaS'] for c in cenas['clipes'])} a {max(c['duracaoEstimadaS'] for c in cenas['clipes'])} s por clipe; Zappy em {com_zappy}; André ou Débora em {vozes}.")
