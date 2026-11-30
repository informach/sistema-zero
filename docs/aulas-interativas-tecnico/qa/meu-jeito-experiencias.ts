/**
 * As oito experiências de "O Jogo do Meu Jeito" (29/11/2026): uma por aula, cada uma com a cena
 * nova `jeito-*` da plataforma, exploração livre com o Zappy (`freeExploration`), as metas na ordem
 * do "Conferir", o texto de cada meta (`goalCopy`) e sem a pergunta do fim (`semPerguntaFinal`).
 *
 * ⚠️ Os ids das cenas e das metas são o CONTRATO com a plataforma (core `scene/jeito/`, catálogo e
 * palcos do member-shell). Mudou um id aqui, mude lá; meta nova é acréscimo.
 *
 * O vídeo de cada experiência (a parte `experiencia` da aula) mora aqui também, para a ideia, o
 * convite e as metas andarem juntos. Ele segue o molde do Cadê (`video-experiencia.test.ts`): a
 * ideia, uma analogia (o desenho da edição), a ideia no jogo, UMA pergunta da personagem, o pedido
 * de previsão novo e o convite "Agora você vai investigar …".
 *
 * O texto de cada meta: quando a cena já está no catálogo da plataforma, vale o dela (o `pedido` cita
 * os botões da bancada, que só a cena conhece; `goalCopyDaExperiencia`). O `goalCopy` daqui é o
 * provisório das cenas que ainda não chegaram, dizendo o gesto pela ideia, sem nome de botão.
 * O cenário é o da Nave (`SCENE_FIXED_CENARIOS` do core fixa `nave` para as cenas `jeito-*`).
 */
import { SCENE_IDS, type SceneId } from '../../../packages/core/src/learning/scene'
import { SCENE_MODELS } from '../../../packages/core/src/learning/scene/catalog'
import { ANIMACAO_PEDRA } from './meu-jeito-arte'
import type { JeitoNumero, JeitoTrecho } from './meu-jeito-editorial'
import { experienciaDoJeito, FECHO_DA_INSTRUCAO } from './meu-jeito-editorial'

export interface ExperienciaDoJeito {
  /** O id da cena na plataforma. */
  cena: string
  /** As metas, na ordem do "Conferir". */
  metas: string[]
  goalCopy: Record<string, { label: string; pedido: string }>
  titulo: string
  instrucao: string
  pistas: [string, string, string]
  /** O que a experiência ensina, para o Passo a passo do projeto. */
  ideia: string
  /** A parte da aula com o vídeo da experiência. */
  trecho: JeitoTrecho
}

const copia = (label: string, pedido: string) => ({ label, pedido })

