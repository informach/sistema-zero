"""Gera o PDF localmente após bun install. Requer Python, reportlab e fonttools."""
from pathlib import Path

from fontTools.ttLib import TTFont as Fonte
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

raiz = Path(__file__).resolve().parents[4]
curso = raiz / 'docs/aulas-interativas/pais/pensar-tambem-se-treina'
largura, altura = A4
azul, verde, tinta, cinza = '#063579', '#006A70', '#132444', '#445877'
gelo, menta, amarelo, branco = '#EFF5FF', '#DCF6F0', '#FFD45C', '#FFFFFF'


def registrar(nome, familia, peso):
    from io import BytesIO
    arquivo = next((raiz / 'node_modules/.bun').glob(
        f'@fontsource+{familia}@*/node_modules/@fontsource/{familia}/files/{familia}-latin-{peso}-normal.woff'
    ))
    fonte = Fonte(arquivo)
    fonte.flavor = None
    ttf = BytesIO()
    fonte.save(ttf)
    ttf.seek(0)
    pdfmetrics.registerFont(TTFont(nome, ttf))


registrar('Titulo', 'baloo-2', 800)
registrar('Corpo', 'nunito', 400)
registrar('Forte', 'nunito', 800)
pdf = canvas.Canvas(str(curso / 'apostila.pdf'), pagesize=A4, invariant=1)
pdf.setTitle('Pensar também se treina | Caderno da família')
pdf.setAuthor('Sistema Zero')


def caixa(x, y, w, h, cor, raio=13):
    pdf.setFillColor(HexColor(cor))
    pdf.roundRect(x, altura-y-h, w, h, raio, stroke=0, fill=1)


def texto(x, y, s, tam=14, cor=tinta, fonte='Corpo', limite=510, entre=None):
    pdf.setFillColor(HexColor(cor))
    pdf.setFont(fonte, tam)
    for linha in simpleSplit(s, fonte, tam, limite):
        pdf.drawString(x, altura-y, linha)
        y += entre or tam * 1.32
    return y


def campo(chave, rotulo, y, h=44):
    fim = texto(43, y, rotulo, 13.5, azul, 'Forte')
    assert fim < y+21, rotulo
    pdf.acroForm.textfield(
        name=chave, tooltip=rotulo, x=43, y=altura-y-h-9, width=509, height=h,
        fillColor=HexColor('#F5F9FF'), textColor=HexColor(tinta),
        borderColor=HexColor('#A5B9D5'), borderWidth=.65,
        fontSize=12, maxlen=135 if h < 50 else 200, fieldFlags='multiline doNotScroll'
    )


def cabecalho(n, rotulo, titulo):
    pdf.bookmarkPage(str(n))
    pdf.addOutlineEntry(titulo, str(n))
    texto(43, 51, 'SISTEMA ZERO', 16, azul, 'Titulo')
    texto(170, 50, 'CADERNO DA FAMÍLIA', 10, verde, 'Forte')
    caixa(448, 31, 104, 27, menta)
    texto(463, 49, rotulo, 10.3, verde, 'Forte')
    caixa(43, 786, 509, 1, '#D0DBEF', 0)
    texto(43, 808, 'Pensar também se treina', 11, cinza, 'Forte')
    texto(490, 808, f'{n:02}  /  10', 11, cinza, 'Forte')


def aviso(y, titulo, conteudo):
    caixa(43, y, 509, 92, menta)
    texto(59, y+25, titulo, 14, verde, 'Forte')
    fim = texto(59, y+48, conteudo, 13, tinta, limite=475, entre=17)
    assert fim <= y+102, conteudo


def desenho():
    # Duas rotas até a mesma estrela, desenhadas em vetor.
    pdf.setLineCap(1)
    for pontos, cor in [([(74,335),(74,302),(210,302),(210,335),(386,335),(386,300),(509,300)],branco),
                        ([(74,335),(148,335),(148,362),(456,362),(456,300),(509,300)],amarelo)]:
        pdf.setStrokeColor(HexColor(cor))
        pdf.setLineWidth(5)
        pdf.setLineJoin(1)
        p = pdf.beginPath()
        p.moveTo(pontos[0][0],altura-pontos[0][1])
        for x,y in pontos[1:]:
            p.lineTo(x,altura-y)
        pdf.drawPath(p)
    caixa(62,323,24,24,amarelo,12)
    p = pdf.beginPath()
    p.moveTo(509,altura-270)
    for x,y in [(517,289),(539,291),(523,305),(527,327),(509,316),(490,327),
                (494,305),(478,291),(500,289)]:
        p.lineTo(x,altura-y)
    p.close()
    pdf.setFillColor(HexColor(amarelo))
    pdf.drawPath(p,fill=1,stroke=0)


