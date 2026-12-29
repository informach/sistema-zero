# A camada da sala de aula de "Ensinar pensamento computacional" (fonte única, ver README.md desta pasta).
#
# Cada aula tem:
# - nome: o título da aula na formação;
# - clipes: os dois vídeos próprios da formação (p1 e p2), com título e fala (direções de voz da casa), na voz
#   do Júlio, que conta o que fez nas turmas dele.
#   Aulas 1 a 15: p1 leva a ideia a uma turma de 5 a 10 anos e p2, a uma turma de 11 a 17.
#   Aulas 16 a 21: p1 apresenta a ideia da faixa da turma e leva à experiência; p2 mostra a mediação nessa faixa.
# - sala: o texto "Na sala de aula" da segunda parte (aulas 1 a 15: um parágrafo para turmas de 5 a 10 anos e
#   outro para turmas de 11 a 17, cada um com o gesto, o erro comum, a pergunta, a evidência e a habilidade da
#   BNCC Computação da turma, com o ano em que ela aparece);
# - caso: a situação para discutir, com três intervenções (a primeira é a recomendada; o gerador embaralha),
#   a pergunta de aplicação, a resposta, duas alternativas e a explicação;
# - pista: a pista da pergunta de aplicação;
# - sem_tela: a proposta opcional sem tela, para a turma.
# A cena de cada clipe (elenco, cenário, objetos, linhas do storyboard e último quadro) mora em cenas_*.py.

