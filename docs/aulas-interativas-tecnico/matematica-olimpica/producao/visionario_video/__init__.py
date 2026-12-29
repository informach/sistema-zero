"""Vídeos do curso de Matemática do Visionário (15 a 17 anos), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do Dedé ou da Debinha, cada um com a própria voz. O gerador
(`gerar_conteudo.py --faixa visionario`) monta a fala e o Na tela; o
`visionario/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards, o `cenas.json` e o README
do acervo; o `checar.py` desta pasta confere a fonte contra o jogo antes de gerar.

Linguagem "Laboratório de ideias" (proposta de aulas animadas, seção adolescentes), no tom de quem tem 15 a 17
anos (Ensino Médio), quase adulto: a cena é uma bancada de projeto; uma afirmação geral é posta à prova no
`quadro-de-fronteira` (três áreas fixas: Afirmação, Casos, Condição), como o passo do Visionário no jogo; a
notação entra com o significado de cada símbolo; dois métodos são comparados pelo que cada um torna visível,
pelo alcance e pelas condições em que vale; uma prova curta é escrita em linhas numeradas (a
`prova-em-linhas`); a câmera fica parada na leitura de números e registros; o humor vem da situação e a
discordância é respeitosa.

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_VISIONARIO` do core, com a previsão antes e,
depois do acerto, o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e
escolher a condição que a deixa verdadeira):
- Aulas 1 a 23: clipe 1 (`ideia`) com a ideia do momento 1 noutra situação, a notação com significado e uma
  prova curta ou uma generalização justificada; clipe 2 (`ideia-1`) com a ideia do momento 2, dois métodos
  comparados e, no fim, o plano do jogo e o caso do momento 1 no visual do jogo, parado na previsão; o Faça
  você; o clipe 3 (`conferir`, "Prova ou contraexemplo"), em que o argumento do Dedé ou da Debinha, escrito
  em linhas, usa uma condição que não vale sempre; quem assiste acha o caso que derruba a afirmação e a
  condição que a salva, e a Helena explica sem julgar.
- Aulas 24 a 42: clipe 1 (`ideia`) e clipe 2 (`aplicar`) como acima, e o Faça você fecha a aula.

Cada aula traz também `rever`: o "No vídeo:" dos dois momentos do jogo, que precisa citar frases ditas nos
clipes 1 e 2, sem a resposta. O core (`packages/core/src/activity-games/explorador/rever-do-visionario.ts`)
tem o mesmo texto, copiado pelo `rever_no_core.py`; o `checar.py` confere os dois.

Helena conduz e fala. Dedé e Debinha, na versão Visionário do acervo, atuam na cena e, onde a cena pede, dizem
uma frase curta de adolescente com a própria voz (`V`: uma aposta, uma objeção ou um plano, até catorze palavras,
no máximo um clipe por aula, nunca no clipe do Zappy nem na pausa). O Zappy entra só
quando a cena precisa dele (no máximo uma fala por clipe e uma por aula), como parceiro de teste ou contraponto
com humor breve, com a voz dele: a Helena grava o clipe inteiro com a frase, e a montagem troca pela tomada
dele (contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`, seção Zappy, e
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
NOMES = {'Dedé', 'Debinha', 'Helena', 'Zappy'}

# Pausa de participação padrão (segundos): a imagem para, a Helena fica em escuta.
PAUSA = 3

H, D, B, Zp = 'helena', 'dede-visionario', 'debinha-visionario', 'zappy'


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
    """A frase curta do Dedé (`quem='d'`) ou da Debinha (`quem='b'`), com a voz própria: uma frase inteira (até catorze
    palavras, na versão Visionário), que é a âncora do evento `d:falando` ou `b:falando`. É o que a pessoa quer, sente ou
    faz, ou uma aposta, uma objeção ou um plano; nunca a resposta. No máximo um clipe por aula, nunca no clipe do Zappy, na abertura do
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


