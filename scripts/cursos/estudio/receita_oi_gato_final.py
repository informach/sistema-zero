"""Oi, Gato! · parte 4. Rode com python -B scripts/cursos/estudio/receita_oi_gato_final.py."""
from arte_barra_estudio import CONFIRMAR, ENVIAR, gerar_barras
from arte_cena_viva import CASA
from arte_oi_gato_final import gerar
from receita_cena_viva import AO_LADO, CHEIA, GUIA, ClipeJogo, T, lisa, mais, quadro, salto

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
    gerar_barras()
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

    # A moldura acompanha o editor. O zoom aproxima a região inteira, sem tirar o botão do lugar.
    c = k.cena(e, None, antes=T('mostra nos dedos', .1), elenco=['helena']).montar(AULA, GUIA, 'praia', parte=4)
    lisa(c)
    c.parte('bloco-comecar', 'oi-gato-bloco-00-comecar')
    c.parte('bloco-pular', 'oi-gato-bloco-02-pular')
    andar(c)
    k.gesto('helena', T('agora é a sua vez', .33), 'apresentar', 1.22)
    abre = T('escolha o número', -.06)
    escolhe = mais(abre,.96)
    verde = T('toque na bandeira', .8)
    mudou = T('mudou de ideia', .44)
    fecha = T('quando ficar do seu', -.16)
    envia = T('toque em enviar meu', -.27)
    confirma = T('como foi montar', .03)
    fim = dict(T('toque em enviar', -.32, 2), fim=True)
    c.peca('contorno-um', 'contorno-redondo', *c.p(371,159), c.e, de=mais(abre,-.73), ate=abre, seca=True)
    menu(c, abre, escolhe)
    c.peca('contorno-verde', 'contorno-redondo', *c.p(730,164), .58*c.e, de=mais(verde,-.68), ate=mais(verde,.18), seca=True)
    c.parte('selo-rodando','oi-gato-selo-rodando',de=verde)
    partida(c, [mais(verde,.08)], mais(verde,.55))
    x, y, *_ = c.m['oi-gato-menu-casas']
    c.peca('gaveta-troca', 'oi-gato-escolha', *c.p(x,y), c.e, de=mudou, ate=fecha, seca=True)
    enviar = c.foco('enviar', ENVIAR, envia, confirma)
    c.peca('verificar-sombra','escurecer-estudio',*c.p(-17,-57),c.e,de=confirma,seca=True)
    falar, parar = T('toque em falar', .46), T('toque em parar', .69)
    texto = T('o que você falou', .53)
    vazio = T('deixar a caixinha', .08)
    for id, estado, de, ate in [('janela','convite',confirma,falar), ('gravando','gravando',falar,parar),
                                ('espera','convite',parar,texto), ('resposta','texto',texto,vazio),
                                ('opcional','vazio',vazio,None)]:
        c.peca('verificar-'+id,'janela-'+estado,*c.p(384,194),c.e,de=de,ate=ate,seca=True)
    x,y,w,h = CONFIRMAR
    c.peca('verificar-foco','foco-confirmar',*c.p(x-14,y-14),c.e,de=T('pra mandar o jogo',.05),seca=True)
    c.mao(T('agora é a sua vez',.35), (abre,c.p(431,219),True), (escolhe,c.p(219,342),True),
          (verde,c.p(765,199),True), (mudou,c.p(431,219),True),
          (mais(mudou,.66),c.p(448,461),False), (fecha,c.p(665,467),True),
          (mais(confirma,-.06),enviar,True), (mais(confirma,.74),c.p(930,632),False),
          (falar,c.p(467,498),True), (mais(falar,.64),c.p(546,576),False),
          (parar,c.p(467,498),True), (mais(parar,.73),c.p(940,688),False),
          (fim,c.p(x+w*.76,y+h*.72),True), sai=mais(fim,.24), fora=(1410,1110))
    c.plano('conjunto','helena',ate=mais(envia,-.63))
    c.plano('proximo','contorno-enviar',*quadro(k,*c.p(1058,74),640),de=envia,ate=confirma,entra=.6)
    # A câmera fica parada nas mudanças de estado do formulário.
    for alvo, de, ate in [('janela',confirma,falar),('gravando',falar,parar),
                          ('espera',parar,texto),('resposta',texto,vazio),('opcional',vazio,None)]:
        c.plano('proximo','verificar-'+alvo,*quadro(k,*c.p(640,414),808),de=de,ate=ate)
    k.fechar(ID)


if __name__ == '__main__':
    produzir()
