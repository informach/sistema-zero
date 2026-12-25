import {
  chegadasNoEvento,
  contaPontos,
  type Desenho,
  desenhoComEndereco,
  duasRotinas,
  escadaDeSomas,
  filaPorTurno,
  graficoCortado,
  mapaDaFeira,
  mapaDeLigacoes,
  mesaDaTurma,
  mostraAteCinco,
  pacotesDaFoto,
  plantaDaEscola,
  pontesDoBairro,
  portaoComTempo,
  quinzeCodigos,
  redeComTempos,
  roboEPorta,
  roboRepete,
  tabletAberto,
  telaDeNoveQuadrados,
  voltasComSino,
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
      outras: ['EF05CO04', 'EF15CO03'],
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
      outras: ['EF05CO01', 'EF15CO01'],
      tema: 'Caminho pelas pontes',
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
      outras: ['EF04CO04', 'EF15CO05'],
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
      outras: ['EF05CO05', 'EF15CO06'],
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
      outras: ['EF04CO08', 'EF15CO08'],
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
      tema: 'Usar a imagem de outra pessoa',
      enunciado:
        'Você quer publicar um cartaz com um desenho que achou na internet. O que precisa conferir antes?',
      certa: 'Se a licença deixa usar e se pede o nome do autor',
      erradas: [
        [
          'Se muitas pessoas já usaram o mesmo desenho',
          'Outras pessoas terem usado não dá licença a você.',
        ],
        [
          'Se dá para pôr o nome da turma no lugar do autor',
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
  ],
  inventor: [
    {
      codigo: 'EF06CO02',
      outras: ['EF06CO05'],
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
      outras: ['EF06CO03'],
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
      outras: ['EF07CO05', 'EF06CO04'],
      tema: 'Uma rotina para vários casos',
      enunciado:
        'Um jogo usa a rotina “desenhar janela” em 6 casas. A rotina sempre desenha 2 por 3. Agora cada casa precisa de uma janela de tamanho diferente. O que mudar?',
      certa: 'Fazer a rotina receber a largura e a altura',
      erradas: [
        [
          'Fazer 6 cópias da rotina, uma por tamanho',
          'Funciona hoje. Mas cada conserto teria de ser feito 6 vezes.',
        ],
        [
          'Trocar o 2 e o 3 por números maiores',
          'Todas as janelas mudam juntas e continuam iguais entre si.',
        ],
        [
          'Desenhar cada janela sem usar a rotina',
          'O mesmo desenho seria refeito em cada casa, e a rotina ficaria sem uso.',
        ],
      ],
      comoPensar:
        'O que muda de uma casa para outra vira um valor que a rotina recebe. O jeito de desenhar fica num lugar só.',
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
  ],
  arquiteto: [
    {
      codigo: 'EF08CO01',
      tema: 'Função que chama a si mesma',
      enunciado:
        'A função soma(n) segue duas regras. soma(0) vale 0. Para os outros números, soma(n) vale n mais soma(n − 1). Quanto vale soma(4)?',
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
      tema: 'Busca pela metade',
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
      outras: ['EF69CO02'],
      tema: 'Estados de um portão',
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
      outras: ['EF08CO08'],
      tema: 'Autorização de imagem',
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
      outras: ['EF08CO07'],
      tema: 'Anúncio que parece notícia',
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
      tema: 'Quanto a busca cresce',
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
      tema: 'Testar uma causa na rede',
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
      tema: 'Guardar menos dados',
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
      tema: 'Exemplos que treinam a IA',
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
      outras: ['EM13CO13'],
      tema: 'Simular uma fila',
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
