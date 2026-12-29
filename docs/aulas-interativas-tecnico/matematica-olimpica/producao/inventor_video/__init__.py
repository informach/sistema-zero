"""Vídeos do curso de Matemática do Inventor (11 e 12 anos), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do Dedé ou da Debinha, cada
um com a própria voz. O gerador (`gerar_conteudo.py --faixa inventor`) monta a fala e o
Na tela; o `inventor/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards, o
`cenas.json` e o README do acervo; o `checar.py` desta pasta confere a fonte contra o jogo antes de gerar.

Linguagem "Laboratório de ideias" (proposta de aulas animadas, seção adolescentes): a cena é uma bancada de
projeto, com o problema, a hipótese e o teste em áreas fixas (o `quadro-de-investigacao`); duas estratégias
comparadas com o mesmo estado inicial; a notação entra com o significado de cada símbolo; a câmera fica
parada na leitura de números e registros; o humor vem da situação e a discordância é respeitosa.

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_INVENTOR` do core, com previsão e "Por quê?"):
- Aulas 1 a 18: clipe 1 (`ideia`) com a ideia do momento 1 noutra situação, uma hipótese posta à prova;
  clipe 2 (`ideia-1`) com a ideia do momento 2, duas estratégias comparadas e, no fim, o plano do jogo e o
  caso do momento 1 no visual do jogo, parado na pergunta; o Faça você; o clipe 3 (`conferir`), em que o
  Dedé ou a Debinha seguem um raciocínio com uma falha (a mesma que os cartões errados do "Por quê?"
  mostram), quem assiste localiza a falha e a Helena explica sem julgar.
- Aulas 19 a 32: clipe 1 (`ideia`) e clipe 2 (`aplicar`) como acima, e o Faça você fecha a aula.

Cada aula traz também `rever`: o "No vídeo:" dos dois momentos do jogo, que precisa citar frases ditas nos
clipes 1 e 2, sem a resposta. O core (`packages/core/src/activity-games/explorador/nr1-aulas.ts`,
`nr2-aulas.ts`, `n1-aulas.ts` a `n3-aulas.ts`) tem o mesmo texto; o `checar.py` confere os dois.

Helena conduz e fala. Dedé e Debinha, na versão Inventor do acervo, atuam na cena e, onde a cena pede,
dizem uma frase curta de adolescente com a própria voz (`V`: uma aposta, uma objeção ou um plano, até catorze
palavras, no máximo um clipe por aula). O Zappy entra só quando a cena precisa dele (`Z`: no máximo uma fala
por clipe e, em geral, uma por aula), como parceiro de teste ou contraponto, com humor breve, e a Helena
responde pelo nome. A Helena grava o clipe inteiro com essas frases, e a montagem troca cada uma pela tomada
de quem fala (contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`, seções Elenco e
Zappy, e `zappy_no_video.py`). Ninguém dá a resposta do vídeo nem do Faça você.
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

H, D, B, Zp = 'helena', 'dede-inventor', 'debinha-inventor', 'zappy'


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
    """A frase curta do Dedé (`quem='d'`) ou da Debinha (`quem='b'`), com a voz própria: uma frase inteira (até catorze
    palavras, na versão Inventor), que é a âncora do evento `d:falando` ou `b:falando`. É o que a pessoa quer, sente ou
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
            # A pausa vem depois de toda a pergunta, inclusive quando há duas frases.
            if linha['pausaS']:
                linha['ancora'] = s['texto']
            else:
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


