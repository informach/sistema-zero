"""Storyboards da Matemática do Construtor em flat 2D (contrato: docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/` (cada segmento `F` é um trecho da fala
com a sua linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa; os figurinos e os
cenários têm a descrição em `FIGURINOS` e `CENARIOS`). Este script só lê essa fonte, a fala já gerada
(`curso-editorial.json`) e o jogo dos manifestos, e escreve os storyboards, o `cenas.json`, o README do acervo e as falas do Zappy, do Dedé e da Debinha, cada uma
na voz de quem fala, em `../vozes/` (`zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt`).

    python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)

O `conferir.py` confere âncoras, pausas, falas, o plano e o Rever do jogo, e as vozes (`vozes_no_video.py`).
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
ROOT = CURSO.parents[3]
PRODUCAO = CURSO.parents[2] / 'aulas-interativas-tecnico' / 'matematica-olimpica' / 'producao'
JOGOS = ROOT / 'packages/member-shell/src/components/activity-library/games/explorador'
sys.path.insert(0, str(PRODUCAO))
from construtor_video import CENARIOS, CONSTRUTOR_VIDEO, FIGURINOS, chaves, montar  # noqa: E402
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from vozes_no_video import secao_das_vozes  # noqa: E402
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4

ELENCO = {'helena': 'Helena', 'dede-crianca': 'Dedé criança', 'debinha-crianca': 'Debinha criança', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'd': 'Dedé', 'b': 'Debinha', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'd': 'dede-crianca', 'b': 'debinha-crianca', 'z': 'zappy'}
FIGURINO_DA_PROFESSORA = 'helena-aula'

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']
POSES_DO_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']
FORA_DE_QUADRO = {'detalhe', 'superior', 'comparacao'}

# Situação de cada pose no acervo flat 2D e como desenhar a que falta (as mesmas da Faísca e do Explorador).
POSE_NO_ACERVO = {
    'repouso': ('sim', 'rig atual'), 'apresentar': ('sim', 'rig atual'), 'apontar-d': ('sim', 'rig atual'), 'apontar-e': ('sim', 'rig atual'),
    'escuta': ('**falta**', 'a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest`'),
    'pensar': ('**falta**', 'mão no queixo, olhar para cima'),
    'comemorar': ('**falta**', 'braços para cima com punhos fechados'),
    'sentado': ('**falta**', 'sentado à mesa, no sofá e no chão de pernas cruzadas'),
    'surpresa': ('parcial', 'boca `O`, ombros para cima, sobrancelhas altas'),
    'contar-dedos': ('**falta**', '1 a 5 dedos levantados, trocados no número falado'),
    'maos-ao-alto': ('parcial', 'testar o braço estendido sem fissura no ombro'),
    'palma': ('**falta**', 'duas mãos se encontrando na frente do peito'),
    'agachado': ('**falta**', 'ajoelhado ou de cócoras diante do objeto'),
    'olhos-fechados': ('**falta**', 'olhos fechados, cabeça levemente baixa'),
    'falando': ('sim', 'as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe'),
}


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
        manifesto = json.loads((CURSO / 'aulas' / f'{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        jogo = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], jogo=jogo))
    return aulas


def componente(config):
    """O arquivo que desenha a tela do momento. A mecânica `aula_con_ano` tem um quadro por tipo, em `con-quadros.tsx`."""
    if config['mechanic'] == 'aula_con_ano':
        tipo = config['quadro']['tipo']
        if tipo == 'ano':
            nome = componente_da_lista(JOGOS / 'aula-exp-ano.tsx', config['quadro']['quadro']['tipo'])
            return f'{nome[1]} · {nome[0]}' if nome else 'aula-exp-ano.tsx'
        nome = componente_da_lista(JOGOS / 'con-quadros.tsx', tipo)
        return f'{nome[1]} · {nome[0]}'
    achados = sorted(JOGOS.glob(f'k*-{config["mechanic"].replace("aula_con_", "")}.tsx'))
    return achados[0].name if achados else '(sem componente)'


def componente_da_lista(arquivo, tipo):
    """(componente, arquivo) do quadro `tipo` na lista de quadros de `arquivo`, seguindo os imports dele."""
    codigo = arquivo.read_text(encoding='utf-8')
    m = re.search(rf"^\s+'?{re.escape(tipo)}'?: (\w+),", codigo, re.M)
    if not m:
        return None
    for nomes, caminho in re.findall(r"import \{([^}]*)\} from '\./([\w-]+)'", codigo):
        if re.search(rf'\b{m.group(1)}\b', nomes):
            return m.group(1), f'{caminho}.tsx'
    return m.group(1), arquivo.name


def aulas_com_tres_ideias(aulas):
    ns = [str(a['numero']) for a in aulas if len(a['partes']) == 4]
    return ' e '.join([', '.join(ns[:-1]), ns[-1]]) if len(ns) > 1 else ''.join(ns)


def lista(itens):
    return ', '.join(itens)


def readme(aulas, clipes, fontes):
    """O README do acervo: a parte fixa e as tabelas que saem da fonte (figurinos, poses, cenários, palco, objetos)."""
    n_clipes = len(clipes)
    segundos = sum(c['duracaoEstimadaS'] for c in clipes)
    pausas = sum(1 for c in clipes for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'helena')
    uso_fig, uso_cen, poses = defaultdict(set), defaultdict(list), Counter()
    com_zappy = [c for c in clipes if 'zappy' in c['elenco']]
    com_criancas = [c for c in clipes if any(e.get('pose') == 'falando' and e['alvo'] != 'zappy' for e in c['eventos'])]
    for c in clipes:
        for quem, fig in c['figurino'].items():
            uso_fig[fig].add(c['aula'])
        uso_cen[c['cenario']].append(c['clipe'].replace('video-', ''))
        for e in c['eventos']:
            if 'pose' in e:
                poses[(e['pose'], e['alvo'])] += 1
    md = [
        '# Matemática do Construtor em flat 2D: o acervo da produção\n',
        f'Curso **Construindo soluções matemáticas** (Construtor, 9 e 10 anos, 4º e 5º anos): {len(aulas)} aulas, {n_clipes} clipes, cerca de {round(segundos / 60)} minutos de vídeo ({segundos} s estimados pela fala, com as {pausas} pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.\n',
        '| Arquivo | O que tem |', '| --- | --- |',
        f'| `aula-01.storyboard.md` … `aula-{len(aulas):02d}.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |',
        f'| `cenas.json` | O contrato de cena dos {n_clipes} clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |',
        '| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |',
        '| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, plano do jogo, Rever, respostas, vocabulário, acervo e aposentadorias |',
        '| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |',
        '',
        '## A fonte: fala e folha juntas\n',
        'A fala e a folha do storyboard nascem juntas, frase a frase, em [`construtor_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/__init__.py) (`m1.py` a `m9.py`, uma por módulo, cinco aulas em cada; os nomes e a ordem ficam em `MODULOS`). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`). O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:\n',
        '```powershell',
        '# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/mN.py',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/checar.py      # a fonte contra o jogo',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa construtor',
        'python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/storyboards.py',
        'bunx biome format --write docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/cenas.json',
        'python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/conferir.py',
        '# só conferir, sem escrever:',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa construtor --check',
        '```\n',
        'O `--faixa construtor` regera só o Construtor (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-construtor.ts`, atualiza a linha do Construtor no `catalogo-cursos.json` e formata os JSON. Atualiza também o `modulos.md` e a lista de aulas do README do curso. Não toca nas outras faixas, na apostila nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo (`packages/core/src/activity-games/explorador/construtor-ano-1.ts` a `construtor-ano-3.ts`), o `checar.py` acusa: troque o Rever lá e rode o `--faixa construtor` de novo.\n',
        '## Como cada clipe funciona\n',
        '- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.',
        '- **Primeiro clipe (`video-N-ideia`)**: uma situação do dia a dia de quem tem 9 ou 10 anos, com o Dedé ou a Debinha (gincana, treino, feira de ciências, cozinha, excursão, videogame), a pergunta, a pausa, o caso resolvido passo a passo naquela situação, a ideia numa frase e, quando ajuda, uma analogia desenhada de 2 a 3 s. É a ideia do momento 1 do Faça você, num caso diferente do dele.',
        f'- **Clipe antes do jogo (`video-N-ideia-1`; nas aulas {aulas_com_tres_ideias(aulas)}, que têm três ideias, `video-N-ideia-2`)**: a ideia seguinte, com um caso novo ou duas estratégias comparadas (em geral a do Dedé e a da Debinha). No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na pergunta. O vídeo nunca mostra a resposta do Faça você.',
        '- **Último clipe (`video-N-conferir`, depois do Faça você, em todas as aulas)**: "Olho no engano". O Dedé ou a Debinha cometem o engano típico da aula (o mesmo que o jogo corrige), quem assiste tenta descobrir na pausa, a Helena explica sem julgar e o clipe termina com um convite para pensar na explicação ou conferir a cena. A criança pode responder em silêncio, sem microfone ou ajuda externa. A fala termina no desafio. Mantenha a imagem durante a resposta e deixe a navegação por conta da plataforma.',
        '- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.',
        '- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.',
        f'- **Crianças**: Dedé e Debinha criança atuam na cena e, em {len(com_criancas)} clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta com a própria voz, de até dez palavras: o que querem, sentem ou estão fazendo, ou uma opinião que a cena vai conferir, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, a criança reage com pose e expressão (e, no engano, um balão de pensamento com a conta errada).',
        f'- **Zappy**: entra só quando a cena precisa dele, em {len(com_zappy)} dos {n_clipes} clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e com a pergunta que quem assiste faria, o caso de fronteira ou o engano comum que a cena desfaz, sem tirar sarro de ninguém. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.',
        '- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.',
        '- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida e as linhas do cartão do plano, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena.',
        '',
        *secao_das_vozes(fontes, chaves, montar),
        '## Elenco e figurino\n',
        'O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem Helena, Dedé criança e Debinha criança, de frente, com rig completo. O Construtor usa a mesma versão criança da Faísca e do Explorador, como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md) para 9 e 10 anos; o amadurecimento fica na roupa, na atuação e nas situações (escola, esporte, cozinha, excursão). A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena; o cabelo e os óculos nunca mudam, e o boné e o capacete ficam por cima do cabelo do acervo.\n',
        '| Figurino | Quem | Roupa | Aulas | Situação no acervo |', '| --- | --- | --- | --- | --- |',
    ]
    for fig in sorted(uso_fig, key=lambda f: (FIGURINOS[f][0] != 'Helena', FIGURINOS[f][0], f)):
        quem, roupa, estado = FIGURINOS[fig]
        aulas_fig = 'todas' if fig == FIGURINO_DA_PROFESSORA else ', '.join(str(a) for a in sorted(uso_fig[fig]))
        md.append(f'| `{fig}` | {quem} | {roupa} | {aulas_fig} | {estado} |')
    md += ['', '## Poses, expressões e vistas\n', '| Pose | Quem usa (vezes) | Existe? | Como fazer |', '| --- | --- | --- | --- |']
    for pose in POSES:
        quem = [f'{ELENCO[a].split()[0]} ({poses[(pose, a)]})' for a in ELENCO if a != 'zappy' and poses[(pose, a)]]
        if quem:
            estado, como = POSE_NO_ACERVO[pose]
            md.append(f'| `{pose}` | {", ".join(quem)} | {estado} | {como} |')
    for pose in POSES_DO_ZAPPY:
        if poses[(pose, 'zappy')]:
            md.append(f'| `{pose}` | Zappy ({poses[(pose, "zappy")]}) | sim | arte oficial do Zappy, com os controles do projeto oficial |')
    md += ['', 'As poses que faltam são as mesmas que a Faísca e o Explorador pedem: desenhadas uma vez, servem às três faixas. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Construtor pede vista de costas.\n',
           '## Cenários\n',
           'Reaproveitar os da Faísca e do Explorador quando já desenhados (`sala-mesa`, `sala-tapete`, `mesa-da-cozinha`, `quarto-do-dede`, `quarto-da-debinha`, `praca`, `feira`). Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição.\n',
           '| Cenário | Clipes | O que precisa ter |', '| --- | --- | --- |']
    for cen in sorted(uso_cen, key=lambda c: (-len(uso_cen[c]), c)):
        md.append(f'| `{cen}` | {", ".join(uso_cen[cen])} | {CENARIOS[cen]} |')
    md += ['', '### O palco do jogo em cada aula\n',
           f'O fim do clipe que vem antes do jogo mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/`. Nunca mostrar botões, teclado, registro preenchido, dicas ou o resultado.\n',
           '| Aula | Componente | Plano (cartão) | O caso parado na tela |', '| --- | --- | --- | --- |']
    for a in aulas:
        m1 = a['jogo']['momentos'][0]['interaction']
        clipe = fontes[a['numero']][-2]
        md.append(f'| {a["numero"]} | `{componente(m1["config"])}` | {" · ".join(m1["config"].get("plano", []))} | {clipe["terminaEm"]} |')
    md += ['', '## Objetos e diagramas\n',
           'Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, o trecho aceso também ganha o número, o proibido também tem o cadeado).\n']
    for a in aulas:
        objs = list(dict.fromkeys(o for c in fontes[a['numero']] for o in c['objetos'] if not o.startswith('analogia-')))
        md.append(f'- **Aula {a["numero"]}**: {", ".join(f"`{o}`" for o in objs)}.')
    md += ['', '### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)\n', '| Aula | Desenho | Frase da fala |', '| --- | --- | --- |']
    for a in aulas:
        for c in fontes[a['numero']]:
            for s in c['segmentos']:
                if s['linha'] and s['linha']['mecanismo'] == 'analogia':
                    desenho = re.sub(r'^Desenho de 2 a 3 s( no mesmo traço)?: ', '', s['linha']['imagem']).rstrip('.')
                    md.append(f'| {a["numero"]} | {desenho[0].upper() + desenho[1:]} | “{s["texto"]}” |')
    principais = sorted(uso_cen, key=lambda c: -len(uso_cen[c]))[:4]
    cobertos = sum(len(uso_cen[c]) for c in principais)
    md += ['', '## Mecanismos e transições\n',
           '`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala: as duas estratégias, os dois números), `barra` (escala fixa), `trajeto` (trechos da linha do tempo, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens e comparações; sem zoom contínuo.\n',
           '## Ordem sugerida de produção\n',
           '1. As poses e os conjuntos de expressão que faltam (os mesmos da Faísca e do Explorador).',
           f'2. Os cenários mais usados ({", ".join(f"`{c}`" for c in principais)}: {cobertos} dos {n_clipes} clipes), o `palco-do-jogo` com os {len(aulas)} casos e o cartão do plano (um componente só, com três linhas).',
           '3. Os figurinos de escola (`dede-escola`, `debinha-escola`) e os de casa; depois os de cena.',
           f'4. Uma aula piloto inteira: a 16 (frações), com a cozinha e objetos simples, para testar a voz, as pausas de 3 s, o cartão do plano, o vídeo depois do Faça você, a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras {len(aulas) - 1}.']
    return '\n'.join(md) + '\n'


def montar_arquivos():
    aulas = carregar()
    clipes = []
    arquivos = {}
    fontes = {}
    for a in aulas:
        n = a['numero']
        fonte = CONSTRUTOR_VIDEO[n]['clipes']
        fontes[n] = fonte
        m1, *outros = (m['interaction'] for m in a['jogo']['momentos'])
        plano = ' · '.join(m1['config'].get('plano', []))
        antes = len(fonte) - 1
        ordem = f'vídeos 1 {"e 2" if antes == 2 else f"a {antes}"}, Faça você e vídeo {antes + 1} (o engano comum, que fecha a aula)'
        depois = ' '.join(m['prompt'] for m in outros)
        md = [f'# Aula {n} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Faça você: {m1["prompt"]} Depois, outros casos: {depois} · Plano do jogo: {plano} · Ordem: {ordem}.\n',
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
                    if pose == 'falando' and l.get('tom'):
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
    cenas = dict(curso='matematica-olimpica-construtor', versao=1, linguagem='descobrir-fazendo',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/construtor_video/)', clipes=clipes)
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
    for nome, texto in arquivos.items():
        (PASTA / nome).write_text(texto, encoding='utf-8', newline='\n')
    print(f'{len(arquivos)} arquivos escritos.')


if __name__ == '__main__':
    main()
