"""Cena, atuação, pausas e último quadro dos 28 clipes da Educação financeira do Arquiteto.

Um só conjunto de dados alimenta três saídas: o Na tela de cada parte em roteiros/curso.json (montado por
aplicar_revisao_20261222.py), os storyboards aula-NN.storyboard.md e o cenas.json (gerar_storyboards.py).
A fala não mora aqui: cada âncora é um trecho exato de roteiros/curso.json, e os dois scripts recusam âncora
que não esteja na fala. Laboratório de ideias (13 a 14 anos): a cena é uma bancada de projeto, com hipótese,
comparação e verificação; a câmera fica parada enquanto há número para ler.
"""

K = 'olitef-arquiteto-fundamentos-'

NOMES = {'helena': 'Helena', 'debinha-arquiteto': 'Debinha Arquiteto', 'dede-arquiteto': 'Dedé Arquiteto', 'zappy': 'Zappy'}

CENARIOS = {
    'sala-clube-foto': 'sala do clube de fotografia: bancada com as fotos da mostra, painel da verba e a barra do caixa',
    'quarto-dede': 'quarto de Dedé com o notebook de edição, o celular desenhado e o painel do extrato',
    'quarto-debinha': 'quarto de Debinha com o celular desenhado e o painel das três colunas',
    'sala-comissao': 'sala da comissão de formatura: bancada, quadro de cortiça e painel de comparação em duas colunas',
    'escrivaninha-dede': 'escrivaninha de Dedé com a folha do mês em duas colunas',
    'bancada-lojas': 'bancada da comissão com o notebook e as páginas das lojas A e B',
    'linha-meta': 'quarto de Debinha com a barra da meta e a linha do tempo dos meses',
    'feira-ciencias': 'pátio da feira de ciências com as faixas da verba e a mesa de som',
    'vitrine-ingresso': 'mural da comissão com a etiqueta do ingresso e o painel das bases',
    'bancada-juros': 'bancada da turma com as barras de capital e de juros',
    'quadro-caminhos': 'quadro de dois caminhos, simples em cima e compostos embaixo',
    'oficina-tio': 'oficina de bicicletas do tio, com a bancada de ferramentas e a faixa da prestação',
    'ponto-onibus': 'ponto de ônibus da escola com a cantina ao fundo e as barras da semana',
    'manchete-copom': 'celular com a manchete, mesa do Copom e a escala da taxa',
    'vila-exemplo': 'vila de exemplo com o sítio, a queijaria, a sala de violão e a vitrine de usados',
    'extrato-viagem': 'quarto de Debinha com o extrato da turma e as duas colunas do painel',
    'quarto-dede-show': 'quarto de Dedé com o pôster da banda e os três lugares do dinheiro',
    'simulador-contratos': 'tela desenhada do simulador da turma com a legenda lateral e os cartões de contrato',
    'anuncio-cdi': 'anúncio desenhado e a escala de taxas na bancada',
    'sala-avo': 'sala da avó de Dedé com o calendário de agosto e setembro',
    'rua-governo': 'rua com a escola, o posto de saúde, a estrada e o prédio do governo',
    'sala-avo-app': 'sala da avó de Debinha com o aplicativo desenhado e os cartões de papel',
    'painel-escudo': 'painel do escudo do FGC com os grupos de bancos',
    'sala-aula-simulacao': 'sala de aula com o painel da simulação e a linha do tempo da ação',
    'feira-bolsa': 'feira gigante que vira painel fictício de negociação',
    'quarto-debinha-fone': 'quarto de Debinha com o extrato e a vitrine do fone',
    'padaria': 'balcão da padaria do bairro com a linha do tempo de um ano',
    'quarto-loja-online': 'quarto de Debinha com o notebook e as duas lojas',
    'mesa-prova': 'mesa de estudo com o cartão da questão',
}


# zappy: pose oficial do Zappy quando a âncora é a fala dele; voz: Dedé ou Debinha, quando a âncora é a fala deles;
# tom: direção de voz da lista da casa para a fala que não é alegre (objeção, desânimo, plano), em zappy_no_video.tom()
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, zappy=None, voz=None, tom=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, zappy=zappy, voz=voz, tom=tom)


def ESCUTA(ancora, plano, imagem, segundos, funcao, alvo, atuacao='Helena `escuta`, boca em repouso', plano_alvo=None):
    return L(ancora, plano, imagem + f' **Pausa de {segundos} s.**', atuacao, 'tudo', funcao, alvo, 'lugar vazio pulsando',
             pose='escuta', pausa=segundos, plano_alvo=plano_alvo)


