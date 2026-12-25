import {
  alturasDaPlanta,
  contagemDoFoguete,
  contaTemperaturas,
  duasEscadas,
  duasTabelas,
  fichasDoCampeonato,
  fichasDoRobo,
  fotoNoComputador,
  jeitosDeGuardar,
  mapaDeCinco,
  mapaDoZoologico,
  pacotesDoAudio,
  tarefasDoJornal,
  telaDoX,
  tresMaquinas,
  trilhasDoParque,
  versoesDaMusica,
  voltasComPalmas,
} from './desenhos'
import type { Questao } from './questoes'

/**
 * A segunda prova de Computação: as mesmas habilidades da primeira, na mesma ordem, com outros
 * números e outras cenas. Ela é uma biblioteca à parte, para quem quiser fazer a prova de novo sem
 * encontrar as perguntas que já conhece.
 */
export const segundaProva = {
  construtor: [
    {
      codigo: 'EF04CO01',
      outras: ['EF04CO02'],
      tema: 'Mapa e ficha',
      enunciado:
        'No mapa do zoológico, a letra diz a coluna e o número diz a linha. A linha 1 fica no alto. O macaco está em C2 e vai mudar uma casa para a esquerda e duas para baixo. O que muda na ficha dele?',
      certa: 'O lugar passa a ser B4',
      erradas: [
        [
          'O lugar passa a ser D4',
          'A linha está certa. Mas para a esquerda a letra volta: de C para B.',
        ],
        ['O lugar passa a ser C4', 'Faltou andar para a esquerda: a coluna C vira B.'],
        ['O nome passa a ser B4', 'O nome continua Macaco. O que mudou foi o lugar.'],
      ],
      comoPensar:
        'Para a esquerda, a letra muda de C para B. Duas casas para baixo, o número muda de 2 para 4. Só o campo “lugar” muda.',
      desenho: mapaDoZoologico,
    },
    {
      codigo: 'EF04CO03',
      outras: ['EF15CO02'],
      tema: 'Repetição dentro de repetição',
      enunciado:
        'O robô dança com o programa do desenho. Quantas palmas e quantos giros ele faz ao todo?',
      certa: '15 palmas e 3 giros',
      erradas: [
        [
          '15 palmas e 1 giro',
          'O giro está dentro da volta: ele acontece 1 vez em cada uma das 3 voltas.',
        ],
        ['5 palmas e 3 giros', 'As 5 palmas são de uma volta só. O robô faz 3 voltas.'],
        [
          '8 palmas e 3 giros',
          'Aqui o 3 e o 5 foram somados. São 5 palmas em cada uma das 3 voltas.',
        ],
      ],
      comoPensar:
        'Em cada volta há 5 palmas e 1 giro. Em 3 voltas: 3 vezes 5 são 15 palmas, e 3 vezes 1 são 3 giros.',
      desenho: voltasComPalmas,
    },
    {
      codigo: 'EF05CO03',
      outras: ['EF15CO03'],
      tema: 'E, OU e NÃO',
      enunciado:
        'O portão do parque tem esta regra: se a pessoa tem crachá OU está com a turma, E o parque NÃO está em obras, o portão abre. Senão, fica fechado. Quando o portão abre?',
      certa: 'Pessoa com a turma, sem crachá, parque sem obras',
      erradas: [
        [
          'Pessoa com crachá e com a turma, parque em obras',
          'O E pede as duas partes. Com obras, o portão fica fechado.',
        ],
        [
          'Pessoa com crachá, sem a turma, parque em obras',
          'O crachá vale, mas o parque está em obras. Falta a segunda parte da regra.',
        ],
        [
          'Pessoa sem crachá e sem a turma, parque sem obras',
          'O parque está pronto, mas falta ter pelo menos um dos dois: crachá ou turma.',
        ],
      ],
      comoPensar:
        'Com o OU, basta um dos dois: estar com a turma já serve. Com o E, o parque também precisa estar sem obras.',
    },
    {
      codigo: 'EF05CO02',
      tema: 'Outro caminho no mapa',
      enunciado:
        'No parque, a trilha entre C e E fechou. O guia seguia a lista de paradas A, B, C, E. Que lista ainda leva de A até E?',
      certa: 'A, D, E',
      erradas: [
        ['A, B, C, E', 'Essa é a lista de antes. Ela usa a trilha entre C e E, que fechou.'],
        ['A, E', 'Não há trilha direta entre A e E.'],
        ['A, B, D, E', 'Não há trilha entre B e D.'],
      ],
      comoPensar:
        'Siga a lista parada por parada: entre uma e outra precisa haver uma trilha aberta. De A para D e de D para E, há.',
      desenho: trilhasDoParque,
    },
    {
      codigo: 'EF04CO05',
      outras: ['EF15CO05'],
      tema: 'Desenho em números',
      enunciado:
        'Debinha enviou os sinais 101 010 101 para uma tela de 3 linhas com 3 quadrados. O combinado é: 1 pinta e 0 deixa branco, linha por linha, de cima para baixo. Que desenho aparece?',
      certa: 'Uma letra X',
      erradas: [
        [
          'Um sinal de mais (+)',
          'No sinal de mais, a primeira linha seria 010. Aqui ela é 101: os cantos estão pintados.',
        ],
        [
          'Um quadrado com o meio branco',
          'Nesse desenho, a primeira linha seria 111. Aqui o do meio fica branco.',
        ],
        [
          'Duas colunas pintadas',
          'A linha do meio é 010: nela, só o quadrado do centro está pintado.',
        ],
      ],
      comoPensar:
        'Pinte linha por linha: em cima, os dois cantos; no meio, só o centro; embaixo, os dois cantos. Forma um X.',
      desenho: telaDoX,
    },
    {
      codigo: 'EF05CO06',
      tema: 'Onde o arquivo ficou',
      enunciado:
        'Debinha guardou o mesmo desenho no tablet e também na internet. O tablet quebrou. Como ela pode abrir o desenho hoje?',
      certa: 'Em outro aparelho, usando a cópia da internet',
      erradas: [
        [
          'De jeito nenhum, porque o desenho quebrou junto',
          'Quebrou a cópia do tablet. A outra cópia fica em um computador longe dali.',
        ],
        [
          'Em outro aparelho, com a internet desligada',
          'A cópia que sobrou está na internet. Sem a rede, não dá para chegar até ela.',
        ],
        [
          'Só no mesmo tablet, depois do conserto',
          'Não precisa esperar: existe outra cópia, guardada fora do tablet.',
        ],
      ],
      comoPensar:
        'Eram duas cópias: uma no aparelho e outra longe dele, na internet. A segunda continua lá.',
    },
    {
      codigo: 'EF04CO07',
      tema: 'Só o dado necessário',
      enunciado:
        'A turma vai escolher por votação o nome do mascote. O que ela precisa guardar para saber quem ganhou?',
      certa: 'Quantos votos cada nome recebeu',
      erradas: [
        [
          'O voto de cada um, com o nome de quem votou',
          'Para saber quem ganhou, basta o total. Guardar o nome mostra em quem cada um votou.',
        ],
        [
          'Os votos e o telefone de quem votou',
          'O telefone não ajuda a contar os votos e pode ir parar com quem não devia.',
        ],
        [
          'Os votos e a idade de quem votou',
          'A idade não muda o resultado. Ninguém pediu essa informação.',
        ],
      ],
      comoPensar:
        'Guarde só o que responde à pergunta. Aqui, a pergunta é qual nome teve mais votos.',
    },
    {
      codigo: 'EF05CO08',
      outras: ['EF04CO08'],
      tema: 'Informação confiável',
      enunciado:
        'O ajudante de inteligência artificial diz que o museu abre na segunda. A página do museu, atualizada hoje, diz que na segunda ele fica fechado. O que fazer?',
      certa: 'Seguir a página do museu, que cuida do horário',
      erradas: [
        [
          'Seguir o ajudante, que respondeu na hora',
          'Responder rápido não prova nada. O ajudante pode errar.',
        ],
        [
          'Perguntar ao ajudante até ele mudar de ideia',
          'Repetir a pergunta não confirma o horário. Quem sabe é o museu.',
        ],
        [
          'Ir na segunda, para ver quem acertou',
          'Já dá para saber antes: a página do museu foi atualizada hoje.',
        ],
      ],
      comoPensar:
        'Procure quem publicou e quando. A página é do próprio museu e foi atualizada hoje.',
    },
    {
      codigo: 'EF05CO09',
      outras: ['EF15CO09'],
      tema: 'Usar o que é de outra pessoa',
      enunciado:
        'A turma fez um vídeo para mostrar a todo mundo. Nele aparecem o rosto de um colega e uma música feita por outra pessoa. O que é preciso ter antes de publicar?',
      certa: 'A permissão do colega e a licença da música',
      erradas: [
        [
          'Só a licença da música, porque a foto é da turma',
          'Quem aparece na imagem também decide. Falta a permissão do colega.',
        ],
        [
          'Só a permissão do colega, porque a música está na internet',
          'Estar na internet não deixa a música livre. É preciso ver a licença.',
        ],
        [
          'Nenhuma das duas, porque o vídeo é curto',
          'O tamanho do vídeo não muda a regra. Os dois pedidos continuam valendo.',
        ],
      ],
      comoPensar:
        'Há dois direitos no vídeo: o de quem aparece na imagem e o de quem fez a música. É preciso cuidar dos dois.',
    },
    {
      codigo: 'EF05CO04',
      tema: 'Programa que decide',
      enunciado:
        'As fichas chegam nesta ordem: 12, 7, 10 e 4. O robô segue o programa do desenho. Quais fichas acendem a luz verde?',
      certa: 'As fichas 7 e 4',
      erradas: [
        ['As fichas 7, 10 e 4', 'A 10 não passa: 10 não é menor que 10.'],
        [
          'Só a ficha 7',
          'O programa repete o teste para cada ficha da lista. Ainda faltam duas depois dela.',
        ],
        [
          'As fichas 12 e 10',
          'Essas não são menores que 10. Pelo “senão”, elas acendem a luz azul.',
        ],
      ],
      comoPensar:
        'Faça o teste ficha por ficha. 12: não. 7: sim. 10: não, porque 10 não é menor que 10. 4: sim.',
      desenho: fichasDoRobo,
    },
    {
      codigo: 'EF05CO01',
      tema: 'A lista que muda',
      enunciado:
        'A lista de músicas da festa é: Chuva, Sol, Vento. Primeiro, Dedé tirou a música Sol. Depois, pôs a música Lua no começo. Como ficou a lista?',
      certa: 'Lua, Chuva, Vento',
      erradas: [
        ['Chuva, Vento, Lua', 'Lua entrou no começo da lista, e não no fim.'],
        ['Lua, Chuva, Sol, Vento', 'Lua está no lugar certo. Mas falta tirar a música Sol.'],
        ['Chuva, Lua, Vento', 'Aqui Lua ficou no lugar de Sol. Ela foi para o começo.'],
      ],
      comoPensar:
        'Faça uma mudança por vez. Sem Sol: Chuva, Vento. Com Lua no começo: Lua, Chuva, Vento.',
    },
    {
      codigo: 'EF15CO01',
      tema: 'O jeito de guardar',
      enunciado:
        'O desenho mostra quatro jeitos de guardar informação. A biblioteca quer guardar o título, o autor e o ano de um livro. Que jeito serve melhor?',
      certa: 'Ficha: um campo para cada dado',
      erradas: [
        [
          'Lista: um livro depois do outro',
          'A lista guarda uma ordem. Aqui são três dados do mesmo livro, cada um com o seu nome.',
        ],
        [
          'Grade: um livro em cada casa',
          'A grade mostra em que lugar cada livro está. Não diz o autor nem o ano.',
        ],
        [
          'Rede: livros ligados por linhas',
          'A rede mostra ligações entre livros. Aqui os dados são de um livro só.',
        ],
      ],
      comoPensar:
        'São três dados diferentes da mesma coisa. Na ficha, cada dado tem um campo com nome: título, autor e ano.',
      desenho: jeitosDeGuardar,
    },
    {
      codigo: 'EF05CO05',
      outras: ['EF15CO06'],
      tema: 'As peças do computador',
      enunciado:
        'Dedé tira uma foto com o computador. A foto fica cinza e aparece para todos verem. Nada é salvo. Que peças fazem cada parte, nesta ordem?',
      certa: 'Câmera, processador, tela',
      erradas: [
        [
          'Câmera, disco, tela',
          'O disco guarda arquivos, e aqui nada é salvo. Quem muda a foto é o processador.',
        ],
        [
          'Tela, processador, câmera',
          'Está ao contrário: a imagem entra pela câmera e aparece na tela.',
        ],
        [
          'Microfone, processador, tela',
          'Pelo microfone entra som. A imagem entra por outra peça.',
        ],
      ],
      comoPensar:
        'Uma peça recebe, outra trabalha e outra mostra. A imagem entra pela câmera, o processador muda, e a tela mostra.',
      desenho: fotoNoComputador,
    },
    {
      codigo: 'EF05CO07',
      outras: ['EF15CO07'],
      tema: 'Quem organiza o aparelho',
      enunciado:
        'Dois programas pedem a impressora ao mesmo tempo. Os cartazes saem inteiros, um depois do outro, sem misturar. Quem cuida disso?',
      certa: 'O sistema operacional, que organiza os pedidos',
      erradas: [
        [
          'O processador, que desenha os dois cartazes',
          'O processador faz as contas. Quem decide a vez de cada pedido é o sistema.',
        ],
        [
          'O disco, que guarda os dois arquivos',
          'O disco guarda os arquivos, mas não escolhe quem imprime primeiro.',
        ],
        [
          'O primeiro programa, que manda no segundo',
          'Um programa não manda no outro. Os dois pedem a impressora ao sistema.',
        ],
      ],
      comoPensar:
        'Os programas não usam a impressora direto. Eles pedem ao sistema operacional, que põe os pedidos em fila.',
    },
    {
      codigo: 'EF15CO04',
      tema: 'Dividir e juntar',
      enunciado:
        'Uma equipe escreve os textos do jornal enquanto a outra faz os desenhos. A montagem junta as partes e só começa com tudo pronto. Em quantos dias o jornal fica pronto?',
      certa: 'Em 5 dias',
      erradas: [
        [
          'Em 8 dias',
          'Aqui os tempos foram somados: 3 + 4 + 1. Mas os textos e os desenhos são feitos ao mesmo tempo.',
        ],
        ['Em 7 dias', 'São 3 + 4, como se uma equipe esperasse a outra. E ainda falta a montagem.'],
        ['Em 4 dias', 'Em 4 dias as duas partes ficam prontas. Falta 1 dia para montar.'],
      ],
      comoPensar:
        'As duas equipes começam juntas. Em 4 dias tudo está pronto. Mais 1 dia de montagem: 5 dias.',
      desenho: tarefasDoJornal,
    },
    {
      codigo: 'EF04CO06',
      tema: 'Mostrar de um jeito claro',
      enunciado:
        'A turma vai explicar um jogo novo em uma apresentação de 3 quadros. Que jeito de montar ajuda mais quem assiste?',
      certa: 'Uma imagem do jogo e poucas palavras em cada quadro',
      erradas: [
        [
          'Todas as regras do jogo escritas no primeiro quadro',
          'Fica texto demais num quadro só. A letra diminui, e ninguém consegue ler.',
        ],
        [
          'Só imagens bonitas, sem nenhuma palavra',
          'As imagens chamam a atenção, mas não contam como se joga.',
        ],
        [
          'O mesmo quadro repetido três vezes',
          'Repetir o quadro não explica nada de novo sobre o jogo.',
        ],
      ],
      comoPensar:
        'Cada quadro explica uma parte. A imagem mostra, e as poucas palavras dizem o que olhar.',
    },
    {
      codigo: 'EF05CO011',
      tema: 'A ferramenta que combina',
      enunciado:
        'Quatro colegas moram em bairros diferentes e querem escrever a mesma história juntos, cada um no seu computador. Que ferramenta ajuda mais?',
      certa: 'Um editor de texto na internet, aberto por todos',
      erradas: [
        [
          'Um editor de texto salvo em um só computador',
          'Só quem está naquele computador consegue escrever.',
        ],
        [
          'Uma planilha com o número de páginas',
          'A planilha soma números. Aqui a tarefa é escrever junto.',
        ],
        [
          'Um mapa com o caminho até a escola',
          'O mapa mostra como chegar. A história continua sem lugar para ser escrita.',
        ],
      ],
      comoPensar:
        'A tarefa tem duas partes: escrever e fazer isso junto, de longe. O editor de texto na internet resolve as duas.',
    },
    {
      codigo: 'EF05CO10',
      tema: 'O trabalho mudou',
      enunciado:
        'Antes, o raio X saía em uma chapa, e alguém levava a chapa até a médica. Hoje a imagem vai pela internet, na hora. A equipe aprendeu a usar o programa que envia. O que mudou?',
      certa: 'O exame chega longe na hora, e a equipe aprendeu algo novo',
      erradas: [
        [
          'O exame chega longe na hora, e ninguém precisa da médica',
          'A imagem chega mais rápido, mas é a médica que entende o que ela mostra.',
        ],
        [
          'O exame demora mais, porque precisa viajar para longe',
          'A imagem chega na hora. Quem demorava era a chapa.',
        ],
        [
          'Nada, porque a médica continua olhando os exames',
          'Ela continua olhando, mas o jeito de receber e de enviar mudou.',
        ],
      ],
      comoPensar:
        'Procure as duas partes da mudança: o que ficou mais fácil (enviar o exame) e o que foi preciso aprender (usar o programa).',
    },
    {
      codigo: 'EF04CO04',
      tema: 'O mesmo combinado',
      enunciado:
        'Cada letra vira um número. Dedé quer escrever CABA e envia 3 1 2 1. Mas a tabela de Debinha é diferente, como mostra o desenho. O que ela lê?',
      certa: 'ACBC',
      erradas: [
        ['CABA', 'Era isso que Dedé queria escrever. Mas Debinha usa a tabela dela.'],
        ['BCAC', 'Na tabela de Debinha, 3 é A, e não B. Troque um número de cada vez.'],
        ['ACAC', 'O terceiro número é 2. Nas duas tabelas, 2 é a letra B.'],
      ],
      comoPensar:
        'Leia com a tabela de Debinha: 3 é A, 1 é C, 2 é B, 1 é C. Para a palavra chegar certa, as duas tabelas precisam ser iguais.',
      desenho: duasTabelas,
    },
    {
      codigo: 'EF15CO08',
      tema: 'A busca que acha',
      enunciado:
        'Dedé quer fazer um suco de manga sem açúcar e procura como se faz. Que busca ajuda mais?',
      certa: 'receita suco de manga sem açúcar',
      erradas: [
        [
          'manga',
          'Aparecem a fruta, a manga da camisa e muito mais. Falta dizer o que ele procura.',
        ],
        ['receita sem açúcar', 'Aparecem bolos, pães e outros sucos. Falta dizer que é de manga.'],
        ['qual é a fruta mais gostosa do mundo', 'Essa pergunta não fala de receita nem de suco.'],
      ],
      comoPensar:
        'Uma boa busca junta o que você quer (receita), de quê (suco de manga) e o detalhe importante (sem açúcar).',
    },
  ],
  inventor: [
    {
      codigo: 'EF06CO02',
      tema: 'Contar com uma condição',
      enunciado:
        'Um programa recebe as temperaturas 18, 25, 21, 31 e 22. A conta começa em 0 e aumenta 1 cada vez que a temperatura é menor que 24. O que ele mostra no fim?',
      certa: '3, a quantidade de temperaturas menores que 24',
      erradas: [
        [
          '61, a soma de 18, 21 e 22',
          'A conta aumenta 1 por vez. Ela não soma o valor das temperaturas.',
        ],
        [
          '5, a quantidade de temperaturas da lista',
          'O 25 e o 31 não passam na condição. Eles ficam de fora.',
        ],
        [
          '18, a menor temperatura da lista',
          'O programa não guarda as temperaturas. Ele conta quantas vezes a condição valeu.',
        ],
      ],
      comoPensar: 'São menores que 24: 18, 21 e 22. A conta aumenta três vezes e sai o número 3.',
      desenho: contaTemperaturas,
    },
    {
      codigo: 'EF07CO02',
      tema: 'Achar o erro do limite',
      enunciado:
        'Um programa deve mostrar os números de 10 até 1, como na largada de um foguete. Ele começa em 10, mostra o número e tira 1. Repete enquanto o número for maior que 1. O 1 não apareceu. O que mudar?',
      certa: 'Repetir enquanto o número for maior que 0',
      erradas: [
        [
          'Começar em 11, com a mesma repetição',
          'Aparece o 11, mas a repetição ainda para antes do 1.',
        ],
        [
          'Repetir enquanto o número for maior que 2',
          'A repetição para ainda mais cedo: o 2 também some.',
        ],
        ['Tirar 2 em cada volta', 'Assim aparecem 10, 8, 6, 4 e 2. O 1 continua de fora.'],
      ],
      comoPensar:
        'O erro está na hora de parar: com “maior que 1”, o 1 fica de fora. Com “maior que 0”, ele entra e o 0 não.',
      desenho: contagemDoFoguete,
    },
    {
      codigo: 'EF07CO04',
      tema: 'Caminho com menos paradas',
      enunciado:
        'No mapa, há ligações entre A e B, B e C, C e D, D e E, E e A, B e E. Todas servem nos dois sentidos. Qual caminho vai de C até A com menos paradas no meio?',
      certa: 'C, B, A',
      erradas: [
        [
          'C, D, E, A',
          'Esse caminho existe, mas tem duas paradas no meio: D e E. Por B, há só uma.',
        ],
        ['C, A', 'Não há ligação direta entre C e A.'],
        ['C, E, A', 'Não há ligação entre C e E.'],
      ],
      comoPensar: 'Saindo de C, dá para ir a B ou a D. Por B, a próxima ligação já chega a A.',
      desenho: mapaDeCinco,
    },
    {
      codigo: 'EF06CO07',
      outras: ['EF07CO06'],
      tema: 'Pacotes e o combinado do OK',
      enunciado:
        'Um áudio foi enviado em 6 pacotes numerados. O combinado é responder OK só quando o áudio estiver completo. Chegaram os pacotes 2, 6, 1, 3, 3 e 5. O que o destino faz?',
      certa: 'Fica com um 3, pede o pacote 4 e só depois responde OK',
      erradas: [
        [
          'Responde OK, porque já chegaram seis pacotes',
          'Foram seis entregas, mas o 3 veio repetido. Falta o 4.',
        ],
        [
          'Põe o 3 repetido no lugar do 4 e responde OK',
          'O trecho 3 tocaria duas vezes, e o trecho 4 se perderia.',
        ],
        [
          'Pede os seis pacotes de novo, para não errar',
          'Cinco já estão certos. Repetir todos gasta rede à toa.',
        ],
      ],
      comoPensar:
        'Os números mostram o que veio repetido e o que falta. O OK só vale com os seis pacotes diferentes.',
      desenho: pacotesDoAudio,
    },
    {
      codigo: 'EF06CO06',
      tema: 'Uma rotina para vários casos',
      enunciado:
        'Um programa desenha uma escada de 5 degraus. Outro desenha uma escada de 8 degraus. O resto dos dois é igual. Como fazer um programa só, que sirva para qualquer escada?',
      certa: 'Pedir quantos degraus a escada tem',
      erradas: [
        [
          'Desenhar sempre 13 degraus, a soma das duas',
          'Sairia uma escada só, sempre com 13. Ela não serve para quem quer 5 nem para quem quer 8.',
        ],
        [
          'Guardar um programa para cada escada',
          'Uma escada de 10 degraus precisaria de mais um programa.',
        ],
        ['Pedir a cor de cada degrau', 'A cor não diz quantos degraus desenhar.'],
      ],
      comoPensar:
        'Entre um caso e outro, só muda a quantidade de degraus. É ela que o programa precisa receber.',
      desenho: duasEscadas,
    },
    {
      codigo: 'EF07CO07',
      tema: 'Proteger a conta',
      enunciado:
        'Debinha recebeu esta mensagem: “Sua conta será apagada hoje. Digite a senha aqui para salvar.” O endereço não é o do jogo. O que fazer?',
      certa: 'Não digitar nada e abrir o site do jogo por conta própria',
      erradas: [
        [
          'Digitar a senha e trocar logo depois',
          'Quem fez a página já recebeu a senha e pode entrar antes da troca.',
        ],
        [
          'Digitar uma senha errada, só para testar a página',
          'A página continua falsa, e quem a fez descobre que alguém respondeu.',
        ],
        [
          'Mandar a mensagem aos amigos para eles conferirem',
          'O golpe chega a mais gente, e alguém pode digitar a senha.',
        ],
      ],
      comoPensar:
        'A pressa e o endereço trocado são sinais de golpe. Pelo site verdadeiro, ela vê se a conta tem mesmo algum problema.',
    },
    {
      codigo: 'EF07CO08',
      outras: ['EF06CO09'],
      tema: 'Conversar com quem discorda',
      enunciado:
        'Debinha quer deixar o mapa do jogo bem escuro. Dedé escreveu: “Assim não dá para jogar!”. Qual resposta de Debinha ajuda a conversa?',
      certa: '“Onde fica difícil ver? E se houver uma lanterna?”',
      erradas: [
        [
          '“Compre uma tela melhor e pare de reclamar.”',
          'A frase culpa Dedé e não olha para o problema que ele contou.',
        ],
        [
          '“O jogo é escuro porque eu fiz, e vai ficar assim.”',
          'Ela diz o que decidiu, mas não quer saber o que atrapalha Dedé.',
        ],
        [
          '“Está bem, então eu desisto do jogo.”',
          'Ninguém pediu isso. A conversa acaba sem uma solução para os dois.',
        ],
      ],
      comoPensar:
        'Ela pergunta o que atrapalha e já traz uma ideia. Assim o mapa pode continuar escuro, e Dedé consegue jogar.',
    },
    {
      codigo: 'EF07CO09',
      tema: 'Humilhação no grupo',
      enunciado:
        'Criaram uma página para zombar de um colega. Toda semana aparece uma publicação nova no grupo. O que fazer?',
      certa: 'Denunciar a página, apoiar o colega e avisar um adulto',
      erradas: [
        [
          'Seguir a página para descobrir quem comenta',
          'A página ganha mais público, e o colega continua exposto.',
        ],
        [
          'Comentar na página que o colega não merece isso',
          'A intenção é boa. Mas cada comentário faz a página aparecer para mais gente.',
        ],
        [
          'Esperar o colega pedir ajuda, para não se meter',
          'Quem sofre nem sempre consegue pedir. Enquanto isso, a humilhação continua.',
        ],
      ],
      comoPensar:
        'A denúncia ajuda a tirar a página do ar. O apoio mostra ao colega que ele não está sozinho, e o adulto cuida do resto.',
    },
    {
      codigo: 'EF07CO10',
      outras: ['EF06CO10'],
      tema: 'Consertar e descartar',
      enunciado:
        'A turma tem uma lanterna com a pilha vazando e um tablet lento, com a memória cheia. O que gasta menos material e não deixa lixo perigoso?',
      certa: 'Levar a pilha à coleta e liberar espaço no tablet',
      erradas: [
        [
          'Levar a pilha à coleta e comprar outro tablet',
          'A pilha foi ao lugar certo. Mas o tablet ainda serve, e fazer um novo gasta muito material.',
        ],
        [
          'Pôr a pilha no lixo comum e liberar espaço no tablet',
          'O tablet dura mais. Mas o líquido da pilha pode sujar o solo e a água.',
        ],
        [
          'Guardar a pilha na gaveta e comprar outro tablet',
          'A pilha continua vazando, e um tablet que serve fica parado.',
        ],
      ],
      comoPensar:
        'O tablet só precisa de espaço para continuar em uso. A pilha tem material perigoso e vai para a coleta própria.',
    },
    {
      codigo: 'EF06CO01',
      tema: 'O tipo de cada dado',
      enunciado:
        'Um aplicativo de corrida guarda três dados: a camisa 08, o tempo de 32 minutos e se a pessoa chegou ao fim. Qual é o tipo de cada um?',
      certa: 'Camisa: texto. Tempo: número. Chegou: sim ou não',
      erradas: [
        [
          'Camisa: número. Tempo: número. Chegou: texto',
          'A camisa 08 viraria 8. E “chegou” só tem dois valores: sim ou não.',
        ],
        [
          'Camisa: texto. Tempo: texto. Chegou: sim ou não',
          'O tempo entra em contas, como a média das corridas. Ele precisa ser número.',
        ],
        [
          'Camisa: número. Tempo: texto. Chegou: número',
          'Nenhum dos três está no tipo certo. Pense em qual deles entra em contas.',
        ],
      ],
      comoPensar:
        'Só o tempo entra em contas. A camisa serve para saber quem é, e “chegou” tem dois valores: sim ou não.',
    },
    {
      codigo: 'EF06CO05',
      tema: 'O que entra e o que sai',
      enunciado:
        'Um programa calcula quanto a turma vai pagar pelos lanches. Quem usa digita quantos lanches são e o preço de um. O que entra e o que sai?',
      certa: 'Entram dois números e sai um valor em reais',
      erradas: [
        [
          'Entra o valor total e sai o preço de um lanche',
          'Está trocado. O total é o que o programa calcula no fim.',
        ],
        [
          'Entra só o preço de um lanche e sai o total',
          'Só com o preço, o programa não sabe quantos lanches são.',
        ],
        [
          'Entram dois números e sai “sim” ou “não”',
          'A pergunta é quanto a turma vai pagar. A resposta precisa ser um valor.',
        ],
      ],
      comoPensar:
        'O programa recebe a quantidade e o preço. Ele multiplica os dois e responde com o total em reais.',
    },
    {
      codigo: 'EF06CO03',
      tema: 'Explicar a solução',
      enunciado:
        'Dedé quer saber quantas rodadas tiveram mais de 5 pontos. Qual explicação um colega consegue seguir sem perguntar nada?',
      certa: 'Comece em 0. Em cada rodada com mais de 5 pontos, some 1. Mostre a conta',
      erradas: [
        [
          'Comece em 0. Veja quais foram as rodadas boas, some 1 em cada uma. Mostre a conta',
          'Quem lê não sabe o que é uma rodada boa. Faltou dizer: mais de 5 pontos.',
        ],
        [
          'Comece em 0. Em cada rodada com mais de 5 pontos, some os pontos. Mostre a conta',
          'Assim aparece a soma dos pontos, e não a quantidade de rodadas.',
        ],
        [
          'Em cada rodada com mais de 5 pontos, some 1. Volte para 0 e mostre a conta',
          'Voltar para 0 antes de mostrar apaga a conta. Apareceria sempre 0.',
        ],
      ],
      comoPensar:
        'A explicação completa diz de onde a conta parte, quando ela aumenta e o que mostrar no fim.',
    },
    {
      codigo: 'EF06CO08',
      tema: 'A versão mais nova',
      enunciado:
        'Debinha quer mandar a versão mais nova da música em um arquivo menor, sem perder nada. A tabela mostra as versões. O que fazer?',
      certa: 'Compactar a versão 2 e enviar o pacote',
      erradas: [
        [
          'Compactar a versão 1 e enviar o pacote',
          'O pacote fica menor, mas a versão 1 é a antiga: parou em 10 de junho.',
        ],
        [
          'Cortar a versão 2 pela metade e enviar',
          'O arquivo fica menor, mas metade da música se perde.',
        ],
        [
          'Dar um nome mais curto à versão 2 e enviar',
          'O nome não muda o tamanho. Ela continua com 42 MB.',
        ],
      ],
      comoPensar:
        'A data mostra que a versão 2 é a mais nova. Compactar diminui o arquivo, e quem recebe consegue abrir a música inteira.',
      desenho: versoesDaMusica,
    },
    {
      codigo: 'EF07CO01',
      tema: 'A ficha certa na lista',
      enunciado:
        'O programa procura o código C9 nesta lista de fichas do campeonato. O que ele deve responder?',
      certa: '“Não há ficha com esse código”',
      erradas: [
        [
          '“0 pontos”',
          'Zero é a pontuação do Dedé, que está na lista. O código C9 nem aparece nela.',
        ],
        ['“9 pontos”', 'Esses pontos são da ficha C7. O 9 de C9 faz parte do código.'],
        [
          'Nada, e procurar de novo na mesma lista',
          'A lista acabou. Procurar outra vez nas mesmas fichas dá o mesmo resultado.',
        ],
      ],
      comoPensar:
        'O programa compara C9 com cada código: C2, C5 e C7. Nenhum é igual, e ele avisa que não achou.',
      desenho: fichasDoCampeonato,
    },
    {
      codigo: 'EF69CO10',
      tema: 'O caminho na internet',
      enunciado:
        'Debinha está em casa e pede uma página no tablet. Por onde o pedido passa, nesta ordem, até a página ser encontrada?',
      certa: 'Roteador da casa, provedor e servidor do site',
      erradas: [
        [
          'Provedor, roteador da casa e servidor do site',
          'O pedido sai da casa pelo roteador. Só depois chega ao provedor.',
        ],
        [
          'Servidor do site, provedor e roteador da casa',
          'Essa é a volta: a página sai do servidor e vem até a casa.',
        ],
        [
          'Roteador da casa e servidor do site, sem provedor',
          'O roteador é da casa. Quem liga a casa ao resto da internet é o provedor.',
        ],
      ],
      comoPensar:
        'O pedido vai de perto para longe: primeiro o roteador, depois o provedor e, no fim, o servidor que guarda a página.',
    },
    {
      codigo: 'EF06CO04',
      tema: 'Dividir em partes',
      enunciado:
        'Debinha vai fazer um programa de perguntas. Ele mostra a pergunta, confere a resposta e calcula a nota. Qual é o melhor jeito de trabalhar?',
      certa: 'Fazer e testar uma parte de cada vez e depois juntar',
      erradas: [
        [
          'Escrever tudo de uma vez e testar só no fim',
          'Se algo der errado, o erro pode estar em qualquer lugar do programa.',
        ],
        [
          'Dividir em partes e juntar sem testar nenhuma',
          'Uma parte com erro atrapalha as outras, e não dá para saber qual é.',
        ],
        [
          'Fazer só a parte da nota e deixar as outras de lado',
          'Sem pergunta e sem resposta conferida, não há nota para calcular.',
        ],
      ],
      comoPensar:
        'São três partes: perguntar, conferir e dar a nota. Testando cada uma, o erro aparece cedo e num lugar pequeno.',
    },
    {
      codigo: 'EF07CO05',
      tema: 'Reaproveitar uma parte pronta',
      enunciado:
        'Um jogo tem a parte “tocar som”, que recebe o nome do som. A largada usa essa parte com “apito”. Dedé quer um sino na chegada. O que fazer?',
      certa: 'Usar “tocar som” na chegada, com “sino”',
      erradas: [
        [
          'Trocar “apito” por “sino” na largada',
          'O sino tocaria na largada, e a chegada continuaria sem som.',
        ],
        [
          'Fazer uma parte nova só para o sino',
          'A parte pronta já toca qualquer som. A nova repetiria os mesmos passos.',
        ],
        [
          'Copiar a largada inteira para a chegada',
          'Viria junto o que só serve na largada, como o apito.',
        ],
      ],
      comoPensar:
        'A parte “tocar som” serve para os dois momentos. Só muda o nome do som que cada um informa.',
    },
    {
      codigo: 'EF69CO09',
      tema: 'Trabalhar ao mesmo tempo',
      enunciado:
        'Três máquinas corrigem 9 provas, 3 em cada uma. Cada prova leva 2 minutos, e as três começam juntas. No fim, uma só máquina soma as notas em 1 minuto. Em quanto tempo tudo termina?',
      certa: '7 minutos',
      erradas: [
        ['19 minutos', 'Essa é a conta de uma máquina sozinha: 9 vezes 2, mais 1.'],
        ['6 minutos', 'Faltou somar as notas. Isso só começa quando as três terminam.'],
        [
          '21 minutos',
          'As três trabalham ao mesmo tempo. O tempo de uma não se soma ao das outras.',
        ],
      ],
      comoPensar:
        'Cada máquina leva 3 vezes 2, que são 6 minutos, e as três acabam juntas. Depois, mais 1 para somar as notas. São 7.',
      desenho: tresMaquinas,
    },
    {
      codigo: 'EF07CO03',
      tema: 'Escolher o que guardar',
      enunciado:
        'O gráfico mostra a altura de uma planta em quatro semanas. O programa deve dizer entre quais semanas ela cresceu mais. O que ele precisa guardar?',
      certa: 'As quatro alturas, na ordem das semanas',
      erradas: [
        [
          'As quatro alturas, em qualquer ordem',
          'Fora de ordem, não dá para saber quanto ela cresceu de uma semana para a outra.',
        ],
        [
          'Só a altura da última semana',
          'Ela diz até onde a planta chegou, e não quando cresceu mais.',
        ],
        [
          'Só a diferença entre a última e a primeira',
          'De 4 a 15 são 11 centímetros ao todo. Falta saber quanto foi em cada semana.',
        ],
      ],
      comoPensar:
        'Com a lista em ordem, o programa compara as vizinhas: cresceu 3, depois 2 e depois 6. O maior salto foi da semana 3 para a 4.',
      desenho: alturasDaPlanta,
    },
    {
      codigo: 'EF07CO11',
      tema: 'Publicar para todos',
      enunciado:
        'Debinha fez uma página com um gráfico e uma foto tirada por outra pessoa. Um colega cego usa um programa que lê a tela em voz alta. O que falta?',
      certa: 'Um texto que explica o gráfico e o nome de quem tirou a foto',
      erradas: [
        [
          'Um gráfico bem maior e o nome de quem tirou a foto',
          'O nome está certo. Mas aumentar o gráfico não ajuda quem não enxerga.',
        ],
        [
          'Um texto que explica o gráfico e mais uma foto da horta',
          'O colega entende o gráfico. Mas a foto continua sem o nome de quem tirou.',
        ],
        [
          'Uma cor mais forte no gráfico e outra letra no título',
          'As duas mudanças são só para quem enxerga, e a foto continua sem o nome.',
        ],
      ],
      comoPensar:
        'O programa de leitura lê o texto que explica o gráfico. E o nome mostra de quem é a foto.',
    },
  ],
} as const satisfies Readonly<Record<string, readonly Questao[]>>
