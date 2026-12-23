"""Cena, atuação, pausas e último quadro dos 26 clipes próprios do curso Educação financeira para educadores.

Um só conjunto alimenta três saídas: o Na tela de cada parte em roteiros/curso.json, os storyboards
aula-NN.storyboard.md e o cenas.json (gerar.py). A fala mora em falas.py; cada âncora é um trecho exato dela, e o
gerar.py recusa âncora que não esteja na fala. Entender para aplicar, para quem ensina turmas de 5 a 17 anos: a
cena parte de uma situação real na escola, mostra a ideia, demonstra do tamanho de cada etapa, mostra o erro comum,
a pergunta de mediação e a evidência, pergunta com pausa e termina no cartão Na próxima aula, que passa a vez.
O Júlio é o professor que conduz (voz de todos os clipes próprios); a Helena conduz só os clipes reaproveitados do
Realizador. A Debinha (8 anos, 3º ano, `debinha-crianca`) e o Dedé (14 anos, 9º ano, `dede-arquiteto`) são
estudantes das duas turmas do projeto e dizem no máximo uma frase por aula, nunca na pausa (zappy_no_video.py).
Colegas de turma são figurantes, sem voz. O Zappy não entra: ele abre o curso no clipe do Realizador e fica nas
atividades.
"""

NARRADOR = 'julio'

NOMES = {'julio': 'Júlio', 'debinha-crianca': 'Debinha (8 anos, 3º ano)', 'dede-arquiteto': 'Dedé (14 anos, 9º ano)'}

CENARIOS = {
    'sala-terceiro-ano': 'sala do 3º ano com mesas em grupos, tapete de roda, quadro baixo e um painel lateral para fichas, cartazes e cartões',
    'sala-nono-ano': 'sala do 9º ano com carteiras em U, quadro, tela de projeção desenhada sem marca e um painel lateral para tabelas e documentos inventados',
    'sala-ensino-medio': 'sala do Ensino Médio com quadro, carteiras e um painel lateral para tabelas e gráficos',
    'patio-feira': 'pátio da escola com barracas da feira e da festa junina, cada uma com placa de preço inventado',
    'sala-professores': 'sala dos professores com a mesa de planejamento, o caderno do Júlio, um calendário de parede e um painel lateral para quadros de planejamento',
}


# voz: Debinha ou Dedé, quando a âncora é a fala deles; tom: direção de voz da lista da casa para a fala que não é
# alegre (objeção, desânimo, plano), em zappy_no_video.tom().
def L(ancora, plano, imagem, atuacao, fica, funcao, alvo, mecanismo, pose=None, pausa=None, plano_alvo=None, voz=None, tom=None):
    return dict(ancora=ancora, plano=plano, imagem=imagem, atuacao=atuacao, fica=fica, funcao=funcao,
                alvo=alvo, mecanismo=mecanismo, pose=pose, pausa=pausa, plano_alvo=plano_alvo, voz=voz, tom=tom)


def VOZ(quem, ancora, imagem, atuacao, fica='cenário', funcao='a aposta, a dúvida ou o plano do estudante', tom=None):
    return L(ancora, 'médio', imagem, atuacao, fica, funcao, quem, 'troca de estado', voz=quem, tom=tom)


def ETAPAS(ancora, imagem, atuacao='Júlio `contar-dedos`, um degrau por vez'):
    return L(ancora, 'comparação', 'A régua das etapas entra na base do painel, com quatro degraus (Educação Infantil, anos iniciais, anos finais, Ensino Médio), cada um com o selo da referência da BNCC quando há. ' + imagem,
             atuacao, 'cenário', 'do tamanho de cada etapa', 'regua-etapas', 'contar', pose='contar-dedos')


def MEDIACAO(ancora, imagem, pose='pensar'):
    return L(ancora, 'comparação', 'O quadro da mediação entra no painel, com três cartões em sequência: erro comum, pergunta, evidência; cada um acende quando a fala chega nele. ' + imagem,
             f'Júlio `{pose}`', 'cenário', 'o erro comum, a pergunta que faz pensar e a evidência', 'quadro-mediacao', 'aparecer', pose=pose)


def ESCUTA(ancora, imagem, segundos=4):
    return L(ancora, 'médio', imagem + f' **Pausa de {segundos} s.**', 'Júlio `escuta`, boca em repouso', 'tudo',
             'vez de quem assiste: pensar na própria turma', 'cartao-pergunta', 'lugar vazio pulsando', pose='escuta', pausa=segundos)


def PROXIMA(ancora, imagem):
    return L(ancora, 'médio', 'O cartão Na próxima aula entra ao lado do Júlio, com um ícone da ação e uma linha em branco embaixo. ' + imagem,
             'Júlio `apresentar` o cartão e volta ao repouso', 'cenário', 'o que fazer na próxima aula', 'cartao-proxima-aula',
             'lugar vazio pulsando', pose='apresentar')


COMUNS = ['regua-etapas', 'quadro-mediacao', 'cartao-pergunta', 'cartao-proxima-aula']

SALA = {
1: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
        objetos=['quadro-das-turmas', 'pote-fichas', 'fichas-papel', 'celular-desenhado', 'extrato-inventado', 'coluna-limite', 'fatura-inventada', *COMUNS],
        linhas=[
            L('Agora é a minha vez', 'médio', 'Júlio em plano médio, rosto no centro, na porta da escola; o quadro abre e mostra as duas turmas: o 3º ano com a Debinha e o 9º ano com o Dedé, cada uma acende quando é nomeada.', 'Júlio `apresentar`, aceno inteiro', 'fundo', 'situar: quem conduz e as duas turmas', 'quadro-das-turmas', 'aparecer', pose='apresentar'),
            L('Na feira de trocas do terceiro ano', 'conjunto', 'Fusão para a sala do 3º ano: mesas em grupos, cada criança com um pote de fichas; colegas trocam fichas por objetos de papel.', 'Júlio `repouso` entre as mesas; Debinha, expressão `curiosa`', 'mesas', 'situação real', 'pote-fichas', 'aparecer'),
            VOZ('debinha-crianca', 'Professor, o dinheiro do celular nunca acaba?', 'Debinha levanta a mão segurando um celular desenhado de brinquedo.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[curious]'),
            L('A ideia desta aula é tornar visível o dinheiro que não se vê', 'comparação', 'Júlio sai do quadro. No painel, o pote cheio; o celular desenhado encosta no caixa e, a cada pagamento, fichas saem do pote para o caixa, uma de cada vez.', 'voz do Júlio; câmera parada', 'pote', 'demonstração nos anos iniciais', 'fichas-papel', 'mover', plano_alvo='painel'),
            L('No nono ano, o pote vira um extrato inventado', 'comparação', 'Fusão para a sala do 9º ano: o extrato inventado entra no painel com três linhas (saldo, entrada, débito) e, separada por um traço, a coluna do limite com o rótulo empréstimo.', 'Dedé, expressão `descoberta`, aponta a coluna separada', 'extrato', 'demonstração nos anos finais', 'extrato-inventado', 'separar e juntar'),
            ETAPAS('Na OLITEF, dinheiro e meios de pagamento fazem parte da educação financeira básica', 'Os degraus acendem com uma ficha, um extrato e uma fatura desenhada sem números; ao lado, o selo OLITEF com os três macrotemas em ícones.'),
            MEDIACAO('O erro comum aparece quando a turma ouve a regra e não vê o movimento', 'O cartão da pergunta mostra uma seta de onde para onde; o da evidência, uma ficha nova e um extrato novo.'),
            ESCUTA('Na sua turma, que pagamento os estudantes veem acontecer sem ver dinheiro nenhum?', 'Júlio volta ao quadro; o cartão da pergunta mostra um celular e um ponto de interrogação; o resto fica parado.'),
            PROXIMA('Na sua próxima aula, leve um pote de fichas ou um extrato inventado', 'O ícone é um pote com uma ficha saindo.'),
        ],
        termina='Júlio em repouso ao lado do cartão Na próxima aula, com o pote e a ficha desenhados e a linha em branco esperando.'),
