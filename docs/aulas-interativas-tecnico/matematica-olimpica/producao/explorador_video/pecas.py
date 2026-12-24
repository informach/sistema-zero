"""As linhas que se repetem em toda aula do conteúdo do ano (19 a 32): situar, prever, analogia, gesto, retomar,
ponte para o jogo e passar a vez. Só abreviam o `F`: a fala, a imagem e a folha saem iguais às das outras aulas."""
from . import F, X

PROXIMA = X('u', 'Agora clique em Próxima parte.')
DESCOBRIR = X('u', 'Para descobrir, clique em Próxima parte.')


def situar(texto, imagem, atuacao, parado, ancora=None):
    return F('w', texto, 'conjunto', imagem + ' Helena à esquerda.', 'h:apresentar/curiosa ' + atuacao, parado, 'situar', 'aparecer', 'cena', ancora=ancora)


def prever(texto, quem, plano='conjunto', alvo='cena'):
    return F('c', texto, plano, 'Nada se mexe.', f'h:escuta/curiosa {quem}:pensar' if plano == 'conjunto' else '', 'tudo', 'prever', alvo=alvo, pausa=3)


def detalhe(tag, texto, imagem, parado, funcao, mecanismo, alvo, atuacao='', plano='detalhe', ancora=None):
    return F(tag, texto, plano, imagem, atuacao, parado, funcao, mecanismo, alvo, ancora=ancora)


def nomear(texto, imagem='O desenho parado.'):
    return F('e', texto, 'medio', imagem, 'h:apresentar/satisfeita', 'desenho', 'nomear a ideia', 'nenhum', 'cena')


def analogia(texto, imagem):
    return F('e', texto, 'proximo', 'Desenho de 2 a 3 s: ' + imagem, 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte')


def gesto(texto, imagem, junto, alvo='cena', corte=True):
    return F('u', texto, 'conjunto', imagem, 'h:escuta/atencao', 'tudo', 'passar a vez', alvo=alvo, pausa=3, junto=junto, transicao='corte' if corte else None)


def retomar(texto):
    return F('t', texto, 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1')


def ponte(aula, texto, palco):
    return F('u', texto, 'medio', f'Fusão para o palco do jogo da aula {aula}: {palco}', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao')


def passar(texto, imagem, alvo):
    return F('c', texto, 'conjunto', imagem, 'h:escuta/curiosa', 'tudo', 'passar a vez', alvo=alvo, pausa=3)