export const JEITO_EXPERIENCIAS: Record<JeitoNumero, ExperienciaDoJeito> = {
  1: {
    cena: 'jeito-aparencia-regra',
    metas: ['skin-keeps-rules', 'same-box', 'title-only-screen', 'rule-changes-game'],
    goalCopy: {
      'skin-keeps-rules': copia(
        'Trocar a nave muda só a aparência',
        'Troque a nave por outra e jogue um pouco. Compare a velocidade, as vidas e os acertos com a nave de antes.',
      ),
      'same-box': copia(
        'A caixa de colisão é a mesma em todas as naves',
        'Mostre a caixa de colisão e troque a nave. Compare o tamanho da caixa em cada nave.',
      ),
      'title-only-screen': copia(
        'O título aparece só na tela de início',
        'Troque o título e compare a tela de início com a partida em andamento.',
      ),
      'rule-changes-game': copia(
        'Mudar a meta muda o jogo',
        'Mude a meta e jogue até o fim. Compare quantos acertos a vitória pede.',
      ),
    },
    titulo: 'A aparência e a regra',
    instrucao: `Compare o jogo trocando a nave, o título e a meta. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Troque só a aparência e olhe as regras: a velocidade, as vidas e a meta mudaram?',
      'Mostre a caixa de colisão de duas naves diferentes e compare o tamanho.',
      'Mude a meta e jogue até o fim: a vitória chegou com quantos acertos?',
    ],
    ideia:
      'Um jogo tem a aparência, que é o que você vê, e as regras, que dizem o que acontece. Trocar a nave, o cenário ou o título muda a aparência; a caixa, as vidas e a meta continuam as mesmas. Mudar uma regra, como a meta, muda o jogo.',
    trecho: experienciaDoJeito({
      title: 'A aparência e a regra',
      ideia: [
        'Um jogo tem duas partes que andam juntas, mas são diferentes: a aparência, que é o que você vê, e as regras, que dizem o que acontece.',
        'Trocar a imagem da nave muda a aparência. A nave continua com a mesma caixa, a mesma velocidade e as mesmas vidas.',
      ],
      analogia: {
        texto:
          'Sabe o futebol? Você pode jogar com uma bola azul ou com uma bola listrada, e o gol continua valendo do mesmo jeito. Agora, se mudarem o tamanho do gol, o jogo fica diferente.',
        de: 'Sabe o futebol',
        ate: 'o jogo fica diferente',
        desenho:
          'o Zappy chutando uma bola azul e uma listrada no mesmo gol, e um gol bem pequeno no fim',
        edicao: 'o Zappy, as bolas e o gol',
      },
      noJogo:
        'No seu jogo, a nave, o cenário e o título são a aparência. A meta de 20 acertos, as três vidas e o relógio das pedras são regras.',
      pergunta: 'E se eu trocar a nave por outra, o jogo fica mais fácil?',
      investigar: 'o que muda quando você troca a aparência e quando você troca uma regra',
      recado: 'o que muda quando você troca a nave, o título e a meta',
      cena: 'com o jogo na tela de início, o título NAVE CONTRA ASTEROIDES, a Falcão Azul e a meta 20',
    }),
  },
  2: {
    cena: 'jeito-pixel-grade',
    metas: ['mirror-repeats', 'fill-closed', 'fill-leaks', 'bigger-not-sharper'],
    goalCopy: {
      'mirror-repeats': copia(
        'O espelho repete o traço do outro lado',
        'Ligue o espelho e pinte um lado da asa. Olhe o outro lado da grade.',
      ),
      'fill-closed': copia(
        'O balde pinta só dentro da forma fechada',
        'Use o balde de tinta dentro de uma forma com a borda toda fechada.',
      ),
      'fill-leaks': copia(
        'Com um buraco na borda, a tinta escapa',
        'Abra um buraquinho na borda e use o balde de tinta dentro da forma de novo.',
      ),
      'bigger-not-sharper': copia(
        'Ampliada, a nave fica maior, não mais lisa',
        'Aumente o tamanho da nave e compare a borda com a nave pequena.',
      ),
    },
    titulo: 'A grade de pixels',
    instrucao: `Compare o desenho com e sem o espelho, o balde numa forma fechada e numa aberta e a nave em tamanhos diferentes. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Com o espelho ligado, pinte só de um lado e olhe o outro lado da grade.',
      'Antes de usar o balde, confira se a borda da forma está toda fechada.',
      'Aumente a nave e olhe a borda: os quadradinhos sumiram ou ficaram maiores?',
    ],
    ideia:
      'Pixel é cada quadradinho da grade. O espelho repete do outro lado o que você desenha, o balde de tinta pinta de uma vez uma área fechada e escapa por qualquer buraco da borda, e a nave ampliada fica maior, com os quadradinhos maiores, sem ficar mais lisa.',
    trecho: experienciaDoJeito({
      title: 'A grade de pixels',
      ideia: [
        'A sua nave vai ser desenhada em pixel art. Pixel é cada quadradinho da grade, e o desenho é feito pintando um quadradinho de cada vez.',
        'O Pinta tem ajudas para isso: o espelho repete do outro lado o que você desenha, e o balde de tinta pinta de uma vez uma área fechada.',
      ],
      analogia: {
        texto:
          'Sabe colorir com aquarela? Se a linha do desenho tiver um buraquinho, a tinta escorre para fora.',
        de: 'Sabe colorir com aquarela',
        ate: 'a tinta escorre para fora',
        desenho:
          'o Zappy pintando com aquarela um desenho de contorno aberto, e a tinta escorrendo pelo buraquinho',
        edicao: 'o Zappy e a aquarela',
      },
      noJogo:
        'No seu jogo, a nave tem 32 quadradinhos de largura e 32 de altura. No jogo, ela aparece maior, e cada quadradinho vira um bloquinho.',
      pergunta: 'E se eu ampliar a minha nave, ela fica mais lisinha?',
      investigar: 'o espelho, o balde de tinta e a nave ampliada',
      recado: 'o espelho, o balde de tinta e a nave ampliada',
      cena: 'com a grade do espelho vazia, a forma do balde sem tinta e a nave no tamanho do desenho',
    }),
  },
  3: {
    cena: 'jeito-quadros',
    metas: ['same-frames-still', 'small-change-pulses', 'body-moved-shakes', 'fps-speed'],
    goalCopy: {
      'same-frames-still': copia(
        'Com quadros iguais, nada se mexe',
        'Deixe os dois quadros iguais e toque a Prévia. Observe a nave.',
      ),
      'small-change-pulses': copia(
        'Uma mudança pequena faz o motor pulsar',
        'Mude só o fogo no segundo quadro e toque a Prévia.',
      ),
      'body-moved-shakes': copia(
        'Mudar a nave inteira faz a nave tremer',
        'Mude a nave inteira de lugar no segundo quadro e toque a Prévia.',
      ),
      'fps-speed': copia(
        'Mais quadros por segundo, animação mais rápida',
        'Toque a Prévia em velocidades diferentes e compare o pulsar do motor.',
      ),
    },
    titulo: 'Os quadros da animação',
    instrucao: `Compare a Prévia com quadros iguais, com uma mudança pequena, com a nave inteira mudando e em velocidades diferentes. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Com os dois quadros iguais, a Prévia mostra algum movimento?',
      'Mude só o fogo e compare com a nave inteira mudando de lugar.',
      'Toque a Prévia devagar e rápido: o que muda no pulsar do motor?',
    ],
    ideia:
      'Uma animação é uma sequência de quadros que passam bem rápido. Quadros iguais não mostram movimento; uma mudança pequena, como o fogo do motor, faz o desenho pulsar; mudar a nave inteira de lugar faz a nave tremer. Mais quadros por segundo deixam a animação mais rápida.',
    trecho: experienciaDoJeito({
      title: 'Os quadros da animação',
      ideia: [
        'Uma animação é uma sequência de desenhos que passam bem rápido, um depois do outro. Cada desenho é um quadro.',
        'Quando os quadros são quase iguais, com uma mudança pequena, o olho vê movimento. Se tudo muda, o desenho parece tremer.',
      ],
      analogia: {
        texto:
          'Sabe aqueles bloquinhos em que cada folha tem um desenho e, quando você passa as folhas rápido com o dedão, o boneco se mexe? Cada folha é um quadro.',
        de: 'Sabe aqueles bloquinhos',
        ate: 'Cada folha é um quadro',
        desenho: 'o Zappy folheando um bloquinho em que um foguete solta fogo',
        edicao: 'o Zappy e o bloquinho',
      },
      noJogo:
        'No seu jogo, a nave vai ter dois quadros: num, o fogo do motor é curto; no outro, mais comprido. Passando os dois, o motor pulsa.',
      pergunta: 'E se os dois quadros forem iguaizinhos?',
      investigar: 'quadros iguais, quadros com uma mudança pequena e a velocidade da animação',
      recado: 'quadros iguais, quadros com uma mudança pequena e a velocidade da animação',
      cena: 'com os dois quadros iguais na faixa Spritesheet e a Prévia parada',
    }),
  },
  4: {
    cena: 'jeito-vetor-formas',
    metas: ['curve-rounds', 'open-no-fill', 'fill-vs-stroke', 'vector-scales-smooth'],
    goalCopy: {
      'curve-rounds': copia(
        'Um ponto suave arredonda o canto',
        'Deixe um ponto da pedra suave e compare com o canto de antes.',
      ),
      'open-no-fill': copia(
        'Fechar o caminho é o que fecha o contorno',
        'Abra o caminho da pedra e observe a borda e a cor de dentro. Depois feche de novo e compare.',
      ),
      'fill-vs-stroke': copia(
        'Preenchimento é dentro, contorno é a borda',
        'Troque a cor do preenchimento e a do contorno e compare onde cada uma aparece.',
      ),
      'vector-scales-smooth': copia(
        'Ampliado, o vetor continua liso',
        'Aumente o tamanho da pedra e olhe a borda de perto.',
      ),
    },
    titulo: 'Formas de vetor',
    instrucao: `Compare a pedra com pontos suaves e com cantos, com o caminho aberto e fechado, com as duas cores e em tamanhos diferentes. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Deixe um ponto suave: o canto ficou pontudo ou arredondado?',
      'Abra o caminho e olhe a borda: a linha do contorno ainda dá a volta inteira? E a cor de dentro?',
      'Aumente a pedra e olhe a borda: ela ficou em degraus ou continuou lisa?',
    ],
    ideia:
      'No vetor, o desenho é feito de formas com pontos ligados por linhas ou curvas. Um ponto suave arredonda o canto. Fechar o caminho é o que fecha o contorno: com o caminho aberto, a cor de dentro continua, mas a linha da borda não dá a volta inteira. O preenchimento pinta o lado de dentro e o contorno a borda, e o vetor ampliado continua com a borda lisa.',
    trecho: experienciaDoJeito({
      title: 'Formas de vetor',
      ideia: [
        'A pedra vai ser desenhada em vetor. No vetor, o desenho é feito de formas: cada forma tem pontos, e o computador liga esses pontos com linhas ou curvas.',
        'Cada forma tem duas cores: o preenchimento, a cor de dentro, e o contorno, a cor da borda. E fechar o caminho é o que fecha o contorno: com o caminho aberto, a linha da borda não dá a volta inteira.',
      ],
      analogia: {
        texto:
          'Sabe ligar os pontos numa revista de passatempo? Você liga um número ao outro e, quando volta ao começo, a figura aparece fechada.',
        de: 'Sabe ligar os pontos',
        ate: 'a figura aparece fechada',
        desenho: 'o Zappy ligando os pontinhos numerados até fechar uma pedra',
        edicao: 'o Zappy ligando os pontos',
      },
      noJogo:
        'No seu jogo, a pedra é desenhada num quadro de 64 por 64. No jogo, ela aparece com 48 por 48, e o vetor continua com a borda lisinha.',
      pergunta: 'E se o caminho ficar aberto, a pedra perde a cor de dentro?',
      investigar: 'os pontos suaves, o caminho aberto, as duas cores e a pedra ampliada',
      recado: 'os pontos suaves, o caminho aberto, as duas cores e a pedra ampliada',
      cena: 'com a pedra de seis pontos, cinza e de contorno escuro, sem nenhum ponto escolhido',
    }),
  },
  5: {
    cena: 'jeito-camadas',
    metas: ['top-in-front', 'flame-behind', 'details-flicker', 'whole-jumps'],
    goalCopy: {
      'top-in-front': copia(
        'A forma do alto da lista aparece na frente',
        'Leve uma forma para o alto da pilha e observe o desenho.',
      ),
      'flame-behind': copia(
        'A chama no fundo fica atrás da pedra',
        'Leve a chama para o fundo da pilha e observe a pedra.',
      ),
      'details-flicker': copia(
        'Mudar só os detalhes faz a pedra viver',
        'No segundo quadro, mude só as crateras e as pontas das chamas e toque a Prévia.',
      ),
      'whole-jumps': copia(
        'Mudar a pedra inteira faz a pedra pular',
        'No segundo quadro, mude a pedra inteira de lugar e toque a Prévia.',
      ),
    },
    titulo: 'Camadas e crateras',
    instrucao: `Compare o desenho com a chama na frente e no fundo e a Prévia mudando só os detalhes ou a pedra inteira. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Quem está no alto da lista Camadas aparece na frente ou atrás?',
      'Leve a chama para o fundo e olhe se a pedra cobre a chama.',
      'No segundo quadro, compare mudar só as crateras com mudar a pedra inteira.',
    ],
    ideia:
      'As formas ficam empilhadas: a de cima da lista Camadas aparece na frente, e a chama levada para o fundo fica atrás da pedra. Numa animação, mudar só os detalhes (crateras e pontas das chamas) dá vida à pedra; mudar a pedra inteira de lugar faz a pedra pular.',
    trecho: experienciaDoJeito({
      title: 'Camadas e crateras',
      ideia: [
        'As formas do desenho ficam empilhadas, como folhas uma em cima da outra. A forma de cima aparece na frente e cobre o que está embaixo.',
        'No painel Camadas, a lista mostra a pilha: quem está no alto da lista aparece na frente.',
      ],
      analogia: {
        texto:
          'Sabe montar um sanduíche? O pão de cima cobre o queijo, e o queijo cobre o presunto. Se você mudar a ordem, o que aparece por cima muda.',
        de: 'Sabe montar um sanduíche',
        ate: 'o que aparece por cima muda',
        desenho: 'o Zappy montando um sanduíche e trocando a ordem das fatias',
        edicao: 'o Zappy e o sanduíche',
      },
      noJogo:
        'No seu jogo, a chama é a última forma desenhada, por isso ela começa no alto da lista Camadas. E, no segundo quadro, só as crateras e as pontas das chamas mudam: a pedra inteira fica no lugar.',
      pergunta: 'E se eu levar a chama para o fim da lista, onde ela vai aparecer?',
      investigar: 'a ordem das formas e o que muda de um quadro para o outro',
      recado: 'a ordem das formas e o que muda de um quadro para o outro',
      cena: 'com a chama no alto da lista Camadas, na frente da pedra, e a Prévia parada',
    }),
  },
  6: {
    cena: 'jeito-folha-quadros',
    metas: ['squashed-sheet', 'right-frame-size', 'wrong-size-cuts', 'animate-plays', 'box-stays'],
    goalCopy: {
      'squashed-sheet': copia(
        'Como imagem simples, as duas naves aparecem espremidas',
        'Use a folha inteira como imagem simples e observe a nave no jogo.',
      ),
      'right-frame-size': copia(
        'Com o quadro de 32, cada quadro tem uma nave inteira',
        'Recorte a folha com quadros de 32 por 32 e observe os quadros.',
      ),
      'wrong-size-cuts': copia(
        'Com o tamanho errado, os cortes saem errados',
        'Recorte a folha com outro tamanho de quadro e observe os quadros.',
      ),
      'animate-plays': copia(
        'Animar troca os quadros, e o fogo pulsa',
        'Com o recorte certo, ligue a animação e observe o motor.',
      ),
      'box-stays': copia(
        'A caixa de colisão fica do mesmo tamanho com qualquer desenho',
        'Mostre a caixa de colisão e compare antes e depois de trocar o desenho.',
      ),
    },
    titulo: 'A folha de quadros',
    instrucao: `Compare a nave com a folha inteira, com recortes de tamanhos diferentes, animada e com a caixa de colisão à vista. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Sem recorte, a folha inteira cabe no lugar da nave: como a nave aparece?',
      'Recorte com 32 por 32 e com outro tamanho e compare o desenho.',
      'Mostre a caixa de colisão antes e depois de trocar o desenho: ela mudou?',
    ],
    ideia:
      'O Pinta manda a animação para o jogo como uma folha de quadros: os quadros lado a lado numa imagem só. Sem recortar, a nave aparece espremida; recortada no tamanho de um quadro (32 por 32), aparece inteira; num tamanho errado, sai cortada. A animação passa os quadros, e a caixa de colisão da nave continua a mesma.',
    trecho: experienciaDoJeito({
      title: 'A folha de quadros',
      ideia: [
        'Quando o Pinta manda uma animação para o jogo, os quadros vão juntos numa imagem só, um do lado do outro. Essa imagem se chama folha de quadros.',
        'Para o jogo mostrar um quadro de cada vez, ele precisa saber o tamanho de cada quadro e recortar a folha.',
      ],
      analogia: {
        texto:
          'Sabe uma cartela de figurinhas? Elas vêm juntas na mesma folha, e você destaca uma de cada vez, no tamanho certo.',
        de: 'Sabe uma cartela de figurinhas',
        ate: 'no tamanho certo',
        desenho: 'o Zappy destacando figurinhas de uma cartela, uma por uma',
        edicao: 'o Zappy e a cartela',
      },
      noJogo:
        'No seu jogo, a sua nave tem dois quadros de 32 por 32. Sem recortar, o jogo mostra os dois juntos, espremidos no lugar da nave.',
      pergunta: 'E se eu recortar no tamanho errado?',
      investigar: 'a folha inteira, o recorte certo, o recorte errado e a caixa da nave',
      recado: 'a folha inteira, o recorte certo, o recorte errado e a caixa da nave',
      cena: 'com a folha minha-nave e a nave de antes no jogo',
    }),
  },
  7: {
    cena: 'jeito-pedras-animadas',
    metas: ['spawn-clock-count', 'anim-clock-speed', 'each-rock-animated', 'box-full'],
    goalCopy: {
      'spawn-clock-count': copia(
        'O relógio de nascer muda quantas pedras aparecem',
        'Mude só o relógio de nascer, deixe passar 6 segundos e conte as pedras.',
      ),
      'anim-clock-speed': copia(
        'A velocidade da animação muda o ritmo das crateras e das chamas',
        'Mude só a velocidade da animação e observe as crateras e as chamas mexendo.',
      ),
      'each-rock-animated': copia(
        'Cada pedra precisa ganhar a animação',
        'Tire a animação das pedras novas, deixe passar 6 segundos e compare com as pedras animadas.',
      ),
      'box-full': copia(
        'A caixa de 100% é a pedra inteira',
        'Mostre a caixa de colisão e compare a caixa de 100% com a caixa medida no desenho.',
      ),
    },
    titulo: 'Pedras que nascem animadas',
    instrucao: `Compare os dois relógios, as pedras com e sem animação e a caixa de cada pedra. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Mude só o relógio de nascer e deixe passar 6 segundos: as chamas mexem mais rápido ou nascem mais pedras?',
      'Mude só a velocidade da animação, deixe passar 6 segundos e compare as crateras e as chamas mexendo.',
      'Mostre a caixa de colisão: a caixa de 100% cobre a pedra inteira?',
    ],
    ideia:
      'Há dois relógios: o de nascer decide quantas pedras aparecem, e a velocidade da animação decide quantos desenhos por segundo cada pedra mostra. Cada pedra nova precisa ganhar a animação, e a caixa de 100% é a pedra inteira, seja qual for o desenho.',
    trecho: experienciaDoJeito({
      title: 'Pedras que nascem animadas',
      ideia: [
        'As pedras nascem a cada um segundo e meio, no relógio do jogo. Cada pedra que nasce é uma cópia nova, que precisa ganhar a animação dela.',
        'Agora há dois relógios: um decide quando nasce uma pedra, e o outro, quantos desenhos por segundo a pedra mostra.',
      ],
      analogia: {
        texto:
          'Sabe uma fábrica de brinquedos? A esteira decide quando sai um brinquedo novo, e cada brinquedo que sai já ganha a sua corda para se mexer.',
        de: 'Sabe uma fábrica de brinquedos',
        ate: 'a sua corda para se mexer',
        desenho:
          'o Zappy numa fábrica, com bonequinhos de corda saindo da esteira e já mexendo os braços',
        edicao: 'o Zappy e a fábrica de bonecos de corda',
      },
      noJogo: `No seu jogo, cada pedra nasce com o nome pedra e ganha a animação ${ANIMACAO_PEDRA}, com as crateras e as chamas mexendo, e a caixa de 100 por cento, do tamanho da pedra inteira.`,
      pergunta: 'E se eu deixar o relógio das pedras mais lento, as chamas mexem mais devagar?',
      investigar: 'os dois relógios, a animação de cada pedra e a caixa da pedra',
      recado: 'os dois relógios, a animação de cada pedra e a caixa da pedra',
      cena: 'com a folha minha-pedra e o jogo ainda sem nenhuma pedra',
    }),
  },
  8: {
    cena: 'jeito-versao-publicada',
    metas: ['snapshot', 'change-not-published', 'republish-updates', 'full-test-path'],
    goalCopy: {
      snapshot: copia(
        'Publicar guarda uma cópia do jogo daquele instante',
        'Publique o jogo e compare o projeto com o Mural.',
      ),
      'change-not-published': copia(
        'Mudar o projeto não muda o Mural',
        'Com o jogo publicado, mude o projeto e compare com o Mural.',
      ),
      'republish-updates': copia(
        'Enviar a versão nova e compartilhar de novo atualiza o Mural',
        'Envie a versão nova à equipe, compartilhe de novo e compare o projeto com o Mural.',
      ),
      'full-test-path': copia(
        'A partida inteira mostra se tudo funciona junto',
        'Teste a partida do começo ao fim: a abertura, o jogo, o resultado e o recomeço.',
      ),
    },
    titulo: 'A versão publicada',
    instrucao: `Compare o projeto com o Mural ao mudar o jogo e ao compartilhar a versão nova, e teste a partida inteira. ${FECHO_DA_INSTRUCAO}`,
    pistas: [
      'Com o jogo publicado, mude o projeto: o Mural mudou junto?',
      'Envie a versão nova, compartilhe de novo e compare o projeto com o Mural.',
      'Teste a abertura, a partida, o resultado e o recomeço, em ordem.',
    ],
    ideia:
      'Publicar no Mural guarda uma cópia do jogo daquele instante. Mudar o projeto depois não muda o Mural; para atualizar a cópia, envie a versão nova à equipe e compartilhe de novo. Por isso, vale testar a partida inteira antes de publicar.',
    trecho: experienciaDoJeito({
      title: 'A versão publicada',
      ideia: [
        'Quando você publica o jogo no Mural, o Mural guarda uma cópia do jogo daquele instante, como uma foto.',
        'Se você muda o projeto, a cópia do Mural continua a antiga, até você enviar a versão nova à equipe e compartilhar de novo.',
      ],
      analogia: {
        texto:
          'Sabe quando alguém tira uma foto sua? Se você troca de camiseta, a foto continua com a camiseta antiga. Para mostrar a nova, só tirando outra foto.',
        de: 'Sabe quando alguém tira uma foto sua',
        ate: 'só tirando outra foto',
        desenho: 'o Zappy numa foto de camiseta azul e, ao lado, o Zappy de camiseta verde',
        edicao: 'o Zappy e a foto',
      },
      noJogo:
        'No seu jogo, testar a partida inteira antes de publicar evita que a cópia do Mural fique com um erro que você só viu mais tarde.',
      pergunta: 'E se eu mudar o jogo depois de publicar, o Mural muda junto?',
      investigar: 'a cópia do Mural, o projeto e a partida inteira',
      recado: 'a cópia do Mural, o projeto e a partida inteira',
      cena: 'com o projeto na tela de início e o Mural ainda vazio, sem nenhuma publicação',
    }),
  },
}

/** A cena já está no catálogo da plataforma? */
export const cenaRegistrada = (cena: string): cena is SceneId =>
  (SCENE_IDS as readonly string[]).includes(cena)

/**
 * O texto das metas da experiência: o do catálogo da cena, quando ela já está na plataforma (com os
 * nomes dos botões da bancada), senão o provisório daqui.
 */
export function goalCopyDaExperiencia(
  aula: JeitoNumero,
): Record<string, { label: string; pedido: string }> {
  const e = JEITO_EXPERIENCIAS[aula]
  if (!cenaRegistrada(e.cena)) return structuredClone(e.goalCopy)
  const metas = SCENE_MODELS[e.cena].goals
  return Object.fromEntries(
    e.metas.map((id) => {
      const meta = metas.find((g) => g.id === id)
      if (!meta) throw new Error(`${e.cena}: a plataforma não tem a meta ${id}`)
      return [id, { label: meta.label, pedido: meta.pedido }]
    }),
  )
}

/** O bloco `experiencia` de uma aula (interativo, exploração livre com o Zappy). */
export function blocoDaExperiencia(aula: JeitoNumero) {
  const e = JEITO_EXPERIENCIAS[aula]
  return {
    kind: 'interactive',
    required: true,
    title: e.titulo,
    semPerguntaFinal: true,
    instructions: e.instrucao,
    hints: [...e.pistas],
    activity: {
      type: 'experimentation',
      scene: e.cena,
      cenario: 'nave',
      setup: {
        freeExploration: true,
        goals: [...e.metas],
        goalCopy: goalCopyDaExperiencia(aula),
      },
    },
  }
}

/** Os ids das oito cenas de experiência, na ordem das aulas. */
export const JEITO_CENAS_DE_EXPERIENCIA = (Object.keys(JEITO_EXPERIENCIAS) as unknown as string[])
  .map(Number)
  .sort((a, b) => a - b)
  .map((n) => JEITO_EXPERIENCIAS[n as JeitoNumero].cena)