2: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='patio-feira',
        objetos=['barraca-lanches', 'anuncio-pipoqueira', 'picole', 'figurinhas', 'tabela-dia-a-dia', *COMUNS],
        linhas=[
            L('No nono ano, a turma montou a barraca de lanches da festa junina', 'conjunto', 'Pátio da festa junina; a barraca do 9º ano e, no celular desenhado de um estudante, o anúncio da pipoqueira com a placa só até a meia-noite e selo de exemplo.', 'Júlio `repouso` perto da barraca; Dedé, pose `surpresa`, com o celular', 'barraca', 'situação real', 'anuncio-pipoqueira', 'aparecer'),
            VOZ('dede-arquiteto', 'Se a gente não comprar hoje, perde a promoção, professor!', 'Dedé vira o celular para o Júlio.', 'Dedé fala; Júlio escuta, boca parada', tom='[excited]'),
            L('Esta aula tem duas ideias que a turma confunde', 'comparação', 'A placa sai do anúncio e vai para uma coluna própria, prazo de quem vende; a outra coluna, necessidade da barraca, fica com um ponto de interrogação.', 'Júlio `apontar-d` para as colunas', 'anúncio', 'nomear a ideia', 'anuncio-pipoqueira', 'separar e juntar', pose='apontar-d'),
            L('No terceiro ano, ele cabe em duas coisas que a criança pode segurar', 'comparação', 'No painel, a Debinha diante de um picolé e de um pacote de figurinhas; quando um vai para a mão dela, o outro fica no balcão, apagado.', 'Debinha, pose `pensar`', 'balcão', 'demonstração nos anos iniciais', 'picole', 'troca de estado'),
            ETAPAS('A segunda ideia é para os maiores', 'No degrau dos anos finais, a tabela da barraca, dia a dia, com uma seta que desce até o dia mais curto, que se contorna; no do Ensino Médio, a mesma tabela com uma coluna de fórmula.'),
            MEDIACAO('O erro comum é olhar só o fechamento', 'O cartão da pergunta mostra um calendário com a quarta e a sexta trocando de lugar; o da evidência, uma tabela nova com uma data mudada.'),
            ESCUTA('Na sua turma, onde a pressa de um anúncio aparece nas escolhas dos estudantes?', 'Júlio volta ao quadro; o cartão da pergunta mostra a placa de oferta com um balão vazio; nada se mexe.'),
            PROXIMA('Na sua próxima aula, peça que cada estudante diga do que abriria mão numa escolha', 'O ícone são duas mãos, uma segurando e outra vazia.'),
        ],
        termina='Cartão Na próxima aula com as duas mãos e a linha em branco, e a placa de oferta apagada ao fundo.'),
3: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
        objetos=['bola-recreio', 'cartaz-meta', 'cartao-ja-tem', 'cartao-falta', 'blocos-semana', 'pacotes-tamanhos', *COMUNS],
        linhas=[
            L('No terceiro ano, a turma quer comprar uma bola nova', 'conjunto', 'Sala do 3º ano; no quadro, o desenho da bola nova e, ao lado, a caixa da rifa da sala.', 'Júlio `repouso`; Debinha, expressão `curiosa`', 'quadro', 'situação real', 'bola-recreio', 'aparecer'),
            VOZ('debinha-crianca', 'A gente junta o que sobrar e pronto!', 'Debinha levanta a caixa da rifa.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[excited]'),
            L('Juntar o que sobrar é um plano sem número', 'comparação', 'Júlio sai do quadro. A barra da meta entra no painel em escala fixa, com três cartões sem números: quanto custa, quanto já tem, quanto falta.', 'Júlio `contar-dedos`, um a três', 'barra', 'nomear a ideia', 'cartao-falta', 'barra em escala fixa', pose='contar-dedos'),
            L('No terceiro ano, a turma desenha a meta num cartaz com casas para pintar', 'comparação', 'O cartaz com casas para pintar; algumas casas se pintam, uma semana fica em branco e as casas pintadas continuam lá.', 'Debinha pinta uma casa, expressão `satisfeita`', 'cartaz', 'demonstração nos anos iniciais', 'cartaz-meta', 'contar'),
            ETAPAS('No nono ano, a meta ganha a divisão', 'No degrau dos anos finais, a barra do que falta se divide em blocos iguais, um por semana que resta; no do Ensino Médio, três pacotes de tamanhos diferentes se alinham à mesma quantidade.'),
            MEDIACAO('O erro comum é comparar o preço da embalagem sem olhar o que vem dentro', 'O cartão da pergunta mostra uma embalagem aberta e uma barra; o da evidência, um pacote de outro tamanho.'),
            ESCUTA('Que meta coletiva da sua turma daria para escrever com três números?', 'Júlio volta ao quadro; o cartão da pergunta mostra três cartões vazios; nada se mexe.'),
            PROXIMA('Na sua próxima aula, escreva com a turma uma meta com três números', 'O ícone é a barra da meta com três etiquetas vazias.'),
        ],
        termina='Cartão Na próxima aula com a barra da meta e as três etiquetas vazias, e a linha em branco esperando.'),
4: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='sala-nono-ano',
        objetos=['encarte-inventado', 'cartao-base', 'fichas-metade', 'fator-multiplica', *COMUNS],
        linhas=[
            L('No nono ano, a turma analisava o encarte de uma loja inventada', 'conjunto', 'Sala do 9º ano; na tela de projeção, um encarte inventado com selo de exemplo e a faixa dez por cento.', 'Júlio `apontar-e` para a tela', 'tela', 'situação real', 'encarte-inventado', 'aparecer', pose='apontar-e'),
            VOZ('dede-arquiteto', 'Dez por cento de qualquer coisa é dez reais, professor.', 'Dedé encosta na carteira, braços cruzados, sem lápis.', 'Dedé fala; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
            L('Toda porcentagem é de alguma coisa', 'detalhe', 'No encarte, dois preços diferentes ganham um cartão de base cada um; a faixa dez por cento se divide em duas partes de tamanhos diferentes, uma para cada base.', 'Júlio `palma`', 'encarte', 'nomear a ideia', 'cartao-base', 'comparar lado a lado', pose='palma'),
            L('Por isso, no terceiro ano, ainda não se fala em por cento', 'comparação', 'No painel, dez fichas se separam em duas metades iguais; depois, uma metade dobra.', 'Debinha move as fichas, expressão `descoberta`', 'fichas', 'demonstração nos anos iniciais', 'fichas-metade', 'separar e juntar'),
            ETAPAS('No sétimo ano, entram acréscimos e descontos simples', 'No degrau dos anos finais, dois descontos em sequência, o segundo partindo da barra que já baixou; no do Ensino Médio, cada mudança vira um fator que se multiplica.'),
            MEDIACAO('O erro comum é calcular a porcentagem sobre o número errado', 'O cartão da pergunta mostra um por cento com uma seta para um preço; o da evidência, um encarte novo com a base circulada.'),
            ESCUTA('Na sua turma, em que momento a base de uma porcentagem costuma se perder?', 'Júlio volta ao quadro; o cartão da pergunta mostra um por cento sem seta; nada se mexe.'),
            PROXIMA('Na sua próxima aula, leve um encarte inventado', 'O ícone é um encarte com um círculo vazio sobre o preço.'),
        ],
        termina='Cartão Na próxima aula com o encarte e o círculo vazio sobre o preço, e a linha em branco esperando.'),
