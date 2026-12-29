"""Vídeos do curso Como ensinar matemática para olimpíadas (professores e educadores), em flat 2D no EdiSVG (revisão
de 22/12/2026).

A fala e a folha do storyboard nascem juntas, frase a frase, como no curso para pais (`pais_video/`): cada segmento
`F` é um trecho da fala com a direção de voz e a linha da folha (plano, imagem, atuação, o que fica parado, função,
mecanismo, alvo e a pausa de participação). `X` é fala sem linha própria (o convite para a próxima parte). `Z` é a fala
do Zappy e `V`, a do Dedé ou da Debinha da turma da cena, cada um com a própria voz.

O gerador (`gerar_conteudo.py --faixa professores`) monta a fala, o Na tela, os roteiros, o `.elevenlabs.txt` e os
manifestos; o `praticas-adultos/gerar.ts` põe o Faça você (os dois casos de `praticas-adultos/professores.txt`); o
`professores/ensinar-matematica-olimpica/producao-flat2d/storyboards.py` escreve os storyboards, o `cenas.json`, o
README do acervo e os lotes de voz; o `conferir.py` da mesma pasta confere tudo.

Linguagem "Entender para aplicar" (contrato STORYBOARD-EDISVG.md), para professores e educadores que preparam turmas
de 5 a 17 anos para a OBMEP, a OBMEP Mirim e o Canguru. Cada aula se passa numa turma de uma faixa do Guia de Perfis
(Faísca a Visionário), com um problema de verdade da idade: o curso mostra a pergunta que o professor faz, nunca a conta
pronta, o erro comum, a evidência que se observa e como organizar o treino.

Molde de cada aula (três clipes e o Faça você):
- clipe 1 (`ideia`): uma situação real de sala (a lista da prova mais difícil, a conta armada que ninguém sabe ler, o
  aplicativo que só brilha, o nível avançado com número grande, o "tente de novo", a resposta certa com nota baixa, o
  acerto da sexta, a folha mais fácil, o gabarito errado, a unidade que era uma lista), a pergunta com pausa para quem
  assiste e a ideia da aula, numa frase curta e num desenho;
- clipe 2 (`caso`): a demonstração com um problema de verdade da idade da turma (autoral, no estilo das provas), a
  tentativa dos alunos com o erro comum, a pausa para quem assiste decidir o que perguntaria, a pergunta que o Júlio
  fez e o que a turma fez com ela, e o registro da evidência;
- clipe 3 (`aplicar`): o que fazer nesta semana com a própria turma, com a pausa final; depois, o Faça você (dois
  casos de outras turmas, com as respostas fora do vídeo).

Elenco (decisão da dona do projeto: o Júlio conduz as aulas para professores): o Júlio, professor de matemática que
prepara turmas para olimpíadas, abre o curso e conduz e fala todos os clipes, com o figurino de professor do acervo. Os
alunos são o Dedé e a Debinha na versão da faixa da turma (criança até o Construtor, depois Inventor, Arquiteto e
Visionário); a turma em volta aparece em silhuetas simples, sem rosto. Um aluno diz uma frase curta com a própria voz em
um clipe por aula (até dez palavras na versão criança, catorze nas outras): o que sente, quer, aposta ou objeta, nunca a
resposta; nunca no clipe do Zappy, na abertura do curso nem na pausa, e o Júlio não repete nem conta o que foi dito. O
Zappy, para adultos, só aparece na abertura do curso. A Helena não conduz este curso.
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
NOMES = {'Debinha', 'Dedé', 'Júlio', 'Zappy', 'OBMEP'}

# Pausa de participação padrão (segundos): a imagem para, o Júlio fica em escuta.
PAUSA = 3

J, Zp = 'julio', 'zappy'
# O Dedé e a Debinha na versão da faixa da turma de cada aula (acervo `art/aulas/flat-2d/`).
DC, BC = 'dede-crianca', 'debinha-crianca'
DI, BI = 'dede-inventor', 'debinha-inventor'
DA, BA = 'dede-arquiteto', 'debinha-arquiteto'
DV, BV = 'dede-visionario', 'debinha-visionario'

TAG_DO_TOM = {'[curious]': 'c', '[thoughtful]': 't', '[confident, clear, unhurried voice]': 'n',
              '[interested, animated voice]': 'i', '[pleased, lively voice]': 'p'}


def F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo='nenhum', alvo='cena', pausa=None, transicao=None, ancora=None):
    """Um trecho da fala com a sua linha da folha. `atuacao`: 'j:pose/expressao b:pose d:pose z:pose' (vazio = só a voz
    do Júlio); `b` e `d` são a Debinha e o Dedé na versão da turma do clipe. `pausa`: segundos da vez de quem assiste
    (põe [short pause] depois do trecho). `ancora`: o trecho literal em que o evento começa (padrão: a primeira frase)."""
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
    """A frase curta do Dedé ou da Debinha da turma (`quem`: o id do acervo, como `dede-arquiteto`), com a voz própria:
    até dez palavras na versão criança e catorze nas outras; o que sente, quer, aposta ou objeta, nunca a resposta.
    `tom`: a direção quando não é alegria nem pergunta."""
    letra = 'b' if quem.startswith('debinha') else 'd'
    tag = TAG_DO_TOM[tom] if tom else 'c' if texto.rstrip().endswith('?') else 'i'
    s = F(tag, texto, plano, imagem, (f'{letra}:falando ' + atuacao).strip(), parado, funcao, mecanismo=mecanismo,
          alvo=quem, transicao=transicao, ancora=texto)
    if tom:
        s['linha']['tom'] = tom
    return s


def X(tag, texto):
    """Fala sem linha própria na folha (o convite para a próxima parte)."""
    return dict(tag=tag, texto=texto, linha=None)


def C(titulo, turma, elenco, cenario, objetos, termina, segmentos, figurino=None):
    """Um clipe. `turma`: a faixa da turma da cena (chave de `TURMAS`) ou None quando o Júlio fala só com quem assiste."""
    return dict(titulo=titulo, turma=turma, elenco=elenco, cenario=cenario, figurino=figurino or {}, objetos=objetos,
                terminaEm=termina, segmentos=segmentos)


def primeira_frase(texto):
    m = re.match(r'.+?[.?!:](?=\s|$)', texto)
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


def quem_id(clipe):
    """{letra: id do acervo} do clipe: `j` é o Júlio, `z` o Zappy, `b` e `d` a Debinha e o Dedé da versão da turma."""
    ids = {'j': J, 'z': Zp}
    for e in clipe['elenco']:
        if e.startswith('debinha'):
            ids['b'] = e
        elif e.startswith('dede'):
            ids['d'] = e
    return ids


# As turmas das cenas: a faixa do Guia de Perfis, a idade, o ano escolar e as provas da idade (conferidas nos
# regulamentos; ver o ALINHAMENTO.md do curso). A versão do Dedé e da Debinha segue a idade.
TURMAS = {
    'faisca': ('Faísca', '5 e 6 anos', 'educação infantil e 1º ano', 'preparação de base: nenhuma das três provas tem nível para esta idade', (DC, BC)),
    'explorador': ('Explorador', '7 e 8 anos', '3º ano', 'OBMEP Mirim 1 e Canguru P', (DC, BC)),
    'construtor': ('Construtor', '9 e 10 anos', '4º ou 5º ano', 'OBMEP Mirim 2 e Canguru P (4º ano) ou E (5º ano)', (DC, BC)),
    'inventor': ('Inventor', '11 e 12 anos', '6º ou 7º ano', 'OBMEP nível 1 e Canguru E (6º ano) ou B (7º ano)', (DI, BI)),
    'arquiteto': ('Arquiteto', '13 e 14 anos', '8º ou 9º ano', 'OBMEP nível 2 e Canguru B (8º ano) ou C (9º ano)', (DA, BA)),
    'visionario': ('Visionário', '15 a 17 anos', 'Ensino Médio', 'OBMEP nível 3 e Canguru J (1º e 2º anos) ou S (3º ano)', (DV, BV)),
}

# ── Acervo do curso. Figurino: {id: (quem, roupa, situação no acervo)}. Cenário: {id: o que precisa ter}.
# Identidade: rosto, cabelo e óculos nunca mudam; a cor-assinatura continua (azul-marinho no Júlio; azul-marinho e tênis
# vermelho na linha do Dedé; rosa na da Debinha). Todos usam o figurino do acervo da versão.
FIGURINOS = {
    'julio-aula': ('Júlio', 'Professor: sobrecamisa cinza aberta sobre camiseta azul-marinho, calça cáqui e sapato marrom (o figurino do acervo)', 'existe'),
    DC: ('Dedé', 'Versão criança: camiseta azul-marinho com estrela amarela, calça escura e tênis vermelho', 'existe'),
    BC: ('Debinha', 'Versão criança: vestido rosa com gola clara, legging azul-marinho e sapatilha rosa', 'existe'),
    DI: ('Dedé', 'Versão Inventor: camisa vermelha aberta sobre camiseta azul-marinho, jeans e tênis vermelho', 'existe'),
    BI: ('Debinha', 'Versão Inventor: jaqueta jeans clara sobre camiseta rosa, saia rosa-escuro com legging', 'existe'),
    DA: ('Dedé', 'Versão Arquiteto: moletom azul-marinho com capuz, jeans e tênis vermelho', 'existe'),
    BA: ('Debinha', 'Versão Arquiteto: cardigã rosa sobre blusa creme, jeans e tênis claro', 'existe'),
    DV: ('Dedé', 'Versão Visionário: jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho', 'existe'),
    BV: ('Debinha', 'Versão Visionário: blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco', 'existe'),
}

CENARIOS = {
    'sala-de-aula': 'Uma sala de aula comum (na aula 1, o clipe começa no fundo claro do curso, para a abertura): quadro branco, mesa do professor, carteiras em fileiras ou em grupos, janela com luz de manhã; a turma em volta em silhuetas simples, sem rosto, e o Dedé e a Debinha na frente. A idade aparece no tamanho das carteiras e no que está no mural',
    'sala-da-educacao-infantil': 'A sala da Faísca: tapete colorido, mesa baixa redonda, caixas de material, quadradinhos grandes de EVA e folhas de papel para traçar; a turma em silhuetas pequenas sentada no tapete',
    'sala-dos-professores': 'A sala dos professores: mesa grande com provas e listas impressas, notebook, calendário escolar na parede e um mural com o cartaz das olimpíadas',
    'quadro-do-julio': 'O fundo claro do curso com o quadro branco da sala ao fundo, desfocado: o Júlio de frente, falando com quem assiste, com espaço para os cartões, a folha do plano e o calendário da semana',
}

from .m1 import AULAS as _M1  # noqa: E402
from .m2 import AULAS as _M2  # noqa: E402

# {número da aula: dict(id, turma, objetivo, teoria, experiencia, criterio, clipes=[clipe, clipe, clipe])}
PROFESSORES_VIDEO = {**_M1, **_M2}


def chaves(numero):
    """As chaves de seção dos três clipes de cada aula (as mesmas desde a primeira versão: nenhum bloco muda de chave)."""
    return ['ideia', 'caso', 'aplicar']


def aposentados(numero):
    """Nenhum vídeo sai: as três chaves continuam, e nenhum vídeo foi gravado."""
    return []
