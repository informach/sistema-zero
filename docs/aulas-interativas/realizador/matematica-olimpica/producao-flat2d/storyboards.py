"""Storyboards da Matemática do Realizador em flat 2D (contrato: docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

A fala e a folha nascem juntas, frase a frase, na fonte do curso:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/` (cada segmento `F` é um trecho da fala
com a sua linha: plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e pausa; os figurinos e os
cenários têm a descrição em `FIGURINOS` e `CENARIOS`). Este script só lê essa fonte, a fala já gerada
(`curso-editorial.json`) e o jogo dos manifestos, e escreve os storyboards, o `cenas.json`, o README do acervo e as
falas do Zappy, do André e da Débora, cada uma na voz de quem fala, em `../vozes/` (`zappy-videos`, `andre-videos` e
`debora-videos.elevenlabs.txt`, na ordem dos clipes).

    python docs/aulas-interativas/realizador/matematica-olimpica/producao-flat2d/storyboards.py          (escreve)
    python docs/aulas-interativas/realizador/matematica-olimpica/producao-flat2d/storyboards.py --check  (confere)

O `conferir.py` confere âncoras, pausas, falas, o plano, o quadro de decisão, a solução em linhas, as vozes e o Rever do jogo.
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
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from realizador_video import CENARIOS, FIGURINOS, MODULOS, REALIZADOR_VIDEO, chaves, montar  # noqa: E402
from vozes_no_video import secao_das_vozes  # noqa: E402
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

PALAVRAS_POR_SEGUNDO = 2.4
# A aula piloto da montagem (a ordem de produção no README).
PILOTO = '20 (a porcentagem precisa de uma base)'

ELENCO = {'helena': 'Helena', 'andre': 'André', 'debora': 'Débora', 'zappy': 'Zappy'}
QUEM = {'h': 'Helena', 'd': 'André', 'b': 'Débora', 'z': 'Zappy'}
QUEM_ID = {'h': 'helena', 'd': 'andre', 'b': 'debora', 'z': 'zappy'}
FIGURINO_DA_PROFESSORA = 'helena-aula'

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']
FORA_DE_QUADRO = {'detalhe', 'superior', 'comparacao'}

# Situação de cada pose no acervo flat 2D. A Helena é a mesma de todas as faixas; o André e a Débora têm o rig
# frontal pronto, e as poses que faltam são as mesmas das outras faixas, desenhadas no corpo adulto (gesto contido,
# sem pulo nem braços abertos de criança). O Zappy usa a arte oficial.
POSE_NO_ACERVO = {
    'repouso': ('sim', 'rig atual'), 'apresentar': ('sim', 'rig atual'), 'apontar-d': ('sim', 'rig atual'), 'apontar-e': ('sim', 'rig atual'),
    'escuta': ('**falta**', 'a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest`'),
    'pensar': ('**falta**', 'mão no queixo ou caneta encostada no queixo, olhar para o objeto'),
    'comemorar': ('**falta**', 'um aceno curto de cabeça, sorriso contido; nada de pulo'),
    'sentado': ('**falta**', 'sentado à mesa de estudo, na cadeira do escritório, na carteira do cursinho, no banco do balcão ou no sofá'),
    'surpresa': ('parcial', 'sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás'),
    'contar-dedos': ('**falta**', '1 a 5 dedos levantados, trocados no número falado'),
    'maos-ao-alto': ('parcial', 'testar o braço estendido sem fissura no ombro'),
    'palma': ('**falta**', 'duas mãos se encontrando na frente do peito'),
    'agachado': ('**falta**', 'de cócoras diante do objeto, com o joelho da frente apoiado'),
    'olhos-fechados': ('**falta**', 'olhos fechados, cabeça levemente baixa'),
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
        manifesto = json.loads((CURSO / 'aulas' / f'{n:02d}-{a["id"]}.manifesto.json').read_text(encoding='utf-8'))
        jogo = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')
        aulas.append(dict(numero=n, id=a['id'], titulo=a['titulo'], objetivo=a['objetivo'], partes=a['partes'], jogo=jogo))
    return aulas


def componente(mecanica):
    """`aula_con_*` usa o brinquedo do Construtor (`k*-*.tsx`); `aula_inv_*`, os do Inventor (`n*-*.tsx`); `aula_arq_*`, os do
    Arquiteto (`q*-*.tsx`); `aula_vis_*`, os do Visionário (`w*-*.tsx`, alguns com o nome curto); `aula_rea_*`, os próprios do
    Realizador (`y*-*.tsx`)."""
    prefixo, _, nome = {'aula_con': 'k', 'aula_inv': 'n', 'aula_arq': 'q', 'aula_vis': 'w', 'aula_rea': 'y'}.get(mecanica[:8], '?'), None, mecanica[9:]
    achados = sorted(JOGOS.glob(f'{prefixo}*-{nome}.tsx')) or sorted(JOGOS.glob(f'{prefixo}*-{nome.split("_")[0]}.tsx'))
    return achados[0].name if achados else '(sem componente)'


def readme(aulas, clipes, fontes):
    """O README do acervo: a parte fixa e as tabelas que saem da fonte (figurinos, poses, cenários, palco, objetos)."""
    n_clipes = len(clipes)
    segundos = sum(c['duracaoEstimadaS'] for c in clipes)
    pausas = sum(1 for c in clipes for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'helena')
    uso_fig, uso_cen, poses = defaultdict(set), defaultdict(list), Counter()
    quadro = [c['clipe'].replace('video-', '') for c in clipes if 'quadro-de-decisao' in c['objetos']]
    prova = [c['clipe'].replace('video-', '') for c in clipes if 'solucao-em-linhas' in c['objetos']]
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
        '# Matemática do Realizador em flat 2D: o acervo da produção\n',
        f'Curso **Matemática olímpica para retomar e avançar** (Realizador, 18 anos ou mais): {len(aulas)} aulas, {n_clipes} clipes, cerca de {round(segundos / 60)} minutos de vídeo ({segundos} s estimados pela fala, com as {pausas} pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (situação real, dado, decisão e aplicação). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.\n',
        '| Arquivo | O que tem |', '| --- | --- |',
        f'| `aula-01.storyboard.md` … `aula-{len(aulas):02d}.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |',
        f'| `cenas.json` | O contrato de cena dos {n_clipes} clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |',
        '| `storyboards.py` | Escreve os storyboards, o `cenas.json`, este README e os lotes de voz a partir da fonte (`--check` confere) |',
        '| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, comparação, plano do jogo, quadro de decisão, solução em linhas, vozes, Rever, respostas, vocabulário, acervo, aposentadorias e o jogo dos manifestos igual ao do core |',
        '| `ALINHAMENTO.md` | Cada aula com as habilidades da BNCC (revisão de base do Ensino Fundamental ou Ensino Médio), o alcance e o que prepara (Enem, vestibular, concursos, EJA) |',
        '| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/andre-videos.elevenlabs.txt`, `../vozes/debora-videos.elevenlabs.txt` | As falas do Zappy, do André e da Débora nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |',
        '',
        '## A fonte: fala e folha juntas\n',
        'A fala e a folha do storyboard nascem juntas, frase a frase, em [`realizador_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/__init__.py) (' + ', '.join(f'`m{m}.py` aulas {r.start} a {r.stop - 1}' for m, r in MODULOS.items()) + '). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a do André ou da Débora, cada um com a própria voz. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`), e cada aula guarda também o `rever` dos dois momentos do jogo. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:\n',
        '```powershell',
        '# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/mN.py',
        '$env:PYTHONIOENCODING = "utf-8"',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/checar.py --sem-core   # a fonte contra o jogo',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/rever_no_core.py       # o "No vídeo:" no core',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa realizador',
        'python docs/aulas-interativas/realizador/matematica-olimpica/producao-flat2d/storyboards.py',
        'bunx biome format --write docs/aulas-interativas/realizador/matematica-olimpica/producao-flat2d/cenas.json',
        'python docs/aulas-interativas/realizador/matematica-olimpica/producao-flat2d/conferir.py',
        '# só conferir, sem escrever:',
        'python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa realizador --check',
        '```\n',
        'O `--faixa realizador` regera só o Realizador (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-realizador.ts`, atualiza a linha do Realizador no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo, o `checar.py` acusa: troque o `rever` da aula na fonte e rode o `rever_no_core.py`, que leva o texto para `packages/core/src/activity-games/explorador/rever-do-realizador.ts`. O jogo de cada aula (o caso próprio do Realizador) está em `packages/core/src/activity-games/explorador/rv1-casos.ts` a `rv11-casos.ts`, por cima dos protótipos (`AULAS_REALIZADOR_BASE`).\n',
        '## Como cada clipe funciona\n',
        '- **Clipe 1 (`video-N-ideia`)**: uma situação real da vida adulta do André ou da Débora (o balcão e o estoque da loja de materiais, o escritório de contabilidade, as contas do apartamento, o cursinho do Enem, o concurso, a faculdade à noite, a entrega por aplicativo), o pré-requisito retomado com tratamento adulto quando a ideia precisa dele, a notação com o significado de cada símbolo e uma justificativa curta, com a condição dita (a unidade, a base, o domínio). É a ideia do momento 1 do Faça você, num caso diferente do dele.',
        '- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 47, `video-N-aplicar` nas 48 a 68)**: a ideia do momento 2, com dois métodos que partem do mesmo estado inicial (em geral, o que a experiência já dá e o que generaliza, do André e da Débora, alternando quem tem o que generaliza), comparados pelo que cada um torna visível, pelo alcance e pelas condições em que vale; nenhum é ridicularizado. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na previsão que o jogo pede logo depois. O vídeo nunca mostra a resposta do Faça você nem a da previsão.',
        '- **Quadro de decisão**: antes do jogo, algum clipe põe uma decisão à prova: uma situação real, três caminhos (o que usa a ideia da aula, o atalho tentador e o que responde a outra pergunta), a pausa para escolher e a razão que justifica a escolha. É o mesmo gesto do passo do Realizador no jogo, que depois do acerto pede tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher a razão.',
        '- **Clipe 3 (`video-N-conferir`, aulas 1 a 47, depois do Faça você)**: "Conferir a solução". A solução do André ou da Débora para um problema real, escrita em linhas (dados, método, conta, conclusão), chega a uma decisão usando uma condição que não vale naquele caso; quem assiste procura a linha na pausa, a Helena explica sem julgar, nomeia a condição e o limite da resposta, quem errou reescreve a linha, e o clipe termina num pedido para dizer em voz alta a condição ou a decisão certa noutro caso. Fecha a aula com "Quando terminar, clique em Concluir aula.". Nas aulas 48 a 68, o Faça você fecha a aula.',
        '- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte. Rapidez nunca é medida: a pausa é a vez de quem assiste, que pode parar o player quando quiser.',
        '- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.',
        f'- **André e Débora**: as versões adultas do Dedé e da Debinha (adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só quando ajuda, em {len(com_criancas)} clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta de adulto com a própria voz, de até catorze palavras: uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles decidiu, ele reage com pose e expressão contidas. A discordância é respeitosa e o humor vem da situação; ninguém é ridicularizado por errar, e a experiência de cada um é tratada como ponto de partida.',
        f'- **Zappy**: para 18 anos ou mais, ele fica nas atividades e aparece raramente no vídeo: além da abertura do curso, em {len(com_zappy) - 1} dos {n_clipes} clipes (no máximo uma vez por aula; tabela abaixo), como contraponto breve. A fala dele é uma frase curta na voz dele: a Helena grava o clipe inteiro com a frase, e a montagem troca pela tomada do Zappy (`../vozes/zappy-videos.elevenlabs.txt`). Ele nunca dá a resposta, nunca diz se algo está certo, nunca se mexe nem fala na pausa e nunca fica perto do resultado. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.',
        '- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do André e da Débora, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. A voz do André e a da Débora são de adultos jovens: ouvir um teste antes de gravar o curso.',
        '- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida e de unidade, valores em reais, a notação que a fala explica, as linhas numeradas da solução e as linhas do cartão do plano e do quadro de decisão, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um número, uma conta ou uma tabela está sendo lida.',
        '',
        '## O quadro de decisão e a solução em linhas\n',
        f'A mesa de estudo vira dois componentes. O **quadro de decisão** tem três áreas fixas, sempre na mesma ordem e posição, com os rótulos **Situação**, **Caminhos** e **Razão**: a situação real entra na primeira área, os três caminhos vão para a segunda (o escolhido ganha contorno; o atalho que falha ganha um X, nunca é apagado), e a razão ocupa a terceira, pulsando vazia durante a pausa. Aparece em {len(quadro)} clipes: {", ".join(quadro)}. A **solução em linhas** é um quadro branco com linhas numeradas (dados, método, conta, conclusão), escritas uma de cada vez; a linha que usa uma condição que não vale ganha contorno, e a correção entra ao lado, sem apagar a original. Aparece em {len(prova)} clipes: {", ".join(prova)}. Nos planos de comparação, os dois métodos ocupam metades fixas do quadro, com a mesma escala e o mesmo estado inicial, e só o lado em discussão se mexe.\n',
        *secao_das_vozes(fontes, chaves, montar, 'realizador'),
        '## Elenco e figurino\n',
        'O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem a Helena, o André e a Débora (`andre`, `debora`), de frente, com rig completo, e o Zappy na arte oficial. Como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md), o André e a Débora são os mesmos Dedé e Debinha adultos, reconhecíveis: a identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul no André, rosa na Débora). O figurino é uma camada do rig e muda pela função da cena (o uniforme da loja, a roupa do escritório, a roupa de casa); o cabelo e os óculos nunca mudam.\n',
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
    md += ['', 'As poses que faltam são as mesmas que as outras faixas pedem, desenhadas no corpo adulto, com amplitude menor. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Realizador pede vista de costas.\n',
           '## Cenários\n',
           'Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição, sem cara de escola infantil: lugares de adulto (trabalho, casa, cursinho, cidade), com a mesa de estudo como base. Os ambientes de trabalho (a loja de materiais, o escritório) e de casa (os dois apartamentos) podem sair de um mesmo kit.\n',
           '| Cenário | Clipes | O que precisa ter |', '| --- | --- | --- |']
    for cen in sorted(uso_cen, key=lambda c: (-len(uso_cen[c]), c)):
        md.append(f'| `{cen}` | {", ".join(uso_cen[cen])} | {CENARIOS[cen]} |')
    md += ['', '### O palco do jogo em cada aula\n',
           'O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. A pergunta final do clipe é a previsão que o jogo pede antes de começar. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/` (`k*` são os brinquedos do Construtor; `n*`, os do Inventor; `q*`, os do Arquiteto; `w*`, os do Visionário; `y*`, os próprios do Realizador). Nunca mostrar botões, teclado, registro preenchido, dicas, a situação nova do jogo ou o resultado.\n',
           '| Aula | Componente | Plano (cartão) | Previsão do jogo | O caso parado na tela |', '| --- | --- | --- | --- | --- |']
    for a in aulas:
        m1 = a['jogo']['momentos'][0]['interaction']
        clipe = fontes[a['numero']][1]
        previsao = m1['config'].get('previsao', {}).get('pergunta', '')
        md.append(f'| {a["numero"]} | `{componente(m1["config"]["mechanic"])}` | {" · ".join(m1["config"].get("plano", []))} | {previsao} | {clipe["terminaEm"]} |')
    md += ['', '## Objetos e diagramas\n',
           'Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, a parte contada também ganha o número, o caminho que falha também ganha um X). A notação que a fala explica (como 100a + 10b + c, p% de B ou a = bq + r com 0 ≤ r < b) aparece embaixo do objeto, com o nome de cada parte.\n']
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
           '`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala e mesmo estado inicial: os dois métodos, os caminhos do quadro de decisão), `barra` (escala fixa), `trajeto` (trechos, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando: a razão que falta, a casa que falta), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens, nas contas e nas comparações; sem zoom contínuo.\n',
           '## Ordem sugerida de produção\n',
           '1. As poses e os conjuntos de expressão que faltam no André e na Débora (as mesmas das outras faixas, no corpo adulto).',
           f'2. O quadro de decisão, o cartão do plano e a solução em linhas (três componentes só, com rótulos trocáveis), o `palco-do-jogo` com os {len(aulas)} casos e os cenários mais usados ({", ".join(f"`{c}`" for c in principais)}: {cobertos} dos {n_clipes} clipes).',
           '3. Os figurinos de trabalho (`andre-trabalho`, `debora-trabalho`); depois os de cena.',
           f'4. Uma aula piloto inteira: a {PILOTO}, para testar a voz, as pausas de 3 s, o quadro de decisão, a comparação dos dois métodos, a notação, a previsão antes do jogo, a conferência da solução depois do Faça você, a troca das vozes do Zappy, do André e da Débora e o tempo dos gestos antes das outras {len(aulas) - 1}.']
    return '\n'.join(md) + '\n'


def montar_arquivos():
    aulas = carregar()
    clipes = []
    arquivos = {}
    fontes = {}
    for a in aulas:
        n = a['numero']
        fonte = REALIZADOR_VIDEO[n]['clipes']
        fontes[n] = fonte
        m1, m2 = (m['interaction'] for m in a['jogo']['momentos'])
        plano = ' · '.join(m1['config'].get('plano', []))
        aposta = m1['config'].get('previsao', {}).get('pergunta', '')
        ordem = 'vídeos 1 e 2, Faça você e vídeo 3 (conferir a solução, que fecha a aula)' if n <= 47 else 'vídeos 1 e 2 e Faça você (que fecha a aula)'
        md = [f'# Aula {n} · {a["titulo"]}\n',
              f'{a["objetivo"]} · Faça você: {m1["prompt"]} Previsão antes de começar: {aposta} Depois do acerto, a situação nova. Depois, outro caso: {m2["prompt"]} · Plano do jogo: {plano} · Ordem: {ordem}.\n',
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
    cenas = dict(curso='matematica-olimpica-realizador', versao=1, linguagem='entender-para-aplicar',
                 fonteDaFala='curso-editorial.json (de matematica-olimpica/producao/realizador_video/)', clipes=clipes)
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
