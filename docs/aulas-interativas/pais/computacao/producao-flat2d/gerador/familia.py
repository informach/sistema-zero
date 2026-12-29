# A camada da família de "Pensamento computacional em família" (fonte única, ver README.md desta pasta).
#
# Cada aula tem:
# - nome: o título da aula na formação;
# - clipes: os dois vídeos próprios da formação (p1 e p2), com título e fala (direções de voz da casa).
#   Aulas 1 a 15: p1 é a ideia em casa com a Debinha (crianças de 5 a 10 anos) e p2, com o Dedé (11 a 17).
#   Aulas 16 a 21: p1 apresenta a ideia da faixa e leva à experiência; p2 mostra como apoiar nessa idade.
# - familia: o texto "Em família" da segunda parte (aulas 1 a 15: um parágrafo por idade);
# - caso: a situação para discutir, com três intervenções (a primeira é a recomendada; o gerador embaralha),
#   a pergunta de aplicação, a resposta, duas alternativas e a explicação;
# - pista: a pista da pergunta de aplicação;
# - sem_tela: a proposta opcional sem tela.
# A cena de cada clipe (elenco, cenário, objetos, linhas do storyboard e último quadro) mora em cenas_*.py.

AULAS = [
    # ------------------------------------------------------------------ Aula 1
    dict(
        aula=1, nome='Uma cópia para o caminho',
        clipes=[
            dict(p=1, titulo='O coração não leva o desenho', fala='[warmly] Nesta parte de cada aula, eu falo como mãe. Aqui em casa somos eu, o Júlio, a Debinha, de oito anos, e o Dedé, de doze. Primeiro vem um vídeo com a Debinha, para quem acompanha uma criança de até dez anos, e depois um com o Dedé, para quem convive com alguém de onze anos ou mais. Veja o que serve para a sua casa, ou os dois. [engaging, energetic, conversational voice] Na véspera da viagem para a casa da avó, onde quase não tem sinal, a Debinha escolheu os desenhos para a estrada. [pleased, lively voice] Já tá salvo, mãe, eu pus o coração! [engaging, energetic, conversational voice] Em vez de explicar, eu propus um teste: deixar o tablet sem internet, aqui na sala, e tentar abrir. [curious] Sem internet, o desenho marcado com o coração vai abrir? Responda em voz alta. [short pause] [pleased, lively voice] Não abriu. O coração guardou só o caminho até o desenho; o episódio que ela tinha baixado abriu. E quem descobriu foi ela, testando, com tempo para mudar de ideia. [thoughtful] O que a criança que você acompanha acha que está guardado, e dá para testar antes de sair de casa? [short pause] [upbeat, encouraging voice] No próximo vídeo, a mesma ideia com o Dedé.'),
            dict(p=2, titulo='A versão de ontem', fala='[engaging, energetic, conversational voice] O Dedé está editando um vídeo para o aniversário de um amigo. Ele cortou uma cena comprida e já ia salvar por cima do arquivo de ontem. Com doze anos, o trabalho é dele, então eu não peguei o mouse nem dei a resposta. Perguntei só: e se o seu amigo pedir aquela cena de volta? [curious] Se ele salvar por cima, ainda consegue abrir a versão com a cena cortada? Pense e responda. [short pause] [pleased, lively voice] No computador dele, não: o arquivo de ontem vira o de hoje. Aí ele mesmo decidiu salvar o vídeo novo com outro nome e guardar o de ontem. O nome dos arquivos foi escolha dele; eu só perguntei como ele acharia a versão certa daqui a uma semana. Com treze, quinze ou dezessete anos, a conversa é a mesma: você pergunta, e quem decide é quem faz. [thoughtful] Em que trabalho do adolescente da sua casa uma versão antiga faria falta? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma adolescente leva a apresentação da escola só num link.'),
        ],
        familia=('Com crianças de 5 a 10 anos, troque a explicação por um teste. Peça uma aposta antes: o que vai abrir sem internet? Desliguem a rede em casa, tentem abrir e deixem que a criança mude de ideia com o que viu. O coração ou a estrela de um aplicativo costumam guardar só o caminho; baixar guarda o conteúdo no aparelho.',
                 'Com quem tem de 11 a 17 anos, o trabalho é da pessoa. Em vez de salvar por ela, pergunte como ela acharia a versão de ontem se precisasse. Deixe que ela escolha os nomes e onde guardar. A sua parte é perguntar antes de agir e conferir junto, se ela quiser.'),
        caso=dict(
            situacao='A adolescente de catorze anos apresenta um trabalho amanhã. A apresentação está só num link, e a internet da escola costuma falhar.',
            intervencoes=[
                ('Perguntar como ela vai abrir se a rede falhar e combinar um teste em casa, com o wi-fi desligado.', 'Ela vê que o link não abre sem rede e decide levar uma cópia baixada.'),
                ('Baixar você mesmo a apresentação no pen drive dela.', 'A apresentação vai abrir, mas ela não aprendeu a conferir uma cópia.'),
                ('Dizer que o link basta, porque a escola tem internet.', 'Se a rede falhar, ela fica sem a apresentação na hora de falar.'),
            ],
            pergunta='Na véspera, ela muda três slides e quer apagar a versão antiga. Um colega pode pedir um slide que saiu. O que propor?',
            certa='Salvar a nova com outro nome e manter a antiga.',
            erradas=('Salvar por cima e refazer o slide se o colega pedir.', 'Mandar ao colega o link da versão nova.'),
            explicacao='Uma versão com outro nome preserva as duas para comparar e recuperar.',
        ),
        pista='Se o colega pedir o slide antigo amanhã, de onde ele sairia?',
        sem_tela='Façam dois cartões: num, desenhem a figurinha inteira; no outro, escrevam só em que gaveta ela está. Fechem a gaveta: qual cartão ainda mostra a figurinha? Com os maiores, escrevam três versões de um bilhete, com nome e data, e peçam a alguém que ache a do meio.',
    ),
    # ------------------------------------------------------------------ Aula 2
    dict(
        aula=2, nome='O combinado da vez',
        clipes=[
            dict(p=1, titulo='A ficha na geladeira', fala='[engaging, energetic, conversational voice] Aqui em casa, a Debinha e o Dedé viviam disputando o tablet no fim da tarde. Pedir que fossem justos não resolvia: cada um entendia justo de um jeito. [confident, clear, unhurried voice] Mas eu pedi primeiro! [engaging, energetic, conversational voice] Então eu propus uma regra que dá para conferir: quem quer o tablet escreve o nome numa ficha e prende na geladeira, e a vez segue a ordem das fichas. [curious] Com as fichas à vista, quem decide de quem é a vez? Responda em voz alta. [short pause] [pleased, lively voice] As fichas. E a Debinha passou a conferir sozinha, sem precisar de mim como juiz. A regra também diz o que acontece com quem espera: a ficha continua lá, na fila. [thoughtful] Que briga da sua casa poderia virar uma regra que a própria criança confere? [short pause] [upbeat, encouraging voice] No próximo vídeo, a mesma ideia com quem já tem onze anos ou mais.'),
            dict(p=2, titulo='Confirmar antes de conferir', fala='[engaging, energetic, conversational voice] O Dedé marcou uma partida online com os amigos. A sala do jogo cabe seis pessoas, e ele confirmou cada convite que chegou no grupo, sem olhar quantos já tinham entrado. No fim, eram nove confirmados. [curious] Com seis lugares e nove confirmados, quantos amigos ficam de fora? Diga o número. [short pause] [pleased, lively voice] Três. E ele não errou a conta: errou a ordem. Confirmou antes de conferir a sala. Eu não resolvi por ele nem mandei mensagem no grupo. Perguntei em que momento ele olharia a lotação, e ele mesmo escreveu a ordem: conferir os lugares, confirmar e avisar quem fica para a próxima. [thoughtful] Em que combinado do adolescente da sua casa a ordem das etapas muda o resultado? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um menino quer decidir a fila do pula-pula pelo amigo mais legal.'),
        ],
        familia=('Com crianças de 5 a 10 anos, troque o "seja justo" por uma regra que dá para ver: fichas na geladeira, chinelos em fila, palitos com nomes. Quem ainda não escreve pode usar um desenho na ficha. Combine também o que acontece com quem espera, para a regra servir a todos.',
                 'Com quem tem de 11 a 17 anos, deixe que a própria pessoa escreva as etapas do combinado. Pergunte em que momento ela confere o limite antes de prometer. Se a ordem falhar, ela mesma conserta e avisa quem ficou de fora.'),
        caso=dict(
            situacao='Na festa de aniversário, o menino de seis anos cuida do pula-pula e quer escolher quem entra pelo amigo mais legal.',
            intervencoes=[
                ('Propor uma fila que todos vejam, como os chinelos na entrada.', 'As crianças conferem a vez pela fila, sem depender do gosto de ninguém.'),
                ('Escolher você quem entra a cada rodada.', 'A disputa para, mas a regra fica na sua cabeça, e ninguém consegue conferir.'),
                ('Deixar que a criança mais velha da festa decida.', 'O critério muda de dono e continua sem uma regra que se veja.'),
            ],
            pergunta='Cabem quatro crianças no pula-pula. Que passo vem antes de dizer pode entrar?',
            certa='Contar quantas já estão lá dentro.',
            erradas=('Chamar pelo nome a próxima criança da fila.', 'Tirar quem entrou por último.'),
            explicacao='Antes de prometer a vaga, confere-se o estado de agora.',
        ),
        pista='Imagine que uma criança saiu e outra entrou enquanto você olhava a fila.',
        sem_tela='Façam uma fila de chinelos ou de fichas para uma brincadeira e testem com um pedido a mais do que as vagas. O que acontece com quem não entra? Com os maiores, peçam que escrevam as etapas de um combinado e troquem duas de lugar para ver o que muda.',
    ),
    # ------------------------------------------------------------------ Aula 3
    dict(
        aula=3, nome='Quando a caixa fica vazia',
        clipes=[
            dict(p=1, titulo='Até o último adesivo', fala='[engaging, energetic, conversational voice] A Debinha montou uma lojinha de adesivos para os amigos do prédio, com uma regra só. [confident, clear, unhurried voice] Dou um para cada um que pedir! [engaging, energetic, conversational voice] Eu não disse que faltava uma parte. Propus um ensaio com tampinhas no lugar dos adesivos, começando com poucas. [curious] Com uma tampinha e dois amigos pedindo, o que a regra dela faz com o segundo? Responda em voz alta. [short pause] [pleased, lively voice] Não diz nada. O primeiro leva, e para o segundo a regra não tem resposta. Ela mesma completou: quando acabar, quem chegar espera a próxima vez. O erro de uma regra costuma morar no limite, e é lá que vale testar: com uma, e com nenhuma. [thoughtful] Em que brincadeira da criança que você acompanha daria para testar o que acontece quando acaba? [short pause] [upbeat, encouraging voice] No próximo vídeo, o limite numa regra do Dedé.'),
            dict(p=2, titulo='A ponte do jogo', fala='[engaging, energetic, conversational voice] O Dedé está criando um jogo. A ponte do jogo aguenta no máximo três personagens; com mais, ela cai. Ele testou com dez personagens, viu a ponte cair e achou que estava tudo certo. [curious] Esse teste mostra se a ponte aguenta três? Pense e responda. [short pause] [pleased, lively voice] Não mostra. Com dez, quase qualquer regra derruba a ponte. Em vez de apontar o erro, eu perguntei que número fica bem na beirada. Ele testou com três e com quatro, e foi com três que a ponte caiu antes da hora. Com doze ou com dezessete anos, a ajuda é a mesma: perguntar onde a resposta muda e deixar o teste com quem fez. [thoughtful] Que regra de um jogo ou de um combinado do adolescente da sua casa você testaria bem na beirada? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como ajudar um adolescente que reaproveitou a regra da carona do ano passado.'),
        ],
        familia=('Com crianças de 5 a 10 anos, ensaie a regra com objetos de verdade, como tampinhas, e comece com poucos. Pergunte o que acontece com um e com nenhum. Se a regra não tiver resposta para quando acaba, deixe que a criança complete.',
                 'Com quem tem de 11 a 17 anos, quando uma regra parece pronta, pergunte que número fica bem no limite. Testar só com números grandes esconde o erro. Deixe o teste com a pessoa e pergunte o que ela observou.'),
        caso=dict(
            situacao='O adolescente de quinze anos organiza a carona para o jogo do time com a regra do ano passado. Naquela época, o carro levava cinco; o deste ano leva quatro.',
            intervencoes=[
                ('Perguntar o que mudou desde o ano passado e propor um teste com cinco inscritos.', 'Ele vê que a regra aceita a quinta pessoa e troca o número da capacidade.'),
                ('Refazer a lista da carona você mesmo.', 'A lista fica certa, mas a regra antiga continua lá para o próximo jogo.'),
                ('Dizer que a regra está errada, sem mostrar onde.', 'Ele fica sem saber qual parte mudar e desiste de testar.'),
            ],
            pergunta='Que quantidade de inscritos testa melhor a regra nova da carona?',
            certa='Quatro e cinco.',
            erradas=('Dois e três.', 'A lista inteira do ano passado, com todos os nomes.'),
            explicacao='O caso de fronteira fica no limite do carro e logo depois dele.',
        ),
        pista='Em que quantidade a resposta da regra muda de cabe para não cabe?',
        sem_tela='Com tampinhas, ensaiem a regra de dar uma para cada um, começando com duas, uma e nenhuma. O que acontece com quem chega depois? Com os maiores, mudem a quantidade inicial e procurem o número em que a resposta muda.',
    ),
    # ------------------------------------------------------------------ Aula 4
    dict(
        aula=4, nome='Contar sem duplicar',
        clipes=[
            dict(p=1, titulo='Vinte figurinhas?', fala='[engaging, energetic, conversational voice] A Debinha está completando um álbum de figurinhas e contou a pilha dela. [pleased, lively voice] Tenho vinte figurinhas, mãe! [engaging, energetic, conversational voice] Só que algumas eram repetidas. Eu não recontei por ela: perguntei como saber se duas figurinhas são a mesma. Ela virou as figurinhas e achou o número atrás de cada uma. [curious] Duas figurinhas com o mesmo número atrás são duas figurinhas diferentes para o álbum? Responda em voz alta. [short pause] [pleased, lively voice] São a mesma. Ela separou as repetidas e contou os números diferentes: dezesseis. Contar a pilha conta também a repetição; contar os números conta o que é diferente. [thoughtful] Que coleção ou lista da criança que você acompanha daria para contar por um número ou por uma marca? [short pause] [upbeat, encouraging voice] No próximo vídeo, uma lista do Dedé.'),
            dict(p=2, titulo='A linha que mudou de lugar', fala='[engaging, energetic, conversational voice] O Dedé cuida da planilha dos uniformes do time de futsal: número da camisa, tamanho e cor do meião. O amigo da camisa dez pediu para trocar o tamanho. O Dedé ordenou a planilha por tamanho e mudou a quinta linha, como tinha anotado antes. [curious] Depois de ordenar, a quinta linha ainda é a do amigo da camisa dez? Pense e responda. [short pause] [pleased, lively voice] Não é mais. Ordenar muda a posição das linhas; o que identifica cada um é o número da camisa. Eu não peguei o teclado. Perguntei como ele sabia que era a linha certa, e ele mesmo procurou a camisa dez e mudou só o tamanho. [thoughtful] Que lista do adolescente da sua casa poderia ganhar um código, para não trocar uma pessoa pela outra? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um menino conta os votos de uma enquete da família.'),
        ],
        familia=('Com crianças de 5 a 10 anos, conte junto uma coleção que tenha marcas, como figurinhas numeradas. Pergunte como saber se duas peças são a mesma, em vez de recontar pela criança. Contar números diferentes evita contar a mesma coisa duas vezes.',
                 'Com quem tem de 11 a 17 anos, numa lista ou planilha, pergunte o que identifica cada linha antes de mudar alguma coisa. A posição muda quando a lista é ordenada; um código, como o número da camisa, não muda. Deixe o teclado com a pessoa.'),
        caso=dict(
            situacao='O menino de dez anos conta, em papeizinhos, os votos da família para o nome do cachorro. O primo votou duas vezes, em papéis diferentes.',
            intervencoes=[
                ('Perguntar como saber se é a mesma pessoa e combinar uma marca por votante.', 'Ele percebe o voto repetido pela marca e conta cada votante uma vez.'),
                ('Contar você os papéis e anunciar o resultado.', 'O resultado sai rápido, mas ele não descobre por que o primo contou duas vezes.'),
                ('Dividir o total de papéis por dois.', 'Só daria certo se todo mundo tivesse votado duas vezes.'),
            ],
            pergunta='Dois papéis têm o mesmo nome de cachorro e marcas de votante diferentes, 7 e 8. Quantos votos eles valem?',
            certa='Dois, um por marca.',
            erradas=('Um, porque o nome escolhido nos dois papéis é o mesmo.', 'Nenhum, até todos votarem de novo.'),
            explicacao='A marca identifica quem votou. O nome escolhido pode se repetir entre pessoas diferentes.',
        ),
        pista='O que separa um voto repetido de dois votos iguais de pessoas diferentes?',
        sem_tela='Desenhem cartões com um número atrás, repitam um deles e embaralhem. Quantos números diferentes há? Com os maiores, ordenem os cartões de outro jeito e corrijam um deles pelo número, não pela posição.',
    ),
    # ------------------------------------------------------------------ Aula 5
    dict(
        aula=5, nome='Escolher pelo que funciona',
        clipes=[
            dict(p=1, titulo='O par de meias', fala='[engaging, energetic, conversational voice] A Debinha estava juntando as meias que saíram do varal. Para cada meia, ela procurava o par na pilha inteira, uma por uma. Com poucas meias, ainda ia; com a cesta cheia, ela desistia. Eu sugeri outro jeito, sem fazer por ela: primeiro separar as meias por cor e, depois, procurar o par só no montinho da mesma cor. [curious] Com os montinhos, ela vai olhar mais meias ou menos meias para achar cada par? Responda em voz alta. [short pause] [pleased, lively voice] Menos. Os dois jeitos chegam aos mesmos pares, mas um dá muito menos trabalho, e a diferença cresce quando a pilha cresce. Quem comparou foi ela, contando quantas meias olhava em cada jeito. [thoughtful] Que tarefa da criança que você acompanha fica cansativa quando a pilha cresce? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé escolhendo um aplicativo.'),
            dict(p=2, titulo='Rápido para abrir, lento para refazer', fala='[engaging, energetic, conversational voice] O Dedé precisava de um aplicativo para montar o vídeo da feira de ciências e testou dois. Um abre na hora; o outro demora, mas guarda o trabalho a cada mudança. [confident, clear, unhurried voice] Fico com o que abre rápido, o outro é muito lento. [engaging, energetic, conversational voice] Eu perguntei o que precisava funcionar até a entrega, e ele propôs um teste com um vídeo de dez segundos: editar um pouco, fechar no meio e abrir de novo. [curious] Se o rápido não guardar nada até o fim, o que sobra depois de fechar? Pense e responda. [short pause] [pleased, lively voice] Nada. Abrir rápido diz pouco quando o medo é perder o trabalho. Escolher bem é medir a tarefa inteira, com um teste pequeno, que dá para jogar fora. [thoughtful] Que escolha de aplicativo do adolescente da sua casa merecia um teste pequeno antes? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como ajudar uma menina a escolher onde guardar as fotos do passeio.'),
        ],
        familia=('Com crianças de 5 a 10 anos, quando uma tarefa cansa, proponha comparar dois jeitos e contar o trabalho de cada um, como quantas meias ela olhou. Quem compara é a criança. Um jeito organizado costuma pesar menos quando a pilha cresce.',
                 'Com quem tem de 11 a 17 anos, antes de escolher uma ferramenta, pergunte o que precisa funcionar até o fim do trabalho. Proponha um teste pequeno, com algo que pode ser descartado, e deixe a escolha com a pessoa.'),
        caso=dict(
            situacao='A menina de nove anos vai guardar as fotos do passeio da escola e quer o aplicativo que tem os filtros mais bonitos. O que ela mais quer é não perder as fotos.',
            intervencoes=[
                ('Perguntar o que precisa funcionar e testar os dois aplicativos com duas fotos de ensaio.', 'Ela vê qual aplicativo ainda mostra as fotos depois de fechar e abrir de novo.'),
                ('Escolher pelos filtros, que é o que ela quer agora.', 'Os filtros agradam, mas ninguém conferiu se as fotos ficam guardadas.'),
                ('Testar direto com as fotos do passeio.', 'O teste arrisca justamente as fotos que ela quer guardar.'),
            ],
            pergunta='Sem instalar nada, como comparar dois jeitos de organizar oito cartas?',
            certa='Contar as ações de cada jeito na mesma tarefa.',
            erradas=('Cronometrar só a preparação das caixas.', 'Contar as cartas.'),
            explicacao='A mesma entrada permite comparar o esforço das duas rotinas.',
        ),
        pista='O que precisa ficar igual nas duas tentativas para a comparação valer?',
        sem_tela='Embaralhem oito cartas e procurem um par de dois jeitos: olhando todas ou separando antes por cor. Contem quantas cartas olharam em cada jeito. Com os maiores, guardem um desenho de ensaio em duas pastas de papel e vejam em qual outra pessoa encontra e continua.',
    ),
    # ------------------------------------------------------------------ Aula 6
    dict(
        aula=6, nome='Onde o pedido parou?',
        clipes=[
            dict(p=1, titulo='A chamada com a avó', fala='[engaging, energetic, conversational voice] A Debinha estava numa chamada de vídeo com a avó quando a imagem congelou. [curious] A vovó desligou na minha cara? [engaging, energetic, conversational voice] Eu contei o caminho como uma história: a voz dela sai do tablet, passa pelo roteador aqui de casa, viaja pela internet e chega ao celular da avó. E a resposta faz o caminho de volta. Depois, a gente testou um pedaço de cada vez, abrindo um desenho no tablet. [curious] Se o desenho abre no tablet, o problema está na internet de casa? Responda em voz alta. [short pause] [pleased, lively voice] Provavelmente não. O trecho de casa está funcionando; o problema deve estar mais adiante, talvez no sinal da avó. Uma resposta que não chega deixa mais de uma explicação, e testar um trecho por vez ajuda a achar qual. [thoughtful] Que travou da criança que você acompanha daria para contar como um caminho de ida e volta? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e um jogo fora do ar.'),
            dict(p=2, titulo='Quando o servidor cai', fala='[engaging, energetic, conversational voice] Num sábado, o jogo online do Dedé parou de conectar no meio da partida. Ele concluiu que o videogame estava velho e já pesquisava um novo. Antes de qualquer compra, eu pedi que ele testasse: o videogame abre outros jogos? Os amigos conseguem jogar? Ele mesmo descobriu que o jogo estava fora do ar para todo mundo. [curious] Se o servidor do jogo caiu para todos, trocar de videogame resolve? Pense e responda. [short pause] [pleased, lively voice] Não resolve. Os dois aparelhos dependem do mesmo serviço, e trocar de aparelho só ajuda quando o problema está no aparelho. Com doze ou com dezesseis anos, a sua parte é fazer a pergunta que separa os trechos e deixar o teste com quem joga. [thoughtful] Que compra ou troca na sua casa foi pensada para um problema que estava em outro trecho do caminho? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando a tela congela depois de uma inscrição.'),
        ],
        familia=('Com crianças de 5 a 10 anos, conte o caminho de um pedido como uma história de ida e volta: o aparelho, o roteador de casa, a internet e quem está do outro lado. Depois testem um trecho de cada vez, como abrir outro desenho. Uma resposta que não chega pode ter mais de uma explicação.',
                 'Com quem tem de 11 a 17 anos, antes de trocar um aparelho ou de culpar alguém, pergunte que teste separa os trechos: outro aplicativo abre? Outras pessoas conseguem usar? Quando o serviço caiu para todos, trocar de aparelho não resolve.'),
        caso=dict(
            situacao='O menino de onze anos enviou a inscrição de um campeonato de xadrez online, e a tela congelou. Ele quer clicar em Enviar várias vezes.',
            intervencoes=[
                ('Anotar a inscrição como pendente e conferir depois se ela chegou.', 'A consulta mostra uma inscrição só, e ninguém se inscreve em dobro.'),
                ('Clicar até aparecer uma resposta.', 'Várias inscrições podem chegar juntas quando a conexão voltar.'),
                ('Dizer que, se a tela travou, a inscrição foi cancelada.', 'O pedido pode ter chegado antes de a resposta se perder.'),
            ],
            pergunta='A luz do roteador está acesa. Isso garante que a inscrição foi registrada?',
            certa='Não. Só a confirmação do campeonato garante.',
            erradas=('Sim. A luz mostra que o pedido chegou ao campeonato.', 'Sim, se outro aparelho da casa estiver ligado.'),
            explicacao='A luz mostra só o trecho de casa. O registro fica do outro lado do caminho.',
        ),
        pista='Até onde vai o trecho que a luz do roteador consegue mostrar?',
        sem_tela='Passem um bilhete por três pessoas, ida e volta. Interrompam o bilhete na volta e perguntem o que cada pessoa sabe. Com os maiores, desenhem o caminho de um pedido e marquem que teste mostraria cada trecho.',
    ),
    # ------------------------------------------------------------------ Aula 7
    dict(
        aula=7, nome='Um pedido de código',
        clipes=[
            dict(p=1, titulo='Um perfil para jogar', fala='[engaging, energetic, conversational voice] A Debinha ganhou um jogo novo no tablet, e a primeira tela pedia nome completo, escola, idade e uma foto. [curious] Posso pôr a minha foto no perfil? [engaging, energetic, conversational voice] Eu sentei do lado dela e perguntei, campo por campo: para que o jogo precisa disso? [curious] Para jogar, o jogo precisa saber em que escola a Debinha estuda? Responda em voz alta. [short pause] [pleased, lively voice] Não precisa. Ela inventou um apelido, escolheu um desenho no lugar da foto e deixou a escola em branco. Cada dado precisa de um para quê; o que não tem para quê, não vai. E aqui em casa ficou combinado: antes de digitar qualquer informação, ela chama um adulto. [thoughtful] Que dado a criança que você acompanha já digitou num jogo ou aplicativo sem saber para quê? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e uma oferta com pressa.'),
            dict(p=2, titulo='Uma oferta com pressa', fala='[engaging, energetic, conversational voice] No chat de um jogo, o Dedé recebeu uma oferta: moedas em dobro para quem entrasse com a própria conta num link, só nos próximos cinco minutos. Ele me mostrou antes de clicar, e a primeira coisa que eu fiz foi agradecer por ele ter mostrado. [curious] Se a oferta fosse verdadeira, ela precisaria de tanta pressa e da senha dele num link? Pense e responda. [short pause] [pleased, lively voice] Não precisaria. A pressa é parte do golpe: quem pede quer a decisão antes da conferência. A gente conferiu pelo canal que já conhecia, a página oficial do jogo, e não havia oferta nenhuma. Com doze ou com dezessete anos, o que protege é combinar antes uma frase para parar e um canal para conferir, e receber bem quem vem contar. [thoughtful] Que frase de parar você combinaria com o adolescente da sua casa? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um perfil com a foto de um amigo pede um código.'),
        ],
        familia=('Com crianças de 5 a 10 anos, sente junto na hora de criar um perfil e pergunte, campo por campo, para que aquele dado serve. Um apelido e um desenho no lugar da foto costumam bastar. Combine que, antes de digitar qualquer informação, a criança chama um adulto.',
                 'Com quem tem de 11 a 17 anos, agradeça quando a pessoa vier mostrar uma mensagem estranha, antes de discutir as pistas. Combinem uma frase para parar a conversa e um canal conhecido para conferir. Se um código ou uma senha já foi enviado, usem a recuperação oficial da conta e revejam os aparelhos conectados a ela.'),
        caso=dict(
            situacao='O menino de dez anos recebe, de um perfil com a foto do melhor amigo, o pedido do código que acabou de chegar por mensagem, para liberar um jogo.',
            intervencoes=[
                ('Parar a conversa e conferir com o amigo por um canal que vocês já conhecem.', 'O código fica protegido, e a conferência acontece fora da conversa suspeita.'),
                ('Mandar só a primeira metade do código.', 'Quem pediu já recebe parte de um segredo de acesso.'),
                ('Perguntar ao perfil se ele é mesmo o amigo.', 'Quem fez o pedido controla a resposta.'),
            ],
            pergunta='Para uma lista de turnos de uma brincadeira, que dados bastam?',
            certa='Um apelido e o horário.',
            erradas=('O nome completo e a escola de cada criança.', 'Uma foto do documento de cada participante.'),
            explicacao='A lista só precisa distinguir as pessoas e os horários.',
        ),
        pista='Para que serve cada dado nessa lista?',
        sem_tela='Encenem um pedido com cartões em branco, sem nenhum dado de verdade. Combinem uma frase para parar a conversa e chamar um adulto de confiança. Com os maiores, listem os campos de um cadastro inventado e risquem os que não têm para quê.',
    ),
    # ------------------------------------------------------------------ Aula 8
    dict(
        aula=8, nome='O pico que ninguém viu',
        clipes=[
            dict(p=1, titulo='A lojinha cheia', fala='[engaging, energetic, conversational voice] A Debinha brinca de lojinha com as bonecas: elas entram e saem, e a loja tem só quatro banquinhos. Quando a brincadeira acabou, havia duas bonecas na loja, e ela achou que os banquinhos sempre tinham sobrado. Eu propus refazer a brincadeira com um risquinho para cada boneca que entra e um apagadinho para cada uma que sai, na ordem. [curious] Se entram três bonecas e depois mais três antes de alguém sair, quantas ficam na loja ao mesmo tempo? Diga o número. [short pause] [pleased, lively voice] Seis, para quatro banquinhos. O fim da brincadeira escondia o momento mais cheio. Para saber o pico, é preciso olhar a cada mudança, não só no final. [thoughtful] Que conta da criança que você acompanha só olha o fim do dia? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e a fila do banheiro.'),
            dict(p=2, titulo='A fila do banheiro', fala='[engaging, energetic, conversational voice] Aqui em casa tem um banheiro só, e cada um leva uns dez minutos de manhã. O Dedé queria acordar mais tarde. [confident, clear, unhurried voice] Acordo às sete e dez, dá tempo de sobra. [engaging, energetic, conversational voice] Em vez de dizer não, eu pedi que ele montasse a fila com os horários de todo mundo. [curious] Se os quatro chegarem ao banheiro às sete, quanto tempo espera o último? Diga o número. [short pause] [pleased, lively voice] Trinta minutos. O tempo de banheiro é o mesmo de sempre; o que muda a espera é quando cada um chega. O Dedé testou duas hipóteses, todos às sete e cada um num horário, e propôs o dele com os números na mão. [thoughtful] Que fila da sua casa mudaria se as pessoas chegassem em horários diferentes? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma menina anota a quadra só no fim do recreio.'),
        ],
        familia=('Com crianças de 5 a 10 anos, brinquem de anotar a cada mudança: um risquinho para cada pessoa que entra e um apagadinho para cada uma que sai, na ordem. Depois pergunte em que momento havia mais gente. O fim da brincadeira pode esconder o momento mais cheio.',
                 'Com quem tem de 11 a 17 anos, quando houver uma fila ou um horário em disputa, peça que a própria pessoa monte o modelo, com uma hipótese de chegada escrita. Testem duas hipóteses e deixem que ela negocie com os números na mão.'),
        caso=dict(
            situacao='Na escola, até oito crianças podem ficar na quadra no recreio. A menina de dez anos anotou só quantas estavam lá no fim e diz que nunca passou de oito.',
            intervencoes=[
                ('Reconstruir com ela quem entrou e quem saiu, na ordem.', 'A lista mostra mais de oito crianças juntas antes de algumas saírem.'),
                ('Aceitar a anotação do fim do recreio.', 'O número final esconde o momento mais cheio.'),
                ('Somar todas as entradas do recreio.', 'Crianças que entraram em horários diferentes viram uma multidão que talvez nunca existiu.'),
            ],
            pergunta='Chegam seis crianças de uma vez, e cabem quatro por rodada. Quantas ainda esperam depois da primeira?',
            certa='Duas.',
            erradas=('Quatro.', 'Nenhuma, porque a rodada atende quem chegou.'),
            explicacao='Quatro saem da fila na primeira rodada, e duas passam para a próxima.',
        ),
        pista='Mova uma peça para cada criança atendida e veja o que sobrou.',
        sem_tela='Com seis objetos, brinquem de atender quatro por rodada: primeiro chegam três e três, depois os seis de uma vez. Comparem quem espera. Com os maiores, anotem a fila de uma manhã de verdade e testem outra hipótese de horário.',
    ),
    # ------------------------------------------------------------------ Aula 9
    dict(
        aula=9, nome='Antes de repassar',
        clipes=[
            dict(p=1, titulo='Amanhã não tem aula?', fala='[engaging, energetic, conversational voice] Chegou um áudio no grupo da turma da Debinha dizendo que amanhã não tem aula, por causa da chuva. Ela ouviu junto. [pleased, lively voice] Oba, amanhã não tem aula! [engaging, energetic, conversational voice] Eu perguntei quem tinha mandado o áudio e quem decide se tem aula. [curious] Quem pode confirmar se amanhã tem aula? Responda em voz alta. [short pause] [pleased, lively voice] A escola. A gente procurou o aviso da escola, e ainda não havia nada. Então, por enquanto, o áudio é só uma notícia que precisa de confirmação. Com cinco, oito ou dez anos, as perguntas são as mesmas: quem disse, e quem pode confirmar? [thoughtful] Que notícia a criança que você acompanha já repetiu sem saber quem disse? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e um resumo feito por inteligência artificial.'),
            dict(p=2, titulo='Um resumo muito bem escrito', fala='[engaging, energetic, conversational voice] O Dedé pediu a um assistente de inteligência artificial o resumo do livro que a turma está lendo. O texto saiu claro e bem escrito, só que dizia que a história se passa no inverno, e no livro é no verão. Eu não proibi a ferramenta. Pedi que ele escolhesse uma frase do resumo para conferir no livro. [curious] Um texto bem escrito garante que a informação está certa? Pense e responda. [short pause] [pleased, lively voice] Não garante. Um assistente desses escreve o texto mais provável, e escrever bem não é acertar o dado. O resumo pode ajudar a começar, mas o dado se confere na fonte, e quem lê o trabalho merece saber que teve ajuda e quem conferiu. [thoughtful] Que parte de um trabalho do adolescente da sua casa você pediria para ele conferir na fonte? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um resumo automático e a escola dão datas diferentes.'),
        ],
        familia=('Com crianças de 5 a 10 anos, diante de uma notícia, pergunte quem disse e quem pode confirmar. Procurem juntos a fonte que decide, como o aviso da escola. Enquanto nada confirma, a notícia é só uma notícia a conferir.',
                 'Com quem tem de 11 a 17 anos, não proíba a ferramenta de inteligência artificial: peça que a pessoa escolha uma frase para conferir na fonte. Mostre que você também muda de ideia quando encontra uma fonte melhor. Combine que o trabalho diga quando houve ajuda de uma ferramenta.'),
        caso=dict(
            situacao='A menina de onze anos usou um resumo automático do aviso do passeio, que diz sexta. O aviso atualizado da escola diz quinta.',
            intervencoes=[
                ('Perguntar onde está a data mais recente de quem organizou o passeio.', 'Ela acha a correção da escola e ajusta o resumo antes de usar.'),
                ('Votar em família na data mais provável.', 'A votação mostra opiniões, sem conferir a mudança.'),
                ('Confiar no resumo, porque está bem escrito.', 'O resumo pode repetir uma data antiga com muita clareza.'),
            ],
            pergunta='E se a escola ainda não tivesse confirmado data nenhuma?',
            certa='Dizer que falta confirmar e esperar a escola.',
            erradas=('Avisar a turma que o passeio foi cancelado.', 'Repassar a data mais provável como se fosse certa.'),
            explicacao='Sem confirmação, a dúvida continua aberta e é dita como dúvida.',
        ),
        pista='Que frase dá para dizer agora sem afirmar o que ninguém confirmou?',
        sem_tela='Façam dois convites de mentira com datas de emissão diferentes e peçam que a criança aponte qual vale e por quê. Com os maiores, escolham uma frase de um resumo e procurem onde ela pode ser conferida.',
    ),
    # ------------------------------------------------------------------ Aula 10
    dict(
        aula=10, nome='Parar e investigar',
        clipes=[
            dict(p=1, titulo='Travou ou está carregando?', fala='[engaging, energetic, conversational voice] O jogo da Debinha ficou um tempão na tela de carregando. [thoughtful] Ah, não, travou para sempre! [engaging, energetic, conversational voice] Eu não disse que ia abrir, porque eu também não sabia. Propus um combinado: contar juntas até cem e, se não abrir, fazer outra coisa e tentar mais tarde. [curious] Se a barrinha ficou parada um tempo, isso prova que o jogo nunca vai abrir? Responda em voz alta. [short pause] [pleased, lively voice] Não prova. Pode estar só demorando. Os aparelhos também usam um limite de tempo para desistir, mas parar no limite é uma escolha, não uma prova de que travou. E, nesse dia, o jogo abriu quando ela chegou no oitenta e dois. [thoughtful] Que espera da criança que você acompanha poderia ganhar um combinado de limite? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e uma regra que escreve uma lista.'),
            dict(p=2, titulo='Uma regra que escreve a lista', fala='[engaging, energetic, conversational voice] O Dedé montou um gerador de desafios para os amigos: cada vez que alguém aperta o botão, uma regra sorteia desafios e escreve a lista da semana. Antes, ele escrevia a lista na mão, num papel. [curious] O papel com a lista pronta consegue criar um desafio novo amanhã? Pense e responda. [short pause] [pleased, lively voice] Não consegue. O papel é só a lista; a regra é que produz listas novas. Só que a regra também erra: numa das listas, o mesmo desafio saiu três vezes. Eu não consertei. Perguntei como ele conferiria uma lista antes de mandar, e ele criou um teste para pegar repetição. [thoughtful] Que tarefa repetida da sua casa poderia virar uma regra, e quem conferiria o que ela produz? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um adolescente acha que o programa dele travou.'),
        ],
        familia=('Com crianças de 5 a 10 anos, quando algo demora, combine um limite de espera, como contar até cem, e o que fazer depois. Diga que parar no limite é um combinado, não uma prova de que quebrou. Uma espera um pouco maior ajuda a separar o que travou do que só demorou.',
                 'Com quem tem de 11 a 17 anos, quando a pessoa cria uma regra que produz listas, senhas ou desafios, pergunte como ela confere o que a regra produziu antes de usar. Uma lista pronta é diferente da regra que a produz, e as duas merecem teste.'),
        caso=dict(
            situacao='O adolescente de catorze anos diz que o programa da aula travou porque não terminou em cinco segundos, e quer apagar tudo.',
            intervencoes=[
                ('Perguntar quanto ele esperava e propor um teste com uma entrada menor.', 'Com a entrada menor, o programa termina, e ele passa a investigar o tempo pelo tamanho da entrada.'),
                ('Apagar e recomeçar do zero.', 'O trabalho se perde sem que ninguém saiba se havia erro.'),
                ('Deixar rodando a noite toda para ver.', 'A espera sem critério não separa demora de travamento.'),
            ],
            pergunta='Que diferença há entre um cartão com 41 escrito e uma regra que emite o próximo número?',
            certa='Só a regra produz a próxima senha.',
            erradas=('Ler o cartão várias vezes também cria senhas diferentes.', 'Os dois repetem 41.'),
            explicacao='Uma saída pronta é diferente da instrução que a produz.',
        ),
        pista='Qual dos dois consegue produzir algo diferente na próxima vez?',
        sem_tela='Escrevam uma regra de avançar um número, como a senha de uma lojinha. Uma pessoa começa em 40 e outra aplica a regra três vezes. Com os maiores, criem uma regra que sorteia tarefas e confiram juntos a primeira lista que ela produz.',
    ),
    # ------------------------------------------------------------------ Aula 11
    dict(
        aula=11, nome='Um caminho seguro',
        clipes=[
            dict(p=1, titulo='O robô de mentira', fala='[engaging, energetic, conversational voice] A Debinha quis brincar de robô, e o robô foi o Júlio. Ela dava os comandos: três passos para a frente, vira à direita, dois passos. Robô só faz o que mandaram, então o Júlio parou bem diante de uma cadeira que estava no caminho. [curious] Com a cadeira no caminho, a mesma lista de comandos leva o robô até a cozinha? Responda em voz alta. [short pause] [pleased, lively voice] Não leva. Aí ela desenhou a sala em quadradinhos no papel e testou os passos com o dedo antes de mandar de novo. A ordem dos passos decide por onde o robô passa, e testar no papel evita a trombada. [thoughtful] Que caminho da sua casa a criança que você acompanha poderia programar com passos? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e o caminho para a escola.'),
            dict(p=2, titulo='De cor ou olhando?', fala='[engaging, energetic, conversational voice] O Dedé começou a ir sozinho para a escola, a pé. No primeiro dia, eu fui junto. [confident, clear, unhurried voice] Já sei o caminho de cor, nem preciso olhar. [engaging, energetic, conversational voice] O caminho decorado é uma lista fixa: duas quadras, atravessa, vira. Só que a rua muda todo dia. [curious] O caminho decorado sabe se um carro está saindo da garagem hoje? Pense e responda. [short pause] [pleased, lively voice] Não sabe. Quem percebe é quem olha a cada esquina, antes de cada passo. Uma lista fixa não vê o mundo mudar; uma regra que confere a cada passo, sim. A gente combinou os pontos de olhar, e ele mesmo marcou no mapa onde parar. [thoughtful] Que caminho o adolescente da sua casa faz de cor, e onde ele precisa conferir a cada vez? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o personagem de um jogo bate numa pedra.'),
        ],
        familia=('Com crianças de 5 a 10 anos, brinque de robô: a criança dá os comandos, e você só faz o que ela mandou. Quando algo atrapalhar o caminho, deixe que ela desenhe os passos no papel e teste com o dedo antes de mandar de novo.',
                 'Com quem tem de 11 a 17 anos, numa rotina nova, como ir sozinho a algum lugar, conversem sobre onde é preciso conferir a cada vez, e não só sobre o caminho decorado. Deixe que a pessoa marque os pontos de parar e olhar, e acompanhe as primeiras vezes.'),
        caso=dict(
            situacao='No jogo que está criando, o menino de dez anos fez o personagem andar cinco passos para a frente. Quando mudou uma pedra de lugar, o personagem passou a bater nela, e ele quer apagar o jogo.',
            intervencoes=[
                ('Perguntar o que o personagem poderia conferir antes de cada passo.', 'Ele acrescenta uma verificação, e o personagem para antes da pedra.'),
                ('Mover a pedra de volta para o lugar antigo.', 'O personagem volta a passar, mas só enquanto nada mudar.'),
                ('Sugerir que o personagem ande mais rápido.', 'A velocidade muda, e a batida continua.'),
            ],
            pergunta='Com o caminho livre, como saber se a verificação não deixou o personagem parado para sempre?',
            certa='Testar também sem nenhuma pedra.',
            erradas=('Trocar a cor da pedra e testar de novo.', 'Testar só com a pedra bem na frente do personagem.'),
            explicacao='Um bom teste observa o avanço no caminho livre e a parada diante da pedra.',
        ),
        pista='Em qual situação o personagem deveria andar, e em qual deveria parar?',
        sem_tela='Desenhem uma trilha no chão ou no papel e brinquem de robô. Mudem o obstáculo de lugar sem avisar e testem a lista de passos de novo. Com os maiores, escrevam uma regra com se, como: se tiver algo na frente, pare.',
    ),
    # ------------------------------------------------------------------ Aula 12
    dict(
        aula=12, nome='Dividir a criação',
        clipes=[
            dict(p=1, titulo='Quem desenha, quem confere', fala='[engaging, energetic, conversational voice] A Debinha e o Dedé resolveram fazer uma história em quadrinhos juntos. Em dez minutos, o Dedé estava desenhando tudo, e a Debinha só olhava. Eu não escolhi quem tinha razão. Propus combinar papéis: uma pessoa propõe o próximo quadro, a outra confere se a história continua fazendo sentido, e depois trocam. [curious] Se só um mexe nos quadros, o que sobra para o outro decidir na história? Responda em voz alta. [short pause] [pleased, lively voice] Quase nada. Com os papéis combinados, os dois decidiram, e quem parava deixava uma marca no último quadro, para o outro continuar no dia seguinte. Combinar quem propõe e quem confere faz o trabalho ser dos dois. [thoughtful] Em que trabalho da criança que você acompanha alguém sempre fica só olhando? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e uma legenda automática.'),
            dict(p=2, titulo='A legenda que saiu sozinha', fala='[engaging, energetic, conversational voice] O Dedé gravou um vídeo com os amigos e usou a legenda automática do aplicativo. Ficou pronta em um minuto, bem mais rápido que escrever à mão. [confident, clear, unhurried voice] A legenda saiu sozinha, já posso mandar no grupo. [engaging, energetic, conversational voice] Só que a ferramenta escreveu errado o apelido de dois amigos e trocou uma gíria por outra palavra. [curious] A legenda automática sabe como se escreve o apelido de um amigo dele? Pense e responda. [short pause] [pleased, lively voice] Não sabe. A automação tirou a parte repetitiva e deixou com ele o que pede conhecer o caso. Eu perguntei quanto tempo levaria conferir, e ele achou que cinco minutos valiam a pena. [thoughtful] Que tarefa automática do adolescente da sua casa ainda pede uma conferida dele? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando só uma das irmãs consegue arrastar os quadros da história.'),
        ],
        familia=('Com crianças de 5 a 10 anos, num trabalho em dupla, combine papéis que se alternam: quem propõe e quem confere. Peça que quem parar deixe uma marca de onde a história parou. Assim, os dois decidem alguma coisa, e não só quem é mais rápido.',
                 'Com quem tem de 11 a 17 anos, quando uma ferramenta automática fizer parte do trabalho, pergunte o que ela não tem como saber e quanto tempo levaria conferir. A automação tira a parte repetitiva; a decisão sobre o caso continua com a pessoa.'),
        caso=dict(
            situacao='Duas irmãs, de nove e de doze anos, montam uma história no computador. Só a mais velha consegue arrastar os quadros; a mais nova se vira melhor com o teclado.',
            intervencoes=[
                ('Procurar juntas um jeito de ordenar os quadros pelo teclado e alternar quem revisa.', 'As duas conseguem mudar e conferir a ordem, cada uma do seu jeito.'),
                ('Pedir que a mais nova só assista dessa vez.', 'Ela perde a chance de decidir a ordem da história.'),
                ('Fazer você a parte da mais nova.', 'A história anda, mas a decisão passa a ser sua.'),
            ],
            pergunta='Uma importação automática inverteu duas cenas da história. Que etapa vale manter?',
            certa='Conferir a ordem e permitir a correção.',
            erradas=('Publicar assim que a importação terminar.', 'Apagar a versão usada como referência.'),
            explicacao='A revisão encontra erros que a rapidez da importação não mostra.',
        ),
        pista='O que a importação faz depressa e o que ela não tem como saber?',
        sem_tela='Usem cartões numerados para montar uma história: uma pessoa dita a ordem, outra organiza, e depois trocam. Com os maiores, escolham uma tarefa automática da casa, como uma lista ou uma legenda, e combinem quem confere e quando.',
    ),
    # ------------------------------------------------------------------ Aula 13
    dict(
        aula=13, nome='Acolher no grupo',
        clipes=[
            dict(p=1, titulo='O que a Debinha contou', fala='[engaging, energetic, conversational voice] Na volta da escola, a Debinha estava quieta. Depois do jantar, ela contou. [thoughtful] Mãe, riram do jeito que a Lu fala. [engaging, energetic, conversational voice] A Lu é uma colega que veio de outra cidade. Eu agradeci por ela ter contado e escutei sem pedir detalhes demais. Alguém tinha gravado a Lu falando e queria mostrar para a turma toda. [curious] Mostrar a gravação para mais gente ajuda a Lu? Responda em voz alta. [short pause] [pleased, lively voice] Não ajuda. Espalhar, mesmo para criticar, expõe a Lu de novo. Zombar de alguém pelo jeito de falar, pela origem ou pela aparência é discriminação. A gente pensou num jeito de a Debinha ficar perto da Lu e decidiu contar para a professora, que pode agir. [thoughtful] Quem é o adulto de confiança que a criança que você acompanha procuraria na escola? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e o celular às onze da noite.'),
            dict(p=2, titulo='Onze da noite', fala='[engaging, energetic, conversational voice] O grupo da turma do Dedé não para à noite, e ele andava respondendo até depois da meia-noite. De manhã, acordava cansado. Tirar o celular resolveria esta noite, mas não ensinaria nada. Então eu propus uma conversa sobre o que pode esperar. [curious] Uma mensagem do grupo às onze da noite precisa de resposta na hora? Pense e responda. [short pause] [pleased, lively voice] Quase nunca. Ele mesmo propôs um horário para silenciar o grupo e uma mensagem avisando que responde de manhã. E a gente combinou o caminho para o que não pode esperar: ligar para mim. Estar disponível o tempo todo tem preço no sono e na atenção. [thoughtful] Que horário de descanso o adolescente da sua casa toparia negociar com você? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma adolescente conta que viraram a foto dela em piada.'),
        ],
        familia=('Com crianças de 5 a 10 anos, quando ela contar algo que aconteceu com alguém, agradeça e escute antes de pedir detalhes. Explique que espalhar, mesmo para criticar, expõe a pessoa de novo. Decidam juntos a quem contar, como a professora. Se houver risco, a proteção vem primeiro.',
                 'Com quem tem de 11 a 17 anos, negocie regras de descanso em vez de só tirar o aparelho: um horário para silenciar, um aviso de que responde depois e um caminho para o que não pode esperar. A pessoa propõe, e vocês combinam.'),
        caso=dict(
            situacao='A adolescente de catorze anos conta que um colega postou um meme com a foto dela, e pede que você não fale nada com a escola.',
            intervencoes=[
                ('Agradecer, conversar em particular e decidir com ela os próximos passos e a quem pedir ajuda.', 'Ela participa da escolha de quem procurar e do canal de proteção, sem nova exposição.'),
                ('Comentar no post para defendê-la.', 'A publicação alcança mais gente, e a exposição aumenta.'),
                ('Ligar já para a família do colega, sem falar com ela.', 'O caso sai das mãos dela, e a confiança para contar da próxima vez diminui.'),
            ],
            pergunta='Ela aceita mostrar o post a quem pode agir. Como guardar essa prova sem espalhar?',
            certa='Fazer uma captura e mostrar só a quem vai agir.',
            erradas=('Mandar a captura no grupo da família.', 'Pedir que ela mesma comente no post.'),
            explicacao='A prova vai só a quem pode agir, com o mínimo necessário.',
        ),
        pista='Quem precisa ver a captura para poder agir?',
        sem_tela='Combinem com a criança quem procurar se algo assustar ou machucar alguém, na escola e fora dela. Em risco imediato, a proteção vem primeiro: procurem um adulto e o serviço de emergência. Com os maiores, escrevam juntos uma regra de descanso do celular e o caminho para o que não pode esperar.',
    ),
    # ------------------------------------------------------------------ Aula 14
    dict(
        aula=14, nome='De quem é o desenho?',
        clipes=[
            dict(p=1, titulo='O convite da festa', fala='[engaging, energetic, conversational voice] A Debinha está fazendo o convite do aniversário dela e achou, numa busca de imagens, um desenho lindo de um unicórnio. [confident, clear, unhurried voice] Tá na internet, então é de todo mundo. [engaging, energetic, conversational voice] Eu perguntei quem tinha desenhado aquele unicórnio. Ela não sabia, e a página não dizia se podia usar. [curious] Achar um desenho na busca dá permissão para usar? Responda em voz alta. [short pause] [pleased, lively voice] Não dá. A busca só encontra; quem decide como a obra pode ser usada é quem fez. Ela resolveu desenhar o próprio unicórnio e assinou o convite: desenho da Debinha. Criação própria também merece crédito. [thoughtful] Que desenho a criança que você acompanha usaria num convite, e de quem ele é? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé e uma correção.'),
            dict(p=2, titulo='Apagar não corrige', fala='[engaging, energetic, conversational voice] O Dedé avisou no grupo do time que o jogo de sábado seria às nove. Era às dez. Ele percebeu à noite e apagou a mensagem, só que vários amigos já tinham lido. [curious] Apagar a mensagem avisa quem já leu o horário errado? Pense e responda. [short pause] [pleased, lively voice] Não avisa. Eu não escrevi por ele. Perguntei o que uma boa correção precisaria dizer, e ele mandou no mesmo grupo, em texto: o horário mudou de nove para dez, e quem confirmou foi o técnico. Escrita, a correção chega também a quem não ouve áudio. Com doze ou com dezessete anos, a correção é de quem errou, e a sua parte é perguntar o que ela precisa dizer. [thoughtful] Que correção o adolescente da sua casa já precisou fazer, e por onde ela devia chegar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um adolescente quer usar uma música famosa no vídeo da escola.'),
        ],
        familia=('Com crianças de 5 a 10 anos, antes de usar um desenho achado na busca, perguntem juntos quem fez e se a página diz que pode usar. Se não diz, criar o próprio desenho é uma boa saída, e ele também merece crédito: desenho de quem fez.',
                 'Com quem tem de 11 a 17 anos, quando uma informação errada circular, pergunte o que a correção precisa dizer: o que mudou, de quanto para quanto e quem confirmou. Ela vai pelos mesmos caminhos do erro e em texto, para chegar também a quem não ouve áudio. Quem escreve é a pessoa.'),
        caso=dict(
            situacao='O adolescente de dezesseis anos quer usar uma música famosa no vídeo do trabalho da escola e diz que vai dar o crédito na descrição.',
            intervencoes=[
                ('Perguntar onde ele pode ver se a música permite esse uso e procurar juntos uma com licença livre.', 'Ele encontra uma música com licença que permite o uso e escreve o crédito pedido.'),
                ('Dizer que o crédito resolve.', 'O nome do autor aparece, mas a permissão continua faltando.'),
                ('Sugerir que ele corte a música para ninguém reconhecer.', 'A autoria fica escondida, e a permissão continua faltando.'),
            ],
            pergunta='A música escolhida tem uma licença que pede crédito. O que o crédito precisa dizer?',
            certa='A obra, quem fez e a licença.',
            erradas=('Só a palavra internet e o ano.', 'O nome do aplicativo em que o vídeo foi editado.'),
            explicacao='O crédito diz o que foi usado, de quem é e com que permissão.',
        ),
        pista='O que outra pessoa precisa para encontrar a obra e conferir a permissão?',
        sem_tela='Criem um convite em papel com desenho, crédito e horário. Depois simulem uma mudança de horário e escrevam a correção dizendo o que mudou. Com os maiores, procurem juntos uma imagem ou música com licença que permita o uso e escrevam o crédito.',
    ),
    # ------------------------------------------------------------------ Aula 15
    dict(
        aula=15, nome='Um plano para dois dias',
        clipes=[
            dict(p=1, titulo='Uma hora para cada um?', fala='[engaging, energetic, conversational voice] Aqui em casa tem um computador só para as lições. A regra era uma hora para cada um, todo dia. Na segunda, a Debinha não tinha lição, e o Dedé tinha um trabalho enorme, mas a hora dela ficava parada. [curious] Uma hora para cada um é justo, se só um tem lição na segunda? Responda em voz alta. [short pause] [pleased, lively voice] Não é. Parece igual, mas deixa um esperando e o computador sem uso. Eu pedi que os dois olhassem a agenda de lições da semana e propusessem uma divisão. A Debinha sugeriu dar a hora dela da segunda ao Dedé e ficar com a dele na quarta. Uma boa divisão nasce da procura de cada dia. [thoughtful] Que divisão da sua casa poderia olhar para a procura de cada dia? [short pause] [upbeat, encouraging voice] No próximo vídeo, o Dedé testa o plano da semana.'),
            dict(p=2, titulo='O plano que aguenta a semana', fala='[engaging, energetic, conversational voice] No domingo, o Dedé fez o plano da semana de provas. [confident, clear, unhurried voice] Faço tudo no domingo e fico livre a semana inteira. [engaging, energetic, conversational voice] Eu não disse que não ia dar. Pedi que ele testasse o plano em duas semanas: a de provas e uma semana comum, com treino na quinta. [curious] Um plano testado só na semana de provas mostra o que acontece na quinta do treino? Pense e responda. [short pause] [pleased, lively voice] Não mostra. Ele guardou os dois testes lado a lado e mudou o plano onde a quinta não cabia. Um plano bom é testado em mais de um cenário, e quem o apresenta diz o que ele resolve e o que o teste ainda não cobriu. [thoughtful] Que plano do adolescente da sua casa merecia um teste numa semana diferente? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando os primos querem apagar a divisão das mesas do sábado.'),
        ],
        familia=('Com crianças de 5 a 10 anos, quando uma divisão parecer igual e deixar alguém esperando, olhem juntos para a procura de cada dia, como a agenda de lições. Deixe que as crianças proponham a troca e perguntem quem cada proposta ajuda.',
                 'Com quem tem de 11 a 17 anos, peça que o plano seja testado em mais de uma semana, com os resultados lado a lado. Pergunte o que ele resolve e o que ainda não foi testado. O plano é da pessoa, e a conversa ajuda a ver o que ficou de fora.'),
        caso=dict(
            situacao='Os primos de dez e de treze anos montaram a divisão das mesas do almoço de sábado. No domingo, chega mais gente de manhã, e um deles quer apagar o desenho de sábado.',
            intervencoes=[
                ('Propor que guardem os dois desenhos lado a lado e comparem.', 'Com as mesmas fichas, eles veem quem ficaria esperando em cada dia.'),
                ('Deixar só o desenho mais novo.', 'Sem o registro de sábado, fica difícil ver quem perdeu lugar.'),
                ('Desenhar mais mesas, sem conferir o espaço.', 'A solução pede mesas que a sala não tem.'),
            ],
            pergunta='Duas divisões respeitam o limite de lugares. O que comparar para entender o efeito sobre as pessoas?',
            certa='Quem espera em cada dia.',
            erradas=('Qual das duas foi desenhada primeiro.', 'Qual tem as fichas mais coloridas.'),
            explicacao='Critérios iguais podem admitir mais de uma divisão; o efeito aparece em quem espera.',
        ),
        pista='Imagine as pessoas chegando nos dois dias. Em qual faltaria lugar?',
        sem_tela='Façam dois horários para usar uma mesa ou um computador da casa, um para um dia calmo e outro para um dia cheio. Mudem um compromisso e anotem quem ainda consegue usar. Com os maiores, testem o plano da semana em dois cenários e guardem os dois.',
    ),
    # ------------------------------------------------------------------ Aula 16 (Faísca e 1º ano)
    dict(
        aula=16, nome='Brincar sem entregar a resposta',
        clipes=[
            dict(p=1, titulo='O pedaço que volta', fala='[engaging, energetic, conversational voice] Esta aula é sobre crianças de cinco ou seis anos. A Debinha já tem oito, mas topou brincar de padrão comigo na mesa do almoço: garfo, garfo, colher, colher, garfo, garfo, colher. Aí eu parei e esperei. [curious] Se a fila continuar, o que vem depois desse último talher? Responda em voz alta. [short pause] [pleased, lively voice] Outra colher. O pedaço que volta, dois garfos e duas colheres, é um padrão. Quem percebe o pedaço consegue prever o que vem depois, sem decorar a fila inteira. Com cinco anos, isso cabe no corpo, em sons, gestos e objetos, sem precisar ler nada. No primeiro ano, cabe também seguir passos na ordem, como uma receita para guardar os brinquedos. [thoughtful] Que padrão da rotina a criança que você acompanha já antecipa sem ninguém dizer? [short pause] [upbeat, encouraging voice] Agora experimente: complete uma sequência de gestos e compare com outra.'),
            dict(p=2, titulo='Mostrar, passar a vez e esperar', fala='[engaging, energetic, conversational voice] Com cinco ou seis anos, um jeito de ajudar é mostrar um pedaço, passar a vez e esperar. Eu bati na mesa duas vezes, estalei os dedos uma vez e fiz de novo. Depois parei. A vontade era completar pela Debinha, mas ela precisava do silêncio para pensar. Quando ela se perdeu, eu não peguei as mãos dela: fiz o pedaço mais devagar, uma vez só, e esperei de novo. [curious] Se eu conduzo as mãos da criança até o fim, dá para saber se ela percebeu o pedaço que volta? Pense e responda. [short pause] [pleased, lively voice] Não dá. O ritmo aparece, mas quem achou o padrão fui eu. Esperar um pouco mais é o que dá espaço para a criança mostrar o que entendeu. [thoughtful] Em que brincadeira da sua casa você poderia esperar um pouco mais antes de ajudar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando a irmã mais velha quer arrumar a fila de carrinhos do irmão.'),
        ],
        familia='Com crianças de cinco ou seis anos, mostre um pedaço do padrão com gestos, sons ou objetos, passe a vez e espere em silêncio. Se a criança se perder, repita o pedaço mais devagar, uma vez, em vez de conduzir as mãos dela. No primeiro ano, proponha também uma sequência do dia a dia: uma pessoa dita como guardar os materiais, e a outra segue os passos na ordem.',
        caso=dict(
            situacao='O menino de cinco anos monta uma fila de carrinhos: vermelho, azul, vermelho, azul. A irmã de nove anos diz que está errado e quer arrumar por ele.',
            intervencoes=[
                ('Pedir que ele mostre o que vem depois e deixar a irmã continuar a próxima fila.', 'Ele mostra o padrão do jeito dele, e a irmã participa sem tomar a vez.'),
                ('Deixar a irmã arrumar, porque ela sabe mais.', 'A fila fica pronta, e ninguém vê o que ele entendeu.'),
                ('Dizer que está tudo certo, para não ter briga.', 'A conversa acaba, e o padrão dele fica sem ser olhado.'),
            ],
            pergunta='Como saber se ele percebeu o pedaço que se repete, sem pedir que leia nada?',
            certa='Pedir que faça o mesmo padrão com outros objetos.',
            erradas=('Pedir que diga as cores na ordem, uma vez.', 'Pedir que faça a fila mais depressa.'),
            explicacao='Refazer a estrutura com outro material mostra o que ele conservou quando as peças mudaram.',
        ),
        pista='O que muda e o que fica igual quando o material muda?',
        sem_tela='Em dois minutos, alternem quem inventa um padrão e quem continua, com palmas, batidas na mesa ou objetos. Se o som for difícil para a criança, usem só movimentos que ela vê.',
    ),
    # ------------------------------------------------------------------ Aula 17 (Explorador)
    dict(
        aula=17, nome='Dar uma pista e sair de cena',
        clipes=[
            dict(p=1, titulo='O mapa do presente', fala='[engaging, energetic, conversational voice] A Debinha escondeu um presente para o Júlio e desenhou um mapa da sala. Caprichou: pintou cada almofada do sofá e cada folha da planta. O Júlio pegou o mapa e não saiu do lugar, porque no desenho não dava para saber onde ficava a porta, nem para que lado começar. [curious] Para o Júlio achar o presente, o mapa precisa mostrar as almofadas ou a porta de onde ele sai? Responda em voz alta. [short pause] [pleased, lively voice] A porta, e o caminho a partir dela. Um mapa é um modelo: ele guarda o que importa para a tarefa. Para achar o presente, a cor das almofadas importa pouco; para reconhecer a sala, talvez ajude. Com sete ou oito anos, a criança já consegue escolher o que entra, quando alguém usa o mapa de verdade. [thoughtful] Que desenho ou explicação da criança que você acompanha poderia ser testado por outra pessoa? [short pause] [upbeat, encouraging voice] Agora experimente: compare dois mapas de um parque e veja qual orienta alguém.'),
            dict(p=2, titulo='Uma pergunta no lugar da seta', fala='[engaging, energetic, conversational voice] Depois, a Debinha fez outro mapa, agora para o Dedé. Ele se perdeu na cozinha e veio reclamar. A minha vontade era pegar o lápis e desenhar a seta que faltava. Em vez disso, eu perguntei só onde o Dedé tinha parado. Ela olhou o mapa, achou o lugar e decidiu o que acrescentar. [curious] Se eu desenho a seta por ela, de quem foi a decisão do mapa? Pense e responda. [short pause] [pleased, lively voice] Minha. O mapa melhora, mas a ideia passa para o adulto. Dar uma pista e sair de cena é isso: uma pergunta que devolve a decisão para quem está fazendo. [thoughtful] Que pergunta curta você poderia fazer, em vez de dar a resposta, na próxima vez que a criança travar? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando o mapa do parque fica sem a ponte.'),
        ],
        familia='Com crianças de sete ou oito anos, convide alguém a usar o mapa ou a explicação da criança sem ajuda. Quando a pessoa parar, pergunte à criança onde ela parou e deixe que ela escolha o que acrescentar. Uma pergunta por vez devolve a decisão para quem está fazendo.',
        caso=dict(
            situacao='No mapa de brinquedo, a menina de sete anos desenhou todas as árvores do parque, mas a ponte sobre o rio sumiu. Ela pergunta se está certo.',
            intervencoes=[
                ('Perguntar como alguém vai atravessar o rio com esse mapa.', 'Ela percebe o que falta e escolhe uma marca para a travessia.'),
                ('Desenhar a ponte no lugar certo.', 'O mapa melhora, e a decisão passa para o adulto.'),
                ('Pedir que ela capriche ainda mais nas árvores.', 'O desenho demora mais, e o caminho continua interrompido.'),
            ],
            pergunta='Ela corrigiu a ponte. O que fazer quando ela começar a segunda rota?',
            certa='Esperar a tentativa antes de dar outra pista.',
            erradas=('Indicar todas as curvas antes de ela começar.', 'Repetir a pista da ponte, mesmo sem rio no caminho.'),
            explicacao='Retirar a ajuda aos poucos mostra o que ela já faz sozinha.',
        ),
        pista='Que parte da nova rota a criança pode decidir sozinha?',
        sem_tela='Façam um mapa do quarto com três objetos e peçam que outra pessoa encontre um deles só com o mapa, sem explicações. Quando ela parar, perguntem à criança onde e por quê.',
    ),
    # ------------------------------------------------------------------ Aula 18 (Construtor)
    dict(
        aula=18, nome='Quando a tentativa trava',
        clipes=[
            dict(p=1, titulo='Fileira e cadeira', fala='[engaging, energetic, conversational voice] No cinema, o ingresso da Debinha dizia fileira F, cadeira sete. Ela foi direto para a sétima fileira e ficou procurando a cadeira F. [curious] O que a letra F indica nesse ingresso: a fileira ou a cadeira? Responda em voz alta. [short pause] [pleased, lively voice] A fileira. São duas pistas, uma para cada direção: primeiro a fileira, depois a cadeira dentro dela. Trocar a ordem leva para outro lugar. Um mapa de quadradinhos, um tabuleiro e uma planilha usam a mesma ideia, e cada um combina de que lado começa a contar. Com nove ou dez anos, a criança já usa duas pistas, mas a ordem ainda se troca, e isso não é falta de atenção: é parte de aprender. [thoughtful] Onde a criança que você acompanha já usa duas pistas para achar um lugar? [short pause] [upbeat, encouraging voice] Agora experimente: localize uma figura numa grade com duas pistas.'),
            dict(p=2, titulo='A folha amassada', fala='[engaging, energetic, conversational voice] Jogando batalha naval no papel, a Debinha errou três tiros seguidos, trocou a linha pela coluna de novo e amassou a folha. A frustração chegou antes do raciocínio. Eu não pedi calma nem insisti na próxima jogada. Ofereci uma pausa e, quando ela quis voltar, ofereci uma régua para cobrir as outras linhas, se ela quisesse. [curious] Com a régua, quem continua escolhendo a coluna do tiro? Pense e responda. [short pause] [pleased, lively voice] Ela. A régua diminui a procura, e a decisão continua dela. Pedir apoio também é uma escolha, e o apoio pequeno deixa o raciocínio com a criança. [thoughtful] Que apoio pequeno você poderia oferecer, sem fazer pela criança, quando a tentativa trava? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando uma menina pede a régua de volta na caça ao tesouro.'),
        ],
        familia='Com crianças de nove ou dez anos, quando a frustração chegar, ofereça uma pausa antes de insistir. Na volta, ofereça um apoio pequeno, como uma régua que cobre as outras linhas, e deixe que a criança decida se usa. Pedir apoio também é uma escolha, e a decisão das duas pistas continua dela.',
        caso=dict(
            situacao='Ontem, a menina de dez anos achou o tesouro da grade usando a régua. Hoje quer tentar sem, erra duas vezes e pede a régua de volta.',
            intervencoes=[
                ('Entregar a régua e perguntar depois como foi com e sem ela.', 'Ela escolhe o apoio e consegue comparar as duas tentativas.'),
                ('Dizer que ontem ela conseguiu, então hoje não precisa.', 'A frustração cresce, e o pedido de ajuda vira problema.'),
                ('Mostrar a casa certa para ela não desanimar.', 'O tesouro aparece, mas a escolha das duas pistas não foi dela.'),
            ],
            pergunta='Ela trocou a linha pela coluna. Que pergunta ajuda a achar o engano sem dar a casa?',
            certa='Qual das duas pistas você usou primeiro?',
            erradas=('Por que você não presta atenção?', 'Quer que eu mostre onde está o tesouro dessa vez?'),
            explicacao='A pergunta aponta a ordem das pistas e deixa a correção com ela.',
        ),
        pista='A pergunta deixa a correção com ela ou com você?',
        sem_tela='Desenhem uma grade de três por três no papel ou com barbante no chão e escondam um objeto. Combinem primeiro de que lado se começa a contar e deem duas pistas: a linha e a coluna.',
    ),
    # ------------------------------------------------------------------ Aula 19 (Inventor)
    dict(
        aula=19, nome='Combinados sobre dados',
        clipes=[
            dict(p=1, titulo='Camisa ou gols?', fala='[engaging, energetic, conversational voice] O Dedé está montando um placar para o time de futsal. Cada jogador tem o número da camisa e a quantidade de gols da temporada. Os dois parecem números, mas servem para coisas diferentes. [curious] Faz sentido somar os números das camisas do time? Responda em voz alta. [short pause] [pleased, lively voice] Não faz. O número da camisa identifica o jogador; os gols a gente soma, compara e divide. Quando um programa guarda um dado, ele precisa saber o tipo, e o tipo certo é o que aceita as operações que a tarefa pede sem estragar a informação. Com onze ou doze anos, essa ideia aparece nos cadastros e nos jogos que eles criam. [thoughtful] Que dado de um jogo ou de um cadastro do adolescente da sua casa só serve para identificar alguém? [short pause] [upbeat, encouraging voice] Agora experimente: compare dois jeitos de guardar o código de um livro.'),
            dict(p=2, titulo='A planilha é dele', fala='[engaging, energetic, conversational voice] O Dedé me mostrou o placar funcionando. Quando eu pedi para ver a planilha por trás, ele hesitou. [confident, clear, unhurried voice] Pode ver o placar, mas a planilha é minha. [engaging, energetic, conversational voice] Com doze anos, pedir licença faz parte. Eu perguntei só uma coisa: os jogadores da planilha são de verdade ou inventados? Eram os colegas da turma, com nome e sala. [curious] Para testar se o placar soma os gols, o programa precisa do nome verdadeiro de cada colega? Pense e responda. [short pause] [pleased, lively voice] Não precisa. Ele mesmo trocou os colegas por jogadores inventados, e o teste funcionou do mesmo jeito. A planilha continuou dele; a conversa foi sobre o que o projeto precisa. [thoughtful] Que projeto do adolescente da sua casa você pediria licença para ver, e que pergunta faria sobre os dados? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um menino quer um ranking com o nome e a escola dos amigos.'),
        ],
        familia='Com quem tem onze ou doze anos, peça licença antes de olhar um projeto e pergunte sobre o que o projeto precisa, não sobre tudo o que está lá. Para testar, dados inventados funcionam como os verdadeiros e não expõem ninguém. Pergunte também que conta faz sentido em cada coluna: o número da camisa identifica, os gols se somam.',
        caso=dict(
            situacao='O menino de onze anos quer pôr no jogo que criou um ranking com o nome completo e a escola de cada amigo que jogar.',
            intervencoes=[
                ('Perguntar que dado o ranking precisa para funcionar e propor apelidos.', 'O ranking funciona com apelidos, e ninguém fica exposto.'),
                ('Proibir o ranking.', 'A ideia dele some, e a conversa sobre dados não acontece.'),
                ('Deixar como está, porque são só os amigos.', 'Nome e escola ficam à vista de qualquer pessoa que jogar.'),
            ],
            pergunta='No jogo, o código de uma fase é 007. Se os zeros importam, como guardar esse código?',
            certa='Como texto.',
            erradas=('Como a quantidade sete.', 'Como uma resposta de sim ou não.'),
            explicacao='O formato preserva a informação de que a tarefa precisa e evita contas que não fazem sentido.',
        ),
        pista='O código de três posições precisa continuar com três posições.',
        sem_tela='Inventem cartões de uma feira com código, quantidade e se o produto está disponível. Perguntem que conta faz sentido em cada campo e risquem um campo que não faz falta.',
    ),
    # ------------------------------------------------------------------ Aula 20 (Arquiteto)
    dict(
        aula=20, nome='Ajudar só quando combinado',
        clipes=[
            dict(p=1, titulo='Até onde procurar?', fala='[engaging, energetic, conversational voice] O Dedé procurava, na pilha de provas corrigidas, a de geografia. Ele olhava uma por uma, de cima para baixo. Isso tem nome: busca sequencial. A cada folha, ele compara com o que procura e decide se para. [curious] Quando essa busca pode parar? Pense e responda. [short pause] [pleased, lively voice] Quando encontra a prova, ou quando a pilha acaba. Parece simples, mas é aí que os programas erram: param uma folha antes, ou não sabem o que dizer quando a prova não está lá. Por isso dois testes valem muito: procurar o que está no fim e procurar o que não está na pilha. Com treze ou catorze anos, o adolescente consegue escrever essa regra e testá-la. [thoughtful] Que busca o adolescente da sua casa faz uma por uma, e como ele sabe que pode parar? [short pause] [upbeat, encouraging voice] Agora experimente: compare duas regras de parada numa lista de letras.'),
            dict(p=2, titulo='Que ajuda você quer?', fala='[engaging, energetic, conversational voice] O Dedé escreveu, no jogo dele, uma regra que procura um item na mochila do personagem. Eu perguntei que tipo de ajuda ele queria, em vez de já sair sugerindo. [confident, clear, unhurried voice] Você escolhe o item, e eu testo a busca. [engaging, energetic, conversational voice] Ele testou com o primeiro item da mochila e comemorou. [curious] Se a busca achou o primeiro item, isso mostra que ela funciona até o fim da mochila? Pense e responda. [short pause] [pleased, lively voice] Não mostra. Então eu escolhi o item do fim e um item que nem existe. No item que não existe, a busca respondeu uma coisa estranha, e ele mesmo foi investigar. Combinar o tipo de ajuda deixa o adolescente no comando do método, e a sua parte é propor o caso difícil. [thoughtful] Que tipo de ajuda o adolescente da sua casa pediria, se você perguntasse antes? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como agir quando um adolescente pede tempo para tentar sozinho.'),
        ],
        familia='Com quem tem treze ou catorze anos, pergunte que tipo de ajuda a pessoa quer antes de sugerir. Você pode escolher os casos difíceis enquanto ela testa o método, como procurar o último item ou um item que não existe. Deixe com ela a decisão de quando mostrar o resultado.',
        caso=dict(
            situacao='O adolescente de catorze anos procura um título numa lista grande. Ele pede tempo para tentar antes de ouvir a sua sugestão.',
            intervencoes=[
                ('Combinar quando voltar e pedir que ele mostre onde já procurou.', 'O registro dos itens visitados mostra uma repetição que ele mesmo identifica.'),
                ('Assumir o teclado para terminar mais cedo.', 'A busca termina sem que ele teste o método que planejou.'),
                ('Ler a solução em voz alta, de surpresa.', 'A resposta interrompe a tentativa que ele pediu para preservar.'),
            ],
            pergunta='Na hora combinada, ele mostra onde já procurou. Que pergunta ajuda sem tomar a busca dele?',
            certa='O que a sua busca faz quando chega ao fim da lista?',
            erradas=('Quer que eu procure por você?', 'Por que demorou tanto?'),
            explicacao='A pergunta leva ao limite da busca e mantém o método com ele.',
        ),
        pista='A pergunta leva ao limite da busca ou tira a busca dele?',
        sem_tela='Combinem um tempo curto. Escondam um cartão numa pilha e testem a busca com um cartão que está no fim e com um que não está na pilha. Aceitem encerrar se a pessoa preferir.',
    ),
    # ------------------------------------------------------------------ Aula 21 (Visionário)
    dict(
        aula=21, nome='Um projeto que pode continuar',
        clipes=[
            dict(p=1, titulo='A conta das pizzas', fala='[engaging, energetic, conversational voice] Para o aniversário dele, o Dedé fez uma conta para saber quantas pizzas pedir: três fatias por pessoa, vezes o número de convidados, dividido por oito fatias por pizza. Deu certo. Agora a turma vai fazer uma festa, e ele quer usar a mesma conta. [curious] O que ele pode reaproveitar da festa dele: a conta ou o número de pizzas que deu naquele dia? Pense e responda. [short pause] [pleased, lively voice] A conta. O número de pizzas dependia dos convidados daquele dia. Reaproveitar uma solução é entender o que ela faz, trocar as entradas e conferir se ela ainda serve. Às vezes não serve: se a turma quiser pizza doce, a conta precisa de outra parte. Com quinze, dezesseis ou dezessete anos, essa ideia sustenta projetos que continuam. [thoughtful] Que solução do adolescente da sua casa poderia servir em outro projeto, com outras entradas? [short pause] [upbeat, encouraging voice] Agora experimente: leve uma regra de um projeto para outro.'),
            dict(p=2, titulo='O projeto é de quem faz', fala='[engaging, energetic, conversational voice] O Dedé tem doze anos, mas esta conversa é com quem tem quinze, dezesseis ou dezessete. Nessa idade, o projeto é de quem faz, e o adulto vira orientador. Quando o Dedé me mostrou o plano das pizzas para a turma, a minha vontade era organizar a festa inteira. [curious] Se eu planejo tudo sem consultar, de quem passa a ser o projeto? Pense e responda. [short pause] [pleased, lively voice] Meu. Ele vira só quem executa. O que ajuda é perguntar qual é o próximo passo dele, que teste ele vai fazer e quando quer mostrar de novo. E combinar um dia para rever, porque um projeto que continua precisa de retomada. [thoughtful] Que projeto do adolescente da sua casa você poderia acompanhar sem tomar a direção? [short pause] [upbeat, encouraging voice] Agora é a sua vez: escolha como apoiar uma jovem que quer levar uma regra de vagas para a troca de livros.'),
        ],
        familia='Com quem tem de quinze a dezessete anos, o projeto é da pessoa, e o adulto orienta. Pergunte qual é o próximo passo, que teste ela vai fazer e quando quer mostrar de novo. Combinem um dia para rever.',
        caso=dict(
            situacao='A jovem de dezesseis anos criou uma regra de vagas para o passeio da turma e quer usá-la na troca de livros da escola.',
            intervencoes=[
                ('Perguntar o que muda e qual parte pode ser reaproveitada.', 'A regra do saldo reaparece com outros valores, e ela explica a adaptação.'),
                ('Planejar toda a troca sem consultar a autora.', 'O projeto passa a atender só às prioridades do adulto.'),
                ('Trocar os nomes e dispensar qualquer teste.', 'Uma restrição nova pode ficar escondida.'),
            ],
            pergunta='Ela vai mostrar o projeto para a família no domingo. Que pergunta ajuda a apresentação?',
            certa='O que o seu teste ainda não cobriu?',
            erradas=('Quantas horas você gastou nisso?', 'Por que você não fez um projeto maior?'),
            explicacao='Dizer o limite do teste faz parte de apresentar um projeto com honestidade.',
        ),
        pista='O que quem assiste precisa saber para confiar no projeto?',
        sem_tela='Desenhem juntos um plano de sete dias para um projeto da pessoa, com um dia para testar e outro para rever. Ela escolhe o projeto e o que entra no plano.',
    ),
]