5: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
        objetos=['banco-de-fichas', 'rodadas-fichas', 'tabela-juros-inventada', *COMUNS],
        linhas=[
            L('No terceiro ano, a turma brincava de banco com fichas', 'conjunto', 'Sala do 3º ano; um balcão de papelão com a placa banco; a Debinha entrega três fichas a um colega, figurante, e um calendário marca a sexta.', 'Júlio `repouso`; Debinha, expressão `atencao`', 'balcão', 'situação real', 'banco-de-fichas', 'aparecer'),
            VOZ('debinha-crianca', 'Ele tem que devolver uma ficha a mais!', 'Debinha estende a mão para o colega, no balcão.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[confident, clear, unhurried voice]'),
            L('Sem saber, a turma inventou os juros', 'comparação', 'Júlio sai do quadro. No painel, rodadas: a cada rodada, uma ficha a mais volta para o banco; a turma conta as fichas que voltaram, uma de cada vez.', 'Júlio `apresentar`', 'banco', 'demonstração nos anos iniciais', 'rodadas-fichas', 'contar', pose='apresentar'),
            ETAPAS('No sétimo ano, os juros entram como acréscimo simples', 'No degrau dos anos finais, uma barra que cresce sempre o mesmo pedaço; no do Ensino Médio, uma tabela inventada com uma seta de cada acréscimo até a linha de onde ele saiu.'),
            MEDIACAO('O erro comum, nos maiores, é calcular os juros compostos sempre sobre o valor inicial', 'O cartão da pergunta mostra uma linha da tabela com uma seta vazia; o da evidência, uma linha nova ainda em branco.'),
            ESCUTA('Na sua turma, onde aparece um empréstimo ou um adiantamento que daria uma boa tabela?', 'Júlio volta ao quadro; o cartão da pergunta mostra duas mãos trocando uma ficha; nada se mexe.'),
            PROXIMA('Na sua próxima aula, monte com a turma um combinado de empréstimo de fichas', 'O ícone é um bilhete de combinado com três linhas vazias.'),
        ],
        termina='Cartão Na próxima aula com o bilhete de combinado e as três linhas vazias.'),
6: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='sala-nono-ano',
        objetos=['vitrine-celular-inventada', 'linha-do-tempo', 'fichas-pagamento', 'picole-fichas', 'cesta-inventada', *COMUNS],
        linhas=[
            L('No nono ano, a turma simulava a compra de um celular', 'conjunto', 'Sala do 9º ano; na tela de projeção, a vitrine inventada de um celular com a placa de parcelas pequenas e selo de exemplo.', 'Júlio `apontar-e` para a tela; Dedé, expressão `satisfeita`', 'tela', 'situação real', 'vitrine-celular-inventada', 'aparecer', pose='apontar-e'),
            VOZ('dede-arquiteto', 'Cada parcela é baratinha, dá para comprar fácil.', 'Dedé aponta a placa das parcelas.', 'Dedé fala; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
            L('Uma parcela é só um pedaço de um compromisso', 'comparação', 'Júlio sai do quadro. A linha do tempo entra no painel; uma ficha cai em cada data, a entrada, a tarifa e as parcelas, e no fim todas se juntam num total.', 'voz do Júlio; câmera parada', 'linha do tempo', 'nomear a ideia e demonstrar nos anos finais', 'linha-do-tempo', 'separar e juntar', plano_alvo='painel'),
            ETAPAS('A outra ideia da aula é o poder de compra', 'No degrau dos anos iniciais, um punhado de fichas leva dois picolés e depois menos picolés quando o preço muda; no do Ensino Médio, uma cesta inventada com três itens e uma seta de variação.'),
            MEDIACAO('O erro comum é comparar só o valor da parcela', 'O cartão da pergunta mostra uma ficha repetida várias vezes; o da evidência, uma linha do tempo nova, vazia.'),
            ESCUTA('Que compra parcelada aparece na conversa dos seus estudantes?', 'Júlio volta ao quadro; o cartão da pergunta mostra uma caixa de presente com um balão vazio; nada se mexe.'),
            PROXIMA('Na sua próxima aula, peça que a turma desenhe a linha do tempo de uma compra parcelada inventada', 'O ícone é a linha do tempo com marcas vazias.'),
        ],
        termina='Cartão Na próxima aula com a linha do tempo e as marcas vazias.'),
7: dict(elenco=['julio', 'dede-arquiteto'], cenario='sala-nono-ano',
        objetos=['noticia-inventada', 'cartao-o-que-mede', 'preco-do-pao', 'fato-opiniao', 'pontos-por-cento', *COMUNS],
        linhas=[
            L('No nono ano, uma notícia sobre a taxa Selic chegou pelo celular de um estudante', 'conjunto', 'Sala do 9º ano; um celular desenhado com uma manchete inventada, sem marca de jornal e com selo de exemplo; a turma vira para ele.', 'Júlio `repouso`; Dedé, expressão `duvida`', 'sala', 'situação real', 'noticia-inventada', 'aparecer'),
            VOZ('dede-arquiteto', 'Se os juros subiram, todo mundo ficou mais pobre.', 'Dedé fecha o caderno, convicto.', 'Dedé fala; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
            L('O professor não precisa explicar a economia inteira para aproveitar a notícia', 'comparação', 'O número da manchete vai para um cartão com a pergunta o que mede; ao lado, dois cartões: taxa de referência dos juros, e produção, cada um com um ícone.', 'Júlio `palma`', 'manchete', 'nomear a ideia', 'cartao-o-que-mede', 'separar e juntar', pose='palma'),
            ETAPAS('No terceiro ano, a economia cabe no preço do pão', 'No degrau dos anos iniciais, um pão com uma etiqueta que muda; no do 5º ano, dois balões, fato e opinião; no dos anos finais e Ensino Médio, uma seta de dois pontos ao lado de uma seta de por cento, sem números.'),
            MEDIACAO('O erro comum é tratar dois indicadores como se andassem sempre juntos', 'O cartão da evidência mostra a manchete com um X ao lado: o contraexemplo.'),
            ESCUTA('Qual foi a última notícia de economia que entrou na sua sala', 'Júlio volta ao quadro; o cartão da pergunta mostra um jornal dobrado com um balão vazio; nada se mexe.'),
            PROXIMA('Na sua próxima aula, escolha um número do noticiário', 'O ícone é uma lupa sobre um número.'),
        ],
        termina='Cartão Na próxima aula com a lupa sobre o número e a linha em branco.'),
8: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
        objetos=['pote-festa', 'bola-furada', 'pote-transparente', 'pote-pequeno', 'extrato-duas-cores', *COMUNS],
        linhas=[
            L('No terceiro ano, a turma guardava fichas num pote para a festa', 'conjunto', 'Sala do 3º ano; o pote da festa, fechado com fita, na prateleira; uma bola murcha chega pela porta.', 'Júlio `repouso`; Debinha olha do pote para a bola, expressão `duvida`', 'prateleira', 'situação real', 'bola-furada', 'troca de estado'),
            VOZ('debinha-crianca', 'Mas o dinheiro da festa não é para isso!', 'Debinha abraça o pote da festa.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[thoughtful]'),
            L('Dinheiro guardado tem uma pergunta que vem antes do quanto rende', 'comparação', 'Júlio sai do quadro. No painel, o pote transparente da meta e, ao lado, um pote pequeno, fácil de abrir; uma ficha vai para cada um.', 'voz do Júlio; câmera parada', 'potes', 'nomear a ideia e demonstrar nos anos iniciais', 'pote-pequeno', 'separar e juntar', plano_alvo='painel'),
            ETAPAS('No nono ano, entra a outra ideia da aula', 'No degrau dos anos finais, um extrato inventado em que as linhas de dinheiro novo ficam de uma cor e as de rendimento de outra, com rótulos; no do Ensino Médio, um calendário com a data em que o dinheiro fica disponível.'),
            MEDIACAO('O erro comum é chamar de rendimento todo dinheiro que entrou na conta', 'O cartão da pergunta mostra uma ficha com um balão de quem; o da evidência, um extrato novo sem cores.'),
            ESCUTA('Na sua turma, que meta coletiva poderia ter também um pote pequeno para imprevistos?', 'Júlio volta ao quadro; o cartão da pergunta mostra o pote pequeno vazio; nada se mexe.'),
            PROXIMA('Na sua próxima aula, combine com a turma dois lugares para guardar', 'O ícone são os dois potes, um grande e um pequeno.'),
        ],
        termina='Cartão Na próxima aula com os dois potes e a linha em branco.'),
