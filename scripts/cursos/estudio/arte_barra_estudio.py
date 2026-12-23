"""Moldura do StudioBlockView expandido. Origem (0,0) no editor interno 1280 × 800.
O aluno encontra os comandos nas duas faixas da mesma tela, mesmo durante a aproximação.
"""
from arte_cena_viva import curvas, grava

AZUL = '#1b56f5'
TINTA = '#0f1e39'
# Medidas no player kids, relativas ao canto superior esquerdo do editor.
VERIFICAR = (1130, 829, 136, 32)
ENVIAR = (1118, -40, 162, 28)
CONFIRMAR = (794, 586, 81, 28)


def caixa(x, y, w, h, r, cor, borda='none', esp=1):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
            f'fill="{cor}" stroke="{borda}" stroke-width="{esp}"/>')


def letra(s, x, y, tam=16, peso=800, cor=TINTA, familia='Baloo', centro=False):
    d, w, *_ = curvas(s, familia, peso, tam=tam)
    return f'<path transform="translate({x-w/2 if centro else x:.2f} {y})" d="{d}" fill="{cor}"/>'


def icone(x, y, d, cor=TINTA):
    return (f'<path transform="translate({x} {y})" d="{d}" stroke="{cor}" stroke-width="1.6" '
            'fill="none" stroke-linejoin="round" stroke-linecap="round"/>')


AVIAO = 'M1 6L15 1 10 15 7 9Z M7 9L15 1'
VOLTA = 'M2 1V6H7 M2 6A6 6 0 1 1 2 11'
REDUZIR = 'M1 6H6V1 M6 6L1 1 M15 10H10V15 M10 10L15 15'


def botao(dim, titulo, figura='', azul=True):
    x, y, w, h = dim
    cor = 'white' if azul else TINTA
    return (caixa(x, y+4, w, h, h/2, '#1646bd' if azul else '#bccade')
            + caixa(x, y, w, h, h/2, AZUL if azul else '#e8eef6')
            + (icone(x+10, y+h/2-8, figura, cor) if figura else '')
            + letra(titulo, x+w/2+(11 if figura else 0), y+h/2+5, 15 if azul else 14,
                    800 if azul else 700, cor, 'Baloo' if azul else 'Nunito', True))


def moldura(nome, n, envio=False):
    """`n`: quantos objetivos a parte tem. `envio`: a última parte mostra Enviar meu projeto."""
    recuo = 0 if envio else 170
    borda = (caixa(0, 0, 1354, 1002, 44, '#101c38') + caixa(6, 6, 1342, 990, 39, '#354775')
             + caixa(13, 13, 1328, 976, 31, '#101c38') + caixa(20, 20, 1314, 962, 25, 'white'))
    topo = (letra('Seu projeto no Estúdio', 0, -20, 18)
            + botao((910+recuo, -40, 106, 28), 'Recomeçar', VOLTA, False)
            + botao((1024+recuo, -40, 86, 28), 'Reduzir', REDUZIR, False)
            + (botao(ENVIAR, 'Enviar meu projeto', AVIAO) if envio else ''))
    faixa = (caixa(0, 816, 1280, 64, 20, '#d5dfed') + caixa(0, 812, 1280, 64, 20, 'white', '#d5dfed', 2)
             + ''.join(f'<circle cx="22" cy="844" r="{r}" stroke="{AZUL}" fill="none" stroke-width="1.5"/>' for r in (7,4,1))
             + letra('Objetivos do projeto', 38, 850, 18) + letra(f'0 de {n} cumpridos', 220, 849, 13, 600, TINTA, 'Nunito')
             + icone(338, 839, 'M0 2L5 7 10 2') + botao(VERIFICAR, 'Verificar projeto'))
    grava('estudio-' + nome, borda + '<g transform="translate(37 77)">' + topo
          + caixa(-1, -1, 1282, 802, 20, 'white', '#d5dfed') + faixa + '</g>', 1354, 1002)


