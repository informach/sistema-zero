"""Vídeos do curso Como acompanhar a preparação matemática (pais e responsáveis), em flat 2D no EdiSVG (revisão de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase, como no Realizador (`realizador_video/`): cada segmento `F`
é um trecho da fala com a direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função,
mecanismo, alvo e a pausa de participação). `X` é fala sem linha própria (o convite para a próxima parte). `Z` é a fala
do Zappy e `V`, a da Debinha ou do Dedé, cada um com a própria voz.

O gerador (`gerar_conteudo.py --faixa pais`) monta a fala, o Na tela, os roteiros, o `.elevenlabs.txt` e os
manifestos; o `praticas-adultos/gerar.ts` põe o Faça você (os dois casos de `praticas-adultos/pais.txt`); o
`pais/apoiar-a-preparacao-matematica/producao-flat2d/storyboards.py` escreve os storyboards, o `cenas.json`, o
README do acervo e os lotes de voz; o `conferir.py` da mesma pasta confere tudo.

Linguagem "Entender para aplicar" (contrato STORYBOARD-EDISVG.md), para pais e responsáveis que acompanham a
preparação dos filhos para a OBMEP, a OBMEP Mirim e o Canguru, muitos deles inseguros com matemática. Quem assiste não
precisa saber resolver: o curso ensina a perguntar, a ler um erro e a organizar a semana, nunca a dar a resposta.

Molde de cada aula (três clipes e o Faça você):
- clipe 1 (`ideia`): uma situação real aqui de casa (a pilha de problemas, a ajuda que resolve, o aplicativo que copia,
  o rótulo de desatenção, o plano que não coube, a comparação com o colega, a véspera, a nota), a pergunta com pausa
  para quem assiste e a ideia da aula, dita numa frase curta;
- clipe 2 (`caso`): a demonstração com um problema de verdade da idade do filho (a Debinha, 8 anos, 3º ano: OBMEP
  Mirim 1 e Canguru P; o Dedé, 12 anos, 7º ano: OBMEP nível 1 e Canguru B), a tentativa da criança, a pausa para
  quem assiste decidir o que faria e o que aconteceu;
- clipe 3 (`aplicar`): o que fazer nesta semana, concreto e possível numa semana corrida, com a pausa final; depois,
  o Faça você (dois casos de outras famílias, com as respostas fora do vídeo).

Família dos cursos para pais (proposta de aulas animadas, capítulo Família): Helena, professora e mãe, conduz e fala; o
Júlio, pai, atua sem fala; a Debinha (8 anos) usa a versão criança do acervo; o Dedé (12 anos), a versão Inventor. A
Debinha (até dez palavras) e o Dedé (até catorze) dizem uma frase curta com a própria voz, no máximo um clipe por aula,
nunca no clipe do Zappy, na abertura do curso nem na pausa; a Helena não repete nem conta o que eles disseram. O Zappy,
para adultos, aparece raramente: na abertura do curso e numa objeção da aula 3. Ele nunca dá resposta.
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
NOMES = {'Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy', 'OBMEP'}

# Pausa de participação padrão (segundos): a imagem para, a Helena fica em escuta.
PAUSA = 3

H, J, B, D, Zp = 'helena', 'julio', 'debinha-crianca', 'dede-inventor', 'zappy'

TAG_DO_TOM = {'[curious]': 'c', '[thoughtful]': 't', '[confident, clear, unhurried voice]': 'n',
              '[interested, animated voice]': 'i', '[pleased, lively voice]': 'p'}


def F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', alvo='cena', pausa=None, transicao=None, ancora=None):
    """Um trecho da fala com a sua linha da folha. `atuacao`: 'h:pose/expressao j:pose b:pose d:pose z:pose' (vazio = só
    a voz). `pausa`: segundos da vez de quem assiste (põe [short pause] depois do trecho). `ancora`: o trecho literal em
    que o evento começa (padrão: a primeira frase do texto)."""
    return dict(tag=tag, texto=texto, linha=dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, parado=parado,
                                                funcao=funcao, mecanismo=mecanismo, alvo=alvo, pausaS=pausa, transicao=transicao))


def Z(texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', transicao=None, tom=None):
    """A fala do Zappy, com a voz dele: uma frase inteira (até 14 palavras), que é a âncora do evento `z:falando`."""
    tag = TAG_DO_TOM[tom] if tom else 'c' if texto.rstrip().endswith('?') else 'i'
    s = F(tag, texto, plano, imagem, ('z:falando ' + atuacao).strip(), parado, funcao, mecanismo=mecanismo, alvo=Zp,
          transicao=transicao, ancora=texto)
    if tom:
        s['linha']['tom'] = tom
    return s


def V(quem, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', transicao=None, tom=None):
    """A frase curta da Debinha (`quem='b'`, até dez palavras) ou do Dedé (`quem='d'`, até catorze), com a voz própria:
    o que sente, quer ou planeja, nunca a resposta. `tom`: a direção quando não é alegria nem pergunta."""
    tag = TAG_DO_TOM[tom] if tom else 'c' if texto.rstrip().endswith('?') else 'i'
    s = F(tag, texto, plano, imagem, (f'{quem}:falando ' + atuacao).strip(), parado, funcao, mecanismo=mecanismo,
          alvo={'d': D, 'b': B}[quem], transicao=transicao, ancora=texto)
    if tom:
        s['linha']['tom'] = tom
    return s


def X(tag, texto):
    """Fala sem linha própria na folha (o convite para a próxima parte)."""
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


# ── Acervo do curso. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
# Identidade: rosto, cabelo e óculos nunca mudam; a cor-assinatura continua (azul-marinho e tênis vermelho no Dedé,
# rosa na Debinha, azul-marinho na camiseta do Júlio). A roupa muda pela função da cena, como camada do rig.
FIGURINOS = {
    'helena-aula': ('Helena', 'Como professora: casaco leve ocre com forro coral, blusa creme, calça verde-petróleo, pingente dourado e sapatilha caramelo', 'existe'),
    'helena-casa': ('Helena', 'Em casa: blusa creme de manga dobrada, calça verde-petróleo, pingente dourado e chinelo caramelo (sem o casaco)', '**falta**'),
    'julio-casa': ('Júlio', 'Em casa: camiseta azul-marinho, calça cáqui e chinelo (sem a sobrecamisa cinza de professor)', '**falta**'),
    'debinha-crianca': ('Debinha', 'Vestido rosa de gola clara com legging (o figurino do acervo, versão criança)', 'existe'),
    'debinha-pijama': ('Debinha', 'Pijama rosa de manga comprida, com a mesma gola clara', '**falta**'),
    'dede-inventor': ('Dedé', 'Camisa vermelha aberta sobre camiseta azul-marinho e tênis vermelho (o figurino do acervo, versão Inventor)', 'existe'),
    'dede-pijama': ('Dedé', 'Camiseta azul-marinho larga e bermuda de pijama, tênis trocado por chinelo', '**falta**'),
}

CENARIOS = {
    'sala-da-familia': 'A sala da casa da família (na aula 1, o clipe começa no fundo claro do curso, para a abertura): sofá, mesa de jantar com cadernos, estante baixa, geladeira visível pela porta da cozinha, janela com luz de fim de tarde',
    'mesa-da-cozinha': 'A mesa da cozinha onde se estuda: caderno, lápis, folhas de rascunho, copo de água, relógio de parede e um cronômetro de cozinha; a vista de cima da mesa para os registros',
    'quarto-do-dede': 'O quarto do Dedé: cama, escrivaninha com o celular e a mochila da escola, porta aberta para o corredor',
    'quadro-da-helena': 'O fundo claro do curso com a mesa da cozinha ao fundo, desfocada: a Helena de frente, falando com quem assiste, com espaço para os cartões, o caderno e o calendário da semana',
}

from .m1 import AULAS as _M1  # noqa: E402
from .m2 import AULAS as _M2  # noqa: E402

# {número da aula: dict(id, objetivo, teoria, experiencia, criterio, clipes=[clipe, clipe, clipe])}
PAIS_VIDEO = {**_M1, **_M2}


def chaves(numero):
    """As chaves de seção dos três clipes de cada aula (as mesmas desde a primeira versão: nenhum bloco muda de chave)."""
    return ['ideia', 'caso', 'aplicar']


def aposentados(numero):
    """Nenhum vídeo sai: as três chaves continuam, e nenhum vídeo foi gravado."""
    return []