9: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='sala-nono-ano',
        objetos=['anuncio-aplicacao-inventado', 'cartao-taxa', 'banco-da-sala', 'combinado-escrito', *COMUNS],
        linhas=[
            L('No nono ano, um estudante trouxe um anúncio de aplicação', 'conjunto', 'Sala do 9º ano; na tela de projeção, um anúncio inventado com selo de exemplo e um por cento enorme do CDI.', 'Júlio `apontar-e` para a tela', 'tela', 'situação real', 'anuncio-aplicacao-inventado', 'aparecer', pose='apontar-e'),
            VOZ('dede-arquiteto', 'Com cento e cinco por cento, o dinheiro mais que dobra!', 'Dedé faz um gesto de dobrar com as mãos.', 'Dedé fala; Júlio escuta, boca parada', tom='[excited]'),
            L('Nesse anúncio, o por cento não é do dinheiro', 'detalhe', 'O por cento sai do anúncio e se prende por uma seta ao cartão taxa CDI, e não ao cartão dinheiro, que fica de lado.', 'Júlio `apontar-d`', 'anúncio', 'nomear a ideia', 'cartao-taxa', 'trajeto', pose='apontar-d'),
            L('No terceiro ano, o combinado é desenhado e escrito', 'comparação', 'No painel, o banco da sala do 3º ano: fichas entram, um calendário marca a data, e mais fichas voltam; ao lado, o combinado escrito com três linhas.', 'Debinha escreve o combinado, expressão `atencao`', 'banco', 'demonstração nos anos iniciais', 'combinado-escrito', 'mover'),
            ETAPAS('No nono ano e no Ensino Médio, a turma lê um anúncio inventado inteiro', 'No degrau dos anos finais e do Ensino Médio, o anúncio com cada por cento circulado e uma seta até o número de que ele é parte.'),
            MEDIACAO('O erro comum é tratar a porcentagem de uma taxa como porcentagem do dinheiro', 'O cartão da evidência mostra duas propostas lado a lado, com o mesmo relógio.'),
            ESCUTA('Se os seus estudantes vissem um anúncio desses, o que achariam que vão receber?', 'Júlio volta ao quadro; o cartão da pergunta mostra o anúncio apagado e um balão vazio; nada se mexe.'),
            PROXIMA('Na sua próxima aula, escreva com a turma um combinado de guardar fichas no banco da sala', 'O ícone é o combinado com três linhas vazias.'),
        ],
        termina='Cartão Na próxima aula com o combinado e as três linhas vazias.'),
10: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
         objetos=['calendario-sexta', 'cartao-poupar', 'cartao-poupanca', 'calendario-titulos', *COMUNS],
         linhas=[
             L('No terceiro ano, a turma começou a guardar fichas toda sexta-feira', 'conjunto', 'Sala do 3º ano; o calendário de parede com as sextas marcadas e o pote ao lado.', 'Júlio `repouso`; Debinha, expressão `curiosa`', 'calendário', 'situação real', 'calendario-sexta', 'aparecer'),
             VOZ('debinha-crianca', 'Poupar é pôr dinheiro na poupança, né, professor?', 'Debinha levanta a mão.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[curious]'),
             L('A turma mistura duas palavras parecidas', 'comparação', 'Júlio sai do quadro. Dois cartões lado a lado: poupar, com o ícone de uma mão separando fichas, e poupança, com o ícone de um cofre de banco; entre eles, um sinal de diferente.', 'Júlio `palma`', 'cartões', 'nomear a ideia', 'cartao-poupar', 'comparar lado a lado', pose='palma'),
             ETAPAS('No nono ano e no Ensino Médio, entram os lugares e os prazos', 'No degrau dos anos finais e do Ensino Médio, dois calendários inventados de títulos, um com a data de vencimento e outro com pagamentos ao longo do tempo, sem números.'),
             MEDIACAO('O erro comum é achar que só poupa quem tem conta no banco', 'O cartão da evidência mostra o calendário da turma com as semanas marcadas e uma semana em branco.'),
             ESCUTA('Na sua turma, que dia da semana poderia ser o dia de separar o que vai ser guardado?', 'Júlio volta ao quadro; o cartão da pergunta mostra uma semana com os dias vazios; nada se mexe.'),
             PROXIMA('Na sua próxima aula, escolha com a turma um dia fixo para separar o que vai ser guardado', 'O ícone é um calendário com um dia circulado vazio.'),
         ],
         termina='Cartão Na próxima aula com o calendário e o dia circulado vazio.'),
11: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='sala-nono-ano',
         objetos=['mapa-do-dinheiro', 'cartao-emissor', 'cartao-distribuidor', 'selo-fgc', 'documento-inventado', *COMUNS],
         linhas=[
             L('No nono ano, a turma montou um mapa de onde fica o dinheiro', 'conjunto', 'Sala do 9º ano; no quadro, o mapa de uma família inventada com quatro lugares: banco, carteira digital, cantina e aplicativo.', 'Júlio `repouso`; Dedé ao quadro', 'quadro', 'situação real', 'mapa-do-dinheiro', 'aparecer'),
             VOZ('dede-arquiteto', 'Está no aplicativo do banco, então quem paga é o banco.', 'Dedé encosta o dedo no ícone do aplicativo.', 'Dedé fala; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
             L('Essa é a ideia da aula: seguir o dinheiro até quem deve', 'comparação', 'Do ícone do aplicativo sai um caminho que passa pelo cartão distribuidor e termina no cartão emissor, que acende; o selo FGC aparece ao lado com uma linha de limite, sem números.', 'Júlio `apontar-d` ao longo do caminho', 'mapa', 'nomear a ideia', 'cartao-emissor', 'trajeto', pose='apontar-d'),
             ETAPAS('No terceiro ano, a pergunta cabe no pote', 'No degrau dos anos iniciais, o pote, a cantina e um jogo, cada um ligado a quem guarda; no dos anos finais e Ensino Médio, um documento inventado com duas linhas marcadas, quem distribui e quem deve.'),
             MEDIACAO('O erro comum é confiar no nome que aparece na tela', 'O cartão da pergunta mostra uma empresa fechada com uma interrogação; o da evidência, um documento novo sem marcas.'),
             ESCUTA('Que dinheiro dos seus estudantes está guardado com uma empresa, um aplicativo ou a escola?', 'Júlio volta ao quadro; o cartão da pergunta mostra o mapa com os lugares vazios; nada se mexe.'),
             PROXIMA('Na sua próxima aula, façam o mapa de onde está o dinheiro de uma família inventada', 'O ícone é o mapa com duas etiquetas vazias, quem guarda e quem deve.'),
         ],
         termina='Cartão Na próxima aula com o mapa e as duas etiquetas vazias.'),