AULAS = {
1: dict(
    objetivo='Proteger a reserva antes de testar se uma proposta cabe, separar o saldo de hoje do limite e do agendado e reconhecer o Pix como meio que move o dinheiro.',
    bncc='EF08MA06',
    faca='Como no vídeo: prever quais suportes cabem, montar uma proposta com a reserva mínima, testar a reserva de R$ 55 e justificar a mudança. Agora outro caso: prever o saldo de hoje, registrar só os movimentos concluídos, testar o dia seguinte e escolher a frase que distingue os papéis.',
    clipes={
    K + 'a01-p01': dict(
        elenco=['helena', 'debinha-arquiteto', 'zappy'], cenario='sala-clube-foto',
        objetos=['fotos-mostra', 'meme-foto-balcao', 'etiquetas-reais', 'barra-caixa', 'cadeado-reserva', 'bloco-impressoes', 'cartao-painel', 'cartao-varal', 'figurante-grafico', 'figurantes-clube', 'abertura-curso', 'desenho-prever', 'desenho-testar', 'desenho-justificar'],
        linhas=[
            L('Oi, eu sou a Helena', 'médio', 'Abertura do curso: Helena na bancada de projeto, sobre fundo azul; atrás dela, quatro ícones aparecem um por vez, presos às palavras da fala: um crachá de trabalho, um capelo de formatura, um carrinho de compras e um celular trincado.', 'Helena `apresentar`', 'fundo', 'apresentar o curso', 'abertura-curso', 'aparecer', pose='apresentar'),
            L('Eu faço a conta rápida, e você me pega no erro!', 'médio', 'O Zappy entra voando e pousa na bancada, longe dos ícones, e fala.', 'Zappy fala; Helena sorri, de boca parada', 'ícones', 'apresentar o companheiro', 'zappy', 'mover', pose='repouso', zappy='falando'),
            L('Você vai prever antes de calcular', 'comparação', 'Três desenhos entram um por vez, cada um quando é falado: um balão com ponto de interrogação (prever), uma alavanca que muda uma condição (testar) e uma seta que volta com um visto (justificar), sem nenhum caso da atividade.', 'Helena `contar-dedos`, um a três', 'Zappy', 'o que o estudante vai fazer', 'desenho-prever', 'aparecer', pose='contar-dedos'),
            L('Primeiro você assiste, e depois é você quem testa no Faça você', 'médio', 'Os três desenhos se juntam num quadro do Faça você, sem nenhum caso da atividade.', 'Helena `apontar-d` para o quadro', 'desenhos', 'como as aulas funcionam', 'desenho-testar', 'separar e juntar', pose='apontar-d'),
            L('Vamos começar?', 'médio', 'A abertura sai da tela por fusão; o Zappy voa para fora.', 'Helena `apresentar`', 'fundo', 'passar para a história', 'abertura-curso', 'mover', pose='apresentar'),
            L('O clube de fotografia da escola vai montar uma mostra no pátio', 'conjunto', 'Sala do clube: Debinha organiza fotos na bancada, em três áreas fixas (fotos, gráfica e verba); colegas figurantes penduram molduras ao fundo. Helena entra pela direita.', 'Helena `apresentar`; Debinha escolhe uma foto, expressão `curiosa`', 'sala', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('pagar as impressões com uma das fotos da mostra', 'médio', 'Meme vetorial de 2 s: no balcão da gráfica, Debinha estende a foto emoldurada e o dono, figurante, levanta uma sobrancelha.', 'Helena `pensar` e sorri', 'balcão', 'humor da situação', 'meme-foto-balcao', 'troca de estado', pose='pensar'),
            ESCUTA('Será que a gráfica topou?', 'médio', 'O meme parado no balcão, a foto no ar.', 3, 'participação: prever', 'meme-foto-balcao'),
            L('todo mundo aceita a mesma medida, o real', 'comparação', 'A seta foto e impressão entre as áreas é riscada; no lugar, etiquetas de impressão, papel e tinta em reais aparecem lado a lado, do mesmo tamanho.', 'Helena `apontar-d` para as etiquetas', 'bancada', 'nomear a ideia', 'etiquetas-reais', 'comparar lado a lado', pose='apontar-d'),
            L('O caixa da mostra tem cento e oitenta reais', 'comparação', 'Uma barra de 180 em escala fixa, presa ao painel da bancada.', 'Helena sai do quadro; câmera parada', 'etiquetas', 'situar o dinheiro', 'barra-caixa', 'barra em escala fixa'),
            L('Essa é a reserva, e ela sai primeiro', 'comparação', 'O trecho de 40 da barra se separa, ganha um cadeado e o rótulo reserva; o resto da barra recebe o número 140.', 'sem personagem no quadro', 'resto da barra', 'nomear a ideia', 'cadeado-reserva', 'separar e juntar'),
            L('As impressões custam oitenta e nove reais e cinquenta centavos', 'comparação', 'O bloco das impressões, 89,50, ocupa a sua parte da barra; o que sobra fica pontilhado, sem número.', 'Debinha confere a nota da gráfica; câmera parada', 'cadeado', 'mostrar o gasto', 'bloco-impressoes', 'barra em escala fixa'),
            L('um painel, por cinquenta reais, ou um varal, por trinta e dois', 'comparação', 'Os cartões do painel, 50, e do varal, 32, na mesma escala, encostados ao lado do trecho pontilhado, sem entrar nele.', 'Helena volta, `pensar`', 'barra', 'abrir a hipótese', 'cartao-painel', 'comparar lado a lado', pose='pensar'),
            ESCUTA('quais suportes cabem no que sobrou, testando um de cada vez?', 'comparação', 'Os dois cartões fora da barra e o trecho livre pontilhado, sem conta.', 4, 'passar a vez', 'barra-caixa'),
        ],
        termina='A barra de 180 com a reserva trancada, o bloco das impressões e o trecho livre pontilhado; os cartões do painel e do varal ficam fora, sem conta.'),
    K + 'a01-p02': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='quarto-dede',
        objetos=['notebook-edicao', 'celular', 'caixa-conta', 'seta-pix', 'predio-banco', 'cartao-debito', 'etiqueta-limite', 'calendario-semana', 'cartao-agendado', 'extrato-cinco-linhas', 'figurante-padeira'],
        linhas=[
            L('Dedé arrumou o primeiro trabalho', 'conjunto', 'Quarto de Dedé: ele edita um vídeo da padaria no notebook; na tela, um pão girando. Helena entra pela esquerda.', 'Helena `apresentar`; Dedé concentrado, expressão `curiosa`', 'quarto', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('Oitenta reais, sou praticamente um empresário!', 'médio', 'Dedé fala, de peito estufado, com o celular na mão.', 'Dedé fala, `comemorar` curto', 'notebook', 'o que ele sente', 'dede-arquiteto', 'troca de estado', voz='dede-arquiteto', tom='[excited]'),
            L('se sentiu rico por uns cinco segundos', 'médio', 'O celular desenhado vibra com uma notificação sem marca; Dedé ergue o punho e, no quadro seguinte, abaixa devagar.', 'Helena sorri', 'notebook', 'humor da situação', 'celular', 'troca de estado'),
            L('ele só leva o dinheiro de uma conta para outra', 'comparação', 'Duas caixas de conta, a da padaria e a de Dedé; uma seta Pix leva 50 de uma para a outra, e a primeira fica 50 menor. O prédio do banco, ao fundo, registra a linha.', 'Helena `apontar-d` para a seta', 'caixas', 'trajeto do dinheiro', 'seta-pix', 'trajeto', pose='apontar-d'),
            L('o débito tira na hora do que já está na conta', 'comparação', 'O cartão de débito tira 14 da caixa de Dedé, que fica com 66; a conta 30 + 50 − 14 aparece ao lado.', 'Helena `contar-dedos`; câmera parada', 'seta', 'conferir', 'cartao-debito', 'mover', pose='contar-dedos'),
            ESCUTA('Dá para somar esse limite ao saldo?', 'comparação', 'A etiqueta limite, 100, flutua ao lado da caixa de 66, sem encostar.', 3, 'participação: prever', 'etiqueta-limite'),
            L('esse dinheiro não é de Dedé', 'comparação', 'A etiqueta do limite vai para fora da caixa, presa a uma corrente que leva ao prédio do banco, com o rótulo crédito.', 'Helena `apresentar`, expressão `atencao`', 'caixa de 66', 'nomear a ideia', 'etiqueta-limite', 'separar e juntar', pose='apresentar'),
            L('agendada para sexta', 'detalhe', 'O cartão da mensalidade fica preso na folha de sexta de um calendário da semana; a caixa de 66 não se mexe.', 'Helena `pensar`', 'caixa', 'o que ainda não saiu', 'cartao-agendado', 'aparecer', pose='pensar', plano_alvo='calendário'),
            L('Agora uma conta que começa o dia com noventa e cinco reais', 'comparação', 'Um extrato de cinco linhas: 95 no começo, Pix +65, débito −42, limite 80 e transferência de amanhã −30; o saldo fica vazio.', 'Helena sai do quadro; câmera parada', 'extrato', 'nova situação', 'extrato-cinco-linhas', 'aparecer'),
            ESCUTA('E o que muda amanhã?', 'comparação', 'O extrato parado com a linha do saldo vazia pulsando e uma marca tracejada em 100.', 4, 'passar a vez', 'extrato-cinco-linhas'),
        ],
        termina='O extrato de cinco linhas com o saldo vazio e a marca tracejada em 100; o limite e a transferência de amanhã ficam nas suas linhas, sem conta.'),
    }),
2: dict(
    objetivo='Separar necessidade de uso, preferência e pressão comercial e distinguir o resultado do mês do saldo final, sem contar o prometido.',
    bncc='EF69LP02 · EF08MA06',
    faca='Como no vídeo: prever quem depende do cabo hoje, ligar cada fato ao seu papel, testar o cabo emprestado e explicar o que mudou. Agora outro caso: prever se abril gerou sobra, reconstruir o fechamento, testar o apoio atrasado e explicar o caixa positivo com déficit.',
    clipes={
    K + 'a02-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='quarto-debinha',
        objetos=['tenis-rasgado', 'celular-anuncio', 'relogio-anuncio', 'tres-colunas', 'cartao-necessidade', 'cartao-preferencia', 'cartao-pressao', 'equipes-l-m', 'anuncio-cabo', 'contador-dois-minutos'],
        linhas=[
            L('Sabe quando aparece um anúncio com um relógio correndo', 'médio', 'Um celular desenhado com um anúncio sem marca e um relógio grande que corre. Helena entra pela direita.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'celular-anuncio', 'aparecer', pose='apresentar'),
            L('O dela rasgou na véspera da prova de atletismo da escola', 'conjunto', 'Debinha segura o tênis rasgado na sola; no celular, o modelo novo numa cor viva com o selo só hoje.', 'Debinha olha do tênis para o celular, expressão `duvida`', 'quarto', 'situar', 'tenis-rasgado', 'aparecer'),
            L('Essa cor é perfeita, eu compro hoje mesmo!', 'médio', 'Debinha fala, com o tênis rasgado numa mão e o celular do anúncio na outra.', 'Debinha fala, empolgada', 'painel', 'o desejo dela', 'debinha-arquiteto', 'troca de estado', voz='debinha-arquiteto', tom='[excited]'),
            L('Ali tinha três coisas misturadas', 'comparação', 'Três colunas vazias aparecem no painel, cada uma com um ícone: tênis, paleta de cor e relógio.', 'Helena `contar-dedos`, até três', 'objetos', 'organizar', 'tres-colunas', 'aparecer', pose='contar-dedos'),
            L('A necessidade de uso é o que trava o objetivo', 'comparação', 'O tênis rasgado vai para a coluna do tênis, que ganha o cartão necessidade; ao lado, um segundo tênis inteiro, sem prova marcada, fica fora da coluna.', 'Helena `apontar-d`', 'colunas', 'nomear a ideia', 'cartao-necessidade', 'mover', pose='apontar-d'),
            L('A preferência é legítima', 'comparação', 'A cor nova vai para a coluna da paleta, com o cartão preferência e uma setinha para um calendário: depois.', 'Helena `apresentar`', 'colunas', 'nomear a ideia', 'cartao-preferencia', 'mover', pose='apresentar'),
            L('o relógio do anúncio é pressão comercial', 'comparação', 'O relógio vai para a terceira coluna, com o cartão pressão; os números do relógio continuam correndo, mas a etiqueta do preço não muda.', 'Helena `pensar`', 'colunas', 'nomear a ideia', 'cartao-pressao', 'mover', pose='pensar'),
            L('Agora duas equipes da turma recebem o mesmo anúncio de cabo', 'comparação', 'Duas mesas lado a lado, L e M, com o mesmo anúncio de cabo e um contador de dois minutos; na mesa L, um conector vazio; na M, um cabo funcionando e um cartão de cor.', 'Helena sai do quadro; câmera parada', 'colunas pequenas no canto', 'nova situação', 'equipes-l-m', 'comparar lado a lado'),
            ESCUTA('quem depende de conseguir um cabo hoje?', 'comparação', 'As duas mesas paradas, o contador congelado e as três colunas vazias no canto.', 4, 'passar a vez', 'equipes-l-m'),
        ],
        termina='As mesas L e M lado a lado com o mesmo anúncio e o contador parado; as três colunas no canto ficam vazias.'),
    K + 'a02-p02': dict(
        elenco=['helena', 'dede-arquiteto', 'zappy'], cenario='escrivaninha-dede',
        objetos=['folha-colunas', 'barra-saldo-inicial', 'cartoes-entradas', 'cartoes-saidas', 'barra-resultado', 'bilhete-promessa', 'folha-festival', 'figurante-padeira'],
        linhas=[
            L('Dedé resolveu descobrir para onde vai o que ele ganha', 'conjunto', 'Escrivaninha de Dedé: uma folha dividida em entradas e saídas e, no alto, o saldo de 25 do começo de maio.', 'Helena `apresentar`; Dedé com o lápis atrás da orelha', 'mesa', 'situar', 'folha-colunas', 'aparecer', pose='apresentar'),
            L('entraram sessenta das edições de vídeo e trinta de mesada', 'comparação', 'Cartões 60 e 30 entram na coluna de entradas; cartões 45 e 26 entram na de saídas; um bilhete de 40 com a palavra junho fica preso fora da folha.', 'Helena `apontar-d` para cada cartão quando é dito', 'saldo inicial', 'organizar', 'cartoes-entradas', 'contar', pose='apontar-d'),
            L('A primeira é o resultado de maio', 'comparação', 'As duas colunas se encontram numa barra: 90 − 71 = 19, com o rótulo resultado do mês.', 'Helena `contar-dedos`; câmera parada', 'saldo inicial', 'primeira conta', 'barra-resultado', 'separar e juntar', pose='contar-dedos'),
            L('A segunda é o saldo final', 'comparação', 'O bloco de 25 do começo desliza e se junta à barra de 19, formando 44, com o rótulo saldo final.', 'Helena `apresentar`', 'colunas', 'segunda conta', 'barra-saldo-inicial', 'separar e juntar', pose='apresentar'),
            L('Os quarenta da padaria já são praticamente do Dedé!', 'comparação', 'O Zappy pousa na beirada do painel e puxa o bilhete de 40 de junho para perto do saldo final.', 'Zappy fala, seguro; Helena `pensar`, de boca parada', 'saldo final', 'engano comum do Zappy', 'bilhete-promessa', 'mover', pose='pensar', zappy='falando', tom='[confident, clear, unhurried voice]'),
            ESCUTA('e os quarenta prometidos?', 'detalhe', 'O bilhete de 40 de junho parado fora da folha.', 3, 'participação: prever', 'bilhete-promessa', plano_alvo='bilhete'),
            L('isso tem nome: déficit', 'detalhe', 'Um cartão déficit aparece ao lado de uma barra de exemplo que desce abaixo de zero, sem números.', 'Helena `pensar`', 'folha', 'nomear', 'barra-resultado', 'aparecer', pose='pensar'),
            L('Agora o caixa do festival da turma', 'comparação', 'Uma folha nova do festival: saldo de 80 vindo de março no alto; entradas 260 e 90; saídas 210 e 100; promessa de 50 num bilhete à parte. O resultado e o saldo final ficam vazios.', 'Helena sai do quadro; câmera parada', 'folha de Dedé pequena no canto', 'nova situação', 'folha-festival', 'aparecer'),
            ESCUTA('abril gerou sobra ou falta?', 'comparação', 'A folha do festival parada, com as duas linhas de conta vazias pulsando.', 4, 'passar a vez', 'folha-festival'),
        ],
        termina='A folha do festival com o saldo de março, as entradas, as saídas e o bilhete da promessa; o resultado de abril e o saldo final ficam vazios.'),
    }),
3: dict(
    objetivo='Comparar a mesma quantidade com a entrega somada uma vez e conferir o saldo aporte a aporte para achar o prazo de uma meta.',
    bncc='EF08MA12 · EF09MA08',
    faca='Como no vídeo: prever a loja mais barata com entrega, comparar pedidos de 48 camisetas, testar o frete de R$ 24 e explicar quando A fica mais barata. Agora outro caso: prever quantos depósitos fecham a meta, testar o último mês e o anterior, testar o aporte menor e justificar o prazo novo.',
    clipes={
    K + 'a03-p01': dict(
        elenco=['helena', 'dede-arquiteto', 'zappy'], cenario='bancada-lojas',
        objetos=['notebook', 'pagina-loja-a', 'pagina-loja-b', 'pacote-doze', 'pacote-oito', 'cartao-preco-unidade', 'quadro-mesma-quantidade', 'letrinha-frete'],
        linhas=[
            L('A turma vai fazer camisetas para a viagem de formatura', 'conjunto', 'Bancada da comissão: Dedé abre duas páginas de loja desenhadas no notebook; uma pilha de 48 camisetas aparece em silhueta no quadro de cortiça.', 'Helena `apresentar`; Dedé rola a página', 'bancada', 'situar', 'notebook', 'aparecer', pose='apresentar'),
            L('A loja A vende um pacote com doze camisetas', 'comparação', 'Os pacotes lado a lado: A com 12 camisetas e a etiqueta 96; B com 8 e a etiqueta 68.', 'Helena `apontar-d`', 'notebook', 'comparar', 'pacote-doze', 'comparar lado a lado', pose='apontar-d'),
            ESCUTA('Qual parece mais barata?', 'comparação', 'Os dois pacotes parados, sem conta.', 3, 'participação: prever', 'pacote-doze'),
            L('dividir o preço do pacote pelo número de peças', 'detalhe', 'Cada pacote se abre em camisetas; uma etiqueta pequena acende em cada uma: 8 em A e 8,50 em B.', 'Helena `contar-dedos`; câmera parada', 'pacotes', 'método', 'cartao-preco-unidade', 'separar e juntar', pose='contar-dedos', plano_alvo='camisetas'),
            L('Mas quem compra uma camiseta só?', 'comparação', 'O Zappy pousa no canto do quadro de cortiça, longe das etiquetas, e fala.', 'Zappy fala, com humor; Helena, de boca parada', 'etiquetas', 'contraponto do Zappy', 'zappy', 'mover', zappy='falando'),
            L('compra quarenta e oito', 'comparação', 'O quadro de cortiça mostra o lugar de 48 camisetas em cada loja, em linhas vazias, sem pacotes e sem total.', 'Helena `apresentar`', 'etiquetas', 'mesma quantidade', 'quadro-mesma-quantidade', 'lugar vazio pulsando', pose='apresentar'),
            L('a loja A cobra trinta reais de entrega por pedido', 'detalhe', 'Uma letrinha embaixo do preço da loja A cresce até ficar legível: entrega 30 por pedido; na B, o selo entrega incluída.', 'Helena `pensar`, expressão `atencao`', 'quadro', 'detalhe que muda', 'letrinha-frete', 'troca de estado', pose='pensar', plano_alvo='letrinha'),
            ESCUTA('qual pedido de quarenta e oito camisetas sai mais barato?', 'comparação', 'As duas linhas de 48 vazias e a letrinha do frete à vista, sem total.', 4, 'passar a vez', 'quadro-mesma-quantidade'),
        ],
        termina='As duas lojas com as linhas de 48 camisetas vazias, as etiquetas por unidade e a letrinha da entrega; nenhum total.'),
    K + 'a03-p02': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='linha-meta',
        objetos=['celular-trincado', 'barra-meta', 'linha-meses', 'blocos-aporte', 'marca-meta', 'bloco-menor', 'cartoes-ajuste', 'barra-meta-turma'],
        linhas=[
            L('A tela do celular de Debinha trincou', 'médio', 'Debinha olha o celular com a tela trincada; ela suspira e anota um número num papel.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situar', 'celular-trincado', 'aparecer', pose='apresentar'),
            L('Cuidar dos primos à tarde vai pagar esse celular.', 'médio', 'Debinha fala, guardando o papel com o número no bolso.', 'Debinha fala, decidida', 'celular', 'o plano dela', 'debinha-arquiteto', 'troca de estado', voz='debinha-arquiteto', tom='[confident, clear, unhurried voice]'),
            L('ela descobre quanto falta', 'comparação', 'Uma barra da meta de 600 em escala fixa; o trecho de 150 já pintado e o resto marcado com 450.', 'Helena `apontar-d`; câmera parada', 'celular', 'primeiro passo', 'barra-meta', 'barra em escala fixa', pose='apontar-d'),
            L('Só que não existe meio aporte', 'comparação', 'Uma linha de meses abaixo da barra; um bloco de 80 só encaixa no fim de cada mês, nunca no meio.', 'Helena `pensar`', 'barra', 'regra da data', 'linha-meses', 'troca de estado', pose='pensar'),
            L('Depois do quinto, tem quinhentos e cinquenta', 'comparação', 'Os blocos de 80 encaixam um por mês; no quinto, a barra marca 550 abaixo da linha da meta; no sexto, passa dela com 630.', 'Helena `contar-dedos`; câmera parada', 'linha da meta', 'conferir', 'blocos-aporte', 'contar', pose='contar-dedos'),
            L('no segundo mês, ela ganhou menos e guardou quarenta', 'comparação', 'O bloco do segundo mês encolhe para 40; todos os saldos seguintes descem juntos, e o sexto para em 590, abaixo da meta.', 'Debinha `surpresa` contida', 'meta', 'uma mudança', 'bloco-menor', 'troca de estado'),
            ESCUTA('O que dá para fazer?', 'comparação', 'A barra parada em 590 e a linha da meta tracejada.', 3, 'participação: propor', 'barra-meta'),
            L('Esperar mais um mês ou reforçar um depósito com dez a mais', 'comparação', 'Dois cartões lado a lado: um sétimo mês na linha e um bloco reforçado; as duas barras chegam à linha da meta.', 'Helena `apresentar`', 'barra original', 'dois ajustes', 'cartoes-ajuste', 'comparar lado a lado', pose='apresentar'),
            L('Agora o projeto da turma', 'comparação', 'Uma barra nova da meta de 500, com 145 pintados, e a linha dos meses com blocos de 60 sem encaixar.', 'Helena sai do quadro; câmera parada', 'barra de Debinha pequena no canto', 'nova situação', 'barra-meta-turma', 'aparecer'),
            ESCUTA('quantos depósitos serão necessários para chegar à meta?', 'comparação', 'A barra de 500 com o trecho que falta pontilhado e os blocos de 60 parados ao lado da linha dos meses.', 4, 'passar a vez', 'barra-meta-turma'),
        ],
        termina='A barra da meta de 500 com 145 pintados, o trecho que falta pontilhado e os blocos de 60 fora da linha dos meses.'),
    }),
4: dict(
    objetivo='Representar a mesma parte como fração, decimal e porcentagem e calcular percentuais sucessivos com a base de cada momento.',
    bncc='EF08MA04 · EF09MA05',
    faca='Como no vídeo: prever se o som passa de 35%, converter a fração e distribuir o orçamento, testar o corte de 20% e explicar a relação que continua. Agora outro caso: prever o preço final da câmera, reconstruir a mudança de base, testar o desconto de 20% e explicar por que ele desfaz o aumento.',
    clipes={
    K + 'a04-p01': dict(
        elenco=['helena', 'dede-arquiteto', 'zappy'], cenario='feira-ciencias',
        objetos=['faixa-verba', 'faixa-oitavos', 'cartao-relacao', 'meme-pizza-quatro', 'cartao-fracao', 'cartao-decimal', 'cartao-porcento', 'marca-trinta-e-cinco'],
        linhas=[
            L('A feira de ciências da escola recebeu seiscentos e quarenta reais de verba', 'conjunto', 'Pátio da feira: uma faixa longa de 640 presa entre dois postes; ao lado, a mesa de som e as luzes.', 'Helena `apresentar`', 'pátio', 'situar', 'faixa-verba', 'aparecer', pose='apresentar'),
            L('Três oitavos dá quantos reais, afinal?', 'conjunto', 'O Zappy pousa num dos postes, longe da faixa, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'faixa', 'a pergunta do Zappy', 'zappy', 'mover', zappy='falando'),
            L('é uma relação, a parte do som em cada oito partes iguais da verba', 'comparação', 'A faixa se divide em oito partes iguais, sem números; três delas ganham o ícone do som.', 'Helena `apontar-d`; câmera parada', 'postes', 'nomear a ideia', 'faixa-oitavos', 'separar e juntar', pose='apontar-d'),
            L('Para virar reais, a fração precisa de um total', 'detalhe', 'O cartão 3/8 ao lado de um cartão total, que pisca uma vez.', 'Helena `pensar`', 'faixa', 'condição', 'cartao-relacao', 'troca de estado', pose='pensar'),
            L('Quando Dedé divide uma pizza em quatro pedaços iguais', 'médio', 'Meme vetorial de 2 a 3 s: Dedé e dois amigos com uma pizza em quatro pedaços; ele pega o seu e os outros já sumiram.', 'Helena sorri', 'faixa pequena no canto', 'humor da situação', 'meme-pizza-quatro', 'separar e juntar'),
            L('um dividido por quatro dá zero vírgula vinte e cinco', 'comparação', 'Três cartões entram um de cada vez, na ordem da fala: 1/4, 0,25 e 25%, ligados por sinais de igual.', 'Helena `contar-dedos`; câmera parada', 'pizza', 'uma representação por vez', 'cartao-decimal', 'aparecer', pose='contar-dedos'),
            L('o valor em reais é que depende do tamanho do total', 'comparação', 'Duas pizzas de tamanhos diferentes, cada uma com um quarto destacado do mesmo jeito.', 'Helena `apresentar`', 'cartões', 'conclusão', 'cartao-porcento', 'comparar lado a lado', pose='apresentar'),
            ESCUTA('passa de trinta e cinco por cento do total?', 'comparação', 'A faixa de 640 com os três oitavos do som marcados, sem número, e uma marca tracejada em 35%.', 4, 'passar a vez', 'faixa-oitavos'),
        ],
        termina='A faixa de 640 em oito partes, três com o ícone do som, sem valores, e a marca tracejada em 35%.'),
    K + 'a04-p02': dict(
        elenco=['helena'], cenario='vitrine-ingresso',
        objetos=['etiqueta-cinquenta', 'etiqueta-sessenta', 'etiqueta-quarenta-e-oito', 'seta-aumento', 'seta-desconto', 'cartao-base', 'cartao-camera', 'etiquetas-vazias'],
        linhas=[
            L('O ingresso da festa de formatura custava cinquenta reais', 'médio', 'No mural da comissão, a etiqueta do ingresso, 50, presa por um alfinete.', 'Helena `apresentar`, expressão `curiosa`', 'mural', 'situar', 'etiqueta-cinquenta', 'aparecer', pose='apresentar'),
            L('o ingresso foi para sessenta', 'comparação', 'Uma seta de aumento sai da etiqueta de 50 com o rótulo +20%; a etiqueta troca para 60.', 'Helena `apontar-d`; câmera parada', 'mural', 'primeira mudança', 'etiqueta-sessenta', 'troca de estado', pose='apontar-d'),
            ESCUTA('o preço volta para cinquenta?', 'comparação', 'A etiqueta de 60 e uma seta de desconto −20% ainda sem destino.', 3, 'participação: prever', 'seta-desconto'),
            L('o desconto é calculado sobre o preço que está valendo agora', 'comparação', 'A seta de desconto sai da etiqueta de 60, e não da de 50; o rótulo base se prende à de 60.', 'Helena `apresentar`', 'etiqueta de 50 apagada', 'base nova', 'cartao-base', 'trajeto', pose='apresentar'),
            L('o ingresso fica por quarenta e oito', 'comparação', 'A etiqueta troca para 48, ao lado da etiqueta de 50 do começo, alinhadas.', 'Helena `contar-dedos`; câmera parada', 'setas', 'conferir', 'etiqueta-quarenta-e-oito', 'comparar lado a lado', pose='contar-dedos'),
            L('por cento de quê?', 'detalhe', 'Um cartão grande com a pergunta por cento de quê, ao lado das duas setas.', 'Helena `pensar`', 'etiquetas', 'regra para guardar', 'cartao-base', 'aparecer', pose='pensar'),
            L('Agora uma câmera de quatrocentos e oitenta reais', 'comparação', 'O cartão da câmera com a etiqueta 480, uma seta +25% e uma seta −25%; as etiquetas depois de cada seta ficam vazias.', 'Helena sai do quadro; câmera parada', 'ingresso pequeno no canto', 'nova situação', 'cartao-camera', 'aparecer'),
            ESCUTA('O preço final fica acima, igual ou abaixo dos quatrocentos e oitenta?', 'comparação', 'As duas etiquetas vazias pulsando e uma linha tracejada na altura de 480.', 4, 'passar a vez', 'etiquetas-vazias'),
        ],
        termina='A câmera de 480 com as setas de +25% e −25% e as etiquetas seguintes vazias, ao lado da linha tracejada de 480.'),
    }),
5: dict(
    objetivo='Distinguir capital, juros e montante, calcular juros simples com taxa e prazo na mesma unidade e comparar a base dos juros simples e compostos.',
    bncc='EF08MA04 · EF09MA05',
    faca='Como no vídeo: prever os juros de meio ano, fazer taxa e prazo usarem a mesma unidade, testar a taxa por trimestre e explicar por que o resultado muda. Agora outro caso: prever a diferença final, comparar as bases do segundo período, testar o terceiro período composto e explicar os juros sobre juros.',
    clipes={
    K + 'a05-p01': dict(
        elenco=['helena', 'dede-arquiteto', 'debinha-arquiteto'], cenario='bancada-juros',
        objetos=['meme-patinete-alugado', 'barra-azul', 'barra-dourada', 'rotulos-capital-juros-montante', 'cartoes-unidade', 'barra-centesimos', 'linha-meses-vazia', 'seta-base'],
        linhas=[
            L('Sabe aqueles patinetes elétricos de aluguel?', 'médio', 'Meme vetorial de 2 a 3 s: Dedé passa num patinete com uma plaquinha de aluguel e um contador de minutos no guidão.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'analogia', 'meme-patinete-alugado', 'aparecer', pose='apresentar'),
            L('O valor emprestado se chama capital', 'comparação', 'Uma barra azul com o rótulo capital; uma barrinha dourada com brilho no contorno, rótulo juros; uma chave junta as duas com o rótulo montante.', 'Helena `apontar-d` para cada rótulo', 'meme', 'nomear', 'rotulos-capital-juros-montante', 'aparecer', pose='apontar-d'),
            L('a taxa sempre vem com uma unidade de tempo', 'detalhe', 'Três cartões de unidade, ao mês, ao ano e por trimestre, aparecem colados à barrinha dourada, um de cada vez.', 'Helena `contar-dedos`', 'barras', 'unidade da taxa', 'cartoes-unidade', 'aparecer', pose='contar-dedos', plano_alvo='cartões'),
            L('Numa simulação da turma, quinhentos reais rendem juros simples', 'comparação', 'A barra azul vira 500; ao lado, os cartões 2% ao mês e meio ano; abaixo, uma linha do tempo com os lugares dos juros vazios, sem marcar quantos períodos.', 'Helena sai do quadro; Debinha e Dedé anotam na bancada', 'rótulos', 'situar o caso', 'linha-meses-vazia', 'aparecer'),
            L('todo período a conta volta ao capital do começo', 'comparação', 'De cada lugar da linha sai uma seta que volta à mesma barra azul de 500, sem tocar em nada que se juntou.', 'Helena volta, `apresentar`', 'barra azul', 'base fixa', 'seta-base', 'trajeto', pose='apresentar'),
            L('a centésima parte de quinhentos, cinco reais', 'detalhe', 'A barra de 500 em cem segmentos finos; um segmento acende com o número 5.', 'Helena `contar-dedos`; câmera parada', 'setas', 'método', 'barra-centesimos', 'separar e juntar', pose='contar-dedos'),
            L('a taxa e o prazo precisam falar a mesma língua', 'comparação', 'Os cartões ao mês e meio ano ganham contornos diferentes; um ponto de interrogação fica entre eles.', 'Helena `pensar`', 'barra', 'mesma unidade', 'cartoes-unidade', 'troca de estado', pose='pensar'),
            ESCUTA('quanto essa simulação acumula só de juros?', 'comparação', 'A linha do tempo com os lugares das barrinhas douradas vazios e a barra azul de 500.', 4, 'passar a vez', 'linha-meses-vazia'),
        ],
        termina='A barra azul de 500, os cartões 2% ao mês e meio ano com contornos diferentes e a linha do tempo com os lugares dos juros vazios.'),
    K + 'a05-p02': dict(
        elenco=['helena', 'zappy'], cenario='quadro-caminhos',
        objetos=['meme-video-compartilhado', 'quadro-caminhos', 'seta-base', 'cartao-juros-sobre-juros', 'envelope-divida', 'quadro-caminhos-vazio'],
        linhas=[
            L('Sabe quando um vídeo começa a circular?', 'médio', 'Meme vetorial de 2 a 3 s: um celular com um vídeo; cada celular que recebe passa para outros dois, e a rede cresce para os lados.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'analogia', 'meme-video-compartilhado', 'aparecer', pose='apresentar'),
            L('Imagine trezentos reais a vinte por cento por período', 'comparação', 'Quadro de duas linhas, simples em cima e compostos embaixo, com as colunas começo, primeiro e segundo período; 300 no começo das duas.', 'Helena sai do quadro', 'quadro', 'situar', 'quadro-caminhos', 'aparecer'),
            L('os dois rendem sessenta e chegam a trezentos e sessenta', 'comparação', 'As duas linhas preenchem o primeiro período com 360, uma de cada vez.', 'sem personagem no quadro; câmera parada', 'começo', 'primeiro período', 'quadro-caminhos', 'contar'),
            ESCUTA('os dois caminhos somam o mesmo valor?', 'comparação', 'A coluna do segundo período vazia nas duas linhas.', 3, 'participação: prever', 'quadro-caminhos', atuacao='Helena volta, `escuta`, boca em repouso'),
            L('Sessenta de novo nos dois, deu empate!', 'comparação', 'O Zappy pousa no quadro e escreve 420 nas duas linhas do segundo período, com um sinal de igual.', 'Zappy fala, seguro; Helena `pensar`, de boca parada', 'coluna do primeiro período', 'engano comum do Zappy', 'quadro-caminhos', 'aparecer', pose='pensar', zappy='falando', tom='[confident, clear, unhurried voice]'),
            L('Nos juros simples, a conta volta aos trezentos do começo', 'comparação', 'Uma seta sai do 300 da linha de cima até o segundo período, que recebe 420.', 'Helena `apontar-d`', 'linha de baixo', 'base fixa', 'seta-base', 'trajeto', pose='apontar-d'),
            L('Nos juros compostos, a base passa a ser os trezentos e sessenta', 'comparação', 'Uma seta sai do 360 da linha de baixo até o segundo período, que recebe 432.', 'Helena `apresentar`', 'linha de cima', 'base que muda', 'seta-base', 'trajeto', pose='apresentar'),
            L('Esses doze a mais são juros sobre juros', 'comparação', 'Os 12 de diferença entre 420 e 432 ganham contorno dourado, com o rótulo juros sobre juros.', 'Helena `pensar`', 'quadro', 'nomear', 'cartao-juros-sobre-juros', 'contorno progressivo', pose='pensar'),
            L('numa dívida que fica parada sem pagamento', 'médio', 'Um envelope de conta esquecido na gaveta cresce um pouco a cada virada de página do calendário.', 'Helena `pensar`, expressão `atencao`', 'quadro', 'o outro lado', 'envelope-divida', 'troca de estado', pose='pensar'),
            L('Agora dois caminhos começam com quatrocentos reais', 'comparação', 'Um quadro novo de duas linhas com 400 no começo e as colunas do primeiro e do segundo período vazias.', 'Helena sai do quadro', 'quadro de 300 pequeno no canto', 'nova situação', 'quadro-caminhos-vazio', 'aparecer'),
            ESCUTA('de quanto será a diferença no fim, e de onde ela vem?', 'comparação', 'As colunas vazias pulsando nas duas linhas.', 4, 'passar a vez', 'quadro-caminhos-vazio', atuacao='Helena volta, `escuta`, boca em repouso'),
        ],
        termina='O quadro dos dois caminhos com 400 no começo e as colunas do primeiro e do segundo período vazias.'),
    }),
6: dict(
    objetivo='Separar a prestação em juros e amortização e comparar uma cesta atualizada com uma verba que subiu menos, distinguindo o preço isolado do índice.',
    bncc='EF09MA05 · EF08MA04',
    faca='Como no vídeo: prever se a dívida fica abaixo de R$ 470, separar juros, amortização e saldo, testar a tarifa dentro da prestação e explicar a diferença. Agora outro caso: prever se a verba cobre a cesta, atualizar os preços, testar a alimentação mais barata e explicar por que um preço não mede a inflação do país.',
    clipes={
    K + 'a06-p01': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='oficina-tio',
        objetos=['figurante-tio', 'ferramentas', 'barra-divida', 'cartao-taxa', 'faixa-prestacao', 'conta-rapida', 'parte-juros', 'parte-amortizacao', 'marca-quatrocentos-setenta'],
        linhas=[
            L('Aos sábados, Dedé ajuda na oficina de bicicletas do tio', 'conjunto', 'Oficina: Dedé aperta um pedal enquanto o tio, figurante, mostra um papel do banco; ferramentas novas na parede.', 'Helena `apresentar`; Dedé limpa as mãos e pega o papel', 'oficina', 'situar', 'cena', 'aparecer', pose='apresentar'),
            L('A dívida está em seiscentos reais', 'comparação', 'Uma barra da dívida de 600 em escala fixa, o cartão 3% ao mês e a faixa da prestação de 138.', 'Helena sai do quadro; câmera parada', 'oficina ao fundo', 'situar o dinheiro', 'barra-divida', 'barra em escala fixa'),
            L('Dedé fez a conta rápida', 'comparação', 'A faixa inteira de 138 entra na barra e corta a dívida; aparece 462 escrito a lápis.', 'Dedé confiante, expressão `satisfeita`', 'cartão da taxa', 'hipótese', 'conta-rapida', 'mover'),
            ESCUTA('Faz sentido?', 'comparação', 'O 462 a lápis parado, com um ponto de interrogação ao lado.', 3, 'participação: conferir', 'conta-rapida', atuacao='Helena volta, `escuta`, boca em repouso; Dedé `pensar`'),
            L('A prestação tem duas partes', 'comparação', 'A faixa de 138 volta e se divide em duas partes coloridas, sem números: juros, com brilho no contorno, e amortização.', 'Helena `apresentar`', 'barra da dívida', 'separar', 'faixa-prestacao', 'separar e juntar', pose='apresentar'),
            L('Só o que sobra depois dos juros diminui a dívida', 'comparação', 'Só a parte amortização entra na barra da dívida; a parte juros vai para uma caixinha ao lado, com o ícone de quem emprestou.', 'Helena `apontar-d`', 'barra', 'nomear a ideia', 'parte-amortizacao', 'mover', pose='apontar-d'),
            L('vale olhar o total de todas as prestações e o prazo', 'detalhe', 'Uma fila de faixas de prestação iguais se estende numa linha do tempo, com o total ao fim, sem número.', 'Helena `pensar`', 'barra', 'critério', 'faixa-prestacao', 'aparecer', pose='pensar'),
            ESCUTA('a dívida fica abaixo de quatrocentos e setenta reais?', 'comparação', 'A barra da dívida de 600 com o pedaço da amortização pontilhado, sem número, e uma marca tracejada em 470.', 4, 'passar a vez', 'barra-divida'),
        ],
        termina='A barra da dívida de 600, a faixa de 138 dividida sem números e a marca tracejada em 470; o novo saldo fica vazio.'),
    K + 'a06-p02': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='ponto-onibus',
        objetos=['barra-onibus', 'barra-lanche', 'barra-mesada', 'seta-aumento', 'cartao-poder-de-compra', 'cartao-inflacao', 'cartao-ipca', 'cesta-ampla', 'barras-cesta-equipe'],
        linhas=[
            L('Debinha gasta, por semana, cinquenta reais de ônibus e cinquenta de lanche', 'conjunto', 'Ponto de ônibus da escola: Debinha com a mochila; ao lado, duas barras de 50 lado a lado, ônibus e lanche, somando 100.', 'Helena `apresentar`; Debinha olha o cartão de passagem', 'ponto', 'situar', 'barra-onibus', 'barra em escala fixa', pose='apresentar'),
            L('a passagem subiu vinte por cento', 'comparação', 'Uma seta de aumento só na barra do ônibus; a do lanche não se mexe. A barra da mesada, 100, aparece ao lado com uma setinha de +5%.', 'Helena `apontar-d`', 'barra do lanche', 'o que mudou', 'seta-aumento', 'troca de estado', pose='apontar-d'),
            L('Mesada maior, agora vai sobrar dinheiro toda semana!', 'comparação', 'Debinha fala, de olho na setinha de +5% da mesada.', 'Debinha fala, animada', 'barras', 'a aposta dela', 'debinha-arquiteto', 'troca de estado', voz='debinha-arquiteto'),
            ESCUTA('Mas consegue comprar a mesma coisa?', 'comparação', 'As barras paradas, antes das contas.', 3, 'participação: prever', 'barra-mesada'),
            L('o ônibus foi a sessenta', 'comparação', 'A barra do ônibus cresce até 60 e a semana vira 110; a mesada cresce até 105; as duas pilhas ficam alinhadas pela base, na mesma escala.', 'Helena `contar-dedos`; câmera parada', 'barra do lanche', 'conferir', 'barra-onibus', 'barra em escala fixa', pose='contar-dedos'),
            L('aplicar essa taxa à semana inteira exageraria', 'detalhe', 'Uma tentativa de seta de 20% sobre a semana inteira é riscada; a barra do lanche continua igual.', 'Helena `pensar`', 'barras', 'erro provável', 'barra-lanche', 'troca de estado', pose='pensar'),
            L('perdeu poder de compra', 'comparação', 'O vão de 5 entre a pilha da semana e a da mesada ganha contorno; o cartão poder de compra aparece embaixo.', 'Debinha `pensar`', 'pilhas', 'nomear a ideia', 'cartao-poder-de-compra', 'contorno progressivo'),
            L('o IPCA é um índice que acompanha uma cesta bem ampla', 'comparação', 'Uma cesta grande com muitos itens de pesos diferentes (comida, luz, transporte, remédio), com o cartão IPCA; a cesta de Debinha aparece pequena ao lado.', 'Helena `apresentar`', 'pilhas pequenas no canto', 'índice', 'cesta-ampla', 'comparar lado a lado', pose='apresentar'),
            L('Agora a cesta da equipe', 'comparação', 'Barras da equipe em escala fixa: transporte 80 e alimentação 120, somando 200; ao lado, a barra da verba de 200, com as setas +25% e +5% sem resultado.', 'Helena sai do quadro; câmera parada', 'cesta ampla pequena', 'nova situação', 'barras-cesta-equipe', 'barra em escala fixa'),
            ESCUTA('a verba nova cobre a mesma cesta?', 'comparação', 'As duas pilhas com os trechos novos pontilhados, sem valores.', 4, 'passar a vez', 'barras-cesta-equipe'),
        ],
        termina='A cesta da equipe e a verba lado a lado, com as setas de +25% e +5% e os trechos novos pontilhados, sem valores.'),
    }),
7: dict(
    objetivo='Ler a Selic, a taxa DI e o IPCA pelo que medem, distinguir pontos percentuais de variação relativa e somar só a produção final e nova de um período.',
    bncc='EF08MA04 · EF09MA21',
    faca='Como no vídeo: prever a alta da meta em pontos percentuais, ligar os números às medidas, testar a alta relativa e dizer o que o cálculo autoriza. Agora outro caso: prever o valor final produzido na ilha, contar cada bem ou serviço final novo uma vez, testar a comissão e explicar o que o PIB não mostra.',
    clipes={
    K + 'a07-p01': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='manchete-copom',
        objetos=['celular-manchete', 'figurante-tio', 'mostrador-ponteiro', 'mesa-copom', 'cartao-di', 'cartao-ipca', 'escala-taxa', 'boletim-exemplo'],
        linhas=[
            L('Dedé estava rolando o celular quando apareceu uma manchete', 'médio', 'Celular desenhado com a manchete o Copom subiu a Selic, com selo de exemplo; o tio, figurante, espia por cima do ombro.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'celular-manchete', 'aparecer', pose='apresentar'),
            L('uma espécie de ponteiro grande que puxa as outras taxas', 'comparação', 'Um mostrador com um ponteiro grande, Selic; quando ele sobe, ponteiros menores, empréstimo e cartão, sobem um pouco, cada um num ritmo.', 'Helena `apontar-d`', 'celular', 'analogia', 'mostrador-ponteiro', 'troca de estado', pose='apontar-d'),
            L('Quem define a meta dessa taxa é o Copom', 'conjunto', 'Mesa do Copom desenhada, com figurantes de terno e blazer sem rosto detalhado e um calendário de reuniões.', 'Helena `apresentar`', 'mostrador', 'quem decide', 'mesa-copom', 'aparecer', pose='apresentar'),
            L('a taxa DI, ligada ao CDI, que é a referência dos empréstimos entre os bancos', 'comparação', 'Dois cartões entram ao lado do mostrador: taxa DI, com dois prédios de banco ligados por uma seta, e IPCA, com uma cesta de compras.', 'Helena `contar-dedos`, até dois', 'mostrador', 'nomear', 'cartao-di', 'aparecer', pose='contar-dedos'),
            L('Imagine uma taxa que foi de cinco para seis por cento', 'comparação', 'Uma escala vertical de taxas com marcas em 5 e 6; uma régua mede a distância entre as duas.', 'Helena sai do quadro; câmera parada', 'cartões', 'exemplo', 'escala-taxa', 'comparar lado a lado'),
            L('A diferença é de um ponto percentual', 'detalhe', 'A distância entre 5 e 6 acende com o rótulo 1 ponto percentual.', 'sem personagem no quadro; câmera parada', 'escala', 'nomear', 'escala-taxa', 'contorno progressivo', plano_alvo='escala'),
            L('o aumento foi de um quinto, ou seja, vinte por cento', 'comparação', 'O trecho de 0 a 5 se divide em cinco partes iguais; o trecho de 5 a 6 tem o tamanho de uma delas.', 'Helena volta, `apontar-d`; câmera parada', 'escala', 'outra leitura', 'escala-taxa', 'separar e juntar', pose='apontar-d'),
            L('Agora um boletim de exemplo, com dados do mesmo ano', 'comparação', 'Um boletim com selo de exemplo e três linhas: meta da Selic de 8 para 10, taxa DI 9 e IPCA 4; nenhuma diferença desenhada.', 'Helena sai do quadro; câmera parada', 'escala pequena no canto', 'nova situação', 'boletim-exemplo', 'aparecer'),
            ESCUTA('de quantos pontos percentuais foi a alta da meta?', 'comparação', 'O boletim parado e uma régua vazia ao lado da linha da meta.', 4, 'passar a vez', 'boletim-exemplo'),
        ],
        termina='O boletim de exemplo com as três linhas e a régua vazia ao lado da meta, sem diferença calculada.'),
    K + 'a07-p02': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='vila-exemplo',
        objetos=['painel-feira', 'sitio-leite', 'queijaria', 'sala-violao', 'vitrine-usados', 'barra-leite', 'barra-queijo', 'cartao-pib', 'caixa-producao', 'painel-ilha'],
        linhas=[
            L('o grupo de Dedé quer mostrar o que uma vila de exemplo produziu no ano', 'conjunto', 'Dedé monta um painel para a feira com o mapa desenhado de uma vila: sítio, queijaria, sala de violão e vitrine de usados.', 'Helena `apresentar`; Dedé prende o mapa', 'vila', 'situar', 'painel-feira', 'aparecer', pose='apresentar'),
            L('nem tudo é produção nova', 'comparação', 'Quatro cartões de valor surgem sobre o mapa, um em cada lugar: leite 50, queijo 150, aulas 60 e celular usado 200.', 'Helena `pensar`', 'mapa', 'abrir a pergunta', 'vitrine-usados', 'aparecer', pose='pensar'),
            L('O PIB, o Produto Interno Bruto', 'detalhe', 'O cartão PIB com uma caixa vazia ao lado, a caixa da produção do ano.', 'Helena `apresentar`', 'mapa', 'nomear', 'cartao-pib', 'aparecer', pose='apresentar', plano_alvo='cartão'),
            L('o preço do queijo já carrega o leite dentro dele', 'comparação', 'A barra do leite, 50, entra dentro da barra do queijo, 150, e some ali; só a barra do queijo vai para a caixa.', 'Helena `apontar-d`; câmera parada', 'caixa', 'sem contar duas vezes', 'barra-queijo', 'separar e juntar', pose='apontar-d'),
            L('As aulas de violão, de sessenta reais', 'comparação', 'O cartão das aulas, 60, vai para a caixa; o do celular usado volta para a vitrine com uma etiqueta de data antiga.', 'Helena `contar-dedos`', 'caixa', 'o que entra e o que fica fora', 'sala-violao', 'mover', pose='contar-dedos'),
            L('a vila produziu duzentos e dez', 'comparação', 'A caixa da produção mostra 150 + 60 = 210.', 'sem personagem no quadro; câmera parada', 'mapa', 'conferir', 'caixa-producao', 'aparecer'),
            L('Agora a ilha da atividade', 'comparação', 'Um painel novo da ilha: frutas 80, sucos 220, consertos 140 e bicicleta usada 120; a caixa da produção fica vazia, e uma fila de casinhas com ponto de interrogação aparece embaixo.', 'Helena sai do quadro; câmera parada', 'vila pequena no canto', 'nova situação', 'painel-ilha', 'aparecer'),
            ESCUTA('o que ele ainda não conta sobre cada pessoa da ilha?', 'comparação', 'A caixa vazia da ilha e as casinhas com ponto de interrogação, paradas.', 4, 'passar a vez', 'painel-ilha'),
        ],
        termina='O painel da ilha com os quatro cartões, a caixa da produção vazia e as casinhas com ponto de interrogação.'),
    }),
8: dict(
    objetivo='Separar no extrato o dinheiro movido por decisão do que a aplicação gerou e distinguir riscos de crédito, de mercado e de liquidez pela data em que o dinheiro fica disponível.',
    bncc='EF08MA06 · EF09MA05',
    faca='Como no vídeo: prever o que a aplicação acrescentou, montar o saldo de fechamento, testar o aporte maior e explicar o resultado líquido. Agora outro caso: prever o resgate que atende ao prazo, associar cada risco a um evento, testar a data nova e explicar por que a escolha muda.',
    clipes={
    K + 'a08-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='extrato-viagem',
        objetos=['notebook', 'extrato-quatro-linhas', 'cofrinho', 'cartao-investir', 'coluna-decisao', 'coluna-aplicacao', 'bilhete-bonus', 'barra-saldo'],
        linhas=[
            L('Debinha é a tesoureira da viagem de formatura', 'conjunto', 'Quarto de Debinha: ela abre o extrato da turma no notebook e arregala os olhos para o saldo, sem número legível.', 'Helena `apresentar`; Debinha `surpresa` contida', 'quarto', 'situar', 'notebook', 'aparecer', pose='apresentar'),
            ESCUTA('A aplicação rendeu tudo isso?', 'médio', 'Debinha parada diante da tela, o saldo coberto por um adesivo.', 3, 'participação: prever', 'notebook'),
            L('Poupar é separar dinheiro agora para usar depois', 'comparação', 'Dois cartões lado a lado: um cofrinho com o rótulo poupar e uma pasta com três ícones, regra, prazo e risco, com o rótulo investir.', 'Helena `apontar-d` para cada cartão', 'notebook', 'nomear', 'cartao-investir', 'comparar lado a lado', pose='apontar-d'),
            L('Debinha separa o extrato em dois grupos', 'comparação', 'O painel se divide em duas colunas: o que a turma decidiu e o que a aplicação fez.', 'Helena `apresentar`', 'cartões', 'organizar', 'coluna-decisao', 'separar e juntar', pose='apresentar'),
            L('um aporte, que é dinheiro novo colocado, e um saque, que é dinheiro tirado', 'comparação', 'Os cartões aporte e saque entram na primeira coluna, sem valores.', 'Helena `contar-dedos`', 'segunda coluna', 'agrupar', 'coluna-decisao', 'mover', pose='contar-dedos'),
            L('o rendimento, que entrou, e uma taxa, que saiu', 'comparação', 'Os cartões rendimento e taxa entram na segunda coluna, que ganha um contorno; ela recebe o rótulo ganho da aplicação.', 'Helena `apontar-d`', 'primeira coluna', 'agrupar', 'coluna-aplicacao', 'mover', pose='apontar-d'),
            L('prometido ainda não é dinheiro', 'detalhe', 'Um bilhete do bônus fica preso fora do painel, com a palavra mês que vem.', 'Helena `pensar`', 'colunas', 'o que fica fora', 'bilhete-bonus', 'aparecer', pose='pensar', plano_alvo='bilhete'),
            L('O extrato começou em trezentos e vinte reais', 'comparação', 'O extrato da turma: começo 320, aporte +80, rendimento +16, saque −35, taxa −4 e o bônus de 10; o saldo de fechamento e o ganho da aplicação ficam vazios.', 'Helena sai do quadro; câmera parada', 'colunas pequenas no canto', 'nova situação', 'extrato-quatro-linhas', 'aparecer'),
            ESCUTA('quanto a aplicação acrescentou de verdade?', 'comparação', 'O extrato parado, as duas linhas vazias pulsando.', 4, 'passar a vez', 'extrato-quatro-linhas'),
        ],
        termina='O extrato da turma com as cinco linhas e o bônus fora; o saldo de fechamento e o ganho da aplicação ficam vazios.'),
    K + 'a08-p02': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='quarto-dede-show',
        objetos=['poster-banda', 'calendario-sexta', 'figurante-amigo', 'camiseta-limitada', 'caixinha-um-mes', 'cartao-credito', 'cartao-mercado', 'cartao-liquidez', 'calendario-dezoito', 'cartoes-abc'],
        linhas=[
            L('Dedé quer ir ao show da banda favorita', 'conjunto', 'Quarto de Dedé com o pôster da banda; no calendário, a sexta circulada com o rótulo ingresso.', 'Helena `apresentar`; Dedé aponta o pôster', 'quarto', 'situar', 'calendario-sexta', 'aparecer', pose='apresentar'),
            L('Cinquenta reais estão com um amigo', 'comparação', 'Três lugares lado a lado: o amigo, figurante de camiseta listrada, coçando a cabeça; a camiseta de edição limitada num cabide com uma etiqueta de preço em branco; a caixinha com um cadeado e a data daqui a um mês.', 'Helena `contar-dedos`, até três', 'calendário', 'três situações', 'caixinha-um-mes', 'comparar lado a lado', pose='contar-dedos'),
            L('Eu vendo a camiseta e pronto, ingresso garantido!', 'comparação', 'Dedé fala, segurando a camiseta de edição limitada; o calendário da sexta continua acima.', 'Dedé fala, confiante', 'calendário', 'o plano dele', 'dede-arquiteto', 'troca de estado', voz='dede-arquiteto', tom='[confident, clear, unhurried voice]'),
            ESCUTA('Qual desses lugares garante o ingresso até sexta?', 'comparação', 'Os três lugares parados, o calendário da sexta acima.', 3, 'participação: prever', 'calendario-sexta'),
            L('Quando quem deve pode não pagar, como o amigo esquecido, é risco de crédito', 'comparação', 'O cartão risco de crédito se prende ao amigo.', 'Helena `apontar-d`', 'outros lugares', 'nomear', 'cartao-credito', 'aparecer', pose='apontar-d'),
            L('como a camiseta, é risco de mercado', 'comparação', 'O cartão risco de mercado se prende à camiseta; a etiqueta em branco oscila entre um número alto e um baixo.', 'Helena `apontar-d`', 'outros lugares', 'nomear', 'cartao-mercado', 'aparecer', pose='apontar-d'),
            L('é risco de liquidez', 'comparação', 'O cartão risco de liquidez se prende à caixinha, cujo cadeado continua fechado até a data marcada.', 'Helena `apontar-d`', 'outros lugares', 'nomear', 'cartao-liquidez', 'aparecer', pose='apontar-d'),
            L('vale perguntar quando o dinheiro fica disponível', 'detalhe', 'Uma linha do tempo até sexta; uma moeda grande chega depois da data e bate na linha do show.', 'Helena `pensar`', 'cartões', 'critério', 'calendario-sexta', 'trajeto', pose='pensar'),
            L('Agora a turma precisa pagar o transporte no dia dezoito', 'comparação', 'Um calendário com o dia 18 circulado e três cartões: A, 410 no dia 17; B, 425 no dia 21; C, venda antes com o preço em branco.', 'Helena sai do quadro; câmera parada', 'quarto pequeno no canto', 'nova situação', 'cartoes-abc', 'aparecer'),
            ESCUTA('qual resgate previsto atende ao prazo?', 'comparação', 'O calendário e os três cartões parados, nenhum ligado ao dia 18.', 4, 'passar a vez', 'cartoes-abc'),
        ],
        termina='O calendário com o dia 18 circulado e os cartões A, B e C fora dele, sem ligação.'),
    }),