def gerar_barras():
    for nome, n, envio in [('p2', 1, False), ('p3', 3, False), ('p4', 3, True), ('dois', 2, False), ('dois-envio', 2, True), ('um-envio', 1, True)]:
        moldura(nome, n, envio)
    for nome, (x, y, w, h) in [('verificar', VERIFICAR), ('enviar', ENVIAR), ('confirmar', CONFIRMAR)]:
        anel = caixa(6, 6, w+16, h+19, 23, 'none', '#fff', 10) + caixa(6, 6, w+16, h+19, 23, 'none', '#ffac0a', 6)
        grava('foco-'+nome, anel, w+28, h+31)
    for estado in ['convite', 'gravando', 'texto', 'vazio']:
        grava('janela-'+estado, janela(estado), 512, 440)
    grava('escurecer-estudio', '<g opacity=".45">'+caixa(0, 0, 1314, 962, 25, '#121728')+'</g>', 1314, 962)


def janela(estado):
    # Mesmo cartão do StudioBlockView. O texto é um exemplo, nunca uma gravação de aluno.
    gravando = estado == 'gravando'
    escrito = estado == 'texto'
    microfone = estado != 'vazio'
    voz = 'M5 4A3 3 0 1 1 11 4V8A3 3 0 1 1 5 8Z M2 7A6 6 0 0 0 14 7 M8 13V16'
    ouvir = 'M1 6H4L8 2V14L4 10H1Z M11 5Q14 8 11 11 M13 3Q18 8 13 13'
    a = (caixa(0, 0, 512, 440, 18, 'white')
         + letra('Enviar o seu projeto?', 20, 36, 18)
         + icone(472, 21, 'M2 2L13 13 M13 2L2 13')
         + caixa(0, 58, 512, 1, 0, '#dae1ec')
         + letra('A equipe vai receber o seu projeto do jeito que está agora. Você pode', 20, 92, 14, 600, '#475972', 'Nunito')
         + letra('continuar editando e enviar de novo quando quiser.', 20, 112, 14, 600, '#475972', 'Nunito')
         + letra('Como foi montar o seu jogo?', 20, 165, 19)
         + letra('(opcional)', 283, 165, 14, 600, '#475972', 'Nunito')
         + caixa(20, 190, 472, 78, 16, '#e8eef6', AZUL if escrito else '#9cacc3', 1.5)
         + letra('Eu gostei do pulo!' if escrito else 'Se quiser, conte o que achou da brincadeira.',
                 32, 214, 15, 600, TINTA if escrito else '#475972', 'Nunito')
         + caixa(0, 370, 512, 1, 0, '#dae1ec')
         + botao((330, 392, 72, 28), 'Cancelar', '', False)
         + '<g opacity="'+('.45' if gravando else '1')+'">'+botao((410,392,81,28),'Enviar',AVIAO)+'</g>')
    if not gravando:
        a += caixa(354,135,48,48,24,'#e8eef6') + icone(370,151,ouvir)
    if microfone:
        a += (caixa(20,279,108,48,24,'#1646bd') + caixa(20,275,108,48,24,AZUL)
              + letra('Parar' if gravando else 'Falar', 68, 305, 17, 800, 'white'))
        if gravando:
            a += (caixa(43,292,14,14,2,'white')+caixa(141,295,9,9,5,'#df4343')
                  + letra('0:01 de 1:00', 160, 304, 14, 600, TINTA, 'Nunito')
                  + caixa(250,296,64,8,4,'#e8eef6') + caixa(250,296,39,8,4,AZUL)
                  + letra('Pode falar.', 21, 347, 14, 600, '#475972', 'Nunito'))
        else:
            a += icone(42,291,voz,'white')
        if escrito:
            a += (botao((140,281,90,36),'Ouvir',ouvir,False)
                  + letra('Confira se ficou certo. Se não ficou, fale de novo ou arrume o texto.', 21, 347, 14, 600, '#475972', 'Nunito'))
    return a


if __name__ == '__main__':
    gerar_barras()