cabecalho(1,'5 A 17 ANOS','Como usar este caderno')
caixa(34,85,527,315,azul,22)
texto(60,158,'Pensar também',46,branco,'Titulo')
texto(60,207,'se treina',46,amarelo,'Titulo')
texto(61,248,'Oito experiências para fazer em família',19,branco,'Forte')
desenho()
texto(43,449,'Comece com uma pergunta',25,azul,'Titulo')
texto(43,484,'“O que você gostaria que ficasse um pouco mais fácil?”',17,verde,'Forte')
texto(43,522,'Ouça a resposta. Escolham uma das experiências, combinem uma ajuda e voltem ao assunto outro dia. Vale repetir uma página ou pular direto para o plano da família.',15)
for i,(titulo,desc) in enumerate([('02 a 08','Uma página de prática para cada uma das sete primeiras aulas.'),
                                ('09','Adaptações por idade e maneiras de oferecer apoio.'),
                                ('10','Um plano em branco para usar a partir da oitava aula.')]):
    texto(43,616+30*i,titulo,13,verde,'Forte')
    texto(122,616+30*i,desc,13,limite=426)
texto(43,728,'Para escrever, baixe o PDF, abra em um leitor de formulários e salve uma cópia. Também dá para imprimir. Evite nomes e dados pessoais. As anotações ficam com vocês.',12.5,cinza)
pdf.showPage()

paginas = [
 ('Uma cena, dois olhares','Debinha trouxe o caderno e perguntou o que faltava. “Não presta atenção” é uma interpretação. Que descrição a Debinha reconheceria?',
  'Escolha uma rotina. Observe uma ocasião que correu bem e outra que trouxe dificuldade. Peça à criança que mostre o que percebeu. Se só tiver uma cena, comece por ela.',
  ['O que a criança queria fazer?','O que vi ou ouvi, sem adivinhar o motivo?','O que estava diferente quando foi mais fácil?'],
  'Ao ouvir uma promessa de melhora','Pergunte o que mudou, com o que foi comparado e se o resultado foi conferido depois. Um registro de prática não mede inteligência.'),
 ('O que a tarefa pede?','Para preparar a mochila, é preciso lembrar o que buscar, resistir às distrações e mudar o plano se um material estiver faltando.',
  'Experimente uma mudança de cada vez. Se uma palavra é nova, explique. Se há passos demais, desenhe a sequência. Observe a diferença e peça a opinião da criança.',
  ['Em que momento ficou difícil?','Quais são duas explicações possíveis?','Que apoio vamos experimentar? Como saberemos se ajudou?'],
  'Três funções que trabalham juntas','Controle inibitório ajuda a pausar. Memória de trabalho mantém uma informação em uso. Flexibilidade ajuda a mudar a estratégia.'),
 ('A regra secreta','Um botão redondo e azul vale. Um quadrado vermelho não vale. Será que entram os objetos azuis ou os objetos redondos?',
  'Escolham um objeto que separe as duas regras. Antes de testar, digam o que cada regra prevê. Quem inventou a regra responde se vale. Depois, troquem de papel.',
  ['Que objeto vamos testar?','Pela primeira regra, o que acontece? E pela segunda?','Qual hipótese sobrou? Que outra pergunta vale fazer?'],
  'Uma solução possível','Um quadrado azul vale pela cor, mas não pela forma redonda. Um círculo vermelho faz o teste inverso. Mais de uma regra pode explicar poucos exemplos.'),
 ('Cabeças e patas','Há seis animais no cercado, todos galinhas ou vacas. Contamos dezesseis patas. Quantas vacas há? Comecem com seis tampinhas.',
  'Separem palitos para representar as patas. Se faltar uma ideia, mostre como colocar duas patas na primeira tampinha. Se estiver difícil, usem três animais e oito patas.',
  ['Como representamos os animais?','O que mudou quando trocamos uma galinha por uma vaca?','Quantas cabeças e quantas patas há na nossa resposta?'],
  'Confiram juntos depois de tentar','Seis galinhas dariam 12 patas. Faltam 4. Cada troca acrescenta 2. Com 2 vacas e 4 galinhas, temos 16 patas. Na versão menor, 1 vaca e 2 galinhas.'),
 ('Uma ideia que dá para testar','Um tabuleiro de seis casas já permite experimentar uma regra. Antes de desenhar mais casas, vale descobrir se outra pessoa entende como jogar.',
  'Façam uma versão pequena. Peçam a alguém de confiança para jogar uma vez. Perguntem onde houve dúvida. Quem criou escolhe uma mudança. Joguem de novo.',
  ['O que precisa funcionar na primeira versão?','Qual foi a dúvida de quem jogou?','O que mudou no novo teste? Que ideia fica para depois?'],
  'Compartilhar é uma escolha','Mostrar só em casa já permite explicar e ouvir. Antes de publicar, combinem quem pode ver e confiram se o jogo expõe dados pessoais.'),
 ('O preço que cabe','O mesmo livro custa R$ 38 mais R$ 14 de frete ou R$ 49 com retirada grátis na loja. Dedé tem R$ 80 e quer guardar R$ 30 para o lanche da excursão.',
  'Façam as contas lado a lado. Sem dinheiro, usem seis fichas. Um adesivo custa duas fichas e uma bola custa cinco. Experimentem as escolhas em outra ordem.',
  ['Qual é o preço total de cada opção?','Quanto sobra? A segunda escolha ainda cabe?','Se surgir uma oferta, o que vamos fazer antes de decidir?'],
  'Confiram juntos depois de tentar','Os totais são R$ 52 e R$ 49. Só o segundo cabe nos R$ 50 que sobram, e ainda fica R$ 1. Na loja de brincadeira, os dois itens juntos custam 7 fichas.'),
 ('A estratégia em outro lugar','Dividir o jogo em missões ajudou o Dedé. No trabalho em grupo, ele propôs dividir a pesquisa também. Na véspera, ninguém tinha juntado as partes.',
  'Escolham uma ideia que já ajudou. Experimentem em outra situação. Vejam o que precisa mudar. Depois de alguns dias, voltem à experiência para saber se ainda ajuda.',
  ['Como fizemos da primeira vez?','Onde mais tentamos? Quem lembrou da ideia?','O que precisou mudar? O que aconteceu depois?'],
  'O detalhe que fez diferença','Uma adaptação possível é combinar quem junta as partes e quando. Uma pista do adulto também vale. Anotem que ajuda foi usada.')
]
for i,(titulo,caso,acao,rotulos,dica,nota) in enumerate(paginas,1):
    cabecalho(i+1,f'AULA  0{i}',titulo)
    texto(43,117,titulo,30,azul,'Titulo')
    caixa(43,144,509,101,gelo)
    assert texto(60,174,caso,14.5,tinta,'Forte',472) < 257
    texto(43,282,'Experimentem juntos',19,verde,'Titulo')
    assert texto(43,307,acao,14,limite=504) <= 390
    for j,rotulo in enumerate(rotulos):
        campo(f'a{i}_{j+1}',rotulo,404+j*91)
    aviso(678,dica,nota)
    pdf.showPage()

