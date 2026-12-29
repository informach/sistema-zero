"""Vídeos do curso de Matemática do Realizador (18 anos ou mais), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do André ou da Débora, cada um com a própria voz.
O gerador (`gerar_conteudo.py --faixa realizador`) monta a fala e o Na tela; o
`realizador/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards, o `cenas.json` e o README
do acervo; o `checar.py` desta pasta confere a fonte contra o jogo antes de gerar.

Linguagem "Entender para aplicar" (contrato STORYBOARD-EDISVG.md, 18 anos ou mais): situação real, dado, decisão
e aplicação, para um público adulto heterogêneo (de quem retoma os anos iniciais na EJA a quem se prepara para o
Enem, o vestibular ou um concurso). A cena parte de uma situação da vida adulta do André ou da Débora (trabalho,
estudo, casa, dinheiro, cidade); o pré-requisito é retomado com tratamento adulto quando a ideia precisa dele; a
notação entra com o significado de cada símbolo; uma justificativa curta diz por que vale e em que condição
(o domínio, a unidade, a base); dois métodos são comparados (o que a experiência já dá e o que generaliza), sem
ridicularizar nenhum; uma decisão é posta à prova no `quadro-de-decisao` (três áreas fixas: Situação, Caminhos,
Razão), como o passo do Realizador no jogo; uma solução escrita em linhas (a `solucao-em-linhas`) é conferida no
clipe 3; a câmera fica parada na leitura de números e registros; rapidez nunca é medida de capacidade.

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_REALIZADOR` do core, com a previsão antes e, depois do
acerto, a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher a
razão da escolha entre três cartões):
- Aulas 1 a 47: clipe 1 (`ideia`) com a ideia do momento 1 numa situação real, a notação com significado e uma
  justificativa curta; clipe 2 (`ideia-1`) com a ideia do momento 2, dois métodos comparados e, no fim, o plano do
  jogo e o caso do momento 1 no visual do jogo, parado na previsão; o Faça você; o clipe 3 (`conferir`, "Conferir a
  solução"), em que a solução do André ou da Débora, escrita em linhas, usa uma condição que não vale naquele caso;
  quem assiste acha a linha e a condição, e a Helena explica sem julgar.
- Aulas 48 a 68: clipe 1 (`ideia`) e clipe 2 (`aplicar`) como acima, e o Faça você fecha a aula.

Cada aula traz também `rever`: o "No vídeo:" dos dois momentos do jogo, que precisa citar frases ditas nos
clipes 1 e 2, sem a resposta. O core (`packages/core/src/activity-games/explorador/rever-do-realizador.ts`)
tem o mesmo texto, copiado pelo `rever_no_core.py`; o `checar.py` confere os dois.

Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo (`andre`, `debora`, adultos
jovens de 18 a 24 anos), atuam na cena e, só quando ajuda, dizem uma frase curta de adulto com a própria voz (`V`:
uma decisão, uma dúvida prática ou um atalho tentador, até catorze palavras, no máximo um clipe por aula, nunca no
clipe do Zappy nem na pausa). O Zappy, para 18 anos ou mais, fica nas atividades e aparece raramente no vídeo: além
da abertura do curso, só quando a cena precisa dele (no máximo uma fala por clipe e uma por aula), como contraponto
breve, com a voz dele (contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`, seção Zappy, e
`zappy_no_video.py`). Ele nunca dá resposta, nunca diz se algo está certo e nunca fica perto do resultado.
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
NOMES = {'André', 'Débora', 'Helena', 'Zappy'}

# Pausa de participação padrão (segundos): a imagem para, a Helena fica em escuta.
PAUSA = 3

H, D, B, Zp = 'helena', 'andre', 'debora', 'zappy'


# O tom de quem fala com a própria voz, quando não é o que a frase sugere (pergunta: [curious]; o resto: alegria):
# vai para o evento do cenas.json (`tom`, da lista da casa em `zappy_no_video.TONS`) e dá a direção da Helena
# no mesmo trecho, que ela grava para dar o tempo.
TAG_DO_TOM = {'[curious]': 'c', '[thoughtful]': 't', '[confident, clear, unhurried voice]': 'n',
              '[interested, animated voice]': 'i', '[pleased, lively voice]': 'p'}


def F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', alvo='cena', pausa=None, transicao=None, ancora=None):
    """Um trecho da fala com a sua linha da folha. `atuacao`: 'h:pose/expressao d:pose b:pose z:pose' (vazio = só
    a voz). `pausa`: segundos da vez de quem assiste (põe [short pause] depois do trecho). `ancora`: o trecho
    literal em que o evento começa (padrão: a primeira frase do texto)."""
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
    """A frase curta do André (`quem='d'`) ou da Débora (`quem='b'`), com a voz própria: uma frase inteira (até catorze
    palavras), que é a âncora do evento `d:falando` ou `b:falando`. É uma frase de adulto: uma decisão, uma dúvida prática ou
    um atalho tentador; nunca a resposta. No máximo um clipe por aula (e só quando ajuda), nunca no clipe do Zappy, na
    abertura do curso nem na pausa; a Helena não repete nem conta o que foi dito. `atuacao` é a dos outros na mesma linha.
    `tom`: a direção da fala quando não é alegria nem pergunta (`[thoughtful]` na dúvida ou na objeção, `[confident, clear, unhurried voice]` na decisão ou no plano)."""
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


# ── Acervo comum do Realizador. Cada módulo pode acrescentar os seus em FIGURINOS e CENARIOS; o README do acervo
# sai daqui. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
# Identidade: rosto, cabelo e óculos nunca mudam; a cor-assinatura continua (azul no André, rosa na Débora). A roupa
# muda pela função da cena, como camada do rig: adultos jovens de 18 a 24 anos, roupa de trabalho, de estudo ou de casa.
FIGURINOS = {
    'helena-aula': ('Helena', 'Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo', 'existe'),
    'andre': ('André', 'Camisa azul-marinho de manga dobrada, cinto, calça preta e tênis marinho (o figurino do acervo)', 'existe'),
    'debora': ('Débora', 'Camisa rosa de manga dobrada, cinto fino, calça azul-marinho e sapatilha creme (o figurino do acervo)', 'existe'),
    'andre-trabalho': ('André', 'Uniforme da loja de materiais de construção: camisa polo azul-marinho com o bordado da loja, calça de brim escura, botina e a trena presa no cinto', '**falta**'),
    'debora-trabalho': ('Débora', 'Roupa do escritório de contabilidade: blazer rosa-antigo sobre blusa creme, calça azul-marinho, sapatilha creme e o crachá', '**falta**'),
}

CENARIOS = {
    'mesa-de-estudo': 'A mesa de estudo de um adulto, à noite: notebook aberto, calculadora, caderno quadriculado, celular com a planilha, caneca e luminária; na parede, o quadro de decisão com três áreas fixas (Situação, Caminhos, Razão) e um quadro branco para a solução em linhas; a vista de cima da mesa',
    'apartamento-da-debora': 'A sala e cozinha do apartamento alugado da Débora: mesa pequena com notebook, contas presas na geladeira por ímãs, prateleira com livros da faculdade, janela para a rua',
    'apartamento-do-andre': 'O quarto e sala do André: escrivaninha com notebook e apostilas do Enem, bicicleta encostada na parede, varal de chão, janela com a vista do bairro',
    'loja-de-materiais': 'A loja de materiais de construção onde o André trabalha: balcão com o computador do caixa, prateleiras de tintas e pisos, sacos de cimento empilhados, uma trena e uma calculadora no balcão',
    'escritorio-da-debora': 'O escritório de contabilidade onde a Débora trabalha: mesa com dois monitores, planilha aberta, pasta de notas fiscais, impressora e quadro de avisos',
    'sala-do-cursinho': 'A sala do cursinho noturno: carteiras de adultos de idades diferentes, quadro branco, projetor, mural com o calendário do Enem e dos concursos',
    'palco-do-jogo': 'O fundo claro do Faça você com o caso do momento 1 de cada aula (tabela "O palco do jogo")',
}

# Os módulos e as aulas de cada um (cada módulo é um arquivo `mN.py`, com os casos do jogo em `rvN-casos.ts`).
MODULOS = {1: range(1, 7), 2: range(7, 13), 3: range(13, 19), 4: range(19, 25), 5: range(25, 31), 6: range(31, 37),
           7: range(37, 43), 8: range(43, 48), 9: range(48, 55), 10: range(55, 62), 11: range(62, 69)}

from .m1 import AULAS as _M1, CENARIOS as _C1, FIGURINOS as _F1  # noqa: E402
from .m2 import AULAS as _M2, CENARIOS as _C2, FIGURINOS as _F2  # noqa: E402
from .m3 import AULAS as _M3, CENARIOS as _C3, FIGURINOS as _F3  # noqa: E402
from .m4 import AULAS as _M4, CENARIOS as _C4, FIGURINOS as _F4  # noqa: E402
from .m5 import AULAS as _M5, CENARIOS as _C5, FIGURINOS as _F5  # noqa: E402
from .m6 import AULAS as _M6, CENARIOS as _C6, FIGURINOS as _F6  # noqa: E402
from .m7 import AULAS as _M7, CENARIOS as _C7, FIGURINOS as _F7  # noqa: E402
from .m8 import AULAS as _M8, CENARIOS as _C8, FIGURINOS as _F8  # noqa: E402
from .m9 import AULAS as _M9, CENARIOS as _C9, FIGURINOS as _F9  # noqa: E402
from .m10 import AULAS as _M10, CENARIOS as _C10, FIGURINOS as _F10  # noqa: E402
from .m11 import AULAS as _M11, CENARIOS as _C11, FIGURINOS as _F11  # noqa: E402

for _f in (_F1, _F2, _F3, _F4, _F5, _F6, _F7, _F8, _F9, _F10, _F11):
    FIGURINOS.update(_f)
for _c in (_C1, _C2, _C3, _C4, _C5, _C6, _C7, _C8, _C9, _C10, _C11):
    CENARIOS.update(_c)

# {número da aula: dict(objetivo, rever=(momento 1, momento 2), clipes=[clipe, ...])}
REALIZADOR_VIDEO = {**_M1, **_M2, **_M3, **_M4, **_M5, **_M6, **_M7, **_M8, **_M9, **_M10, **_M11}


# As chaves de seção dos clipes, pela aula: 1 a 47 têm "Conferir a solução" depois do Faça você.
def chaves(numero):
    return ['ideia', 'ideia-1', 'conferir'] if numero <= 47 else ['ideia', 'aplicar']


# Os clipes que saíram na revisão de 22/12/2026 (os exemplos resolvidos de antes, vídeos 3 a 6 das aulas 1 a 47):
# aposentados pelo `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho. Nenhum deles
# foi gravado (`publicacao-staging.json`: `readyVideos` 0 nas 68 aulas).
def aposentados(numero):
    return [f'video-{numero}-ideia-{k}' for k in range(2, 6)] if numero <= 47 else []