9: dict(
    objetivo='Reconhecer as regras prefixada, pós-fixada e híbrida pelo que se conhece no começo e calcular uma porcentagem do CDI como porcentagem de uma taxa.',
    bncc='EF09MA05',
    faca='Como no vídeo: prever em qual contrato a taxa já é conhecida, separar taxa conhecida e regra conhecida, testar o CDI de 8% e dizer o que ainda não se sabe. Agora outro caso: prever quem rende mais com o CDI de 12%, comparar as taxas para o mesmo prazo, testar o CDI de 10% e explicar a conclusão que resiste aos dois cenários.',
    clipes={
    K + 'a09-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='simulador-contratos',
        objetos=['notebook', 'cartao-renda-fixa', 'cartao-emissor', 'legenda-lateral', 'cadeado', 'ponteiro', 'contratos-exemplo', 'cartoes-contrato'],
        linhas=[
            L('A turma juntou dinheiro para a viagem e pediu a Debinha que comparasse', 'conjunto', 'Debinha diante de uma tela desenhada de simulador, sem marca, com cartões de título.', 'Helena `apresentar`; Debinha rola a tela', 'sala', 'situar', 'notebook', 'aparecer', pose='apresentar'),
            L('o que fica combinado desde o começo é a regra do rendimento', 'detalhe', 'O cartão renda fixa troca a palavra valor por regra, com um contorno.', 'Helena `apontar-d`', 'tela', 'nomear a ideia', 'cartao-renda-fixa', 'troca de estado', pose='apontar-d', plano_alvo='cartão'),
            L('quem pegou o dinheiro, o emissor, também pode ter dificuldade para pagar', 'comparação', 'Uma seta leva o dinheiro do cartão até um prédio com o rótulo emissor; uma nuvenzinha de dúvida aparece sobre ele.', 'Helena `pensar`, expressão `atencao`', 'cartão', 'limite', 'cartao-emissor', 'trajeto', pose='pensar'),
            L('Pense em três regras de exemplo', 'comparação', 'A legenda abre na lateral e fica até o fim: cadeado, ponteiro e cadeado com ponteiro.', 'Helena `contar-dedos`, até três', 'tela', 'legenda', 'legenda-lateral', 'aparecer', pose='contar-dedos'),
            L('é a regra prefixada', 'comparação', 'Um contrato de exemplo, 12% ao ano, recebe o cadeado da legenda.', 'Helena sai do quadro; câmera parada', 'legenda', 'exemplo 1', 'cadeado', 'mover'),
            L('é a regra pós-fixada', 'comparação', 'Um contrato de exemplo, 95% do CDI, recebe o ponteiro, que oscila.', 'sem personagem no quadro; câmera parada', 'legenda', 'exemplo 2', 'ponteiro', 'mover'),
            L('é a regra híbrida', 'comparação', 'Um contrato de exemplo, IPCA mais 5%, recebe cadeado e ponteiro juntos.', 'Helena volta, `apresentar`', 'legenda', 'exemplo 3', 'contratos-exemplo', 'mover', pose='apresentar'),
            L('Agora três contratos para o mesmo período, sem custos', 'comparação', 'Três cartões novos, A, B e C, com os textos do caso e nenhum símbolo; os contratos de exemplo vão para o canto.', 'Helena sai do quadro; câmera parada', 'legenda', 'nova situação', 'cartoes-contrato', 'aparecer'),
            ESCUTA('em qual deles a taxa já é conhecida desde o início?', 'comparação', 'Os três cartões sem símbolo e a legenda ao lado, parados.', 4, 'passar a vez', 'cartoes-contrato'),
        ],
        termina='Os cartões A, B e C sem símbolo, ao lado da legenda com cadeado, ponteiro e os dois juntos.'),
    K + 'a09-p02': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='anuncio-cdi',
        objetos=['anuncio-cdi', 'meme-dinheiro-dobrando', 'escala-taxas', 'cartao-cdi', 'barra-cinco-mais-um-quinto', 'cartao-prefixado', 'cartao-estimativa', 'cartoes-a-b'],
        linhas=[
            L('Dedé viu um anúncio piscando', 'médio', 'Um anúncio desenhado, com selo de exemplo, pisca 120% do CDI; Dedé arregala os olhos.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situação do dia a dia', 'anuncio-cdi', 'aparecer', pose='apresentar'),
            L('Com cento e vinte por cento, vou ficar milionário!', 'médio', 'Dedé fala; meme vetorial de 2 a 3 s: um maço de notas incha até o dobro e estoura como bexiga.', 'Dedé fala; Helena sorri, de boca parada', 'anúncio', 'humor da situação', 'meme-dinheiro-dobrando', 'troca de estado', voz='dede-arquiteto', tom='[excited]'),
            L('a porcentagem do anúncio vale sobre essa taxa', 'comparação', 'Uma escala de taxas ao ano; o cartão CDI aponta uma marca na escala, e a porcentagem do anúncio se prende a essa marca, não ao dinheiro.', 'Helena `apontar-d`', 'anúncio', 'nomear a ideia', 'cartao-cdi', 'trajeto', pose='apontar-d'),
            L('cento e vinte por cento dele são cinco mais um quinto de cinco', 'detalhe', 'A barra de 5 na escala ganha um pedaço de um quinto dela mesma, chegando a 6.', 'Helena `contar-dedos`; câmera parada', 'escala', 'método', 'barra-cinco-mais-um-quinto', 'separar e juntar', pose='contar-dedos'),
            L('os dois precisam estar na mesma unidade', 'comparação', 'O cartão de um título de 5,5% prefixados ao lado da barra de 6, os dois em ao ano, alinhados pela base.', 'Helena `apresentar`', 'escala', 'comparar', 'cartao-prefixado', 'comparar lado a lado', pose='apresentar'),
            L('Essa conta proporcional é uma estimativa para comparar', 'detalhe', 'Um selo estimativa se prende à barra de 6.', 'Helena `pensar`', 'barras', 'limite da conta', 'cartao-estimativa', 'aparecer', pose='pensar', plano_alvo='selo'),
            L('Agora dois contratos para o mesmo período', 'comparação', 'Dois cartões novos: A, 90% do CDI, e B, 10% prefixados; ao lado, o cartão CDI 12%. As barras de A e B ficam vazias.', 'Helena sai do quadro; câmera parada', 'escala', 'nova situação', 'cartoes-a-b', 'aparecer'),
            ESCUTA('qual dos dois rende mais nessa estimativa?', 'comparação', 'As duas barras vazias pulsando na escala.', 4, 'passar a vez', 'cartoes-a-b'),
        ],
        termina='Os cartões A e B, o cartão do CDI de 12% e as duas barras vazias na escala de taxas.'),
    }),
