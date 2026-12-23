"""Vídeos do curso de Matemática do Construtor (9 e 10 anos), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do Dedé ou da Debinha, cada
um com a própria voz. O gerador (`gerar_conteudo.py --faixa construtor`) monta a fala e o
Na tela; o `construtor/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards, o
`cenas.json` e o README do acervo; o `checar.py` desta pasta confere a fonte contra o jogo antes de gerar.

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_CONSTRUTOR` do core):
- Aulas 1 a 15: clipe 1 (`ideia`) com a ideia do momento 1 noutra situação, resolvida passo a passo; clipe 2
  (`ideia-1`) com a ideia do momento 2, duas estratégias comparadas e, no fim, o plano do jogo e o caso do
  momento 1 no visual do jogo, parado na pergunta; o Faça você; o clipe 3 (`conferir`), em que o Dedé ou a
  Debinha cometem o engano comum da aula, quem assiste descobre e explica por quê.
- Aulas 16 a 25: clipe 1 (`ideia`) e clipe 2 (`aplicar`) como acima, e o Faça você fecha a aula.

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


def F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', alvo='cena', pausa=None, transicao=None, ancora=None):
    """Um trecho da fala com a sua linha da folha. `atuacao`: 'h:pose/expressao d:pose b:pose' (vazio = só a voz).
    `pausa`: segundos da vez de quem assiste (põe [short pause] depois do trecho). `ancora`: o trecho literal em
    que o evento começa (padrão: a primeira frase do texto)."""
    return dict(tag=tag, texto=texto, linha=dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, parado=parado,
                                                funcao=funcao, mecanismo=mecanismo, alvo=alvo, pausaS=pausa, transicao=transicao))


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
            linha['ancora'] = linha['ancora'] or primeira_frase(s['texto'])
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


# ── Acervo comum: figurinos e cenários já usados no Explorador (mesmos nomes, desenhados uma vez para as duas
# faixas) e os do Construtor. Cada módulo pode acrescentar os seus em FIGURINOS e CENARIOS; o README do acervo
# sai daqui. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
FIGURINOS = {
    'helena-aula': ('Helena', 'Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo', 'existe'),
    'dede-casa': ('Dedé', 'Camiseta azul-marinho com a estrela amarela, bermuda cáqui de bolsos, meia branca e tênis vermelho', 'existe a camiseta; **falta** a bermuda (a mesma do Explorador)'),
    'dede-escola': ('Dedé', 'Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo no peito, bermuda azul-marinho, tênis vermelho e mochila nas costas', '**falta**'),
    'dede-futebol': ('Dedé', 'Camisa de time azul-marinho com o número 10 amarelo nas costas, calção branco, meião vermelho e chuteira preta', '**falta**'),
    'dede-cozinha': ('Dedé', 'Camiseta da estrela com avental azul-marinho de bolso grande, mangas dobradas, calça escura e tênis vermelho', '**falta**'),
    'dede-passeio': ('Dedé', 'Camiseta da estrela, boné azul-marinho, mochila pequena de passeio com garrafinha, bermuda cáqui e tênis vermelho', '**falta**'),
    'debinha-casa': ('Debinha', 'Vestido rosa de gola clara, legging azul-marinho e sapatilha rosa', 'existe (figurino padrão)'),
    'debinha-jardineira': ('Debinha', 'Jardineira jeans clara sobre camiseta rosa listrada, tênis rosa', '**falta** (a mesma do Explorador)'),
    'debinha-escola': ('Debinha', 'Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo, saia-calça azul-marinho, meia branca, tênis rosa e mochila rosa', '**falta**'),
    'debinha-ciclista': ('Debinha', 'Capacete rosa, camiseta rosa de manga comprida, bermuda azul-marinho, luvinhas sem dedos e tênis rosa', '**falta**'),
    'debinha-cozinha': ('Debinha', 'Vestido rosa com avental rosa-claro de bolinhas e o cabelo preso por uma tiara', '**falta**'),
    'debinha-pijama': ('Debinha', 'Pijama rosa de bolinhas, pantufa rosa', '**falta** (o mesmo do Explorador)'),
}

CENARIOS = {
    'sala-mesa': 'Mesa da sala de frente, com a vista de cima da mesa para cartas, papéis e peças (a mesma do Explorador)',
    'sala-tapete': 'O tapete da sala da Faísca e do Explorador, com um relógio de ponteiros na parede',
    'mesa-da-cozinha': 'A cozinha da Faísca, com a vista de cima da mesa para barras, frutas e travessas',
    'quarto-do-dede': 'Cama, prateleira com caixas de brinquedo e uma escrivaninha pequena (o mesmo do Explorador)',
    'quarto-da-debinha': 'Cama, calendário de parede, escrivaninha e estante (o mesmo do Explorador)',
    'sala-de-aula': 'Sala de aula clara de frente: quadro branco, carteiras duplas, mural de cortiça e janela; a vista de cima de uma carteira',
    'quadra-da-escola': 'Quadra coberta da escola com o placar eletrônico na parede, a trave e a arquibancada de três degraus',
    'praca': 'Bancos, árvore e escorregador, com a vista de cima da praça (a mesma do Explorador)',
    'feira': 'Banca de feira com toldo, balança de dois pratos e caixas de fruta (a mesma do Explorador)',
    'palco-do-jogo': 'O fundo claro do Faça você com o caso do momento 1 de cada aula (tabela "O palco do jogo")',
}

from .m1 import AULAS as _M1, CENARIOS as _C1, FIGURINOS as _F1  # noqa: E402
from .m2 import AULAS as _M2, CENARIOS as _C2, FIGURINOS as _F2  # noqa: E402
from .m3 import AULAS as _M3, CENARIOS as _C3, FIGURINOS as _F3  # noqa: E402
from .m4 import AULAS as _M4, CENARIOS as _C4, FIGURINOS as _F4  # noqa: E402
from .m5 import AULAS as _M5, CENARIOS as _C5, FIGURINOS as _F5  # noqa: E402

for _f in (_F1, _F2, _F3, _F4, _F5):
    FIGURINOS.update(_f)
for _c in (_C1, _C2, _C3, _C4, _C5):
    CENARIOS.update(_c)

# {número da aula: dict(objetivo, clipes=[clipe, ...])}
CONSTRUTOR_VIDEO = {**_M1, **_M2, **_M3, **_M4, **_M5}


# As chaves de seção dos clipes, pela aula: 1 a 15 têm o engano comum depois do Faça você.
def chaves(numero):
    return ['ideia', 'ideia-1', 'conferir'] if numero <= 15 else ['ideia', 'aplicar']


# Os clipes que saíram na revisão de 22/12/2026 (exemplos resolvidos repetidos): aposentados pelo
# `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo certo.
def aposentados(numero):
    return [f'video-{numero}-ideia-{k}' for k in range(2, 6)] if numero <= 15 else []
