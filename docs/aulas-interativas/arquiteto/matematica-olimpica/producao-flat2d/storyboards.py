"""Storyboards da Matemática do Arquiteto em flat 2D (contrato: docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/` (cada segmento `F` é um trecho da fala
com a sua linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa; os figurinos e os
cenários têm a descrição em `FIGURINOS` e `CENARIOS`). Este script só lê essa fonte, a fala já gerada
(`curso-editorial.json`) e o jogo dos manifestos, e escreve os storyboards, o `cenas.json`, o README do acervo e as falas do Zappy, do Dedé e da Debinha, cada uma
na voz de quem fala, em `../vozes/` (`zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt`).

    python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)

O `conferir.py` confere âncoras, pausas, falas, o plano, a solução em linhas e o Rever do jogo, e as vozes (`vozes_no_video.py`).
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
from arquiteto_video import ARQUITETO_VIDEO, CENARIOS, FIGURINOS, MODULOS, chaves, montar  # noqa: E402
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from vozes_no_video import secao_das_vozes  # noqa: E402
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4
# A aula piloto da montagem (a ordem de produção no README).
PILOTO = '2 (frações com um inteiro de referência)'

ELENCO = {'helena': 'Helena', 'dede-arquiteto': 'Dedé Arquiteto', 'debinha-arquiteto': 'Debinha Arquiteto', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'd': 'Dedé', 'b': 'Debinha', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'd': 'dede-arquiteto', 'b': 'debinha-arquiteto', 'z': 'zappy'}
FIGURINO_DA_PROFESSORA = 'helena-aula'

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']
POSES_DO_ZAPPY = ['saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando']
FORA_DE_QUADRO = {'detalhe', 'superior', 'comparacao'}

# Situação de cada pose no acervo flat 2D. A Helena é a mesma de todas as faixas; o Dedé e a Debinha Arquiteto têm
# o rig frontal pronto, e as poses que faltam são as mesmas das outras faixas, desenhadas no corpo de 13 e 14
# anos (gesto contido de adolescente, sem pulo nem braços abertos de criança).
POSE_NO_ACERVO = {
    'repouso': ('sim', 'rig atual'), 'apresentar': ('sim', 'rig atual'), 'apontar-d': ('sim', 'rig atual'), 'apontar-e': ('sim', 'rig atual'),
    'escuta': ('**falta**', 'a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest`'),
    'pensar': ('**falta**', 'mão no queixo ou caneta encostada no queixo, olhar para o objeto'),
    'comemorar': ('**falta**', 'um aceno curto de cabeça ou um punho fechado na altura do peito, sorriso contido; nada de pulo'),
    'sentado': ('**falta**', 'sentado na banqueta da bancada, na cadeira da escrivaninha, na carteira, na cama ou na arquibancada'),
    'surpresa': ('parcial', 'sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás'),
    'contar-dedos': ('**falta**', '1 a 5 dedos levantados, trocados no número falado'),
    'maos-ao-alto': ('parcial', 'testar o braço estendido sem fissura no ombro'),
    'palma': ('**falta**', 'duas mãos se encontrando na frente do peito'),
    'agachado': ('**falta**', 'de cócoras diante do objeto, com o joelho da frente apoiado'),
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


def componente(mecanica):
    """`aula_con_*` usa o brinquedo do Construtor (`k*-*.tsx`); `aula_inv_*`, os do Inventor (`n*-*.tsx`); `aula_arq_*`, os do
    Arquiteto (`q*-*.tsx`)."""
    prefixo, _, nome = {'aula_con': 'k', 'aula_inv': 'n', 'aula_arq': 'q'}.get(mecanica[:8], '?'), None, mecanica[9:]
    achados = sorted(JOGOS.glob(f'{prefixo}*-{nome}.tsx'))
    return achados[0].name if achados else '(sem componente)'


def readme(aulas, clipes, fontes):
    """O README do acervo: a parte fixa e as tabelas que saem da fonte (figurinos, poses, cenários, palco, objetos)."""
    n_clipes = len(clipes)
    segundos = sum(c['duracaoEstimadaS'] for c in clipes)
    pausas = sum(1 for c in clipes for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'helena')
    uso_fig, uso_cen, poses = defaultdict(set), defaultdict(list), Counter()
    com_zappy = [c for c in clipes if 'zappy' in c['elenco']]
    com_criancas = [c for c in clipes if any(e.get('pose') == 'falando' and e['alvo'] != 'zappy' for e in c['eventos'])]
    quadro = [c['clipe'].replace('video-', '') for c in clipes if 'quadro-de-investigacao' in c['objetos']]
    for c in clipes:
        for quem, fig in c['figurino'].items():
            uso_fig[fig].add(c['aula'])
        uso_cen[c['cenario']].append(c['clipe'].replace('video-', ''))
        for e in c['eventos']:
            if 'pose' in e:
                poses[(e['pose'], e['alvo'])] += 1
    md = [
        '# Matemática do Arquiteto em flat 2D: o acervo da produção\n',
        '> Para gravar, use o [caderno integrado por aula](../../simuladores/producao/matematica-olimpica/) e o [manifesto correspondente](../../simuladores/cursos/matematica-olimpica/). Este acervo documenta as cenas de base. O caderno inclui as demonstrações adicionais.\n',
        f'Curso **A arquitetura de uma boa solução** (Arquiteto, 13 e 14 anos, 8º e 9º anos): {len(aulas)} aulas, {n_clipes} clipes, cerca de {round(segundos / 60)} minutos de vídeo ({segundos} s estimados pela fala, com as {pausas} pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.\n',
        '| Arquivo | O que tem |', '| --- | --- |',
        f'| `aula-01.storyboard.md` … `aula-{len(aulas):02d}.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |',
        f'| `cenas.json` | O contrato de cena dos {n_clipes} clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |',
        '| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |',
        '| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, comparação, plano do jogo, solução em linhas, Rever, respostas, vocabulário, acervo e aposentadorias |',
        '| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |',
        '',
        '## A fonte: fala e folha juntas\n',
        'A fala e a folha do storyboard nascem juntas, frase a frase, em [`arquiteto_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/__init__.py) (' + ', '.join(f'`m{m}.py` aulas {r.start} a {r.stop - 1}' for m, r in MODULOS.items()) + '). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`), e cada aula guarda também o `rever` dos dois momentos do jogo. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:\n',
        '```powershell',
        '# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/mN.py',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/checar.py --sem-core   # a fonte contra o jogo',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/rever_no_core.py       # o "No vídeo:" no core',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa arquiteto',
        'python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/storyboards.py',
        'bunx biome format --write docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/cenas.json',
        'python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/conferir.py',
        '# só conferir, sem escrever:',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa arquiteto --check',
        '```\n',
        'O `--faixa arquiteto` regera só o Arquiteto (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-arquiteto.ts`, atualiza a linha do Arquiteto no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo, o `checar.py` acusa: troque o `rever` da aula na fonte e rode o `rever_no_core.py`, que leva o texto para `packages/core/src/activity-games/explorador/rever-do-arquiteto.ts`. O Visionário e o Realizador partem dos protótipos (`AULAS_ARQUITETO_BASE`) e não mudam com isso.\n',
        '## Como cada clipe funciona\n',
        '- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.',
        '- **Clipe 1 (`video-N-ideia`)**: uma situação de quem tem 13 ou 14 anos, com o Dedé ou a Debinha (o jogo que o Dedé desenvolve no Estúdio, o canal, o grêmio, o interclasse, a banda, a feira de ciências, o treino da olimpíada), o problema, uma hipótese posta à prova no quadro de investigação, a notação com o significado de cada símbolo e, quando cabe, o limite da hipótese ou um contraexemplo. É a ideia do momento 1 do Faça você, num caso diferente do dele.',
        '- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 22, `video-N-aplicar` nas 23 a 38)**: a ideia do momento 2, com duas estratégias que partem do mesmo estado inicial (a do Dedé e a da Debinha, alternando quem tem a que generaliza), comparadas pelo que cada uma torna visível e pelas condições em que vale. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na previsão que o jogo pede logo depois. O vídeo nunca mostra a resposta do Faça você nem a da previsão.',
        '- **Solução em linhas**: antes do jogo, algum clipe mostra uma solução escrita em linhas numeradas e confere uma delas por um critério (o mesmo gesto da revisão do jogo, que pede tocar a linha com o erro e escolher a correção).',
        '- **Clipe 3 (`video-N-conferir`, aulas 1 a 22, depois do Faça você)**: "Revisão com critério". A solução do Dedé ou da Debinha, escrita em linhas, tem uma linha com a falha que a revisão do jogo mostra, numa situação nova; quem assiste acha a linha e o critério que a pega na pausa, a Helena explica sem julgar e o clipe termina num pedido para refazer ou justificar em voz alta. A Helena retoma o raciocínio depois da pausa, sem narrar a navegação. Nas aulas 23 a 38, o Faça você fecha a aula.',
        '- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.',
        '- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.',
        f'- **Dedé e Debinha**: na versão Arquiteto, atuam na cena e, em {len(com_criancas)} clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta de adolescente de 13 e 14 anos com a própria voz, de até catorze palavras: uma aposta, uma objeção ou um plano, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, ele reage com pose e expressão contidas (e, no engano, um balão de pensamento com a conta). A discordância é respeitosa e o humor vem da situação; ninguém é ridicularizado por errar.',
        f'- **Zappy**: entra só quando a cena precisa dele, em {len(com_zappy)} dos {n_clipes} clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e como parceiro de teste ou contraponto, com humor breve: propõe o caso de fronteira ou tenta o engano comum para a cena mostrar por que não funciona. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.',
        '- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando adolescente, a frase volta para a narração da Helena.',
        '- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida, a notação que a fala explica, as linhas numeradas da solução revisada e as linhas do cartão do plano e do quadro de investigação, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um número, uma conta ou uma tabela está sendo lida.',
        '',
        '## O quadro de investigação\n',
        f'A bancada de projeto do Laboratório de ideias vira um componente só: um quadro com três áreas fixas, sempre na mesma ordem e posição, com os rótulos **Problema**, **Hipótese** e **Teste**. O problema entra na primeira área, a aposta fica pulsando vazia na segunda durante a pausa, e o teste ocupa a terceira; uma hipótese que não resiste ao teste é riscada, nunca apagada. Aparece em {len(quadro)} clipes: {", ".join(quadro)}. Nos planos de comparação, as duas estratégias ocupam metades fixas do quadro, com a mesma escala e o mesmo estado inicial, e só o lado em discussão se mexe.\n',
        *secao_das_vozes(fontes, chaves, montar),
        '## Elenco e figurino\n',
        'O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem a Helena e o Dedé e a Debinha na versão Arquiteto (13 e 14 anos), de frente, com rig completo. Como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md), são versões adolescentes reconhecíveis, em situações de investigação e comparação de estratégias: a identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena (uniforme do 9º ano, roupa de treino, roupa de casa); o cabelo e os óculos nunca mudam.\n',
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
    md += ['', 'As poses que faltam são as mesmas que as outras faixas pedem, desenhadas no corpo de 13 e 14 anos, com amplitude menor. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Arquiteto pede vista de costas.\n',
           '## Cenários\n',
           'Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição. Base azul e superfícies claras, com magenta e violeta como acentos de trabalho, como pede a linguagem Laboratório de ideias. Os ambientes da escola (sala do 9º ano, quadra, laboratório, grêmio) podem sair de um mesmo kit; os quartos do Dedé e da Debinha são os de 14 anos.\n',
           '| Cenário | Clipes | O que precisa ter |', '| --- | --- | --- |']
    for cen in sorted(uso_cen, key=lambda c: (-len(uso_cen[c]), c)):
        md.append(f'| `{cen}` | {", ".join(uso_cen[cen])} | {CENARIOS[cen]} |')
    md += ['', '### O palco do jogo em cada aula\n',
           'O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. A pergunta final do clipe é a previsão que o jogo pede antes de começar. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/` (`k*` são os brinquedos do Construtor; `n*`, os do Inventor; `q*`, os do Arquiteto). Nunca mostrar botões, teclado, registro preenchido, dicas, a revisão do colega ou o resultado.\n',
           '| Aula | Componente | Plano (cartão) | Previsão do jogo | O caso parado na tela |', '| --- | --- | --- | --- | --- |']
    for a in aulas:
        m1 = a['jogo']['momentos'][0]['interaction']
        clipe = fontes[a['numero']][1]
        previsao = m1['config'].get('previsao', {}).get('pergunta', '')
        md.append(f'| {a["numero"]} | `{componente(m1["config"]["mechanic"])}` | {" · ".join(m1["config"].get("plano", []))} | {previsao} | {clipe["terminaEm"]} |')
    md += ['', '## Objetos e diagramas\n',
           'Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, a parte contada também ganha o número, a hipótese derrubada também é riscada). A notação que a fala explica (como 8 × 100 + 6 × 10 + 1 ou 1 : 5000) aparece embaixo do objeto, com o nome de cada parte.\n']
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
           '`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala e mesmo estado inicial: as duas estratégias, hipótese e teste), `barra` (escala fixa), `trajeto` (trechos, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando: a hipótese que falta, a casa que falta), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens, nas contas e nas comparações; sem zoom contínuo.\n',
           '## Ordem sugerida de produção\n',
           '1. As poses e os conjuntos de expressão que faltam no Dedé e na Debinha Arquiteto (as mesmas das outras faixas, no corpo de 13 e 14 anos).',
           f'2. O quadro de investigação, o cartão do plano e a solução em linhas (três componentes só, com rótulos trocáveis), o `palco-do-jogo` com os {len(aulas)} casos e os cenários mais usados ({", ".join(f"`{c}`" for c in principais)}: {cobertos} dos {n_clipes} clipes).',
           '3. Os figurinos de escola (`dede-arquiteto-escola`, `debinha-arquiteto-escola`) e de treino; depois os de cena.',
           f'4. Uma aula piloto inteira: a {PILOTO}, para testar a voz, as pausas de 3 s, o quadro de investigação, a comparação das duas estratégias, a notação, a previsão antes do jogo, a revisão com critério depois do Faça você a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras {len(aulas) - 1}.']
    return '\n'.join(md) + '\n'


def montar_arquivos():
    aulas = carregar()
    clipes = []
    arquivos = {}
    fontes = {}
    for a in aulas:
        n = a['numero']
        fonte = ARQUITETO_VIDEO[n]['clipes']
        fontes[n] = fonte
        m1, m2 = (m['interaction'] for m in a['jogo']['momentos'])
        plano = ' · '.join(m1['config'].get('plano', []))
        aposta = m1['config'].get('previsao', {}).get('pergunta', '')
        ordem = 'vídeos 1 e 2, Faça você e vídeo 3 (a revisão com critério, que fecha a aula)' if n <= 22 else 'vídeos 1 e 2 e Faça você (que fecha a aula)'
        md = [f'# Aula {n} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Faça você: {m1["prompt"]} Previsão antes de começar: {aposta} Depois do acerto, a revisão da solução de um colega. Depois, outro caso: {m2["prompt"]} · Plano do jogo: {plano} · Ordem: {ordem}.\n',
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
    cenas = dict(curso='matematica-olimpica-arquiteto', versao=1, linguagem='laboratorio-de-ideias',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/arquiteto_video/)', clipes=clipes)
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
