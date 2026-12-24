"""Storyboards da Matemática do Explorador em flat 2D (contrato: docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/explorador_video/` (cada segmento `F` é um trecho da fala
com a sua linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa). Este script só
lê essa fonte e a fala já gerada (`curso-editorial.json`) e escreve os storyboards, o `cenas.json` e as falas do
Zappy, do Dedé e da Debinha, cada uma na voz de quem fala, em `../vozes/` (`zappy-videos`, `dede-videos` e
`debinha-videos.elevenlabs.txt`).

    python docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)

O `conferir.py` confere âncoras, pausas, falas, as vozes (`vozes_no_video.py`) e o Rever do jogo.
"""
import json
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
ROOT = CURSO.parents[3]
PRODUCAO = CURSO.parents[2] / 'aulas-interativas-tecnico' / 'matematica-olimpica' / 'producao'
sys.path.insert(0, str(PRODUCAO))
from explorador_video import EXPLORADOR_VIDEO, chaves, montar  # noqa: E402
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4

ELENCO = {'helena': 'Helena', 'dede-crianca': 'Dedé criança', 'debinha-crianca': 'Debinha criança', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'd': 'Dedé', 'b': 'Debinha', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'd': 'dede-crianca', 'b': 'debinha-crianca', 'z': 'zappy'}
FIGURINO_DA_PROFESSORA = 'helena-aula'

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'maos-paralelas', 'mao-direita', 'braco-balanca', 'girar-as-maos', 'falando']  # falando: só do Dedé e da Debinha, com a frase inteira como âncora
POSES_DO_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']  # arte oficial, sem redesenho
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']
FORA_DE_QUADRO = {'detalhe', 'superior', 'comparacao'}


