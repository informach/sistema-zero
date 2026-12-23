"""Gera a produção em flat 2D e a fala dos clipes próprios do curso Educação financeira para educadores.

Uso, na raiz do repositório:
    python docs/aulas-interativas/professores/educacao-financeira/producao-flat2d/gerar.py
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py

Fontes: falas.py (a fala, as direções de voz, o objetivo, o exemplo e a ideia de cada clipe) e cenas_dados.py (a
cena). Saídas:
- roteiros/curso.json: as aulas 15 a 20 (módulo próprio) e, em foundationModule.homeParts, o clipe Na sala de cada
  aula de fundação (o terceiro vídeo das aulas 1 a 14, depois dos dois do Realizador); quem conduz os clipes
  próprios é o Júlio;
- roteiros/*.roteiro.md, *.elevenlabs.txt e *.edicao.json das aulas 15 a 20 e dos catorze clipes Na sala (o
  Faça você que o praticas-adultos/gerar.ts acrescenta no fim do roteiro das aulas 15 a 20 é preservado);
- roteiros/README-producao.md;
- producao-flat2d/aula-NN.storyboard.md (1 a 20), cenas.json e os lotes de voz vozes/debinha-crianca-videos e
  dede-arquiteto-videos.elevenlabs.txt (um lote por personagem e por versão do acervo, porque o curso atravessa
  várias faixas e a voz tem a idade da turma: contrato STORYBOARD-EDISVG.md, Elenco).
Cada âncora precisa existir literalmente na fala: o gerador recusa a que não está lá. Depois, rode o
regerar_pais_educadores.py, que leva tudo aos manifestos nativos e ao catálogo, e o conferir.py.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
RAIZ = CURSO.parents[3]
ROTEIROS = CURSO / 'roteiros'
sys.path.insert(0, str(AQUI))
sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
import cenas_dados as cena  # noqa: E402
import falas  # noqa: E402
from zappy_no_video import DE_QUEM, falas_do_elenco, lote_de_voz  # noqa: E402

CHAVE = 'olitef-realizador-educadores'
NARRADOR = cena.NARRADOR
FONTE = 'Guia de Perfis Pedagógicos (comum e faixas de 5 a 17 anos); BNCC (Matemática, Computação e o tema contemporâneo de educação financeira); regulamento da OLITEF 2027 consultado; aulas de fundação do Realizador.'
NUMEROS = {1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis'}
TITULO_FV = '\n## Faça você nas aulas\n'
REALIZADOR = json.loads((RAIZ / 'docs/aulas-interativas/realizador/educacao-financeira/roteiros/curso.json').read_text(encoding='utf-8'))

# BNCC de referência: o que a turma faz, na etapa citada, quando a ideia chega à sala. A formação não avalia a BNCC
# do professor; para ele, a BNCC é a referência do que a turma aprende (Guia, parte comum).
BNCC_SALA = {
    1: 'EF01MA19 e EF02MA20 (moedas e cédulas, 1º e 2º ano); EF03MA24 (comparar valores em compra e troca, 3º ano); EM13MAT203, em parte (extrato e fatura inventados)',
    2: 'EF04MA25 (compra e venda com consumo consciente, 4º ano); EM13MAT203 (planilha de orçamento, Ensino Médio)',
    3: 'EF03MA24, em parte (meta com valores monetários, 3º ano); EF06MA03 (cálculos com estratégias variadas, 6º ano); EM13MAT203 (planilha para decidir)',
    4: 'EF05MA06 (dez por cento, um quarto e metade, 5º ano); EF07MA02 (acréscimos e descontos simples, 7º ano); EF09MA05 (percentuais sucessivos, 9º ano)',
    5: 'EF07MA02 (acréscimo simples, 7º ano); EM13MAT303 (juros simples e compostos em planilha ou gráfico, Ensino Médio)',
    6: 'EF04MA25 (compra e venda e consumo consciente, 4º ano); EM13MAT104 (inflação como taxa, Ensino Médio); EM13MAT203, em parte (total de uma compra parcelada)',
    7: 'EM13MAT104 (taxas e índices, Ensino Médio); no 5º ano, fato e opinião na notícia, da Língua Portuguesa (Guia do Construtor)',
    8: 'EF03MA24, em parte (guardar com finalidade, com fichas, 3º ano); EM13MAT203, em parte (prazo e disponibilidade, Ensino Médio)',
    9: 'EF05MA06 (porcentagem como parte de um inteiro, 5º ano); EF09MA05, em parte (taxas percentuais, 9º ano)',
    10: 'EF02MA20, em parte (registro de quantias guardadas, 2º e 3º ano); EM13MAT203, em parte (calendários de títulos com valores inventados)',
    11: 'EF01CO07 (uso seguro e proteção de dados, Computação, 1º ano); EM13MAT203, em parte (documentos inventados de produtos)',
    12: 'EF05MA13 (partilha em partes desiguais, 5º ano); EM13MAT203, em parte (bolsa, índice e fundos, Ensino Médio)',
    13: 'EM13MAT104 e EM13MAT303 (poder de compra e valores em datas diferentes, Ensino Médio); na Educação Infantil e nos anos iniciais, escolha com razão (Guia de Perfis)',
    14: 'EI03CO10 e EF01CO07 (tecnologia segura, Computação, Educação Infantil e 1º ano); EM13MAT303, em parte (conferir uma taxa por período reconstruindo o saldo)',
}
# Macrotema da OLITEF 2027 (regulamento consultado) a que a ideia da aula pertence. A prova começa no 3º ano: na
# Educação Infantil e no 1º e 2º ano, o trabalho é preparação de base.
OLITEF_SALA = {n: 'educação financeira básica' for n in range(1, 15)}
OLITEF_SALA.update({9: 'renda fixa', 10: 'renda fixa', 11: 'renda fixa', 12: 'renda variável', 13: 'renda fixa e renda variável (ganho real e valor no tempo)'})
BNCC_MODULO = {
    (15, 1): 'educação financeira como tema contemporâneo e as habilidades de Matemática citadas, do 1º ano ao Ensino Médio, como referência de planejamento',
    (16, 2): 'as faixas do Guia de Perfis e as habilidades de cada uma, como referência de adaptação',
    (17, 1): 'EM13MAT303 e EM13MAT104, como referência do que a turma do Ensino Médio faz',
    (19, 2): 'não se aplica; a olimpíada segue o regulamento da OLITEF 2027 consultado',
}
BNCC_PADRAO = 'não se aplica ao papel do professor; as etapas citadas seguem o Guia de Perfis'


def frases(texto):
    return re.split(r'(?<=[.?!])\s+', texto)


def parte(chave, topico, macro, dados, linhas, extra=None):
    paragrafos = [t for _, t in dados['falas']]
    script = '\n\n'.join(paragrafos)
    for l in linhas:
        assert l['ancora'] in script, (chave, l['ancora'])
    p = dict(key=chave, topic=topico, title=dados['titulo'], objective=dados['objetivo'], macro=macro,
             voiceTags=[tag for tag, _ in dados['falas']], script=script,
             audioScript='\n\n'.join(f'{tag} {t}' for tag, t in dados['falas']),
             screenDirection=na_tela(linhas), optionalActivity=None, source=FONTE,
             takeaway=dados['takeaway'], resolvedExample=dados['exemplo'])
    return dict(extra or {}, **p)


def na_tela(linhas):
    """O Na tela sai das mesmas linhas de cena do storyboard."""
    saida = []
    for l in linhas:
        imagem = re.sub(r'\*\*Pausa de (\d+) s\.\*\*', lambda m: f'Pausa de {NUMEROS[int(m[1])]} segundos.', l['imagem']).strip()
        saida.append(f'No "{l["ancora"]}", {imagem[0].lower() + imagem[1:]}')
    return ' '.join(saida)


def intervencoes(chave, script, linhas):
    """Índice de edição das falas da Debinha e do Dedé (DIRETRIZES-VOZ-ELEVENLABS.md, Contrato das substituições)."""
    todas = frases(script.replace('\n\n', ' '))
    saida = []
    for i, l in enumerate([l for l in linhas if l['voz']], 1):
        j = todas.index(l['ancora'])
        saida.append(dict(id=f'K{i:02d}', clipe=chave, personagem='Debinha' if l['voz'].startswith('debinha') else 'Dedé',
                          falaPrincipal=l['ancora'], falaPersonagem=l['ancora'], ancoraAntes=todas[j - 1] if j else '',
                          ancoraDepois=todas[j + 1] if j + 1 < len(todas) else '', ocorrencia=1,
                          tags=[(l['tom'] or ('[curious]' if l['ancora'].endswith('?') else '[pleased, lively voice]'))]))
    return saida


def roteiro_md(titulo, partes, abertura):
    md = ['# ' + titulo, '', abertura, '']
    for i, p in enumerate(partes, 1):
        md += ['## Parte ' + str(i) + '. ' + p['title'], '', '**Objetivo:** ' + p['objective'], '', '**Clipe:** `' + p['key'] + '`', '',
               '**Na tela:** ' + p['screenDirection'], '', '**Fala para ElevenLabs:**', '', '```text', p['audioScript'], '```', '']
    return '\n'.join(md)


def gravar(caminho, texto):
    caminho.write_bytes(texto.encode('utf-8'))


def gravar_roteiro(chave_aula, titulo, partes, abertura, linhas_por_parte):
    base = roteiro_md(titulo, partes, abertura)
    caminho = ROTEIROS / f'{chave_aula}.roteiro.md'
    resto = ''
    if caminho.exists() and TITULO_FV in caminho.read_text(encoding='utf-8'):
        resto = TITULO_FV + caminho.read_text(encoding='utf-8').split(TITULO_FV, 1)[1]
    gravar(caminho, base.rstrip('\n') + ('\n' + resto if resto else '\n'))
    gravar(ROTEIROS / f'{chave_aula}.elevenlabs.txt', '\n\n[long pause]\n\n'.join(p['audioScript'] for p in partes))
    clips = [dict(clipKey=p['key'], interventions=intervencoes(p['key'], p['script'], linhas_por_parte[i])) for i, p in enumerate(partes)]
    personagens = sorted({x['personagem'] for c in clips for x in c['interventions']})
    gravar(ROTEIROS / f'{chave_aula}.edicao.json', json.dumps(dict(lessonKey=chave_aula, clips=clips, characters=personagens,
                                                                   state='texto-sem-audio-gerado'), ensure_ascii=False, indent=2) + '\n')
    atualizar_html(chave_aula, titulo, base)


def atualizar_html(chave_aula, titulo, base):
    """Troca o conteúdo do .roteiro.html que o workflow olitef-review monta (moldura, fontes e navegação ficam).

    Só existe para as aulas 15 a 20; o workflow refaz o arquivo inteiro a partir do roteiro.md na próxima rodada."""
    caminho = ROTEIROS / f'{chave_aula}.roteiro.html'
    if not caminho.exists():
        return
    try:
        import markdown
    except ImportError:
        print(f'Sem a biblioteca markdown: {caminho.name} fica para o workflow olitef-review.')
        return
    import html as h
    pagina = caminho.read_text(encoding='utf-8')
    inicio = pagina.index('<article class="panel prose">') + len('<article class="panel prose">')
    fim = pagina.index('</article>', inicio)
    antigo = re.search(r'<h1>(.*?)</h1>', pagina[inicio:fim], flags=re.S)[1]
    corpo = markdown.markdown(base, extensions=['fenced_code', 'tables'])
    pagina = pagina[:inicio] + corpo + pagina[fim:]
    pagina = pagina.replace(f'<title>{antigo} • Sistema Zero</title>', f'<title>{h.escape(titulo)} • Sistema Zero</title>')
    pagina = pagina.replace(f'</a> / {antigo}</nav>', f'</a> / {h.escape(titulo)}</nav>')
    gravar(caminho, pagina)


curso_path = ROTEIROS / 'curso.json'
curso = json.loads(curso_path.read_text(encoding='utf-8'))
curso['presenterAvatar'] = 'Júlio'

# Clipes Na sala, terceiro vídeo das aulas 1 a 14.
sala = []
for n, dados in falas.SALA.items():
    c = cena.SALA[n]
    p = parte(f'{CHAVE}-sala-a{n:02d}', f'realizador-educadores-sala-{n}', 'Ensino em sala', dados, c['linhas'],
              dict(foundationLesson=n))
    sala.append(p)
    titulo = f'Aula {n} · Na sala · {REALIZADOR["lessons"][n - 1]["title"]}'
    gravar_roteiro(f'{CHAVE}-sala-a{n:02d}', titulo, [p],
                   'Fonte de produção. Terceiro vídeo da aula, conduzido pelo Júlio, depois dos dois clipes do Realizador; a seção Faça você vem em seguida.',
                   [c['linhas']])
assert [p['foundationLesson'] for p in sala] == list(range(1, 15))
curso['foundationModule']['homeParts'] = sala

# Aulas 15 a 20.
assert len(curso['lessons']) == len(falas.MODULO) == 6
for i, (licao, modulo) in enumerate(zip(curso['lessons'], falas.MODULO, strict=True), 1):
    n = 14 + i
    partes = []
    for j, dados in enumerate(modulo['partes'], 1):
        partes.append(parte(f'{licao["key"]}-p{j:02d}', f'realizador-educadores-{(i - 1) * 2 + j}', 'Formação do papel adulto',
                            dados, cena.MODULO[(n, j)]['linhas']))
    licao['title'] = modulo['titulo']
    licao['parts'] = partes
    gravar_roteiro(licao['key'], licao['title'], partes, 'Fonte de produção. A aula combina videoaulas e prática no player.',
                   [cena.MODULO[(n, j)]['linhas'] for j in (1, 2)])
gravar(curso_path, json.dumps(curso, ensure_ascii=False, indent=2) + '\n')

# Orientações de produção (copiadas de ida e volta pelo construir.py).
guia = ['# Produção • Educadores', '', 'Curso em vídeo: Educação financeira para educadores. Os clipes próprios são conduzidos pelo Júlio, em flat 2D; storyboards, cenas e vozes em [producao-flat2d](../producao-flat2d/README.md).', '',
        'Módulo 1, obrigatório: as 14 aulas de fundamentos do Realizador, com os mesmos dois vídeos (Helena) e o mesmo caso do Faça você, e um terceiro vídeo próprio em cada aula, Na sala, que leva a ideia para a turma, do tamanho de cada etapa, com o erro comum, a mediação e a evidência.', '',
        'Módulo 2: seis aulas próprias do papel de quem ensina, com dois vídeos cada.', '',
        'Apostila: consulta opcional. Falas e direções a seguir são material da equipe, sem aulas obrigatórias em texto.', '']
for n in range(1, 15):
    guia.append(f'- Aula {n:02d}, Na sala: [{falas.SALA[n]["titulo"]}]({CHAVE}-sala-a{n:02d}.roteiro.md).')
guia.append('')
for i, licao in enumerate(curso['lessons'], 15):
    guia.append(f'- Aula {i:02d}: [{licao["title"]}]({licao["key"]}.roteiro.md).')
guia += ['', 'Prática do papel: os casos de ensino em atividades-de-formacao.json. O professor não resolve a biblioteca do estudante no lugar dele.', 'Gravação, áudio, ensaio e publicação ainda não realizados.', '']
gravar(ROTEIROS / 'README-producao.md', '\n'.join(guia))


# Storyboards, cenas.json e lotes de voz.
def lotes(clipes):
    """{arquivo: texto}: um lote por personagem e por versão do acervo, na ordem dos clipes."""
    quem = list(dict.fromkeys(q for c in clipes for q, _ in falas_do_elenco(c['eventos']) if q != 'zappy'))
    return {f'{q}-videos.elevenlabs.txt': lote_de_voz(clipes, q) for q in quem}


def duracao(script, linhas):
    return round(len(script.split()) / 2.3 + sum(l['pausa'] or 0 for l in linhas))


def linha_da_voz(eventos):
    """A linha "Voz da Debinha" ou "Voz do Dedé" do storyboard; quem grava o clipe inteiro é o Júlio."""
    return ['', *[f'**Voz {DE_QUEM[quem]}:** “{f}” O Júlio grava o clipe inteiro, com esta frase; na montagem, a voz {"dela" if quem.startswith("debinha") else "dele"} entra no lugar.'
                  for quem, f in falas_do_elenco(eventos)]] if falas_do_elenco(eventos) else []


def secao(p, c, n):
    linhas = c['linhas']
    seg = duracao(p['script'], linhas)
    pausas = [l['pausa'] for l in linhas if l['pausa']]
    md = [f'## Clipe {p["key"]} · {p["title"]}',
          f'Duração estimada: {seg} s (pela fala, com {sum(pausas)} s de pausa) · Elenco: ' + ', '.join(cena.NOMES[e] for e in c['elenco']) + f' · Cenário: {cena.CENARIOS[c["cenario"]]}', '',
          f'**Objetivo observável:** {p["objective"]}', '',
          '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
          '| --- | --- | --- | --- | --- | --- | --- |']
    for i, l in enumerate(linhas, 1):
        md.append(f'| {i} | “{l["ancora"]}” | {l["plano"]} | {l["imagem"]} | {l["atuacao"]} | {l["fica"]} | {l["funcao"]} |')
    md += linha_da_voz([dict(alvo=l['voz'], pose='falando', ancora=l['ancora']) for l in linhas if l['voz']])
    md += ['', f'**Pausa de participação:** {len(pausas)}, com {sum(pausas)} s. A imagem fica parada, o Júlio fica em escuta com a boca em repouso, ninguém se mexe e nada se revela antes do fim.',
           '', f'**Último quadro:** {c["termina"]}', '',
           '**Acervo usado:** elenco ' + ', '.join('`' + e + '`' for e in c['elenco']) + f'; cenário `{c["cenario"]}`; objetos ' + ', '.join('`' + o + '`' for o in c['objetos']) + '. O que ainda falta desenhar está no [README](README.md).', '']
    planos, eventos, ultimo = [], [], None
    for l in linhas:
        if (l['plano'], l['plano_alvo']) != ultimo:
            pl = dict(ancora=l['ancora'], plano=l['plano'])
            if l['plano_alvo']:
                pl['alvo'] = l['plano_alvo']
            planos.append(pl)
            ultimo = (l['plano'], l['plano_alvo'])
        if l['voz']:
            eventos.append(dict(ancora=l['ancora'], alvo=l['voz'], pose='falando', **({'tom': l['tom']} if l.get('tom') else {})))
        elif l['alvo'] != NARRADOR:
            eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
        if l['pose']:
            e = dict(ancora=l['ancora'], alvo=NARRADOR, pose=l['pose'])
            if l['pausa']:
                e['pausaS'] = l['pausa']
            eventos.append(e)
        elif l['pausa']:
            raise ValueError('pausa sem pose: ' + p['key'])
        if not l['voz'] and l['alvo'] == NARRADOR and not l['pose']:
            raise ValueError('linha sem evento: ' + p['key'] + ' / ' + l['ancora'])
    clipe = dict(clipe=p['key'], aula=n, duracaoEstimadaS=seg, conduz=NARRADOR, elenco=c['elenco'], cenario=c['cenario'], objetos=c['objetos'],
                 planos=planos, eventos=eventos, terminaEm=c['termina'])
    return md, clipe


CABECALHO = ['A fala vem de `falas.py` (levada a `roteiros/curso.json` pelo `gerar.py`) e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Quem conduz e grava o clipe inteiro é o Júlio. Texto na cena só em números, rótulos curtos e cartões (no mínimo 56 px, até seis palavras); a fala explica. Nenhum dado de estudante ou de família aparece: tudo é inventado e leva selo de exemplo.', '']
cenas = dict(curso=CHAVE, versao=1, clipes=[])
for n in range(1, 21):
    if n <= 14:
        p = next(x for x in sala if x['foundationLesson'] == n)
        rl = REALIZADOR['lessons'][n - 1]
        md = [f'# Aula {n} · {rl["title"]}', '',
              f'**Clipes 1 e 2:** os do Realizador, com a Helena, sem mudança ({", ".join("`" + x["key"] + "`" for x in rl["parts"])}); storyboard em [realizador/aula-{n:02d}](../../../realizador/educacao-financeira/producao-flat2d/aula-{n:02d}.storyboard.md). O Faça você desta aula resolve os dois casos que esses clipes deixam em aberto.', '',
              f'**Clipe 3, próprio deste curso:** Na sala, com o Júlio. **BNCC de referência (o que a turma faz):** {BNCC_SALA[n]}. **OLITEF:** macrotema {OLITEF_SALA[n]}; preparação de base antes do 3º ano.', '', *CABECALHO]
        sec, cl = secao(p, cena.SALA[n], n)
        md += sec
        cenas['clipes'].append(cl)
    else:
        licao = curso['lessons'][n - 15]
        md = [f'# Aula {n} · {licao["title"]}', '',
              '**BNCC:** ' + BNCC_MODULO.get((n, 1), BNCC_MODULO.get((n, 2), BNCC_PADRAO)) + '. **Faça você:** dois casos de ensino, em `praticas-adultos/educadores.txt`, que os vídeos não resolvem.', '', *CABECALHO]
        for j, p in enumerate(licao['parts'], 1):
            sec, cl = secao(p, cena.MODULO[(n, j)], n)
            md += sec
            cenas['clipes'].append(cl)
    gravar(AQUI / f'aula-{n:02d}.storyboard.md', '\n'.join(md))
gravar(AQUI / 'cenas.json', json.dumps(cenas, ensure_ascii=False, indent=2) + '\n')
(CURSO / 'vozes').mkdir(exist_ok=True)
for arquivo, texto in lotes(cenas['clipes']).items():
    gravar(CURSO / 'vozes' / arquivo, texto)

biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if not biome.exists():
    biome = RAIZ / 'node_modules/.bin/biome'
if biome.exists():
    jsons = [(AQUI / 'cenas.json'), curso_path, *ROTEIROS.glob('*.edicao.json')]
    subprocess.run([str(biome), 'format', '--write', *[j.relative_to(RAIZ).as_posix() for j in jsons]], cwd=RAIZ, check=True,
                   capture_output=True, shell=sys.platform == 'win32')
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
vozes = sum(any(e.get('pose') == 'falando' for e in c['eventos']) for c in cenas['clipes'])
print(f"{len(cenas['clipes'])} clipes próprios; duração total estimada {total} s; de {min(c['duracaoEstimadaS'] for c in cenas['clipes'])} a {max(c['duracaoEstimadaS'] for c in cenas['clipes'])} s por clipe; Debinha ou Dedé falam em {vozes}.")
