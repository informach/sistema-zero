import {
  alagamentos,
  arquivosDaEquipe,
  caixasDoRobo,
  chegadasNoEvento,
  chuvaDeQuatroSemanas,
  contaCalor,
  contaPontos,
  type Desenho,
  desenhoComEndereco,
  doisCombinados,
  doisComputadores,
  doisPisos,
  duasCopias,
  duasMaquinas,
  duasRotinas,
  escadaDeSomas,
  esperaNoPosto,
  fichaDoJogador,
  fichasDeLivros,
  filaPorTurno,
  gastoDaSala,
  geradorDeFormularios,
  graficoCortado,
  jeitosDeGuardar,
  leiturasDaEstufa,
  lugaresDasSalas,
  mapaDaFeira,
  mapaDeLigacoes,
  mesaDaTurma,
  modelosDeTablet,
  mostraAteCinco,
  noitesDeDede,
  pacotesDaFoto,
  plantaDaEscola,
  pontesDoBairro,
  portaoComTempo,
  quinzeCodigos,
  recadoComChaveDois,
  redeComTempos,
  redeDaCasa,
  roboEPorta,
  roboRepete,
  semSistema,
  tabletAberto,
  tarefasDaPagina,
  tarefasDoTeatro,
  telaDeNoveQuadrados,
  termoDoJogo,
  testesDaIdade,
  voltasComSino,
  vozNoComputador,
} from './desenhos'

/**
 * As questões dos encerramentos de Computação. Cada uma tem a habilidade principal (a que leva ao
 * jogo do "Treinar"), o tema curto que aparece na tela e um porquê para cada alternativa errada.
 * `outras` são as habilidades que a mesma situação também cobra.
 */
export type Questao = Readonly<{
  codigo: string
  outras?: readonly string[]
  tema: string
  enunciado: string
  certa: string
  /** A alternativa errada e o porquê dela, com o que está na questão. */
  erradas: readonly (readonly [string, string])[]
  comoPensar: string
  desenho?: Desenho
}>