10: dict(
    objetivo='Reconhecer o aniversário de um depósito na poupança e comparar planos de pagamentos de títulos públicos pela duração e pelo valor de cada parcela.',
    bncc='EF08MA04 · EF09MA05',
    faca='Como no vídeo: prever o rendimento do ciclo, calcular o saldo até o crédito, testar o saque em 9 de maio e explicar o resultado. Agora outro caso: prever quantas parcelas a mais tem o Renda mais, comparar durações e somar o Educa mais, testar a parcela de R$ 50 e explicar por que somas iguais não tornam os planos idênticos.',
    clipes={
    K + 'a10-p01': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='sala-avo',
        objetos=['cofrinho', 'envelope', 'caderneta', 'figurante-avo', 'calendario-dois-meses', 'bolo-aniversario', 'cartao-tr-zero', 'barra-centesimos', 'calendario-abril-maio'],
        linhas=[
            L('Poupar é uma ação', 'comparação', 'Três jeitos de poupar lado a lado: cofrinho, envelope e uma conta desenhada; depois, uma caderneta com o rótulo poupança, separada deles.', 'Helena `apresentar`', 'fundo', 'nomear', 'caderneta', 'comparar lado a lado', pose='apresentar'),
            L('A avó de Dedé gosta da poupança', 'conjunto', 'Sala da avó: ela, figurante, mostra a caderneta a Dedé, que se inclina para ver.', 'Dedé expressão `curiosa`', 'sala', 'situar', 'figurante-avo', 'aparecer'),
            L('Cada depósito na poupança tem uma data de aniversário', 'comparação', 'Um calendário de agosto e setembro; o dia 15 de agosto ganha uma moeda e o dia 15 de setembro, um bolinho de aniversário.', 'Helena `apontar-d`; câmera parada', 'sala', 'nomear a ideia', 'bolo-aniversario', 'aparecer', pose='apontar-d'),
            L('uma parte chamada TR vale zero', 'detalhe', 'Dois cartões: TR = 0 e adicional 0,5% ao mês, presos à caderneta.', 'Helena `contar-dedos`', 'calendário', 'regra simplificada', 'cartao-tr-zero', 'aparecer', pose='contar-dedos', plano_alvo='cartões'),
            L('Meio por cento de trezentos é metade de um por cento', 'detalhe', 'Uma barra de 300 em cem segmentos; metade de um segmento acende com 1,50 e desliza até o bolinho de 15 de setembro.', 'Helena `pensar`; câmera parada', 'calendário', 'método', 'barra-centesimos', 'trajeto', pose='pensar'),
            L('a avó pode pedir o dinheiro de volta, em qualquer dia', 'comparação', 'Uma porta aberta desenhada ao lado do calendário, sem cadeado.', 'Helena `apresentar`', 'bolinho', 'liquidez', 'caderneta', 'aparecer', pose='apresentar'),
            L('Agora um depósito único de oitocentos reais, feito em dez de abril', 'comparação', 'Um calendário novo de abril e maio: 800 no dia 10 de abril e um bolinho em 10 de maio, com o lugar do rendimento vazio.', 'Helena sai do quadro; câmera parada', 'calendário de agosto pequeno', 'nova situação', 'calendario-abril-maio', 'aparecer'),
            ESCUTA('quanto rende o ciclo completo?', 'comparação', 'O calendário de abril e maio parado, o lugar do rendimento vazio pulsando no bolinho.', 4, 'passar a vez', 'calendario-abril-maio'),
        ],
        termina='O calendário de abril e maio com o depósito de 800 e o bolinho de 10 de maio, com o lugar do rendimento vazio.'),
    K + 'a10-p02': dict(
        elenco=['helena', 'zappy'], cenario='rua-governo',
        objetos=['predio-governo', 'escola', 'posto-saude', 'estrada', 'seta-emprestimo', 'seta-volta', 'banco-ponte', 'etiqueta-preco-dia', 'linhas-pagamentos', 'cartoes-educa-renda'],
        linhas=[
            L('Quando o governo precisa de dinheiro para pagar escolas, postos de saúde e estradas', 'conjunto', 'Rua com a escola, o posto de saúde, uma estrada e um prédio de colunas sem bandeira, brasão nem texto.', 'Helena `apresentar`', 'rua', 'situar', 'predio-governo', 'aparecer', pose='apresentar'),
            L('Quem compra um título está emprestando ao governo', 'comparação', 'Uma seta de dinheiro vai de uma pessoa ao prédio do governo e uma seta pontilhada de volta, com o rótulo rendimento; o banco aparece pequeno no meio, como ponte.', 'Helena `apontar-d`', 'rua', 'trajeto', 'seta-emprestimo', 'trajeto', pose='apontar-d'),
            L('recebe o preço do dia, que pode ser menor que o esperado', 'detalhe', 'Uma etiqueta preço do dia oscila e para abaixo de uma marca tracejada.', 'Helena `pensar`', 'setas', 'risco de vender antes', 'etiqueta-preco-dia', 'troca de estado', pose='pensar', plano_alvo='etiqueta'),
            L('como o Educa mais, para pagar estudos, e o Renda mais, para a aposentadoria', 'comparação', 'Dois cartões: Educa mais, com um capelo, e Renda mais, com uma poltrona.', 'Helena `apresentar`', 'rua pequena', 'nomear', 'cartoes-educa-renda', 'aparecer', pose='apresentar'),
            L('cada pagamento devolve um pedaço do dinheiro e um pedaço do rendimento', 'detalhe', 'Uma parcela se abre em duas partes coloridas, sem números: devolução e rendimento.', 'Helena `contar-dedos`', 'cartões', 'o que é a parcela', 'linhas-pagamentos', 'separar e juntar', pose='contar-dedos'),
            L('Imagine um plano que paga cinquenta reais por mês durante três anos', 'comparação', 'Duas linhas do tempo na mesma escala: uma longa com 36 marquinhas de 50 e uma curta com 12 marquinhas de 200.', 'Helena sai do quadro; câmera parada', 'cartões', 'exemplo', 'linhas-pagamentos', 'comparar lado a lado'),
            L('Trinta e seis pagamentos ganham de doze, óbvio!', 'comparação', 'O Zappy pousa na ponta da linha longa e conta as marquinhas com a asa; as duas linhas continuam sem somas.', 'Zappy fala, seguro; Helena, de boca parada', 'linhas', 'engano comum do Zappy', 'zappy', 'mover', zappy='falando', tom='[confident, clear, unhurried voice]'),
            ESCUTA('mais pagamentos querem dizer mais dinheiro?', 'comparação', 'As duas linhas paradas, sem somas.', 3, 'participação: prever', 'linhas-pagamentos', atuacao='Helena volta, `escuta`, boca em repouso'),
            L('três anos de cinquenta somam mil e oitocentos', 'comparação', 'Ao fim de cada linha aparece a soma: 1.800 na longa e 2.400 na curta, em barras na mesma escala.', 'Helena `apontar-d`; câmera parada', 'linhas', 'conferir', 'linhas-pagamentos', 'barra em escala fixa', pose='apontar-d'),
            L('Agora um modelo com os dois títulos, começando no mesmo mês', 'comparação', 'Duas linhas do tempo vazias, Educa mais de 5 anos e Renda mais de 20 anos, começando no mesmo ponto, com o cartão 200 em cada uma; as marquinhas não estão desenhadas.', 'Helena sai do quadro; câmera parada', 'exemplo pequeno no canto', 'nova situação', 'cartoes-educa-renda', 'aparecer'),
            ESCUTA('quantas parcelas a mais tem o Renda mais?', 'comparação', 'As duas linhas vazias pulsando, sem marquinhas.', 4, 'passar a vez', 'cartoes-educa-renda'),
        ],
        termina='As linhas do Educa mais e do Renda mais começando no mesmo mês, com o cartão de 200 e sem marquinhas.'),
    }),
