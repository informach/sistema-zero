"""Cena, atuação, pausas e último quadro dos 28 clipes da Educação financeira do Realizador.

Um só conjunto de dados alimenta três saídas: o Na tela de cada parte em roteiros/curso.json (montado por
aplicar_revisao_20261222.py), os storyboards aula-NN.storyboard.md e o cenas.json (gerar_storyboards.py).
A fala não mora aqui: cada âncora é um trecho exato de roteiros/curso.json, e os dois scripts recusam âncora
que não esteja na fala. Entender para aplicar (18 anos ou mais): a cena parte de uma situação real de adulto,
mostra o dado, a decisão e a aplicação; a câmera fica parada enquanto há número para ler; personagem só quando
ajuda. O Zappy entra em cinco clipes: na abertura do curso (1.1) e, em outros quatro, como contraponto que diz o
engano comum de um exemplo próprio do vídeo, nunca do Faça você, ou pergunta como conferir; a Helena responde pelo
nome. André e Débora, as versões adultas do Dedé e da Debinha, dizem uma frase de adulto (decisão, dúvida prática
ou atalho tentador) em sete clipes, no máximo um por aula, nunca no clipe do Zappy, na abertura ou na pausa. A
fala de cada um é uma frase inteira da fala do clipe, e a pose `falando` marca a frase que a voz deles substitui
na montagem (zappy_no_video.py).
"""

K = 'olitef-realizador-fundamentos-'

NOMES = {'helena': 'Helena', 'andre': 'André', 'debora': 'Débora', 'zappy': 'Zappy'}

CENARIOS = {
    'estudio-debora': 'quitinete de Débora com a mesa de trabalho, o notebook e um painel lateral para barras e cartões',
    'distribuidora': 'mesa de André no escritório da distribuidora, com o celular desenhado e o painel do extrato',
    'apartamento-andre': 'sala do apartamento que André divide com o colega, com caixas de mudança e o painel de comparação',
    'escrivaninha-andre': 'escrivaninha de André no quarto, com o notebook da planilha e o calendário do mês',
    'mercado-bairro': 'corredor de um mercado de bairro e, no painel, o mapa desenhado até o atacado',
    'mesa-trabalho-debora': 'mesa de trabalho de Débora com o computador velho, o calendário e a barra da meta',
    'cozinha-andre': 'cozinha do apartamento de André com o contracheque na mesa e a barra do salário',
    'planilha-divida': 'tela desenhada da planilha de duas colunas, com o notebook de André na borda',
    'loja-notebook': 'loja de eletrônicos com a etiqueta do notebook e o calendário das parcelas',
    'quitinete-cesta': 'cozinha da quitinete de Débora com a cesta do mês e a balança dos pesos',
    'sala-noticia': 'pausa do trabalho de André, com o celular da notícia, a mesa do Copom desenhada e a escala das taxas',
    'mapa-cidade': 'mapa desenhado da cidade de André com o painel do PIB e a régua dos fatores',
    'extrato-reserva': 'mesa de Débora com o extrato desenhado e as duas colunas do painel',
    'calendario-caucao': 'mesa de André com o calendário do mês, a chave do apartamento novo e os três cofres do painel',
    'simulador-renda-fixa': 'tela desenhada do simulador com o cadeado, o ponteiro e a régua dos fatores',
    'anuncio-cdi': 'anúncio desenhado no celular de André e a escala de taxas na bancada',
    'agencia-poupanca': 'agência genérica com o calendário de março e abril e a caderneta',
    'rua-governo': 'rua com escola, hospital, estrada e um prédio de governo sem bandeira, ao lado das duas linhas de parcelas',
    'corretora-tela': 'tela desenhada da corretora com os cartões dos produtos e as setas até os emissores',
    'painel-escudo': 'painel do escudo do FGC com a régua do limite e os grupos de instituições',
    'tela-acoes': 'tela desenhada da corretora com a linha da cotação e o caixa da operação',
    'bolsa-placar': 'mercado organizado que vira painel desenhado, com o placar do índice e as fichas dos fundos',
    'restaurante-trabalho': 'restaurante perto do trabalho de Débora, com a fila de pratos e o extrato ao lado',
    'estacionamento-moto': 'estacionamento da distribuidora com a moto antiga e a linha do tempo de dois anos',
    'reuniao-online': 'mesa de Débora com a chamada de vídeo, as duas lojas e o celular desenhado',
    'sala-selecao': 'sala de um processo seletivo, com o cartão da questão, um lápis e a linha dos dois anos',
}


# voz: André ou Débora, quando a âncora é a fala deles;
# tom: direção de voz da lista da casa para a fala que não é alegre (objeção, desânimo, plano), em zappy_no_video.tom()
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None, tom=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz, tom=tom)


def ESCUTA(ancora, plano, imagem, segundos, funcao, alvo, atuacao='Helena `escuta`, boca em repouso', plano_alvo=None):
    return L(ancora, plano, imagem + f' **Pausa de {segundos} s.**', atuacao, 'tudo', funcao, alvo, 'lugar vazio pulsando',
             pose='escuta', pausa=segundos, plano_alvo=plano_alvo)


def ZAPPY(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo='aparecer', pose='pensar'):
    return L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=pose, zappy='falando')


def VOZ(quem, ancora, imagem, atuacao, fica, funcao='a decisão de adulto', tom='[confident, clear, unhurried voice]'):
    return L(ancora, 'médio', imagem, atuacao, fica, funcao, quem, 'troca de estado', voz=quem, tom=tom)


def CASO(ancora, imagem, alvo, mecanismo='aparecer'):
    return L(ancora, 'comparação', imagem, 'Helena sai do quadro; câmera parada', 'painel', 'nova situação', alvo, mecanismo)