export const questoes = {
  // O desafio da Faísca é jogo (`desafio-faisca.ts` tem os desenhos): o Zappy lê tudo.
  faisca: [
    {
      codigo: 'EF01CO03',
      tema: 'A ordem dos passos',
      enunciado:
        'Estes são os passos para plantar uma flor. Eles estão fora de ordem. Qual carta arruma os passos?',
      certa: 'Fazer o buraco, pôr a semente, cobrir com terra',
      erradas: [
        [
          'Pôr a semente, cobrir com terra, fazer o buraco',
          'Sem o buraco, a semente fica em cima da terra. O que vem antes dela?',
        ],
        [
          'Cobrir com terra, fazer o buraco, pôr a semente',
          'Assim a semente fica descoberta. Qual é o último passo?',
        ],
      ],
      comoPensar: 'Isso! Primeiro o buraco, depois a semente. A terra cobre no fim.',
    },
    {
      codigo: 'EF01CO07',
      tema: 'O que se pode contar',
      enunciado:
        'Num jogo, uma pessoa que você não conhece faz perguntas. O que você pode contar para ela?',
      certa: 'A cor de que você mais gosta',
      erradas: [
        ['A rua da sua casa', 'Quem você não conhece não pode saber onde você mora.'],
        ['A sua senha', 'A senha abre as suas coisas. Ela é segredo.'],
      ],
      comoPensar:
        'Isso! A cor não diz quem você é nem onde você mora. A senha e a casa são segredo.',
    },
    {
      codigo: 'EI03CO07',
      tema: 'Ligado e desligado',
      enunciado: 'A Debinha apertou o botão e a luz apagou. O que aconteceu com o brinquedo?',
      certa: 'Ele ficou desligado',
      erradas: [
        ['Ele virou outro brinquedo', 'É o mesmo brinquedo. Só a luz apagou.'],
        ['O botão dele sumiu', 'O botão continua lá. A Debinha acabou de apertar.'],
      ],
      comoPensar: 'Isso! É o mesmo brinquedo. Antes ele estava ligado. Agora está desligado.',
    },
    {
      codigo: 'EI03CO09',
      tema: 'Dois jeitos de tocar',
      enunciado:
        'Este sino toca de dois jeitos: com o dedo ou com a tecla da estrela. A tela não sente o dedo. Como o sino toca agora?',
      certa: 'Apertando a tecla da estrela',
      erradas: [
        ['Balançando a mesa', 'O sino não sente a mesa. Ele só conhece dois jeitos.'],
        ['Esperando um pouco', 'Esperar não toca o sino. Ele precisa de um dos dois jeitos.'],
      ],
      comoPensar: 'Isso! Um jeito não funciona. O outro continua funcionando.',
    },
    {
      codigo: 'EI03CO10',
      tema: 'A foto do colega',
      enunciado:
        'Você tirou uma foto com um colega. Ele pediu para guardar a foto. O que você faz?',
      certa: 'Guarda a foto no álbum',
      erradas: [
        ['Mostra a foto no mural', 'O colega pediu para guardar. A foto também é dele.'],
        [
          'Pede a outra pessoa para mostrar',
          'Se outra pessoa mostrar, todo mundo vê a foto do mesmo jeito.',
        ],
      ],
      comoPensar: 'Isso! O colega escolheu guardar. Você respeitou o pedido dele.',
    },
    {
      codigo: 'EI03CO11',
      tema: 'Hora da pausa',
      enunciado: 'Você brincou na tela. Agora os seus olhos estão cansados. O que ajuda?',
      certa: 'Parar e olhar para longe',
      erradas: [
        ['Chegar mais perto da tela', 'Bem perto da tela, os olhos cansam mais.'],
        [
          'Deixar a tela mais clara',
          'Com mais luz, os olhos continuam cansados. Eles pedem descanso.',
        ],
      ],
      comoPensar: 'Isso! Olhar para longe descansa os olhos.',
    },
  ],
  // Uma questão para cada habilidade do 2º e do 3º ano.
  explorador: [
    {
      codigo: 'EF02CO01',
      tema: 'O que o mapa mostra',
      enunciado:
        'Debinha vai fazer um mapa para os colegas acharem a sala de leitura. O que o mapa precisa mostrar?',
      certa: 'O caminho da entrada até a sala',
      erradas: [
        ['A cor da porta da sala', 'A cor não diz por onde andar para chegar.'],
        ['Quantas janelas a escola tem', 'As janelas não levam ninguém até a sala.'],
        ['O nome de quem fez o mapa', 'O nome é da autora. Ele não ajuda a chegar.'],
      ],
      comoPensar:
        'O mapa serve para chegar. Por isso, o caminho da entrada até a sala não pode faltar.',
      desenho: plantaDaEscola,
    },
    {
      codigo: 'EF02CO02',
      tema: 'Repetir os passos',
      enunciado: 'O robô repete 2 vezes estes passos: avance, vire. O que ele faz?',
      certa: 'Avance, vire, avance, vire',
      erradas: [
        [
          'Avance, avance, vire, vire',
          'Ele não termina um passo para começar o outro. Faz os dois e depois repete os dois.',
        ],
        ['Vire, avance, vire, avance', 'A ordem trocou. O primeiro passo é avance.'],
        ['Avance, vire', 'Assim ele fez uma vez só. O pedido é repetir 2 vezes.'],
      ],
      comoPensar: 'Cada repetição faz os dois passos, na mesma ordem.',
      desenho: roboRepete,
    },
    {
      codigo: 'EF02CO03',
      tema: 'Os comandos de cada máquina',
      enunciado:
        'Um robô de brinquedo só sabe andar e virar. Ele e a calculadora recebem o mesmo pedido: some 4 e 3. O que acontece?',
      certa: 'A calculadora mostra 7 e o robô não entende',
      erradas: [
        ['Os dois mostram 7', 'O robô só sabe andar e virar. Ele não tem o comando de somar.'],
        [
          'Os dois andam 7 passos',
          'A calculadora não anda. E o robô não recebeu um pedido de andar.',
        ],
        ['Nenhum dos dois consegue somar', 'A calculadora tem o comando de somar: 4 e 3 dão 7.'],
      ],
      comoPensar: 'Cada máquina segue os comandos que conhece. Somar é um comando da calculadora.',
    },
    {
      codigo: 'EF03CO01',
      tema: 'Verdadeiro ou falso',
      enunciado: 'Na mesa há 5 lápis e 2 borrachas. Qual frase é verdadeira?',
      certa: 'Não há 5 borrachas',
      erradas: [
        ['Há mais borrachas do que lápis', 'São 2 borrachas e 5 lápis. Há menos borrachas.'],
        ['Não há lápis na mesa', 'Há 5 lápis na mesa. Com o “não”, a frase ficou falsa.'],
        ['Há 5 borrachas', 'As borrachas são 2. Os lápis é que são 5.'],
      ],
      comoPensar:
        'Conte as borrachas: são 2. A frase “há 5 borrachas” é falsa. Com o “não”, ela fica verdadeira.',
      desenho: mesaDaTurma,
    },
    {
      codigo: 'EF03CO02',
      tema: 'Repetir até chegar',
      enunciado:
        'O robô precisa chegar à porta, mas ninguém sabe quantos passos faltam. Qual ordem funciona?',
      certa: 'Dê um passo de cada vez até tocar na porta',
      erradas: [
        ['Dê 3 passos e pare', 'Podem faltar mais de 3 passos. O robô pararia no meio do caminho.'],
        ['Dê passos e nunca pare', 'Falta o sinal de parar. Ele continuaria depois da porta.'],
        ['Vire para a porta e pare', 'Virar não tira o robô do lugar.'],
      ],
      comoPensar:
        'Quando a gente não sabe a quantidade, a ordem diz o sinal de parar: até tocar na porta.',
      desenho: roboEPorta,
    },
    {
      codigo: 'EF03CO03',
      tema: 'Dividir o trabalho',
      enunciado:
        'A turma vai gravar uma história em áudio. Qual jeito de dividir o trabalho ajuda mais?',
      certa: 'Escrever as falas, gravar cada parte e juntar',
      erradas: [
        [
          'Gravar tudo e escrever as falas depois',
          'As falas vêm antes. Sem elas, ninguém sabe o que dizer na gravação.',
        ],
        [
          'Escrever as falas e gravar sem combinar quem fala',
          'Falta dizer quem grava cada parte. Todos podem falar ao mesmo tempo.',
        ],
        [
          'Gravar cada parte e deixar as partes separadas',
          'Falta juntar. Em pedaços, ninguém ouve a história inteira.',
        ],
      ],
      comoPensar: 'Em partes pequenas, cada tarefa fica mais fácil. No fim, a turma junta tudo.',
    },
    {
      codigo: 'EF02CO04',
      tema: 'Peça ou programa',
      enunciado:
        'O tablet tem uma tela, um botão, uma caixinha de som e um programa de pintar. Qual deles é o software?',
      certa: 'O programa de pintar',
      erradas: [
        ['A tela', 'A tela é uma peça: dá para tocar nela. Peça é hardware.'],
        ['O botão de ligar', 'O botão é uma peça do aparelho. Peça é hardware.'],
        ['A caixinha de som', 'A caixinha é uma peça que toca o som. Peça é hardware.'],
      ],
      comoPensar:
        'O software é o programa, que dá as instruções. A tela, o botão e a caixinha de som são as peças, o hardware.',
      desenho: tabletAberto,
    },
    {
      codigo: 'EF03CO04',
      tema: 'O que o número conta',
      enunciado: 'Na tela da horta aparece só o número 6. O que falta para a gente entender?',
      certa: 'Dizer o que foi contado, como 6 tomates',
      erradas: [
        ['Dizer em que dia o 6 foi escrito', 'O dia ajuda, mas ainda falta saber: são 6 o quê?'],
        ['Escrever 6 e depois 7', 'O 7 sozinho também não diz o que foi contado.'],
        ['Escrever a palavra seis', '“Seis” diz o mesmo que 6. Ainda falta saber: seis o quê?'],
      ],
      comoPensar:
        'O 6 sozinho é um dado. Quando a gente diz o que ele conta, ele vira uma informação.',
    },
    {
      codigo: 'EF03CO05',
      tema: 'Cada coisa no seu formato',
      enunciado: 'Você quer guardar o canto de um passarinho para ouvir amanhã. O que você usa?',
      certa: 'Uma gravação de áudio',
      erradas: [
        ['Uma foto do passarinho', 'A foto guarda a imagem. Ela não tem som.'],
        ['Um desenho do passarinho', 'O desenho mostra como ele é. Ele não guarda o canto.'],
        ['Um texto sobre o canto', 'O texto guarda palavras. Amanhã não dá para ouvir o canto.'],
      ],
      comoPensar: 'A gravação de áudio guarda o som. A foto e o desenho guardam a imagem.',
    },
    {
      codigo: 'EF03CO06',
      tema: 'O que entra e o que sai',
      enunciado:
        'Você fala, e o computador escreve as palavras na tela. Qual peça recebeu a sua voz?',
      certa: 'O microfone',
      erradas: [
        ['A tela', 'A tela mostrou as palavras: ela é a saída. A voz entrou por outra peça.'],
        ['A impressora', 'A impressora põe no papel o que o computador manda. É saída.'],
        ['A caixa de som', 'A caixa de som toca o som para você. Ela não ouve a sua voz.'],
      ],
      comoPensar:
        'O microfone é a peça de entrada: ele manda a voz para o computador. A tela é a saída.',
    },
    {
      codigo: 'EF02CO05',
      tema: 'O aparelho e o lugar',
      enunciado:
        'Você vai andar no parque e quer olhar um mapa no caminho. Qual aparelho combina mais?',
      certa: 'O celular, que cabe no bolso',
      erradas: [
        ['O computador de mesa, que fica na tomada', 'No caminho do parque não há tomada.'],
        [
          'O tablet grande, que não cabe na mochila',
          'Você teria de levar o tablet na mão o passeio todo.',
        ],
        ['O notebook, que precisa de uma mesa', 'Andando, não há mesa para apoiar o notebook.'],
      ],
      comoPensar: 'O aparelho combina com o lugar. O celular vai junto no passeio e mostra o mapa.',
    },
    {
      codigo: 'EF02CO06',
      tema: 'Senha é segredo',
      enunciado:
        'Uma mensagem pede a senha do seu jogo e promete uma roupa nova para o personagem. O que você faz?',
      certa: 'Não mando e conto a um adulto de confiança',
      erradas: [
        ['Mando a senha, mas só uma vez', 'Uma vez já basta para a pessoa entrar na sua conta.'],
        ['Mando só o começo da senha', 'Com o começo, fica mais fácil descobrir o resto.'],
        [
          'Peço a senha da outra pessoa em troca',
          'A senha dela também é segredo. E a sua iria embora do mesmo jeito.',
        ],
      ],
      comoPensar:
        'Quem tem a senha entra na sua conta. Por isso, a senha não se manda, nem um pedacinho.',
    },
    {
      codigo: 'EF03CO07',
      tema: 'Palavras para a busca',
      enunciado:
        'Você quer saber em que época as tartarugas põem ovos. Quais palavras escrever na busca?',
      certa: 'tartaruga época ovos',
      erradas: [
        ['tartaruga desenho', 'A busca mostraria desenhos. Faltou falar dos ovos.'],
        ['ovos receita', 'A busca mostraria comida. Faltou falar das tartarugas.'],
        ['época de praia', 'A busca mostraria viagens. Faltaram a tartaruga e os ovos.'],
      ],
      comoPensar: 'As palavras mais importantes da pergunta ajudam a busca a achar a resposta.',
    },
    {
      codigo: 'EF03CO08',
      tema: 'O convite que todos entendem',
      enunciado: 'Sua prima ainda não sabe ler. Com qual convite ela entende o recado sem ajuda?',
      certa: 'Um áudio com a sua voz',
      erradas: [
        ['Um texto com letras bem grandes', 'As letras cresceram, mas ela ainda precisa ler.'],
        ['Uma lista curta com a hora e o lugar', 'A lista é curta, mas também é para ler.'],
        [
          'Uma foto da festa do ano passado',
          'A foto mostra outra festa. Ela não diz o dia nem a hora desta.',
        ],
      ],
      comoPensar:
        'Cada formato serve para um jeito de receber o recado. Quem não lê pode ouvir o áudio.',
    },
    {
      codigo: 'EF03CO09',
      tema: 'O que não vai para a internet',
      enunciado:
        'No canto do seu desenho aparece o endereço da casa de um colega. Você quer pôr o desenho no mural da internet. O que fazer?',
      certa: 'Apagar o endereço e perguntar ao colega antes',
      erradas: [
        [
          'Pôr assim mesmo, porque a letra é pequena',
          'Na internet, dá para aumentar a imagem e ler o endereço.',
        ],
        [
          'Cobrir o número da casa e deixar o nome da rua',
          'O nome da rua também mostra onde ele mora.',
        ],
        [
          'Mandar primeiro para o grupo da turma',
          'O grupo também não precisa saber onde ele mora. E alguém pode mandar para mais gente.',
        ],
      ],
      comoPensar:
        'O endereço conta onde a pessoa mora. Mesmo pequeno, um estranho pode ler e copiar.',
      desenho: desenhoComEndereco,
    },
  ],
  construtor: [
    {
      codigo: 'EF04CO01',
      outras: ['EF04CO02'],
      tema: 'Mapa e ficha',
      enunciado:
        'No mapa da feira, a letra diz a coluna e o número diz a linha. A linha 1 fica no alto. A banca de frutas está em B3 e vai andar uma casa para a direita e uma para baixo. O que muda na ficha dela?',
      certa: 'O lugar passa a ser C4',
      erradas: [
        [
          'O lugar passa a ser C2',
          'A letra está certa. Mas a linha 1 fica no alto: para baixo, o 3 vira 4.',
        ],
        ['O lugar passa a ser B4', 'Faltou andar para a direita: a coluna B vira C.'],
        ['O nome passa a ser C4', 'A banca continua com o nome Frutas. O que mudou foi o lugar.'],
      ],
      comoPensar:
        'Para a direita, a letra muda de B para C. Para baixo, o número muda de 3 para 4. Só o campo “lugar” muda.',
      desenho: mapaDaFeira,
    },
    {
      codigo: 'EF04CO03',
      outras: ['EF15CO02'],
      tema: 'Repetição dentro de repetição',
      enunciado:
        'O robô repete 4 vezes a mesma volta. Em cada volta, ele pula 3 vezes e depois toca o sino 1 vez. Quantos pulos e quantos toques do sino ele faz ao todo?',
      certa: '12 pulos e 4 toques',
      erradas: [
        [
          '12 pulos e 1 toque',
          'O sino está dentro da volta: ele toca 1 vez em cada uma das 4 voltas.',
        ],
        ['3 pulos e 4 toques', 'Os 3 pulos são de uma volta só. O robô faz 4 voltas.'],
        [
          '7 pulos e 4 toques',
          'Aqui o 4 e o 3 foram somados. São 3 pulos em cada uma das 4 voltas.',
        ],
      ],
      comoPensar:
        'Em cada volta há 3 pulos e 1 toque. Em 4 voltas: 4 vezes 3 são 12 pulos, e 4 vezes 1 são 4 toques.',
      desenho: voltasComSino,
    },
    {
      codigo: 'EF05CO03',
      outras: ['EF15CO03'],
      tema: 'E, OU e NÃO',
      enunciado:
        'A porta da oficina tem esta regra: se a pessoa tem ingresso OU pulseira, E a ficha NÃO está vencida, a porta abre. Senão, fica fechada. Para quem a porta abre?',
      certa: 'Só pulseira, com a ficha em dia',
      erradas: [
        [
          'Ingresso e pulseira, com a ficha vencida',
          'O E pede as duas partes. A ficha está vencida, então a porta fica fechada.',
        ],
        [
          'Só ingresso, com a ficha vencida',
          'O ingresso vale, mas a ficha está vencida. Falta a segunda parte da regra.',
        ],
        [
          'Sem ingresso nem pulseira, com a ficha em dia',
          'A ficha está em dia, mas falta ter pelo menos um dos dois: ingresso ou pulseira.',
        ],
      ],
      comoPensar:
        'Com o OU, basta um dos dois: a pulseira já serve. Com o E, a ficha também precisa estar em dia.',
    },
    {
      codigo: 'EF05CO02',
      tema: 'Outro caminho no mapa',
      enunciado:
        'As pontes ligam A e B, B e D, A e C, C e D. O carro da feira seguia a lista de paradas A, B, D. A ponte entre B e D fechou. Qual lista ainda leva de A até D?',
      certa: 'A, C, D',
      erradas: [
        ['A, B, D', 'Essa é a lista de antes. Ela usa a ponte entre B e D, que fechou.'],
        ['A, D', 'Não há ponte direta entre A e D.'],
        ['A, B, C, D', 'Não há ponte entre B e C.'],
      ],
      comoPensar:
        'Siga a lista parada por parada: entre uma e outra precisa haver uma ponte aberta. De A para C e de C para D, há.',
      desenho: pontesDoBairro,
    },
    {
      codigo: 'EF04CO05',
      outras: ['EF15CO05'],
      tema: 'Desenho em números',
      enunciado:
        'Debinha enviou os sinais 010 111 010 para uma tela de 3 linhas com 3 quadrados. O combinado é: 1 pinta e 0 deixa branco, linha por linha, de cima para baixo. Que desenho aparece?',
      certa: 'Um sinal de mais (+)',
      erradas: [
        ['Uma letra X', 'No X, a primeira linha seria 101, com os cantos pintados. Ela é 010.'],
        [
          'Um quadrado com o meio branco',
          'Nesse desenho, a primeira linha seria 111. Aqui só o do meio está pintado.',
        ],
        ['Só uma linha no meio', 'A linha do meio é 111, mas em cima e embaixo também há um 1.'],
      ],
      comoPensar:
        'Pinte linha por linha: em cima, só o do meio; no meio, os três; embaixo, só o do meio. Forma um sinal de mais.',
      desenho: telaDeNoveQuadrados,
    },
    {
      codigo: 'EF05CO06',
      tema: 'Onde o arquivo ficou',
      enunciado:
        'Júlio salvou o cartaz só no disco do computador da feira. Depois, ligou outro computador e não achou o cartaz. Por quê?',
      certa: 'O arquivo ficou guardado só no disco do primeiro',
      erradas: [
        [
          'O processador do primeiro apagou o arquivo',
          'O processador faz contas e segue os programas. Quem guarda é o disco, e o arquivo continua lá.',
        ],
        [
          'O segundo não tem o programa que abre o cartaz',
          'Sem o programa, o arquivo apareceria e não abriria. Aqui ele nem está no segundo computador.',
        ],
        [
          'O arquivo foi sozinho para a internet',
          'Ele foi salvo só no disco. Para ficar na internet, Júlio precisa enviar uma cópia.',
        ],
      ],
      comoPensar:
        'O disco guarda o arquivo dentro daquele computador. Para abrir em outro, é preciso enviar uma cópia pela internet.',
    },
    {
      codigo: 'EF04CO07',
      tema: 'Só o dado necessário',
      enunciado:
        'A turma quer saber quais transportes os estudantes usam para chegar à escola. O que a pesquisa deve registrar?',
      certa: 'Só o meio de transporte de cada um',
      erradas: [
        [
          'O transporte e o nome de cada um',
          'A pergunta é sobre os transportes. O nome não ajuda a responder e mostra quem é quem.',
        ],
        [
          'O transporte e a rua onde cada um mora',
          'A rua conta onde a pessoa mora, e a pesquisa não perguntou isso.',
        ],
        [
          'O transporte e uma foto de cada um',
          'A foto mostra quem respondeu. Para contar os transportes, ela não faz falta.',
        ],
      ],
      comoPensar:
        'Guarde só o que responde à pergunta. Dado que não foi guardado não se perde nem se espalha.',
    },
    {
      codigo: 'EF05CO08',
      outras: ['EF04CO08'],
      tema: 'Informação confiável',
      enunciado:
        'Uma mensagem sem autor diz que amanhã não tem feira. O site da feira, com a data de hoje, diz que tem. O que fazer?',
      certa: 'Confiar no site e não repassar a mensagem',
      erradas: [
        [
          'Repassar a mensagem para avisar todo mundo',
          'Ninguém sabe quem escreveu. Se for boato, você ajuda a espalhar.',
        ],
        [
          'Confiar na mensagem, que chegou depois',
          'Chegar depois não prova nada. O site tem dono e tem a data de hoje.',
        ],
        [
          'Contar quantas pessoas já compartilharam',
          'Muita gente também compartilha boato. O número não diz se é verdade.',
        ],
      ],
      comoPensar:
        'Procure quem publicou e quando. O site é de quem organiza a feira e foi atualizado hoje.',
    },
    {
      codigo: 'EF05CO09',
      outras: ['EF15CO09'],
      tema: 'Usar o que é de outra pessoa',
      enunciado:
        'Você quer publicar um cartaz com um desenho que achou na internet. O que precisa conferir antes?',
      certa: 'Se a licença deixa usar e se pede o nome do autor',
      erradas: [
        [
          'Se muitas pessoas já usaram o mesmo desenho',
          'Outras pessoas terem usado não dá licença a você.',
        ],
        [
          'Se dá para pôr o nome da turma no lugar do nome do autor',
          'O desenho continua sendo de quem fez. Trocar o nome esconde o autor.',
        ],
        [
          'Se a imagem fica boa no tamanho do cartaz',
          'Isso ajuda o cartaz a ficar bonito, mas não diz se você pode usar.',
        ],
      ],
      comoPensar:
        'Achar uma imagem na internet não dá licença para publicar. A licença diz o que pode e se é preciso dar o crédito.',
    },
    {
      codigo: 'EF05CO04',
      tema: 'Programa que decide',
      enunciado:
        'As caixas chegam nesta ordem: 3 kg, 8 kg, 5 kg e 6 kg. O robô segue o programa do desenho. Quais caixas vão para o carrinho?',
      certa: 'As de 8 kg e 6 kg',
      erradas: [
        [
          'As de 8 kg, 5 kg e 6 kg',
          'A de 5 kg não passa: ela pesa 5 kg, e o programa pede mais de 5 kg.',
        ],
        [
          'Só a de 8 kg',
          'O programa repete o teste para cada caixa da fila. Ainda faltam duas depois dela.',
        ],
        [
          'As de 3 kg e 5 kg',
          'Essas não pesam mais de 5 kg. Pelo “senão”, elas vão para a prateleira.',
        ],
      ],
      comoPensar:
        'Faça o teste caixa por caixa. 3: não. 8: sim. 5: não, porque 5 não é mais que 5. 6: sim.',
      desenho: caixasDoRobo,
    },
    {
      codigo: 'EF05CO01',
      tema: 'A lista que muda',
      enunciado:
        'A fila da oficina está guardada nesta lista: Dedé, Zappy, Júlio. Primeiro, Debinha entrou no fim da fila. Depois, o primeiro da fila foi atendido e saiu. Como ficou a lista?',
      certa: 'Zappy, Júlio, Debinha',
      erradas: [
        [
          'Dedé, Zappy, Júlio, Debinha',
          'Debinha entrou no fim, certo. Mas falta tirar quem já foi atendido.',
        ],
        ['Debinha, Zappy, Júlio', 'Debinha entrou no fim da fila, e não no começo.'],
        ['Dedé, Zappy, Debinha', 'Aqui quem saiu foi Júlio. Quem é atendido é o primeiro da fila.'],
      ],
      comoPensar:
        'Faça uma mudança por vez. Com Debinha no fim: Dedé, Zappy, Júlio, Debinha. Sem o primeiro: Zappy, Júlio, Debinha.',
    },
    {
      codigo: 'EF15CO01',
      tema: 'O jeito de guardar',
      enunciado:
        'O desenho mostra quatro jeitos de guardar informação. A turma quer guardar quais barracas têm caminho direto entre si. Que jeito serve melhor?',
      certa: 'Rede: barracas ligadas por linhas',
      erradas: [
        [
          'Ficha: um campo para cada dado',
          'A ficha guarda os dados de uma barraca só, como o nome e o preço. O caminho é entre duas.',
        ],
        [
          'Lista: uma barraca depois da outra',
          'A lista guarda uma ordem. Duas barracas seguidas na lista podem não ter caminho entre elas.',
        ],
        [
          'Grade: uma barraca em cada casa',
          'A grade guarda o lugar de cada barraca. Estar ao lado não quer dizer que há caminho.',
        ],
      ],
      comoPensar:
        'O que precisa ficar guardado é a ligação entre duas barracas. Na rede, cada barraca é um ponto e cada caminho é uma linha.',
      desenho: jeitosDeGuardar,
    },
    {
      codigo: 'EF05CO05',
      outras: ['EF15CO06'],
      tema: 'As peças do computador',
      enunciado:
        'No karaokê da feira, a voz entra no computador, fica mais grossa e sai bem alta. Nada é salvo. Que peças fazem cada parte, nesta ordem?',
      certa: 'Microfone, processador, alto-falante',
      erradas: [
        [
          'Microfone, disco, alto-falante',
          'O disco guarda arquivos, e aqui nada é salvo. Quem muda a voz é o processador.',
        ],
        [
          'Alto-falante, processador, microfone',
          'Está ao contrário: o som entra pelo microfone e sai pelo alto-falante.',
        ],
        [
          'Teclado, processador, tela',
          'Pelo teclado entram letras, e na tela aparecem imagens. A voz usa outras peças.',
        ],
      ],
      comoPensar:
        'Uma peça recebe, outra trabalha e outra mostra. A voz entra pelo microfone, o processador muda, e o alto-falante toca.',
      desenho: vozNoComputador,
    },
    {
      codigo: 'EF05CO07',
      outras: ['EF15CO07'],
      tema: 'Quem organiza o aparelho',
      enunciado:
        'O computador da feira liga, mas o sistema operacional estragou. A tela, o teclado e o disco estão bons. O que acontece quando Júlio tenta abrir o jogo?',
      certa: 'O jogo não abre, porque falta o sistema',
      erradas: [
        [
          'O jogo abre, porque todas as peças estão boas',
          'Peça boa não basta. Quem entrega a tela e o teclado ao jogo é o sistema.',
        ],
        [
          'O jogo abre, porque ele mesmo comanda as peças',
          'O jogo pede a tela e o som ao sistema. Sozinho, ele não comanda as peças.',
        ],
        [
          'O jogo não abre, porque o disco apagou tudo',
          'O disco está bom, e o jogo continua guardado nele. O que falta é o sistema.',
        ],
      ],
      comoPensar:
        'O sistema operacional abre os programas e organiza as peças para eles. Sem ele, o jogo não consegue usar a tela nem o teclado.',
      desenho: semSistema,
    },
    {
      codigo: 'EF15CO04',
      tema: 'Dividir e juntar',
      enunciado:
        'Duas equipes vão preparar um teatro de bonecos. O ensaio junta as partes e só começa com tudo pronto. Que plano termina mais cedo?',
      certa: 'Cenário e bonecos ao mesmo tempo, depois o ensaio',
      erradas: [
        [
          'Cenário, depois os bonecos, depois o ensaio',
          'Dá certo, mas uma equipe fica parada esperando a outra: 2 + 3 + 1 são 6 dias.',
        ],
        [
          'Cenário, bonecos e ensaio ao mesmo tempo',
          'O ensaio precisa do cenário e dos bonecos prontos. Ele não pode começar junto.',
        ],
        [
          'Ensaio primeiro, depois cenário e bonecos',
          'No primeiro dia ainda não há bonecos nem cenário para ensaiar.',
        ],
      ],
      comoPensar:
        'Cada equipe cuida de uma parte. Em 3 dias as duas partes ficam prontas. Mais 1 dia de ensaio: 4 dias.',
      desenho: tarefasDoTeatro,
    },
    {
      codigo: 'EF04CO06',
      tema: 'Mostrar de um jeito claro',
      enunciado:
        'Debinha tirou uma foto da mesma planta por dia, durante 20 dias. Ela quer fazer um vídeo que mostre a planta crescendo. Como montar?',
      certa: 'As fotos em ordem, com o dia escrito',
      erradas: [
        [
          'Só a foto do último dia, com uma música',
          'Assim aparece a planta grande, mas ninguém vê como ela cresceu.',
        ],
        [
          'As fotos misturadas, com uma música alegre',
          'Fora de ordem, a planta cresce e encolhe. Quem assiste não entende.',
        ],
        [
          'Um texto comprido que conta o que aconteceu',
          'Quem assiste lê sobre a planta, mas não vê a mudança. As fotos mostram melhor.',
        ],
      ],
      comoPensar:
        'Pense no que a pessoa precisa ver. As fotos em ordem mostram a mudança, e o dia escrito mostra o tempo que passou.',
    },
    {
      codigo: 'EF05CO011',
      tema: 'A ferramenta que combina',
      enunciado:
        'A equipe do suco anotou quantos copos vendeu em cada hora. Ela quer saber o total e a hora em que vendeu mais. Que ferramenta ajuda mais?',
      certa: 'Planilha, que soma e compara números',
      erradas: [
        [
          'Editor de texto, que corrige as palavras',
          'Dá para escrever os números nele, mas a soma e a comparação ficam por sua conta.',
        ],
        [
          'Editor de imagem, que muda as cores',
          'Ele serve para desenhos e fotos. Não soma nem compara números.',
        ],
        [
          'Gravador de voz, que guarda a fala',
          'Para achar a maior venda, seria preciso ouvir tudo de novo e anotar.',
        ],
      ],
      comoPensar: 'Olhe para a tarefa: somar e comparar números. É isso que a planilha faz.',
    },
    {
      codigo: 'EF05CO10',
      tema: 'O trabalho mudou',
      enunciado:
        'Antes, as pessoas do correio liam o endereço de cada carta para separar todas. Hoje uma máquina lê e separa quase todas. Quando a letra está borrada, uma pessoa lê. O que mudou?',
      certa: 'A máquina repete a leitura, e a pessoa resolve o que ela não lê',
      erradas: [
        [
          'A máquina lê tudo, e ninguém mais trabalha com as cartas',
          'As cartas borradas ainda são lidas por pessoas. O trabalho mudou, mas não acabou.',
        ],
        [
          'Nada, porque as cartas continuam chegando nas casas',
          'As cartas chegam, mas o jeito de separar é outro.',
        ],
        [
          'As pessoas passaram a conferir de novo todas as cartas',
          'Elas leem só as borradas. As outras, a máquina já separou.',
        ],
      ],
      comoPensar:
        'Compare o antes e o depois. A parte que se repete ficou com a máquina. O caso difícil continua com uma pessoa.',
    },
    {
      codigo: 'EF04CO04',
      tema: 'O mesmo combinado',
      enunciado:
        'Dedé envia 1 0 1 para acender as duas luzes das pontas. Mas o celular de Debinha usa o combinado contrário. O que aparece na tela dela?',
      certa: 'Só a luz do meio acesa',
      erradas: [
        [
          'As duas luzes das pontas acesas',
          'Era isso que Dedé queria. Mas, no celular de Debinha, 1 apaga.',
        ],
        ['As três luzes acesas', 'Na tela dela, só o 0 acende. E só há um 0 nos sinais.'],
        ['Nenhuma luz acesa', 'O 0 do meio acende na tela dela.'],
      ],
      comoPensar:
        'Leia com o combinado de Debinha: 1 apaga, 0 acende, 1 apaga. Para a mensagem chegar certa, os dois aparelhos precisam do mesmo combinado.',
      desenho: doisCombinados,
    },
    {
      codigo: 'EF15CO08',
      tema: 'A busca que acha',
      enunciado:
        'Debinha quer saber a que horas a biblioteca do bairro abre no sábado. Que busca ajuda mais?',
      certa: 'horário biblioteca do bairro sábado',
      erradas: [
        [
          'biblioteca',
          'Aparecem bibliotecas do mundo todo. Faltam o bairro e o que ela quer saber.',
        ],
        [
          'quero ler muitos livros legais',
          'Essa frase não diz de que lugar ela fala nem que procura um horário.',
        ],
        [
          'horário de sábado',
          'Aparece o horário de qualquer lugar: do ônibus, do cinema, da loja.',
        ],
      ],
      comoPensar:
        'Uma boa busca junta o que você quer saber (horário), de que lugar (biblioteca do bairro) e quando (sábado).',
    },
  ],
  inventor: [
    {
      codigo: 'EF06CO02',
      tema: 'Contar com uma condição',
      enunciado:
        'Um programa recebe os pontos 2, 7, 4 e 9. A conta começa em 0 e aumenta 1 cada vez que o ponto é maior que 5. O que ele mostra no fim?',
      certa: '2, a quantidade de pontos maiores que 5',
      erradas: [
        ['16, a soma de 7 e 9', 'A conta aumenta 1 por vez. Ela não soma o valor dos pontos.'],
        [
          '4, a quantidade de pontos da lista',
          'Só o 7 e o 9 passam na condição. O 2 e o 4 ficam de fora.',
        ],
        [
          '9, o maior ponto da lista',
          'O programa não guarda os pontos. Ele guarda quantas vezes a condição valeu.',
        ],
      ],
      comoPensar:
        'Entram os quatro pontos. Só 7 e 9 são maiores que 5, então a conta aumenta duas vezes. Sai o número 2.',
      desenho: contaPontos,
    },
    {
      codigo: 'EF07CO02',
      tema: 'Achar o erro do limite',
      enunciado:
        'Um programa deve mostrar os números de 1 a 5. Ele começa em 1, mostra o número e soma 1. Repete enquanto o número for menor que 5. O 5 não apareceu. O que mudar?',
      certa: 'Repetir enquanto o número for menor ou igual a 5',
      erradas: [
        [
          'Começar em 0, com a mesma repetição',
          'Aparece o 0, mas a repetição ainda para antes do 5.',
        ],
        ['Começar em 2 e repetir enquanto for menor que 6', 'O 5 aparece, mas o 1 some.'],
        ['Somar 2 em cada volta', 'Assim aparecem só 1 e 3. O 5 continua de fora.'],
      ],
      comoPensar:
        'O erro está na hora de parar: com “menor que 5”, o 5 fica de fora. Com “menor ou igual a 5”, ele entra e o 6 não.',
      desenho: mostraAteCinco,
    },
    {
      codigo: 'EF07CO04',
      tema: 'Caminho com menos paradas',
      enunciado:
        'No mapa, há ligações entre A e B, B e C, A e D, D e E, E e C. Todas servem nos dois sentidos. Qual caminho vai de D até C com menos paradas no meio?',
      certa: 'D, E, C',
      erradas: [
        [
          'D, A, B, C',
          'Esse caminho existe, mas tem duas paradas no meio: A e B. Por E, há só uma.',
        ],
        ['D, C', 'Não há ligação direta entre D e C.'],
        ['D, B, C', 'Não há ligação entre D e B.'],
      ],
      comoPensar: 'Saindo de D, dá para ir a A ou a E. Por E, a próxima ligação já chega a C.',
      desenho: mapaDeLigacoes,
    },
    {
      codigo: 'EF06CO07',
      outras: ['EF07CO06'],
      tema: 'Pacotes e o combinado do OK',
      enunciado:
        'Uma foto foi enviada em 5 pacotes numerados. O combinado é responder OK só quando a foto estiver completa. Chegaram os pacotes 4, 1, 5 e 2. O que o destino faz?',
      certa: 'Pede o pacote 3 e só depois responde OK',
      erradas: [
        [
          'Monta na ordem 4, 1, 5, 2 e responde OK',
          'A ordem certa é a dos números, e falta o pacote 3.',
        ],
        [
          'Responde OK e espera o pacote 3',
          'O OK diz que está completo. Quem enviou não vai mandar mais nada.',
        ],
        ['Pede os 5 pacotes de novo', 'Quatro já chegaram. Repetir todos gasta rede à toa.'],
      ],
      comoPensar:
        'Os números mostram o que falta e a ordem de montar. O OK só vale quando os cinco chegaram.',
      desenho: pacotesDaFoto,
    },
    {
      codigo: 'EF06CO06',
      tema: 'Uma rotina para vários casos',
      enunciado:
        'Um programa pinta um piso com 3 fileiras de 4 peças. Outro pinta um piso com 5 fileiras de 6 peças. O resto dos dois é igual. Como fazer um programa só, que sirva para qualquer piso?',
      certa: 'Pedir quantas fileiras e quantas peças em cada uma',
      erradas: [
        [
          'Guardar um programa para cada tamanho de piso',
          'Sempre pode aparecer um tamanho novo, e faltaria mais um programa.',
        ],
        [
          'Pintar sempre 5 fileiras com 6 peças em cada uma',
          'No piso menor, sobrariam fileiras e peças.',
        ],
        [
          'Pedir só o total de peças do piso',
          'Com 12 peças, o piso pode ter 3 fileiras de 4 ou 2 fileiras de 6. Falta saber a forma.',
        ],
      ],
      comoPensar:
        'O que muda de um piso para outro vira um valor que o programa recebe. O jeito de pintar fica num lugar só.',
      desenho: doisPisos,
    },
    {
      codigo: 'EF07CO07',
      tema: 'Proteger a conta',
      enunciado:
        'Um aviso diz que alguém entrou na sua conta em um aparelho desconhecido. Você abriu o site oficial e viu que é verdade. O que fazer primeiro?',
      certa: 'Encerrar essa sessão e criar uma senha nova',
      erradas: [
        [
          'Trocar por uma senha que você já usa em outro site',
          'Se essa senha também vazou, a pessoa entra de novo.',
        ],
        [
          'Esperar para ver se acontece outra vez',
          'Enquanto você espera, a sessão desconhecida continua aberta.',
        ],
        [
          'Apagar o aviso e continuar usando a conta',
          'Sem o aviso, você só deixa de ver. A pessoa continua na conta.',
        ],
      ],
      comoPensar:
        'Primeiro, tire quem entrou. Depois, feche a porta com uma senha nova e com a confirmação em duas etapas.',
    },
    {
      codigo: 'EF07CO08',
      outras: ['EF06CO09'],
      tema: 'Conversar com quem discorda',
      enunciado:
        'Dedé quer contagem de tempo no jogo. No grupo, Debinha escreveu: “O tempo estraga tudo!”. Qual resposta de Dedé ajuda a conversa?',
      certa: '“O que atrapalha você? E se der para desligar?”',
      erradas: [
        [
          '“Quem sabe jogar não tem medo do tempo.”',
          'A frase fala de Debinha, e não da ideia. A conversa vira briga.',
        ],
        [
          '“Vamos votar agora e acabar com isso.”',
          'O voto decide, mas ninguém ouviu o que incomoda Debinha.',
        ],
        [
          '“Tudo bem, façam do jeito de vocês.”',
          'Parece gentil, mas encerra a conversa sem combinar nada.',
        ],
      ],
      comoPensar:
        'Perguntar o motivo mostra respeito, e uma proposta nova dá chance de atender aos dois.',
    },
    {
      codigo: 'EF07CO09',
      tema: 'Humilhação no grupo',
      enunciado: 'Todo dia, um grupo recebe montagens que humilham a mesma pessoa. O que fazer?',
      certa: 'Não repassar, guardar a prova e contar a um adulto',
      erradas: [
        [
          'Sair do grupo e não falar com ninguém',
          'Você para de ver, mas a pessoa continua sendo humilhada.',
        ],
        ['Repassar para mostrar como isso é errado', 'Cada repasse leva a montagem a mais gente.'],
        ['Fazer uma montagem de quem começou', 'Vira outra humilhação, e o problema cresce.'],
      ],
      comoPensar:
        'Sem repasse, a montagem para em você. Com a prova, o adulto consegue pedir a retirada e apoiar a pessoa.',
    },
    {
      codigo: 'EF07CO10',
      outras: ['EF06CO10'],
      tema: 'Consertar e descartar',
      enunciado:
        'O celular ainda funciona, mas a bateria dura pouco. O que gasta menos material e não deixa lixo perigoso?',
      certa: 'Trocar a bateria e levar a velha à coleta',
      erradas: [
        [
          'Trocar a bateria e pôr a velha no lixo comum',
          'O celular dura mais, mas a bateria no lixo comum pode vazar e pegar fogo.',
        ],
        [
          'Comprar outro e levar este à coleta',
          'A coleta ajuda. Mas fazer um celular inteiro gasta muito mais do que uma bateria.',
        ],
        [
          'Comprar outro e guardar este na gaveta',
          'Gasta um celular novo, e o material deste fica parado.',
        ],
      ],
      comoPensar:
        'Consertar aproveita quase tudo o que já foi fabricado. A bateria velha vai para a coleta de eletrônicos.',
    },
    {
      codigo: 'EF06CO01',
      tema: 'O tipo de cada dado',
      enunciado:
        'O jogo guarda quatro dados de cada jogador: código 0042, pontos 120, vidas 3 e “passou de fase”: sim. Qual deles parece número, mas deve ser guardado como texto?',
      certa: 'O código, que só identifica o jogador',
      erradas: [
        [
          'Os pontos, porque mudam durante a partida',
          'Os pontos mudam com contas de somar. Por isso eles são guardados como número.',
        ],
        [
          'As vidas, porque são sempre um número pequeno',
          'Ser pequeno não muda o tipo. Perder uma vida é uma conta: 3 menos 1.',
        ],
        [
          '“Passou de fase”, porque só pode ser sim ou não',
          'Esse dado nem parece número. Ele tem um tipo próprio: sim ou não.',
        ],
      ],
      comoPensar:
        'Número serve para fazer conta. Ninguém soma códigos, e o 0042 guardado como número viraria 42.',
      desenho: fichaDoJogador,
    },
    {
      codigo: 'EF06CO05',
      tema: 'O que entra e o que sai',
      enunciado:
        'Um programa responde se a turma cabe no ônibus. Quem usa digita quantos alunos vão e quantos lugares o ônibus tem. O que entra e o que sai?',
      certa: 'Entram dois números e sai “sim” ou “não”',
      erradas: [
        [
          'Entra “sim” ou “não” e saem dois números',
          'Está trocado. Os números chegam antes, e a resposta aparece depois da comparação.',
        ],
        [
          'Entram dois números e sai quantos ônibus faltam',
          'O programa só compara alunos e lugares. Ele não conta ônibus.',
        ],
        [
          'Entra só o número de alunos e sai “sim” ou “não”',
          'Sem o número de lugares, não há com o que comparar.',
        ],
      ],
      comoPensar:
        'Entrada é o que o programa recebe: dois números. Saída é o que ele responde: se cabe, sim ou não.',
    },
    {
      codigo: 'EF06CO03',
      tema: 'Explicar a solução',
      enunciado:
        'Debinha quer somar só os pontos das rodadas 1, 3 e 5. Qual explicação um colega consegue seguir sem perguntar nada?',
      certa: 'Comece em 0, some os pontos das rodadas 1, 3 e 5 e mostre o total',
      erradas: [
        [
          'Olhe todas as rodadas com calma, some os pontos certos e mostre o total',
          'Quem lê não sabe quais são os pontos certos. Faltou dizer as rodadas.',
        ],
        [
          'Comece em 0, some 1, 3 e 5 e mostre o total no fim',
          'Assim a conta soma o número das rodadas, e não os pontos. Daria sempre 9.',
        ],
        [
          'Comece em 0 e some os pontos das rodadas 1, 3 e 5, uma de cada vez',
          'A conta é feita, mas ninguém vê o resultado. Faltou mostrar o total.',
        ],
      ],
      comoPensar:
        'Uma explicação completa diz de onde começar, o que somar e o que mostrar no fim.',
    },
    {
      codigo: 'EF06CO08',
      tema: 'A versão mais nova',
      enunciado:
        'Dedé tem duas cópias do arquivo mapa.txt. A tabela mostra os dados de cada uma. Ele quer continuar da versão mais nova. Qual deve abrir?',
      certa: 'A do tablet, que foi alterada por último',
      erradas: [
        [
          'A da nuvem, que tem o tamanho maior',
          'Maior não quer dizer mais nova. A cópia da nuvem é de 3 de maio.',
        ],
        [
          'A da nuvem, porque lá fica sempre a mais nova',
          'A cópia da nuvem só muda quando alguém envia de novo. Essa parou em 3 de maio.',
        ],
        [
          'Qualquer uma, porque o nome é igual',
          'O nome é igual, mas a data e o tamanho mostram que as duas são diferentes.',
        ],
      ],
      comoPensar: 'A data diz quando cada cópia mudou. O dia 8 de maio vem depois do dia 3.',
      desenho: duasCopias,
    },
    {
      codigo: 'EF07CO01',
      tema: 'A ficha certa na lista',
      enunciado:
        'A biblioteca guarda os livros nesta lista de fichas. Dedé quer mudar o lugar do livro “O Mapa” que está na estante 5. Como o programa acha a ficha certa?',
      certa: 'Procurando o código L19',
      erradas: [
        [
          'Procurando o título “O Mapa”',
          'Duas fichas têm esse título. O programa pararia na primeira, a da estante 2.',
        ],
        [
          'Indo sempre para a posição 2',
          'Hoje ela está ali. Se entrar um livro novo antes, a posição muda.',
        ],
        [
          'Mudando a estante em todas as fichas',
          'O livro “Marés” e o outro “O Mapa” também sairiam do lugar.',
        ],
      ],
      comoPensar:
        'O código é diferente em cada ficha. Com ele, o programa acha uma só, mesmo com títulos iguais.',
      desenho: fichasDeLivros,
    },
    {
      codigo: 'EF69CO10',
      tema: 'O caminho na internet',
      enunciado:
        'Em casa, nenhum site abre: nem no tablet, nem no computador. Mas os dois ainda trocam arquivos entre si, passando pelo roteador. Onde procurar a falha?',
      certa: 'Na ligação da casa com o provedor',
      erradas: [
        ['No tablet', 'O computador tem o mesmo problema. A falha não é de um aparelho só.'],
        [
          'No servidor de um dos sites',
          'Um servidor parado derruba o site dele. Aqui nenhum site abre.',
        ],
        [
          'Na ligação dos aparelhos com o roteador',
          'Os arquivos ainda passam por ele. Essa parte está funcionando.',
        ],
      ],
      comoPensar:
        'O que ainda funciona ajuda a achar a falha: dentro de casa a rede funciona. O problema está na saída para a internet.',
      desenho: redeDaCasa,
    },
    {
      codigo: 'EF06CO04',
      tema: 'Dividir em partes',
      enunciado:
        'Um jogo tem três partes separadas: mover o carrinho, contar os pontos e tocar os sons. O carrinho anda, os sons tocam, mas o placar soma errado. O que fazer?',
      certa: 'Consertar e testar só a parte que conta os pontos',
      erradas: [
        [
          'Refazer as três partes desde o começo',
          'Duas partes já funcionam. Refazer tudo dá trabalho e pode criar erros novos.',
        ],
        [
          'Juntar as três partes em uma só e testar de novo',
          'Tudo junto, fica mais difícil saber onde está o erro do placar.',
        ],
        [
          'Desligar a parte dos sons e testar de novo',
          'O som não mexe no placar. A soma continuaria errada.',
        ],
      ],
      comoPensar:
        'Com o problema dividido em partes, dá para testar uma de cada vez. O erro está só na parte dos pontos.',
    },
    {
      codigo: 'EF07CO05',
      tema: 'Reaproveitar uma parte pronta',
      enunciado:
        'Dedé fez a parte “contar pontos” e já testou. Ela recebe o valor em que a conta começa. No jogo de Debinha, a conta começa em 10. O que ela faz?',
      certa: 'Usa a parte de Dedé e informa o valor 10',
      erradas: [
        [
          'Copia os passos e escreve o 10 na cópia',
          'Funciona hoje. Mas, se acharem um erro, terão de consertar nas duas cópias.',
        ],
        [
          'Escreve outra parte para contar, desde o começo',
          'Ela teria de fazer e testar de novo o que já está pronto.',
        ],
        [
          'Pede para Dedé trocar o começo da parte dele por 10',
          'O jogo de Dedé também usa essa parte e passaria a contar errado.',
        ],
      ],
      comoPensar:
        'A parte pronta recebe o valor do começo. Cada jogo informa o seu, e os passos ficam num lugar só.',
    },
    {
      codigo: 'EF69CO09',
      tema: 'Trabalhar ao mesmo tempo',
      enunciado:
        'Duas máquinas preparam 8 fotos, 4 em cada uma. Cada foto leva 3 segundos, e as duas começam juntas. No fim, uma só máquina junta tudo em 2 segundos. Em quanto tempo o álbum fica pronto?',
      certa: '14 segundos',
      erradas: [
        ['26 segundos', 'Essa é a conta de uma máquina sozinha: 8 vezes 3, mais 2.'],
        ['12 segundos', 'Faltou juntar as fotos. Essa parte só começa quando as duas terminam.'],
        ['13 segundos', 'Metade de 26 não serve. Juntar as fotos é trabalho de uma máquina só.'],
      ],
      comoPensar:
        'As duas trabalham ao mesmo tempo: 4 vezes 3 são 12 segundos. Depois, mais 2 para juntar. São 14.',
      desenho: duasMaquinas,
    },
    {
      codigo: 'EF07CO03',
      tema: 'Escolher o que guardar',
      enunciado:
        'O gráfico mostra a chuva de quatro semanas. O programa deve avisar quando a média for menor que 20 e dizer em que semana choveu mais. O que ele precisa guardar?',
      certa: 'Uma lista com as quatro medidas',
      erradas: [
        [
          'Só a soma das quatro medidas',
          'Com a soma, 72, dá para achar a média. Mas não dá para dizer em que semana choveu mais.',
        ],
        [
          'Só a maior das quatro medidas',
          'Ela diz quanto choveu na semana mais chuvosa. Falta o resto para calcular a média.',
        ],
        [
          'Só a medida da última semana',
          'Com uma medida, não há média nem comparação entre as semanas.',
        ],
      ],
      comoPensar:
        'Com a lista, o programa soma 72, divide por 4 e acha 18: o aviso liga. Ele também acha o 30 na semana 2.',
      desenho: chuvaDeQuatroSemanas,
    },
    {
      codigo: 'EF07CO11',
      tema: 'Publicar para todos',
      enunciado:
        'Dedé fez um vídeo sobre a horta com números que pegou de um site. Uma colega surda vai assistir. O que falta antes de publicar?',
      certa: 'Legenda nas falas e o nome do site dos números',
      erradas: [
        [
          'Música de fundo e o nome do site dos números',
          'O nome do site está certo. Mas a música não ajuda quem não ouve.',
        ],
        [
          'Legenda nas falas e mais efeitos nas imagens',
          'A legenda ajuda. Mas ninguém fica sabendo de onde vieram os números.',
        ],
        [
          'Letras maiores no título e uma cor mais forte',
          'Muda a aparência. As falas e a origem dos números continuam faltando.',
        ],
      ],
      comoPensar:
        'Com a legenda, quem não ouve acompanha as falas. Com o nome do site, quem assiste pode conferir os números.',
    },
  ],
  arquiteto: [
    {
      codigo: 'EF08CO01',
      tema: 'Função que chama a si mesma',
      enunciado:
        'A função soma(n) segue duas regras. soma(0) vale 0. Para os outros números, soma(n) vale n mais soma(n\u00a0−\u00a01). Quanto vale soma(4)?',
      certa: '10',
      erradas: [
        ['7', 'Aqui só entraram 4 e 3. A função continua descendo: faltam 2, 1 e 0.'],
        ['4', 'O 4 é só a primeira parcela. Falta somar o resultado de soma(3).'],
        ['24', 'Aqui os números foram multiplicados. A regra manda somar.'],
      ],
      comoPensar:
        'Desça até a parada e suba somando: soma(0) = 0, soma(1) = 1, soma(2) = 3, soma(3) = 6 e soma(4) = 10.',
      desenho: escadaDeSomas,
    },
    {
      codigo: 'EF08CO03',
      outras: ['EF08CO02'],
      tema: 'Procurar numa lista',
      enunciado:
        'Os 15 códigos de ingresso estão em ordem. Para achar um código, o programa abre o do meio, descarta a metade onde ele não pode estar e repete. Quantos códigos ele abre, no máximo?',
      certa: '4',
      erradas: [
        ['15', 'Isso é abrir um por um. Aqui, cada abertura descarta cerca de metade.'],
        ['8', 'O 8º é o do meio, o primeiro que ele abre. Depois sobram só 7 para procurar.'],
        ['3', 'Com 3 aberturas, dá para procurar em até 7 códigos. Com 15, pode faltar uma.'],
      ],
      comoPensar:
        'Depois da 1ª abertura sobram 7. Depois da 2ª, 3. Depois da 3ª, 1. A 4ª abre o último.',
      desenho: quinzeCodigos,
    },
    {
      codigo: 'EF09CO03',
      tema: 'Estados e eventos',
      enunciado:
        'O portão começa fechado. O botão abre o portão e começa a contar 10 segundos. Se o botão for apertado com o portão aberto, a contagem recomeça. Alguém aperta no segundo 0 e no segundo 6. Quando o portão fecha?',
      certa: 'No segundo 16',
      erradas: [
        [
          'No segundo 10',
          'Seria assim com um toque só. O toque do segundo 6 fez a contagem recomeçar.',
        ],
        [
          'No segundo 6',
          'No segundo 6, o portão está aberto. O botão recomeça a contagem e não fecha.',
        ],
        [
          'No segundo 20',
          'A segunda contagem não espera a primeira terminar. Ela começa no segundo 6.',
        ],
      ],
      comoPensar:
        'No segundo 0, ele abre. No 6, a contagem volta ao começo. Faltam 10 segundos: 6 + 10 = 16.',
      desenho: portaoComTempo,
    },
    {
      codigo: 'EF08CO05',
      outras: ['EF69CO09'],
      tema: 'Trabalho em paralelo',
      enunciado:
        'Somar uma planilha leva 8 minutos em um computador. Ela foi dividida em duas metades iguais, e dois computadores somam ao mesmo tempo. Juntar os dois resultados leva 1 minuto. Quanto tempo leva ao todo?',
      certa: '5 minutos',
      erradas: [
        ['4 minutos', 'As metades levam 4 minutos. Falta o minuto de juntar os resultados.'],
        [
          '9 minutos',
          'Aqui as duas metades foram feitas uma depois da outra. Elas rodam ao mesmo tempo.',
        ],
        ['8 minutos', 'É o tempo de um computador só. Com dois, cada um faz metade.'],
      ],
      comoPensar:
        'Cada metade leva 4 minutos, e as duas rodam juntas. Depois vem 1 minuto para juntar: 4 + 1 = 5.',
      desenho: doisComputadores,
    },
    {
      codigo: 'EF09CO01',
      outras: ['EF08CO06', 'EF69CO10'],
      tema: 'Rota mais rápida na rede',
      enunciado:
        'Os dados vão de A até D. Os trechos levam: A a B, 4 milissegundos; B a D, 5; A a C, 2; C a D, 9. Qual é a rota mais rápida e o que acontece se o trecho de B a D cair?',
      certa: 'A, B, D. Se cair, os dados vão por A, C, D',
      erradas: [
        [
          'A, C, D. Se cair, nada muda',
          'O trecho de A a C é curto, mas a rota toda leva 2 + 9 = 11. Por B, leva 9.',
        ],
        [
          'A, B, D. Se cair, os dados não chegam',
          'A rota está certa. Mas há outro caminho: por C, os dados chegam em 11.',
        ],
        [
          'A, C, D. Se cair, os dados vão por A, B, D',
          'A rota por B é a que cai. E por C leva 11, mais do que 9.',
        ],
      ],
      comoPensar:
        'Some a rota inteira: por B, 4 + 5 = 9; por C, 2 + 9 = 11. Com mais de um caminho, a rede desvia da falha.',
      desenho: redeComTempos,
    },
    {
      codigo: 'EF09CO04',
      outras: ['EF08CO10'],
      tema: 'Programa malicioso',
      enunciado:
        'Debinha abriu um arquivo que chegou por mensagem. Logo depois, o computador começou a mandar o mesmo arquivo aos contatos dela, sozinho. O que fazer primeiro?',
      certa: 'Tirar o computador da rede e pedir ajuda',
      erradas: [
        ['Apagar as mensagens que saíram e continuar', 'O programa segue em ação e manda outras.'],
        [
          'Confiar no antivírus, que está atualizado',
          'O antivírus pode não conhecer esse programa. O computador já mostrou que algo está errado.',
        ],
        [
          'Abrir o arquivo de novo para ver o que ele faz',
          'Abrir de novo dá outra chance ao programa malicioso.',
        ],
      ],
      comoPensar:
        'Fora da rede, o programa não alcança outras pessoas. Depois, quem cuida do computador faz a limpeza.',
    },
    {
      codigo: 'EF08CO11',
      tema: 'Pesquisa que representa todos',
      enunciado:
        'A pesquisa A ouviu 500 sócios de um clube. A pesquisa B ouviu 100 pessoas sorteadas em todos os bairros. Qual representa melhor a cidade?',
      certa: 'B, porque o sorteio alcançou todos os bairros',
      erradas: [
        [
          'A, porque ouviu cinco vezes mais pessoas',
          'São muitas pessoas de um lugar só. Elas mostram a opinião do clube.',
        ],
        [
          'As duas juntas, porque somam 600 pessoas',
          'Os 500 do clube ainda pesariam mais do que os 100 sorteados.',
        ],
        [
          'Nenhuma: seria preciso ouvir a cidade toda',
          'Com sorteio em todos os bairros, uma parte já mostra bem o todo.',
        ],
      ],
      comoPensar:
        'Antes de olhar quantas pessoas, olhe quem são elas. Um grupo só não fala pela cidade.',
    },
    {
      codigo: 'EF09CO09',
      tema: 'Autorização de uso',
      enunciado:
        'Debinha aparece em um vídeo da escola. A autorização dela vale só para mostrar o vídeo dentro da escola. Agora a escola quer publicar na internet. O que fazer antes?',
      certa: 'Cortar a parte dela ou pedir nova autorização',
      erradas: [
        [
          'Publicar, porque ela já autorizou o vídeo',
          'Ela autorizou dentro da escola. Na internet, muito mais gente vê.',
        ],
        ['Publicar e tirar o nome dela da legenda', 'O rosto também mostra quem é a pessoa.'],
        [
          'Publicar agora e pedir a autorização depois',
          'Depois de publicado, o vídeo pode ser copiado. O pedido vem antes.',
        ],
      ],
      comoPensar:
        'A autorização vale para o uso combinado. Mudou o uso, precisa de outra autorização.',
    },
    {
      codigo: 'EF09CO10',
      tema: 'Para que o texto foi feito',
      enunciado:
        'Uma página parece reportagem e elogia um produto. O que ajuda a descobrir se é um anúncio?',
      certa: 'Ver quem pagou e procurar outra fonte',
      erradas: [
        ['Ver se tem data e nome de jornal', 'Um anúncio também pode pôr data e nome de jornal.'],
        [
          'Ver se muita gente compartilhou',
          'O número mostra o alcance, e não quem pagou pelo texto.',
        ],
        ['Ver se o texto está bem escrito', 'Um anúncio bem escrito continua sendo um anúncio.'],
      ],
      comoPensar:
        'Quem pagou mostra para que o texto existe. Outra fonte, que não vende o produto, mostra se o elogio é verdade.',
    },
    {
      codigo: 'EF08CO07',
      outras: ['EF69CO11'],
      tema: 'Corrigir um boato',
      enunciado:
        'Um colega repassou no grupo que a festa da escola foi cancelada. No site da escola, a festa está confirmada. Qual mensagem de Debinha corrige o boato com respeito?',
      certa: '“A festa está confirmada. Está no site da escola: veja aqui.”',
      erradas: [
        [
          '“Que mentira! Quem repassa uma coisa dessas nem pensa antes.”',
          'A frase ataca o colega e não diz qual é a informação certa.',
        ],
        [
          '“Gente, acho que essa festa ainda vai acontecer, sim. Calma!”',
          'É gentil, mas “acho” não ajuda ninguém a conferir. Falta dizer onde está a informação.',
        ],
        [
          '“Repassem para todos: a festa está confirmada, podem confiar!”',
          'Pede repasse sem mostrar de onde veio. Foi assim que o boato correu.',
        ],
      ],
      comoPensar:
        'Uma boa correção diz o que é verdade, mostra onde conferir e não ataca quem errou.',
    },
    {
      codigo: 'EF69CO03',
      outras: ['EF69CO02'],
      tema: 'Da descrição ao programa',
      enunciado:
        'A descrição pede: “No fim do dia, mostre uma vez quantas medidas passaram de 30 graus.” Com as medidas 28, 31 e 33, o programa do desenho mostrou 0, 1 e 2. O que mudar?',
      certa: 'Tirar “Mostre CONTA” da repetição e pôr depois dela',
      erradas: [
        [
          'Pôr “CONTA começa em 0” dentro da repetição',
          'A conta voltaria a 0 em cada medida. O programa mostraria 0, 1 e 1.',
        ],
        [
          'Trocar “Se passou de 30” por “Se passou de 32”',
          'A conta pularia o 31, que também passou de 30. E ainda apareceriam três números.',
        ],
        [
          'Tirar “Mostre CONTA” da repetição e pôr antes dela',
          'Antes da repetição, nenhuma medida foi lida. O programa mostraria só o 0.',
        ],
      ],
      comoPensar:
        'O programa conta certo, mas mostra a conta em cada volta. A descrição pede um número só, no fim: 2.',
      desenho: contaCalor,
    },
    {
      codigo: 'EF69CO05',
      outras: ['EF69CO01'],
      tema: 'O que entra, o que sai e o tipo',
      enunciado:
        'A tabela mostra o que entrou e o que saiu em quatro testes de um programa. Qual descrição combina com todos eles?',
      certa: 'Entra um número e sai “sim” só quando ele é até 15',
      erradas: [
        [
          'Entra um número e sai “sim” só quando ele é par',
          'Com 16, que é par, saiu “não”. E com 15, que é ímpar, saiu “sim”.',
        ],
        [
          'Entra “sim” ou “não” e sai a idade de uma pessoa',
          'Está trocado. O número está na coluna do que entrou.',
        ],
        [
          'Entra um número e sai outro número, sempre menor',
          'A saída não é um número. Ela é um valor lógico: “sim” ou “não”.',
        ],
      ],
      comoPensar:
        'Primeiro, veja o tipo de cada coluna: entra número e sai valor lógico. Depois, ache a regra que vale nas quatro linhas.',
      desenho: testesDaIdade,
    },
    {
      codigo: 'EF69CO04',
      outras: ['EF69CO06'],
      tema: 'Dividir e reaproveitar',
      enunciado:
        'Para cada sala, o programa da mostra lê os inscritos, calcula as vagas e avisa quem ficou de fora. A tabela mostra os lugares de duas salas. Como fazer um programa que sirva para qualquer sala?',
      certa: 'Três partes, e a que calcula recebe o número de lugares',
      erradas: [
        [
          'Três partes, e a que calcula usa sempre 30 lugares',
          'Na sala verde cabem 20. O programa aceitaria 10 pessoas a mais.',
        ],
        [
          'Um programa para cada sala, com os lugares escritos nele',
          'Cada sala nova pediria outra cópia, e um conserto teria de ser feito em todas.',
        ],
        [
          'Três partes, e cada uma delas lê os inscritos de novo',
          'Ler de novo não resolve o que muda de uma sala para outra: os lugares.',
        ],
      ],
      comoPensar:
        'Cada parte cuida de uma coisa. O que muda de sala para sala, o número de lugares, entra como valor da função.',
      desenho: lugaresDasSalas,
    },
    {
      codigo: 'EF08CO04',
      outras: ['EF09CO02'],
      tema: 'Dados para resolver um problema',
      enunciado:
        'Uma equipe quer descobrir em que hora o ar fica pior perto da escola. Dois sensores, em lugares diferentes, medem de hora em hora. O que guardar em cada medida?',
      certa: 'O lugar, a hora e o valor medido',
      erradas: [
        [
          'Só o valor medido, na ordem em que chegar',
          'Sem a hora, não dá para dizer quando o ar piorou.',
        ],
        [
          'Só a média do dia de cada um dos sensores',
          'A média junta o dia todo e esconde a pior hora.',
        ],
        [
          'O lugar, o valor e o nome de quem mediu',
          'Falta a hora, que é o que a equipe quer descobrir. O nome não ajuda.',
        ],
      ],
      comoPensar:
        'Comece pela pergunta: em que hora? Cada medida precisa do valor, da hora e do lugar de onde veio.',
    },
    {
      codigo: 'EF69CO07',
      outras: ['EF09CO05'],
      tema: 'Recado em pacotes e cifrado',
      enunciado:
        'Um recado foi cifrado com a chave 2: cada letra andou duas casas para a frente no alfabeto. Depois, ele viajou em três pacotes numerados, que chegaram na ordem do desenho. Qual era a palavra?',
      certa: 'ESCOLA',
      erradas: [
        [
          'COESLA',
          'As letras estão certas, mas você seguiu a ordem de chegada. Quem manda é o número do pacote.',
        ],
        [
          'IWGSPE',
          'Aqui as letras andaram mais duas casas para a frente. Para abrir o recado, é preciso voltar.',
        ],
        ['FTDPMB', 'Aqui cada letra voltou só uma casa. A chave é 2.'],
      ],
      comoPensar:
        'Monte pelos números: GU, EQ, NC. Depois, volte duas casas em cada letra: G vira E, U vira S.',
      desenho: recadoComChaveDois,
    },
    {
      codigo: 'EF69CO08',
      tema: 'Guardar e recuperar arquivos',
      enunciado:
        'O e-mail aceita arquivos de até 10 MB. A equipe precisa enviar a última versão feita por Helena, e ela tem de abrir igual do outro lado. O que fazer?',
      certa: 'Compactar o A sem perda e enviar',
      erradas: [
        ['Enviar o B, que é o mais novo e já cabe', 'O B é do dia 9, mas quem fez foi Júlio.'],
        [
          'Enviar o C, que é de Helena e já cabe',
          'O C é de Helena, mas é do dia 3. O A, do dia 8, é mais novo.',
        ],
        [
          'Baixar a qualidade do A até ele caber',
          'Assim ele cabe, mas parte do arquivo se perde e não volta igual.',
        ],
      ],
      comoPensar:
        'Quem fez e o dia mostram a versão certa: o A. Compactado sem perda, ele fica com 9 MB, cabe no e-mail e volta igual.',
      desenho: arquivosDaEquipe,
    },
    {
      codigo: 'EF09CO07',
      outras: ['EF09CO08'],
      tema: 'Tecnologia para todos',
      enunciado:
        'Agora só dá para marcar consulta no posto pelo aplicativo. Duas pessoas que atendiam ficaram sem função, e parte do bairro não tem internet. Qual proposta cuida dos dois problemas?',
      certa: 'Treinar as duas para marcar consultas de quem não tem internet',
      erradas: [
        [
          'Trocar o aplicativo por outro mais bonito e muito mais rápido',
          'Quem não tem internet continua de fora, e as duas pessoas, sem função.',
        ],
        [
          'Pôr internet grátis na praça e seguir só com o aplicativo',
          'O sinal ajuda parte do bairro. Mas as duas pessoas continuam sem função.',
        ],
        [
          'Pagar um curso para as duas e seguir só com o aplicativo',
          'O curso ajuda as duas. Mas quem não tem internet continua sem marcar consulta.',
        ],
      ],
      comoPensar:
        'Separe os dois problemas: quem ficou sem acesso e quem ficou sem função. A boa proposta responde aos dois.',
    },
    {
      codigo: 'EF69CO12',
      tema: 'Vida útil dos aparelhos',
      enunciado:
        'A escola quer usar tablets por 6 anos. A tabela mostra quanto dura cada modelo e quanto material se gasta para fabricar um. Uma bateria nova, de 10 kg de material, faz o B durar mais 3 anos. O que gasta menos material nos 6 anos?',
      certa: 'O B, com uma bateria nova depois de 3 anos',
      erradas: [
        [
          'O A, que gasta menos material em cada aparelho',
          'Em 6 anos seriam três aparelhos: 3 vezes 40 dá 120 kg.',
        ],
        [
          'O C, que dura os 6 anos sem nenhum conserto',
          'São 90 kg. O B com bateria nova gasta menos: 55 mais 10 dá 65 kg.',
        ],
        [
          'O B, com outro aparelho igual depois de 3 anos',
          'Dois aparelhos B gastam 110 kg. A bateria nova gasta só 10 kg.',
        ],
      ],
      comoPensar:
        'Compare os 6 anos inteiros, e não um aparelho: A, 120 kg; C, 90 kg; B com bateria nova, 65 kg.',
      desenho: modelosDeTablet,
    },
    {
      codigo: 'EF09CO06',
      tema: 'Um problema da cidade em dados',
      enunciado:
        'Um ponto de ônibus alaga quando chove. O site da cidade mostra a chuva e os avisos de alagamento de cada mês. Em março, a equipe limpou os bueiros. Que proposta os dados apoiam?',
      certa: 'Limpar os bueiros todo mês e continuar medindo',
      erradas: [
        [
          'Esperar a época do ano em que chove bem menos',
          'Em março choveu quase igual, e os avisos caíram. Não foi a chuva que mudou.',
        ],
        [
          'Parar de anotar os avisos, porque o problema acabou',
          'Ainda houve 3 avisos. Sem anotar, ninguém saberia se o problema voltou.',
        ],
        [
          'Mudar o ponto de lugar sem mexer nos bueiros',
          'A água continuaria na rua. Os avisos caíram quando os bueiros foram limpos.',
        ],
      ],
      comoPensar:
        'A chuva quase não mudou nos três meses. O que mudou em março foi a limpeza, e os avisos caíram de 11 para 3.',
      desenho: alagamentos,
    },
    {
      codigo: 'EF08CO09',
      outras: ['EF08CO08'],
      tema: 'O que o aplicativo pede',
      enunciado:
        'O desenho mostra três partes do termo de uso de um jogo. Qual mudança protege mais quem joga e deixa o jogo funcionar igual?',
      certa: 'Na parte 2, não guardar a localização',
      erradas: [
        [
          'Na parte 1, não guardar mais os pontos',
          'Os pontos não mostram quem você é nem onde está. E o jogo perderia o seu avanço.',
        ],
        [
          'Na parte 2, só avisar que ela é guardada',
          'O aviso já está escrito. A localização continuaria indo para outras empresas.',
        ],
        [
          'Na parte 3, não pedir mais o e-mail',
          'O e-mail tem um uso explicado. Sem ele, não daria para recuperar a conta.',
        ],
      ],
      comoPensar:
        'Para cada dado, faça duas perguntas: o jogo precisa dele? O que ele revela? A localização revela sua rotina, e o jogo funciona sem ela.',
      desenho: termoDoJogo,
    },
  ],
  visionario: [
    {
      codigo: 'EM13CO01',
      tema: 'Reaproveitar uma função',
      enunciado:
        'Três telas de um aplicativo usam a mesma regra para conferir datas. A regra vai mudar. Como evitar que as telas fiquem diferentes?',
      certa: 'Pôr a regra em uma função que as três chamam',
      erradas: [
        [
          'Copiar a regra nova em cada uma das três telas',
          'São três cópias. Esquecer uma já cria a diferença.',
        ],
        [
          'Anotar em um documento onde está cada cópia',
          'O documento ajuda a achar, mas cada cópia ainda precisa ser mudada.',
        ],
        [
          'Mudar primeiro a tela que as pessoas mais usam',
          'Até alguém mudar as outras duas, elas seguem a regra antiga.',
        ],
      ],
      comoPensar: 'Com a regra em um lugar só, uma mudança vale para as três telas.',
    },
    {
      codigo: 'EM13CO03',
      tema: 'O custo de uma busca',
      enunciado:
        'Uma busca usa uma lista em ordem. A cada rodada, ela descarta metade dos itens que restam. Se a lista passar de 1.000 para 2.000 itens, quantas rodadas a mais ela pode precisar?',
      certa: 'No máximo 1',
      erradas: [
        [
          'O dobro das rodadas de antes',
          'O dobro valeria para ler item por item. Aqui, uma rodada já descarta 1.000.',
        ],
        [
          'Mais 1.000, uma por item novo',
          'A busca não abre todos os itens. Cada rodada elimina metade de uma vez.',
        ],
        [
          'Nenhuma, porque a lista está em ordem',
          'A ordem permite descartar metade, mas há o dobro de itens para reduzir.',
        ],
      ],
      comoPensar:
        'A primeira rodada descarta metade dos 2.000. Sobram 1.000, e daí em diante é como antes.',
    },
    {
      codigo: 'EM13CO06',
      outras: ['EM13CO15'],
      tema: 'Comparar aplicativos',
      enunciado:
        'Dois aplicativos fazem a mesma tarefa. Um carrega mais rápido, mas é difícil de usar só com o teclado. Que teste ajuda a escolher para a escola?',
      certa: 'Medir o tempo e observar a tarefa com e sem mouse',
      erradas: [
        [
          'Medir o tempo de quem usa mouse nos dois',
          'Quem usa só o teclado fica fora do teste, e é aí que há dificuldade.',
        ],
        [
          'Perguntar à turma qual dos dois parece mais moderno',
          'Parecer moderno não mostra se a pessoa termina a tarefa.',
        ],
        [
          'Comparar quantas linhas de código cada um tem',
          'O tamanho do código não mostra o tempo nem a facilidade de uso.',
        ],
      ],
      comoPensar:
        'São duas qualidades diferentes: rapidez e acesso. O teste precisa medir as duas, na tarefa de verdade.',
    },
    {
      codigo: 'EM13CO07',
      tema: 'Por que a rede falha',
      enunciado:
        'A aula por vídeo trava quando muita gente envia arquivos grandes. A suspeita é que os envios lotam a rede. Qual teste confere essa suspeita?',
      certa: 'Repetir a mesma chamada com e sem os envios',
      erradas: [
        [
          'Reiniciar o roteador e ver se a chamada melhora',
          'Muda outra coisa. Se melhorar, não dá para saber se a causa eram os envios.',
        ],
        [
          'Comparar as chamadas de duas salas diferentes',
          'As salas têm outras diferenças. O teste não isola os envios.',
        ],
        [
          'Medir o tamanho dos arquivos enviados',
          'O tamanho não mostra o que aconteceu com a chamada.',
        ],
      ],
      comoPensar:
        'Mude só o que você quer testar e deixe o resto igual. Assim, a diferença vem dos envios.',
    },
    {
      codigo: 'EM13CO08',
      tema: 'Proteger dados pessoais',
      enunciado:
        'Um projeto precisa saber quantas pessoas abrem uma página por semana. O que guardar para responder e expor menos as pessoas?',
      certa: 'Só o total de acessos de cada semana',
      erradas: [
        [
          'O nome e o horário de cada pessoa',
          'Mostra quem entrou e quando. A pergunta pede só quantas.',
        ],
        ['O endereço do aparelho de cada pessoa', 'Esse endereço também pode levar até a pessoa.'],
        [
          'Tudo, com uma senha para abrir o arquivo',
          'A senha ajuda, mas o que nem foi guardado não pode vazar.',
        ],
      ],
      comoPensar: 'O total responde à pergunta e não diz quem é quem.',
    },
    {
      codigo: 'EM13CO10',
      tema: 'Quando a IA erra',
      enunciado:
        'Um programa aprendeu a reconhecer folhas só com fotos de folhas saudáveis, em luz forte. Por que ele pode errar com folhas doentes, na sombra?',
      certa: 'As fotos novas são diferentes das que ele viu',
      erradas: [
        [
          'Ele precisa de mais fotos iguais às que já viu',
          'Mais do mesmo não ensina o que faltou: folha doente e sombra.',
        ],
        [
          'Ele aprende sozinho quando encontra uma foto nova',
          'Sem exemplos com a resposta certa, ele não descobre que errou.',
        ],
        [
          'Ele só erra quando a foto está sem foco',
          'Uma foto nítida também engana, se for de um caso que ele nunca viu.',
        ],
      ],
      comoPensar:
        'O programa procura o que se parece com os exemplos. Ele precisa ver folhas doentes e fotos na sombra, e ser testado com elas.',
    },
    {
      codigo: 'EM13CO14',
      outras: ['EM13CO20'],
      tema: 'Conferir antes de publicar',
      enunciado:
        'O gráfico mostra a segunda barra com o dobro da altura da primeira. A escala começa em 97, e a fonte não foi informada. O que a escola deve fazer antes de compartilhar?',
      certa: 'Achar os dados originais e citar a fonte',
      erradas: [
        [
          'Procurar outra postagem com o mesmo gráfico',
          'Outra cópia repete a mesma imagem. Ela não traz a fonte.',
        ],
        [
          'Compartilhar e avisar que pode ter erro',
          'O aviso não conserta. A escola espalharia um dado que não conferiu.',
        ],
        [
          'Trocar a escala para começar em 0 e compartilhar',
          'A escala ajuda a ver melhor: de 98 para 99, quase nada mudou. Mas a fonte ainda falta.',
        ],
      ],
      comoPensar:
        'De 98 para 99 a mudança é pequena: o corte da escala faz parecer o dobro. Só a fonte original diz se os números são verdadeiros.',
      desenho: graficoCortado,
    },
    {
      codigo: 'EM13CO11',
      tema: 'Simular e prever',
      enunciado:
        'Uma fila começa com 3 pessoas. A equipe atende até 4 por turno. No turno 1 chegam 5 pessoas e no turno 2 chegam 2. Quantas ainda esperam no fim do turno 2?',
      certa: '2',
      erradas: [
        ['0', 'O turno 1 terminou com 4 pessoas esperando. Elas entram na conta do turno 2.'],
        ['4', 'São as que sobram no fim do turno 1. Falta fazer o turno 2.'],
        ['6', 'No turno 2 há 4 + 2 = 6 na fila. Falta tirar as 4 atendidas.'],
      ],
      comoPensar: 'Turno 1: 3 + 5 − 4 = 4. Turno 2: 4 + 2 − 4 = 2.',
      desenho: filaPorTurno,
    },
    {
      codigo: 'EM13CO26',
      outras: ['EM13CO22'],
      tema: 'Cumprir a licença',
      enunciado:
        'Um grupo achou um áudio com licença que deixa remixar, desde que o autor receba o crédito. O grupo usou só 5 segundos. O que a licença pede na publicação?',
      certa: 'Dizer quem é o autor do áudio original',
      erradas: [
        [
          'Nada, porque o trecho é muito curto',
          'A licença não fala em tamanho. O crédito vale para qualquer trecho.',
        ],
        ['Nada, se a publicação for só para amigos', 'Publicar para poucos também é usar a obra.'],
        [
          'Pôr só o nome do grupo, que fez o remix',
          'O grupo fez o remix, mas o áudio original tem outro autor.',
        ],
      ],
      comoPensar:
        'A licença deixa remixar com uma condição. Sem o crédito, a condição não foi cumprida.',
    },
    {
      codigo: 'EM13CO12',
      outras: ['EM13CO13'],
      tema: 'Dados com registro faltando',
      enunciado:
        'A tabela mostra a espera no posto de saúde. Qual foi a média de espera da manhã, e como contar isso no relatório?',
      certa: '6 minutos, com o aviso de que uma senha ficou sem registro',
      erradas: [
        [
          '4,5 minutos, contando como 0 a senha que ficou sem registro',
          'Sem registro não é espera zero. A senha 4 fica fora da conta, com um aviso.',
        ],
        [
          '9,5 minutos, usando todas as senhas que têm registro',
          'A pergunta é só sobre a manhã. A senha 3 é da tarde.',
        ],
        [
          '6 minutos, sem falar nada sobre a senha 4',
          'A conta está certa. Mas quem lê precisa saber que falta um registro.',
        ],
      ],
      comoPensar:
        'Separe só a manhã: 4, 6 e 8. A média é 18 ÷ 3 = 6. A senha sem registro não entra na conta, e o relatório avisa.',
      desenho: esperaNoPosto,
    },
    {
      codigo: 'EM13CO02',
      tema: 'Do pedido ao programa',
      enunciado:
        'A biblioteca pediu: “Quero saber quem está atrasado.” Qual descrição já dá para virar programa?',
      certa: 'Para cada livro emprestado: se passou do dia combinado, mostrar o nome',
      erradas: [
        [
          'Olhar com atenção os livros emprestados e avisar quem estiver atrasado demais',
          'O que é “atrasado demais”? O programa precisa de uma regra que dê para conferir.',
        ],
        [
          'Fazer uma tela com os livros de um lado e os nomes das pessoas do outro',
          'Diz como a tela fica, mas não como descobrir quem está atrasado.',
        ],
        [
          'Escolher uma linguagem rápida e guardar todos os livros em uma tabela',
          'Escolhe a ferramenta, mas falta a regra: o que comparar com o quê?',
        ],
      ],
      comoPensar:
        'Detalhe o pedido até sobrar só o que dá para conferir: quais livros, qual comparação e o que mostrar.',
    },
    {
      codigo: 'EM13CO04',
      tema: 'Um programa que cria outros',
      enunciado:
        'Um gerador lê a ficha e escreve o programa de 30 formulários, um para cada turma. A idade mínima vai mudar de 12 para 14 anos em todos. O que fazer?',
      certa: 'Mudar a ficha e gerar os 30 de novo',
      erradas: [
        [
          'Abrir os 30 formulários e trocar o número em cada um',
          'Dura só até a próxima vez: o gerador lê a ficha antiga e volta para 12.',
        ],
        [
          'Mudar o gerador e deixar a ficha como está',
          'O gerador lê a idade na ficha. Com a ficha antiga, sai 12 de novo.',
        ],
        [
          'Escrever outro gerador, só para a idade de 14 anos',
          'Seriam dois geradores para cuidar. O que mudou foi um dado, e ele está na ficha.',
        ],
      ],
      comoPensar:
        'A ficha é a entrada do gerador, e os formulários são a saída. Mude a entrada e gere tudo outra vez.',
      desenho: geradorDeFormularios,
    },
    {
      codigo: 'EM13CO05',
      tema: 'Os limites do computador',
      enunciado:
        'Um programa está rodando há 10 minutos e ainda não deu resposta. O que dá para afirmar com certeza?',
      certa: 'Ele não terminou em 10 minutos',
      erradas: [
        [
          'Ele entrou em uma repetição sem fim',
          'Pode ser. Mas um programa demorado também passa 10 minutos sem responder.',
        ],
        [
          'Ele vai terminar, é só esperar mais',
          'Talvez. Se houver uma repetição sem saída, ele nunca termina.',
        ],
        [
          'Outro programa pode sempre descobrir se ele termina',
          'Não existe um programa que acerte isso para todos os programas.',
        ],
      ],
      comoPensar:
        'O tempo mostra só o que já aconteceu. Nenhum programa consegue prever, em todos os casos, se outro vai terminar.',
    },
    {
      codigo: 'EM13CO16',
      tema: 'Robô com sensor',
      enunciado:
        'O robô da estufa mede a temperatura e cuida do ventilador. As regras e as leituras estão no desenho. Em quais minutos o ventilador fica ligado?',
      certa: 'Nos minutos 2 e 3',
      erradas: [
        ['Só no minuto 2', 'No minuto 3, 26 não é menos que 24. Então ele continua ligado.'],
        ['Nos minutos 1, 2 e 3', 'No minuto 1, ele estava desligado, e 26 não passa de 28.'],
        ['Nos minutos 2, 3 e 4', 'No minuto 4, 23 é menos que 24. Aí ele desliga.'],
      ],
      comoPensar:
        'Entre 24 e 28, o ventilador fica como estava. Por isso o mesmo 26 dá desligado no minuto 1 e ligado no minuto 3.',
      desenho: leiturasDaEstufa,
    },
    {
      codigo: 'EM13CO18',
      outras: ['EM13CO17'],
      tema: 'Projeto em equipe',
      enunciado:
        'A equipe tem 5 dias para publicar uma página sobre a água da escola. Júlio só vai ler e apontar os erros. Que plano funciona e dá a Júlio o acesso certo?',
      certa: 'Medir, fazer o gráfico, revisar e publicar. Júlio pode comentar',
      erradas: [
        [
          'Medir, fazer o gráfico, revisar e publicar. Júlio pode editar tudo',
          'A ordem está certa. Mas, para apontar erros, basta comentar. Editar tudo pode apagar trabalho sem querer.',
        ],
        [
          'Fazer o gráfico, medir, revisar e publicar. Júlio pode comentar',
          'O gráfico precisa das medidas, que ainda não existem.',
        ],
        [
          'Medir, fazer o gráfico, publicar e revisar. Júlio pode comentar',
          'Revisar depois de publicar deixa o erro no ar.',
        ],
      ],
      comoPensar:
        'Siga a coluna “precisa de” e some os dias: 2 + 1 + 1 + 1 = 5. Depois, dê a cada pessoa só o acesso que a tarefa pede.',
      desenho: tarefasDaPagina,
    },
    {
      codigo: 'EM13CO19',
      outras: ['EM13CO21'],
      tema: 'Defender uma proposta',
      enunciado:
        'A equipe trocou as lâmpadas de uma sala e mediu o gasto de energia. Qual quadro ajuda a direção a decidir sobre as outras salas?',
      certa: 'Duas barras, 42 e 28, com a legenda “uma sala, 7 dias”',
      erradas: [
        [
          'A frase “A escola inteira vai gastar um terço a menos”',
          'Foi medida uma sala só. O quadro promete mais do que o teste mostrou.',
        ],
        [
          'Uma foto da lâmpada nova, com a frase “Economia garantida”',
          'A foto não mostra quanto nem em quanto tempo. Ninguém consegue conferir.',
        ],
        [
          'Uma tabela com o gasto de cada hora dos 14 dias',
          'Está tudo lá, mas a comparação que ajuda a decidir fica escondida.',
        ],
      ],
      comoPensar:
        '42 − 28 = 14 a menos, nessa sala e nesses dias. O quadro claro mostra a diferença e diz onde ela foi medida.',
      desenho: gastoDaSala,
    },
    {
      codigo: 'EM13CO09',
      tema: 'Tecnologia no trabalho',
      enunciado:
        'Na estufa, sensores medem a terra e ligam a rega sozinhos. A previsão do tempo avisa que vem chuva forte. O que continua sendo trabalho de uma pessoa?',
      certa: 'Usar a previsão para decidir se segura a rega',
      erradas: [
        [
          'Ligar a água na mão sempre que a terra secar',
          'Isso os sensores já fazem, e mais depressa.',
        ],
        [
          'Só esperar, porque os sensores já sabem da chuva',
          'Eles medem a terra de agora. Não sabem o que vem depois.',
        ],
        [
          'Desligar os sensores e voltar a olhar a terra',
          'A medida dos sensores funciona. O que falta é juntar a previsão.',
        ],
      ],
      comoPensar:
        'A máquina repete bem a mesma medida. A pessoa junta o que a máquina não mede e decide.',
    },
    {
      codigo: 'EM13CO24',
      tema: 'Saúde e uso das redes',
      enunciado:
        'Dedé anotou quatro noites. Ele dorme logo depois de largar o celular. Em quais noites dormiu menos de 8 horas, e o que elas têm em comum?',
      certa: 'Terça e quinta: largou o celular mais tarde',
      erradas: [
        [
          'Terça e quinta: acordou mais cedo para a aula',
          'Ele acordou às 6h30 todos os dias. O que mudou foi a hora de largar o celular.',
        ],
        [
          'Segunda e quarta: largou o celular mais cedo',
          'Nessas noites, ele dormiu 9 horas e meia e 9 horas. É mais do que 8.',
        ],
        [
          'Só quinta: a única com o celular depois das 23h',
          'Terça também conta: das 23h às 6h30 são 7 horas e meia.',
        ],
      ],
      comoPensar:
        'Conte até as 6h30: 9 horas e meia, 7 horas e meia, 9 horas e 7 horas. As duas noites curtas são as do celular até tarde.',
      desenho: noitesDeDede,
    },
    {
      codigo: 'EM13CO23',
      tema: 'Quem aparece na comunidade',
      enunciado:
        'Uma comunidade on-line tem 40 pessoas. Na votação da camiseta, 12 responderam, e 9 delas escolheram azul. O aviso diz: “A maioria da comunidade quer azul.” O que há de errado?',
      certa: 'Falta saber o que pensam as 28 que não votaram',
      erradas: [
        [
          'Nada: 9 de 12 é mais da metade, então é a maioria',
          'É a maioria de quem votou. Em 40 pessoas, 9 são menos da metade.',
        ],
        [
          'Só 3 das 40 pessoas não querem a camiseta azul',
          '3 escolheram outra cor. De outras 28, ninguém sabe a opinião.',
        ],
        [
          'Votação de camiseta não pode ser feita pela internet',
          'Pode, sim. O problema é falar por quem não respondeu.',
        ],
      ],
      comoPensar:
        '40 − 12 = 28 não votaram. Na internet, quem aparece nem sempre representa quem ficou em silêncio.',
    },
    {
      codigo: 'EM13CO25',
      tema: 'Respeito na conversa',
      enunciado:
        'No chat de um jogo, duas pessoas zombam do sotaque de Debinha e chamam outras para zombar também. Debinha pediu para pararem, e elas continuaram. O que você faz?',
      certa: 'Apoia Debinha, guarda as mensagens e denuncia no jogo',
      erradas: [
        [
          'Zomba do sotaque das duas, para elas verem como é ruim',
          'A zombaria só cresce, agora com mais gente fazendo.',
        ],
        [
          'Diz para Debinha ficar sem falar até o fim da partida',
          'Quem sofreu perde o espaço, e quem zombou continua.',
        ],
        [
          'Deixa passar, porque brincar com sotaque não ofende',
          'Debinha pediu para parar. Zombar do jeito de falar machuca, e o silêncio deixa continuar.',
        ],
      ],
      comoPensar:
        'São três cuidados: ficar do lado de quem sofreu, guardar a prova e usar a denúncia do jogo.',
    },
  ],
  realizador: [
    {
      codigo: 'EM13CO02',
      tema: 'Definir antes de programar',
      enunciado:
        'Uma equipe vai fazer um programa para organizar os pedidos. O que fazer antes de programar?',
      certa: 'Listar dados, regras e exemplos de resultado',
      erradas: [
        [
          'Escolher a linguagem e o servidor mais novos',
          'A ferramenta vem depois. Ainda não se sabe o que o programa precisa fazer.',
        ],
        [
          'Copiar todos os dados da empresa para testar',
          'São dados demais, e ninguém disse ainda qual resultado é o certo.',
        ],
        [
          'Pedir à equipe os relatórios que já existem',
          'Eles ajudam a conhecer o trabalho, mas não dizem as regras do programa novo.',
        ],
      ],
      comoPensar:
        'Com os dados, as regras e alguns exemplos prontos, dá para comparar o que o programa faz com o que era esperado.',
    },
    {
      codigo: 'EM13CO03',
      tema: 'Trabalho que cresce',
      enunciado:
        'A rotina A compara cada ficha com todas as outras. A rotina B lê a lista inteira duas vezes. Se o número de fichas dobrar, o que acontece com o trabalho?',
      certa: 'O de A fica cerca de 4 vezes maior e o de B dobra',
      erradas: [
        [
          'Os dois dobram, porque as fichas dobraram',
          'Em A, há o dobro de fichas, e cada uma tem o dobro de comparações.',
        ],
        [
          'O de B cresce mais, porque lê a lista duas vezes',
          'São sempre duas leituras. A lista dobra, e o trabalho de B dobra.',
        ],
        [
          'O de A dobra e o de B fica igual',
          'A lista de B também dobra. E o trabalho de A cresce mais do que o dobro.',
        ],
      ],
      comoPensar:
        'Teste com números pequenos. Com 4 fichas, A faz 4 × 3 = 12 comparações. Com 8, faz 8 × 7 = 56. B passa de 8 para 16 leituras.',
      desenho: duasRotinas,
    },
    {
      codigo: 'EM13CO06',
      outras: ['EM13CO15'],
      tema: 'Escolher um sistema',
      enunciado:
        'Uma associação escolhe um sistema de inscrições. O sistema X é mais rápido. O Y deixa continuar de onde parou quando a conexão cai. Muita gente usa celular com sinal fraco. Como comparar?',
      certa: 'Testar os dois com celulares e sinal fraco',
      erradas: [
        [
          'Medir o tempo dos dois no computador do escritório',
          'No escritório a conexão é boa. O teste não mostra o que acontece quando ela cai.',
        ],
        [
          'Escolher o mais usado por outras associações',
          'Elas podem ter outro público, com outra conexão.',
        ],
        [
          'Escolher o X, porque o tempo é o que mais importa',
          'Se a conexão cair no meio, a pessoa recomeça. O tempo total pode ser maior.',
        ],
      ],
      comoPensar:
        'O teste precisa parecer com o uso de verdade: as mesmas pessoas, os mesmos aparelhos e a mesma conexão.',
    },
    {
      codigo: 'EM13CO07',
      tema: 'Quando o serviço cai',
      enunciado:
        'Todos os computadores de uma clínica usam um único serviço de cadastro. Quando ele cai, o atendimento para. Qual mudança resolve isso?',
      certa: 'Ter um segundo serviço e testar a troca',
      erradas: [
        [
          'Trocar por um computador mais rápido',
          'Continua sendo um só. Se ele cair, tudo para de novo.',
        ],
        [
          'Fazer uma cópia dos cadastros toda noite',
          'A cópia protege os dados, mas o atendimento continua parado.',
        ],
        [
          'Combinar horários diferentes de acesso',
          'Diminui a fila, mas o serviço único ainda pode cair.',
        ],
      ],
      comoPensar:
        'Se um cair, o outro atende. O teste mostra se a troca funciona antes do dia do problema.',
    },
    {
      codigo: 'EM13CO08',
      tema: 'Código de verificação',
      enunciado:
        'Alguém diz ser do suporte e pede, por mensagem, o código que acabou de chegar no seu celular. O que fazer?',
      certa: 'Recusar e procurar o canal oficial',
      erradas: [
        [
          'Enviar, se a pessoa souber seu nome completo',
          'Seu nome é fácil de achar. Ele não prova quem está pedindo.',
        ],
        [
          'Enviar só os três primeiros números',
          'Com metade do código, fica mais fácil descobrir o resto.',
        ],
        [
          'Pedir que a pessoa mande um código primeiro',
          'Um código dela não prova nada, e o seu continua em risco.',
        ],
      ],
      comoPensar:
        'O código abre a sua conta. Nenhum suporte precisa dele. Procure você o canal oficial e pergunte.',
    },
    {
      codigo: 'EM13CO11',
      outras: ['EM13CO12', 'EM13CO13'],
      tema: 'Previsão e dados reais',
      enunciado:
        'Uma previsão diz que chegam 40 pessoas por hora. Num dia de evento, chegaram 10 às 9h, 85 às 10h e 25 às 11h. O que a previsão não mostrou?',
      certa: 'O pico das 10h, com 85 pessoas',
      erradas: [
        [
          'Uma média maior do que 40 por hora',
          'A soma é 120. Dividida por 3 horas, dá 40, igual à previsão.',
        ],
        ['Um total maior do que o esperado', 'Três horas de 40 dão 120, e chegaram 120.'],
        [
          'Nada: a média bateu com a previsão',
          'A média bateu, mas às 10h chegou mais do que o dobro de 40.',
        ],
      ],
      comoPensar:
        'A média junta a hora vazia com a hora cheia. Para decidir quantas pessoas atendem às 10h, olhe hora por hora.',
      desenho: chegadasNoEvento,
    },
    {
      codigo: 'EM13CO10',
      outras: ['EM13CO14', 'EM13CO20'],
      tema: 'Conferir o texto da IA',
      enunciado:
        'A IA escreveu um aviso bem claro, com um horário de reunião que não está na agenda. O que fazer antes de enviar?',
      certa: 'Conferir na agenda e corrigir o horário',
      erradas: [
        [
          'Enviar, porque o texto ficou claro',
          'A IA escreve frases claras mesmo quando inventa um dado.',
        ],
        [
          'Perguntar à IA se o horário está certo',
          'Ela pode confirmar o próprio erro. Quem sabe o horário é a agenda.',
        ],
        [
          'Tirar o horário e enviar assim mesmo',
          'O aviso não teria erro, mas ninguém saberia quando ir.',
        ],
      ],
      comoPensar:
        'A IA monta textos prováveis e não sabe o que é verdade. Confira cada dado na fonte e só então envie.',
    },
    {
      codigo: 'EM13CO25',
      outras: ['EM13CO23'],
      tema: 'Ofensas na reunião',
      enunciado:
        'Em uma reunião online, mensagens que ofendem um grupo de pessoas começam a aparecer. O que protege quem foi atingido?',
      certa: 'Chamar a moderação e guardar o registro',
      erradas: [
        ['Mandar as mensagens a outros grupos, como alerta', 'As ofensas chegam a mais gente.'],
        [
          'Responder com ofensas, para a pessoa parar',
          'A briga cresce, e quem foi atingido continua exposto.',
        ],
        [
          'Encerrar a reunião sem falar do assunto',
          'As mensagens param hoje. Mas quem foi atingido fica sem apoio, e pode acontecer de novo.',
        ],
      ],
      comoPensar: 'A moderação para as mensagens. O registro permite denunciar sem espalhar.',
    },
    {
      codigo: 'EM13CO26',
      tema: 'Pedir só o necessário',
      enunciado:
        'Para confirmar presença em um curso, um formulário pede documento completo e histórico de saúde, sem dizer por quê. Como corrigir?',
      certa: 'Pedir nome e contato e dizer para que servem',
      erradas: [
        [
          'Pedir tudo e guardar bem, com senha',
          'A senha protege, mas o curso não precisa desses dados.',
        ],
        [
          'Pedir tudo e avisar que é opcional',
          'O que não é necessário nem deveria estar no formulário.',
        ],
        [
          'Pedir só o documento, que já diz quem é',
          'Para confirmar presença, o documento completo é mais do que o necessário.',
        ],
      ],
      comoPensar:
        'A finalidade manda: para confirmar presença, bastam nome e contato. A lei de dados pessoais pede isso.',
    },
  ],
} satisfies Record<string, readonly Questao[]>
