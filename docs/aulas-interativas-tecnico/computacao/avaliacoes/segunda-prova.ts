import {
  duasTabelas,
  fichasDoRobo,
  fotoNoComputador,
  jeitosDeGuardar,
  mapaDoZoologico,
  tarefasDoJornal,
  telaDoX,
  trilhasDoParque,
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
} as const satisfies Readonly<Record<string, readonly Questao[]>>