11: dict(
    objetivo='Seguir o dinheiro até o emissor e distinguir credor de sócio; aplicar o limite do FGC por pessoa e por grupo.',
    bncc='EF08MA06 · EF08MA04',
    faca='Como no vídeo: prever em quantos papéis o titular é credor, associar os instrumentos de dívida aos emissores, testar a troca da debênture por ação e apontar a evidência decisiva. Agora outro caso: prever quanto excede o limite, aplicar o limite ao grupo, testar grupos independentes e explicar por que nem todo investimento tem garantia.',
    clipes={
    K + 'a11-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='sala-avo-app',
        objetos=['figurante-avo', 'celular-banco', 'cartoes-siglas', 'seta-emissor', 'predio-banco', 'fabrica-bicicletas', 'cartao-credor', 'meme-pizza', 'cartao-socio', 'cartoes-quatro-papeis'],
        linhas=[
            L('A avó de Debinha abriu o aplicativo do banco e se assustou com tanta sigla', 'conjunto', 'Sala da avó: ela, figurante, segura o celular; siglas desenhadas saltam da tela como pipoca. Debinha senta ao lado.', 'Helena `apresentar`; Debinha sorri, expressão `curiosa`', 'sala', 'situar', 'cartoes-siglas', 'aparecer', pose='apresentar'),
            ESCUTA('afinal, com quem fica o meu dinheiro?', 'médio', 'A avó segurando o celular, as siglas paradas no ar.', 3, 'participação: prever', 'celular-banco'),
            L('O aplicativo é só a vitrine', 'comparação', 'O celular vira uma vitrine; atrás dela, três prédios diferentes ligados a cartões da vitrine por linhas finas.', 'Helena `apontar-d`', 'sala', 'nomear a ideia', 'celular-banco', 'troca de estado', pose='apontar-d'),
            L('Quando a avó compra um CDB', 'comparação', 'Uma seta de dinheiro vai da avó ao prédio do banco; o cartão credora aparece com a avó.', 'Helena `apresentar`', 'vitrine', 'credor 1', 'seta-emissor', 'trajeto', pose='apresentar'),
            L('Quando compra uma debênture de uma fábrica de bicicletas', 'comparação', 'Outra seta vai da avó à fábrica de bicicletas, que ganha um papel de dívida; o cartão credora se repete.', 'Helena `apontar-d`', 'banco', 'credor 2', 'fabrica-bicicletas', 'trajeto', pose='apontar-d'),
            L('vira dona de um pedacinho da empresa, como uma fatia de pizza', 'médio', 'Meme vetorial de 2 a 3 s: o telhado da fábrica vira uma pizza, e uma fatia vai para a avó, com o cartão sócia.', 'Helena sorri', 'banco', 'sócio', 'meme-pizza', 'separar e juntar'),
            L('Credor recebe o que foi combinado, se o devedor pagar', 'comparação', 'Dois cartões lado a lado: credor, com um recibo combinado, e sócio, com uma balança que sobe e desce.', 'Helena `contar-dedos`, até dois', 'cena', 'comparar papéis', 'cartao-socio', 'comparar lado a lado', pose='contar-dedos'),
            L('Agora quatro papéis no mesmo aplicativo', 'comparação', 'Quatro cartões, LCI, RDC, debênture e ação, saem da mesma vitrine; à direita, três prédios, banco, cooperativa e empresa, com as setas paradas no meio do caminho.', 'Helena sai do quadro; câmera parada', 'credor e sócio pequenos no canto', 'nova situação', 'cartoes-quatro-papeis', 'aparecer'),
            ESCUTA('em quantos desses papéis o titular é credor do emissor?', 'comparação', 'As setas paradas no meio do caminho, sem destino.', 4, 'passar a vez', 'cartoes-quatro-papeis'),
        ],
        termina='Os quatro cartões saindo da vitrine e os três prédios à direita, com as setas paradas no meio do caminho.'),
    K + 'a11-p02': dict(
        elenco=['helena', 'zappy'], cenario='painel-escudo',
        objetos=['escudo-fgc', 'regua-limite', 'cartoes-cobertos', 'cartoes-fora', 'faixa-grupo', 'predios-aurora-brisa', 'barra-grupo', 'predios-mesmo-grupo'],
        linhas=[
            L('Muita gente acha que, se o banco quebrar', 'médio', 'Um banco desenhado com uma rachadura; notas de vários produtos voando em volta, sem marca.', 'Helena `pensar`, expressão `atencao`', 'fundo', 'situar', 'cena', 'aparecer', pose='pensar'),
            L('Eu também acho, o banco devolve tudo!', 'médio', 'O Zappy pousa ao lado do banco rachado, longe das notas, e fala.', 'Zappy fala, seguro; Helena, de boca parada', 'banco', 'contraponto do Zappy', 'zappy', 'mover', zappy='falando', tom='[confident, clear, unhurried voice]'),
            L('funciona como um escudo, mas um escudo com régua', 'comparação', 'Um escudo com o rótulo FGC aparece, e uma régua se prende a ele, marcando um limite.', 'Helena `apresentar`', 'banco', 'analogia', 'escudo-fgc', 'aparecer', pose='apresentar'),
            L('Ações, cotas de fundos e debêntures ficam fora', 'comparação', 'Cartões de poupança, CDB e RDB entram atrás do escudo; ação, fundo e debênture ficam do lado de fora, mesmo dentro da moldura do aplicativo.', 'Helena `apontar-d`', 'escudo', 'o que cobre', 'cartoes-fora', 'separar e juntar', pose='apontar-d'),
            L('por pessoa em cada instituição ou grupo de bancos, o chamado conglomerado', 'detalhe', 'Uma faixa com o rótulo grupo abraça dois prédios; a régua do escudo mostra 250 mil.', 'Helena `contar-dedos`', 'cartões', 'nomear', 'faixa-grupo', 'aparecer', pose='contar-dedos', plano_alvo='faixa'),
            L('Imagine que os bancos Aurora e Brisa são do mesmo grupo', 'comparação', 'Os prédios Aurora e Brisa dentro da mesma faixa; 200 mil e 100 mil se empilham numa barra só, de 300 mil, encostada na régua.', 'Helena sai do quadro; câmera parada', 'escudo', 'exemplo', 'predios-aurora-brisa', 'barra em escala fixa'),
            L('cinquenta mil ficam fora', 'comparação', 'A barra passa da régua: até 250 mil fica atrás do escudo, e o pedaço de 50 mil fica do lado de fora.', 'sem personagem no quadro; câmera parada', 'prédios', 'conferir', 'barra-grupo', 'contorno progressivo'),
            L('Se o Brisa fosse de outro grupo', 'comparação', 'A faixa se abre e o Brisa sai dela; cada prédio ganha a sua própria régua.', 'Helena volta, `apresentar`', 'barra', 'outra condição', 'regua-limite', 'separar e juntar', pose='apresentar'),
            L('Agora um titular com um CDB de cento e oitenta e cinco mil reais', 'comparação', 'Dois prédios novos dentro da mesma faixa, com os cartões CDB 185 mil e RDB 95 mil; a régua do escudo ao lado, sem barra montada.', 'Helena sai do quadro; câmera parada', 'Aurora e Brisa pequenos no canto', 'nova situação', 'predios-mesmo-grupo', 'aparecer'),
            ESCUTA('quanto passa desse limite?', 'comparação', 'Os dois cartões parados ao lado da régua, sem soma.', 4, 'passar a vez', 'predios-mesmo-grupo'),
        ],
        termina='Os prédios do mesmo grupo com o CDB de 185 mil e o RDB de 95 mil ao lado da régua do escudo, sem soma.'),
    }),
