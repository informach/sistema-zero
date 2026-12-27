"""Vídeos do curso de Matemática do Construtor (9 e 10 anos), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase: cada segmento `F` é um trecho da fala com a
direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função, mecanismo, alvo e a
pausa de participação). Assim a âncora do storyboard é sempre um trecho literal da fala. `X` é fala sem
linha própria (o convite final). `Z` é a fala do Zappy e `V`, a do Dedé ou da Debinha, cada
um com a própria voz. O gerador (`gerar_conteudo.py --faixa construtor`) monta a fala e o
Na tela; o `construtor/matematica-olimpica/producao-flat2d/storyboards.py` monta os storyboards, o
`cenas.json` e o README do acervo; o `checar.py` desta pasta confere a fonte contra o jogo antes de gerar.

O curso tem 45 aulas em nove módulos (27/12/2026; plano em `docs/aulas-interativas/construtor/matematica-olimpica/
PLANO-DE-AULAS-2026-12-27.md`): `m1.py` a `m9.py`, cinco aulas em cada um. A ordem, os nomes e os módulos ficam em `MODULOS`.
Cada aula traz aqui também o resumo da apostila, o engano comum e a verificação (`teoria`, `erro`, `verificacao`…).

Estrutura das aulas (o Faça você é o jogo do catálogo `AULAS_CONSTRUTOR_ANO` do core):
- duas ou três partes de ideia (`ideia`, `ideia-1`, `ideia-2`), uma ideia por clipe, cada uma num caso diferente do jogo e
  resolvida passo a passo; quando ajuda, duas estratégias comparadas. A última termina com o plano do jogo e o caso do
  momento 1 no visual do jogo, parado na pergunta;
- o Faça você, com dois ou três momentos;
- o clipe `conferir`, "Olho no engano", em que o Dedé ou a Debinha cometem o engano comum da aula, quem assiste descobre
  e explica por quê. Todas as aulas têm.

Helena conduz e fala. Dedé e Debinha, na versão criança do acervo, atuam na cena e, onde a cena pede, dizem
uma frase curta com a própria voz (`V`: até dez palavras, no máximo um clipe por aula). O Zappy entra só
quando a cena precisa dele (`Z`: no máximo uma fala por clipe e, em geral, uma por aula): faz a pergunta
que quem assiste faria, propõe o caso de fronteira ou tenta o engano comum, e a Helena responde pelo nome.
A Helena grava o clipe inteiro com essas frases, e a montagem troca cada uma pela tomada de quem fala
(contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`, seções Elenco e Zappy, e
`zappy_no_video.py`). Ninguém dá a resposta do vídeo nem do Faça você.
"""
import importlib
import importlib.util
import re
import unicodedata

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
    que o evento começa (padrão: a primeira frase do texto; nas pausas, o trecho inteiro)."""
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


def N(prompt, valor, solucao, unit=None):
    """A verificação da apostila com resposta em número."""
    return dict(topic='ano', kind='numeric', prompt=prompt, answer=str(valor).replace('.', ','), value=float(valor), solution=solucao, unit=unit,
                hints=['Mostre os dados com um desenho ou uma tabela.', 'Volte à pergunta e confira.'])


def J(prompt, resposta, rubric):
    """A verificação da apostila que pede para explicar."""
    return dict(topic='ano', kind='justification', prompt=prompt, answer=resposta, solution=resposta, rubric=rubric,
                hints=['Mostre com um desenho.', 'Diga como você conferiu.'])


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
            # Quem assiste ouve a pergunta ou a instrução inteira antes da pausa.
            linha['ancora'] = linha['ancora'] or (s['texto'] if linha['pausaS'] else primeira_frase(s['texto']))
            if linha['pausaS'] and not s['texto'].rstrip('.!?').endswith(linha['ancora'].rstrip('.!?')):
                raise ValueError(f'pausa antes do fim da instrução: {s["texto"]!r}')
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
    'dede-feira': ('Dedé', 'Camiseta da estrela, avental verde de feirante de brincadeira e boné azul-marinho', '**falta** (o mesmo do Explorador)'),
    'debinha-arte': ('Debinha', 'Avental de pintura comprido, manchado de tinta, sobre a camiseta rosa listrada, legging azul-marinho e tênis rosa', '**falta**'),
    'dede-horta': ('Dedé', 'Camiseta da estrela, chapéu de palha de aba larga sobre o cabelo, luvas de jardinagem verdes, bermuda cáqui e galocha vermelha', '**falta**'),
    'dede-educacao-fisica': ('Dedé', 'Camiseta branca de educação física da escola com o escudo amarelo, short azul-marinho, meia branca e tênis vermelho', '**falta**'),
    'debinha-educacao-fisica': ('Debinha', 'Camiseta branca de educação física da escola com gola rosa e o escudo amarelo, bermuda de lycra azul-marinho, meia branca e tênis rosa', '**falta**'),
    'dede-festa': ('Dedé', 'Camisa polo azul-marinho para festa, calça escura e tênis vermelho', '**falta** (a mesma do Explorador)'),
    'debinha-passeio': ('Debinha', 'Camiseta rosa, bermuda jeans, boné rosa, mochila pequena de passeio com garrafinha e tênis rosa', '**falta**'),
    'dede-detetive': ('Dedé', 'Camiseta da estrela, capa bege de detetive aberta e lupa na mão', '**falta** (a mesma do Explorador)'),
    'debinha-detetive': ('Debinha', 'Casaquinho rosa-escuro de botões grandes sobre o vestido, lupa na mão', '**falta** (o mesmo do Explorador)'),
    'dede-junino': ('Dedé', 'Camisa xadrez azul de festa junina, lenço vermelho no pescoço, chapéu de palha, calça escura e tênis vermelho', '**falta** (o mesmo do Explorador)'),
    'debinha-junina': ('Debinha', 'Vestido xadrez rosa de festa junina com babado, chapéu de palha sobre o cabelo de sempre', '**falta** (o mesmo do Explorador)'),
    'debinha-horta': ('Debinha', 'Chapéu de aba larga sobre o cabelo de sempre, camiseta rosa, avental verde de jardinagem com bolsos, luvas de jardim e galochas amarelas', '**falta**'),
    'dede-pintura': ('Dedé', 'Macacão jeans de pintor com respingos de tinta sobre a camiseta da estrela, boné azul-marinho e tênis vermelho', '**falta**'),
    'dede-natacao': ('Dedé', 'Roupão azul-marinho com capuz sobre a sunga de listra vermelha, chinelo vermelho e a touca de natação na mão (os óculos de sempre no rosto)', '**falta**'),
    'debinha-coral': ('Debinha', 'Camiseta rosa do coral com notas musicais brancas, saia azul-marinho até o joelho, meia branca e sapatilha rosa', '**falta**'),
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
    'campinho': 'Campinho de terra batida com uma trave pequena, arquibancada de madeira e um relógio de ponteiros grande no alto do muro',
    'sala-do-videogame': 'Sofá, televisão com o placar do jogo e tapete; a vista da tela da televisão de frente',
    'patio-da-escola': 'Pátio da escola com o portão aberto, um ônibus de excursão estacionado e um relógio de parede grande sobre a porta',
    'cantina-da-escola': 'Balcão da cantina com o cardápio desenhado na parede (sanduíches e sucos), geladeira de porta de vidro e a vista de cima do balcão',
    'despensa': 'Despensa da cozinha com prateleiras fundas e uma pilha de caixas de leite; a vista de cima da prateleira',
    'pizzaria': 'Pizzaria de bairro com mesa de toalha xadrez, cardápio de sabores e bordas e o forno ao fundo',
    'mapa-do-bairro': 'A rua do bairro de frente, com casas e a padaria; e a vista de cima das ruas em malha de quarteirões quadrados, com a casa do Dedé, a casa da vó e a padaria (a mesma do Explorador)',
    'quintal-com-cesta': 'Quintal de piso claro com uma cesta de basquete baixa presa no muro e um quadro de giz para marcar pontos',
    'salao-de-festa': 'Salão de festa de aniversário com mesa de doces, balões vermelhos e amarelos presos nas cadeiras e bandeirinhas',
    'papelaria': 'Balcão de papelaria com caixas de lápis de cor na prateleira e uma etiqueta de preço grande pendurada em cada caixa',
    'parque-da-cidade': 'Entrada de um parque com árvores, lago e uma placa grande com o mapa das trilhas; a vista de frente do mapa',
    'entrada-do-zoologico': 'Portão do zoológico com um painel grande do mapa, os desenhos dos recintos e a régua da escala no canto',
    'quermesse': 'Pátio da escola enfeitado de quermesse, com bandeirinhas, barracas de toldo listrado, uma roda de brincadeiras com seta e sino, saco de pano de sorteio, baldes coloridos e bolinhas de pingue-pongue; a vista de frente da roda',
    'biblioteca-da-escola': 'Biblioteca da escola com estantes baixas, livros com etiquetas coloridas na lombada, mesa redonda de leitura e um cartaz de pesquisa em branco na parede',
    'barraca-da-festa': 'Festa junina no pátio da escola: barraca de doces e barraca de pipoca lado a lado, bandeirinhas, balcão de madeira e, ao fundo, um palquinho; a vista de cima do balcão para bandejas, caixinhas e cestas',
    'horta-da-escola': 'Horta da escola com canteiros retangulares quadriculados por barbante, mudas de feijão em fila com uma régua de madeira fincada na terra, regador e cerca baixa de madeira; a vista de frente das mudas e a vista de cima de um canteiro em malha',
    'muro-do-patio': 'Muro comprido do pátio da escola com um painel retangular demarcado para azulejos, latas de tinta e uma escadinha; a vista de frente do painel quadriculado',
    'sala-de-materiais': 'Sala de materiais da escola: prateleiras com caixas, uma mesa comprida com uma montanha de lápis de cor e pilhas de estojos vazios',
    'hortifruti': 'Hortifrúti do bairro com caixas de frutas, cestas de vime e uma balança digital de bancada de frente, com o visor grande',
    'piscina-do-clube': 'Beira da piscina coberta do clube, com raias, uma arquibancada baixa e um relógio de ponteiros grande na parede',
    'auditorio-da-escola': 'Auditório da escola com palco baixo, cortina vermelha, fileiras de cadeiras e um relógio de parede ao lado do palco',
    'varanda-com-vasos': 'Varanda com chão de cerâmica, uma prateleira larga de madeira, vasinhos de planta iguais e um regador',
    'quintal-com-ladrilhos': 'Quintal cimentado com uma pilha de ladrilhos de seis lados, um banquinho de madeira e um muro baixo; a vista de cima de um ladrilho',
    'mesa-de-artes': 'Mesa de artes da escola com papéis coloridos, cola e um mosaico de papel começado na parede; a vista de cima da mesa',
}

# ── O curso: nove módulos de cinco aulas. O nome da aula é o que a criança lê; o id (do arquivo e do endereço) sai dele.
MODULOS = [
    ('Números e as primeiras contas', 'Você lê e monta números que passam de cem mil, soma e tira com troca e conta pares sem esquecer nenhum.',
     ['O lugar de cada algarismo', 'Números que passam de mil', 'Somar com troca e pensar antes', 'Tirar com troca', 'Contar pares sem esquecer nenhum']),
    ('Multiplicar e dividir', 'Você multiplica e divide números maiores, decide o que fazer com a sobra e escolhe a conta de cada história.',
     ['Multiplicar cortando em pedaços', 'Dividir em etapas e cuidar da sobra', 'Dividir por número de dois algarismos', 'Que conta resolve?', 'Garantir é pensar no pior caso']),
    ('Padrões e números escondidos', 'Você acha a regra de uma fila, desfaz contas para descobrir o número escondido e organiza grupos que se misturam.',
     ['Padrões que se repetem', 'Múltiplos e filas que crescem', 'O mesmo dos dois lados', 'O número que falta', 'Quem está nos dois grupos']),
    ('Frações, números com vírgula e chance', 'Você põe frações e números com vírgula na reta, compara pedaços e diz a chance de alguma coisa acontecer.',
     ['Fração: metade de quê?', 'Frações na reta', 'Frações com o mesmo valor', 'Números com vírgula', 'A chance de acontecer']),
    ('Preços, por cento e proporção', 'Você calcula compras e trocos, compara formas de pagar, entende o por cento e aumenta uma receita.',
     ['Somar e tirar com vírgula: o troco', 'Multiplicar e dividir com vírgula', 'Por cento: uma parte de quê?', 'Dobro, triplo e partes diferentes', 'Receita para mais gente']),
    ('Mapas, caminhos e tamanhos', 'Você lê mapas, dá e segue instruções, acha pontos com dois números e aumenta figuras sem deformar.',
     ['A escala do mapa', 'Onde fica no mapa', 'Dois números para um lugar', 'Contar caminhos', 'Ampliar e reduzir sem deformar']),
    ('Figuras e movimentos', 'Você mede cantos, dá nome às figuras, espelha, desliza, gira e abre os sólidos para ver por dentro.',
     ['Cantos e nomes das figuras', 'Espelhar e deslizar', 'Girar em quartos de volta', 'Prismas, pirâmides, cilindros e cones', 'Blocos de cubos: o volume']),
    ('Medir e ter certeza', 'Você põe tudo na mesma unidade, mede a volta e o que cobre a figura e mostra que não existe outra resposta.',
     ['A unidade importa: quilo, litro e metro', 'Área: quantos quadradinhos cobrem', 'Perímetro: a volta da figura', 'Como saber que não existe escolha melhor', 'Certezas, contraexemplos e o não']),
    ('Tempo, tabelas e pesquisas', 'Você calcula horas e dias, lê e monta tabelas e gráficos e faz uma pesquisa do começo ao fim.',
     ['Horas, minutos e segundos', 'Semanas, meses e calendário', 'Ler tabelas e gráficos', 'Temperatura: a mais alta e a mais baixa', 'Fazer uma pesquisa e contar o que descobriu']),
]
TITULOS = {i: t for i, t in enumerate((t for _, _, aulas in MODULOS for t in aulas), 1)}


def id_da_aula(numero):
    s = unicodedata.normalize('NFD', TITULOS[numero]).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def modulo_da_aula(numero):
    return (numero - 1) // 5 + 1


# {número da aula: dict(objetivo, teoria, erro, experiencia, verificacao, prerequisitos, clipes=[clipe, ...])}
CONSTRUTOR_VIDEO = {}
for _k in range(1, len(MODULOS) + 1):
    if importlib.util.find_spec(f'{__name__}.m{_k}') is None:
        continue
    _m = importlib.import_module(f'.m{_k}', __name__)
    CONSTRUTOR_VIDEO.update(_m.AULAS)
    FIGURINOS.update(getattr(_m, 'FIGURINOS', {}))
    CENARIOS.update(getattr(_m, 'CENARIOS', {}))


# As chaves de seção dos clipes: uma por ideia e, depois do Faça você, o engano comum.
def chaves(numero):
    ideias = len(CONSTRUTOR_VIDEO[numero]['clipes']) - 1
    return ['ideia', *(f'ideia-{k}' for k in range(1, ideias)), 'conferir']


# As aulas de 27/12/2026 são novas no cadastro (endereço novo), então não há bloco antigo para aposentar.
def aposentados(numero):
    return []
