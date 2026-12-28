"""Gera a produção em flat 2D e a fala dos clipes próprios do curso Educação financeira em família.

Uso, na raiz do repositório:
    python docs/aulas-interativas/pais/educacao-financeira/producao-flat2d/gerar.py
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py

Fontes: falas.py (a fala, as direções de voz, o objetivo, o exemplo e a ideia de cada clipe) e cenas_dados.py (a
cena). Saídas:
- roteiros/curso.json: as aulas 15 a 20 (módulo próprio) e, em foundationModule.homeParts, o clipe Em casa de cada
  aula de fundação (o terceiro vídeo das aulas 1 a 14, depois dos dois do Realizador); a apresentadora é a Helena;
- roteiros/*.roteiro.md, *.elevenlabs.txt e *.edicao.json das aulas 15 a 20 e dos catorze clipes Em casa (o
  Faça você que o praticas-adultos/gerar.ts acrescenta no fim do roteiro das aulas 15 a 20 é preservado);
- roteiros/README-producao.md;
- producao-flat2d/aula-NN.storyboard.md (1 a 20), cenas.json e vozes/debinha-videos e dede-videos.elevenlabs.txt.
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
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

CHAVE = 'olitef-realizador-responsaveis'
FONTE = 'Guia de Perfis Pedagógicos (comum e faixas de 5 a 17 anos); BNCC como referência do que o filho faz em cada idade; regulamento da OLITEF 2027; aulas de fundação do Realizador.'
NUMEROS = {1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis'}
TITULO_FV = '\n## Faça você nas aulas\n'
REALIZADOR = json.loads((RAIZ / 'docs/aulas-interativas/realizador/educacao-financeira/roteiros/curso.json').read_text(encoding='utf-8'))

# BNCC de referência: o que o filho faz, na idade citada, quando a família leva a ideia para casa. O curso dos pais
# não avalia a BNCC do adulto; para ele, a BNCC é referência de retomada (Guia, parte comum).
BNCC_CASA = {
    1: 'EF01MA19 e EF02MA20 (moedas e cédulas, 6 a 8 anos); EM13MAT203, em parte (extrato e fatura, adolescentes)',
    2: 'EF03MA24 (comparar valores em compra e troca, 8 anos); EF04MA25 (consumo consciente, 9 e 10 anos)',
    3: 'EF03MA24 (8 anos); EF06MA03 (quanto falta e em quantas semanas, 11 e 12 anos); EM13MAT203, em parte',
    4: 'EF05MA06 (dez por cento, um quarto e metade, 9 e 10 anos); EF07MA02 (descontos, 12 anos); EF09MA05 (percentuais sucessivos, 14 anos)',
    5: 'EF07MA02 (acréscimos, 12 anos); EM13MAT303 (juros simples e compostos, 15 a 17 anos)',
    6: 'EF04MA25 (9 e 10 anos); EM13MAT104 (inflação, 15 a 17 anos)',
    7: 'EM13MAT104 (taxas e índices, 15 a 17 anos); para 9 e 10 anos, notícia e opinião, do Guia do Construtor',
    8: 'EF03MA24 (8 anos); EM13MAT203, em parte (prazo e risco, adolescentes)',
    9: 'EF05MA06 (porcentagem como parte, 9 e 10 anos); EF07MA02 (12 anos)',
    10: 'EF02MA20 (7 e 8 anos); EM13MAT203, em parte (adolescentes)',
    11: 'EF01CO07 (uso seguro e dados, 6 anos); EM13MAT203, em parte (adolescentes)',
    12: 'EF05MA13 (partilha em partes desiguais, 10 anos); EM13MAT203, em parte (ações, adolescentes)',
    13: 'EF04MA25 (9 e 10 anos); EM13MAT104 e EM13MAT303 (poder de compra e juros, 15 a 17 anos)',
    14: 'EI03CO10 e EF01CO07 (tecnologia segura, 5 e 6 anos); a mesma regra, com o porquê, até os 17',
}
BNCC_MODULO = {
    (15, 2): 'EF01MA19, EF02MA20, EF05MA06, EF07MA02 e EM13MAT303, uma por faixa, como a fala percorre as idades',
}
BNCC_PADRAO = 'não se aplica ao papel adulto; as idades citadas seguem o Guia de Perfis'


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


def gravar_roteiro(chave_aula, titulo, partes, abertura, linhas_por_parte, elenco):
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
curso['presenterAvatar'] = 'Helena'

# Clipes Em casa, terceiro vídeo das aulas 1 a 14.
casa = []
for n, dados in falas.CASA.items():
    c = cena.CASA[n]
    p = parte(f'{CHAVE}-casa-a{n:02d}', f'realizador-responsaveis-casa-{n}', 'Acompanhamento em família', dados, c['linhas'],
              dict(foundationLesson=n))
    casa.append(p)
    titulo = f'Aula {n} · Em casa · {REALIZADOR["lessons"][n - 1]["title"]}'
    gravar_roteiro(f'{CHAVE}-casa-a{n:02d}', titulo, [p],
                   'Fonte de produção. Terceiro vídeo da aula, depois dos dois clipes do Realizador; a seção Faça você vem em seguida.',
                   [c['linhas']], c['elenco'])
assert [p['foundationLesson'] for p in casa] == list(range(1, 15))
curso['foundationModule']['homeParts'] = casa

# Aulas 15 a 20.
assert len(curso['lessons']) == len(falas.MODULO) == 6
for i, (licao, modulo) in enumerate(zip(curso['lessons'], falas.MODULO, strict=True), 1):
    n = 14 + i
    partes = []
    for j, dados in enumerate(modulo['partes'], 1):
        partes.append(parte(f'{licao["key"]}-p{j:02d}', f'realizador-responsaveis-{(i - 1) * 2 + j}', 'Formação do papel adulto',
                            dados, cena.MODULO[(n, j)]['linhas']))
    licao['title'] = modulo['titulo']
    licao['parts'] = partes
    gravar_roteiro(licao['key'], licao['title'], partes, 'Fonte de produção. A aula combina videoaulas e prática no player.',
                   [cena.MODULO[(n, j)]['linhas'] for j in (1, 2)],
                   sorted({e for j in (1, 2) for e in cena.MODULO[(n, j)]['elenco']}))
gravar(curso_path, json.dumps(curso, ensure_ascii=False, indent=2) + '\n')

# Orientações de produção (copiadas de ida e volta pelo construir.py).
guia = ['# Produção • Pais e responsáveis', '', 'Curso em vídeo: Educação financeira em família. Apresentação: Helena, em flat 2D; storyboards, cenas e vozes em [producao-flat2d](../producao-flat2d/README.md).', '',
        'Módulo 1, obrigatório: as 14 aulas de fundamentos do Realizador, com os mesmos dois vídeos e o mesmo caso do Faça você, e um terceiro vídeo próprio em cada aula, Em casa, que leva a ideia para a família do tamanho de cada idade.', '',
        'Módulo 2: seis aulas próprias do papel de quem cuida, com dois vídeos cada.', '',
        'Apostila: consulta opcional. Falas e direções a seguir são material da equipe, sem aulas obrigatórias em texto.', '']
for n in range(1, 15):
    guia.append(f'- Aula {n:02d}, Em casa: [{falas.CASA[n]["titulo"]}]({CHAVE}-casa-a{n:02d}.roteiro.md).')
guia.append('')
for i, licao in enumerate(curso['lessons'], 15):
    guia.append(f'- Aula {i:02d}: [{licao["title"]}]({licao["key"]}.roteiro.md).')
guia += ['', 'Prática do papel: os casos de acompanhamento em atividades-de-formacao.json. A família não resolve a biblioteca da criança no lugar dela.', 'Gravação, áudio, ensaio e publicação ainda não realizados.', '']
gravar(ROTEIROS / 'README-producao.md', '\n'.join(guia))


# Storyboards, cenas.json e lotes de voz.
def duracao(script, linhas):
    return round(len(script.split()) / 2.3 + sum(l['pausa'] or 0 for l in linhas))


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
    md += ['', f'**Pausa de participação:** {len(pausas)}, com {sum(pausas)} s. A imagem fica parada, a Helena fica em escuta com a boca em repouso, ninguém se mexe e nada se revela antes do fim.',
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
        elif l['alvo'] != 'helena':
            eventos.append(dict(ancora=l['ancora'], alvo=l['alvo'], mecanismo=l['mecanismo'], detalhe=l['imagem'].replace('**', '')))
        if l['pose']:
            e = dict(ancora=l['ancora'], alvo='helena', pose=l['pose'])
            if l['pausa']:
                e['pausaS'] = l['pausa']
            eventos.append(e)
        elif l['pausa']:
            raise ValueError('pausa sem pose: ' + p['key'])
    clipe = dict(clipe=p['key'], aula=n, duracaoEstimadaS=seg, elenco=c['elenco'], cenario=c['cenario'], objetos=c['objetos'],
                 planos=planos, eventos=eventos, terminaEm=c['termina'])
    return md, clipe


CABECALHO = ['A fala vem de `falas.py` (levada a `roteiros/curso.json` pelo `gerar.py`) e não é reescrita aqui. Cada âncora é um trecho exato da fala; o tempo vem do áudio gerado. Texto na cena só em números, rótulos curtos e cartões (no mínimo 56 px, até seis palavras); a fala explica. Nenhum número, extrato ou conta da casa de verdade aparece: tudo é inventado e leva selo de exemplo.', '']
cenas = dict(curso=CHAVE, versao=1, clipes=[])
for n in range(1, 21):
    if n <= 14:
        p = next(x for x in casa if x['foundationLesson'] == n)
        rl = REALIZADOR['lessons'][n - 1]
        md = [f'# Aula {n} · {rl["title"]}', '',
              *(['Na primeira fala da Helena no trecho exclusivo dos pais, depois dos dois vídeos compartilhados, mostrar a [identificação em duas linhas](../../../../../art/aulas/estudio/identificacao-pais-helena.svg) por cinco segundos. Na primeira linha, “Helena Oliveira”. Na segunda, “Educadora e engenheira de software”. Deixar a faixa das legendas livre e manter a fala original.', ''] if n == 1 else []),
              f'**Clipes 1 e 2:** os do Realizador, sem mudança ({", ".join("`" + x["key"] + "`" for x in rl["parts"])}); storyboard em [realizador/aula-{n:02d}](../../../realizador/educacao-financeira/producao-flat2d/aula-{n:02d}.storyboard.md). O Faça você desta aula resolve os dois casos que esses clipes deixam em aberto.', '',
              f'**Clipe 3, próprio deste curso:** Em casa. **BNCC de referência (o que o filho faz):** {BNCC_CASA[n]}.', '', *CABECALHO]
        sec, cl = secao(p, cena.CASA[n], n)
        md += sec
        cenas['clipes'].append(cl)
    else:
        licao = curso['lessons'][n - 15]
        md = [f'# Aula {n} · {licao["title"]}', '',
              '**BNCC:** ' + BNCC_MODULO.get((n, 2), BNCC_MODULO.get((n, 1), BNCC_PADRAO)) + '. **Faça você:** dois casos de acompanhamento em casa, em `praticas-adultos/responsaveis.txt`, que os vídeos não resolvem.', '', *CABECALHO]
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