12: dict(
    objetivo='Calcular o resultado de uma ação só com o dinheiro que passou de mão e passar cada mudança para reais antes de juntar porcentagens de uma carteira.',
    bncc='EF08MA04 · EF09MA05',
    faca='Como no vídeo: prever o resultado depois dos custos, registrar só os fluxos realizados, testar o dividendo menor e calcular o dividendo que cobre a perda. Agora outro caso: prever como termina a carteira, calcular em reais antes de juntar as taxas, testar pesos iguais e explicar o que mudou o sentido da variação.',
    clipes={
    K + 'a12-p01': dict(
        elenco=['helena', 'dede-arquiteto'], cenario='sala-aula-simulacao',
        objetos=['painel-simulacao', 'cartao-socio', 'cartao-dividendo', 'linha-tempo-acao', 'etiqueta-cotacao', 'setas-caixa', 'barra-resultado', 'linha-tempo-nova'],
        linhas=[
            L('a turma de Dedé fez uma simulação', 'conjunto', 'Sala de aula: grupos com cartões de empresas de exemplo; Dedé segura o cartão de uma empresa de patinetes.', 'Helena `apresentar`; Dedé mostra o cartão ao grupo', 'sala', 'situar', 'painel-simulacao', 'aparecer', pose='apresentar'),
            L('Comprar uma ação é virar sócio de um pedacinho da empresa', 'detalhe', 'O cartão da empresa ganha uma peça de quebra-cabeça destacada com o rótulo sócio; ao lado, um cartão dividendos com um ponto de interrogação.', 'Helena `apontar-d`', 'grupos', 'nomear', 'cartao-dividendo', 'aparecer', pose='apontar-d', plano_alvo='cartões'),
            L('O grupo de Dedé comprou uma ação de uma empresa de patinetes por cinquenta reais', 'comparação', 'Uma linha do tempo: na compra, uma seta de 50 sai do grupo.', 'Helena sai do quadro; câmera parada', 'cartões', 'situar o caso', 'linha-tempo-acao', 'trajeto'),
            L('Num dia de sol, a cotação chegou a setenta', 'comparação', 'No meio da linha, uma etiqueta de cotação 70 sobe com um sol desenhado; o grupo comemora ao fundo.', 'Dedé comemora, expressão `satisfeita`', 'linha', 'humor da situação', 'etiqueta-cotacao', 'troca de estado'),
            L('Setenta na tela, a gente já lucrou vinte reais!', 'comparação', 'Dedé fala, comemorando com o grupo; a etiqueta de 70 continua no meio da linha, sem seta de dinheiro.', 'Dedé fala, `comemorar` curto', 'linha', 'a aposta dele', 'dede-arquiteto', 'troca de estado', voz='dede-arquiteto', tom='[excited]'),
            ESCUTA('Ganhou?', 'comparação', 'A etiqueta de 70 parada no meio da linha, sem seta de dinheiro.', 3, 'participação: conferir', 'etiqueta-cotacao', atuacao='Helena volta, `escuta`, boca em repouso; Dedé `pensar`'),
            L('cotação que não virou venda é só um preço na tela', 'detalhe', 'A etiqueta de 70 fica cinza e sai da linha do dinheiro.', 'Helena `pensar`', 'linha', 'nomear a ideia', 'etiqueta-cotacao', 'troca de estado', pose='pensar', plano_alvo='etiqueta'),
            L('o resultado conta só o dinheiro que passou de mão', 'comparação', 'Setas de caixa na linha do tempo: −50 na compra, +56 na venda, +2 de dividendos e −1 de custos; ao fim, uma barra de resultado com 7.', 'Helena `contar-dedos`; câmera parada', 'etiqueta cinza', 'conferir', 'setas-caixa', 'contar', pose='contar-dedos'),
            L('Agora outra operação', 'comparação', 'Uma linha do tempo nova: compra 120, venda 114, dividendos 9, custos 2 e uma etiqueta de cotação máxima 131 no meio; a barra de resultado fica vazia.', 'Helena sai do quadro; câmera parada', 'linha de Dedé pequena no canto', 'nova situação', 'linha-tempo-nova', 'aparecer'),
            ESCUTA('no fim, foi ganho ou perda, e de quanto?', 'comparação', 'A linha nova parada, as setas sem sinal e a barra de resultado vazia pulsando.', 4, 'passar a vez', 'linha-tempo-nova'),
        ],
        termina='A linha do tempo da ação de 120 com os valores do caso, as setas ainda sem sinal e a barra de resultado vazia.'),
    K + 'a12-p02': dict(
        elenco=['helena', 'zappy'], cenario='feira-bolsa',
        objetos=['feira-pedacos', 'painel-ficticio', 'cartao-b3', 'cartao-ibovespa', 'meme-placar', 'barras-gigante-pequena', 'cesta-fundo', 'cartao-etf', 'cartao-fii', 'carteira-a-b'],
        linhas=[
            L('Onde as pessoas compram e vendem ações?', 'conjunto', 'Uma feira gigante de barracas com pedaços de empresas, sem marcas; quem vende e quem compra se encontram.', 'Helena `apresentar`, expressão `curiosa`', 'feira', 'situar', 'feira-pedacos', 'aparecer', pose='apresentar'),
            L('só que organizado por computadores', 'comparação', 'A feira se transforma num painel fictício de negociação, com nomes de exemplo e setas de compra e venda.', 'Helena `apontar-d`', 'fundo', 'troca de representação', 'painel-ficticio', 'troca de estado', pose='apontar-d'),
            L('no Brasil ela se chama B3', 'detalhe', 'O cartão B3 se prende ao painel, com o rótulo lugar.', 'Helena `apresentar`', 'painel', 'nomear', 'cartao-b3', 'aparecer', pose='apresentar', plano_alvo='cartão'),
            L('como o placar de um campeonato', 'médio', 'Meme vetorial de 2 a 3 s: um placar de campeonato com o rótulo Ibovespa; os jogadores do time correm em direções diferentes.', 'Helena sorri', 'painel', 'analogia', 'meme-placar', 'aparecer'),
            L('nem toda ação pesa igual', 'comparação', 'Duas barras em escala fixa: Gigante, 900, e Pequena, 100.', 'Helena sai do quadro; câmera parada', 'placar', 'exemplo', 'barras-gigante-pequena', 'barra em escala fixa'),
            L('Na Gigante estão novecentos reais', 'comparação', 'A Gigante ganha um pedaço de 18 (+2%) e a Pequena perde um pedaço de 10 (−10%); os dois pedaços ficam lado a lado, na mesma escala.', 'sem personagem no quadro; câmera parada', 'barras', 'passar para reais', 'barras-gigante-pequena', 'comparar lado a lado'),
            L('Sobe dois, cai dez, então o grupo caiu oito por cento!', 'comparação', 'O Zappy pousa no placar e escreve −8% num papelzinho, longe das barras.', 'Zappy fala, seguro; Helena `pensar`, de boca parada', 'barras', 'engano comum do Zappy', 'meme-placar', 'aparecer', pose='pensar', zappy='falando', tom='[confident, clear, unhurried voice]'),
            L('o grupo termina com oito reais a mais', 'detalhe', 'O placar do grupo marca +8.', 'Helena volta, `contar-dedos`', 'barras', 'conferir', 'meme-placar', 'troca de estado', pose='contar-dedos', plano_alvo='placar'),
            L('Na bolsa também há fundos, cestas que juntam vários investimentos', 'comparação', 'Duas cestas: ETF, com pedaços de várias empresas e uma setinha para o placar; FII, com prédios e galpões e uma moedinha de aluguel.', 'Helena `apresentar`', 'placar', 'nomear', 'cesta-fundo', 'comparar lado a lado', pose='apresentar'),
            L('Agora uma carteira de exemplo com trezentos reais na ação A e cem na ação B', 'comparação', 'Duas barras em escala fixa, A 300 e B 100, com os cartões +10% e −20%; os pedaços em reais e o total ficam vazios.', 'Helena sai do quadro; câmera parada', 'cestas pequenas no canto', 'nova situação', 'carteira-a-b', 'barra em escala fixa'),
            ESCUTA('a carteira termina em alta, em queda ou sem variação?', 'comparação', 'As barras paradas com os lugares dos pedaços vazios e o placar da carteira em branco.', 4, 'passar a vez', 'carteira-a-b'),
        ],
        termina='A carteira com as barras de 300 e 100, os cartões de +10% e −20% e o placar em branco.'),
    }),