def sem_tags(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def duracao(fala, linhas):
    return round(len(sem_tags(fala).split()) / PALAVRAS_POR_SEGUNDO + sum(l['pausaS'] or 0 for l in linhas))


def atores(atuacao):
    """'h:apresentar/curiosa d:sentado' -> [('h','apresentar','curiosa'), ('d','sentado',None)]."""
    out = []
    for parte in atuacao.split():
        quem, resto = parte.split(':')
        pose, _, expr = resto.partition('/')
        out.append((quem, pose, expr or None))
    return out


def criancas_junto(linha, elenco):
    """Quem brinca com quem assiste numa pausa com `junto`: as crianças do elenco, com a mesma pose."""
    return [(q, linha['junto'], 'satisfeita') for q in 'db' if QUEM_ID[q] in elenco] if linha.get('junto') else []


def atuacao_da(linha, elenco):
    junto = criancas_junto(linha, elenco)
    return [a for a in atores(linha['atuacao']) if a[0] not in {q for q, _, _ in junto}] + junto


def atuacao_md(linha, elenco):
    textos = []
    for quem, pose, expr in atuacao_da(linha, elenco):
        t = f'{QUEM[quem]} `{pose}`'
        if expr:
            t += f' ({expr})'
        textos.append(t)
    if not textos:
        return 'só a voz da Helena' + (' (`escuta`)' if linha['pausaS'] else '')
    return '; '.join(textos) + (', junto com quem assiste' if linha.get('junto') else '')


def carregar():
    curso = json.loads((CURSO / 'curso-editorial.json').read_text(encoding='utf-8'))
    aulas = []
    for a in curso['aulas']:
        n = a['numero']
        manifesto = json.loads((CURSO / 'aulas' / f'{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        jogo = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], jogo=jogo))
    return aulas


def montar_arquivos():
    aulas = carregar()
    clipes = []
    arquivos = {}
    for a in aulas:
        n = a['numero']
        fonte = EXPLORADOR_VIDEO[n]['clipes']
        m1, m2, *m3 = (m['interaction']['prompt'] for m in a['jogo']['momentos'])
        extra = f' No fim, para criar: {m3[0]}' if m3 else ''
        ordem = 'vídeos 1 e 2, Faça você e vídeo 3 (o engano comum, que fecha a aula)' if n <= 13 else 'vídeos 1, 2 e 3 e Faça você (que fecha a aula)' if len(chaves(n)) == 3 else 'vídeos 1 e 2 e Faça você (que fecha a aula)'
        md = [f'# Aula {n} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Faça você: {m1} Depois, outro caso: {m2}{extra} · Ordem: {ordem}.\n',
              f'Fala completa e Na tela: [roteiro da aula](../aulas/{n:02d}-{a["id"]}.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.\n']
        for parte, key, c in zip(a['partes'], chaves(n), fonte):
            chave = f'video-{n}-{key}'
            _, linhas = montar(c)
            seg = duracao(parte['fala'], linhas)
            figurino = {'helena': FIGURINO_DA_PROFESSORA, **c['figurino']}
            elenco = ', '.join(ELENCO[e] for e in c['elenco'])
            fig = ', '.join(f'{ELENCO[k]} `{v}`' for k, v in figurino.items())
            md += [f'## Clipe {chave} · {parte["titulo"]}\n',
                   f'Duração estimada: {seg} s (pela fala, com as pausas) · Elenco: {elenco} · Cenário: `{c["cenario"]}` · Figurino: {fig}\n',
                   '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                   '| --- | --- | --- | --- | --- | --- | --- |']
            planos, eventos = [], []
            ultimo_plano = None
            for i, l in enumerate(linhas, 1):
                plano = l['plano'] + (f' ({l["transicao"]})' if l['transicao'] else '')
                imagem = l['imagem'] + (f' **pausa de {l["pausaS"]} s**' if l['pausaS'] else '')
                md.append(f'| {i} | “{l["ancora"]}” | {plano} | {imagem} | {atuacao_md(l, c["elenco"])} | {l["parado"]} | {l["funcao"]} |')
                if l['plano'] != ultimo_plano or l['transicao']:
                    p = dict(ancora=l['ancora'], plano=l['plano'], alvo=l['alvo'])
                    if l['transicao']:
                        p['transicao'] = l['transicao']
                    planos.append(p)
                    ultimo_plano = l['plano']
                if l['mecanismo'] != 'nenhum':
                    eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem']))
                for quem, pose, expr in atuacao_da(l, c['elenco']):
                    ev = dict(ancora=l['ancora'], alvo=QUEM_ID[quem], pose=pose)
                    if pose == 'falando' and l.get('tom'):
                        ev['tom'] = l['tom']
                    if expr:
                        ev['expressao'] = expr
                    if quem == 'h' and l['pausaS']:
                        ev['pausaS'] = l['pausaS']
                    if l.get('junto'):
                        ev['junto'] = True
                    eventos.append(ev)
                if l['pausaS'] and not any(e.get('pausaS') and e['ancora'] == l['ancora'] for e in eventos):
                    eventos.append(dict(ancora=l['ancora'], alvo='helena', pose='escuta', pausaS=l['pausaS']))
            md += linha_da_voz(eventos)
            md += ['', f'**Último quadro:** {c["terminaEm"]}.\n',
                   f'**Acervo usado:** {", ".join(f"`{e}`" for e in c["elenco"])}, cenário `{c["cenario"]}`, objetos {", ".join(f"`{o}`" for o in c["objetos"])}. O que falta desenhar está no [README](README.md).\n']
            clipes.append(dict(clipe=chave, aula=n, titulo=parte['titulo'], duracaoEstimadaS=seg, elenco=c['elenco'],
                               figurino=figurino, cenario=c['cenario'], objetos=c['objetos'], planos=planos, eventos=eventos,
                               terminaEm=c['terminaEm']))
        arquivos[f'aula-{n:02d}.storyboard.md'] = '\n'.join(md).rstrip() + '\n'
    cenas = dict(curso='matematica-olimpica-explorador', versao=1, linguagem='descobrir-fazendo',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/explorador_video/)', clipes=clipes)
    arquivos['cenas.json'] = json.dumps(cenas, ensure_ascii=False, indent=2) + '\n'
    for arquivo, texto in lotes(clipes).items():
        arquivos['../vozes/' + arquivo] = texto
    return arquivos


def main():
    arquivos = montar_arquivos()
    if '--check' in sys.argv:
        def igual(nome, texto):
            alvo = PASTA / nome
            if not alvo.exists():
                return False
            atual = alvo.read_text(encoding='utf-8')
            # O cenas.json passa pelo Biome depois de escrito: vale o conteúdo, não a quebra de linha.
            return json.loads(atual) == json.loads(texto) if nome.endswith('.json') else atual == texto
        diferentes = [n for n, t in arquivos.items() if not igual(n, t)]
        if diferentes:
            print('Fora da fonte (rode sem --check):', ', '.join(diferentes))
            sys.exit(1)
        print(f'{len(arquivos)} arquivos conferem com a fonte.')
        return
    for nome, texto in arquivos.items():
        (PASTA / nome).write_text(texto, encoding='utf-8', newline='\n')
    print(f'{len(arquivos)} arquivos escritos.')


if __name__ == '__main__':
    main()