AULAS = [
    # ------------------------------------------------------------------ Aula 1
    dict(
        aula=1, nome='Distinguir acesso e cópia',
        clipes=[
            dict(p=1, titulo='A estrela não leva a animação', fala='[warmly] Eu sou o Júlio. Nesta parte de cada aula, eu falo com quem ensina: na escola, no contraturno, numa ONG ou numa biblioteca. Dou aula de computação numa escola que vai da Educação Infantil ao Ensino Médio, e trago para cá o que acontece nas minhas turmas. Primeiro vem um vídeo com uma turma de até dez anos, e depois um com uma turma de onze a dezessete. Veja o que serve para as suas turmas, ou os dois. [engaging, energetic, conversational voice] A minha turma de quinto ano ia mostrar as animações que fez numa feira no pátio, onde a internet não chega. Cada criança marcou a sua animação com uma estrela no tablet da escola. [pleased, lively voice] Pus a estrela, então já está guardado! [engaging, energetic, conversational voice] Eu não expliquei. Pedi que cada criança marcasse num cartão se a animação ia abrir sem internet, e por quê. Só depois desliguei a rede do tablet. [curious] Se eu mostro o resultado antes dos cartões, o que eu deixo de saber sobre a turma? Pense e responda. [short pause] [pleased, lively voice] O que cada criança pensava. Pelos cartões, eu vi quem confiava na estrela e quem já desconfiava. A animação com estrela não abriu; a que tinha sido baixada abriu. E o que eu anoto não é o acerto do cartão: é quem muda de ideia e explica o que viu. [thoughtful] Em que atividade da sua turma uma previsão marcada antes do teste mostraria o que cada criança pensa? [short pause] [upbeat, encouraging voice] No próximo vídeo, a mesma ideia numa turma de sétimo ano.'),
            dict(p=2, titulo='A versão da aula anterior', fala='[engaging, energetic, conversational voice] No sétimo ano, a turma grava, em duplas, um podcast sobre o bairro. Na véspera da entrega, a dupla do Dedé cortou uma entrevista inteira e ia salvar por cima do arquivo da aula anterior. Eu não peguei o mouse nem ensinei uma regra de nomes. Perguntei só: se a professora de geografia pedir aquela entrevista de volta, onde ela vai estar? [curious] Salvando por cima, a dupla ainda consegue recuperar a entrevista cortada? Pense e responda. [short pause] [pleased, lively voice] Não consegue. A própria dupla salvou a versão nova com outro nome e a data, e manteve a antiga. Na aula seguinte, eu pedi que cada pessoa, sozinha, recuperasse um trecho de uma versão anterior sem apagar a nova. É isso que eu registro, e não a pasta arrumada, que pode ter sido arrumada pelo colega. No Ensino Médio, a turma pode ir além e combinar a regra de nomes da equipe, para revisar depois da primeira entrega. [thoughtful] Que trabalho das suas turmas de onze a dezessete anos merece uma versão guardada antes da próxima mudança? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma turma de nono ano vai gravar entrevistas numa feira sem internet.'),
        ],
        sala=('Com turmas de 5 a 10 anos, troque a explicação por uma previsão marcada: cada criança indica num cartão, com desenho ou palavra, se o arquivo vai abrir sem internet, e só depois a turma testa. O erro comum é achar que a estrela ou o coração do aplicativo guardam o conteúdo. Pergunte o que muda quando a rede some. A evidência é a criança que revê a previsão e explica o que viu, mesmo que outra pessoa opere o tablet. No quinto ano, isso trabalha a EF05CO06: dados guardados no próprio aparelho ou longe dele.',
              'Com turmas de 11 a 17 anos, o arquivo é da dupla. Antes de uma mudança grande, pergunte como ela voltaria à versão anterior se precisasse, e deixe que a própria dupla escolha os nomes e onde guardar. O erro comum é salvar por cima porque a versão nova parece melhor. Registre o que cada estudante faz sozinho: recuperar um trecho de uma versão anterior mostra mais do que uma pasta organizada. No sexto e no sétimo ano, isso trabalha a EF06CO08: armazenar e recuperar arquivos.'),
        caso=dict(
            situacao='Uma turma de nono ano vai gravar entrevistas numa feira do bairro, onde não há internet. O roteiro das perguntas está num documento online, e os estudantes dizem que vão abrir no celular na hora.',
            intervencoes=[
                ('Pedir que cada dupla preveja se o roteiro abre sem rede e testar com o celular em modo avião antes da saída.', 'As duplas que confiavam no link veem a falha a tempo e decidem levar uma cópia baixada ou impressa.'),
                ('Imprimir você o roteiro de todas as duplas.', 'Ninguém fica sem roteiro, mas a turma não descobre por que o link falharia.'),
                ('Explicar na aula que um link não abre sem internet.', 'A turma ouve a regra, e as previsões erradas continuam escondidas.'),
            ],
            pergunta='Antes do teste com o celular em modo avião, que registro mostra o que cada estudante pensava?',
            certa='Uma previsão individual, escrita antes do teste.',
            erradas=('A foto da tela de cada celular, tirada depois do teste.', 'A resposta que a maioria der em voz alta.'),
            explicacao='Só a previsão registrada antes do resultado mostra o que cada pessoa pensava; depois do teste, todos sabem a resposta.',
        ),
        pista='Depois que o resultado aparece, o que ainda dá para saber sobre o que cada um pensava antes?',
        sem_tela='Com os menores, ponham num envelope um desenho inteiro e, noutro, só um bilhete dizendo em que gaveta ele está; fechem a gaveta e peçam uma previsão antes de abrir os envelopes. Com os maiores, escrevam três versões de um parágrafo, com nome e data, e peçam a outra dupla que recupere uma frase da versão do meio.',
    ),
    # ------------------------------------------------------------------ Aula 2
    dict(
        aula=2, nome='Da regra ao algoritmo',
        clipes=[
            dict(p=1, titulo='Quem precisa mais?', fala='[engaging, energetic, conversational voice] Na turma de segundo ano, a disputa era pelo único computador do cantinho de jogos. Eu pedi uma regra para a vez, e a primeira proposta foi dar o computador para quem precisa mais. [confident, clear, unhurried voice] Quem precisa mais é quem está com mais vontade! [engaging, energetic, conversational voice] Eu não disse que a regra estava ruim. Propus um teste: um colega ia decidir a vez seguindo só a regra, sem perguntar nada a ninguém. [curious] Com a regra de quem precisa mais, o colega consegue decidir sozinho de quem é a vez? Pense e responda. [short pause] [pleased, lively voice] Não consegue. Ele precisou adivinhar, e a turma viu onde a regra dependia de opinião. Aí as crianças trocaram a vontade por algo que todo mundo vê: nomes numa fila no quadro, e o que acontece com quem espera. O que eu observo é a criança que aponta a palavra que obriga o colega a adivinhar. [thoughtful] Que combinado da sua turma ainda é uma intenção, e não uma regra que outra pessoa consegue seguir? [short pause] [upbeat, encouraging voice] No próximo vídeo, a ordem das etapas numa turma de oitavo ano.'),
            dict(p=2, titulo='Testar com folga não mostra o erro', fala='[engaging, energetic, conversational voice] No oitavo ano, as duplas programaram as inscrições do torneio de xadrez da escola, com dezesseis vagas. O programa de uma dupla confirmava cada inscrição e só depois olhava se ainda havia vaga. A dupla testou com três inscrições e achou que estava pronto. Eu não mostrei a sequência certa. [curious] Com três inscrições e dezesseis vagas, o erro da ordem aparece no teste? Pense e responda. [short pause] [pleased, lively voice] Não aparece. Com folga, a regra com defeito parece funcionar. Eu perguntei só: o que acontece com a última vaga? A dupla testou com quinze inscritos e dois pedidos chegando juntos, e o programa confirmou dezessete. Ela mesma trocou a ordem: conferir a vaga, confirmar e avisar quem fica de fora. Depois, outra dupla executou as instruções ao pé da letra, e o que eu registro é a explicação de por que a ordem muda o resultado. [thoughtful] Em que procedimento das suas turmas mais velhas a ordem das etapas decide se uma promessa é verdadeira? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o combinado da quadra no recreio é cada turma usar um pouco.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando um combinado for uma intenção, como ser justo ou organizar melhor, peça que a turma o transforme numa regra que um colega consiga seguir sem perguntar nada. O erro comum é aceitar uma palavra que cada um entende de um jeito. Teste a regra com um colega que a executa ao pé da letra e pergunte onde ele precisou adivinhar. A evidência é a criança que aponta a parte que ainda depende de opinião. No segundo ano, isso trabalha a EF02CO02: a precisão da instrução muda o resultado.',
              'Com turmas de 11 a 17 anos, quando a turma descreve um procedimento, peça os casos de teste antes da versão final, com a última vaga e com dois pedidos ao mesmo tempo. O erro comum é testar só com folga e concluir que funciona. Pergunte em que momento o procedimento consulta o que ainda está disponível. Registre se a dupla explica por que a ordem das etapas muda o resultado. No sexto ano, isso trabalha a EF06CO03: descrever com precisão a solução de um problema e construir o programa.'),
        caso=dict(
            situacao='Numa turma de quarto ano, o combinado para a quadra no recreio é cada turma usar um pouco. Duas turmas discutem quase todo dia sobre de quem é a vez.',
            intervencoes=[
                ('Pedir que a turma transforme o combinado numa regra que alguém de fora consiga conferir.', 'A turma escreve um rodízio por dia da semana, que qualquer pessoa confere no quadro.'),
                ('Decidir você o rodízio e avisar as duas turmas.', 'A discussão para, mas a turma não pratica transformar uma intenção em regra.'),
                ('Pedir às turmas que sejam mais compreensivas.', 'O combinado continua aberto a interpretações, e a discussão volta.'),
            ],
            pergunta='O rodízio está escrito, mas num dia de chuva a quadra fecha. O que a regra ainda precisa dizer?',
            certa='O que acontece com a turma que perdeu a vez.',
            erradas=('Que a turma mais velha escolhe primeiro.', 'Que ninguém usa a quadra naquela semana.'),
            explicacao='Uma regra completa diz também o que acontece com quem não fica com a vez; sem isso, a decisão volta a depender de opinião.',
        ),
        pista='Quem fica sem a quadra no dia da chuva, e o que a regra diz para essa turma?',
        sem_tela='Com os menores, transformem uma intenção da turma, como dividir bem os brinquedos, numa regra com fichas ou palitos com nomes, e peçam que um colega a aplique sem perguntar nada. Com os maiores, escrevam as etapas de um procedimento em cartões e troquem dois de lugar para ver o que muda no resultado.',
    ),
    # ------------------------------------------------------------------ Aula 3
    dict(
        aula=3, nome='Testar os limites',
        clipes=[
            dict(p=1, titulo='A lancha da história', fala='[engaging, energetic, conversational voice] No quarto ano, a turma inventou um jogo de tabuleiro com uma lancha que atravessa o rio. A regra escrita no cartão era: entra mais um passageiro enquanto houver até quatro na lancha. As crianças testaram com dois bonecos, e tudo funcionou. Eu não apontei o problema. Perguntei: com quantos passageiros a resposta da regra muda? [curious] Testando só com dois bonecos, a turma descobre o que a regra faz no limite? Pense e responda. [short pause] [pleased, lively voice] Não descobre. Com dois, quase qualquer regra parecida deixa entrar. Então as crianças ensaiaram com tampinhas, começando com quatro na lancha, e a regra deixou entrar o quinto. O erro costuma morar no limite, e é lá que vale testar: no número da beirada e no logo depois dele. O que eu anoto é quem escolhe sozinho testar a beirada na rodada seguinte. [thoughtful] Que regra de um jogo ou de uma brincadeira da sua turma vale testar bem no limite? [short pause] [upbeat, encouraging voice] No próximo vídeo, o limite numa regra reaproveitada por uma turma de nono ano.'),
            dict(p=2, titulo='O programa do ano passado', fala='[engaging, energetic, conversational voice] No nono ano, uma dupla reaproveitou o programa de vagas da excursão do ano passado. Naquela vez, o ônibus tinha quarenta e quatro lugares; este ano, é uma van de quinze. [confident, clear, unhurried voice] Funcionou no ano passado, então vai funcionar agora também. [engaging, energetic, conversational voice] Reaproveitar é uma boa ideia, e eu disse isso. Depois perguntei o que tinha mudado desde o ano passado e que valor ficava na beirada da regra nova. [curious] Se a dupla testar com dez inscritos, o teste mostra se a van recusa a décima sexta pessoa? Pense e responda. [short pause] [pleased, lively voice] Não mostra. A dupla montou uma tabela com antes, ação e depois, testou com quinze e com dezesseis inscritos, e viu que a capacidade antiga ainda estava escrita no programa. Reaproveitar uma solução pede entender o que cada parte faz e conferir as entradas novas. O que eu registro é se a dupla propõe o caso de fronteira sem a minha ajuda. [thoughtful] Que programa ou planilha reaproveitada pelas suas turmas mais velhas merece um teste na beirada? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um grupo de sexto ano testou a lojinha da festa junina só com estoque cinco.'),
        ],
        sala=('Com turmas de 5 a 10 anos, ensaie a regra com objetos, como tampinhas ou bonecos, e peça que a turma escolha os números do teste. O erro comum é testar só com números confortáveis, longe do limite. Pergunte com quantos a resposta da regra muda. A evidência é a criança que escolhe sozinha testar o limite e o número logo depois dele. No quinto ano, isso trabalha a EF05CO04: algoritmos com sequências, repetições e decisões do tipo se.',
              'Com turmas de 11 a 17 anos, quando a dupla reaproveita um programa, pergunte o que mudou desde a versão anterior e que valor fica na beirada da regra. O erro comum é confiar num teste antigo, feito com outros números. Peça uma tabela com antes, ação e depois para cada teste e registre se a dupla propõe o caso de fronteira sem a sua ajuda. No sétimo ano, isso trabalha a EF07CO02: analisar programas para encontrar e remover erros.'),
        caso=dict(
            situacao='Num grupo de sexto ano, a lojinha da festa junina vende uma ficha de pescaria enquanto o estoque for maior ou igual a zero. O grupo testou com estoque cinco e diz que está pronto.',
            intervencoes=[
                ('Pedir uma previsão para estoque um e estoque zero antes de executar.', 'Com zero, a regra ainda vende, e o grupo encontra sozinho o caso que quebra.'),
                ('Testar com estoque dez e um pedido.', 'A regra vende, e o erro continua invisível.'),
                ('Dizer ao grupo que a subtração está errada.', 'O grupo refaz a conta, que estava certa, e mantém a condição com defeito.'),
            ],
            pergunta='O grupo corrigiu a condição, mas dois colegas compraram a última ficha ao mesmo tempo e os dois levaram. O que investigar?',
            certa='Em que momento o estoque é atualizado.',
            erradas=('Quantas vezes o estoque inicial aparece na tela.', 'A ordem alfabética de quem comprou.'),
            explicacao='Cada venda precisa consultar o estoque já atualizado; se as duas consultas acontecem antes da atualização, as duas encontram uma ficha.',
        ),
        pista='Quando a segunda compra olhou o estoque, a primeira já tinha sido descontada?',
        sem_tela='Com os menores, ensaiem com tampinhas a regra de uma brincadeira, começando com o número do limite e com um a mais. O que a regra faz? Com os maiores, montem uma tabela com antes, ação e depois e peçam que outra dupla execute dois pedidos seguidos usando o último saldo.',
    ),
    # ------------------------------------------------------------------ Aula 4
    dict(
        aula=4, nome='Registros que mudam de lugar',
        clipes=[
            dict(p=1, titulo='Vinte e seis autorizações?', fala='[engaging, energetic, conversational voice] No quarto ano, eu pedi que a turma conferisse a caixa das autorizações do passeio. Algumas famílias tinham mandado duas, uma pela mochila e outra pela agenda. [pleased, lively voice] Contei vinte e seis, todo mundo vai! [engaging, energetic, conversational voice] A turma tem vinte e quatro crianças. Eu não recontei por eles. Perguntei como saber se dois papéis são da mesma criança, e a turma achou o número de chamada em cada autorização. [curious] Duas autorizações com o mesmo número de chamada valem duas crianças no passeio? Pense e responda. [short pause] [pleased, lively voice] Valem uma só. As crianças separaram os papéis por número e contaram os números diferentes, e não a pilha. Contar a pilha conta também a repetição; contar a marca que identifica conta cada criança uma vez. O que eu anoto é a criança que separa a repetida e explica por quê. [thoughtful] Que coleção ou lista da sua turma daria para contar por uma marca que identifica cada item? [short pause] [upbeat, encouraging voice] No próximo vídeo, uma lista que muda de ordem, numa turma de oitavo ano.'),
            dict(p=2, titulo='A linha doze', fala='[engaging, energetic, conversational voice] No oitavo ano, uma dupla cuida da planilha de inscrições das oficinas do contraturno: código do estudante, oficina e horário. Um estudante pediu para trocar de oficina, e o Dedé anotou que ele estava na linha doze. Antes de mudar, a dupla ordenou a planilha por oficina e já ia direto à linha doze. Eu não peguei o teclado. Perguntei como ele sabia que aquela era a linha certa. [curious] Depois de ordenar por oficina, a linha doze ainda é a do mesmo estudante? Pense e responda. [short pause] [pleased, lively voice] Nem sempre. Ordenar muda a posição das linhas; o que identifica o estudante é o código. A dupla procurou o código, mudou só o campo da oficina e depois testou a própria regra ordenando a planilha de três jeitos. O que eu registro é a dupla que localiza o registro pelo código, sozinha. [thoughtful] Em que planilha das suas turmas uma posição está fazendo o papel de identificador? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma turma de sétimo ano anuncia quarenta inscritos no campeonato de xadrez.'),
        ],
        sala=('Com turmas de 5 a 10 anos, conte com a turma uma coleção em que algumas peças se repetem e pergunte como saber se duas peças são a mesma. O erro comum é contar a pilha, com as repetições. Deixe que as crianças encontrem a marca que identifica cada peça, como um número, e contem as marcas diferentes. A evidência é a criança que separa a peça repetida e explica por quê. No quarto ano, isso trabalha a EF04CO02: registros em que cada item é identificado por um nome.',
              'Com turmas de 11 a 17 anos, antes de mudar uma linha da planilha, pergunte o que identifica aquele registro. O erro comum é usar a posição ou a cor da linha, que mudam quando a lista é ordenada. Peça uma regra de alteração que continue certa depois de ordenar a lista de três jeitos diferentes. A evidência é a dupla que localiza o registro pelo código, sozinha. No sétimo ano, isso trabalha a EF07CO01: registros e matrizes para descrever informações.'),
        caso=dict(
            situacao='Numa turma de sétimo ano, as inscrições para o campeonato de xadrez chegam por um formulário. A planilha tem quarenta linhas, e a turma anuncia quarenta inscritos, mas alguns enviaram o formulário duas vezes e dois cancelaram.',
            intervencoes=[
                ('Pedir que a turma decida o que conta como inscrição válida antes de contar.', 'A turma tira os cancelados e conta códigos diferentes, e o número cai para trinta e cinco.'),
                ('Contar você e corrigir o anúncio.', 'O número fica certo, e a turma não aprende a fazer uma pergunta aos dados.'),
                ('Apagar à mão as linhas repetidas que aparecerem.', 'Somem os envios repetidos que alguém viu, e os cancelados continuam contando.'),
            ],
            pergunta='Que conjunto de teste revela se a contagem da turma separa envios de inscrições válidas?',
            certa='Um código repetido e uma inscrição cancelada.',
            erradas=('Só inscrições únicas e ativas.', 'As mesmas quarenta linhas, em outra ordem.'),
            explicacao='Um teste útil traz justamente os casos que a contagem precisa tratar: a repetição e o cancelamento.',
        ),
        pista='Que linhas a contagem certa precisa deixar de fora?',
        sem_tela='Com os menores, façam cartões com um número atrás, repitam dois deles e embaralhem: quantos números diferentes há? Com os maiores, recortem fichas com código e situação, ordenem de três jeitos e peçam uma regra de alteração que sobreviva à troca de posições.',
    ),
    # ------------------------------------------------------------------ Aula 5
    dict(
        aula=5, nome='Comparar métodos',
        clipes=[
            dict(p=1, titulo='Um risquinho por luva', fala='[engaging, energetic, conversational voice] Na turma de cinco anos, a brincadeira era achar o par de cada luva numa caixa cheia. Uma criança procurava o par olhando a caixa inteira, luva por luva; outra separava antes as luvas por cor. Eu propus comparar os dois jeitos, e cada luva olhada virava um risquinho no quadro. [curious] Se a turma comparar só quem terminou primeiro, o que a comparação mede? Pense e responda. [short pause] [pleased, lively voice] Mede a pessoa, e não o jeito. Com os risquinhos, a turma viu que os dois jeitos chegam aos mesmos pares, mas um dá muito menos trabalho, e a diferença cresce quando a caixa enche. Quem contou e comparou foram as crianças. O que eu anoto é a criança que escolhe um jeito pela contagem e mostra os risquinhos para explicar. [thoughtful] Que tarefa da sua turma daria para fazer de dois jeitos e contar o trabalho de cada um? [short pause] [upbeat, encouraging voice] No próximo vídeo, uma escolha de ferramenta numa turma de Ensino Médio.'),
            dict(p=2, titulo='O critério antes da comparação', fala='[engaging, energetic, conversational voice] No primeiro ano do Ensino Médio, a turma escolhia uma ferramenta para montar o jornal digital da escola. Um grupo testou duas: uma abre na hora e não guarda nada até o fim; a outra demora, mas salva a cada mudança. [confident, clear, unhurried voice] Ficamos com a que abre rápido, a outra é lenta demais. [engaging, energetic, conversational voice] Eu pedi que o grupo escrevesse primeiro o critério: o que precisa funcionar até a entrega. Depois, um teste pequeno, com um texto descartável: escrever um pouco, fechar no meio e abrir de novo. [curious] Se a ferramenta rápida não guarda nada até o fim, o que sobra depois de fechar no meio? Pense e responda. [short pause] [pleased, lively voice] Nada. Abrir rápido diz pouco quando o medo é perder o trabalho. O grupo mudou a escolha, e foi pelo critério que ele mesmo escreveu. O que eu registro é o critério escrito antes do teste e a escolha justificada por ele. [thoughtful] Que escolha de ferramenta das suas turmas mais velhas merecia um critério escrito antes? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando dois grupos de oitavo ano comparam programas em computadores diferentes.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando uma tarefa cansa, proponha dois jeitos de fazer a mesma coisa e peça que a turma conte o trabalho de cada um, com um risquinho para cada peça olhada. O erro comum é comparar quem terminou primeiro, o que mede a pessoa e não o jeito. Pergunte se os dois jeitos chegam ao mesmo resultado e qual deu menos risquinhos. A evidência é a criança que escolhe um jeito pela contagem e explica. Na Educação Infantil, isso trabalha a EI03CO05: comparar soluções para um mesmo problema.',
              'Com turmas de 11 a 17 anos, antes de comparar ferramentas ou programas, peça que o grupo escreva o critério: o que precisa funcionar até a entrega. O erro comum é escolher pelo número mais fácil de ver, como o tempo de abrir. Proponha um teste pequeno, com material descartável, que reproduza a falha que importa. A evidência é o critério escrito antes do teste e a escolha justificada por ele. No Ensino Médio, isso trabalha a EM13CO06: avaliar software por diferentes características e medidas.'),
        caso=dict(
            situacao='Numa turma de oitavo ano, dois grupos programaram jeitos diferentes de ordenar a lista de chamada e rodaram cada um num computador. O grupo do computador novo diz que o seu jeito venceu porque terminou primeiro.',
            intervencoes=[
                ('Pedir que os dois grupos contem as comparações de cada jeito com a mesma lista.', 'A turma compara o trabalho dos métodos, e não a velocidade das máquinas.'),
                ('Dar a vitória a quem terminou primeiro.', 'O resultado mistura o método, a máquina e as condições do teste.'),
                ('Comparar quantas linhas tem cada programa.', 'Um programa curto pode esconder muitas repetições.'),
            ],
            pergunta='A turma quer saber qual jeito aguenta a lista da escola inteira. Que teste propor?',
            certa='Repetir a contagem com o dobro de nomes e comparar o crescimento.',
            erradas=('Rodar de novo, cada grupo no mesmo computador da primeira vez.', 'Perguntar a cada grupo qual jeito ficou mais organizado.'),
            explicacao='Dobrar a entrada mostra como o trabalho de cada método cresce, que é o que importa para listas grandes.',
        ),
        pista='O que acontece com o trabalho de cada jeito quando a lista cresce?',
        sem_tela='Com os menores, embaralhem oito cartas e procurem um par de dois jeitos, olhando todas ou separando antes por cor; contem as cartas olhadas com risquinhos. Com os maiores, ordenem quatro e depois oito cartas de dois jeitos e registrem quantas comparações cada um exigiu.',
    ),
    # ------------------------------------------------------------------ Aula 6
    dict(
        aula=6, nome='Percorrer uma rede',
        clipes=[
            dict(p=1, titulo='O bilhete que não voltou', fala='[engaging, energetic, conversational voice] No quinto ano, a turma queria saber por que o jogo da sala às vezes fica carregando. Em vez de desenhar a internet no quadro, eu distribuí papéis: o tablet, o roteador, o provedor e o servidor, cada criança num ponto da sala. O pedido era um bilhete que ia de mão em mão até o servidor, e a resposta voltava pelo mesmo caminho. Numa rodada, eu segurei a resposta no meio da volta. [curious] O servidor não me respondeu, será que ele desligou? [engaging, energetic, conversational voice] Cada ponto só via o que passava pela própria mão. [curious] Do lugar do tablet, dá para saber em que trecho a resposta parou? Pense e responda. [short pause] [pleased, lively voice] Não dá. O tablet só vê que a resposta não chegou. A turma perguntou trecho por trecho quem tinha recebido o bilhete, e achou onde ele parou. O que eu anoto é a criança que diz que uma resposta que não chega pode ter mais de uma explicação. [thoughtful] Que travou da sua turma daria para encenar como um caminho de ida e volta? [short pause] [upbeat, encouraging voice] No próximo vídeo, um serviço fora do ar numa turma de oitavo ano.'),
            dict(p=2, titulo='Enviado não é confirmado', fala='[engaging, energetic, conversational voice] No oitavo ano, a turma reserva os tablets do laboratório por um sistema da escola. Numa manhã, o sistema caiu no meio das reservas, e a tela da dupla ficou girando. A dupla já ia clicar em reservar de novo, até aparecer confirmado. Eu não proibi nem resolvi. Perguntei o que a dupla sabia de verdade: o que tinha sido enviado, o que tinha voltado confirmado e o que estava sem resposta. [curious] Se cada clique sem resposta pode ter chegado ao servidor, o que reenviar sem parar pode criar? Pense e responda. [short pause] [pleased, lively voice] Reservas repetidas. A dupla anotou as reservas sem resposta numa lista de pendências, cada uma com um código, e só as tratou como feitas quando o sistema voltou e confirmou. O que eu registro é a explicação da dupla para a diferença entre enviado e confirmado. [thoughtful] Que serviço que as suas turmas usam poderia cair no meio de uma tarefa, e o que elas fariam? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma turma de sexto ano culpa o site porque o wi-fi está com todos os risquinhos.'),
        ],
        sala=('Com turmas de 5 a 10 anos, encene o caminho de um pedido com bilhetes: cada criança é um ponto do caminho e só vê o que passa pela mão dela. O erro comum é achar que, se a tela não respondeu, o outro lado desligou. Segure a resposta num trecho e pergunte quem sabe onde o bilhete parou. A evidência é a criança que propõe perguntar trecho por trecho. No quinto ano, isso trabalha a EF05CO02: pontos ligados por caminhos, como numa rede.',
              'Com turmas de 11 a 17 anos, quando um serviço cai, pergunte o que a turma sabe de verdade: o que foi enviado, o que voltou confirmado e o que ficou sem resposta. O erro comum é reenviar até aparecer confirmado, o que pode duplicar pedidos. Combine como registrar o que ficou sem resposta para conferir depois. A evidência é a dupla que explica a diferença entre enviado e confirmado. No oitavo ano, isso trabalha a EF08CO06: a estrutura e o funcionamento da internet.'),
        caso=dict(
            situacao='Numa turma de sexto ano, a atividade online de matemática fica carregando para metade da turma. Um estudante diz que o wi-fi do tablet está com todos os risquinhos, então o problema é do site.',
            intervencoes=[
                ('Pedir que a turma teste um trecho de cada vez, abrindo outra página no mesmo tablet e a atividade em outro aparelho.', 'A turma descobre que outras páginas abrem e que o problema está mais adiante no caminho.'),
                ('Reiniciar todos os tablets da sala.', 'Pode parecer que resolveu, mas ninguém sabe onde estava a falha.'),
                ('Confirmar que a culpa é do site e encerrar a atividade.', 'A conclusão vem sem teste, e a turma não aprende a procurar o trecho.'),
            ],
            pergunta='O site voltou, mas não se sabe se as respostas de antes chegaram. O que a turma registra para continuar com segurança?',
            certa='Uma lista do que ficou sem confirmação, para conferir depois.',
            erradas=('Uma resposta nova enviada a cada tentativa.', 'O horário em que o wi-fi voltou.'),
            explicacao='Separar o que foi confirmado do que ficou pendente evita respostas repetidas e respostas perdidas.',
        ),
        pista='Até onde vai o trecho que os risquinhos do wi-fi conseguem mostrar?',
        sem_tela='Com os menores, distribuam os papéis de tablet, roteador, provedor e servidor e passem um bilhete de ida e volta; interrompam a volta e perguntem o que cada ponto sabe. Com os maiores, desenhem o caminho de um pedido e marquem, em cada trecho, que teste mostraria se ele funciona.',
    ),
    # ------------------------------------------------------------------ Aula 7
    dict(
        aula=7, nome='Dados sob medida',
        clipes=[
            dict(p=1, titulo='Para que o jogo precisa disso?', fala='[engaging, energetic, conversational voice] No terceiro ano, cada criança montava a ficha do próprio personagem para o jogo da sala. O modelo da ficha, que veio de um site, pedia nome completo, endereço, escola e uma foto, e algumas crianças já iam preenchendo tudo. Eu não proibi. Pedi que a turma fizesse, campo por campo, uma pergunta só: para que o jogo precisa disso? [curious] Para o personagem andar e pular no jogo, ele precisa do endereço da criança? Pense e responda. [short pause] [pleased, lively voice] Não precisa. A turma riscou o endereço, a escola e a foto, e trocou o nome inteiro por um apelido inventado. Na minha demonstração, eu também uso só dados inventados. O que eu anoto, numa ficha nova da semana seguinte, é a criança que faz a pergunta sozinha antes de preencher. [thoughtful] Que ficha, cadastro ou jogo da sua turma pede um dado que a tarefa não usa? [short pause] [upbeat, encouraging voice] No próximo vídeo, um pedido com pressa numa turma de oitavo ano.'),
            dict(p=2, titulo='Um pedido com pressa', fala='[engaging, energetic, conversational voice] No oitavo ano, eu ensaio golpes com mensagens inventadas, nunca com conversas reais da turma. Projetei esta: o suporte da escola pede, em cinco minutos, o código que acabou de chegar no celular, para liberar a conta do estudante. [curious] Tem o brasão da escola, então posso mandar o código? [engaging, energetic, conversational voice] Eu não respondi. Pedi que a turma olhasse o que a mensagem mostra e o que ela pede. [curious] O brasão na mensagem prova quem está do outro lado? Pense e responda. [short pause] [pleased, lively voice] Não prova. Qualquer pessoa copia um brasão, e a pressa é parte do golpe: quem pede quer a decisão antes da conferência. A turma ensaiou a recusa e a conferência por um canal que já conhecia antes da mensagem, como a secretaria. O que eu registro é o estudante que escolhe esse canal sem a minha sugestão. [thoughtful] Que pedido com pressa as suas turmas mais velhas já receberam, e como você o transformaria num ensaio inventado? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma equipe quer testar um formulário com os documentos dos colegas.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando aparecer uma ficha ou um cadastro, peça que a turma pergunte, campo por campo, para que aquele dado serve. O erro comum é preencher tudo o que aparece, até o nome inteiro e o endereço. Use sempre dados inventados, também na sua demonstração, e deixe que as crianças risquem o que não tem finalidade. A evidência é a criança que faz a pergunta sozinha diante de uma ficha nova. No terceiro ano, isso trabalha a EF03CO09: o impacto de compartilhar informações pessoais e dos colegas.',
              'Com turmas de 11 a 17 anos, ensaie a resposta a um pedido com pressa com uma mensagem inventada, nunca com uma conversa real da turma. O erro comum é confiar no que a mensagem mostra, como um nome, uma foto ou um brasão. Pergunte por onde dá para conferir sem depender de quem mandou. A evidência é o estudante que escolhe um canal que já conhecia antes da mensagem. No oitavo ano, isso trabalha a EF08CO10: segurança e privacidade nos ambientes virtuais.'),
        caso=dict(
            situacao='Numa turma de primeiro ano do Ensino Médio, uma equipe cria o formulário de inscrição da feira de profissões e quer testá-lo com o documento e a foto dos colegas, para parecer de verdade.',
            intervencoes=[
                ('Pedir dados inventados e uma justificativa para cada campo.', 'A equipe testa o formulário do mesmo jeito e tira dois campos que não tinham finalidade.'),
                ('Aceitar só os documentos de quem se oferecer.', 'Documentos pessoais circulam sem que o teste precise deles.'),
                ('Manter a coleta e esconder só os nomes.', 'Os outros campos ainda identificam os colegas.'),
            ],
            pergunta='Que entrega mostra que a equipe aprendeu a pensar a finalidade de cada dado?',
            certa='Cada campo com quem vai ler e por quanto tempo fica guardado.',
            erradas=('O formulário pronto, com todos os campos preenchidos.', 'A lista dos colegas que autorizaram o uso.'),
            explicacao='Justificar cada campo pela finalidade, por quem lê e pelo prazo é o que se espera de quem coleta dados com cuidado.',
        ),
        pista='Para cada campo: quem precisa ler, para quê e até quando?',
        sem_tela='Com os menores, deem cartões de campos inventados, como apelido, cor preferida, endereço e foto, e peçam que a turma separe o que um jogo precisa saber. Com os maiores, cada dupla descarta dois campos de uma ficha fictícia e explica quem ainda precisa ler os outros.',
    ),
    # ------------------------------------------------------------------ Aula 8
    dict(
        aula=8, nome='Saldo ou pico?',
        clipes=[
            dict(p=1, titulo='O cantinho de leitura', fala='[engaging, energetic, conversational voice] No quarto ano, o cantinho de leitura tem seis almofadas. No fim do recreio livre, havia quatro crianças lá, e a turma concluiu que nunca tinha faltado almofada. [confident, clear, unhurried voice] No fim tinha quatro, então nunca encheu! [engaging, energetic, conversational voice] No dia seguinte, eu pedi que uma dupla registrasse, na ordem, cada entrada e cada saída do cantinho, com um palito para quem entra e um palito tirado para quem sai. [curious] Contando só no fim, a turma sabe quantas crianças estavam lá no momento mais cheio? Pense e responda. [short pause] [pleased, lively voice] Não sabe. No registro da dupla, chegaram a ser oito crianças ao mesmo tempo, para seis almofadas, e no fim sobraram quatro. O fim pode esconder o momento mais cheio. O que eu anoto é a criança que aponta o momento mais cheio no registro, e não só o número final. [thoughtful] Que lugar ou material da sua turma lota num momento que ninguém registra? [short pause] [upbeat, encouraging voice] No próximo vídeo, uma fila simulada numa turma de Ensino Médio.'),
            dict(p=2, titulo='O mesmo total, outra fila', fala='[engaging, energetic, conversational voice] No primeiro ano do Ensino Médio, a turma montou um modelo da fila da cantina: sessenta estudantes no intervalo e três pessoas atendendo. O grupo achava que, com o mesmo total, a fila seria sempre a mesma. Eu não discordei. Pedi que o grupo escrevesse a hipótese sobre as chegadas antes de simular: espalhadas pelo intervalo, ou todas no primeiro minuto. [curious] Com o mesmo total, a fila muda se todos chegarem no primeiro minuto do intervalo? Pense e responda. [short pause] [pleased, lively voice] Muda. O total é o mesmo, mas a fila depende de como as chegadas se distribuem no tempo, e quem fica na fila entra na conta do minuto seguinte. O grupo simulou as duas hipóteses, mudando só as chegadas, e comparou. O que eu registro é a explicação do grupo para a diferença e a hipótese escrita antes. [thoughtful] Que modelo das suas turmas mais velhas depende de uma hipótese que ninguém escreveu? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma turma de sétimo ano anota a ocupação do laboratório só no fim de cada aula.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando a turma contar quantas pessoas cabem num lugar, peça um registro de cada entrada e saída, na ordem em que acontecem, com palitos ou fichas. O erro comum é contar só no fim e concluir que nunca lotou. Pergunte em que momento havia mais gente. A evidência é a criança que encontra o momento mais cheio no registro, e não só o número final. No quinto ano, isso trabalha a EF05CO01: listas de itens dispostos em sequência.',
              'Com turmas de 11 a 17 anos, quando a turma montar um modelo de fila ou de ocupação, peça que a hipótese sobre as chegadas fique escrita antes de simular. O erro comum é usar só o total do dia, como se as chegadas fossem espalhadas. Proponha mudar uma coisa por vez e comparar. A evidência é o grupo que explica o que mudou no resultado e por quê. No Ensino Médio, isso trabalha a EM13CO11: criar modelos simples para simular e fazer previsões.'),
        caso=dict(
            situacao='Numa turma de sétimo ano, os estudantes anotam no fim de cada aula quantas pessoas estão no laboratório. A coordenação quer saber se o laboratório passou das trinta cadeiras em algum momento.',
            intervencoes=[
                ('Pedir que a turma registre entradas e saídas na ordem e marque o maior valor.', 'O momento mais cheio aparece entre dois registros de fim de aula.'),
                ('Comparar só o começo e o fim de cada aula.', 'Duas aulas diferentes podem terminar com o mesmo número.'),
                ('Dividir o total de visitas pelo número de aulas.', 'A média esconde o momento mais cheio.'),
            ],
            pergunta='O registro mostrou trinta e quatro pessoas no pico. O que a turma informa à coordenação?',
            certa='O maior valor, quando aconteceu e como foi registrado.',
            erradas=('A média de pessoas por aula na semana.', 'O número do fim de cada aula, que é o oficial.'),
            explicacao='O pico só ajuda a decidir quando vem com o momento em que aconteceu e com o jeito como foi medido.',
        ),
        pista='O que a coordenação precisa saber para confiar no número e agir?',
        sem_tela='Com os menores, brinquem de entrar e sair de um cantinho com palitos, na ordem, e procurem o momento mais cheio. Com os maiores, montem dois históricos com o mesmo número no fim e picos diferentes, usando blocos empilhados.',
    ),
    # ------------------------------------------------------------------ Aula 9
    dict(
        aula=9, nome='Revisão humana e IA',
        clipes=[
            dict(p=1, titulo='Quem pode confirmar?', fala='[engaging, energetic, conversational voice] No quarto ano, a turma pesquisava animais do mar. Uma dupla achou num site que o tubarão-baleia ataca pessoas, e a frase aparecia em vários outros sites, o que para a dupla bastava. Eu não disse se era verdade ou mentira. Perguntei: quem pode confirmar? A turma comparou com o livro da biblioteca e com a página de um museu de ciências. [curious] Uma frase repetida em muitos sites prova que ela é verdadeira? Pense e responda. [short pause] [pleased, lively voice] Não prova. Mostra só que muita gente copiou. A turma marcou cada frase da pesquisa com um símbolo: confirmada, diferente da fonte, ou ainda sem confirmação. O que eu anoto é a criança que diz onde conferiria, e não só se acredita. [thoughtful] Em que pesquisa da sua turma uma frase copiada de muitos lugares passaria por verdade? [short pause] [upbeat, encouraging voice] No próximo vídeo, um resumo feito com inteligência artificial numa turma de oitavo ano.'),
            dict(p=2, titulo='Um resumo bonito e errado', fala='[engaging, energetic, conversational voice] No oitavo ano, uma dupla usou um assistente de inteligência artificial para resumir o capítulo de história. O texto saiu claro, e dizia que a lei foi assinada em mil oitocentos e oitenta e nove; no livro, é mil oitocentos e oitenta e oito. [confident, clear, unhurried voice] Está tão bem escrito que nem precisa revisar. [engaging, energetic, conversational voice] Eu não proibi a ferramenta. Pedi que a dupla ligasse cada data, número e nome do resumo a uma página do livro. [curious] Escrever bem garante que a data do resumo está certa? Pense e responda. [short pause] [pleased, lively voice] Não garante. Um assistente desses gera o texto mais provável, e escrever bem não é acertar o dado. A dupla marcou a data divergente, corrigiu pelo livro e escreveu no fim como o texto foi feito: com que ferramenta e revisado por quem. O que eu registro é a frase divergente marcada e corrigida pela própria dupla. [thoughtful] Em que trabalho das suas turmas mais velhas a boa escrita pode estar escondendo um dado errado? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o folheto da feira de ciências, escrito com inteligência artificial, anuncia mais estandes do que existem.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando uma informação chegar pela internet ou por alguém, pergunte quem pode confirmar. O erro comum é achar que algo repetido em muitos lugares é verdade. Leve duas fontes e peça que a turma marque cada frase com um símbolo: confirmada, diferente da fonte ou ainda sem confirmação. A evidência é a criança que diz onde conferiria, e não só se acredita. No quarto ano, isso trabalha a EF04CO08: verificar a confiabilidade das fontes da internet.',
              'Com turmas de 11 a 17 anos, quando a turma usar um assistente de inteligência artificial, peça que cada data, número e nome do texto seja ligado a uma fonte. O erro comum é tomar a boa escrita como sinal de acerto. Peça também que o trabalho diga como foi feito: com que ferramenta e revisado por quem. A evidência é a frase divergente marcada e corrigida pela própria dupla. No oitavo ano, isso trabalha a EF08CO11: precisão, relevância e vieses das fontes eletrônicas.'),
        caso=dict(
            situacao='Numa turma de sétimo ano, um grupo usa um assistente de inteligência artificial para escrever o folheto da feira de ciências. O texto diz que a feira tem quarenta estandes; a lista da coordenação tem trinta e dois. O grupo acha o texto ótimo.',
            intervencoes=[
                ('Pedir que o grupo ligue cada número do folheto à lista da coordenação e refaça a conta.', 'O número divergente fica marcado, e a revisão pode ser contada no folheto.'),
                ('Pedir três versões ao assistente e usar o número mais comum.', 'O mesmo erro pode se repetir nas três respostas.'),
                ('Aceitar o texto porque ele traz uma lista de fontes no fim.', 'As fontes podem não conter o número ou estar desatualizadas.'),
            ],
            pergunta='Um estande anunciado não aparece em nenhuma lista oficial, nem foi desmentido. O que a turma escreve sobre ele?',
            certa='Que ainda não foi confirmado e onde conferir.',
            erradas=('Que é falso, porque não está na lista.', 'Que existe, com um aviso em letra pequena.'),
            explicacao='Falta de confirmação não é prova de falsidade; dizer o que ainda é incerto evita afirmar o que não se sabe.',
        ),
        pista='Não estar na lista prova que o estande não existe?',
        sem_tela='Com os menores, levem duas fontes sobre um animal e marquem cada frase de uma ficha com um símbolo: confirmada, diferente ou ainda sem confirmação. Com os maiores, entreguem dois textos inventados e uma fonte datada, e peçam que marquem e corrijam o que diverge.',
    ),
    # ------------------------------------------------------------------ Aula 10
    dict(
        aula=10, nome='O alcance de um teste',
        clipes=[
            dict(p=1, titulo='O fim da aula não é prova', fala='[engaging, energetic, conversational voice] No terceiro ano, a turma brincava de robô no chão quadriculado. A regra era repetir um passo até chegar à caixa. No terceiro passo, a aula acabou, e o robô ainda não tinha chegado. [confident, clear, unhurried voice] Ele não parou, então nunca vai parar! [engaging, energetic, conversational voice] Eu não confirmei nem desmenti. Perguntei o que a turma tinha visto até ali. [curious] Parar o teste porque a aula acabou prova que o robô nunca chegaria? Pense e responda. [short pause] [pleased, lively voice] Não prova. O fim da aula descreve só até onde o teste foi. Na aula seguinte, a turma continuou de onde parou, e no quarto passo o robô chegou. O que eu anoto é a criança que fala do tamanho do teste, até o terceiro passo ainda não tinha chegado, e propõe continuar. [thoughtful] Em que atividade da sua turma o fim do tempo vira uma conclusão sobre o resultado? [short pause] [upbeat, encouraging voice] No próximo vídeo, um programa que gera outros, numa turma de Ensino Médio.'),
            dict(p=2, titulo='O gerador, e não a tabela', fala='[engaging, energetic, conversational voice] No segundo ano do Ensino Médio, as duplas escreviam um programa que gera a tabela de jogos do campeonato da escola: entra o número de times, sai a lista das partidas. Uma dupla entregou a tabela de oito times, pronta e bonita, e não via por que rodar o programa. Eu não discuti. Pedi que a dupla rodasse o programa com seis times, na minha frente. [curious] Uma tabela pronta mostra que a dupla sabe gerar outra tabela? Pense e responda. [short pause] [pleased, lively voice] Não mostra. A tabela podia ter sido feita à mão. Com seis times, o programa repetiu uma partida, e a dupla foi investigar a regra. Um programa que produz instruções para outro é uma forma de generalizar: o valor está no gerador, conferido com entradas diferentes. O que eu registro são as instruções testadas com outro valor inicial. [thoughtful] Que produção das suas turmas mais velhas deveria ser entregue como regra, e não como resultado? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o simulador interrompe o programa de uma dupla de oitavo ano.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando um teste acabar antes do fim, porque o tempo ou a folha acabaram, peça que a turma diga o que viu até ali. O erro comum é transformar o fim da tentativa numa certeza, como ele nunca vai parar. Pergunte até onde o teste chegou e o que ainda falta testar. A evidência é a criança que fala do tamanho do teste e propõe continuar. No terceiro ano, isso trabalha a EF03CO02: repetições que dependem de uma condição.',
              'Com turmas de 11 a 17 anos, quando a turma criar algo que produz instruções, como um gerador de tabelas ou de desafios, peça o gerador, e não só o resultado. O erro comum é entregar a lista pronta, que pode ter sido feita à mão. Peça que a dupla rode o gerador com outra entrada e confira a saída. A evidência são as instruções testadas com um valor inicial diferente. No Ensino Médio, isso trabalha a EM13CO04: algoritmos que são entrada ou saída de outros algoritmos.'),
        caso=dict(
            situacao='Numa turma de oitavo ano, o simulador interrompe todo programa que passa de cinco segundos. O programa de uma dupla, que ordena quinhentos nomes, é interrompido, e a dupla escreve no relatório que o programa trava.',
            intervencoes=[
                ('Pedir que a dupla teste com listas menores e registre até onde cada execução chegou.', 'A dupla vê o programa terminar com cinquenta e com cem nomes e limita a conclusão ao que testou.'),
                ('Pôr em votação se o programa terminaria com mais tempo.', 'A opinião da turma não produz nenhum registro novo.'),
                ('Aceitar a conclusão, porque o simulador interrompeu.', 'Uma interrupção de fora vira, sem prova, uma propriedade do programa.'),
            ],
            pergunta='O que a dupla pode afirmar no relatório sobre a lista de quinhentos nomes?',
            certa='Que não terminou em cinco segundos.',
            erradas=('Que entrou numa repetição que nunca termina.', 'Que funciona, porque terminou com cem nomes.'),
            explicacao='O limite de tempo descreve a janela observada; não prova que o programa travaria nem que terminaria.',
        ),
        pista='O que o teste observou de fato, e o que seria um palpite sobre o que não foi observado?',
        sem_tela='Com os menores, usem um envelope por comando: uma dupla executa, outra marca a última ação observada antes de o tempo acabar, e a turma continua depois. Com os maiores, escrevam a regra de uma sequência e peçam que outra dupla a execute com outro valor inicial.',
    ),
    # ------------------------------------------------------------------ Aula 11
    dict(
        aula=11, nome='Robótica sem adivinhação',
        clipes=[
            dict(p=1, titulo='O robô de papel', fala='[engaging, energetic, conversational voice] No primeiro ano, a brincadeira é robô e programador: uma criança dá os comandos, e outra, fazendo o papel de robô, anda no tapete de quadrados. Antes de uma rodada, eu pus uma cadeira no meio do caminho. [pleased, lively voice] A gente já sabe, é só ir reto! [engaging, energetic, conversational voice] Eu não avisei da cadeira. Pedi que a dupla testasse a lista de comandos primeiro numa folha quadriculada, com a cadeira desenhada, passo por passo, com o dedo. [curious] Testar a lista na folha, antes do tapete, mostra em que passo o robô bateria? Pense e responda. [short pause] [pleased, lively voice] Mostra, porque a cadeira está desenhada no caminho. A dupla viu a batida no terceiro passo e trocou a ordem dos comandos para contornar a cadeira. Os mesmos comandos, em outra ordem, fazem outro caminho. O que eu anoto é a criança que troca a ordem e explica o caminho novo. [thoughtful] Que brincadeira da sua turma poderia ser ensaiada no papel antes de ir para o chão? [short pause] [upbeat, encouraging voice] No próximo vídeo, um robô com sensor numa turma de sexto ano.'),
            dict(p=2, titulo='O robô que nunca bateu', fala='[engaging, energetic, conversational voice] No sexto ano, as duplas programaram um robô de simulação para andar pelo corredor e parar diante de um obstáculo. A dupla do Dedé mostrou o robô orgulhosa: em nenhum teste ele tinha batido. Só que, olhando de perto, o robô também nunca saía do lugar. [curious] Um robô que nunca anda também nunca bate. Isso cumpre a tarefa? Pense e responda. [short pause] [pleased, lively voice] Não cumpre. A tarefa pede andar quando o caminho está livre e parar quando não está. Eu separei dois testes: um com o corredor livre e outro com o obstáculo. Com o corredor livre, o robô ficou parado, e a dupla descobriu que faltava tratar o caso do caminho livre. O sensor decide a cada movimento, e a pergunta que eu faço é o que o robô confere antes de cada passo. O que eu registro é a dupla que mostra os dois testes e explica a decisão. [thoughtful] Que tarefa com sensor das suas turmas está sendo avaliada só por não dar errado? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma equipe de Ensino Médio decora os movimentos do carrinho para uma caixa que muda de lugar.'),
        ],
        sala=('Com turmas de 5 a 10 anos, antes de soltar o robô, de brinquedo, de papel ou uma criança no papel de robô, peça que a turma teste a lista de comandos numa folha quadriculada com os obstáculos desenhados. O erro comum é testar direto no chão e culpar o robô. Pergunte em que passo ele bate. A evidência é a criança que troca a ordem dos comandos e explica o caminho novo. No primeiro ano, isso trabalha a EF01CO03: reorganizar e criar sequências de passos.',
              'Com turmas de 11 a 17 anos, separe dois testes do comportamento com sensor: um com o caminho livre e outro com um obstáculo. O erro comum é aceitar um robô que nunca bate porque nunca anda. Pergunte o que o robô confere antes de cada movimento. A evidência é a dupla que mostra os dois testes e explica a decisão. No sexto ano, isso trabalha a EF06CO02: algoritmos com sequência, repetição e seleção numa linguagem de programação.'),
        caso=dict(
            situacao='Numa turma de primeiro ano do Ensino Médio, as equipes programam um carrinho que atravessa um corredor com uma caixa no caminho. Uma equipe gravou a sequência exata de movimentos para a posição da caixa na aula anterior e diz que o carrinho já desvia.',
            intervencoes=[
                ('Mudar a caixa de lugar entre os testes, sem avisar a equipe.', 'A sequência decorada bate na caixa, e a equipe vê que falta o sensor decidir.'),
                ('Testar sempre com a caixa no lugar da aula anterior.', 'Um roteiro decorado imita um sensor e passa no teste.'),
                ('Dar a nota pela velocidade do trajeto.', 'A pressa conta mais que a decisão diante do obstáculo.'),
            ],
            pergunta='Um carrinho para e espera; outro para e acende uma luz de aviso. Os dois andam com o corredor livre. A tarefa pede andar quando possível e não bater. Como avaliar?',
            certa='Aceitar os dois e pedir as evidências dos testes.',
            erradas=('Exigir o aviso de todos, embora a tarefa não peça.', 'Dar a nota só pelo tempo do trajeto.'),
            explicacao='Um critério ligado à tarefa aceita estratégias diferentes e exige movimento quando o caminho está livre.',
        ),
        pista='O que a tarefa exige de fato, em cada tipo de caminho?',
        sem_tela='Com os menores, marquem casas no chão com fita, desenhem a mesma grade no papel e testem os comandos primeiro no papel. Com os maiores, um colega muda a barreira de lugar entre os testes, e a equipe registra o que o robô decidiu em cada um.',
    ),
    # ------------------------------------------------------------------ Aula 12
    dict(
        aula=12, nome='Colaboração acessível',
        clipes=[
            dict(p=1, titulo='Um cartaz, quatro decisões', fala='[engaging, energetic, conversational voice] No quarto ano, os grupos montavam um cartaz digital sobre a horta, com um tablet por grupo. Num grupo, a Debinha não conseguia arrastar as figuras com precisão, e o Dedé já ia fazendo tudo sozinho. [confident, clear, unhurried voice] Deixa que eu faço, eu sou mais rápido. [engaging, energetic, conversational voice] Eu não tirei o tablet dele. Combinei papéis que trocam a cada rodada: quem propõe, quem faz e quem confere. E ofereci outros jeitos de agir, como apontar a figura e dizer onde ela vai. [curious] Se uma criança só assiste o colega fazer, o que dá para saber sobre o que ela decidiu? Pense e responda. [short pause] [pleased, lively voice] Quase nada. Com os papéis trocando, cada criança tomou uma decisão no cartaz, e a da Debinha foi apontada e dita, sem arrastar nada. O que eu anoto é uma decisão de cada criança, marcada no trabalho. [thoughtful] Em que trabalho em grupo da sua turma uma criança só assiste o colega fazer? [short pause] [upbeat, encouraging voice] No próximo vídeo, um documento coletivo numa turma de sétimo ano.'),
            dict(p=2, titulo='Revisar sem estar lá', fala='[engaging, energetic, conversational voice] No sétimo ano, a turma da manhã e a da tarde escrevem juntas um guia do bairro, num documento online. O documento estava aberto para qualquer pessoa com o link editar, e um dia um parágrafo inteiro sumiu. Ninguém sabia quem tinha apagado. [curious] Com o link aberto para edição, quem consegue apagar um parágrafo do guia? Pense e responda. [short pause] [pleased, lively voice] Qualquer pessoa com o link, até quem não é das turmas. Eu não fechei o documento por conta própria. Pedi que as duas turmas combinassem três coisas: quem pode editar, como cada um deixa a sua revisão, mesmo em outro horário, e como voltar a uma versão anterior. A turma recuperou o parágrafo pelo histórico e passou a revisar com comentários identificados. O que eu registro é o histórico mostrando quem mudou o quê, e a versão recuperada quando algo some. [thoughtful] Que trabalho coletivo das suas turmas mais velhas acontece em horários diferentes, e como cada um deixa a sua revisão? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando a tarefa de oitavo ano exige arrastar cartões num horário único.'),
        ],
        sala=('Com turmas de 5 a 10 anos, num trabalho em grupo com um aparelho só, combine papéis que trocam a cada rodada: quem propõe, quem faz e quem confere. O erro comum é deixar quem é mais rápido fazer tudo enquanto os outros olham. Ofereça mais de um jeito de agir, como apontar ou dizer, para que a decisão não dependa de arrastar com precisão. A evidência é uma decisão de cada criança marcada no trabalho. No quarto ano, isso trabalha a EF04CO06: usar diferentes ferramentas para criar conteúdo.',
              'Com turmas de 11 a 17 anos, num documento coletivo, combine antes quem pode editar, como cada um deixa a sua revisão e como voltar a uma versão anterior. O erro comum é deixar a edição aberta a qualquer pessoa com o link. Pense também em quem participa de outro turno. A evidência é o histórico que mostra quem mudou o quê e a versão recuperada quando algo some. No sétimo ano, isso trabalha a EF07CO11: criar, documentar e publicar de forma colaborativa.'),
        caso=dict(
            situacao='Numa turma de oitavo ano, a tarefa de ordenar as cenas de uma animação exige arrastar cartões, num horário único. Um estudante usa só o teclado, e três estudam no turno da tarde.',
            intervencoes=[
                ('Oferecer teclado ou botões para mover os cartões e comentários identificados para quem revisa em outro horário.', 'Todos conseguem propor e justificar uma mudança no mesmo projeto.'),
                ('Dar ao estudante que usa o teclado a função de assistir.', 'A barreira continua, e falta evidência da decisão dele.'),
                ('Liberar a edição para qualquer pessoa com o link.', 'O grupo perde o controle sobre mudanças de fora.'),
            ],
            pergunta='A turma importou a lista de cenas de outra ferramenta em dois minutos, mas a importação trocou o nome de algumas cenas. Que tempo a turma registra para a tarefa?',
            certa='O da importação somado ao da conferência e da correção.',
            erradas=('Só os dois minutos da importação.', 'Só o tempo de abrir o arquivo importado.'),
            explicacao='Automatizar tira a parte repetitiva; conferir e corrigir continua sendo parte do trabalho e precisa entrar no tempo.',
        ),
        pista='A tarefa está pronta quando a importação termina, ou quando a lista está certa?',
        sem_tela='Com os menores, montem um cartaz em grupo com papéis que trocam a cada rodada e marquem com um adesivo a decisão de cada criança. Com os maiores, usem uma ficha de passagem de turno: o grupo seguinte reproduz a última decisão antes de mudar qualquer coisa.',
    ),
    # ------------------------------------------------------------------ Aula 13
    dict(
        aula=13, nome='Convivência protegida',
        clipes=[
            dict(p=1, titulo='Primeiro, escutar', fala='[engaging, energetic, conversational voice] No terceiro ano, a turma usa um mural online para mostrar desenhos. Depois de uma aula, a Debinha ficou para trás, esperou a sala esvaziar e veio falar comigo. [thoughtful] Professor, fizeram figurinha zoando o cabelo da Bia. [engaging, energetic, conversational voice] A primeira coisa que eu fiz foi agradecer. Escutei sem pressa, não pedi que ela repetisse nem que me mostrasse a figurinha, e contei o que ia acontecer: eu levaria o caso à coordenação, como manda o protocolo da escola. [curious] Mostrar a figurinha para a turma discutir protege a colega ou a expõe de novo? Pense e responda. [short pause] [pleased, lively voice] Expõe de novo. Mais gente vê, e ela passa pela mesma coisa outra vez. O caso foi para quem pode agir, com só o necessário. E, para a turma aprender a pedir ajuda, eu uso sempre um caso inventado, nunca o de uma colega. [thoughtful] Quem é o adulto de referência na sua escola ou instituição, e a turma sabe como chegar até ele? [short pause] [upbeat, encouraging voice] No próximo vídeo, os grupos de mensagem de uma turma de Ensino Médio.'),
            dict(p=2, titulo='Nem tudo é para agora', fala='[engaging, energetic, conversational voice] No segundo ano do Ensino Médio, os grupos de mensagem dos trabalhos ficavam ativos até de madrugada, e a turma chegava cansada, com medo de parecer que tinha sumido do grupo. Eu não proibi o celular nem os grupos. Abri uma conversa com a turma sobre o que o grupo pede de cada um. [curious] Uma dúvida sobre a tarefa de sexta, mandada às onze da noite, precisa de resposta na hora? Pense e responda. [short pause] [pleased, lively voice] Não precisa. Pode esperar a manhã. A turma escreveu um combinado: até que horas se responde, o que espera o dia seguinte e como avisar uma urgência de verdade. E ficou claro quem é o adulto de referência para o que não pode esperar. Estar disponível não é estar sempre online. O que eu registro é o combinado escrito pela turma, com o que conta como urgente. [thoughtful] Que combinado de horário as suas turmas mais velhas precisam negociar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma montagem humilhando um estudante de sétimo ano circula no grupo da turma.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando uma criança contar que foi zombada, ou que viu um colega ser zombado, escute primeiro, agradeça e não peça que ela repita nem que mostre a mensagem. O erro comum é levar o caso para a roda, para todos discutirem. Siga o protocolo de proteção da sua escola ou instituição e conte à criança o que vai acontecer. Para ensinar a pedir ajuda, use um caso inventado. Nos anos iniciais, isso trabalha a EF15CO09: usar a tecnologia de modo seguro, ético e responsável.',
              'Com turmas de 11 a 17 anos, negocie com a turma um combinado de horário para os grupos de mensagem dos trabalhos: até que horas se responde, o que espera a manhã e como avisar uma urgência. O erro comum é confundir estar disponível com estar sempre online. Deixe claro quem é o adulto de referência para o que não pode esperar. A evidência é o combinado escrito pela turma, com o que conta como urgente. No Ensino Médio, isso trabalha a EM13CO24: como as redes e os aparelhos interferem na saúde de quem usa.'),
        caso=dict(
            situacao='Numa turma de sétimo ano, uma montagem humilhando um estudante circula no grupo da turma. Na aula seguinte, a turma pede para ver a imagem no projetor e discutir quem começou.',
            intervencoes=[
                ('Não projetar, acolher o estudante em particular e seguir o protocolo de proteção da escola.', 'O caso chega a quem pode agir, sem nova exposição de quem foi atingido.'),
                ('Projetar a imagem com o rosto coberto.', 'O contexto ainda identifica o estudante, e ele é exposto de novo.'),
                ('Pedir que o estudante atingido responda no grupo.', 'A pressão sobre ele aumenta, e o cuidado fica para depois.'),
            ],
            pergunta='Em particular, o estudante pede que nenhum outro adulto fique sabendo. O que dizer a ele?',
            certa='Que você vai contar só a quem pode protegê-lo, e por quê.',
            erradas=('Que vai guardar segredo, para não perder a confiança dele.', 'Que ele mesmo precisa contar à coordenação.'),
            explicacao='Em situação de violência, cuidar inclui levar o caso a quem pode agir, com transparência e só o necessário.',
        ),
        pista='Guardar segredo protege o estudante, ou só adia a proteção?',
        sem_tela='Com os menores, construam com um caso inventado um caminho de ajuda: a quem contar, o que dizer e o que não espalhar. Com os maiores, montem um fluxo de ajuda com destinatários definidos para recados comuns e para situações urgentes.',
    ),
    # ------------------------------------------------------------------ Aula 14
    dict(
        aula=14, nome='Direitos e circulação',
        clipes=[
            dict(p=1, titulo='A busca encontra, quem fez decide', fala='[engaging, energetic, conversational voice] No quinto ano, a turma preparava o convite da festa junina, e o Dedé achou numa busca uma ilustração de fogueira muito bonita, e escreveu embaixo o nome do site. Eu não disse que não. Perguntei quem tinha desenhado aquela fogueira e o que a pessoa tinha deixado fazer com ela. [curious] Escrever de onde veio a imagem dá permissão para usar? Pense e responda. [short pause] [pleased, lively voice] Não dá. Crédito não é permissão. A busca encontra; quem fez decide, pela licença. A turma teve dois caminhos: procurar a ilustração num banco de licença livre e montar o crédito completo, ou desenhar a própria fogueira e assinar. Metade da turma escolheu desenhar. O que eu anoto é a criança que pergunta quem fez, antes de usar uma imagem. [thoughtful] Em que trabalho da sua turma aparece uma imagem achada numa busca? [short pause] [upbeat, encouraging voice] No próximo vídeo, uma correção que precisa chegar a todos, numa turma de Ensino Médio.'),
            dict(p=2, titulo='Apagar não corrige', fala='[engaging, energetic, conversational voice] No terceiro ano do Ensino Médio, a equipe do jornal da escola publicou o horário da mostra de ciências como nove horas; o certo era dez. A equipe percebeu e apagou a publicação. [confident, clear, unhurried voice] Apaguei o post errado, pronto, ninguém mais vê. [engaging, energetic, conversational voice] Eu não reescrevi por eles. Perguntei por onde o horário errado já tinha andado. [curious] Apagar a publicação avisa quem já tinha repassado o horário errado? Pense e responda. [short pause] [pleased, lively voice] Não avisa. A equipe escreveu uma correção dizendo o que mudou, de nove para dez horas, e mandou pelos mesmos caminhos por onde o erro andou. E pôs o horário em texto, e não só dentro da imagem, para chegar também a quem usa leitor de tela. O que eu registro é a correção publicada pela própria equipe. [thoughtful] Que aviso das suas turmas mais velhas circula só em imagem ou só em áudio? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o grêmio de oitavo ano faz um cartaz com uma ilustração de busca e avisa a mudança de sala só por áudio.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando a turma quiser usar uma imagem achada numa busca, explique que a busca encontra e quem fez decide. O erro comum é achar que escrever de onde veio a imagem dá permissão. Ofereça dois caminhos: um banco de imagens de licença livre, com o crédito completo, ou um desenho da própria turma, assinado. A evidência é a criança que pergunta quem fez antes de usar. No quinto ano, isso trabalha a EF05CO09: limites dos direitos autorais nas mídias digitais.',
              'Com turmas de 11 a 17 anos, quando um aviso da turma sair errado, peça uma correção que diga o que mudou, de quanto para quanto, e que vá em texto pelos mesmos caminhos do erro. O erro comum é apagar a publicação e achar que o problema sumiu. Lembre que um aviso só em imagem ou só em áudio não chega a todos. A evidência é a correção publicada pela própria equipe. No Ensino Médio, isso trabalha a EM13CO20: publicar avaliando as consequências da disseminação.'),
        caso=dict(
            situacao='Numa turma de oitavo ano, o grêmio faz um cartaz digital com uma ilustração encontrada numa busca, sem licença conhecida. A mudança de sala da reunião vai só num áudio no grupo.',
            intervencoes=[
                ('Pedir que o grêmio procure a licença ou troque a imagem, e mande a mudança de sala também em texto, no mesmo grupo.', 'A origem da imagem fica conferível, e o aviso chega também a quem não ouve o áudio.'),
                ('Pôr o nome do buscador como crédito.', 'A permissão continua desconhecida, e o aviso segue só em áudio.'),
                ('Trocar a imagem e manter só o áudio.', 'Parte da turma continua sem saber a sala nova.'),
            ],
            pergunta='O grêmio achou uma ilustração com licença CC BY 4.0. O que precisa acompanhar a imagem no cartaz?',
            certa='Autor, fonte, licença e indicação de alterações.',
            erradas=('A posição da imagem na página de busca.', 'Um recorte que esconda a marca do autor.'),
            explicacao='A atribuição acompanha a obra e permite consultar as condições de reutilização.',
        ),
        pista='O que alguém precisaria para encontrar a obra e conferir as condições de uso?',
        sem_tela='Com os menores, montem um convite com um desenho da própria turma e uma ficha de autoria: quem desenhou e quando. Com os maiores, distribuam fichas de autoria e licença; cada grupo monta um crédito e reescreve em texto um aviso que só existia em imagem.',
    ),
    # ------------------------------------------------------------------ Aula 15
    dict(
        aula=15, nome='Defender um projeto',
        clipes=[
            dict(p=1, titulo='Onde está a procura?', fala='[engaging, energetic, conversational voice] No terceiro ano, a sala tem oito tablets para dois cantos de atividade: o de jogos e o de leitura com áudio. A turma propôs quatro para cada canto, para ninguém reclamar. Eu não disse que estava errado. Pedi que a turma contasse primeiro quem queria cada canto. Sete crianças queriam os jogos, e uma, a leitura. [curious] Com quatro tablets em cada canto, a divisão atende quem quer os jogos? Pense e responda. [short pause] [pleased, lively voice] Não atende. Três crianças ficam sem tablet nos jogos, e três tablets sobram na leitura. A turma refez a divisão pelos números da contagem, e combinou contar de novo na semana seguinte, porque a procura muda. O que eu anoto é a criança que defende uma divisão usando os números, e não só o que parece justo. [thoughtful] Que divisão da sua turma é feita em partes iguais sem ninguém olhar a procura? [short pause] [upbeat, encouraging voice] No próximo vídeo, um plano apresentado por uma turma de Ensino Médio.'),
            dict(p=2, titulo='Um plano que aguenta dois cenários', fala='[engaging, energetic, conversational voice] No segundo ano do Ensino Médio, uma equipe propôs a agenda do laboratório de ciências para as turmas, e testou com uma semana comum. [confident, clear, unhurried voice] Funcionou na semana comum, então está pronto para apresentar. [engaging, energetic, conversational voice] Eu não mostrei a minha agenda. Perguntei em que semanas a procura muda. [curious] Um plano testado só numa semana comum aguenta a semana de provas? Pense e responda. [short pause] [pleased, lively voice] Nem sempre. Na semana de provas, a procura se concentra nas turmas do último ano, e a agenda da equipe deixava gente de fora. A equipe testou os dois cenários, guardou os resultados lado a lado e apresentou a escolha dizendo o que ela resolve e o que o teste ainda não cobriu. Eu avalio a comparação e a justificativa, e não se a agenda coincide com a minha. [thoughtful] Que projeto das suas turmas mais velhas foi apresentado como pronto depois de um teste só? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando duas equipes de nono ano propõem horários diferentes para a quadra.'),
        ],
        sala=('Com turmas de 5 a 10 anos, quando for preciso dividir algo entre grupos, como tablets, materiais ou a vez num cantinho, peça que a turma conte primeiro quem quer o quê. O erro comum é dividir em partes iguais e achar que assim todos ficam atendidos. Pergunte onde está a procura. A evidência é a criança que defende uma divisão usando os números da contagem. No terceiro ano, isso trabalha a EF03CO04: relacionar o conceito de informação com o de dado.',
              'Com turmas de 11 a 17 anos, quando uma equipe apresentar um plano, peça que ele tenha sido testado em mais de um cenário e que a apresentação diga o que o teste não cobriu. O erro comum é testar no cenário mais fácil e apresentar como pronto. Avalie a comparação e a justificativa, e não se a resposta coincide com a sua. A evidência é a equipe que defende a escolha com os dados e admite o limite. No Ensino Médio, isso trabalha a EM13CO19: expor, argumentar e negociar propostas.'),
        caso=dict(
            situacao='Numa turma de nono ano, duas equipes propõem horários diferentes para o uso da quadra pelas turmas, e as duas respeitam o limite de espera combinado. A turma pergunta qual é a certa para copiar.',
            intervencoes=[
                ('Pedir que cada equipe defenda a sua proposta em dois cenários de procura.', 'As justificativas mostram como cada proposta se sai quando a procura muda.'),
                ('Aceitar a primeira proposta entregue.', 'A avaliação premia a pressa e descarta outra solução possível.'),
                ('Escolher a proposta que esconde a fila de espera.', 'Esconder a espera melhora o desenho, e não o atendimento.'),
            ],
            pergunta='Que mudança testa se a proposta escolhida ainda serve no ano que vem?',
            certa='Variar a procura e repetir o teste.',
            erradas=('Refazer a mesma tabela em outro programa.', 'Repetir a mesma agenda com outros nomes de turma.'),
            explicacao='Manter as regras e variar a entrada mostra se a solução se adapta a outra situação.',
        ),
        pista='O que muda de um ano para outro, e o que a proposta precisa aguentar?',
        sem_tela='Com os menores, contem quem quer cada brinquedo antes de dividir e comparem com a divisão em partes iguais. Com os maiores, organizem uma revisão por pares com três critérios: respeitou a capacidade, mostrou a fila, explicou a escolha.',
    ),
    # ------------------------------------------------------------------ Aula 16 (Faísca)
    dict(
        aula=16, nome='Observar antes de intervir',
        clipes=[
            dict(p=1, titulo='O pedaço que volta', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de cinco e seis anos. Na roda da Educação Infantil, eu fui pondo tampinhas no chão: vermelha, vermelha, azul, vermelha, vermelha, azul, vermelha, vermelha. Aí eu parei e esperei. [curious] Se a fila continuar, que cor vem depois dessa última tampinha? Responda em voz alta. [short pause] [pleased, lively voice] Azul. O pedaço que volta, duas vermelhas e uma azul, é um padrão. Quem percebe o pedaço consegue prever o que vem depois, sem decorar a fila inteira. Com cinco anos, isso cabe no corpo, em sons, gestos e objetos, sem precisar ler nada. No primeiro ano, cabe também seguir passos na ordem, como a sequência para guardar os materiais da sala. O que eu planejo é a decisão que quero ver: a criança continuando o pedaço sozinha. [thoughtful] Que padrão da rotina da sua turma as crianças já antecipam sem ninguém dizer? [short pause] [upbeat, encouraging voice] Agora experimente: complete uma sequência de gestos e compare com outra.'),
            dict(p=2, titulo='Mostrar, passar a vez e esperar', fala='[engaging, energetic, conversational voice] Com cinco ou seis anos, um jeito de apoiar é mostrar um pedaço, passar a vez e esperar. Na roda, eu bati na mesa duas vezes, estalei os dedos uma vez e fiz de novo. Depois parei e olhei para a Debinha. [pleased, lively voice] Deixa eu fazer sozinha! [engaging, energetic, conversational voice] A vontade era completar por ela, mas ela precisava do silêncio para pensar. Quando ela se perdeu, eu não peguei as mãos dela: fiz o pedaço mais devagar, uma vez só, e esperei de novo. [curious] Se eu conduzo as mãos da criança até o fim, dá para saber se ela percebeu o padrão? Pense e responda. [short pause] [pleased, lively voice] Não dá. O ritmo aparece, mas quem achou o padrão fui eu. Depois da roda, eu anoto o que cada criança fez e que apoio precisou, numa frase curta, para preparar o próximo encontro. [thoughtful] Em que momento da sua aula você poderia esperar um pouco mais antes de ajudar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando, na roda de padrões, algumas crianças só acompanham as mãos da professora.'),
        ],
        sala='Com turmas de cinco e seis anos, mostre um pedaço do padrão com gestos, sons ou objetos, passe a vez e espere em silêncio. Se a criança se perder, repita o pedaço mais devagar, uma vez, em vez de conduzir as mãos dela. Peça uma continuação e, noutra rodada, troque o material para ver se ela conserva a organização do grupo. No primeiro ano, proponha também uma sequência do cotidiano: uma pessoa dita como guardar os materiais, e outra segue os passos na ordem.',
        caso=dict(
            situacao='Numa turma de cinco anos, na roda de padrões, algumas crianças acompanham os colegas olhando para as mãos da professora.',
            intervencoes=[
                ('Parar o modelo e convidar cada criança a completar o pedaço com gestos.', 'A continuação mostra quem antecipa a repetição e quem ainda consulta o modelo.'),
                ('Contar quantas palmas a turma deu ao mesmo tempo.', 'Bater junto pode ser só imitação.'),
                ('Pedir que todas as crianças desenhem a regra no papel.', 'O papel passa a limitar uma tarefa que se mostra com o corpo.'),
            ],
            pergunta='Qual anotação ajuda a preparar o próximo encontro?',
            certa='Continuou duas repetições depois que retirei o modelo.',
            erradas=('Acompanhou a turma durante toda a roda.', 'Terminou a atividade com os colegas.'),
            explicacao='Um bom registro traz a ação observada e o apoio recebido; uma tentativa isolada não define o que a criança sabe.',
        ),
        pista='Qual anotação diz o que a criança fez e com que apoio?',
        sem_tela='Façam duas rodadas curtas, uma sonora e outra com objetos táteis, alternando quem inventa o padrão e quem continua. Registre o menor apoio usado em cada uma.',
    ),
    # ------------------------------------------------------------------ Aula 17 (Explorador)
    dict(
        aula=17, nome='Planejar a partir da habilidade',
        clipes=[
            dict(p=1, titulo='O mapa para o colega novo', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de sete e oito anos. No segundo ano, a turma desenhou mapas da escola para um colega novo achar a biblioteca. Os desenhos ficaram caprichados, com cada árvore do pátio e cada janela, mas quase nenhum mostrava a escada que leva ao andar de cima, onde fica a biblioteca. [curious] Para o colega novo chegar à biblioteca, o mapa precisa das árvores do pátio ou da escada? Responda em voz alta. [short pause] [pleased, lively voice] Da escada, e do caminho até ela. Um mapa é um modelo: ele guarda o que importa para uma tarefa. Para chegar à biblioteca, as árvores importam pouco; para reconhecer o pátio, talvez ajudem. Com sete ou oito anos, a criança já consegue escolher o que entra, quando alguém usa o mapa de verdade. [thoughtful] Que desenho ou explicação da sua turma poderia ser testado por outra pessoa? [short pause] [upbeat, encouraging voice] Agora experimente: compare dois mapas de um parque e veja qual orienta alguém.'),
            dict(p=2, titulo='Uma pergunta no lugar da seta', fala='[engaging, energetic, conversational voice] Na aula seguinte, cada mapa foi testado por um colega de outro grupo. O colega do grupo do Dedé parou no meio do corredor, sem saber para que lado virar. [curious] Professor, desenha a seta para mim? [engaging, energetic, conversational voice] A vontade era pegar o lápis. Em vez disso, eu perguntei só onde o colega tinha parado. O Dedé olhou o mapa, achou o lugar e decidiu o que acrescentar. [curious] Se eu desenho a seta por ele, de quem foi a decisão do mapa? Pense e responda. [short pause] [pleased, lively voice] Minha. O mapa melhora, mas a ideia passa para o adulto. Com sete ou oito anos, ajuda perguntar o que a criança pretende fazer antes de mostrar uma solução, e comentar a estratégia que você viu: você testou com um colega, e isso mostrou onde faltava. [thoughtful] Que pergunta curta você poderia fazer, em vez da resposta, na próxima vez que alguém da turma travar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como ajustar um plano de aula que pede só um mapa bonito.'),
        ],
        sala='Com turmas de sete e oito anos, convide alguém a usar o mapa ou a explicação da criança sem ajuda. Quando a pessoa parar, pergunte à autora ou ao autor onde ela parou e deixe que a criança escolha o que acrescentar. Comente a estratégia que você viu, como testar com um colega, e não só o resultado. Antes de desenhar, definam quem vai usar o mapa e para onde vai; uma segunda rota pode pedir outros detalhes.',
        caso=dict(
            situacao='Numa turma de terceiro ano, o plano de aula diz apenas: desenhar um mapa bonito do caminho até a quadra. A habilidade escolhida é criar e comparar modelos.',
            intervencoes=[
                ('Propor dois mapas para a mesma rota e pedir que a turma justifique os símbolos úteis.', 'A comparação mostra que detalhes cada mapa conserva e para quê.'),
                ('Dar pontos pelo número de cores do mapa.', 'A avaliação mede a decoração e perde a finalidade do mapa.'),
                ('Pedir a cópia exata do mapa do livro.', 'Só existe uma representação para comparar.'),
            ],
            pergunta='Que mudança na tarefa mostra se um detalhe do mapa é essencial para a rota?',
            certa='Tirar o detalhe e ver se alguém ainda chega.',
            erradas=('Trocar as cores e manter todos os símbolos.', 'Comparar o tamanho dos desenhos.'),
            explicacao='Um modelo pode dispensar detalhes, mas precisa conservar as relações de que a tarefa depende.',
        ),
        pista='Qual parte do mapa muda a possibilidade de chegar?',
        sem_tela='Planejem uma rota acessível e outra com uma barreira, e peçam que a dupla explique qual detalhe do mapa afeta cada pessoa que vai usá-lo.',
    ),
    # ------------------------------------------------------------------ Aula 18 (Construtor)
    dict(
        aula=18, nome='Uma grade para todos',
        clipes=[
            dict(p=1, titulo='Fileira e carteira', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de nove e dez anos. No quarto ano, o mapa de lugares da sala é uma grade: a turma combinou que a primeira pista é a fileira e a segunda, a carteira. A Debinha recebeu o cartão fileira dois, carteira cinco, e foi para a quinta fileira. [curious] Indo para a fileira cinco, carteira dois, ela chega ao mesmo lugar? Responda em voz alta. [short pause] [pleased, lively voice] Não chega. É outro lugar. São duas pistas, uma para cada direção, e trocar a ordem muda o destino. Um tabuleiro, uma planilha e um mapa de quadradinhos usam a mesma ideia, e cada um combina de que lado começa a contar. Com nove ou dez anos, a criança já usa duas pistas, mas a ordem ainda se troca, e isso é parte de aprender, não falta de atenção. O que eu observo é a escolha das duas pistas, separada de quem arrasta ou aponta. [thoughtful] Onde a sua turma já usa duas pistas para achar um lugar? [short pause] [upbeat, encouraging voice] Agora experimente: localize uma figura numa grade com duas pistas.'),
            dict(p=2, titulo='Quando a tentativa trava', fala='[engaging, energetic, conversational voice] Na batalha de coordenadas da turma, o Dedé errou três vezes seguidas, trocou a fileira pela coluna de novo e empurrou a folha. [thoughtful] Não quero mais, eu nunca acerto isso. [engaging, energetic, conversational voice] A frustração chegou antes do raciocínio. Eu não pedi calma nem insisti na próxima jogada. Ofereci uma pausa e, quando ele quis voltar, pedi uma previsão antes do tiro: qual é a fileira? Ofereci também uma régua para cobrir as outras linhas, se ele quisesse. [curious] Com a régua, quem continua escolhendo a casa do tiro? Pense e responda. [short pause] [pleased, lively voice] Ele. A régua diminui a procura, e a decisão continua com a criança. Pedir apoio também é uma escolha. Na minha anotação entram a previsão, o apoio usado e o que ele fez depois, e não a contagem de erros. [thoughtful] Que apoio pequeno você poderia oferecer, sem fazer pela criança, quando a tentativa trava na sua turma? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um estudante de quinto ano não consegue arrastar o marcador na grade.'),
        ],
        sala='Com turmas de nove e dez anos, defina o que está sendo observado: a escolha das duas pistas, na ordem combinada. Tudo o que for só operação do aparelho pode ganhar outro caminho, sem tirar essa escolha de ninguém. Quando a frustração chegar, ofereça uma pausa antes de insistir e, na volta, peça uma previsão antes de corrigir. Um apoio pequeno, como uma régua que cobre as outras linhas, deixa a decisão com a criança.',
        caso=dict(
            situacao='Numa turma de quinto ano, uma dupla localiza casas numa grade. Os dois entendem as posições, mas um deles não consegue arrastar o marcador com precisão.',
            intervencoes=[
                ('Permitir indicar a fileira e a coluna por fala, teclado ou grade em relevo.', 'O estudante escolhe as duas pistas, e o colega confirma a posição.'),
                ('Entregar a casa já marcada para ele.', 'O apoio resolve justamente a decisão que deveria ser observada.'),
                ('Dar nota só a quem arrasta o marcador.', 'A habilidade motora passa a decidir o resultado da atividade.'),
            ],
            pergunta='Como verificar a contribuição de cada um depois do trabalho em dupla?',
            certa='Uma posição nova para cada pessoa, no formato que ela usa.',
            erradas=('A mesma coordenada da demonstração, dita por quem fala pela dupla.', 'Uma foto do último tabuleiro da dupla.'),
            explicacao='Uma posição nova separa a participação de cada um da reprodução do resultado da dupla.',
        ),
        pista='O que cada pessoa terá de decidir sem a resposta da dupla?',
        sem_tela='Em dez minutos, modelem uma posição numa grade no chão ou no papel, alternem quem dita e quem localiza, e recolham uma resposta individual no formato que cada um escolher.',
    ),
    # ------------------------------------------------------------------ Aula 19 (Inventor)
    dict(
        aula=19, nome='Investigar a qualidade dos dados',
        clipes=[
            dict(p=1, titulo='Canteiro ou mudas?', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de onze e doze anos. No sexto ano, a turma cuida da horta da escola e guarda tudo numa planilha: o número de cada canteiro e a quantidade de mudas plantadas nele. Os dois parecem números, mas servem para coisas diferentes. [curious] Faz sentido somar os números dos canteiros da horta? Responda em voz alta. [short pause] [pleased, lively voice] Não faz. O número do canteiro identifica o canteiro; as mudas se somam, se comparam e se dividem. Quando um programa guarda um dado, ele precisa saber o tipo, e o tipo certo é o que aceita as operações que a tarefa pede sem estragar a informação. Com onze ou doze anos, essa ideia aparece nos cadastros, nas planilhas e nos jogos que a turma cria. [thoughtful] Que coluna de uma planilha da sua turma só serve para identificar, e não para calcular? [short pause] [upbeat, encouraging voice] Agora experimente: compare dois jeitos de guardar o código de um livro.'),
            dict(p=2, titulo='Não funciona nada', fala='[engaging, energetic, conversational voice] No sexto ano, a dupla da Debinha programava um placar para a horta e veio até a minha mesa dizendo que não funcionava nada e que ia apagar tudo. Com onze ou doze anos, o projeto é da dupla, e o meu papel é negociar o objetivo e os momentos de acompanhamento. Eu perguntei o que a dupla esperava que acontecesse e o que aconteceu de verdade. [curious] Não funciona nada é uma pergunta que dá para investigar? Pense e responda. [short pause] [pleased, lively voice] Ainda não. A dupla escreveu uma pergunta menor: por que o total de mudas sai como um texto grudado, e não como uma soma? Com essa pergunta, ela achou a coluna guardada com o tipo errado. E eu deixei combinado um jeito de pedir ajuda em particular, para quem não quer pedir na frente da turma. [thoughtful] Que problema amplo das suas turmas poderia virar uma pergunta que dá para testar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o código 003 da lista da feira vira o número 3.'),
        ],
        sala='Com turmas de onze e doze anos, negocie o objetivo e os momentos de acompanhamento, mantendo o estudante como autor das decisões. Quando o problema vier amplo, como não funciona nada, ajude a transformá-lo numa pergunta que dá para testar, e mantenha um jeito de pedir ajuda em particular. Sobre os dados, peça que os grupos justifiquem o tipo de cada coluna pela operação que ela precisa aceitar e que troquem as tabelas para procurar uma entrada que exponha perda de informação.',
        caso=dict(
            situacao='Numa turma de sétimo ano, a lista da feira de trocas tem o código de cada objeto, como 003, e a quantidade. O grupo tratou todo campo com algarismos como número, e o 003 virou 3.',
            intervencoes=[
                ('Pedir que o grupo compare o que se perde ao converter cada campo.', 'A turma guarda o código como texto e soma só as quantidades.'),
                ('Converter todos os campos em números.', 'Outros identificadores também perdem a forma.'),
                ('Proibir números em qualquer campo.', 'O cálculo dos totais fica comprometido.'),
            ],
            pergunta='Como avaliar a classificação dos tipos sem recolher dados reais da turma?',
            certa='Uma tabela fictícia com o tipo e a operação de cada coluna.',
            erradas=('Uma ficha real preenchida por cada estudante.', 'Uma cópia das colunas em ordem alfabética.'),
            explicacao='A operação esperada justifica o tipo e dispensa o uso de informações pessoais.',
        ),
        pista='Pense numa operação válida para cada coluna e em outra que perderia informação.',
        sem_tela='Distribuam cartões fictícios de uma feira. Uma equipe classifica os campos, outra inventa um caso que poderia quebrar a regra, e a primeira revisa.',
    ),
    # ------------------------------------------------------------------ Aula 20 (Arquiteto)
    dict(
        aula=20, nome='Rastrear e depurar uma busca',
        clipes=[
            dict(p=1, titulo='Até onde procurar?', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de treze e catorze anos. No oitavo ano, a turma procurava um título na estante da sala, livro por livro, da esquerda para a direita. Isso tem nome: busca sequencial. A cada livro, compara-se com o título procurado e decide-se se para. [curious] Quando essa busca pode parar? Pense e responda. [short pause] [pleased, lively voice] Quando encontra o livro, ou quando a estante acaba. Parece simples, mas é aí que os programas erram: param um livro antes, ou não sabem o que responder quando o título não está lá. Por isso dois testes valem muito: procurar o que está no fim e procurar o que não está na estante. Com treze ou catorze anos, a turma consegue escrever essa regra, rastrear cada comparação e testá-la. [thoughtful] Que busca a sua turma faz item por item, e como ela sabe que pode parar? [short pause] [upbeat, encouraging voice] Agora experimente: compare duas regras de parada numa lista de letras.'),
            dict(p=2, titulo='Que ajuda vocês querem?', fala='[engaging, energetic, conversational voice] No nono ano, a dupla do Dedé escreveu uma busca para o inventário de um jogo. Antes de sugerir qualquer coisa, eu perguntei que tipo de ajuda a dupla queria. [confident, clear, unhurried voice] Você escolhe os casos difíceis, e a gente testa a busca. [engaging, energetic, conversational voice] A dupla tinha testado com o primeiro item do inventário e comemorado. [curious] Se a busca achou o primeiro item, isso mostra que ela funciona até o fim da lista? Pense e responda. [short pause] [pleased, lively voice] Não mostra. Então eu escolhi o último item e um item que não existe. No item que não existe, a busca respondeu uma coisa estranha, e a dupla foi rastrear: uma tabela com a posição, o valor e a decisão a cada passo. Combinar o tipo de ajuda deixa a dupla no comando do método; a minha parte foi propor os casos difíceis e voltar na hora combinada. [thoughtful] Que tipo de ajuda as suas turmas de treze e catorze anos pediriam, se você perguntasse antes? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando a busca de uma dupla de nono ano para antes do último item.'),
        ],
        sala='Com turmas de treze e catorze anos, pergunte como a dupla quer receber ajuda e combine quando você volta. Apresente critérios e restrições, e reserve as escolhas ao autor: você pode propor casos difíceis enquanto a dupla testa o método. Peça uma tabela com a posição, o valor e a decisão de cada passo e compare a última posição visitada com o tamanho da lista.',
        caso=dict(
            situacao='Numa turma de nono ano, a busca de uma dupla para antes do último item da lista. Quem programou também escolheu todos os testes, e todos passaram.',
            intervencoes=[
                ('Alternar autoria e teste, com uma lista que tem o alvo no fim.', 'O registro das posições visitadas mostra onde a repetição parou cedo.'),
                ('Repetir o teste com o alvo no começo da lista.', 'A primeira comparação encerra a busca e esconde a falha.'),
                ('Trocar o código da dupla pelo seu.', 'A dupla perde a chance de achar o primeiro desvio.'),
            ],
            pergunta='Que teste confere se a busca termina sem tentar ler uma posição que não existe, quando a lista não tem nenhum item?',
            certa='Buscar numa lista vazia.',
            erradas=('Procurar de novo o último item, depois de trocar só o nome dele.', 'Testar uma lista com o alvo no começo.'),
            explicacao='A lista vazia exige terminar sem consultar nenhuma posição.',
        ),
        pista='Qual entrada pode encerrar a busca antes de comparar o primeiro item?',
        sem_tela='Peçam uma tabela de posição, valor e decisão para uma busca em cartões. Depois transcrevam em código ou blocos, executem e justifiquem a condição de parada.',
    ),
    # ------------------------------------------------------------------ Aula 21 (Visionário)
    dict(
        aula=21, nome='Avaliar um projeto reaproveitável',
        clipes=[
            dict(p=1, titulo='A conta da excursão', fala='[engaging, energetic, conversational voice] Esta aula é sobre turmas de quinze a dezessete anos. No primeiro ano do Ensino Médio, uma equipe fez uma conta para a excursão ao planetário: o número de estudantes dividido pelos quarenta lugares de cada ônibus, arredondado para cima. Deu certo. Agora a turma vai visitar um museu, e a equipe quer usar a mesma conta. [curious] O que a equipe pode reaproveitar da excursão: a conta ou o número de ônibus daquele dia? Pense e responda. [short pause] [pleased, lively voice] A conta. O número de ônibus dependia de quantas pessoas foram ao planetário. Reaproveitar uma solução é entender o que ela faz, trocar as entradas e conferir se ela ainda serve. Às vezes não serve inteira: se o museu recebe grupos de no máximo trinta, a conta precisa de outra parte. Com quinze, dezesseis ou dezessete anos, essa ideia sustenta projetos que continuam. [thoughtful] Que solução de um projeto da sua turma poderia servir em outro, com outras entradas? [short pause] [upbeat, encouraging voice] Agora experimente: leve uma regra de um projeto para outro.'),
            dict(p=2, titulo='O projeto é da equipe', fala='[engaging, energetic, conversational voice] No segundo ano do Ensino Médio, uma equipe me mostrou o plano de um projeto para organizar a troca de uniformes da escola. A minha vontade era reorganizar o plano inteiro. [confident, clear, unhurried voice] Pode dar a sua opinião, mas a decisão é da equipe. [engaging, energetic, conversational voice] Nessa idade, o adulto vira orientador. [curious] Se eu reescrevo a proposta da equipe, de quem passa a ser o projeto? Pense e responda. [short pause] [pleased, lively voice] Meu. A equipe vira só quem executa. O que ajuda é perguntar qual é o próximo passo, que teste a equipe vai fazer e quando quer mostrar de novo, e dar devolutivas sobre critérios, deixando a equipe escolher como responder a elas. E combinar um dia para rever, porque um projeto que continua precisa de retomada. Uma primeira entrega simples, compreendida e revista, já é evidência. [thoughtful] Que projeto das suas turmas de quinze a dezessete anos você poderia acompanhar sem tomar a direção? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como avaliar dois projetos, um mais bonito e outro que reaproveitou uma regra.'),
        ],
        sala='Com turmas de quinze a dezessete anos, atue como orientador: ajude a delimitar o problema e combine os momentos de revisão, sem tomar a direção. Avalie o que foi reaproveitado, o que mudou e como foi validado, e não só o acabamento. Dê devolutivas sobre critérios e deixe a equipe escolher como responder a elas. Uma primeira entrega simples, compreendida e revista, também é evidência.',
        caso=dict(
            situacao='Numa turma de terceiro ano do Ensino Médio, duas equipes entregam projetos. Um tem a tela inicial mais bonita; o outro mostra como reaproveitou uma regra de outro projeto da turma.',
            intervencoes=[
                ('Pedir às duas equipes a regra, uma mudança de entrada e as evidências do novo teste.', 'As decisões ficam comparáveis, mesmo com ferramentas diferentes.'),
                ('Classificar os projetos pelo acabamento da tela inicial.', 'O visual encobre a capacidade de transferir partes de uma solução.'),
                ('Usar só o número de linhas escritas.', 'Reaproveitar pode até diminuir o tamanho do programa.'),
            ],
            pergunta='Na apresentação, um estudante diz que testou a regra reaproveitada com os dados do projeto antigo. Que pergunta ajuda a avaliar o reaproveitamento?',
            certa='Com que entradas novas você testou a regra?',
            erradas=('Quantas linhas de código você escreveu?', 'Por que a sua tela inicial é tão simples?'),
            explicacao='Reaproveitar uma regra exige testá-la com as entradas do novo contexto; os dados antigos só repetem o teste que já passou.',
        ),
        pista='O que precisa mudar no teste quando a regra muda de projeto?',
        sem_tela='Reservem um encontro para propor e testar e outro para revisar. Registrem se cada pessoa reaproveitou, explicou e validou a regra, sozinha ou com apoio.',
    ),
]

# O tom de cada frase dos estudantes no lote de voz, quando não é o que a frase sugere
# (zappy_no_video.tom: pergunta é [curious]; "Ih," e "Ah, não" são [thoughtful]; o resto é [pleased, lively voice]).
# Vai para o evento da fala no cenas.json ("tom"): a objeção, o plano apressado e o relato que não é alegre.
TOM = {
    'Quem precisa mais é quem está com mais vontade!': '[confident, clear, unhurried voice]',
    'Funcionou no ano passado, então vai funcionar agora também.': '[confident, clear, unhurried voice]',
    'Ficamos com a que abre rápido, a outra é lenta demais.': '[confident, clear, unhurried voice]',
    'No fim tinha quatro, então nunca encheu!': '[confident, clear, unhurried voice]',
    'Está tão bem escrito que nem precisa revisar.': '[confident, clear, unhurried voice]',
    'Ele não parou, então nunca vai parar!': '[confident, clear, unhurried voice]',
    'Deixa que eu faço, eu sou mais rápido.': '[confident, clear, unhurried voice]',
    'Professor, fizeram figurinha zoando o cabelo da Bia.': '[thoughtful]',
    'Apaguei o post errado, pronto, ninguém mais vê.': '[confident, clear, unhurried voice]',
    'Não quero mais, eu nunca acerto isso.': '[thoughtful]',
    'Você escolhe os casos difíceis, e a gente testa a busca.': '[confident, clear, unhurried voice]',
    'Pode dar a sua opinião, mas a decisão é da equipe.': '[confident, clear, unhurried voice]',
    'Funcionou na semana comum, então está pronto para apresentar.': '[confident, clear, unhurried voice]',
}