# O tom de cada frase da Debinha e do Dedé no lote de voz, quando não é o que a frase sugere
# (zappy_no_video.tom: pergunta é [curious]; "Ih," e "Ah, não" são [thoughtful]; o resto é [pleased, lively voice]).
# Vai para o evento da fala no cenas.json ("tom"): a objeção, o plano apressado e o relato que não é alegre.
TOM = {
    'Mas eu pedi primeiro!': '[confident, clear, unhurried voice]',
    'Dou um para cada um que pedir!': '[confident, clear, unhurried voice]',
    'Fico com o que abre rápido, o outro é muito lento.': '[confident, clear, unhurried voice]',
    'Acordo às sete e dez, dá tempo de sobra.': '[confident, clear, unhurried voice]',
    'Já sei o caminho de cor, nem preciso olhar.': '[confident, clear, unhurried voice]',
    'A legenda saiu sozinha, já posso mandar no grupo.': '[confident, clear, unhurried voice]',
    'Mãe, riram do jeito que a Lu fala.': '[thoughtful]',
    'Tá na internet, então é de todo mundo.': '[confident, clear, unhurried voice]',
    'Faço tudo no domingo e fico livre a semana inteira.': '[confident, clear, unhurried voice]',
    'Pode ver o placar, mas a planilha é minha.': '[confident, clear, unhurried voice]',
    'Você escolhe o item, e eu testo a busca.': '[confident, clear, unhurried voice]',
}
