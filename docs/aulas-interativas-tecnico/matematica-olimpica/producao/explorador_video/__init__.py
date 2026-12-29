"""Vídeos do curso de Matemática do Explorador (7 e 8 anos), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do Dedé ou da Debinha, cada
um com a própria voz. O gerador (`gerar_conteudo.py --faixa explorador`) monta a fala e o
Na tela; o `explorador/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards e o
`cenas.json`.

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_EXPLORADOR` do core):
- Aulas 1 a 13: clipe 1 (`ideia`) com a ideia do momento 1 noutra situação; clipe 2 (`ideia-1`) com a
  ideia do momento 2 e, no fim, o caso do momento 1 no visual do jogo, parado na pergunta; o Faça você; o
  clipe 3 (`conferir`), em que o Dedé ou a Debinha cometem o engano comum da aula e quem assiste descobre.
- Aulas 14 a 32: clipe 1 (`ideia`) e clipe 2 (`aplicar`) como acima, e o Faça você fecha a aula. A 17 e a 32 têm
  mais um clipe no meio (`ideia-1`), porque ensinam três ideias. As aulas 19 a 32 trazem o conteúdo da BNCC do 2º e do
  3º ano e da prova que faltava (24/12/2026); `pecas.py` guarda as linhas que se repetem nelas.

Helena conduz e fala. Dedé e Debinha, na versão criança do acervo, atuam na cena e, onde a cena pede, dizem
uma frase curta com a própria voz (`V`: até dez palavras, no máximo um clipe por aula). O Zappy entra só
quando a cena precisa dele (`Z`: no máximo uma fala por clipe e, em geral, uma por aula): faz a pergunta
que quem assiste faria, propõe o caso de fronteira ou tenta o engano comum, e a Helena responde pelo nome.
A Helena grava o clipe inteiro com essas frases, e a montagem troca cada uma pela tomada de quem fala
(contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`, seções Elenco e Zappy, e
`zappy_no_video.py`). Ninguém dá a resposta do vídeo nem do Faça você.
"""
import re

TAGS = {
    'w': '[upbeat, welcoming voice]',
    'e': '[engaging, energetic, conversational voice]',
    'c': '[curious]',
    'n': '[confident, clear, unhurried voice]',
    'p': '[pleased, lively voice]',
    'u': '[upbeat, encouraging voice]',
    't': '[thoughtful]',
    'r': '[reassuring, encouraging voice]',
    'i': '[interested, animated voice]',
}

# Nomes que começam a descrição de uma imagem e não perdem a maiúscula no Na tela.
NOMES = {'Dedé', 'Debinha', 'Helena', 'Zappy'}

# Pausa de participação padrão (segundos): a imagem para, a Helena fica em escuta.
PAUSA = 3

H, D, B, Zp = 'helena', 'dede-crianca', 'debinha-crianca', 'zappy'


# O tom de quem fala com a própria voz, quando não é o que a frase sugere (pergunta: [curious]; o resto: alegria):
# vai para o evento do cenas.json (`tom`, da lista da casa em `zappy_no_video.TONS`) e dá a direção da Helena
# no mesmo trecho, que ela grava para dar o tempo.
TAG_DO_TOM = {'[curious]': 'c', '[thoughtful]': 't', '[confident, clear, unhurried voice]': 'n',
              '[interested, animated voice]': 'i', '[pleased, lively voice]': 'p'}


def F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', alvo='cena', pausa=None, transicao=None, ancora=None, junto=None):
    """Um trecho da fala com a sua linha da folha. `atuacao`: 'h:pose/expressao d:pose b:pose' (vazio = só a voz).
    `pausa`: segundos da vez de quem assiste (põe [short pause] depois do trecho). `ancora`: o trecho literal em
    que o evento começa (padrão: a primeira frase do texto ou o trecho inteiro nas pausas).
    `junto`: na pausa de brincar, a pose que o Dedé e a Debinha do clipe fazem junto com quem assiste. Na pausa de
    descobrir ela não entra: ninguém mostra a resposta."""
    return dict(tag=tag, texto=texto, linha=dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, parado=parado,
                                                funcao=funcao, mecanismo=mecanismo, alvo=alvo, pausaS=pausa, transicao=transicao, junto=junto))