12: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='patio-feira',
         objetos=['barraca-brigadeiro', 'barraca-suco', 'quadro-socios', 'emprestimo-colega', 'limonada-fichas', 'bolsa-indice-fundo', *COMUNS],
         linhas=[
             L('Para a feira da escola, a turma do nono ano montou duas barracas', 'conjunto', 'Pátio da feira; a barraca de brigadeiros com três sócios atrás do balcão e, ao lado, a barraca de suco.', 'Júlio `repouso`; Dedé no meio dos sócios', 'pátio', 'situação real', 'barraca-brigadeiro', 'aparecer'),
             VOZ('dede-arquiteto', 'Se der lucro, eu fico com mais, a ideia foi minha.', 'Dedé abre os braços sobre o balcão.', 'Dedé fala; os outros sócios se entreolham; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
             L('A turma virou um laboratório da aula', 'comparação', 'Júlio sai do quadro. À esquerda, o quadro dos sócios com uma seta para cima e outra para baixo, lucro e prejuízo; à direita, o colega que emprestou, com uma seta de ida e outra de volta do mesmo tamanho.', 'voz do Júlio; câmera parada', 'barracas', 'nomear a ideia', 'quadro-socios', 'comparar lado a lado', plano_alvo='painel'),
             ETAPAS('No terceiro ano, a sociedade é uma barraca de limonada com fichas', 'No degrau dos anos iniciais, a limonada com fichas divididas antes da venda; no do 5º ano, uma barra partida em duas partes, uma o dobro da outra; no do Ensino Médio, três cartões, bolsa, índice e fundo, com uma linha que sobe e desce.'),
             MEDIACAO('O erro comum é achar que o sócio sempre recebe de volta o que colocou', 'O cartão da pergunta mostra a barraca com o balcão vazio; o da evidência, um quadro de sociedade novo em branco.'),
             ESCUTA('Antes de entrar numa sociedade como essa, o que os seus estudantes deveriam combinar?', 'Júlio volta ao quadro; o cartão da pergunta mostra três mãos sobre o balcão e um balão vazio; nada se mexe.'),
             PROXIMA('Na sua próxima aula, inventem com a turma uma pequena sociedade', 'O ícone é um balcão com três lugares e uma linha vazia, como se divide.'),
         ],
         termina='Cartão Na próxima aula com o balcão de três lugares e a linha vazia.'),
13: dict(elenco=['julio', 'debinha-crianca', 'dede-arquiteto'], cenario='sala-terceiro-ano',
         objetos=['votacao-passeio', 'cartao-agora', 'cartao-depois', 'linha-de-datas', *COMUNS],
         linhas=[
             L('No terceiro ano, a turma votava o prêmio da campanha de leitura', 'conjunto', 'Sala do 3º ano; no quadro, dois desenhos, um ônibus pequeno com a palavra agora e um ônibus grande com a palavra depois.', 'Júlio `apontar-e` para o quadro', 'quadro', 'situação real', 'votacao-passeio', 'aparecer', pose='apontar-e'),
             VOZ('debinha-crianca', 'Eu quero agora, depois a gente nem lembra mais!', 'Debinha levanta o braço no voto do agora.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[excited]'),
             L('Não existe uma resposta certa para todo mundo', 'comparação', 'Júlio sai do quadro. Os dois desenhos ficam lado a lado, cada um com um relógio e uma etiqueta vazia: o que entrega, e quando.', 'voz do Júlio; câmera parada', 'quadro', 'nomear a ideia', 'cartao-depois', 'comparar lado a lado', plano_alvo='painel'),
             ETAPAS('No terceiro ano, a escolha é concreta', 'No degrau da Educação Infantil, um biscoito agora e dois depois; no dos anos iniciais, os dois ônibus; no dos anos finais, uma barra que precisa crescer até a mesma cesta; no do Ensino Médio, valores em datas diferentes que caminham até uma data comum.'),
             MEDIACAO('O erro comum é comparar valores de datas diferentes', 'O cartão da pergunta mostra dois valores com calendários diferentes; o da evidência, uma linha de datas nova, vazia.'),
             ESCUTA('Que escolha entre agora e depois aparece na rotina da sua turma?', 'Júlio volta ao quadro; o cartão da pergunta mostra um relógio e um balão vazio; nada se mexe.'),
             PROXIMA('Na sua próxima aula, ofereça à turma uma escolha pequena entre agora e depois', 'O ícone são dois relógios, agora e depois, e uma linha vazia para a razão.'),
         ],
         termina='Cartão Na próxima aula com os dois relógios e a linha vazia para a razão.'),
14: dict(elenco=['julio', 'dede-arquiteto', 'debinha-crianca'], cenario='sala-nono-ano',
         objetos=['mensagem-grupo', 'cadeado-codigo', 'canal-oficial', 'frase-de-turma', 'sinais-golpe', 'caminho-de-volta', *COMUNS],
         linhas=[
             L('No nono ano, um estudante mostrou uma mensagem', 'conjunto', 'Sala do 9º ano; um celular desenhado com uma mensagem inventada no grupo da turma, com moedas de jogo e o pedido de código borrado, e selo de exemplo.', 'Júlio `repouso`; Dedé, expressão `curiosa`', 'celular', 'situação real', 'mensagem-grupo', 'aparecer'),
             VOZ('dede-arquiteto', 'É só um código, professor, o que pode dar errado?', 'Dedé estende a mão para o celular.', 'Dedé fala; Júlio escuta, boca parada', tom='[curious]'),
             L('Aqui a regra é de segurança', 'médio', 'Júlio em plano médio; o código entra num cadeado que se fecha com um clique; ao lado, um caminho do estudante até um adulto e do adulto até o canal oficial da empresa.', 'Júlio `palma`, olhando para quem assiste', 'cadeado', 'nomear a regra', 'cadeado-codigo', 'trajeto', pose='palma'),
             ETAPAS('Na Educação Infantil e no primeiro ano, a regra é parar e chamar um adulto', 'No degrau da Educação Infantil, uma mão aberta de parar e um adulto; no dos anos iniciais, a frase da turma num balão; no dos anos finais e Ensino Médio, três ícones: relógio de urgência, presente e dedo nos lábios.'),
             MEDIACAO('A outra metade da aula é conferir a resposta', 'O cartão da pergunta mostra uma seta que volta do resultado aos dados; o da evidência, uma questão nova com a unidade marcada.'),
             ESCUTA('Se um estudante seu recebesse hoje um pedido de código', 'Júlio volta ao quadro; o cartão da pergunta mostra um celular com um cadeado e um balão vazio; nada se mexe.'),
             PROXIMA('Na sua próxima aula, combine com a turma uma frase curta para pedidos de código ou senha', 'O ícone é um balão de frase vazio ao lado de um cadeado.'),
         ],
         termina='Cartão Na próxima aula com o balão de frase vazio e o cadeado.'),
}