# ── Acervo comum do Visionário. Cada módulo pode acrescentar os seus em FIGURINOS e CENARIOS; o README do acervo
# sai daqui. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
# Identidade: rosto, cabelo e óculos nunca mudam; a cor-assinatura continua (azul e tênis vermelho no Dedé, rosa
# na Debinha). A roupa muda pela idade, pelo sexo e pela função da cena, como camada do rig. Na versão Visionário
# (15 a 17 anos) a roupa é de quem está no Ensino Médio: jaqueta e blazer, sem antecipar uma aparência adulta.
FIGURINOS = {
    'helena-aula': ('Helena', 'Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo', 'existe'),
    'dede-visionario': ('Dedé', 'Jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho (o figurino Visionário do acervo)', 'existe'),
    'debinha-visionario': ('Debinha', 'Blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco (o figurino Visionário do acervo)', 'existe'),
    'dede-visionario-escola': ('Dedé', 'Uniforme do Ensino Médio: camiseta cinza-mescla da escola com gola azul-marinho e o escudo, a jaqueta verde-oliva aberta por cima, calça escura, tênis vermelho e mochila de duas alças', '**falta**'),
    'debinha-visionario-escola': ('Debinha', 'Uniforme do Ensino Médio: camiseta cinza-mescla da escola com gola rosa e o escudo, o blazer rosa-antigo aberto por cima, calça azul-marinho, tênis branco e a bolsa transversal rosa', '**falta**'),
}

CENARIOS = {
    'bancada-de-projeto': 'A bancada de projeto do Laboratório de ideias do Ensino Médio: mesa comprida clara, banquetas altas, o quadro de fronteira na parede com três áreas fixas (Afirmação, Casos, Condição), quadro branco para a prova em linhas, notebook aberto, painel de cortiça e caixas de peças; a vista de cima da bancada',
    'sala-do-ensino-medio': 'Sala da 2ª série do Ensino Médio de frente: carteiras individuais, quadro branco, projetor, mural com o calendário de simulados e da olimpíada e a janela; a vista de cima de uma carteira',
    'quarto-do-dede-visionario': 'Quarto do Dedé aos 16 anos: escrivaninha com notebook, segundo monitor, teclado mecânico e headset, um quadro branco pequeno na parede, pôster de jogo independente, prateleira com livros de programação e de física, cama com edredom azul-marinho',
    'quarto-da-debinha-visionario': 'Quarto da Debinha aos 16 anos: escrivaninha com notebook e mesa digitalizadora, luminária articulada, mural de cortiça com o cronograma de estudos, um violão no suporte, estante com livros e cama com almofadas rosa',
    'palco-do-jogo': 'O fundo claro do Faça você com o caso do momento 1 de cada aula (tabela "O palco do jogo")',
}

from .m1 import AULAS as _M1, CENARIOS as _C1, FIGURINOS as _F1  # noqa: E402
from .m2 import AULAS as _M2, CENARIOS as _C2, FIGURINOS as _F2  # noqa: E402
from .m3 import AULAS as _M3, CENARIOS as _C3, FIGURINOS as _F3  # noqa: E402
from .m4 import AULAS as _M4, CENARIOS as _C4, FIGURINOS as _F4  # noqa: E402
from .m5 import AULAS as _M5, CENARIOS as _C5, FIGURINOS as _F5  # noqa: E402
from .m6 import AULAS as _M6, CENARIOS as _C6, FIGURINOS as _F6  # noqa: E402
from .m7 import AULAS as _M7, CENARIOS as _C7, FIGURINOS as _F7  # noqa: E402
from .m8 import AULAS as _M8, CENARIOS as _C8, FIGURINOS as _F8  # noqa: E402

for _f in (_F1, _F2, _F3, _F4, _F5, _F6, _F7, _F8):
    FIGURINOS.update(_f)
for _c in (_C1, _C2, _C3, _C4, _C5, _C6, _C7, _C8):
    CENARIOS.update(_c)

# {número da aula: dict(objetivo, rever=(momento 1, momento 2), clipes=[clipe, ...])}
VISIONARIO_VIDEO = {**_M1, **_M2, **_M3, **_M4, **_M5, **_M6, **_M7, **_M8}

# Os módulos e as aulas de cada um (cada módulo é um arquivo `mN.py`, com os casos do jogo em `wvN-casos.ts`).
MODULOS = {1: range(1, 6), 2: range(6, 11), 3: range(11, 16), 4: range(16, 20), 5: range(20, 24), 6: range(24, 30),
           7: range(30, 36), 8: range(36, 43)}


# As chaves de seção dos clipes, pela aula: 1 a 23 têm "Prova ou contraexemplo" depois do Faça você.
def chaves(numero):
    return ['ideia', 'ideia-1', 'conferir'] if numero <= 23 else ['ideia', 'aplicar']


# Os clipes que saíram na revisão de 22/12/2026 (exemplos resolvidos repetidos e de anos anteriores): aposentados
# pelo `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo certo.
def aposentados(numero):
    return [f'video-{numero}-ideia-{k}' for k in range(2, 6)] if numero <= 23 else []
