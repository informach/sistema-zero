"""Oi, Gato! · parte 4. Rode com python -B scripts/cursos/estudio/receita_oi_gato_final.py."""
from arte_cena_viva import CASA
from arte_oi_gato_final import gerar
from receita_cena_viva import AO_LADO, CHEIA, ClipeJogo, T, lisa, mais, quadro, salto

AULA = 'oi-gato'
ID = 'criacao-de-jogos-faisca-a01-p04'


def estudio(c, onde, rodando=False):
    c.montar(AULA, onde, 'praia', rodando=rodando)
    lisa(c)
    c.parte('bloco-comecar', 'oi-gato-bloco-00-comecar')
    c.parte('bloco-pular', 'oi-gato-bloco-02-pular')
    return c


def andar(c, troca=None):
    # O projeto da criança vem da parte 3. A seleção de duas casas é só um exemplo.
    c.parte('bloco-andar', 'pega-tres-estrelas-bloco-01-andar', de_aula='pega-tres-estrelas', ate=troca)
    if troca:
        c.peca('bloco-dois', 'oi-gato-andar-dois', *c.p(153, 181), c.e, de=troca, seca=True)


def menu(c, de, ate=None):
    x, y, *_ = c.m['oi-gato-menu-casas']
    c.peca('gaveta-numeros', 'oi-gato-escolha', *c.p(x, y), c.e, de=de, ate=ate, seca=True)


def partida(c, passos, pulo, contar=False):
    mover = []
    for col, em in enumerate(passos, 1):
        x, y = c.casa(col, 2)
        mover.append(dict(em=em, x=round(x, 2), y=round(y, 2), duracao=.44, arco=0))
        c.k.som(mais(em, .32), 'passo', .68)
        if contar:
            cx, cy, k = c.m['cena']
            canto = c.p(cx + k * CASA[0] * col, cy + k * CASA[1] * 2)
            c.peca(f'cena-casa-{col}', 'casa-escolhida', *canto, k*c.e, de=em, seca=True)
    mover.extend(salto(x, y, x, y, 50*c.e, pulo, .6))
    c.ator('gato', 0, 2, mover=mover)
    c.k.som(pulo, 'sinal', .23)
    c.k.som(mais(pulo, .59), 'passo', .44)


def produzir():
    gerar()
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [
        dict(acao='escolher a distância no Andar', ilustracao='gaveta-numeros-2'),
        dict(acao='andar duas casas antes do pulo', ilustracao='ator-gato-3'),
        dict(acao='confirmar a entrega do projeto', ilustracao='verificar-janela-5'),
    ]
    a = T('este número no', -.31)
    b = T('conta comigo', -.08)
    d = T('seu gato quantas', -.1)
    e = T('agora é a sua vez', .02)

    c = estudio(k.cena(None, a, elenco=['helena']), AO_LADO, True)
    andar(c)
    partida(c, [T('anda e pula', -.21)], T('pula e foi', .08))
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('foi você quem', .03), 'comemorar', 1.24)
    k.gesto('helena', T('agora ele vai', .15), 'apresentar', 1.1)

    # O menu se abre sob o campo. A mão espera embaixo do menu, sem cobrir os quadrados.
    c = estudio(k.cena(a, b), CHEIA)
    c.ator('gato', 0, 2)
    abre, escolhe = T('toco no número', .15), T('escolhi o dois', .12)
    troca = mais(escolhe, .12)
    andar(c, troca)
    numero = c.p(431, 219)
    menu(c, abre, troca)
    c.peca('contorno-um', 'contorno-redondo', *c.p(371, 159), c.e, de=T('este número no', .05), ate=abre, seca=True)
    c.mao(T('eu toco no número', -.65), (abre, numero, True),
          (mais(abre, .63), c.p(327, 456), False), (escolhe, c.p(334, 345), True),
          sai=mais(escolhe, .15), fora=(1020, 1080))
    c.plano('detalhe', 'bloco-comecar', *quadro(k, *c.p(416, 253), 630))

    c = estudio(k.cena(b, d), CHEIA, True)
    c.peca('bloco-dois', 'oi-gato-andar-dois', *c.p(153, 181), c.e, seca=True)
    c.peca('contorno-iniciar', 'contorno-redondo', *c.p(730, 164), .58*c.e,
           de=b, ate=mais(b, .73), seca=True)
    c.mao(b, (mais(b, .68), c.p(765, 199), True), sai=mais(b, .74), fora=(1460, 845))
    partida(c, [T('uma casa duas', .08), T('duas casas', -.03)], T('e o pulo', .04), True)
    c.plano('proximo', 'ator-gato', *quadro(k, *c.p(993, 349), 690))

    c = k.cena(d, e, elenco=['helena'])
    lisa(c)
    c.plano('medio-da-professora', 'helena', 1.85, 960, 341, atores=[('helena', 960, 62, 1.16)])
    k.gesto('helena', T('e o seu gato', .05), 'escuta', 1.15)
    k.gesto('helena', T('mostra nos dedos', .04), 'mao-pare')

    # A escolha volta ao 1 da entrada. Mostrar o envio sem simular que foi enviado.
    c = estudio(k.cena(e, None, antes=T('mostra nos dedos', .1), elenco=['helena']), AO_LADO)
    c.ator('gato', 0, 2)
    andar(c)
    k.gesto('helena', T('agora é a sua vez', .33), 'apresentar', 1.22)
    verde = T('toque na bandeira', .15)
    mudou = T('mudou de ideia', .1)
    envia = T('toque em enviar meu', -.18)
    confirma = T('vai aparecer uma', .02)
    fim = dict(T('você toca em enviar', .1), fim=True)
    c.peca('contorno-um', 'contorno-redondo', *c.p(371, 159), c.e, de=T('escolha o número', -.1), ate=verde, seca=True)
    c.peca('contorno-verde', 'contorno-redondo', *c.p(730, 164), .58*c.e, de=verde, ate=mudou, seca=True)
    menu(c, mudou)
    c.peca('verificar-envio', 'botao-enviar', 1008, 855, 1, de=envia, entrada='crescer')
    c.peca('verificar-sombra', 'sombra-envio', *c.p(0, 0), c.e, de=confirma, ate=fim, seca=True)
    c.peca('verificar-janela', 'confirmar-projeto', *c.p(208, 215), c.e, de=confirma, ate=fim, seca=True)
    c.mao(mais(confirma, -1.03), (mais(confirma, -.14), (1058, 905), True),
          (mais(fim, -.49), c.p(910, 522), True), sai=mais(fim, -.4), fora=(1680, 1100))
    k.gesto('helena', mais(envia, .35), 'apontar-d', 1.25, 'verificar-envio-5')
    c.plano('conjunto', 'helena', ate=confirma)
    c.plano('proximo', 'verificar-janela', *quadro(k, *c.p(640, 410), 1100), de=confirma, ate=fim)
    c.plano('conjunto', 'helena', de=fim)
    k.fechar(ID)


if __name__ == '__main__':
    produzir()