AULAS = {
1: dict(
    objetivo='Reconhecer as três funções do dinheiro, separar a reserva antes de testar uma proposta e calcular o saldo de hoje sem o limite e sem a fatura.',
    bncc='EM13MAT203 · EM13CO08 em parte',
    faca='Como no vídeo: prever quais impressões cabem, montar o orçamento com o espaço e uma impressão, calcular o teto da impressão com o espaço mais caro e escolher a decisão que preserva a reserva. Agora outro caso: prever se o saldo próprio paga duas faturas, marcar só os lançamentos realizados, calcular o saldo da sexta e explicar por que o limite fica fora.',
    clipes={
    K + 'a01-p01': dict(
        elenco=['helena', 'debora', 'zappy'], cenario='estudio-debora',
        objetos=['abertura-curso', 'desenho-comparar', 'desenho-testar', 'desenho-conferir', 'cesta-paes', 'meme-aluguel-paes', 'tres-funcoes', 'barra-projeto', 'cadeado-reserva', 'barra-mostra', 'cartao-espaco', 'cartao-fosca', 'cartao-brilhante', 'cartao-cafe', 'figurante-padeiro', 'figurante-proprietaria'],
        linhas=[
            L('Oi, eu sou a Helena', 'médio', 'Abertura do curso: Helena em plano médio, rosto no centro, sobre fundo verde-escuro do Realizador; atrás dela, cinco ícones aparecem um por vez, presos às palavras da fala: contracheque, chave de casa, cartão, uma corrente de dívida e um gráfico pequeno.', 'Helena `apresentar`, aceno inteiro', 'fundo', 'apresentar o curso', 'abertura-curso', 'aparecer', pose='apresentar'),
            L('Eu fico nas atividades, mas hoje vim dar um oi.', 'médio', 'O Zappy entra voando e pousa num canto da bancada, longe dos ícones, e fala.', 'Zappy fala; Helena sorri, de boca parada', 'ícones', 'apresentar o companheiro', 'abertura-curso', 'mover', pose='repouso', zappy='falando'),
            L('Você vai comparar propostas pelo custo total', 'comparação', 'Três desenhos entram um por vez, cada um quando é falado: duas barras lado a lado (comparar), uma alavanca que muda uma condição (testar) e uma seta que volta por outro caminho com um visto (conferir).', 'Helena `contar-dedos`, um a três', 'Zappy', 'o que a pessoa vai fazer', 'desenho-comparar', 'aparecer', pose='contar-dedos'),
            L('Primeiro você assiste, e depois é você quem testa no Faça você', 'médio', 'Os três desenhos se juntam num quadro do Faça você, sem nenhum caso da atividade.', 'Helena `apontar-d` para o quadro', 'desenhos', 'como as aulas funcionam', 'desenho-testar', 'separar e juntar', pose='apontar-d'),
            L('Vamos começar?', 'médio', 'A abertura sai da tela por fusão; o Zappy voa para fora.', 'Helena `apresentar`', 'fundo', 'passar para a história', 'abertura-curso', 'mover', pose='apresentar'),
            L('Débora trabalha como designer', 'conjunto', 'Quitinete de Débora: ela entrega, pela tela do notebook, a marca de uma padaria; o dono, figurante, aparece numa chamada de vídeo. Helena entra pela direita.', 'Helena `apresentar`; Débora, expressão `satisfeita`', 'quitinete', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('O dono propôs pagar com pão e café pelo mês inteiro', 'médio', 'Meme vetorial de 2 s: a dona do imóvel, figurante, recebe uma cesta de pães no lugar do boleto do aluguel e ergue uma sobrancelha.', 'Helena `pensar` e sorri', 'notebook', 'humor da situação', 'meme-aluguel-paes', 'troca de estado', pose='pensar'),
            ESCUTA('Por que não dá para pagar tudo com troca?', 'médio', 'O meme parado, a cesta de pães no ar.', 3, 'participação: explicar', 'meme-aluguel-paes'),
            L('por isso ele tem três funções', 'comparação', 'Três ícones aparecem um por vez, presos às palavras da fala: uma seta de troca (meio de troca), uma régua com R$ (unidade de conta) e um cofre com um calendário (reserva de valor).', 'Helena `contar-dedos`, um a três', 'painel', 'nomear a ideia', 'tres-funcoes', 'aparecer', pose='contar-dedos'),
            L('Num orçamento, a reserva sai primeiro', 'comparação', 'Barra do projeto de Débora, 2.400, em escala fixa: o trecho de 400 se separa e ganha um cadeado; o resto recebe o número 2.000.', 'Helena `apontar-d` para o cadeado', 'ícones', 'modelar', 'cadeado-reserva', 'separar e juntar', pose='apontar-d'),
            CASO('Agora a mostra de fotografia de uma associação de bairro', 'Fusão para a barra da associação, 820, na mesma escala; o trecho de 100 ganha o cadeado; o resto fica pontilhado, sem número.', 'barra-mostra', 'barra em escala fixa'),
            L('O espaço custa quatrocentos e vinte', 'comparação', 'O cartão do espaço, 420, encosta na barra pela esquerda, sem mostrar quanto sobra.', 'câmera parada', 'barra', 'dado fixo', 'cartao-espaco', 'mover'),
            L('a fosca, por duzentos e sessenta, ou a brilhante, por duzentos e noventa e cinco', 'comparação', 'Os cartões da fosca, 260, e da brilhante, 295, na mesma escala, lado a lado fora da barra; o café, 60, fica num canto, riscado de leve.', 'Helena volta, `pensar`', 'barra', 'abrir a hipótese', 'cartao-fosca', 'comparar lado a lado', pose='pensar'),
            ESCUTA('quais impressões cabem sem mexer na reserva?', 'comparação', 'Os dois cartões fora da barra, o trecho pontilhado e o cadeado, sem conta.', 4, 'passar a vez', 'barra-mostra'),
        ],
        termina='A barra de 820 com a reserva trancada, o cartão do espaço encostado e o trecho pontilhado sem número; a fosca e a brilhante ficam fora, lado a lado, sem conta.',
    ),
    K + 'a01-p02': dict(
        elenco=['helena', 'andre'], cenario='distribuidora',
        objetos=['cracha-distribuidora', 'celular', 'caixa-saldo', 'etiqueta-limite', 'folha-fatura', 'cartao-debito', 'cartao-credito', 'seta-pix', 'predio-banco-central', 'calendario-semana', 'extrato-caso'],
        linhas=[
            L('André começou no primeiro emprego com carteira assinada', 'conjunto', 'Mesa de André na distribuidora, com crachá e camisa polo da empresa; o celular desenhado vibra com o aviso do salário, sem marca de banco. Helena entra pela esquerda.', 'Helena `apresentar`; André olha o celular, expressão `curiosa`', 'escritório', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('três números: saldo, mil e oitocentos reais', 'detalhe', 'A tela do celular, ampliada: saldo 1.800 numa caixa, limite 1.500 numa etiqueta ao lado e a fatura 900 numa folha com a data da semana seguinte.', 'câmera parada', 'escritório', 'mostrar os números', 'caixa-saldo', 'aparecer'),
            ESCUTA('Qual desses números é dinheiro dele?', 'detalhe', 'Os três números parados, lado a lado.', 3, 'participação: prever', 'caixa-saldo'),
            L('O limite é crédito', 'comparação', 'A etiqueta do limite se separa da caixa e fica presa por uma corrente ao prédio de um banco ao fundo, com o rótulo crédito; a folha da fatura vai para o calendário.', 'Helena `apontar-d` para a corrente', 'caixa de 1.800', 'nomear a ideia', 'etiqueta-limite', 'trajeto', pose='apontar-d'),
            L('No débito, a compra sai do saldo na hora', 'comparação', 'Dois cartões lado a lado: o de débito tira um bloco da caixa na hora; o de crédito manda o bloco para a folha da fatura, e a caixa não muda.', 'Helena `contar-dedos`, dois', 'caixa', 'comparar', 'cartao-credito', 'comparar lado a lado', pose='contar-dedos'),
            L('ele só leva o dinheiro de uma conta para outra', 'comparação', 'Uma seta Pix leva 350 da conta do colega para a de André; o débito tira 85; a conta 1.800 + 350 − 85 aparece ao lado; ao fundo, o prédio do Banco Central sem brasão nem texto.', 'Helena `apresentar`', 'fatura', 'trajeto do dinheiro', 'seta-pix', 'trajeto', pose='apresentar'),
            L('Já a conta de internet agendada para sexta ainda não saiu', 'detalhe', 'O cartão da internet fica preso na sexta de um calendário da semana; a caixa não se mexe.', 'Helena `pensar`', 'caixa', 'o que ainda não saiu', 'calendario-semana', 'troca de estado', pose='pensar'),
            CASO('Agora uma conta que abriu o dia com quinhentos e quarenta reais', 'Fusão para um extrato de cinco linhas: 540 no começo, Pix +185, débito −90, limite 250 e fatura 310 na sexta; a linha do saldo fica vazia.', 'extrato-caso'),
            ESCUTA('o saldo próprio de hoje paga duas faturas iguais a essa?', 'comparação', 'O extrato parado, com a linha do saldo vazia e duas folhas de fatura iguais ao lado, sem conta.', 4, 'passar a vez', 'extrato-caso'),
        ],
        termina='O extrato de cinco linhas com o saldo vazio e duas folhas de fatura iguais ao lado; o limite fica na sua linha, sem conta.',
    ),
    },
),
2: dict(
    objetivo='Separar a necessidade de uso da pressão do anúncio, comparar comprar e alugar pelo mesmo número de usos e localizar no fluxo de caixa o menor saldo do mês.',
    bncc='EM13CHS303 · EM13LP44 em parte · EM13MAT203',
    faca='Como no vídeo: prever se o passe custa menos para dez viagens, ligar o custo avulso, a diferença e as viagens do empate, calcular a economia com dezesseis viagens e escolher o dado que falta para 24. Agora outro caso: prever se o caixa fica negativo, ordenar os saldos data a data, calcular a falta com a entrada atrasada e escolher o que resolve sem juros.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'andre'], cenario='apartamento-andre',
        objetos=['caixas-mudanca', 'celular', 'anuncio-relogio', 'furadeira', 'cartao-locacao', 'barras-duas-diarias', 'conta-luz', 'bicicleta', 'cartao-passe', 'cartao-viagem'],
        linhas=[
            L('André mudou para um apartamento dividido com um amigo', 'conjunto', 'Sala com caixas de mudança, as peças de dois armários no chão e uma estante desmontada. Helena entra pela direita.', 'Helena `apresentar`; André segura uma peça do armário, expressão `duvida`', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('com um relógio dizendo que a promoção acaba em uma hora', 'médio', 'O anúncio desenhado salta no celular: a furadeira, o preço 320 e um relógio vermelho correndo.', 'André se inclina para o celular', 'caixas', 'pressão do anúncio', 'anuncio-relogio', 'troca de estado'),
            ESCUTA('O relógio prova que ele precisa comprar a furadeira?', 'médio', 'O relógio congela; o anúncio fica parado.', 3, 'participação: prever', 'anuncio-relogio'),
            L('O relógio fala do prazo da oferta, e não da necessidade dele', 'comparação', 'O relógio sai do anúncio e vai para uma coluna própria, prazo da oferta; na outra coluna aparecem dois dias marcados num calendário.', 'Helena `apontar-d` para as colunas', 'anúncio', 'nomear a ideia', 'anuncio-relogio', 'separar e juntar', pose='apontar-d'),
            L('duas diárias custam noventa', 'comparação', 'Duas barras na mesma escala: a da compra, 320, e a do aluguel, dois blocos de 45 empilhados, 90; uma linha tracejada mostra que só oito blocos passariam a barra da compra.', 'Helena `contar-dedos`, dois', 'colunas', 'comparar pelo mesmo uso', 'barras-duas-diarias', 'barra em escala fixa', pose='contar-dedos'),
            L('Os duzentos e trinta reais que ele deixaria de gastar pagam a conta de luz do mês', 'detalhe', 'O pedaço de 230 que separa as barras se destaca e vira a conta de luz, com um visto.', 'André, expressão `descoberta`', 'barras', 'custo de oportunidade', 'conta-luz', 'troca de estado'),
            CASO('Agora um plano de mobilidade', 'Fusão para uma calçada com a bicicleta compartilhada: o cartão da viagem, 8, e o cartão do passe, 96 com até 20 viagens, lado a lado; dez marcas de viagem abaixo, sem conta.', 'cartao-passe', 'comparar lado a lado'),
            ESCUTA('o passe custa menos para esse uso?', 'comparação', 'Os dois cartões e as dez marcas parados, sem barra preenchida.', 4, 'passar a vez', 'cartao-passe'),
        ],
        termina='O cartão da viagem e o do passe lado a lado, com as dez marcas de viagem abaixo e nenhuma barra preenchida.',
    ),
    K + 'a02-p02': dict(
        elenco=['helena', 'andre'], cenario='escrivaninha-andre',
        objetos=['orcamento-mes', 'calendario-mes', 'linha-caixa', 'cartao-salario', 'cartao-aluguel', 'marca-menor-saldo', 'tabela-caixa-caso'],
        linhas=[
            L('André montou o orçamento do mês numa planilha', 'conjunto', 'Escrivaninha de André: a planilha do orçamento no notebook, com um selo verde, no azul, ao lado do calendário do mês. Helena entra pela esquerda.', 'Helena `apresentar`; André olha a planilha, expressão `satisfeita`', 'escrivaninha', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('No fim do mês, sobram trezentos e cinquenta', 'médio', 'Na planilha, entradas e saídas em duas colunas e o total 350 no pé, com o selo.', 'câmera parada', 'calendário', 'mostrar o fechamento', 'orcamento-mes', 'aparecer'),
            VOZ('andre', 'Fechou no azul, então dá para pagar tudo em dia.', 'André fala, apontando o total 350 com o selo verde.', 'André fala, tranquilo', 'calendário', 'o atalho tentador'),
            ESCUTA('Fechar o mês com sobra garante dinheiro no dia de cada pagamento?', 'médio', 'A planilha parada, o selo verde em destaque.', 3, 'participação: prever', 'orcamento-mes'),
            L('O fluxo de caixa olha as datas, uma linha depois da outra', 'comparação', 'O calendário vira uma linha do tempo: o aluguel vai para o dia 5 e o salário para o dia 7, cada um com o seu cartão.', 'Helena `apontar-d` para a linha', 'planilha', 'nomear a ideia', 'linha-caixa', 'trajeto', pose='apontar-d'),
            L('Faltam setecentos e cinquenta naquele dia', 'detalhe', 'No dia 5, a barra do saldo desce abaixo de zero e fica vermelha, com um contorno tracejado; uma marca em forma de seta aponta o ponto mais baixo do mês.', 'Helena `pensar`; André, expressão `atencao`', 'linha', 'o pior momento', 'marca-menor-saldo', 'troca de estado', pose='pensar'),
            CASO('Agora um caixa que começa com oitenta reais', 'Fusão para uma tabela de caixa com as datas 2, 6, 15 e 18 e os lançamentos +360, −400, +280 e −220; a coluna do saldo fica vazia.', 'tabela-caixa-caso'),
            ESCUTA('ele fica negativo em alguma dessas datas?', 'comparação', 'A tabela parada, com a coluna do saldo vazia e uma linha tracejada no zero.', 4, 'passar a vez', 'tabela-caixa-caso'),
        ],
        termina='A tabela do caixa com as quatro datas e a coluna do saldo vazia, com a linha tracejada no zero.',
    ),
    },
),
3: dict(
    objetivo='Comparar ofertas pela mesma quantidade e pelo custo completo e calcular o aporte de uma meta, refazendo o plano quando um depósito falha.',
    bncc='EM13MAT314 em parte · EM13MAT203',
    faca='Como no vídeo: prever a opção de menor custo, organizar pacotes e totais, calcular quanto B fica mais cara com o transporte e explicar por que a escolha mudou. Agora outro caso: prever se cento e dez por mês bastam, organizar o plano, refazer os aportes depois do mês sem depósito e escolher o ajuste que cabe no teto mensal.',
    clipes={
    K + 'a03-p01': dict(
        elenco=['helena', 'andre'], cenario='mercado-bairro',
        objetos=['pacote-1kg', 'pacote-5kg', 'barras-dez-quilos', 'mapa-atacado', 'passagem-onibus', 'pacote-cafe-250', 'pacote-cafe-500', 'cartao-entrega'],
        linhas=[
            L('André e o colega de apartamento fazem a compra do mês juntos', 'conjunto', 'Corredor do mercado do bairro: André e o colega, figurante, com a lista; um pacote de arroz de 1 kg na prateleira. Helena entra pela direita.', 'Helena `apresentar`; André confere a lista', 'mercado', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('No atacado, o pacote de cinco quilos custa vinte e sete reais', 'comparação', 'O pacote de 1 kg, 5,90, e o de 5 kg, 27, lado a lado, sem a quantidade comum ainda.', 'câmera parada', 'prateleira', 'os dois preços', 'pacote-5kg', 'comparar lado a lado'),
            ESCUTA('O pacote grande é mais barato?', 'comparação', 'Os dois pacotes parados, lado a lado.', 3, 'participação: prever', 'pacote-5kg'),
            L('primeiro fixe a quantidade', 'comparação', 'Duas barras de 10 kg na mesma escala: dez pacotes pequenos de um lado e dois grandes do outro; embaixo, 59 e 54.', 'Helena `apontar-d` para as barras', 'pacotes', 'mesma quantidade', 'barras-dez-quilos', 'barra em escala fixa', pose='apontar-d'),
            L('as passagens de ônibus de ida e volta somam nove reais', 'comparação', 'O mapa desenhado mostra o trajeto até o atacado; duas passagens, 9 no total, encaixam uma vez só na barra do atacado, que vai a 63.', 'Helena `pensar`', 'barras', 'custo completo', 'passagem-onibus', 'trajeto', pose='pensar'),
            CASO('Agora o café para um encontro', 'Fusão para duas lojas desenhadas: A com pacotes de 250 g a 9 e o cartão da entrega, 6; B com pacotes de 500 g a 19 e retirada gratuita. Uma barra de 2 kg vazia embaixo de cada uma.', 'pacote-cafe-250', 'comparar lado a lado'),
            ESCUTA('qual opção tem o menor custo informado?', 'comparação', 'As duas lojas paradas e as barras de 2 kg vazias.', 4, 'passar a vez', 'pacote-cafe-250'),
        ],
        termina='As lojas A e B com os pacotes, a entrega de A e as duas barras de 2 kg vazias, sem total.',
    ),
    K + 'a03-p02': dict(
        elenco=['helena', 'debora'], cenario='mesa-trabalho-debora',
        objetos=['computador-velho', 'cartao-computador', 'barra-meta', 'linha-meses', 'cartao-cliente-atrasado', 'barra-meta-caso'],
        linhas=[
            L('Débora trabalha como designer, com MEI', 'conjunto', 'Mesa de trabalho de Débora: o computador velho trava com um arquivo aberto; ao lado, a foto do computador novo com a etiqueta 4.800. Helena entra pela esquerda.', 'Helena `apresentar`; Débora, expressão `duvida`', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Quanto precisa guardar por mês?', 'médio', 'A etiqueta do computador e o cofre com 1.200 parados.', 3, 'participação: prever', 'cartao-computador'),
            L('Primeiro, o que falta', 'comparação', 'Barra da meta, 4.800, com o trecho de 1.200 já cheio; o resto, 3.600, se divide em seis casas iguais numa linha de meses.', 'Helena `contar-dedos`, seis', 'barra', 'modelar', 'barra-meta', 'separar e juntar', pose='contar-dedos'),
            VOZ('debora', 'Seiscentos por mês eu consigo, o computador novo sai em junho.', 'Débora fala, marcando junho no calendário.', 'Débora fala, decidida', 'barra'),
            L('No terceiro mês, um cliente atrasou o pagamento', 'detalhe', 'A terceira casa da linha fica vazia, com o cartão de um cliente atrasado ao lado; as duas primeiras continuam cheias.', 'Helena `pensar`', 'barra', 'o plano muda', 'cartao-cliente-atrasado', 'troca de estado', pose='pensar'),
            L('agora restam três depósitos, de oitocentos cada', 'comparação', 'O que falta se redistribui em três casas maiores, na mesma escala, nos meses que restam.', 'Helena `apontar-d` para as três casas', 'linha', 'refazer o plano', 'linha-meses', 'separar e juntar', pose='apontar-d'),
            CASO('Agora uma ferramenta de novecentos e trinta reais', 'Fusão para a barra da ferramenta, 930, com 210 já cheios e seis casas vazias.', 'barra-meta-caso', 'barra em escala fixa'),
            ESCUTA('cento e dez reais por mês bastam?', 'comparação', 'A barra parada com as seis casas vazias e um cartão de 110 fora dela.', 4, 'passar a vez', 'barra-meta-caso'),
        ],
        termina='A barra de 930 com 210 cheios, as seis casas vazias e o cartão de 110 fora, sem soma.',
    ),
    },
),
4: dict(
    objetivo='Identificar a base de cada porcentagem numa regra em etapas e aplicar mudanças percentuais seguidas pelo fator do que fica.',
    bncc='EF09MA05 (retomada) · EM13MAT203',
    faca='Como no vídeo: prever se a formação recebe mais de um terço, aplicar cada fração à base certa, calcular a participação com a manutenção nova e escolher o que ficou constante. Agora outro caso: prever o preço final, recalcular a base a cada mudança, calcular o desconto que desfaz uma alta de 60% e explicar por que não basta descontar o mesmo percentual.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'andre'], cenario='cozinha-andre',
        objetos=['contracheque', 'barra-salario', 'fatia-casa', 'fatia-reserva', 'quadrado-fracoes', 'barra-fundo-caso'],
        linhas=[
            L('André recebeu o salário líquido do mês', 'conjunto', 'Cozinha do apartamento: o contracheque na mesa, com o líquido 3.000. Helena entra pela direita.', 'Helena `apresentar`; André lê o contracheque', 'cozinha', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Dá no mesmo?', 'médio', 'O contracheque parado e as duas regras escritas num papel ao lado.', 3, 'participação: prever', 'contracheque'),
            L('Primeiro sai um terço, mil reais, e sobram dois mil', 'comparação', 'Barra do salário, 3.000, em três partes; uma parte, 1.000, sai com o ícone de casa; ficam 2.000.', 'Helena `apontar-d` para a barra', 'contracheque', 'base de cada etapa', 'barra-salario', 'separar e juntar', pose='apontar-d'),
            L('Os quinze por cento valem sobre esses dois mil', 'comparação', 'Só os 2.000 recebem a régua de 15%; uma fatia de 300 se separa com o ícone de cofre.', 'Helena `pensar`', 'parte da casa', 'parte de uma parte', 'fatia-reserva', 'separar e juntar', pose='pensar'),
            L('É uma parte de uma parte, e as frações se multiplicam', 'detalhe', 'Um quadrado dividido em terços na vertical e em vinte faixas na horizontal: dois terços vezes três vinte avos acendem um décimo do quadrado.', 'Helena `apresentar`', 'barra', 'a regra', 'quadrado-fracoes', 'contar', pose='apresentar'),
            CASO('Agora um grupo que arrecadou novecentos e sessenta reais', 'Fusão para a barra do fundo, 960, com uma etiqueta de um quarto e outra de 40% fora da barra, sem aplicar.', 'barra-fundo-caso', 'barra em escala fixa'),
            ESCUTA('a formação recebe mais de um terço do total?', 'comparação', 'A barra parada, as duas etiquetas fora e uma marca tracejada em um terço.', 4, 'passar a vez', 'barra-fundo-caso'),
        ],
        termina='A barra de 960 com as etiquetas de um quarto e de 40% fora dela e a marca tracejada em um terço, sem conta.',
    ),
    K + 'a04-p02': dict(
        elenco=['helena', 'debora', 'zappy'], cenario='estudio-debora',
        objetos=['etiqueta-internet', 'selo-aumento', 'selo-desconto', 'barra-preco', 'regua-fatores', 'etiqueta-servico-caso'],
        linhas=[
            L('O plano de internet que Débora usa para trabalhar', 'conjunto', 'Quitinete de Débora: no notebook, a fatura da internet, 150, e a mensagem da renovação com +20%. Helena entra pela esquerda.', 'Helena `apresentar`; Débora, expressão `duvida`', 'quitinete', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ZAPPY('Subiu vinte por cento, caiu vinte por cento, voltou ao preço de antes!', 'médio', 'O Zappy pousa na borda do notebook e junta os dois selos, +20% e −20%, como se se anulassem.', 'Zappy fala, animado; Helena `pensar`, de boca parada', 'fatura', 'engano comum do Zappy', 'selo-desconto', 'mover'),
            ESCUTA('Será que voltou?', 'médio', 'Os dois selos separados de novo, parados; o Zappy fica longe deles.', 3, 'participação: prever', 'selo-desconto'),
            L('O aumento vale sobre os cento e cinquenta', 'comparação', 'Barra do preço, 150, cresce 30 e vai a 180; depois o desconto tira 36 dos 180, e a barra para em 144, abaixo da marca dos 150.', 'Helena `apontar-d` para a barra', 'selos', 'base de cada mudança', 'barra-preco', 'barra em escala fixa', pose='apontar-d'),
            L('Outro jeito de ver é olhar o que fica', 'detalhe', 'Régua dos fatores: 1,2 e depois 0,8, e o produto 0,96 aparece no fim.', 'Helena `contar-dedos`, dois fatores', 'barra', 'a regra', 'regua-fatores', 'aparecer', pose='contar-dedos'),
            CASO('Agora um serviço de duzentos reais', 'Fusão para a etiqueta do serviço, 200, com os selos +25% e −20% em sequência, sem o preço final.', 'etiqueta-servico-caso'),
            ESCUTA('o preço final fica acima, abaixo ou igual ao inicial?', 'comparação', 'A etiqueta e os dois selos parados; três marcas, acima, abaixo e igual, sem nenhuma acesa.', 4, 'passar a vez', 'etiqueta-servico-caso'),
        ],
        termina='A etiqueta de 200 com os selos de +25% e −20% em sequência e as três marcas apagadas, sem preço final.',
    ),
    },
),
5: dict(
    objetivo='Converter taxa e prazo para a mesma unidade, calcular juros simples sobre a base fixa e ler numa planilha as fórmulas dos juros simples e compostos.',
    bncc='EM13MAT303 · EM13MAT507 em parte · EM13MAT508 em parte · EM13MAT203',
    faca='Como no vídeo: prever se os juros chegam a noventa, organizar taxa mensal, juros e total, calcular o total com sete meses e escolher a mudança que exigiria outra fórmula. Agora outro caso: prever quando os saldos começam a diferir, comparar as duas colunas, calcular a diferença no terceiro mês e escolher a regra que mantém a coluna B certa.',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'andre'], cenario='apartamento-andre',
        objetos=['papel-acordo', 'regua-unidades', 'barra-capital', 'blocos-juros', 'reta-saldos', 'contrato-caso'],
        linhas=[
            L('André pegou dois mil reais emprestados com um primo', 'conjunto', 'Sala do apartamento: André e o primo, figurante, assinam um papel do acordo, com 2.000, 18% ao ano e quatro meses. Helena entra pela direita.', 'Helena `apresentar`; André segura a caneta', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            VOZ('andre', 'Dezoito por cento de dois mil? Trezentos e sessenta de juros!', 'André fala, assustado, olhando o papel do acordo.', 'André fala, preocupado', 'papel', 'a conta rápida dele', tom='[thoughtful]'),
            ESCUTA('É isso que ele vai pagar de juros?', 'médio', 'O papel do acordo parado, com 18% ao ano e quatro meses em destaque.', 3, 'participação: prever', 'papel-acordo'),
            L('as duas precisam falar a mesma língua antes da conta', 'comparação', 'Régua das unidades: ao ano de um lado, ao mês do outro; 18% ao ano se divide em doze partes de 1,5%.', 'Helena `apontar-d` para a régua', 'papel', 'mesma unidade', 'regua-unidades', 'separar e juntar', pose='apontar-d'),
            L('Um e meio por cento de dois mil são trinta reais por mês', 'comparação', 'Barra do capital, 2.000, fixa; quatro blocos dourados de 30 entram um por mês ao lado dela, com brilho no contorno.', 'Helena `contar-dedos`, quatro', 'régua', 'base fixa', 'blocos-juros', 'contar', pose='contar-dedos'),
            L('os saldos de cada mês ficam numa reta', 'detalhe', 'Os pontos dos saldos de cada mês se alinham numa reta.', 'Helena `pensar`', 'barra', 'crescimento linear', 'reta-saldos', 'contorno progressivo', pose='pensar'),
            CASO('Agora um contrato de setecentos e cinquenta reais', 'Fusão para o contrato de exemplo: 750, 24% ao ano, cinco meses, juros simples; a régua das unidades fica vazia.', 'contrato-caso'),
            ESCUTA('os juros chegam a noventa reais?', 'comparação', 'O contrato parado, a régua vazia e uma marca tracejada em 90.', 4, 'passar a vez', 'contrato-caso'),
        ],
        termina='O contrato de 750 a 24% ao ano por cinco meses, a régua das unidades vazia e a marca tracejada em 90.',
    ),
    K + 'a05-p02': dict(
        elenco=['helena', 'andre'], cenario='planilha-divida',
        objetos=['planilha-duas-colunas', 'formula-simples', 'formula-composta', 'destaque-cinco-reais', 'casas-decimais', 'planilha-caso'],
        linhas=[
            L('André está atrasado com uma conta', 'conjunto', 'André diante do notebook; a planilha desenhada ocupa a tela, com duas colunas, simples e composta, e as duas primeiras linhas iguais, 2.000 e 2.100. Helena entra pela esquerda.', 'Helena `apresentar`; André, expressão `atencao`', 'planilha', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Se as duas colunas começam iguais, como saber qual é a composta?', 'médio', 'As duas colunas paradas, iguais nas duas primeiras linhas.', 3, 'participação: prever', 'planilha-duas-colunas'),
            L('Abrindo a fórmula de cada célula', 'detalhe', 'A barra de fórmulas se abre em cada coluna: na simples, mais 100 fixo; na composta, a célula de cima vezes 1,05.', 'Helena `apontar-d` para as fórmulas', 'colunas', 'ler a fórmula', 'formula-composta', 'aparecer', pose='apontar-d'),
            L('na segunda linha, a simples vai a dois mil e duzentos e a composta a dois mil duzentos e cinco', 'comparação', 'A segunda linha se preenche nas duas colunas; os 5 a mais da composta ganham um brilho no contorno.', 'Helena `pensar`', 'fórmulas', 'juros sobre juros', 'destaque-cinco-reais', 'troca de estado', pose='pensar'),
            L('formatar a célula com duas casas só muda o que aparece', 'detalhe', 'Uma célula mostra duas casas; ao abrir, aparecem as casas escondidas do valor guardado.', 'Helena `apresentar`', 'colunas', 'cuidado de planilha', 'casas-decimais', 'troca de estado', pose='apresentar'),
            CASO('Agora duas simulações que começam com oitocentos reais', 'Fusão para a planilha do caso: colunas A e B, 800 a 2% ao mês, com as linhas dos meses vazias.', 'planilha-caso'),
            ESCUTA('em que mês os saldos começam a ser diferentes?', 'comparação', 'A planilha parada, com as linhas vazias.', 4, 'passar a vez', 'planilha-caso'),
        ],
        termina='A planilha das colunas A e B com 800 a 2% ao mês e as linhas dos meses vazias.',
    ),
    },
),
6: dict(
    objetivo='Somar todas as saídas de uma compra parcelada, separar juros e amortização e calcular a variação de uma cesta como média ponderada.',
    bncc='EM13MAT203 · EM13MAT104',
    faca='Como no vídeo: prever se o acréscimo passa de 8%, montar o total pago, calcular a amortização da primeira parcela e escolher por que a diferença não é a taxa. Agora outro caso: prever se a alta passa de 4%, recalcular as duas partes da cesta, calcular a alta com pesos iguais e explicar por que o resultado pode divergir do IPCA.',
    clipes={
    K + 'a06-p01': dict(
        elenco=['helena', 'debora'], cenario='loja-notebook',
        objetos=['etiqueta-notebook', 'calendario-parcelas', 'barra-saidas', 'etiqueta-cet', 'parcela-dividida', 'calendario-caso'],
        linhas=[
            L('Débora precisa de um notebook mais forte', 'conjunto', 'Loja de eletrônicos: Débora diante do notebook; a etiqueta mostra 3.000 à vista e, embaixo, a proposta parcelada. Helena entra pela direita.', 'Helena `apresentar`; Débora lê a etiqueta', 'loja', 'situar', 'cena', 'aparecer', pose='apresentar'),
            VOZ('debora', 'Duzentos e noventa e nove cabe no faturamento, posso fechar hoje.', 'Débora fala, já com o cartão na mão.', 'Débora fala, apressada', 'etiqueta'),
            ESCUTA('A parcela que cabe no mês diz quanto custa a compra?', 'médio', 'A etiqueta parada, a parcela de 299 em destaque.', 3, 'participação: prever', 'etiqueta-notebook'),
            L('cada valor na sua data', 'comparação', 'Calendário: a entrada, 500, e a tarifa, 40, no dia de hoje; dez parcelas de 299 nos meses seguintes; uma barra soma as saídas até 3.530, ao lado da barra de 3.000.', 'Helena `apontar-d` para o calendário', 'etiqueta', 'o compromisso inteiro', 'barra-saidas', 'barra em escala fixa', pose='apontar-d'),
            L('o custo efetivo total, o CET', 'detalhe', 'A etiqueta CET aparece presa ao contrato, juntando três ícones: juros, tarifa e calendário.', 'Helena `pensar`', 'barras', 'nomear a ideia', 'etiqueta-cet', 'aparecer', pose='pensar'),
            L('Dentro de cada parcela há duas partes', 'detalhe', 'A primeira parcela, 299, se divide em duas faixas: 75 de juros, dourada com brilho, e 224 de amortização, azul, que é a única que tira um pedaço da dívida.', 'Helena `contar-dedos`, duas partes', 'calendário', 'juros e amortização', 'parcela-dividida', 'separar e juntar', pose='contar-dedos'),
            CASO('Agora o orçamento de um conserto', 'Fusão para o calendário do conserto: 900 à vista de um lado; do outro, entrada 180 e tarifa 30 hoje e seis parcelas de 130 nos meses seguintes, sem soma.', 'calendario-caso'),
            ESCUTA('o acréscimo passa de oito por cento do preço à vista?', 'comparação', 'O calendário parado, sem soma, e uma marca tracejada de 8% sobre a barra de 900.', 4, 'passar a vez', 'calendario-caso'),
        ],
        termina='O calendário do conserto com as saídas nas suas datas, sem soma, e a marca de 8% sobre a barra de 900.',
    ),
    K + 'a06-p02': dict(
        elenco=['helena', 'debora'], cenario='quitinete-cesta',
        objetos=['barra-aluguel', 'barra-mercado', 'balanca-pesos', 'mapa-ipca', 'cesta-caso'],
        linhas=[
            L('Débora mora sozinha e gasta dois mil reais por mês', 'conjunto', 'Cozinha da quitinete: o boleto do aluguel, 1.200, e as sacolas do mercado, 800, lado a lado na bancada. Helena entra pela esquerda.', 'Helena `apresentar`; Débora guarda as compras', 'cozinha', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Um amigo fez a conta rápida', 'médio', 'Na tela do celular, a mensagem do amigo, figurante, com 6 − 3 ÷ 2 = 1,5%.', 'Débora, expressão `duvida`', 'bancada', 'a média simples', 'balanca-pesos', 'aparecer'),
            ESCUTA('O custo de vida dela subiu um e meio por cento?', 'médio', 'A mensagem parada.', 3, 'participação: prever', 'balanca-pesos'),
            L('Calcule cada parte em reais', 'comparação', 'Duas barras na mesma escala: o aluguel, 1.200, ganha 72; o mercado, 800, perde 24; o total vai a 2.048.', 'Helena `apontar-d` para as barras', 'mensagem', 'peso de cada gasto', 'barra-aluguel', 'barra em escala fixa', pose='apontar-d'),
            L('isso é uma média ponderada', 'detalhe', 'Uma balança com o bloco do aluguel maior que o do mercado; o ponteiro para em 2,4%.', 'Helena `pensar`', 'barras', 'nomear a ideia', 'balanca-pesos', 'troca de estado', pose='pensar'),
            L('O IPCA, calculado pelo IBGE', 'detalhe', 'Um mapa com uma cesta de produtos e serviços e blocos de pesos diferentes; a cesta de Débora ao lado, com outros pesos.', 'Helena `apresentar`', 'balança', 'índice oficial', 'mapa-ipca', 'comparar lado a lado', pose='apresentar'),
            CASO('Agora uma cesta mensal de seiscentos reais', 'Fusão para a cesta do caso: transporte 450 com +8% e comunicação 150 com −4%, sem os reais calculados.', 'cesta-caso'),
            ESCUTA('a alta total passa de quatro por cento?', 'comparação', 'A cesta parada, sem reais calculados, e uma marca tracejada em 4%.', 4, 'passar a vez', 'cesta-caso'),
        ],
        termina='A cesta de 600 com transporte e comunicação e as variações de cada um, sem reais calculados, e a marca tracejada em 4%.',
    ),
    },
),
7: dict(
    objetivo='Ligar Selic, Copom, taxa DI e IPCA à sua função, distinguir ponto percentual de variação relativa e separar no PIB preço e volume.',
    bncc='EM13MAT104 · EM13CHS402 em parte · EM13MAT101 em parte',
    faca='Como no vídeo: prever se a meta subiu 2% em termos relativos, ligar cada indicador à sua função, calcular a queda relativa de 10% para 8,5% e escolher o que concluir sobre um contrato a taxa fixa. Agora outro caso: prever o volume por habitante, separar os fatores, calcular a alta por habitante com a população constante e explicar o limite da média.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'andre', 'zappy'], cenario='sala-noticia',
        objetos=['celular-noticia', 'mesa-copom', 'ponteiro-selic', 'cartao-di', 'cartao-ipca', 'escala-taxas', 'boletim-tres-linhas'],
        linhas=[
            L('André viu a notícia no celular', 'conjunto', 'Pausa do trabalho: André com o celular da notícia, com selo de exemplo; um colega, figurante, reclama ao lado. Helena entra pela direita.', 'Helena `apresentar`; André, expressão `curiosa`', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('quem define a meta dela é o Copom', 'comparação', 'A mesa do Copom, desenhada e sem rostos, gira um ponteiro numa escala de taxas.', 'Helena `apontar-d` para o ponteiro', 'celular', 'quem decide', 'ponteiro-selic', 'troca de estado', pose='apontar-d'),
            L('Nas notícias aparecem ainda a taxa DI', 'comparação', 'Dois cartões entram, cada um com o seu ícone: taxa DI, com dois prédios de banco, e IPCA, com um carrinho de compras.', 'Helena `contar-dedos`, dois', 'ponteiro', 'cada número, uma pergunta', 'cartao-ipca', 'aparecer', pose='contar-dedos'),
            ZAPPY('A Selic foi de dez para treze, subiu três por cento.', 'médio', 'O Zappy pousa na escala e marca um selo de 3% em cima da subida de 10 para 13.', 'Zappy fala; Helena `pensar`, de boca parada', 'cartões', 'engano comum do Zappy', 'escala-taxas', 'aparecer'),
            ESCUTA('Três o quê?', 'médio', 'A escala parada com o selo; o Zappy fica imóvel, longe dela.', 3, 'participação: explicar', 'escala-taxas'),
            L('são três pontos percentuais', 'comparação', 'Na escala, a distância de 10 a 13 vira uma régua de três pontos; ao lado, uma fração 3 sobre 10 vira 30%.', 'Helena `apontar-d` para a régua', 'escala', 'duas medidas', 'escala-taxas', 'comparar lado a lado', pose='apontar-d'),
            CASO('Agora um boletim de exemplo', 'Fusão para um boletim de três linhas: meta Selic de 8% para 10%, taxa DI 9% e IPCA 4%, sem ligações nem diferenças.', 'boletim-tres-linhas'),
            ESCUTA('em termos relativos, a meta aumentou dois por cento?', 'comparação', 'O boletim parado, sem ligações.', 4, 'passar a vez', 'boletim-tres-linhas'),
        ],
        termina='O boletim de três linhas com a meta de 8% para 10%, a taxa DI e o IPCA, sem ligações nem diferenças calculadas.',
    ),
    K + 'a07-p02': dict(
        elenco=['helena', 'andre'], cenario='mapa-cidade',
        objetos=['manchete-cidade', 'regua-fatores', 'barra-preco-volume', 'grafico-distribuicao', 'painel-pib-caso'],
        linhas=[
            L('Uma reportagem sobre a cidade de André comemora', 'conjunto', 'Mapa desenhado da cidade com a manchete, com selo de exemplo: produção +32%. Helena entra pela esquerda.', 'Helena `apresentar`; André, expressão `curiosa`', 'mapa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Isso é verdade?', 'médio', 'A manchete parada sobre o mapa.', 3, 'participação: prever', 'manchete-cidade'),
            L('Para separar as duas coisas, use fatores', 'comparação', 'Régua dos fatores: 1,32 se divide por 1,1 e sobra 1,2; a barra do valor se separa em uma parte de preço e uma parte de volume.', 'Helena `apontar-d` para a régua', 'manchete', 'separar preço e volume', 'regua-fatores', 'separar e juntar', pose='apontar-d'),
            L('o PIB por habitante é uma média', 'detalhe', 'Dois gráficos de barras de renda com a mesma média: num, barras parecidas; no outro, poucas barras muito altas.', 'Helena `pensar`', 'régua', 'o limite da média', 'grafico-distribuicao', 'comparar lado a lado', pose='pensar'),
            CASO('Agora uma cidade cujo PIB nominal passa de quatrocentos para quatrocentos e sessenta e dois milhões de reais', 'Fusão para o painel do caso: 400 e 462 milhões, preços +10% e população +5%, com a régua dos fatores vazia.', 'painel-pib-caso'),
            ESCUTA('o volume produzido por habitante subiu, caiu ou ficou igual?', 'comparação', 'O painel parado com a régua vazia e três marcas apagadas.', 4, 'passar a vez', 'painel-pib-caso'),
        ],
        termina='O painel com 400 e 462 milhões, preços e população, a régua dos fatores vazia e as três marcas apagadas.',
    ),
    },
),
8: dict(
    objetivo='Separar no extrato o resultado da aplicação do dinheiro da pessoa, calcular a taxa líquida e escolher, para uma conta com data, a opção que chega a tempo.',
    bncc='EM13MAT203',
    faca='Como no vídeo: prever se o ganho líquido passa de cinquenta, selecionar os movimentos realizados, calcular a taxa líquida com custos menores e explicar por que o saldo subiu mais que o rendimento. Agora outro caso: prever a opção que chega a tempo, ligar cada obstáculo ao seu risco, calcular a queda máxima de C e escolher a hipótese que pode invalidar o cálculo.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debora'], cenario='extrato-reserva',
        objetos=['extrato-reserva', 'coluna-aplicacao', 'coluna-pessoa', 'fracao-taxa', 'extrato-caso'],
        linhas=[
            L('Débora guarda a reserva de emergência do trabalho numa aplicação', 'conjunto', 'Mesa de Débora com o extrato desenhado: 5.000 no começo e 5.430 no fim. Helena entra pela direita.', 'Helena `apresentar`; Débora olha o extrato', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            VOZ('debora', 'Quatrocentos e trinta a mais, essa aplicação está rendendo muito bem.', 'Débora fala, satisfeita, apontando o saldo final.', 'Débora fala, contente', 'extrato', 'a leitura apressada', tom='[pleased, lively voice]'),
            ESCUTA('Quanto a aplicação rendeu de verdade?', 'médio', 'O extrato parado, as linhas ainda misturadas.', 3, 'participação: prever', 'extrato-reserva'),
            L('O extrato tem dois grupos de movimentos', 'comparação', 'As linhas se separam em duas colunas: resultado da aplicação (+50, −5) e dinheiro da Débora (+500, −115).', 'Helena `apontar-d` para as colunas', 'extrato', 'separar os grupos', 'coluna-aplicacao', 'separar e juntar', pose='apontar-d'),
            L('O aporte aumenta o saldo, mas não é rendimento', 'detalhe', 'O aporte de 500 ganha o rótulo dinheiro novo e sai da coluna da aplicação.', 'Helena `pensar`', 'colunas', 'o que não é rendimento', 'coluna-pessoa', 'troca de estado', pose='pensar'),
            L('divida o resultado líquido pelo dinheiro que estava aplicado durante o mês', 'detalhe', 'A fração 45 sobre 5.000 aparece com o resultado 0,9%.', 'Helena `apresentar`', 'colunas', 'a taxa líquida', 'fracao-taxa', 'aparecer', pose='apresentar'),
            CASO('Agora um extrato que começa com seiscentos e quarenta reais', 'Fusão para o extrato do caso: 640, rendimento +32, custos −8, aporte +120, saque −40 e uma previsão futura; as duas colunas ficam vazias.', 'extrato-caso'),
            ESCUTA('o ganho líquido passa de cinquenta reais?', 'comparação', 'O extrato parado e as colunas vazias.', 4, 'passar a vez', 'extrato-caso'),
        ],
        termina='O extrato de 640 com os cinco lançamentos e as duas colunas vazias, sem ganho calculado.',
    ),
    K + 'a08-p02': dict(
        elenco=['helena', 'andre'], cenario='calendario-caucao',
        objetos=['chave-apartamento', 'calendario-mes', 'cofre-cdb', 'cofre-titulo', 'cofre-amigo', 'tres-riscos', 'opcoes-caso'],
        linhas=[
            L('André precisa pagar mil e quinhentos reais de caução', 'conjunto', 'Mesa de André: a chave do apartamento novo, o calendário com o dia 20 marcado e três cofres no painel. Helena entra pela esquerda.', 'Helena `apresentar`; André segura a chave', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Qual desses lugares garante a caução?', 'médio', 'Os três cofres parados, cada um com a sua data.', 3, 'participação: prever', 'calendario-mes'),
            L('O amigo pode não pagar na data', 'comparação', 'Os três cofres ganham cada um o seu ícone de risco, um por vez: uma mão vazia (crédito), uma seta que desce (mercado) e um relógio (liquidez).', 'Helena `contar-dedos`, um a três', 'calendário', 'três riscos', 'tres-riscos', 'aparecer', pose='contar-dedos'),
            L('a pergunta vem nesta ordem', 'detalhe', 'Três perguntas em fila: chega até a data? chega o valor? quanto rende?', 'Helena `apontar-d` para a fila', 'cofres', 'a ordem da decisão', 'tres-riscos', 'aparecer', pose='apontar-d'),
            CASO('Agora uma despesa de setecentos e sessenta reais que vence no dia nove', 'Fusão para um calendário com o dia 9 marcado e as opções A (765, dia 8), B (815, dia 12) e C (cerca de 800, preço variável), sem ligações.', 'opcoes-caso'),
            ESCUTA('qual opção prevê o valor suficiente a tempo, sem vender nada antes?', 'comparação', 'O calendário e as três opções parados.', 4, 'passar a vez', 'opcoes-caso'),
        ],
        termina='O calendário com o dia 9 marcado e as opções A, B e C nas suas datas, sem ligação a nenhum risco.',
    ),
    },
),
9: dict(
    objetivo='Reconhecer as regras de rendimento da renda fixa, multiplicar os fatores do híbrido e calcular a porcentagem de uma taxa de referência na mesma unidade.',
    bncc='EM13MAT304 em parte · EM13MAT104 em parte',
    faca='Como no vídeo: prever quem rende mais entre A e C, ligar cada proposta à sua regra, calcular a taxa de C com inflação de 7% e escolher o dado que falta para classificar B. Agora outro caso: prever quem entrega o maior ganho líquido, organizar ganhos brutos e líquidos, calcular X com CDI de 8% e escolher a conclusão do segundo cenário.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'debora'], cenario='simulador-renda-fixa',
        objetos=['cadeado', 'ponteiro', 'cadeado-ponteiro', 'regua-fatores', 'cartoes-contratos'],
        linhas=[
            L('Débora juntou a primeira reserva de verdade', 'conjunto', 'Débora diante da tela desenhada do simulador, com a expressão renda fixa em destaque. Helena entra pela direita.', 'Helena `apresentar`; Débora, expressão `curiosa`', 'simulador', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Fixo, nesse nome, é o valor que ela vai receber?', 'médio', 'A tela parada, a expressão em destaque.', 3, 'participação: prever', 'simulador-renda-fixa'),
            L('Há três tipos de regra', 'comparação', 'Três ícones aparecem um por vez: um cadeado (prefixada), um ponteiro (pós-fixada) e um cadeado com ponteiro (híbrida).', 'Helena `contar-dedos`, um a três', 'tela', 'três regras', 'cadeado-ponteiro', 'aparecer', pose='contar-dedos'),
            L('os dois pedaços se multiplicam, não se somam', 'detalhe', 'Régua dos fatores: 1,06 vezes 1,02 dá 1,0812; ao lado, a soma simples 8% fica um pouco abaixo.', 'Helena `apontar-d` para a régua', 'ícones', 'fatores que se multiplicam', 'regua-fatores', 'comparar lado a lado', pose='apontar-d'),
            CASO('Agora três propostas para um ano', 'Fusão para três cartões: A com 10% combinados na contratação, B com 100% do CDI e C com IPCA de 5% mais 4%; nenhum ícone de regra preso a eles.', 'cartoes-contratos'),
            ESCUTA('entre A e C, qual rende mais no cenário inicial?', 'comparação', 'Os três cartões parados, sem ícones e sem fatores calculados.', 4, 'passar a vez', 'cartoes-contratos'),
        ],
        termina='Os cartões A, B e C com os seus dados, sem ícone de regra e sem fator calculado.',
    ),
    K + 'a09-p02': dict(
        elenco=['helena', 'andre', 'zappy'], cenario='anuncio-cdi',
        objetos=['anuncio-celular', 'pilha-moedas', 'escala-taxas', 'barra-cdi', 'cartoes-xy'],
        linhas=[
            L('André recebeu no celular o anúncio de um banco', 'conjunto', 'André no ônibus a caminho do trabalho; no celular, o anúncio desenhado pisca: 120% do CDI. Helena entra pela esquerda.', 'Helena `apresentar`; André, expressão `curiosa`', 'ônibus', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ZAPPY('Cento e vinte por cento do CDI? Então o dinheiro dobra e ainda sobra!', 'médio', 'O Zappy pousa no celular, e uma pilha de moedas dobra de altura ao lado dele.', 'Zappy fala, empolgado; Helena `pensar`, de boca parada', 'anúncio', 'engano comum do Zappy', 'pilha-moedas', 'troca de estado'),
            ESCUTA('Quanto esse anúncio paga de verdade?', 'médio', 'A pilha volta ao tamanho de antes e fica parada; o Zappy longe dela.', 3, 'participação: prever', 'pilha-moedas'),
            L('valem sobre a taxa do CDI', 'comparação', 'Escala de taxas: a barra do CDI, 9%, ganha um pedaço de 20% dela mesma e chega a 10,8%; a pilha de moedas não se mexe.', 'Helena `apontar-d` para a escala', 'pilha', 'porcentagem de uma taxa', 'barra-cdi', 'barra em escala fixa', pose='apontar-d'),
            L('E é uma estimativa', 'detalhe', 'Um selo de estimativa cobre a barra, com três ícones pequenos: calendário diário, CDI que muda e imposto.', 'Helena `pensar`', 'escala', 'o limite da estimativa', 'escala-taxas', 'aparecer', pose='pensar'),
            CASO('Agora oitocentos reais aplicados por um período', 'Fusão para os cartões X (110% do CDI, custos 4) e Y (10%, sem custos), com o CDI de 10% ao lado e as barras vazias.', 'cartoes-xy'),
            ESCUTA('quem entrega o maior ganho líquido?', 'comparação', 'Os cartões X e Y parados, com as barras vazias.', 4, 'passar a vez', 'cartoes-xy'),
        ],
        termina='Os cartões X e Y com os seus dados, o CDI de 10% e as barras vazias, sem reais calculados.',
    ),
    },
),
10: dict(
    objetivo='Aplicar a regra da poupança com o aniversário de cada depósito e reconhecer o calendário dos títulos públicos sem confundir soma de parcelas com valor no tempo.',
    bncc='EM13MAT203 · EM13MAT507 em parte',
    faca='Como no vídeo: prever se já entraram quatro reais em 12 de maio, ligar cada depósito ao seu primeiro crédito, calcular o saldo em 18 de maio e explicar por que os depósitos não viram um só. Agora outro caso: prever qual fluxo tem a maior soma, organizar meses e somas, calcular a renda que iguala as somas e escolher por que as somas iguais não tornam os planos equivalentes.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'andre'], cenario='agencia-poupanca',
        objetos=['envelope-decimo', 'caderneta', 'calendario-aniversario', 'cartao-regra', 'calendario-caso'],
        linhas=[
            L('Poupar é uma ação', 'conjunto', 'Dois cartões lado a lado: um cofrinho (poupar, uma ação) e uma caderneta (poupança, um produto). Helena em plano médio.', 'Helena `apresentar`', 'fundo', 'situar', 'caderneta', 'comparar lado a lado', pose='apresentar'),
            L('André recebeu a primeira parcela do décimo terceiro', 'conjunto', 'Agência genérica: André com o envelope do décimo terceiro, diante da caderneta.', 'André, expressão `curiosa`', 'cartões', 'a situação', 'envelope-decimo', 'aparecer'),
            ESCUTA('Se ele depositar hoje, quando aparece o primeiro rendimento?', 'médio', 'O envelope e a caderneta parados.', 3, 'participação: prever', 'caderneta'),
            L('cada depósito tem o seu aniversário', 'comparação', 'Calendário de março e abril: um depósito em 10 de março e uma seta até 10 de abril, onde aparece o rendimento.', 'Helena `apontar-d` para a seta', 'caderneta', 'o aniversário', 'calendario-aniversario', 'trajeto', pose='apontar-d'),
            L('A regra dos depósitos novos soma a taxa referencial', 'detalhe', 'O cartão da regra: TR mais uma parte, com um ponteiro da Selic e o corte em 8,5% ao ano.', 'Helena `contar-dedos`, duas partes', 'calendário', 'a regra', 'cartao-regra', 'aparecer', pose='contar-dedos'),
            CASO('Agora uma pessoa que depositou quinhentos reais em quatro de abril', 'Fusão para o calendário de abril e maio: depósitos de 500 em 4 de abril e de 300 em 18 de abril; o dia 12 de maio marcado; nenhuma seta de aniversário.', 'calendario-caso'),
            ESCUTA('nessa data, já foram creditados quatro reais?', 'comparação', 'O calendário parado, sem setas.', 4, 'passar a vez', 'calendario-caso'),
        ],
        termina='O calendário com os depósitos de 4 e 18 de abril e o dia 12 de maio marcado, sem nenhuma seta de aniversário.',
    ),
    K + 'a10-p02': dict(
        elenco=['helena', 'debora'], cenario='rua-governo',
        objetos=['predio-governo', 'seta-emprestimo', 'preco-do-dia', 'linha-educa', 'linha-renda', 'linhas-parcelas', 'linhas-caso'],
        linhas=[
            L('Quem paga um título público?', 'conjunto', 'Rua desenhada com escola, hospital, estrada e um prédio de governo sem bandeira nem brasão; uma seta leva dinheiro de uma pessoa ao prédio.', 'Helena `apresentar`', 'rua', 'situar', 'seta-emprestimo', 'trajeto', pose='apresentar'),
            L('Débora quer começar uma reserva para a aposentadoria', 'médio', 'Débora com dois cartões de objetivo: uma pós-graduação e uma aposentadoria.', 'Débora, expressão `duvida`', 'rua', 'dois objetivos', 'linhas-parcelas', 'aparecer'),
            ESCUTA('Faz sentido usar o mesmo título para os dois objetivos?', 'médio', 'Os dois cartões de objetivo parados.', 3, 'participação: prever', 'linhas-parcelas'),
            L('alguns títulos têm um calendário pensado para um objetivo', 'comparação', 'Duas linhas do tempo: a do Educa mais com uma faixa de cinco anos de pagamentos; a do Renda mais com uma faixa de vinte anos.', 'Helena `apontar-d` para as linhas', 'cartões', 'calendários diferentes', 'linha-educa', 'comparar lado a lado', pose='apontar-d'),
            L('somar parcelas mostra o total em reais', 'detalhe', 'Vinte e quatro moedas de 500 se empilham em 12.000; ao lado, uma pilha de 12.000 inteira hoje fica um pouco mais alta, com um selo de tempo.', 'Helena `pensar`', 'linhas', 'soma não é valor no tempo', 'linhas-parcelas', 'comparar lado a lado', pose='pensar'),
            CASO('Agora uma simulação depois da fase de acumulação', 'Fusão para as duas linhas do caso: Educa mais com 800 por mês por cinco anos e Renda mais com 190 por mês por vinte anos, sem marcas de meses nem somas.', 'linhas-caso'),
            ESCUTA('qual dos dois fluxos tem a maior soma?', 'comparação', 'As duas linhas paradas, sem marcas.', 4, 'passar a vez', 'linhas-caso'),
        ],
        termina='As linhas do Educa mais e do Renda mais com os valores mensais e os prazos, sem marcas de meses nem somas.',
    ),
    },
),
11: dict(
    objetivo='Seguir o dinheiro até o emissor, calcular a exposição de uma carteira e aplicar o limite do FGC por titular e conglomerado.',
    bncc='EM13MAT203',
    faca='Como no vídeo: prever se o banco responde por metade da carteira, ligar cada título ao emissor, calcular a participação da cooperativa depois da troca e escolher a frase que descreve a posição na empresa. Agora outro caso: prever se o limite por grupo cobre tudo, somar por conglomerado, calcular o que fica fora com o teto restante menor e escolher a informação que mudou a cobertura.',
    clipes={
    K + 'a11-p01': dict(
        elenco=['helena', 'debora'], cenario='corretora-tela',
        objetos=['tela-corretora', 'cartoes-produtos', 'setas-emissores', 'credor-socio', 'fatia-pizza', 'carteira-caso'],
        linhas=[
            L('Débora abriu conta numa corretora', 'conjunto', 'Débora diante da tela desenhada da corretora: quatro cartões, CDB, RDC, debênture e ação, todos com a marca genérica da corretora. Helena entra pela direita.', 'Helena `apresentar`; Débora rola a tela', 'tela', 'situar', 'cena', 'aparecer', pose='apresentar'),
            VOZ('debora', 'Comprei tudo pela corretora, então é a corretora que me deve.', 'Débora fala, com o dedo na marca da corretora.', 'Débora fala, segura de si', 'cartões', 'a suposição dela'),
            ESCUTA('Quem recebe o dinheiro em cada caso?', 'médio', 'Os quatro cartões parados.', 3, 'participação: prever', 'cartoes-produtos'),
            L('Ela é a distribuidora', 'comparação', 'A marca da corretora vira uma vitrine; de cada cartão sai uma seta até o seu emissor: um banco, uma cooperativa e uma empresa.', 'Helena `apontar-d` para as setas', 'vitrine', 'seguir até o emissor', 'setas-emissores', 'trajeto', pose='apontar-d'),
            L('quem compra é credor', 'comparação', 'Dois ícones lado a lado: um contrato com data de pagamento (credor) e um pedaço de prédio da empresa (sócio).', 'Helena `contar-dedos`, dois', 'setas', 'credor e sócio', 'credor-socio', 'comparar lado a lado', pose='contar-dedos'),
            L('Por isso vale medir a exposição a cada emissor', 'detalhe', 'Uma pizza de 5.000 com a fatia de 2.000 da empresa destacada, 40%.', 'Helena `pensar`', 'ícones', 'a exposição', 'fatia-pizza', 'separar e juntar', pose='pensar'),
            CASO('Agora uma carteira de mil reais', 'Fusão para a carteira do caso: 500 em CDB, 300 em RDC e 200 em debêntures, com a vitrine da plataforma e nenhuma seta até os emissores.', 'carteira-caso'),
            ESCUTA('o banco responde por metade da carteira?', 'comparação', 'A carteira parada, sem setas.', 4, 'passar a vez', 'carteira-caso'),
        ],
        termina='A carteira de mil reais com os três títulos na vitrine e nenhuma seta até os emissores.',
    ),
    K + 'a11-p02': dict(
        elenco=['helena', 'debora'], cenario='painel-escudo',
        objetos=['escudo-regua', 'fora-do-escudo', 'bancos-aurora-brisa', 'teto-total', 'tabela-grupos'],
        linhas=[
            L('Débora ouviu de uma colega', 'conjunto', 'Débora numa chamada de vídeo com a colega, figurante; atrás, o painel do escudo do FGC. Helena entra pela esquerda.', 'Helena `apresentar`; Débora, expressão `duvida`', 'painel', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('tudo o que aparece no aplicativo do banco tem a mesma proteção?', 'médio', 'O escudo parado, os produtos ao redor.', 3, 'participação: prever', 'escudo-regua'),
            L('O FGC, Fundo Garantidor de Créditos, protege alguns produtos', 'comparação', 'Poupança, CDB e RDB entram no escudo; ações, debêntures, fundos e títulos do Tesouro ficam fora, com o contorno tracejado.', 'Helena `apontar-d` para o escudo', 'produtos', 'o que cobre', 'fora-do-escudo', 'separar e juntar', pose='apontar-d'),
            L('E a proteção tem limite', 'detalhe', 'O escudo ganha uma régua com a marca de 250 mil por pessoa e por grupo.', 'Helena `pensar`', 'escudo', 'o limite', 'escudo-regua', 'barra em escala fixa', pose='pensar'),
            L('são trezentos e trinta mil num grupo só', 'comparação', 'O banco Aurora e a financeira Brisa se juntam sob um único escudo; as barras somam 330 mil e passam da marca de 250 mil em 80 mil.', 'Helena `contar-dedos`, dois', 'régua', 'somar o grupo', 'bancos-aurora-brisa', 'barra em escala fixa', pose='contar-dedos'),
            L('Há ainda um teto total por pessoa', 'detalhe', 'Um segundo escudo, maior, com a marca de um milhão e um calendário de quatro anos.', 'Helena `apresentar`', 'grupo', 'o teto total', 'teto-total', 'aparecer', pose='apresentar'),
            CASO('Agora uma pessoa com valores já com juros', 'Fusão para a tabela dos grupos: no A, CDB 160 e RDB 130; no B, CDB 180; a régua de 250 por grupo ao lado, sem somas.', 'tabela-grupos'),
            ESCUTA('o limite por grupo cobre os quatrocentos e setenta mil?', 'comparação', 'A tabela parada, sem somas.', 4, 'passar a vez', 'tabela-grupos'),
        ],
        termina='A tabela dos grupos A e B com os valores em milhares e a régua de 250 por grupo, sem soma nem excedente.',
    ),
    },
),
12: dict(
    objetivo='Reconstruir o caixa de uma ação com o dinheiro que passou de mão e calcular a variação de uma carteira pelos pesos.',
    bncc='EM13MAT104 em parte · EM13MAT101 em parte',
    faca='Como no vídeo: prever se o resultado foi positivo, reconstruir os fluxos efetivos, calcular a perda com dividendos menores e explicar por que o resultado não garante ganho futuro. Agora outro caso: prever o movimento da carteira, distinguir os instrumentos da bolsa, calcular o retorno com outros pesos e explicar o resultado diferente.',
    clipes={
    K + 'a12-p01': dict(
        elenco=['helena', 'andre'], cenario='tela-acoes',
        objetos=['credor-socio', 'linha-cotacao', 'caixa-operacao', 'fracao-retorno', 'extrato-acao-caso'],
        linhas=[
            L('Comprar uma ação é virar sócio de um pedaço de uma empresa', 'conjunto', 'Dois ícones lado a lado: um pedaço de prédio de empresa (sócio) e um contrato com data (credor). Helena em plano médio.', 'Helena `apresentar`', 'fundo', 'situar', 'credor-socio', 'comparar lado a lado', pose='apresentar'),
            L('André comprou ações pela primeira vez', 'médio', 'A tela desenhada da corretora mostra a linha da cotação: começa em 1.000, sobe até 1.300 e desce até 900, onde há o marco da venda.', 'André, expressão `atencao`', 'ícones', 'a situação', 'linha-cotacao', 'contorno progressivo'),
            ESCUTA('Ele ganhou ou perdeu?', 'médio', 'A linha parada, com o pico e o marco da venda.', 3, 'participação: prever', 'linha-cotacao'),
            L('Os mil e trezentos foram uma cotação', 'detalhe', 'O pico da linha ganha uma etiqueta: cotação, sem venda; nenhuma seta sai dele para o caixa.', 'Helena `apontar-d` para o pico', 'linha', 'o que não entra', 'linha-cotacao', 'troca de estado', pose='apontar-d'),
            L('O caixa tem o que saiu e o que voltou', 'comparação', 'Caixa da operação em duas colunas: saiu 1.000 e 5; voltou 900 e 70; o resultado aparece como −35.', 'Helena `contar-dedos`, quatro fluxos', 'linha', 'o caixa', 'caixa-operacao', 'separar e juntar', pose='contar-dedos'),
            CASO('Agora outra posição', 'Fusão para o extrato do caso: compra 640, máxima 720, venda 610, dividendos 48 e custos 8; o resultado fica vazio.', 'extrato-acao-caso'),
            ESCUTA('o resultado final foi positivo?', 'comparação', 'O extrato parado com o resultado vazio.', 4, 'passar a vez', 'extrato-acao-caso'),
        ],
        termina='O extrato da posição com compra, máxima, venda, dividendos e custos e o resultado vazio.',
    ),
    K + 'a12-p02': dict(
        elenco=['helena', 'debora'], cenario='bolsa-placar',
        objetos=['mercado-bolsa', 'placar-indice', 'barra-carteira', 'fichas-fundos', 'carteira-caso'],
        linhas=[
            L('Onde as ações são compradas e vendidas?', 'conjunto', 'Um mercado organizado vira painel desenhado: quem vende encontra quem compra; ao lado, um placar, sem nomes reais, para o índice.', 'Helena `apresentar`', 'painel', 'situar', 'placar-indice', 'troca de estado', pose='apresentar'),
            L('Débora tem uma carteira pequena de duas ações', 'médio', 'Débora com o celular; a carteira tem duas fichas, uma grande com seta para cima e uma pequena.', 'Débora, expressão `curiosa`', 'placar', 'a situação', 'barra-carteira', 'aparecer'),
            ESCUTA('A carteira inteira subiu?', 'médio', 'As duas fichas paradas.', 3, 'participação: prever', 'barra-carteira'),
            L('Em reais: X ganhou sessenta, Y perdeu cem', 'comparação', 'Barra da carteira, 2.000, com 1.500 de X e 500 de Y; X ganha 60, Y perde 100, e a barra termina 40 menor.', 'Helena `apontar-d` para a barra', 'fichas', 'pesos', 'barra-carteira', 'barra em escala fixa', pose='apontar-d'),
            L('Na bolsa também há fundos e certificados', 'detalhe', 'Quatro fichas aparecem uma por vez, cada uma com o seu ícone: placar (ETF), galpão (FII), plantação (Fiagro) e globo (BDR).', 'Helena `contar-dedos`, um a quatro', 'barra', 'cada instrumento, uma função', 'fichas-fundos', 'aparecer', pose='contar-dedos'),
            CASO('Agora uma carteira de estudo', 'Fusão para a carteira do caso: 60% em A com +10% e 40% em B com −15%; as quatro fichas dos instrumentos sem ligação; o placar em branco.', 'carteira-caso'),
            ESCUTA('a carteira sobe, cai ou fica estável?', 'comparação', 'A carteira parada e o placar em branco.', 4, 'passar a vez', 'carteira-caso'),
        ],
        termina='A carteira de 60% e 40% com as variações de A e B, as fichas sem ligação e o placar em branco.',
    ),
    },
),
13: dict(
    objetivo='Calcular o ganho real dividindo os fatores e comparar propostas em datas diferentes pelo valor presente.',
    bncc='EM13MAT304 em parte · EM13MAT104 · EM13MAT508 em parte',
    faca='Como no vídeo: prever se o retorno real passa de 4%, organizar ganho bruto, líquido e real, refazer com a cesta 10% mais cara e explicar por que a diferença de taxas não é exata. Agora outro caso: prever qual proposta vale mais hoje, trazer as parcelas a hoje, calcular o valor com a tarifa e escolher a proposta que passa à frente.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debora'], cenario='restaurante-trabalho',
        objetos=['extrato-bruto-liquido', 'prato-do-dia', 'fila-pratos', 'regua-fatores', 'caso-saldo'],
        linhas=[
            L('Há um ano, Débora aplicou cinco mil reais', 'conjunto', 'Restaurante perto do trabalho: Débora olha o extrato no celular, com bruto 5.350, descontos 50 e líquido 5.300. Helena entra pela direita.', 'Helena `apresentar`; Débora, expressão `satisfeita`', 'restaurante', 'situar', 'cena', 'aparecer', pose='apresentar'),
            ESCUTA('Seis por cento a mais de reais quer dizer seis por cento a mais de coisas?', 'médio', 'O extrato parado, o líquido em destaque.', 3, 'participação: prever', 'extrato-bruto-liquido'),
            L('o prato do dia passou de vinte e cinco para vinte e seis reais', 'detalhe', 'A placa do prato do dia troca 25 por 26.', 'Helena `apontar-d` para a placa', 'extrato', 'o preço mudou', 'prato-do-dia', 'troca de estado', pose='apontar-d'),
            L('Conte o saldo em almoços', 'comparação', 'Duas filas de pratos na mesma escala: 200 pratos antes e cerca de 204 agora.', 'Helena `contar-dedos`', 'placa', 'contar em coisas', 'fila-pratos', 'comparar lado a lado', pose='contar-dedos'),
            L('A conta exata divide os fatores', 'detalhe', 'Régua dos fatores: 1,06 dividido por 1,04 dá cerca de 1,02; ao lado, a subtração 6 − 4 com o rótulo aproximação.', 'Helena `pensar`', 'filas', 'a regra', 'regua-fatores', 'comparar lado a lado', pose='pensar'),
            CASO('Agora setecentos e cinquenta reais que viram oitocentos e cinquenta e cinco em um ano', 'Fusão para o caso: 750, 855 bruto, custos 15 e a cesta 8% mais cara; a escada do bruto ao real e a régua ficam vazias.', 'caso-saldo'),
            ESCUTA('o retorno real líquido passa de quatro por cento?', 'comparação', 'O caso parado, com a escada e a régua vazias.', 4, 'passar a vez', 'caso-saldo'),
        ],
        termina='O caso de 750 para 855 com custos de 15 e a cesta 8% mais cara, a escada do bruto ao real e a régua vazias.',
    ),
    K + 'a13-p02': dict(
        elenco=['helena', 'andre'], cenario='estacionamento-moto',
        objetos=['moto-antiga', 'linha-tempo-dois-anos', 'setas-fator', 'pilha-hoje', 'linha-tempo-caso'],
        linhas=[
            L('André vai vender a moto antiga', 'conjunto', 'Estacionamento da distribuidora: André ao lado da moto antiga; o colega, figurante, mostra duas propostas num papel. Helena entra pela esquerda.', 'Helena `apresentar`; André lê o papel', 'estacionamento', 'situar', 'cena', 'aparecer', pose='apresentar'),
            VOZ('andre', 'Somando as parcelas dá mais, então fico com o parcelado.', 'André fala, decidido, batendo no papel.', 'André fala, decidido', 'papel'),
            ESCUTA('Dá para somar valores de datas diferentes e comparar?', 'médio', 'O papel parado com as duas propostas.', 3, 'participação: prever', 'linha-tempo-dois-anos'),
            L('leve todos os valores para uma data comum', 'comparação', 'Linha do tempo de dois anos: hoje, ano 1 e ano 2; as parcelas de 1.650 e 1.815 nas suas datas.', 'Helena `apontar-d` para a linha', 'papel', 'data comum', 'linha-tempo-dois-anos', 'aparecer', pose='apontar-d'),
            L('voltar um ano divide por um vírgula um', 'comparação', 'Setas para a esquerda: 1.650 vira 1.500; 1.815 vira 1.650 e depois 1.500; as duas pilhas de 1.500 se juntam em hoje, ao lado da pilha de 2.900.', 'Helena `contar-dedos`, um e dois anos', 'linha', 'trazer para hoje', 'setas-fator', 'trajeto', pose='contar-dedos'),
            L('Esse valor trazido para hoje tem nome: valor presente', 'detalhe', 'As pilhas de hoje ganham o rótulo valor presente.', 'Helena `apresentar`', 'setas', 'nomear a ideia', 'pilha-hoje', 'aparecer', pose='apresentar'),
            CASO('Agora uma prestação de serviço', 'Fusão para a linha do caso: 790 hoje de um lado; 420 no mês 1 e 441 no mês 2 do outro, com 5% ao mês; nenhuma seta.', 'linha-tempo-caso'),
            ESCUTA('qual proposta vale mais hoje?', 'comparação', 'A linha parada, sem setas.', 4, 'passar a vez', 'linha-tempo-caso'),
        ],
        termina='A linha do tempo com 790 hoje e as parcelas de 420 e 441 nos meses 1 e 2, sem setas.',
    ),
    },
),
14: dict(
    objetivo='Calcular o custo mínimo de uma oferta, proteger o código de acesso e conferir uma taxa composta por outro caminho.',
    bncc='EM13CO08 · EM13LP39 em parte · EM13MAT304 em parte',
    faca='Como no vídeo: prever qual oferta confirmada custa menos, somar só os custos verificados de B, calcular a diferença com seis meses de assinatura e escolher como verificar o desconto com segurança. Agora outro caso: prever qual taxa reproduz o saldo, reconstruir os saldos, calcular a taxa no regime simples e escolher como conferir.',
    clipes={
    K + 'a14-p01': dict(
        elenco=['helena', 'debora'], cenario='reuniao-online',
        objetos=['duas-lojas', 'asterisco-clube', 'barras-custo-minimo', 'mensagem-codigo', 'escudo-codigo', 'passos-se-enviou', 'ofertas-caso'],
        linhas=[
            L('Débora precisa de um fone com microfone', 'conjunto', 'Mesa de Débora com uma chamada de vídeo aberta e o fone velho com o fio remendado; no celular, as duas lojas desenhadas. Helena entra pela direita.', 'Helena `apresentar`; Débora compara as lojas', 'mesa', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('a compra exige assinar o clube da loja', 'detalhe', 'O asterisco da segunda loja se abre: clube por quatro meses, 25 por mês.', 'câmera parada', 'lojas', 'a letra miúda', 'asterisco-clube', 'troca de estado'),
            ESCUTA('O preço da vitrine é o preço da compra?', 'médio', 'As duas lojas paradas, o asterisco aberto.', 3, 'participação: prever', 'duas-lojas'),
            L('O custo mínimo junta tudo o que é obrigatório', 'comparação', 'Duas barras na mesma escala: 250 + 20 = 270 e 199 + 4 × 25 = 299.', 'Helena `contar-dedos`, quatro mensalidades', 'lojas', 'modelar', 'barras-custo-minimo', 'barra em escala fixa', pose='contar-dedos'),
            L('Aí chega uma mensagem', 'médio', 'Uma mensagem desenhada, sem link legível nem número real, promete 50 de desconto em troca do código do SMS.', 'Débora, expressão `duvida`', 'barras', 'nova pressão', 'mensagem-codigo', 'aparecer'),
            L('Código de acesso não se manda para ninguém', 'comparação', 'A mensagem é barrada por um escudo; um caminho alternativo leva ao site oficial digitado à mão.', 'Helena `palma`, firme e calma', 'barras', 'regra de segurança', 'escudo-codigo', 'troca de estado', pose='palma'),
            L('se o código já foi enviado', 'detalhe', 'Três passos em ícones: avisar a instituição pelo canal oficial, trocar a senha e acompanhar o extrato, com um relógio de agora.', 'Helena `apresentar`', 'escudo', 'o que fazer', 'passos-se-enviou', 'aparecer', pose='apresentar'),
            CASO('Agora duas ofertas', 'Fusão para as ofertas do caso: A com 320 e entrega; B com 270, frete 12 e três mensalidades de 15; a mensagem de 40 de desconto num canto, com o escudo. As barras ficam vazias.', 'ofertas-caso'),
            ESCUTA('qual oferta confirmada custa menos?', 'comparação', 'As duas ofertas paradas e as barras vazias.', 4, 'passar a vez', 'ofertas-caso'),
        ],
        termina='As ofertas A e B com os seus dados, a mensagem barrada pelo escudo e as duas barras vazias, sem total.',
    ),
    K + 'a14-p02': dict(
        elenco=['helena', 'debora', 'zappy'], cenario='sala-selecao',
        objetos=['cartao-questao', 'regua-fator', 'alternativas', 'linha-dois-anos', 'cartao-questao-caso'],
        linhas=[
            L('Débora está num processo seletivo', 'conjunto', 'Sala do processo seletivo: Débora com o cartão de uma questão e um lápis; nenhuma calculadora na mesa. Helena entra pela esquerda.', 'Helena `apresentar`; Débora, expressão `atencao`', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('ela sublinha a pergunta', 'detalhe', 'No cartão, a palavra anual ganha um sublinhado; dois anos ganha um círculo.', 'Débora sublinha', 'cartão', 'ler a pergunta', 'cartao-questao', 'contorno progressivo'),
            ESCUTA('Qual é a unidade da resposta?', 'médio', 'O cartão parado com o sublinhado.', 3, 'participação: identificar', 'cartao-questao'),
            L('O saldo final dividido pelo inicial dá o fator do período inteiro', 'comparação', 'Régua: 1.690 sobre 1.000 dá 1,69; ao lado, um quadrado de lado 1,3 com área 1,69.', 'Helena `apontar-d` para o quadrado', 'cartão', 'modelar', 'regua-fator', 'separar e juntar', pose='apontar-d'),
            L('A segunda armadilha é dividir sessenta e nove por dois', 'comparação', 'Três alternativas lado a lado, 69%, 34,5% e 30%; as duas primeiras ganham as etiquetas acumulada e metade de 69.', 'Helena `pensar`', 'régua', 'os enganos comuns', 'alternativas', 'comparar lado a lado', pose='pensar'),
            ZAPPY('E como você confere isso sem repetir a mesma conta?', 'médio', 'O Zappy pousa no canto do cartão, longe das alternativas, com um ponto de interrogação.', 'Zappy fala; Helena sorri, de boca parada', 'alternativas', 'parceiro de teste', 'cartao-questao', 'aparecer', pose='repouso'),
            L('Um caminho é reconstruir o saldo ano a ano', 'comparação', 'Linha de dois anos: 1.000, depois 1.300, depois 1.690, com um visto no fim.', 'Helena `contar-dedos`, dois anos', 'alternativas', 'conferir por outro caminho', 'linha-dois-anos', 'trajeto', pose='contar-dedos'),
            CASO('Agora a questão da atividade', 'Fusão para o cartão do caso: 400 vira 484 em dois períodos, regime composto; as três alternativas embaixo, sem marcação.', 'cartao-questao-caso'),
            ESCUTA('qual taxa reproduz esse saldo?', 'comparação', 'O cartão parado, as alternativas sem marcação e a régua vazia.', 4, 'passar a vez', 'cartao-questao-caso'),
        ],
        termina='O cartão do caso com 400 e 484 em dois períodos e as três alternativas sem marcação, com a régua do fator vazia.',
    ),
    },
),
}