cabecalho(9,'APOIO','Escolher o apoio')
texto(43,115,'Como oferecer ajuda',30,azul,'Titulo')
texto(43,148,'Comece pelo que a criança já consegue fazer. As idades a seguir são exemplos. Você pode usar desenhos, fala, gestos ou escrita em qualquer uma delas.',14)
# As seis faixas das crianças no Guia de Perfis Pedagógicos (Faísca a Visionário), com o apoio de
# "Planejamento e memória" de cada uma. A idade orienta a oferta; a observação orienta o apoio.
faixas=[
 ('5 e 6 anos','Mostre duas figuras ou dois objetos e deixe apontar o que vem primeiro. Façam a primeira tentativa juntos.'),
 ('7 e 8 anos','Desenhem as etapas e deixe a criança marcar o que já fez. Ofereça duas escolhas de caminho.'),
 ('9 e 10 anos','Usem um quadro simples com fazer, fazendo e feito. Faça junto a primeira divisão do trabalho.'),
 ('11 e 12 anos','Ajude a passar da ideia grande para uma primeira versão pequena. Combinem uma hora para retomar.'),
 ('13 e 14 anos','Acompanhe por entregas pequenas. Pergunte antes de ajudar e anotem juntos o que ficou pendente.'),
 ('15 a 17 anos','Peça licença para participar. Ofereça ouvir um ensaio ou testar um plano e respeite as anotações pessoais.')]
for j,(idade,exemplo) in enumerate(faixas):
    y=200+j*78
    caixa(43,y,509,70,gelo if j%2==0 else '#F4F8FC')
    texto(59,y+24,idade,14,azul,'Forte')
    assert texto(59,y+44,exemplo,12.5,tinta,limite=475,entre=16) < y+78
aviso(678,'Quando procurar apoio','Se as dificuldades forem frequentes, trouxerem sofrimento ou atrapalharem a rotina, converse com a escola e a equipe de saúde. Um jogo não faz diagnóstico.')
pdf.showPage()
cabecalho(10,'AULA  08','Nosso plano da semana')
texto(43,113,'Nosso plano da semana',30,azul,'Titulo')
texto(43,149,'Preencham juntos. Escolham uma única situação e marquem uma data para revê-la. Ajustem o plano se a rotina mudar.',14.5)
for j,q in enumerate(['O que queremos facilitar?','Quando isso acontecer, o que vamos tentar?','O que a criança escolheu fazer?','Qual ajuda o adulto vai oferecer ou deixar por perto?','Quando vamos conversar de novo?','O que aconteceu e com que ajuda?','Vamos manter, mudar ou parar? Por quê?']):
    campo(f'plano_{j+1}',q,216+j*80,40)
pdf.showPage()
pdf.save()