def Z(texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', transicao=None, tom=None):
    """A fala do Zappy, com a voz dele: uma frase inteira (até 14 palavras), que é a âncora do evento `z:falando`.
    `atuacao` é a dos outros na mesma linha (o `z:falando` entra sozinho). Nunca tem pausa: a pausa é da Helena.
    `tom`: a direção da fala quando não é alegria nem pergunta (por exemplo `[thoughtful]`, `[confident, clear, unhurried voice]`)."""
    tag = TAG_DO_TOM[tom] if tom else 'c' if texto.rstrip().endswith('?') else 'i'
    s = F(tag, texto, plano, imagem, ('z:falando ' + atuacao).strip(), parado, funcao, mecanismo=mecanismo, alvo='zappy',
          transicao=transicao, ancora=texto)
    if tom:
        s['linha']['tom'] = tom
    return s


def V(quem, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', transicao=None, tom=None):
    """A frase curta do Dedé (`quem='d'`) ou da Debinha (`quem='b'`), com a voz própria: uma frase inteira (até dez
    palavras, na versão criança), que é a âncora do evento `d:falando` ou `b:falando`. É o que a pessoa quer, sente ou
    faz, ou uma opinião que a cena vai conferir; nunca a resposta. No máximo um clipe por aula, nunca no clipe do Zappy, na abertura do
    curso nem na pausa; a Helena não repete nem conta o que foi dito. `atuacao` é a dos outros na mesma linha.
    `tom`: a direção da fala quando não é alegria nem pergunta (`[thoughtful]` na objeção ou no desânimo, `[confident, clear, unhurried voice]` no plano ou na afirmação)."""
    tag = TAG_DO_TOM[tom] if tom else 'c' if texto.rstrip().endswith('?') else 'i'
    s = F(tag, texto, plano, imagem, (f'{quem}:falando ' + atuacao).strip(), parado, funcao, mecanismo=mecanismo,
          alvo={'d': D, 'b': B}[quem], transicao=transicao, ancora=texto)
    if tom:
        s['linha']['tom'] = tom
    return s


def X(tag, texto):
    """Fala sem linha própria na folha (o convite para a ação real da plataforma)."""
    return dict(tag=tag, texto=texto, linha=None)


def C(titulo, elenco, cenario, figurino, objetos, termina, segmentos):
    return dict(titulo=titulo, elenco=elenco, cenario=cenario, figurino=figurino, objetos=objetos, terminaEm=termina, segmentos=segmentos)


def primeira_frase(texto):
    m = re.match(r'.+?[.?!](?=\s|$)', texto)
    return m.group(0) if m else texto


def montar(clipe):
    """Devolve (fala com tags, linhas da folha com âncora) de um clipe."""
    partes, linhas, anterior = [], [], None
    for s in clipe['segmentos']:
        tag = TAGS[s['tag']]
        partes.append((tag + ' ' if tag != anterior else '') + s['texto'])
        anterior = tag
        if s['linha'] is not None:
            linha = dict(s['linha'])
            # A criança precisa ouvir a instrução inteira antes de participar.
            padrao = s['texto'] if linha['pausaS'] else primeira_frase(s['texto'])
            linha['ancora'] = linha['ancora'] or padrao
            if linha['pausaS'] and not s['texto'].rstrip('.!?').endswith(linha['ancora'].rstrip('.!?')):
                raise ValueError(f"Pausa antes do final da instrução: {s['texto']}")
            if linha['ancora'] not in s['texto']:
                raise ValueError(f'âncora fora do trecho: {linha["ancora"]!r}')
            if linha['pausaS']:
                partes[-1] += ' [short pause]'
            linhas.append(linha)
    return ' '.join(partes), linhas


def na_tela(linhas):
    """O Na tela do roteiro: cada imagem presa à âncora literal da fala."""
    out = []
    for l in linhas:
        what = l['imagem'].rstrip('.')
        if what.split()[0].strip(',;:') not in NOMES:
            what = what[0].lower() + what[1:]
        if l['pausaS']:
            what = f'pausa de {l["pausaS"]} s: {what}'
        out.append((l['ancora'], what))
    return out


from .m1 import AULAS as _M1  # noqa: E402
from .m2 import AULAS as _M2  # noqa: E402
from .m3 import AULAS as _M3  # noqa: E402
from .m4 import AULAS as _M4  # noqa: E402
from .m5 import AULAS as _M5  # noqa: E402
from .m6 import AULAS as _M6  # noqa: E402

# {número da aula: dict(objetivo, clipes=[(chave da seção, clipe), ...])}
EXPLORADOR_VIDEO = {**_M1, **_M2, **_M3, **_M4, **_M5, **_M6}

# As chaves de seção dos clipes, pela aula: 1 a 13 têm o engano comum depois do Faça você.
# A 17 (horas, semana e meses, dias) e a 32 (pistas, par e ímpar, verdade) têm três ideias, uma por clipe.
def chaves(numero):
    if numero in (17, 32):
        return ['ideia', 'ideia-1', 'aplicar']
    return ['ideia', 'ideia-1', 'conferir'] if numero <= 13 else ['ideia', 'aplicar']


# Os clipes que saíram na revisão de 22/12/2026 (exemplos resolvidos repetidos): aposentados pelo
# `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo certo.
def aposentados(numero):
    return [f'video-{numero}-ideia-{k}' for k in range(2, 6)] if numero <= 13 else []