13: dict(
    objetivo='Distinguir saldo bruto, líquido e real e comparar valores de datas diferentes levando-os a uma data comum.',
    bncc='EF09MA05 · EF09MA08',
    faca='Como no vídeo: prever se o ganho líquido supera a alta da cesta, ligar cada número ao que ele mede, testar a cesta de R$ 550 e explicar por que a subtração não dá o ganho real exato. Agora outro caso: prever qual recebimento vale mais no fim do ano, comparar na mesma data, testar a taxa de 15% e explicar a inversão.',
    clipes={
    K + 'a13-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='quarto-debinha-fone',
        objetos=['extrato-bruto-liquido', 'vitrine-fone', 'etiqueta-fone-antes', 'etiqueta-fone-agora', 'barra-bruto', 'barra-liquido', 'fones-inteiros', 'cartao-aproximacao', 'cartoes-cesta'],
        linhas=[
            L('Debinha deixou duzentos reais aplicados por um ano', 'conjunto', 'Quarto de Debinha: o extrato aberto no notebook e, na parede, a foto de um fone.', 'Helena `apresentar`; Debinha olha o extrato', 'quarto', 'situar', 'extrato-bruto-liquido', 'aparecer', pose='apresentar'),
            L('esse é o saldo bruto, antes dos custos', 'comparação', 'Uma barra de 230 com o rótulo bruto; um pedaço de 6 se separa com o rótulo taxas, e fica a barra de 224 com o rótulo líquido.', 'Helena `apontar-d`; câmera parada', 'notebook', 'nomear', 'barra-liquido', 'separar e juntar', pose='apontar-d'),
            L('queria um fone que, um ano antes, custava exatamente duzentos', 'comparação', 'Na vitrine, a etiqueta do fone troca de 200 para 216, com a data de cada uma.', 'Debinha `surpresa` contida', 'barras', 'o preço também mudou', 'etiqueta-fone-agora', 'troca de estado'),
            L('Com duzentos e vinte e quatro, o fone novo é meu!', 'comparação', 'Debinha fala, com o extrato numa mão e a vitrine do fone ao lado.', 'Debinha fala, animada', 'barra', 'o plano dela', 'debinha-arquiteto', 'troca de estado', voz='debinha-arquiteto'),
            ESCUTA('Ela ganhou ou não ganhou?', 'comparação', 'A barra de 224 ao lado da etiqueta de 216, paradas.', 3, 'participação: prever', 'barra-liquido'),
            L('a pergunta é quantos fones o dinheiro compra agora', 'comparação', 'Fones desenhados em fila: antes, a barra de 200 cobre exatamente um fone; agora, a barra de 224 cobre um fone inteiro e uma pontinha de outro.', 'Helena `apresentar`; câmera parada', 'etiquetas', 'medir poder de compra', 'fones-inteiros', 'comparar lado a lado', pose='apresentar'),
            L('Esse é o ganho real', 'detalhe', 'A pontinha do segundo fone ganha contorno e o rótulo ganho real.', 'Helena `pensar`', 'fila', 'nomear', 'fones-inteiros', 'contorno progressivo', pose='pensar', plano_alvo='pontinha'),
            L('subtrair as taxas dá só uma aproximação', 'detalhe', 'O cartão 12 − 8 = 4 aparece com o selo aproximação, ao lado da pontinha, que é um pouco menor.', 'Helena `contar-dedos`', 'fones', 'limite da conta', 'cartao-aproximacao', 'comparar lado a lado', pose='contar-dedos'),
            L('Agora quinhentos reais viraram quinhentos e sessenta antes de dez reais de custos', 'comparação', 'Cartões do caso: 500 para 560, custos 10, cesta de 500 para 525; a barra do saldo líquido e a fila de cestas ficam vazias.', 'Helena sai do quadro; câmera parada', 'fones pequenos no canto', 'nova situação', 'cartoes-cesta', 'aparecer'),
            ESCUTA('o ganho líquido supera a alta da cesta?', 'comparação', 'Os cartões do caso parados, a barra e a fila de cestas vazias pulsando.', 4, 'passar a vez', 'cartoes-cesta'),
        ],
        termina='Os cartões do caso de 500, com a barra do saldo líquido e a fila de cestas vazias.'),
    K + 'a13-p02': dict(
        elenco=['helena', 'dede-arquiteto', 'zappy'], cenario='padaria',
        objetos=['figurante-padeira', 'cartao-agora', 'cartao-um-ano', 'linha-tempo-ano', 'seta-avancar', 'seta-voltar', 'cartao-fator', 'linha-tempo-nova'],
        linhas=[
            L('A dona da padaria fez uma proposta a Dedé', 'conjunto', 'Balcão da padaria: a dona, figurante, estende dois cartões a Dedé, 100 agora e 108 daqui a um ano.', 'Helena `apresentar`; Dedé olha de um cartão para o outro', 'padaria', 'situar', 'cartao-agora', 'aparecer', pose='apresentar'),
            L('E se os cem de hoje ficarem aplicados até lá?', 'comparação', 'O Zappy pousa ao lado do cartão de 100, longe do de 108, e fala.', 'Zappy fala, curioso; Helena, de boca parada', 'cartões', 'parceiro de teste', 'zappy', 'mover', zappy='falando'),
            L('dinheiro em datas diferentes não se compara direto', 'comparação', 'Uma linha do tempo de um ano; o cartão de 100 fica no começo e o de 108 no fim, longe um do outro.', 'Helena `pensar`', 'balcão', 'nomear a ideia', 'linha-tempo-ano', 'aparecer', pose='pensar'),
            L('primeiro escolha uma data comum', 'detalhe', 'O fim do ano ganha uma bandeirinha com o rótulo data comum.', 'Helena `apontar-d`', 'cartões', 'método', 'linha-tempo-ano', 'aparecer', pose='apontar-d', plano_alvo='bandeirinha'),
            L('Levando os cem de hoje para o fim do ano', 'comparação', 'Uma seta de avançar leva o 100 até a bandeirinha; no caminho, ele cresce para 104, ao lado do 108.', 'Helena sai do quadro; câmera parada', 'linha', 'avançar', 'seta-avancar', 'trajeto'),
            L('esperar vale mais', 'comparação', 'O 104 e o 108 alinhados na mesma data, na mesma escala.', 'sem personagem no quadro; câmera parada', 'linha', 'conferir', 'cartao-um-ano', 'comparar lado a lado'),
            L('trazer os cento e oito para hoje', 'comparação', 'Uma seta de voltar leva o 108 ao começo da linha; ele encolhe para cerca de 103,85, ao lado do 100.', 'Helena volta, `apontar-d`; câmera parada', 'bandeirinha', 'voltar', 'seta-voltar', 'trajeto', pose='apontar-d'),
            L('Avançar no tempo é multiplicar pelo fator', 'detalhe', 'Dois cartões: seta para a direita com vezes o fator e seta para a esquerda com dividido pelo fator.', 'Helena `contar-dedos`, até dois', 'linha', 'regra para guardar', 'cartao-fator', 'aparecer', pose='contar-dedos', plano_alvo='cartões'),
            L('Agora a escolha é entre receber quatrocentos reais agora', 'comparação', 'Uma linha do tempo nova: 400 no começo, 450 no fim e o cartão 10% ao ano; as setas e os valores levados ficam vazios.', 'Helena sai do quadro; câmera parada', 'padaria pequena no canto', 'nova situação', 'linha-tempo-nova', 'aparecer'),
            ESCUTA('qual recebimento vale mais no fim do ano?', 'comparação', 'A linha nova parada com a bandeirinha da data comum e os lugares vazios pulsando.', 4, 'passar a vez', 'linha-tempo-nova'),
        ],
        termina='A linha do tempo com 400 no começo, 450 no fim e o cartão de 10% ao ano; os valores levados à mesma data ficam vazios.'),
    }),
