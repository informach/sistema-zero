"""Storyboards do curso Como acompanhar a preparação matemática (pais e responsáveis) em flat 2D (contrato:
docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/pais_video/` (cada segmento `F` é um trecho da fala com a sua
linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa; os figurinos e os cenários têm a
descrição em `FIGURINOS` e `CENARIOS`). Este script só lê essa fonte, a fala já gerada (`curso-editorial.json`) e as
duas práticas dos manifestos, e escreve os storyboards, o `cenas.json`, o README do acervo e as falas do Zappy, da
Debinha e do Dedé, cada uma na voz de quem fala, em `../vozes/` (`zappy-videos`, `debinha-videos` e
`dede-videos.elevenlabs.txt`, na ordem dos clipes).

    python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/storyboards.py --check  (confere)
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
from pais_video import CENARIOS, FIGURINOS, PAIS_VIDEO, chaves, montar  # noqa: E402
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4
SLUG = 'apoiar-a-preparacao-matematica'
# A aula piloto da montagem (a ordem de produção no README).
PILOTO = '2 (perguntas que ajudam sem entregar a resposta)'

ELENCO = {'helena': 'Helena', 'julio': 'Júlio', 'debinha-crianca': 'Debinha', 'dede-inventor': 'Dedé', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'j': 'Júlio', 'b': 'Debinha', 'd': 'Dedé', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'j': 'julio', 'b': 'debinha-crianca', 'd': 'dede-inventor', 'z': 'zappy'}
FIGURINO_PADRAO = {'helena': 'helena-casa', 'julio': 'julio-casa', 'debinha-crianca': 'debinha-crianca', 'dede-inventor': 'dede-inventor'}

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'olhos-fechados', 'falando']
POSE_NO_ACERVO = {
    'repouso': ('sim', 'rig atual'), 'apresentar': ('sim', 'rig atual'), 'apontar-d': ('sim', 'rig atual'), 'apontar-e': ('sim', 'rig atual'),
    'escuta': ('**falta**', 'a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest`'),
    'pensar': ('**falta**', 'mão no queixo ou lápis encostado no queixo, olhar para a folha'),
    'comemorar': ('**falta**', 'na Debinha, um pulinho curto; no Dedé (12 anos), um punho fechado discreto e um sorriso; nos adultos, um aceno de cabeça'),
    'sentado': ('**falta**', 'sentado à mesa da cozinha, no sofá, na cama ou na escrivaninha, com a folha à frente'),
    'surpresa': ('parcial', 'sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás'),
    'olhos-fechados': ('**falta**', 'olhos fechados, cabeça baixa, mão no rosto (a Debinha chorando na aula 1, sem exagero)'),
    'falando': ('sim', 'as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe'),
}
POSES_DO_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']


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


def atuacao_md(linha):
    textos = []
    for quem, pose, expr in atores(linha['atuacao']):
        t = f'{QUEM[quem]} `{pose}`'
        if expr:
            t += f' ({expr})'
        textos.append(t)
    if not textos:
        return 'só a voz da Helena' + (' (`escuta`)' if linha['pausaS'] else '')
    return '; '.join(textos)


def carregar():
    curso = json.loads((CURSO / 'curso-editorial.json').read_text(encoding='utf-8'))
    aulas = []
    for a in curso['aulas']:
        n = a['numero']
        manifesto = json.loads((CURSO / f'{SLUG}-{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        praticas = [b['content']['checkpoint']['prompt'] for k in ('faca-voce-explorar', 'faca-voce-aplicar')
                    for b in manifesto['blocks'] if b['key'] == k]
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], praticas=praticas))
    return aulas


def secao_das_vozes(clipes):
    linhas = ['## Onde o Zappy, a Debinha e o Dedé falam\n',
              'Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` e `../vozes/dede-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala da Debinha ou do Dedé ela não repete nem conta. A voz da Debinha é de criança de 8 anos; a do Dedé, de um menino de 12. Ouvir um teste antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.\n',
              '| Clipe | Quem | A fala | Função |', '| --- | --- | --- | --- |']
    for c in clipes:
        for e in c['eventos']:
            if e.get('pose') == 'falando':
                linhas.append(f'| `{c["clipe"]}` | {ELENCO[e["alvo"]]} | “{e["ancora"]}” | {e["funcao"]} |')
    return linhas + ['']


def readme(aulas, clipes, fontes):
    n_clipes = len(clipes)
    segundos = sum(c['duracaoEstimadaS'] for c in clipes)
    pausas = sum(1 for c in clipes for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'helena')
    uso_fig, uso_cen, poses = defaultdict(set), defaultdict(list), Counter()
    for c in clipes:
        for quem, fig in c['figurino'].items():
            uso_fig[fig].add(c['aula'])
        uso_cen[c['cenario']].append(c['clipe'].replace('video-', ''))
        for e in c['eventos']:
            if 'pose' in e:
                poses[(e['pose'], e['alvo'])] += 1
    md = [
        '# Como acompanhar a preparação matemática em flat 2D: o acervo da produção\n',
        f'Curso para pais e responsáveis: {len(aulas)} aulas, {n_clipes} clipes, cerca de {round(segundos / 60)} minutos de vídeo ({segundos} s estimados pela fala, com as {pausas} pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (situação real, ideia, demonstração e aplicação), com a família dos cursos para pais. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md); o alinhamento com o Guia de Perfis e com as provas, em [ALINHAMENTO.md](ALINHAMENTO.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.\n',
        '| Arquivo | O que tem |', '| --- | --- |',
        f'| `aula-01.storyboard.md` … `aula-{len(aulas):02d}.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |',
        f'| `cenas.json` | O contrato de cena dos {n_clipes} clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |',
        '| `storyboards.py` | Escreve os storyboards, o `cenas.json`, este README e os lotes de voz a partir da fonte (`--check` confere) |',
        '| `conferir.py` | A conferência do curso: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, vozes, fala sem algarismo e sem citação, as duas práticas (resposta fora do vídeo e do apoio, alternativas sem pista pelo tamanho), manifestos e o ALINHAMENTO |',
        '| `ALINHAMENTO.md` | Cada aula com o Guia de Perfis (Explorador para a Debinha, Inventor para o Dedé, comum e Realizador para quem assiste), o que o curso prepara o adulto para fazer e as provas citadas, conferidas nos regulamentos |',
        '| `REVIEW.md` | O review pedagógico: o que estava errado, o que mudou e as decisões |',
        '| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` | As falas do Zappy, da Debinha e do Dedé nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |',
        '',
        '## A fonte: fala e folha juntas\n',
        'A fala e a folha do storyboard nascem juntas, frase a frase, em [`pais_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/pais_video/__init__.py) (`m1.py` aulas 1 a 4, `m2.py` aulas 5 a 8). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a da Debinha ou do Dedé, cada um com a própria voz. O gerador monta a fala, o Na tela, os roteiros (`../apoiar-a-preparacao-matematica-NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos; o `praticas-adultos/gerar.ts` põe as duas práticas do Faça você (`praticas-adultos/pais.txt`). Para mudar uma frase, uma cena ou uma prática:\n',
        '```powershell',
        '# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/pais_video/mN.py',
        '#    ou a prática em docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/pais.txt',
        '$env:PYTHONIOENCODING = "utf-8"',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa pais',
        'python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/storyboards.py',
        'bunx biome format --write docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/cenas.json',
        'bun docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts apoiar-a-preparacao-matematica',
        'python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/conferir.py',
        '# só conferir, sem escrever:',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa pais --check',
        '```\n',
        'O `--faixa pais` regera só este curso (curso-editorial, roteiros, falas e manifestos), roda o `praticas-adultos/gerar.ts`, atualiza a linha dos pais no `catalogo-cursos.json` e formata os JSON. Não toca nas faixas das crianças, no curso dos professores, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`.\n',
        '## Como cada aula funciona\n',
        '- **Clipe 1 (`video-N-ideia`)**: uma situação real aqui de casa (a pilha de problemas no sábado, a ajuda que resolve pelo filho, o aplicativo que copia, o rótulo de desatenção, o plano de uma hora por dia, a comparação com o colega, a prova longa na véspera, a nota da primeira fase), a pergunta com pausa para quem assiste pensar no que faria, e a ideia da aula numa frase curta, com um desenho que volta nas outras aulas (as três etiquetas, a escada de ajudas, as quatro gavetas, o caderno de três colunas). Termina passando a vez: uma pergunta sobre a casa de quem assiste.',
        '- **Clipe 2 (`video-N-caso`)**: a demonstração com um problema de verdade da idade do filho, autoral, no estilo das provas (a Debinha, 8 anos, 3º ano: OBMEP Mirim 1 e Canguru P; o Dedé, 12 anos, 7º ano: OBMEP nível 1 e Canguru B). A criança tenta; quem assiste decide, na pausa, o que faria; a Helena mostra o que fez e o que aconteceu, sem dar a conta pela criança. Quem assiste não precisa saber resolver: a cena ensina a pergunta, não a resposta.',
        '- **Clipe 3 (`video-N-aplicar`)**: o que fazer nesta semana, concreto e possível numa semana corrida, com a pausa final para quem assiste decidir quando e como. Depois, o Faça você: dois casos de outras famílias, com hipótese, apoio e resposta conferida pelo servidor; o vídeo nunca diz a resposta deles.',
        '- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Entre os clipes, `[long pause]`, com uns 3 s para o corte. Quem assiste pode parar o player quando quiser; a fala não pede isso.',
        '- **Professora e mãe**: a Helena conduz todos os clipes, com o figurino `helena-casa` nas cenas da família e `helena-aula` na abertura do curso. Nos planos `detalhe` e `comparacao`, só a voz conduz.',
        '- **A família**: o Júlio é o pai e atua sem fala (as ideias dele são as que muitas famílias têm: a pilha de problemas, a conta dita, a desatenção, a prova longa na véspera, mais horas de estudo; nenhuma é ridicularizada). A Debinha (8 anos, versão criança do acervo) e o Dedé (12 anos, versão Inventor) vivem as cenas e, uma vez por aula, um deles diz uma frase curta com a própria voz: o que sente, quer ou planeja, nunca a resposta. A frase não acontece no clipe do Zappy, na abertura do curso nem na pausa, e a Helena não a repete.',
        f'- **Zappy**: para adultos, ele aparece raramente, em {len([c for c in clipes if "zappy" in c["elenco"]])} dos {n_clipes} clipes: na abertura do curso e numa objeção da aula 3 (“Então é só proibir o celular?”). Na página, ele acompanha o Faça você. Ele nunca dá a resposta, nunca diz se algo está certo, nunca se mexe nem fala na pausa e nunca fica perto do resultado. Arte oficial, sem redesenho.',
        '- **Texto na cena**: rótulos de até seis palavras, a 56 px ou mais (as etiquetas, os cartões, os degraus, as gavetas, as colunas do caderno, as fichas das provas), numerais grandes nos problemas e nas contas da criança. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um enunciado, um registro ou uma conta está sendo lido.',
        '',
        *secao_das_vozes(clipes),
        '## Elenco e figurino\n',
        'O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) tem a Helena, o Júlio, a Debinha criança e o Dedé Inventor, de frente, com rig, e o Zappy na arte oficial. A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha, azul-marinho na camiseta do Júlio). O figurino é uma camada do rig e muda pela função da cena.\n',
        '| Figurino | Quem | Roupa | Aulas | Situação no acervo |', '| --- | --- | --- | --- | --- |',
    ]
    for fig in sorted(uso_fig, key=lambda f: (FIGURINOS[f][0], f)):
        quem, roupa, estado = FIGURINOS[fig]
        md.append(f'| `{fig}` | {quem} | {roupa} | {", ".join(str(a) for a in sorted(uso_fig[fig]))} | {estado} |')
    md += ['', '## Poses, expressões e vistas\n', '| Pose | Quem usa (vezes) | Existe? | Como fazer |', '| --- | --- | --- | --- |']
    for pose in POSES:
        quem = [f'{ELENCO[a]} ({poses[(pose, a)]})' for a in ELENCO if a != 'zappy' and poses[(pose, a)]]
        if quem:
            estado, como = POSE_NO_ACERVO[pose]
            md.append(f'| `{pose}` | {", ".join(quem)} | {estado} | {como} |')
    for pose in POSES_DO_ZAPPY:
        if poses[(pose, 'zappy')]:
            md.append(f'| `{pose}` | Zappy ({poses[(pose, "zappy")]}) | sim | arte oficial do Zappy, com os controles do projeto oficial |')
    md += ['', 'Expressões usadas pela Helena: `curiosa`, `atencao`, `duvida`, `satisfeita`. Nenhum clipe pede vista de costas.\n',
           '## Cenários\n',
           'Fundos claros, áreas de cor controladas, a casa de uma família comum (nada de casa de revista), com a mesa da cozinha como lugar de estudo. O objeto da ação se diferencia do cenário pela forma e pela posição.\n',
           '| Cenário | Clipes | O que precisa ter |', '| --- | --- | --- |']
    for cen in sorted(uso_cen, key=lambda c: (-len(uso_cen[c]), c)):
        md.append(f'| `{cen}` | {", ".join(uso_cen[cen])} | {CENARIOS[cen]} |')
    md += ['', '## Objetos e diagramas\n',
           'Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (a conta azul do colar também tem um losango, o cartão que não serve também ganha um X discreto, a gaveta aberta também muda de forma). Os desenhos que voltam entre as aulas são os mesmos componentes: as três etiquetas (aulas 1 e 3), a escada de ajudas (aula 2), as quatro gavetas (aulas 4 e 8), o caderno de três colunas (aulas 5, 6 e 8) e o calendário da semana.\n']
    for a in aulas:
        objs = list(dict.fromkeys(o for c in fontes[a['numero']] for o in c['objetos']))
        md.append(f'- **Aula {a["numero"]}**: {", ".join(f"`{o}`" for o in objs)}.')
    md += ['', '## Mecanismos e transições\n',
           '`aparecer`, `contorno`, `contar` (cada item acende quando o número é falado), `mover` (origem e chegada visíveis), `separar-juntar` (as barras do preço, a barra da mesada, os grupos de erros), `comparar` (lado a lado, mesma escala), `trajeto` (pulos de três no colar, a volta para a questão marcada), `troca-estado`, `lugar-vazio` (pulsando: a etiqueta, o degrau, a gaveta ou o dia que quem assiste escolhe). Transições: `iris` só na saída da abertura; corte nas demais. Câmera parada nas leituras de enunciado, nas contas e nos registros; sem zoom contínuo.\n',
           '## Ordem sugerida de produção\n',
           '1. Os figurinos de casa (`helena-casa`, `julio-casa`, os pijamas da aula 1) e as poses que faltam (`escuta`, `pensar`, `sentado`), nas quatro pessoas da família.',
           '2. Os componentes que voltam (as três etiquetas, a escada, as quatro gavetas, o caderno de três colunas, o calendário da semana) e os três cenários mais usados.',
           f'3. Uma aula piloto inteira: a {PILOTO}, para testar a voz, as pausas de 3 s, a troca da voz do Dedé, a demonstração com o problema e o tempo dos gestos antes das outras {len(aulas) - 1}.',
           '4. A aula 1, com a abertura do curso e a fala do Zappy.']
    return '\n'.join(md) + '\n'


def montar_arquivos():
    aulas = carregar()
    clipes, arquivos, fontes = [], {}, {}
    for a in aulas:
        n = a['numero']
        fonte = PAIS_VIDEO[n]['clipes']
        fontes[n] = fonte
        md = [f'# Aula {n} · {a["titulo"]}\n',
              *(['Quando a Helena começar a falar, mostrar a [identificação em duas linhas](../../../../../art/aulas/estudio/identificacao-pais-helena.svg) por cinco segundos. Na primeira linha, “Helena Oliveira”. Na segunda, “Educadora e engenheira de software”. Deixar a faixa das legendas livre e manter a fala original.\n'] if n == 1 else []),
              f'{a["objetivo"]} · Faça você: 1. {a["praticas"][0]} 2. {a["praticas"][1]} (as respostas ficam no manifesto e no `praticas-adultos/pais.txt`; o vídeo não as diz) · Ordem: vídeos 1, 2 e 3 e o Faça você, que fecha a aula.\n',
              f'Fala completa e Na tela: [roteiro da aula](../{SLUG}-{n:02d}-{a["id"]}.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe` e `comparacao`, só a voz conduz.\n']
        for parte, key, c in zip(a['partes'], chaves(n), fonte, strict=True):
            chave = f'video-{n}-{key}'
            _, linhas = montar(c)
            seg = duracao(parte['fala'], linhas)
            figurino = {e: c['figurino'].get(e, FIGURINO_PADRAO[e]) for e in c['elenco'] if e in FIGURINO_PADRAO}
            elenco = ', '.join(ELENCO[e] for e in c['elenco'])
            fig = ', '.join(f'{ELENCO[k]} `{v}`' for k, v in figurino.items())
            md += [f'## Clipe {chave} · {parte["titulo"]}\n',
                   f'Duração estimada: {seg} s (pela fala, com as pausas) · Elenco: {elenco} · Cenário: `{c["cenario"]}` · Figurino: {fig}\n',
                   '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                   '| --- | --- | --- | --- | --- | --- | --- |']
            planos, eventos, ultimo_plano = [], [], None
            for i, l in enumerate(linhas, 1):
                plano_l = l['plano'] + (f' ({l["transicao"]})' if l['transicao'] else '')
                imagem = l['imagem'] + (f' **pausa de {l["pausaS"]} s**' if l['pausaS'] else '')
                md.append(f'| {i} | “{l["ancora"]}” | {plano_l} | {imagem} | {atuacao_md(l)} | {l["parado"]} | {l["funcao"]} |')
                if l['plano'] != ultimo_plano or l['transicao']:
                    p = dict(ancora=l['ancora'], plano=l['plano'], alvo=l['alvo'])
                    if l['transicao']:
                        p['transicao'] = l['transicao']
                    planos.append(p)
                    ultimo_plano = l['plano']
                if l['mecanismo'] != 'nenhum':
                    eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem']))
                for quem, pose, expr in atores(l['atuacao']):
                    ev = dict(ancora=l['ancora'], alvo=QUEM_ID[quem], pose=pose)
                    if pose == 'falando':
                        ev['funcao'] = l['funcao']
                        if l.get('tom'):
                            ev['tom'] = l['tom']
                    if expr:
                        ev['expressao'] = expr
                    if quem == 'h' and l['pausaS']:
                        ev['pausaS'] = l['pausaS']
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
    cenas = dict(curso=SLUG, versao=1, linguagem='entender-para-aplicar', publico='pais-e-responsaveis',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/pais_video/)', clipes=clipes)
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