# ── Acervo comum do Inventor. Cada módulo pode acrescentar os seus em FIGURINOS e CENARIOS; o README do acervo
# sai daqui. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
# Identidade: rosto, cabelo e óculos nunca mudam; a cor-assinatura continua (azul-marinho e tênis vermelho no
# Dedé, rosa na Debinha). A roupa muda pela idade, pelo sexo e pela função da cena, como camada do rig.
FIGURINOS = {
    'helena-aula': ('Helena', 'Casaco leve ocre com lapelas coral, blusa clara e calça verde-petróleo do avatar oficial', 'existe'),
    'dede-inventor': ('Dedé', 'Camisa vermelha aberta sobre a camiseta azul-marinho, jeans e tênis vermelho (o figurino Inventor do acervo)', 'existe'),
    'debinha-inventor': ('Debinha', 'Jaqueta jeans clara sobre a camiseta rosa, saia rosa-escuro com legging e sapatilha rosa (o figurino Inventor do acervo)', 'existe'),
    'dede-inventor-escola': ('Dedé', 'Uniforme do 6º ano: camiseta branca da escola com gola e punhos azul-marinho e o escudo amarelo, calça jeans, tênis vermelho e mochila de uma alça no ombro', '**falta**'),
    'debinha-inventor-escola': ('Debinha', 'Uniforme do 6º ano: camiseta branca da escola com gola rosa e o escudo amarelo, a jaqueta jeans clara por cima, calça legging azul-marinho, tênis rosa e mochila rosa', '**falta**'),
    'dede-inventor-esporte': ('Dedé', 'Camiseta de time azul-marinho com o número 7 vermelho, bermuda esportiva preta, meião branco e tênis vermelho', '**falta**'),
    'debinha-inventor-esporte': ('Debinha', 'Camiseta de time rosa com o número 10 branco, short esportivo azul-marinho, joelheiras, meia branca e tênis rosa; o cabelo preso num rabo baixo, com a franja de sempre', '**falta**'),
    # Figurinos de cena usados por mais de um módulo (descritos uma vez, desenhados uma vez).
    'dede-inventor-feira': ('Dedé', 'Jaleco branco curto aberto sobre a camisa vermelha e a camiseta azul-marinho, crachá da feira de ciências pendurado no pescoço, jeans e tênis vermelho', '**falta**'),
    'debinha-inventor-feira': ('Debinha', 'Jaleco branco curto aberto sobre a camiseta rosa, crachá da feira de ciências pendurado no pescoço, saia rosa-escuro com legging e sapatilha rosa', '**falta**'),
    'dede-inventor-banda': ('Dedé', 'Camiseta azul-marinho da banda da escola com uma clave amarela no peito, jeans, tênis vermelho e as baquetas na mão', '**falta**'),
    'debinha-inventor-banda': ('Debinha', 'Camiseta rosa da banda da escola com uma clave amarela no peito, a jaqueta jeans clara aberta por cima, saia rosa-escuro com legging e tênis rosa; no dia do show, um crachá de organização no pescoço', '**falta**'),
    'dede-inventor-skate': ('Dedé', 'Camiseta azul-marinho larga, bermuda cargo cinza, joelheiras pretas, capacete azul-marinho por cima do cabelo de sempre e tênis vermelho de cano baixo; o skate na mão', '**falta**'),
    'debinha-inventor-skate': ('Debinha', 'Camiseta rosa com a jaqueta jeans amarrada na cintura, bermuda jeans, joelheiras pretas, capacete rosa por cima do cabelo de sempre e tênis rosa; o skate debaixo do braço', '**falta**'),
    'dede-inventor-horta': ('Dedé', 'Camiseta azul-marinho velha com as mangas dobradas, bermuda cáqui, luvas de jardinagem verdes, chapéu de aba curta por cima do cabelo de sempre e galocha vermelha', '**falta**'),
    'debinha-inventor-horta': ('Debinha', 'Camiseta rosa de manga comprida, avental de lona verde com bolsos, calça legging azul-marinho, luvas de jardinagem e galocha rosa; o cabelo preso num rabo baixo, com a franja de sempre', '**falta**'),
}

CENARIOS = {
    'laboratorio-maker': 'A bancada de projeto do Laboratório de ideias: mesa comprida clara, banquetas, o quadro de investigação na parede com três áreas fixas (Problema, Hipótese, Teste), painel de cortiça, impressora 3D e caixas de peças; a vista de cima da bancada',
    'sala-de-aula-fundamental': 'Sala do 6º ano de frente: carteiras individuais, quadro branco, projetor no teto, mural de recados e janela; a vista de cima de uma carteira',
    'quarto-do-dede-inventor': 'Quarto do Dedé aos 12 anos: escrivaninha com notebook e headset, pôster de jogo na parede, cama com edredom azul-marinho e uma prateleira de livros e peças de montar',
    'quarto-da-debinha-inventor': 'Quarto da Debinha aos 12 anos: escrivaninha com notebook e luminária, quadro de cortiça com fotos e anotações, cama com almofadas rosa e uma estante com livros e um violão encostado',
    'cozinha-de-casa': 'Cozinha clara de casa com bancada, fogão, geladeira com ímãs e a mesa de quatro lugares; a vista de cima da bancada',
    'quadra-da-escola': 'Quadra coberta da escola com o placar eletrônico na parede, as traves, a tabela de basquete e a arquibancada de três degraus',
    # Cenários usados por mais de um módulo.
    'feira-de-ciencias': 'Feira de ciências no ginásio da escola: estandes de mesa com toalha e cartazes presos em painéis; no estande do Dedé e da Debinha, o cartaz “Adivinho o resto”; noutro, caixas transparentes, sólidos ocos de acrílico e um balde de areia; a vista de frente da bancada de um estande',
    'sala-do-gremio': 'Sala do grêmio estudantil: mesa comprida e uma mesa redonda com um tabuleiro grande feito pelos alunos, numerado de 1 a 20; cartazes de eventos e da eleição na parede, quadro branco, armário de jogos, uma TV com o placar do campeonato de videogame e um saco de pano para sorteios; a vista de cima da mesa',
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
INVENTOR_VIDEO = {**_M1, **_M2, **_M3, **_M4, **_M5, **_M6, **_M7, **_M8}


# As chaves de seção dos clipes, pela aula: 1 a 18 têm o engano comum depois do Faça você.
def chaves(numero):
    return ['ideia', 'ideia-1', 'conferir'] if numero <= 18 else ['ideia', 'aplicar']


# Os clipes que saíram na revisão de 22/12/2026 (exemplos resolvidos repetidos): aposentados pelo
# `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo certo.
def aposentados(numero):
    return [f'video-{numero}-ideia-{k}' for k in range(2, 6)] if numero <= 18 else []
