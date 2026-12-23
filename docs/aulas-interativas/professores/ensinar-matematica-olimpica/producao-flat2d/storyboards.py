"""Storyboards do curso Como ensinar matemática para olimpíadas (professores e educadores) em flat 2D (contrato:
docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/professores_video/` (cada segmento `F` é um trecho da fala com a
sua linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa; os figurinos, os cenários e as
turmas têm a descrição em `FIGURINOS`, `CENARIOS` e `TURMAS`). Este script só lê essa fonte, a fala já gerada
(`curso-editorial.json`) e as duas práticas dos manifestos, e escreve os storyboards, o `cenas.json`, o README do
acervo e as falas do Zappy, do Dedé e da Debinha em `../vozes/`, um lote por personagem e por versão do acervo
(`dede-crianca-videos.elevenlabs.txt`, `debinha-arquiteto-videos.elevenlabs.txt`...): o curso passa por turmas de
idades diferentes, e a voz de um Dedé de nove anos não é a de um Dedé de dezesseis.

    python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
ROOT = CURSO.parents[3]
PRODUCAO = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica/producao'
sys.path.insert(0, str(PRODUCAO))
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from professores_video import CENARIOS, FIGURINOS, PROFESSORES_VIDEO, TURMAS, chaves, montar, quem_id  # noqa: E402
from zappy_no_video import linha_da_voz, lote_de_voz  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4
SLUG = 'ensinar-matematica-olimpica'
# A aula piloto da montagem (a ordem de produção no README).
PILOTO = '5 (dar pistas graduais e diagnosticar sem adivinhar)'

ELENCO = {'julio': 'Júlio', 'zappy': 'Zappy',
          'dede-crianca': 'Dedé (criança)', 'debinha-crianca': 'Debinha (criança)',
          'dede-inventor': 'Dedé (Inventor)', 'debinha-inventor': 'Debinha (Inventor)',
          'dede-arquiteto': 'Dedé (Arquiteto)', 'debinha-arquiteto': 'Debinha (Arquiteto)',
          'dede-visionario': 'Dedé (Visionário)', 'debinha-visionario': 'Debinha (Visionário)'}
QUEM = {'j': 'Júlio', 'b': 'Debinha', 'd': 'Dedé', 'z': 'Zappy'}
FIGURINO_PADRAO = {'julio': 'julio-aula'}

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'olhos-fechados', 'falando']
POSE_NO_ACERVO = {
    'repouso': ('sim', 'rig atual'), 'apresentar': ('sim', 'rig atual'), 'apontar-d': ('sim', 'rig atual'), 'apontar-e': ('sim', 'rig atual'),
    'escuta': ('**falta**', 'a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest`'),
    'pensar': ('**falta**', 'mão no queixo ou lápis encostado no queixo, olhar para a folha'),
    'contar-dedos': ('**falta**', 'a mão aberta à frente do corpo, os dedos levantando um a um (nas crianças, a previsão mostrada nos dedos)'),
    'sentado': ('**falta**', 'sentado na carteira, na mesa baixa da educação infantil ou na mesa dos professores, com a folha à frente; no Júlio, também agachado ao lado de uma carteira'),
    'falando': ('sim', 'as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe'),
}
POSES_DO_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']


def sem_tags(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def duracao(fala, linhas):
    return round(len(sem_tags(fala).split()) / PALAVRAS_POR_SEGUNDO + sum(l['pausaS'] or 0 for l in linhas))


def atores(atuacao):
    """'j:apresentar/curiosa d:sentado' -> [('j','apresentar','curiosa'), ('d','sentado',None)]."""
    out = []
    for parte in atuacao.split():
        quem, resto = parte.split(':')
        pose, _, expr = resto.partition('/')
        out.append((quem, pose, expr or None))
    return out


def atuacao_md(linha):
    textos = []
    for quem, pose, expr in atores(linha['atuacao']):
        t = f'{QUEM[quem]} `{pose}`'
        if expr:
            t += f' ({expr})'
        textos.append(t)
    if not textos:
        return 'só a voz do Júlio' + (' (`escuta`)' if linha['pausaS'] else '')
    return '; '.join(textos)


def eventos_do_clipe(clipe, linhas):
    """Os planos e os eventos de um clipe, como o `cenas.json` os guarda (a pausa é sempre do Júlio)."""
    ids = quem_id(clipe)
    planos, eventos, ultimo_plano = [], [], None
    for l in linhas:
        if l['plano'] != ultimo_plano or l['transicao']:
            p = dict(ancora=l['ancora'], plano=l['plano'], alvo=l['alvo'])
            if l['transicao']:
                p['transicao'] = l['transicao']
            planos.append(p)
            ultimo_plano = l['plano']
        if l['mecanismo'] != 'nenhum':
            eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem']))
        for quem, pose, expr in atores(l['atuacao']):
            ev = dict(ancora=l['ancora'], alvo=ids[quem], pose=pose)
            if pose == 'falando':
                ev['funcao'] = l['funcao']
                if l.get('tom'):
                    ev['tom'] = l['tom']
            if expr:
                ev['expressao'] = expr
            if quem == 'j' and l['pausaS']:
                ev['pausaS'] = l['pausaS']
            eventos.append(ev)
        if l['pausaS'] and not any(e.get('pausaS') and e['ancora'] == l['ancora'] for e in eventos):
            eventos.append(dict(ancora=l['ancora'], alvo='julio', pose='escuta', pausaS=l['pausaS']))
    return planos, eventos


def carregar():
    curso = json.loads((CURSO / 'curso-editorial.json').read_text(encoding='utf-8'))
    aulas = []
    for a in curso['aulas']:
        n = a['numero']
        manifesto = json.loads((CURSO / 'aulas' / f'{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        praticas = [b['content']['checkpoint']['prompt'] for k in ('faca-voce-explorar', 'faca-voce-aplicar')
                    for b in manifesto['blocks'] if b['key'] == k]
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], praticas=praticas))
    return aulas


def falas_do_elenco(clipes):
    return [(c['clipe'], e['alvo'], e['ancora'], e['funcao']) for c in clipes for e in c['eventos'] if e.get('pose') == 'falando']


def lotes(clipes):
    """{arquivo: texto}: um lote por personagem e por versão do acervo, na ordem dos clipes."""
    quem = list(dict.fromkeys(alvo for _, alvo, _, _ in falas_do_elenco(clipes)))
    return {f'{q}-videos.elevenlabs.txt': lote_de_voz(clipes, q) for q in quem}


def secao_das_vozes(clipes):
    linhas = ['## Onde o Zappy, o Dedé e a Debinha falam\n',
              'Cada frase é dita com a voz de quem fala. O Júlio grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala. Os lotes ficam em `../vozes/`, um por personagem e por versão do acervo, porque o curso passa por turmas de idades diferentes: a voz tem a idade da turma da cena (criança de 5 a 10 anos na versão criança; 11 a 12, 13 a 14 e 15 a 17 anos nas versões Inventor, Arquiteto e Visionário). Depois da fala do Zappy, o Júlio responde pelo nome; a fala do Dedé ou da Debinha ele não repete nem conta. Ouvir um teste antes de gravar: se soar como adulto imitando criança ou adolescente, a frase volta para a narração do Júlio.\n',
              '| Clipe | Quem | A fala | Função | Lote |', '| --- | --- | --- | --- | --- |']
    for clipe, alvo, frase, funcao in falas_do_elenco(clipes):
        linhas.append(f'| `{clipe}` | {ELENCO[alvo]} | “{frase}” | {funcao} | `{alvo}-videos.elevenlabs.txt` |')
    return linhas + ['']


def readme(aulas, clipes, fontes):
    n_clipes = len(clipes)
    segundos = sum(c['duracaoEstimadaS'] for c in clipes)
    pausas = sum(1 for c in clipes for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'julio')
    uso_fig, uso_cen, poses = defaultdict(set), defaultdict(list), Counter()
    for c in clipes:
        for quem, fig in c['figurino'].items():
            uso_fig[fig].add(c['aula'])
        uso_cen[c['cenario']].append(c['clipe'].replace('video-', ''))
        for e in c['eventos']:
            if 'pose' in e:
                poses[(e['pose'], e['alvo'])] += 1
    turmas = [f'| {a["numero"]} | {TURMAS[PROFESSORES_VIDEO[a["numero"]]["turma"]][0]} | {TURMAS[PROFESSORES_VIDEO[a["numero"]]["turma"]][1]}, {TURMAS[PROFESSORES_VIDEO[a["numero"]]["turma"]][2]} | {TURMAS[PROFESSORES_VIDEO[a["numero"]]["turma"]][3]} | {", ".join(f"`{v}`" for v in TURMAS[PROFESSORES_VIDEO[a["numero"]]["turma"]][4])} |' for a in aulas]
    md = [
        '# Como ensinar matemática para olimpíadas em flat 2D: o acervo da produção\n',
        f'Curso para professores e educadores que preparam turmas de 5 a 17 anos: {len(aulas)} aulas, {n_clipes} clipes, cerca de {round(segundos / 60)} minutos de vídeo ({segundos} s estimados pela fala, com as {pausas} pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (situação real, ideia, demonstração e aplicação). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md); o alinhamento com o Guia de Perfis, a BNCC e as provas, em [ALINHAMENTO.md](ALINHAMENTO.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.\n',
        '| Arquivo | O que tem |', '| --- | --- |',
        f'| `aula-01.storyboard.md` … `aula-{len(aulas):02d}.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |',
        f'| `cenas.json` | O contrato de cena dos {n_clipes} clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |',
        '| `storyboards.py` | Escreve os storyboards, o `cenas.json`, este README e os lotes de voz a partir da fonte (`--check` confere) |',
        '| `conferir.py` | A conferência do curso: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, vozes (com o Júlio no lugar da Helena), fala sem algarismo, as duas práticas (resposta fora do vídeo e do apoio, alternativas sem pista pelo tamanho), manifestos e o ALINHAMENTO |',
        '| `ALINHAMENTO.md` | Cada aula com a turma da cena, o Guia de Perfis (a faixa da turma e o Realizador para quem assiste), a BNCC do problema e as provas, conferidas nos regulamentos |',
        '| `REVIEW.md` | O review pedagógico: o que estava errado, o que mudou e as decisões |',
        '| `../vozes/*-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, um lote por personagem e por versão do acervo, uma fala por bloco, na ordem dos clipes |',
        '',
        '## A fonte: fala e folha juntas\n',
        'A fala e a folha do storyboard nascem juntas, frase a frase, em [`professores_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/professores_video/__init__.py) (`m1.py` aulas 1 a 5, `m2.py` aulas 6 a 10). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a do Dedé ou da Debinha da turma, cada um com a própria voz. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos; o `praticas-adultos/gerar.ts` põe as duas práticas do Faça você (`praticas-adultos/professores.txt`). Para mudar uma frase, uma cena ou uma prática:\n',
        '```powershell',
        '# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/professores_video/mN.py',
        '#    ou a prática em docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/professores.txt',
        '$env:PYTHONIOENCODING = "utf-8"',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa professores',
        'python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/storyboards.py',
        'bunx biome format --write docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/cenas.json',
        'python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/conferir.py',
        '# só conferir, sem escrever:',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa professores --check',
        '```\n',
        'O `--faixa professores` regera só este curso (curso-editorial, roteiros, falas e manifestos), roda o `praticas-adultos/gerar.ts`, atualiza a linha dos professores no `catalogo-cursos.json` e formata os JSON. Não toca nas faixas das crianças, no curso para pais, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`.\n',
        '## Como cada aula funciona\n',
        '- **Clipe 1 (`video-N-ideia`)**: uma situação real de sala, numa turma de uma idade (a lista da prova mais difícil, a conta armada que ninguém sabe ler, o aplicativo que só brilha, o nível avançado feito com número grande, o “tente de novo”, a resposta certa com nota baixa, o acerto da sexta, a folha mais fácil, o gabarito errado, a unidade que era uma lista), a pergunta com pausa para quem assiste e a ideia da aula numa frase curta, com um desenho (os três mapas, os três passos, as seis partes, os três degraus, a escada de pistas, a rubrica de três evidências, o calendário do assunto, as camadas da tarefa, as quatro conferências, as oito partes da unidade). Termina passando a vez: uma pergunta sobre a turma de quem assiste.',
        '- **Clipe 2 (`video-N-caso`)**: a demonstração com um problema de verdade da idade da turma, autoral ou clássico, no estilo das provas. A turma tenta e erra do jeito comum; quem assiste decide, na pausa, o que perguntaria; o Júlio mostra a pergunta que fez (nunca a conta pronta), o que a turma fez com ela e como registrou a evidência.',
        '- **Clipe 3 (`video-N-aplicar`)**: o que fazer nesta semana com a própria turma, com a pausa final para quem assiste decidir. Depois, o Faça você: dois casos de outras turmas, com hipótese, apoio e resposta conferida pelo servidor; o vídeo nunca diz a resposta deles.',
        '- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, o Júlio fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Entre os clipes, `[long pause]`, com uns 3 s para o corte.',
        '- **O professor**: o Júlio conduz todos os clipes, com o figurino de professor do acervo (`julio-aula`). Nos planos `detalhe` e `comparacao`, só a voz conduz. A Helena não aparece neste curso.',
        '- **A turma**: o Dedé e a Debinha na versão da faixa da turma da aula (tabela abaixo). A turma em volta aparece em silhuetas simples, sem rosto, para que toda criança com rosto seja um dos dois. Uma vez por aula, um deles diz uma frase curta com a própria voz (o que sente, aposta ou objeta, nunca a resposta); nunca no clipe do Zappy, na abertura do curso nem na pausa, e o Júlio não a repete.',
        f'- **Zappy**: para adultos, ele aparece só na abertura do curso ({len([c for c in clipes if "zappy" in c["elenco"]])} dos {n_clipes} clipes), com a pergunta de quem nunca preparou uma turma. Na página, ele acompanha o Faça você. Ele nunca dá a resposta, nunca se mexe nem fala na pausa. Arte oficial, sem redesenho.',
        '- **Texto na cena**: rótulos de até seis palavras, a 56 px ou mais, numerais grandes nos problemas e nas contas da turma. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um enunciado, um registro ou uma conta está sendo lido.',
        '',
        '## As turmas das cenas\n',
        '| Aula | Faixa | Idade e ano | Provas da idade | Acervo |', '| --- | --- | --- | --- | --- |',
        *turmas,
        '',
        *secao_das_vozes(clipes),
        '## Elenco e figurino\n',
        'O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) tem o Júlio, o Dedé e a Debinha nas quatro versões de idade, de frente, com rig, e o Zappy na arte oficial. A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho no Júlio; azul-marinho e tênis vermelho na linha do Dedé; rosa na da Debinha). Todos usam o figurino do acervo da versão.\n',
        '| Figurino | Quem | Roupa | Aulas | Situação no acervo |', '| --- | --- | --- | --- | --- |',
    ]
    for fig in sorted(uso_fig, key=lambda f: (FIGURINOS[f][0], f)):
        quem, roupa, estado = FIGURINOS[fig]
        md.append(f'| `{fig}` | {quem} | {roupa} | {", ".join(str(a) for a in sorted(uso_fig[fig]))} | {estado} |')
    md += ['', 'A turma em silhuetas (as carteiras ocupadas em volta do Dedé e da Debinha, sem rosto, no tamanho da idade da cena) **falta** no acervo: um componente de silhuetas por idade (pequena, média e adolescente), sem boca e sem olhos, em tons neutros.\n',
           '## Poses, expressões e vistas\n', '| Pose | Quem usa (vezes) | Existe? | Como fazer |', '| --- | --- | --- | --- |']
    for pose in POSES:
        quem = [f'{ELENCO[a]} ({poses[(pose, a)]})' for a in ELENCO if a != 'zappy' and poses[(pose, a)]]
        if quem:
            estado, como = POSE_NO_ACERVO[pose]
            md.append(f'| `{pose}` | {", ".join(quem)} | {estado} | {como} |')
    for pose in POSES_DO_ZAPPY:
        if poses[(pose, 'zappy')]:
            md.append(f'| `{pose}` | Zappy ({poses[(pose, "zappy")]}) | sim | arte oficial do Zappy, com os controles do projeto oficial |')
    md += ['', 'Expressões usadas pelo Júlio: `curiosa`, `atencao`, `duvida`, `satisfeita`. Nenhum clipe pede vista de costas.\n',
           '## Cenários\n',
           'Fundos claros, áreas de cor controladas, uma escola comum (nada de escola de revista). O objeto da ação se diferencia do cenário pela forma e pela posição.\n',
           '| Cenário | Clipes | O que precisa ter |', '| --- | --- | --- |']
    for cen in sorted(uso_cen, key=lambda c: (-len(uso_cen[c]), c)):
        md.append(f'| `{cen}` | {", ".join(uso_cen[cen])} | {CENARIOS[cen]} |')
    md += ['', '## Objetos e diagramas\n',
           'Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço da Ana tem um losango e o do Beto, um círculo; a casa clara do tabuleiro tem um ponto; o cartão que não serve ganha um X discreto; as letras marcam os vértices). Os desenhos que voltam entre as aulas são os mesmos componentes: o caderno de registro (aulas 1, 5, 7, 8 e 10), a escada de pistas (aulas 5 e 10), a folha do plano e o calendário da semana.\n']
    for a in aulas:
        objs = list(dict.fromkeys(o for c in fontes[a['numero']] for o in c['objetos']))
        md.append(f'- **Aula {a["numero"]}**: {", ".join(f"`{o}`" for o in objs)}.')
    md += ['', '## Mecanismos e transições\n',
           '`aparecer`, `contorno`, `contar` (cada item acende quando o número é falado), `mover` (origem e chegada visíveis: a pizza sobre a pizza, o tapete girado sobre o outro, o dominó pelo tabuleiro), `separar-juntar` (o caso “uma de cada” que vira dois), `comparar` (lado a lado, mesma escala), `troca-estado`, `lugar-vazio` (pulsando: o cartão, o degrau, a camada ou o dia que quem assiste escolhe). Transições: `iris` só na saída da abertura; corte nas demais. Câmera parada nas leituras de enunciado, nas contas e nos registros; sem zoom contínuo.\n',
           '## Ordem sugerida de produção\n',
           '1. As poses que faltam (`escuta`, `pensar`, `sentado`, `contar-dedos`) no Júlio e nas versões do Dedé e da Debinha que o curso usa, e o componente da turma em silhuetas.',
           '2. Os componentes que voltam (o caderno de registro, a escada de pistas, a folha do plano, o calendário da semana) e os dois cenários mais usados.',
           f'3. Uma aula piloto inteira: a {PILOTO}, para testar a voz do Júlio, as pausas de 3 s, a troca da voz do Dedé criança, a demonstração com o problema e o tempo dos gestos antes das outras {len(aulas) - 1}.',
           '4. A aula 1, com a abertura do curso e a fala do Zappy.']
    return '\n'.join(md) + '\n'


def montar_arquivos():
    aulas = carregar()
    clipes, arquivos, fontes = [], {}, {}
    for a in aulas:
        n = a['numero']
        v = PROFESSORES_VIDEO[n]
        fonte = v['clipes']
        fontes[n] = fonte
        nome, idade, ano, provas, _ = TURMAS[v['turma']]
        md = [f'# Aula {n} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Turma da cena: {nome} ({idade}, {ano}; {provas}) · Faça você: 1. {a["praticas"][0]} 2. {a["praticas"][1]} (as respostas ficam no manifesto e no `praticas-adultos/professores.txt`; o vídeo não as diz) · Ordem: vídeos 1, 2 e 3 e o Faça você, que fecha a aula.\n',
              f'Fala completa e Na tela: [roteiro da aula](../aulas/{n:02d}-{a["id"]}.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, o Júlio fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe` e `comparacao`, só a voz conduz.\n']
        for parte, key, c in zip(a['partes'], chaves(n), fonte, strict=True):
            chave = f'video-{n}-{key}'
            _, linhas = montar(c)
            seg = duracao(parte['fala'], linhas)
            figurino = {e: c['figurino'].get(e, FIGURINO_PADRAO.get(e, e)) for e in c['elenco'] if e != 'zappy'}
            elenco = ', '.join(ELENCO[e] for e in c['elenco'])
            fig = ', '.join(f'{ELENCO[k]} `{v_}`' for k, v_ in figurino.items())
            md += [f'## Clipe {chave} · {parte["titulo"]}\n',
                   f'Duração estimada: {seg} s (pela fala, com as pausas) · Elenco: {elenco} · Cenário: `{c["cenario"]}` · Figurino: {fig}\n',
                   '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                   '| --- | --- | --- | --- | --- | --- | --- |']
            for i, l in enumerate(linhas, 1):
                plano_l = l['plano'] + (f' ({l["transicao"]})' if l['transicao'] else '')
                imagem = l['imagem'] + (f' **pausa de {l["pausaS"]} s**' if l['pausaS'] else '')
                md.append(f'| {i} | “{l["ancora"]}” | {plano_l} | {imagem} | {atuacao_md(l)} | {l["parado"]} | {l["funcao"]} |')
            planos, eventos = eventos_do_clipe(c, linhas)
            md += linha_da_voz(eventos)
            md += ['', f'**Último quadro:** {c["terminaEm"]}.\n',
                   f'**Acervo usado:** {", ".join(f"`{e}`" for e in c["elenco"])}, cenário `{c["cenario"]}`, objetos {", ".join(f"`{o}`" for o in c["objetos"])}. O que falta desenhar está no [README](README.md).\n']
            item = dict(clipe=chave, aula=n, titulo=parte['titulo'], duracaoEstimadaS=seg, elenco=c['elenco'],
                        figurino=figurino, cenario=c['cenario'], objetos=c['objetos'], planos=planos, eventos=eventos,
                        terminaEm=c['terminaEm'])
            if c['turma']:
                item['turma'] = c['turma']
            clipes.append(item)
        arquivos[f'aula-{n:02d}.storyboard.md'] = '\n'.join(md).rstrip() + '\n'
    cenas = dict(curso=SLUG, versao=1, linguagem='entender-para-aplicar', publico='professores-e-educadores',
                 conduz='julio',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/professores_video/)', clipes=clipes)
    arquivos['cenas.json'] = json.dumps(cenas, ensure_ascii=False, indent=2) + '\n'
    arquivos['README.md'] = readme(aulas, clipes, fontes)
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
    (PASTA.parent / 'vozes').mkdir(exist_ok=True)
    for nome, texto in arquivos.items():
        (PASTA / nome).write_text(texto, encoding='utf-8', newline='\n')
    print(f'{len(arquivos)} arquivos escritos.')


if __name__ == '__main__':
    main()