14: dict(
    objetivo='Comparar ofertas pelo total confirmado sem compartilhar código e responder à pergunta na unidade pedida, conferindo por outro caminho.',
    bncc='EF69LP02 · EF09MA05',
    faca='Como no vídeo: prever o menor total confirmado, reconstruir o custo de A, testar o cupom vencido e dizer como verificar a oferta com segurança. Agora outro caso: prever a taxa dos quatro meses, reconstruir o cálculo na unidade pedida, testar a taxa mensal e explicar como conferir sem repetir a divisão.',
    clipes={
    K + 'a14-p01': dict(
        elenco=['helena', 'debinha-arquiteto'], cenario='quarto-loja-online',
        objetos=['notebook', 'pagina-loja-a', 'pagina-loja-b', 'cartao-frete', 'cartao-cupom-oficial', 'mensagem-codigo', 'cadeado-conta', 'figurante-adulto', 'lista-conferir', 'quadro-total'],
        linhas=[
            L('Debinha está procurando uma mochila para a viagem de formatura', 'conjunto', 'Quarto de Debinha: duas páginas de loja desenhadas, sem marca nem botão de compra, com a mesma mochila.', 'Helena `apresentar`; Debinha compara as abas', 'quarto', 'situar', 'notebook', 'aparecer', pose='apresentar'),
            L('A loja A cobra duzentos e cinquenta reais', 'comparação', 'Os cartões de A: preço 250, frete 24 e cupom oficial 30, este com um selo do próprio site; o cartão de B: 249 com entrega.', 'Helena `apontar-d`; câmera parada', 'páginas', 'dados do caso', 'cartao-cupom-oficial', 'comparar lado a lado', pose='apontar-d'),
            L('chega uma mensagem', 'médio', 'Uma notificação desenhada pisca, sem marca nem link legível: mande o código e ganhe mais 40.', 'Debinha `surpresa`, mão parada sobre o celular', 'cartões', 'pressão', 'mensagem-codigo', 'aparecer'),
            L('Desconto em troca de código está com cara de golpe.', 'médio', 'Debinha fala, afastando a mão do celular; a notificação continua parada.', 'Debinha fala, desconfiada', 'cartões', 'a objeção dela', 'debinha-arquiteto', 'troca de estado', voz='debinha-arquiteto', tom='[thoughtful]'),
            L('Código e senha não se mandam para ninguém', 'detalhe', 'O código vira uma chave que abre um cadeado da conta; a mensagem é afastada para fora do quadro da comparação.', 'Helena `apresentar`, expressão `atencao`', 'cartões', 'regra de segurança', 'cadeado-conta', 'troca de estado', pose='apresentar'),
            L('chamar um adulto de confiança', 'médio', 'Debinha fecha a mensagem e mostra a tela a um adulto da família, figurante; os dois abrem o site oficial da loja.', 'Helena `apontar-d`', 'mensagem fora', 'o que fazer', 'figurante-adulto', 'aparecer', pose='apontar-d'),
            L('o preço com o frete, menos só o desconto confirmado e válido, aplicado uma vez', 'comparação', 'O quadro do total de A ganha três lugares vazios, preço, frete e desconto oficial, cada um com um sinal; nenhum valor entra.', 'Helena `contar-dedos`; câmera parada', 'cartões', 'método', 'quadro-total', 'lugar vazio pulsando', pose='contar-dedos'),
            L('Vale olhar também o prazo, a devolução e se a loja é identificável', 'detalhe', 'Uma lista curta de conferir aparece ao lado: prazo, devolução e loja identificável.', 'Helena `pensar`', 'quadro', 'critério', 'lista-conferir', 'aparecer', pose='pensar', plano_alvo='lista'),
            ESCUTA('qual total é menor?', 'comparação', 'O quadro de A com os três lugares vazios e o cartão de B ao lado; a mensagem fica fora do quadro.', 4, 'passar a vez', 'quadro-total'),
        ],
        termina='O quadro do total de A com preço, frete e desconto oficial vazios, ao lado do cartão de B; a mensagem fica fora.'),
    K + 'a14-p02': dict(
        elenco=['helena', 'dede-arquiteto', 'zappy'], cenario='mesa-prova',
        objetos=['cartao-questao', 'cartoes-alternativas', 'cartao-unidade', 'calendario-seis-meses', 'quatro-passos', 'seta-conferir', 'cartao-questao-prova'],
        linhas=[
            L('Numa prova, às vezes a gente erra uma questão que sabia resolver', 'médio', 'Mesa de estudo: Dedé com a folha de prova e o lápis parado.', 'Helena `apresentar`, expressão `curiosa`', 'fundo', 'situar', 'cartao-questao', 'aparecer', pose='apresentar'),
            L('a assinatura de música de Dedé custa vinte e um reais por mês', 'comparação', 'O cartão da questão: 21 por mês, pergunta no semestre; três alternativas, 21, 126 e 252, lado a lado.', 'Helena `apontar-d`; câmera parada', 'mesa', 'dados', 'cartoes-alternativas', 'comparar lado a lado', pose='apontar-d'),
            L('Vinte e um, que é o preço da assinatura!', 'comparação', 'O Zappy pousa no cartão do vinte e um, longe dos outros dois, e fala.', 'Zappy fala, apressado; Helena, de boca parada', 'alternativas', 'engano comum do Zappy', 'cartoes-alternativas', 'aparecer', zappy='falando', tom='[confident, clear, unhurried voice]'),
            ESCUTA('Qual delas responde a esta pergunta?', 'comparação', 'As três alternativas paradas, nenhuma marcada.', 3, 'participação: escolher', 'cartoes-alternativas'),
            L('quero reais, por semestre', 'detalhe', 'A palavra semestre ganha contorno no cartão; um cartão de unidade, reais por semestre, se prende a ele.', 'Helena `apresentar`', 'alternativas', 'palavra que decide', 'cartao-unidade', 'contorno progressivo', pose='apresentar', plano_alvo='cartão'),
            L('Semestre são seis meses', 'comparação', 'Seis meses num calendário, cada um com 21; somam 126, e a alternativa 126 ganha um visto.', 'Helena `contar-dedos`; câmera parada', 'cartão', 'conferir', 'calendario-seis-meses', 'contar', pose='contar-dedos'),
            L('contas certas na unidade errada', 'comparação', 'As alternativas 21 e 252 ganham etiquetas: por mês e por ano.', 'Helena `pensar`', 'calendário', 'erro provável', 'cartoes-alternativas', 'troca de estado', pose='pensar'),
            L('vale seguir quatro passos', 'comparação', 'Quatro cartões em fila, sem relógio nem nota: ler com calma, palavra e unidade, só os dados pedidos, conferir por outro caminho.', 'Helena `contar-dedos`, até quatro', 'questão', 'método', 'quatro-passos', 'aparecer', pose='contar-dedos'),
            L('dá para conferir ao contrário', 'detalhe', 'Uma seta volta de 126, dividido por 6, até 21.', 'Helena `apontar-d`', 'passos', 'conferir', 'seta-conferir', 'trajeto', pose='apontar-d', plano_alvo='seta'),
            L('Agora uma questão de prova', 'comparação', 'O cartão da questão nova: 750 emprestados, 840 devolvidos, quatro meses, juros simples, taxa total do período; a resposta e a unidade ficam vazias.', 'Helena sai do quadro; câmera parada', 'passos pequenos no canto', 'nova situação', 'cartao-questao-prova', 'aparecer'),
            ESCUTA('essa taxa passa de dez por cento?', 'comparação', 'O cartão da questão parado, com a palavra que decide ainda sem contorno e a resposta vazia.', 4, 'passar a vez', 'cartao-questao-prova'),
        ],
        termina='O cartão da questão de 750 e 840 com a resposta vazia e a palavra que decide ainda sem contorno.'),
    }),
}

# Retome os casos na ordem em que aparecem no Faça você.
PONTES = (
    'Na atividade, comece pela mostra de fotos. Proteja a reserva antes de escolher os suportes. Depois, volte ao extrato e separe o que já aconteceu do que está agendado.',
    'Primeiro, decida qual equipe precisa do cabo agora e explique por quê. Depois, feche o caixa do festival separando dinheiro recebido de promessa.',
    'Comece comparando os dois pedidos de camisetas com a entrega incluída. Depois, teste em que mês o projeto atinge a meta.',
    'Volte ao fundo de som e confira como a verba foi dividida. Depois, siga as duas etiquetas da câmera, uma de cada vez.',
    'Comece combinando a taxa e o prazo na mesma unidade. Depois, compare os dois saldos período por período e procure onde eles se separam.',
    'Primeiro, veja quanto da prestação reduz a dívida. Depois, compare o novo custo da cesta com a verba que a equipe tem.',
    'Leia primeiro o boletim e confira a unidade de cada número. Depois, investigue a ilha. Cuidado para não contar duas vezes o mesmo valor.',
    'No extrato do projeto, separe o rendimento das entradas e saídas. Depois, compare as datas de resgate com o dia do pagamento.',
    'Comece identificando a regra de cada contrato. Depois, aplique a referência do cenário e compare as taxas para o mesmo período.',
    'Primeiro, verifique o saldo no aniversário do depósito. Depois, alinhe os dois calendários e conte por quantos meses cada um paga.',
    'Identifique antes quem deve o dinheiro em cada aplicação. Depois, confira quais depósitos entram juntos no cálculo do limite.',
    'Primeiro, reconstrua o caixa com o que saiu e o que voltou. Depois, compare o peso das duas ações no resultado da carteira.',
    'Comece comparando o ganho líquido com a mudança no preço da cesta. Depois, leve as duas propostas à mesma data antes de escolher.',
    'Primeiro, confira quanto cada loja cobra nas condições da oferta. Depois, volte à questão e destaque o período pedido antes de calcular a taxa.',
)

for numero, volta in enumerate(PONTES, 1):
    parte = list(AULAS[numero]['clipes'].values())[1]
    parte['linhas'].append(L(
        volta.split('.')[0], 'comparação',
        'Recuperar os dois objetos dos desafios, lado a lado. Destacar primeiro o caso da parte um e depois o da parte dois, sem respostas.',
        'Helena indica cada objeto no momento da fala', 'os dois exemplos', 'passar a vez',
        'ordem-dos-casos', 'aparecer', pose='apontar-d',
    ))
    parte['termina'] = 'Os dois casos na ordem da atividade, com o primeiro em destaque.'