MODULO = {
(15, 1): dict(elenco=['julio'], cenario='sala-professores',
              objetos=['caderno-lista-temas', 'quadro-tres-colunas', 'selo-bncc', 'selo-olitef', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('Nas seis últimas aulas, a conversa sai da matemática do dinheiro', 'médio', 'Júlio em plano médio na sala dos professores; o quadro abre para a mesa de planejamento.', 'Júlio `apresentar`', 'fundo', 'situar o módulo', 'caderno-lista-temas', 'aparecer', pose='apresentar'),
                  L('Eu abri o caderno e fiz uma lista de temas', 'detalhe', 'O caderno aberto com quatro temas em lista, um embaixo do outro.', 'Júlio escreve, expressão `atencao`', 'caderno', 'situação real', 'caderno-lista-temas', 'contar'),
                  L('Uma lista de temas não diz o que a turma vai conseguir fazer', 'comparação', 'A lista se apaga; no lugar, uma pergunta em ícones: um estudante, uma seta e um olho.', 'Júlio `palma`', 'caderno', 'nomear a ideia', 'quadro-tres-colunas', 'troca de estado', pose='palma'),
                  L('Depois vêm as referências', 'comparação', 'Dois selos entram no painel: o da BNCC, com a faixa tema contemporâneo e uma escada do 1º ano ao Ensino Médio; o da OLITEF, com três ícones, um para cada macrotema.', 'Júlio `contar-dedos`, um a três nos macrotemas', 'selos', 'referências', 'selo-olitef', 'aparecer', pose='contar-dedos'),
                  L('No meu caderno, cada tema virou uma linha com três colunas', 'detalhe', 'O quadro de três colunas, o que faz, onde observo, com que apoio, preenche a linha da liquidez com ícones: um cofre com um calendário, uma situação nova, uma tabela de prazos.', 'voz do Júlio; câmera parada', 'quadro', 'demonstração', 'quadro-tres-colunas', 'separar e juntar', plano_alvo='painel'),
                  ESCUTA('No seu planejamento atual, que tema ainda está escrito como assunto', 'Júlio volta ao quadro; o cartão da pergunta mostra uma lista com uma linha vazia ao lado; nada se mexe.'),
                  PROXIMA('Na sua próxima aula de planejamento, reescreva um tema do seu plano em três colunas', 'O ícone é o quadro de três colunas vazio.'),
              ],
              termina='Cartão Na próxima aula com o quadro de três colunas vazio.'),
(15, 2): dict(elenco=['julio', 'debinha-crianca'], cenario='sala-terceiro-ano',
              objetos=['problema-despesa', 'cartoes-barreiras', 'fichas-papel', 'grafico-eixos', 'registro-apoio', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No terceiro ano, a Debinha acertava todas as trocas com fichas', 'conjunto', 'Sala do 3º ano; a Debinha troca fichas com facilidade e, depois, olha para uma folha com um problema e a palavra despesa em destaque.', 'Debinha, expressão `duvida`', 'mesa', 'situação real', 'problema-despesa', 'troca de estado'),
                  VOZ('debinha-crianca', 'Eu sei fazer, só não entendi a pergunta.', 'Debinha mostra a folha ao Júlio.', 'Debinha fala; Júlio olha para ela, boca parada', tom='[thoughtful]'),
                  L('Uma resposta errada pode ter origens diferentes', 'comparação', 'Júlio sai do quadro. Quatro cartões entram no painel: palavra, leitura, operação, ideia; um de cada vez.', 'Júlio `contar-dedos`, um a quatro', 'cartões', 'nomear a ideia', 'cartoes-barreiras', 'contar', pose='contar-dedos'),
                  L('Com a Debinha, eu expliquei a palavra despesa e ofereci outro caso', 'comparação', 'O cartão palavra acende; ao lado, o mesmo caso em fichas, e a Debinha resolve.', 'Debinha move as fichas, expressão `descoberta`', 'cartões', 'demonstração', 'fichas-papel', 'mover'),
                  L('No nono ano, a mesma investigação vale para um gráfico', 'detalhe', 'Um gráfico de linhas inventado com os eixos contornados, sem números; o cartão leitura acende.', 'voz do Júlio; câmera parada', 'cartões', 'outra etapa', 'grafico-eixos', 'contorno progressivo'),
                  L('Aceite a resposta falada, o desenho e a demonstração como evidência', 'comparação', 'Três ícones, boca, lápis e mão, entram ao lado de uma folha de registro com a linha apoio.', 'Júlio `apresentar`', 'registro', 'evidência e registro', 'registro-apoio', 'aparecer', pose='apresentar'),
                  ESCUTA('Pense no último erro que se repetiu na sua turma.', 'O cartão da pergunta mostra três cartões vazios, leitura, operação e ideia; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, quando um erro se repetir', 'O ícone são três portas para o mesmo caso: fichas, tabela e voz.'),
              ],
              termina='Cartão Na próxima aula com as três portas para o mesmo caso.'),
(16, 1): dict(elenco=['julio'], cenario='sala-terceiro-ano',
              objetos=['tabuleiro-saldo', 'escada-representacoes', 'tabela-juros-inventada', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No terceiro ano, a turma movia fichas num tabuleiro de saldo', 'conjunto', 'Sala do 3º ano; o tabuleiro de saldo com duas áreas, disponíveis e usadas; colegas movem fichas.', 'Júlio `repouso`', 'tabuleiro', 'situação real', 'tabuleiro-saldo', 'mover'),
                  L('Quando eu passei para o caderno, metade da turma se perdeu', 'médio', 'O tabuleiro some e fica só o caderno; metade das crianças, figurantes, faz expressão `duvida`.', 'Júlio, expressão `atencao`', 'sala', 'o problema', 'tabuleiro-saldo', 'troca de estado'),
                  L('Uma representação ajuda quando torna visível a relação', 'comparação', 'Júlio sai do quadro. Uma escada de quatro degraus: objetos, desenho, tabela, expressão; uma seta sobe e outra volta.', 'voz do Júlio; câmera parada', 'escada', 'nomear a ideia', 'escada-representacoes', 'aparecer', plano_alvo='painel'),
                  L('Na turma, eu voltei às fichas e pus o caderno do lado', 'comparação', 'As fichas voltam ao lado do caderno; uma representação nova entra por vez, e a turma aponta o que cada marca significa.', 'Júlio `apontar-d`', 'escada', 'demonstração', 'tabuleiro-saldo', 'comparar lado a lado', pose='apontar-d'),
                  L('No nono ano, a mesma ponte vale para os juros', 'detalhe', 'Uma tabela inventada com três linhas, 100, 110 e 121; uma seta liga a segunda linha à base de 110; a fórmula aparece só depois, embaixo.', 'voz do Júlio; câmera parada', 'tabela', 'outra etapa', 'tabela-juros-inventada', 'contorno progressivo'),
                  L('E o material concreto não precisa sair quando a fórmula chega', 'comparação', 'As fichas continuam num canto do painel, ao lado da fórmula.', 'Júlio `palma`', 'painel', 'apoio que continua', 'tabuleiro-saldo', 'copiar', pose='palma'),
                  ESCUTA('Na sua turma, em que passagem', 'O cartão da pergunta mostra a escada com um degrau vazio; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, ponha duas representações lado a lado', 'O ícone são duas representações com uma linha de ligação vazia.'),
              ],
              termina='Cartão Na próxima aula com as duas representações e a linha de ligação vazia.'),
(16, 2): dict(elenco=['julio'], cenario='sala-professores',
              objetos=['cartao-conceito-fica', 'regua-faixas', 'fichas-papel', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('Na reunião de planejamento, uma colega do primeiro ano comentou', 'conjunto', 'Sala dos professores; a reunião em volta da mesa; uma colega, figurante, cruza os braços.', 'Júlio `repouso`, expressão `atencao`', 'mesa', 'situação real', 'cartao-conceito-fica', 'aparecer'),
                  L('Adaptar não é trocar o conceito por uma lição de moral', 'comparação', 'Júlio sai do quadro. No painel, um cartão fixo, o conceito, e três controles ao lado que mudam: linguagem, apoio e tamanho dos números.', 'voz do Júlio; câmera parada', 'cartão do conceito', 'nomear a ideia', 'cartao-conceito-fica', 'separar e juntar', plano_alvo='painel'),
                  L('O Guia de Perfis mostra o que cabe em cada faixa', 'comparação', 'A régua das seis faixas, da Faísca ao Visionário, acende uma por vez, cada uma com um ícone: uma troca, moedas, dez por cento, tabela, dois descontos, um índice.', 'Júlio `contar-dedos`, uma faixa por vez', 'régua', 'demonstração por faixa', 'regua-faixas', 'contar', pose='contar-dedos'),
                  L('O avançado de uma faixa aumenta o raciocínio', 'comparação', 'Uma tarefa básica e a mesma tarefa com uma condição nova, um calendário que muda; os números continuam do mesmo tamanho.', 'Júlio `palma`', 'régua', 'progressão', 'cartao-conceito-fica', 'comparar lado a lado', pose='palma'),
                  ESCUTA('Que conceito você deixou para depois', 'O cartão da pergunta mostra uma caixa com a etiqueta depois e uma interrogação; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, escolha um conceito da sua turma e escreva duas versões da mesma tarefa', 'O ícone são duas folhas, uma com fichas e outra com um calendário, ambas com linhas vazias.'),
              ],
              termina='Cartão Na próxima aula com as duas folhas e as linhas vazias.'),
(17, 1): dict(elenco=['julio'], cenario='sala-ensino-medio',
              objetos=['quadro-formula', 'barra-saldo', 'barra-cesta', 'tabela-bases', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No Ensino Médio, uma turma copiou do quadro a fórmula do ganho real', 'conjunto', 'Sala do Ensino Médio; uma fórmula no quadro e a turma, figurante, copiando.', 'Júlio `repouso`', 'quadro', 'situação real', 'quadro-formula', 'aparecer'),
                  L('Uma resolução didática mostra por que a conta foi escolhida', 'comparação', 'Quatro passos entram no painel em sequência: pergunta, dados na mesma unidade, relação e conta, conferência.', 'Júlio `contar-dedos`, um a quatro', 'passos', 'nomear a ideia', 'quadro-formula', 'aparecer', pose='contar-dedos'),
                  L('No ganho real, eu comecei pelo poder de compra', 'comparação', 'Duas barras em escala fixa: o saldo de 100 a 108 e a cesta de 100 a 104; a barra do saldo é dividida pela da cesta e sobra um pedaço pequeno.', 'voz do Júlio; câmera parada', 'barras', 'demonstração', 'barra-saldo', 'barra em escala fixa', plano_alvo='painel'),
                  L('O mesmo vale para os juros', 'comparação', 'Duas tabelas inventadas lado a lado, simples e composta, com a base de cada linha contornada.', 'Júlio `apontar-d`', 'tabelas', 'outra conta', 'tabela-bases', 'comparar lado a lado', pose='apontar-d'),
                  ESCUTA('Que fórmula a sua turma usa sem saber de onde ela vem?', 'O cartão da pergunta mostra uma fórmula com uma interrogação; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, antes de mostrar uma fórmula', 'O ícone é uma tabela com uma fórmula vazia ao lado.'),
              ],
              termina='Cartão Na próxima aula com a tabela e a fórmula vazia ao lado.'),
(17, 2): dict(elenco=['julio', 'dede-arquiteto'], cenario='sala-nono-ano',
              objetos=['video-influenciador-inventado', 'cartoes-termos', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No nono ano, o Dedé trouxe para a aula o vídeo de um influenciador', 'conjunto', 'Sala do 9º ano; na tela de projeção, um vídeo inventado, sem rosto real nem marca, com uma seta subindo e selo de exemplo.', 'Júlio `repouso`; Dedé, expressão `satisfeita`', 'tela', 'situação real', 'video-influenciador-inventado', 'aparecer'),
                  VOZ('dede-arquiteto', 'Um influenciador garantiu que essa ação só sobe, professor.', 'Dedé aponta a seta subindo.', 'Dedé fala; Júlio escuta, boca parada', tom='[excited]'),
                  L('Muitos erros nessa parte são de classificação', 'comparação', 'Júlio sai do quadro. Seis cartões em três pares: bolsa e índice, taxa de referência e produção, dívida e participação; cada par se separa quando é dito.', 'voz do Júlio; câmera parada', 'cartões', 'nomear a ideia', 'cartoes-termos', 'separar e juntar', plano_alvo='painel'),
                  L('Na turma, cada termo virou um cartão com a pergunta a que ele responde', 'comparação', 'Cada cartão ganha um ícone de pergunta; a seta do vídeo tenta entrar em cada um e volta.', 'Júlio `apontar-d`', 'cartões', 'demonstração', 'cartoes-termos', 'troca de estado', pose='apontar-d'),
                  L('Os exemplos da aula são modelos de estudo', 'médio', 'Júlio volta ao quadro; ao lado, um selo de modelo de estudo.', 'Júlio `palma`', 'cenário', 'sem recomendar produto', 'cartoes-termos', 'aparecer', pose='palma'),
                  ESCUTA('Que termo financeiro a sua turma repete sem saber a que pergunta ele responde?', 'O cartão da pergunta mostra um cartão de termo em branco; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, monte com a turma cartões de termos', 'O ícone é um cartão de termo com a linha da pergunta vazia.'),
              ],
              termina='Cartão Na próxima aula com o cartão de termo e a linha da pergunta vazia.'),
(18, 1): dict(elenco=['julio'], cenario='sala-professores',
              objetos=['problema-cem-mil', 'tres-niveis', 'familia-problemas', 'alternativas-plausiveis', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('Para a biblioteca de exercícios do projeto', 'conjunto', 'Sala dos professores; uma folha com um problema em que o número cresce de tamanho, com mais algarismos.', 'Júlio, expressão `duvida`', 'mesa', 'situação real', 'problema-cem-mil', 'troca de estado'),
                  L('Aumentar os números não torna a tarefa mais exigente', 'comparação', 'Três degraus, básico, intermediário e avançado, cada um com um ícone: um fundamento, dados selecionados, duas relações combinadas.', 'Júlio `contar-dedos`, um a três', 'degraus', 'nomear a ideia', 'tres-niveis', 'contar', pose='contar-dedos'),
                  L('Uma família de problemas pode começar reconhecendo que o frete entra no custo', 'comparação', 'Três problemas em sequência: um caminhão de frete, duas ofertas lado a lado e, por último, pacotes de tamanhos diferentes com uma necessidade limitada.', 'voz do Júlio; câmera parada', 'problemas', 'demonstração', 'familia-problemas', 'aparecer', plano_alvo='painel'),
                  L('Antes de usar um problema, confira se os dados bastam', 'detalhe', 'Cinco alternativas; duas com erros plausíveis destacadas e uma absurda que se apaga.', 'Júlio `apontar-d`', 'alternativas', 'conferir o problema', 'alternativas-plausiveis', 'troca de estado', pose='apontar-d'),
                  ESCUTA('No último problema que você aplicou', 'O cartão da pergunta mostra um problema com uma condição em branco; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, pegue um problema básico da sua turma', 'O ícone é uma folha com uma linha de condição vazia.'),
              ],
              termina='Cartão Na próxima aula com a folha e a linha de condição vazia.'),
(18, 2): dict(elenco=['julio', 'dede-arquiteto'], cenario='sala-nono-ano',
              objetos=['titulos-inventados', 'calendario-formatura', 'registro-apoio', 'simulado-reservado', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No nono ano, o Dedé escolheu o título com a maior taxa', 'conjunto', 'Sala do 9º ano; dois títulos inventados na tela, um com a taxa maior; o calendário da formatura com a data marcada antes do vencimento.', 'Júlio `repouso`; Dedé, expressão `satisfeita`', 'tela', 'situação real', 'titulos-inventados', 'aparecer'),
                  VOZ('dede-arquiteto', 'Esse rende mais, então é o melhor, professor.', 'Dedé circula o título de taxa maior.', 'Dedé fala; Júlio escuta, boca parada', tom='[confident, clear, unhurried voice]'),
                  L('Mediar não é dar a resposta, nem deixar o estudante sozinho', 'comparação', 'Uma seta sai da pergunta do Júlio e para no calendário da formatura, sem chegar a nenhum dos títulos.', 'Júlio `apontar-d` para o calendário', 'títulos', 'nomear a ideia', 'calendario-formatura', 'trajeto', pose='apontar-d'),
                  L('Ensinar não é o problema', 'comparação', 'A folha de registro com três linhas de apoio: pergunta, exemplo, leitura; cada uma recebe um ícone.', 'Júlio `contar-dedos`, um a três', 'registro', 'registrar o apoio', 'registro-apoio', 'contar', pose='contar-dedos'),
                  L('No simulado, o papel da pergunta muda', 'comparação', 'A mesma pergunta aparece duas vezes: no estudo, com o ícone de uma lâmpada; no simulado reservado, com o ícone de uma pista.', 'voz do Júlio; câmera parada', 'registro', 'estudo e simulado', 'simulado-reservado', 'comparar lado a lado', plano_alvo='painel'),
                  ESCUTA('Que pergunta você costuma fazer quando um estudante trava', 'Júlio volta ao quadro; o cartão da pergunta mostra um balão vazio com uma seta; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, escreva antes duas perguntas de mediação', 'O ícone são dois balões de pergunta vazios.'),
              ],
              termina='Cartão Na próxima aula com os dois balões de pergunta vazios.'),
(19, 1): dict(elenco=['julio'], cenario='sala-professores',
              objetos=['lista-corrigida', 'categorias-erro', 'rubrica', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('Na correção de uma lista do sétimo ano', 'conjunto', 'Sala dos professores; uma pilha de listas e, na de cima, a resposta circulada no lugar do preço final.', 'Júlio, expressão `atencao`', 'pilha', 'situação real', 'lista-corrigida', 'aparecer'),
                  L('O gabarito mostra a letra escolhida', 'comparação', 'A letra marcada à esquerda; à direita, quatro peças: dado, regra, conta, interpretação.', 'Júlio `apontar-d`', 'lista', 'nomear a ideia', 'lista-corrigida', 'separar e juntar', pose='apontar-d'),
                  L('Use categorias simples para registrar o que falta', 'comparação', 'Sete etiquetas entram uma por vez; a de interpretação acende sobre a resposta circulada.', 'Júlio `contar-dedos`, uma etiqueta por vez', 'etiquetas', 'demonstração', 'categorias-erro', 'contar', pose='contar-dedos'),
                  L('As categorias descrevem a tarefa, e não a pessoa', 'comparação', 'A rubrica entra com três ícones de resposta aceitos, boca, lápis e desenho.', 'voz do Júlio; câmera parada', 'rubrica', 'rubrica', 'rubrica', 'aparecer', plano_alvo='painel'),
                  ESCUTA('Na sua última correção', 'O cartão da pergunta mostra uma resposta errada com uma etiqueta vazia; nada se mexe.'),
                  PROXIMA('Na sua próxima correção, escolha três respostas erradas', 'O ícone são três respostas com etiquetas vazias.'),
              ],
              termina='Cartão Na próxima aula com as três respostas e as etiquetas vazias.'),
(19, 2): dict(elenco=['julio', 'dede-arquiteto'], cenario='sala-nono-ano',
              objetos=['folha-simulado', 'amostra-tema', 'niveis-olitef', 'gabarito-comentado', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No fim do semestre, a escola inscreveu as turmas na OLITEF', 'conjunto', 'Sala do 9º ano depois do simulado; folhas recolhidas e o Dedé saindo da carteira com os braços para cima.', 'Dedé, pose `comemorar`', 'sala', 'situação real', 'folha-simulado', 'aparecer'),
                  VOZ('dede-arquiteto', 'Acertei as duas de renda variável, então já sei tudo.', 'Dedé mostra a folha ao Júlio.', 'Dedé fala; Júlio escuta, boca parada', tom='[pleased, lively voice]'),
                  L('Um simulado é uma amostra do desempenho', 'comparação', 'Um tema grande desenhado como um pote cheio de bolinhas; duas bolinhas saem para uma lupa.', 'Júlio `palma`', 'pote', 'nomear a ideia', 'amostra-tema', 'separar e juntar', pose='palma'),
                  L('No regulamento de dois mil e vinte e sete que consultamos', 'comparação', 'Uma escada de níveis: Anos Iniciais, do 3º ao 5º ano, com 15; três degraus do 6º ano ao Ensino Médio, com 20; ícones de cinco alternativas, sem calculadora; antes do 3º ano, um degrau tracejado de preparação de base.', 'Júlio `contar-dedos`, um degrau por vez', 'escada', 'condições consultadas', 'niveis-olitef', 'contar', pose='contar-dedos'),
                  L('O simulado fica separado das listas abertas', 'comparação', 'O gabarito comentado aparece só depois de uma linha de entrega; ao lado, um selo de treino e devolutiva, sem medalha.', 'voz do Júlio; câmera parada', 'escada', 'sem promessa', 'gabarito-comentado', 'troca de estado', plano_alvo='painel'),
                  ESCUTA('Depois do último simulado da sua turma', 'Júlio volta ao quadro; o cartão da pergunta mostra a lupa sobre um pote e uma interrogação; nada se mexe.'),
                  PROXIMA('Na sua próxima aula depois de um simulado', 'O ícone é um tema com uma situação nova em branco.'),
              ],
              termina='Cartão Na próxima aula com o tema e a situação nova em branco.'),
(20, 1): dict(elenco=['julio'], cenario='sala-terceiro-ano',
              objetos=['familia-inventada', 'cartao-sem-dados', 'bilhete-familias', 'canal-ajuda-escola', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No terceiro ano, durante uma atividade de orçamento', 'conjunto', 'Sala do 3º ano em silêncio; a folha da atividade com uma família inventada sobre as mesas.', 'Júlio, expressão `atencao`', 'sala', 'situação real', 'familia-inventada', 'aparecer'),
                  L('Dinheiro é um assunto de família', 'comparação', 'Júlio em plano médio; ao lado, uma pasta fechada com um cadeado, renda, dívida, extrato, e um cartão aberto: família inventada.', 'Júlio `palma`', 'pasta', 'nomear a ideia', 'cartao-sem-dados', 'separar e juntar', pose='palma'),
                  L('Naquele dia, eu acolhi o comentário em poucas palavras', 'comparação', 'A turma volta para a família inventada; depois, um bilhete às famílias com três linhas em ícones: o que foi estudado, o apoio em casa, como registrar dúvida.', 'voz do Júlio; câmera parada', 'folha', 'demonstração', 'bilhete-familias', 'aparecer', plano_alvo='painel'),
                  L('Alguns temas pedem um adulto atento', 'comparação', 'Quatro ícones, dado com proibido para menores, controle de jogo, sacola e anzol, e um caminho até a porta da coordenação.', 'Júlio `apontar-d` ao longo do caminho', 'ícones', 'temas sensíveis e encaminhamento', 'canal-ajuda-escola', 'trajeto', pose='apontar-d'),
                  ESCUTA('Na sua turma, que atividade de dinheiro poderia expor', 'O cartão da pergunta mostra uma atividade com uma lupa e uma interrogação; nada se mexe.'),
                  PROXIMA('Na sua próxima aula, revise uma atividade de dinheiro', 'O ícone é a família inventada com uma linha vazia.'),
              ],
              termina='Cartão Na próxima aula com a família inventada e a linha vazia.'),
(20, 2): dict(elenco=['julio'], cenario='sala-professores',
              objetos=['plano-cinco-pecas', 'plano-porcentagem', 'calendario-revisao', 'cartao-pergunta', 'cartao-proxima-aula'],
              linhas=[
                  L('No fim do ano, a coordenação me pediu o plano do projeto', 'conjunto', 'Sala dos professores; o calendário de parede no fim do ano e o caderno fechado sobre a mesa.', 'Júlio `repouso`', 'mesa', 'situação real', 'calendario-revisao', 'aparecer'),
                  L('Um plano de ensino completo liga cinco peças', 'comparação', 'Cinco peças de quebra-cabeça entram uma por vez e se encaixam: objetivo, explicação, prática, avaliação, revisão.', 'Júlio `contar-dedos`, um a cinco', 'peças', 'nomear a ideia', 'plano-cinco-pecas', 'contar', pose='contar-dedos'),
                  L('No meu plano de porcentagem', 'comparação', 'As peças ganham o conteúdo da porcentagem: todo e parte, três níveis de prática, um simulado reservado e uma seta de volta da dúvida à explicação.', 'voz do Júlio; câmera parada', 'peças', 'demonstração', 'plano-porcentagem', 'trajeto', plano_alvo='painel'),
                  L('E o plano tem dia marcado para ser revisto', 'detalhe', 'O calendário com um dia circulado; ao lado, uma nota com a data das fontes.', 'Júlio `apontar-d`', 'calendário', 'revisão', 'calendario-revisao', 'aparecer', pose='apontar-d'),
                  ESCUTA('No seu plano para o próximo semestre', 'O cartão da pergunta mostra as cinco peças com duas vazias; nada se mexe.'),
                  PROXIMA('Na sua próxima aula de planejamento, monte o plano de um tema com as cinco peças', 'O ícone são as cinco peças vazias e um calendário.'),
              ],
              termina='Cartão Na próxima aula com as cinco peças vazias e o calendário.'),
}
