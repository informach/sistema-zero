/**
 * A fonte editorial das Aulas 5 a 8 de "O Jogo do Meu Jeito" (29/11/2026). Ver o cabeçalho de
 * `meu-jeito-conteudo-1-4.ts` (rótulos conferidos no código e o jeito de cada ferramenta).
 *
 * - Aula 5 (Pinta, a cadeia da pedra): abertura, experiência `jeito-camadas`, a chama atrás da
 *   pedra (Camadas, Levar bem para o fundo), o quadro 2 com as crateras e as pontas que mudam e o
 *   ritmo (o envio, que preenche a vaga `minha-pedra`), quiz.
 * - Aula 6 (Estúdio, vaga `minha-nave` em `add`): abertura, experiência `jeito-folha-quadros`, a
 *   imagem da nave, a folha de quadros e a animação (o envio; a caixa de 75% fica), quiz.
 * - Aula 7 (Estúdio, as duas vagas): abertura, experiência `jeito-pedras-animadas`, a folha da
 *   pedra, a pedra com nome e imagem, a animação ao nascer e a caixa de 100% (o envio), quiz.
 * - Aula 8 (Estúdio): abertura, experiência `jeito-versao-publicada`, a descrição do jogo, a
 *   partida inteira com a frase da vitória (o envio, com as regressões completas), quiz e o
 *   compartilhar opcional (a régua de `creator-journey-sharing-audit.test.ts` do members).
 *
 * ⚠️ Escrever no campo VAZIO do nome (depois de "chamado") não tem marca do robô: o `trocar` precisa
 * do valor de antes. Esse gesto vai em captura manual, como o Duplicar no Tiro triplo.
 */
import { encontrar, montagemPoder } from './construtor-poderes-conteudo'
import { ANIMACAO_PEDRA } from './meu-jeito-arte'
import {
  aberturaDoJeito,
  type JeitoAula,
  type JeitoTrecho,
  montagemPinta,
  trechoDoQuiz,
} from './meu-jeito-editorial'
import { JEITO_EXPERIENCIAS } from './meu-jeito-experiencias'
import { JEITO_GABARITO, type JeitoEtapa } from './meu-jeito-projeto'

const EXPANDIR: [voz: 'instrucao', texto: string, naTela: string] = [
  'instrucao',
  'Clique em Expandir, aqui em cima, para o Pinta ocupar a tela toda.',
  'clicar em **Expandir**',
]

const CAIXA_NAVE = 'Usar área de colisão de 75'
const FOLHA_NOVA = 'Carregar folha de quadros andar'
const FOLHA_NAVE = 'Carregar folha de quadros folhaNave'
const FOLHA_PEDRA = 'Carregar folha de quadros folhaPedra'
const ANIMAR_NOVO = 'Animar sprite heroi'
const ANIMAR_NAVE = 'Animar sprite nave'
const ANIMAR_PEDRA = 'Animar sprite pedra'
const RELOGIO = 'A cada 1.5 segundos'
const PEDRA_NASCE = 'No grupo asteroides criar um sprite'
const CAIXA_NOVA = 'Usar área de colisão de 80'
const FRASE_ANTIGA = `Escrever ${JEITO_GABARITO.fraseOriginal}`
const FRASE_NOVA = `Escrever ${JEITO_GABARITO.frase}`
const DESCRICAO_ANTIGA =
  'Nave Contra Asteroides. Enter começa. Setas esquerda e direita movem a nave. Cada aperto de Espaço dispara um laser. Acerte 20 asteroides antes de perder as três vidas. Asteroides que passam sem bater não tiram vida. Enter, depois do resultado, volta ao início.'

/** O Expandir das partes de Estúdio: o vídeo já começa expandido, então só aponta o botão. */
const EXPANDIR_ESTUDIO: [voz: 'instrucao', texto: string, naTela: string] = [
  'instrucao',
  'Clique em Expandir, aqui em cima, para o Estúdio ocupar a tela toda.',
  'apontar o botão no alto do Estúdio, que no vídeo já diz Reduzir [apontar "Reduzir"]',
]
/** A dica do campo no fim do bloco (molde de `meu-desenho-conteudo.ts`). */
const MOSTRAR_O_JOGO: [voz: 'instrucao', texto: string, naTela: string] = [
  'instrucao',
  'Se o jogo cobrir o fim do bloco, clique no menu de três pontinhos e em Mostrar o jogo, para esconder o jogo. Depois, faça o mesmo para ele voltar.',
  'apontar o menu de três pontinhos, sem abrir [apontar "Mais opções"]',
]
const PASSO_MOSTRAR_O_JOGO =
  'Se o jogo cobrir o fim do bloco, clique no menu de três pontinhos e em Mostrar o jogo, para esconder o jogo. Depois de trocar, faça o mesmo para ele voltar.'

const NOME_MANUAL =
  'O nome pedra, no campo vazio depois de chamado, vai em captura manual: clicar no campo, escrever pedra e confirmar (o robô não tem marca para escrever num campo vazio).'
const PARTIDA_MANUAL =
  'Jogar até um resultado vai em captura manual (a partida leva mais que o tempo de uma fala); o resto segue os verbos do palco.'

/** Aula 5: chamas atrás e crateras que mudam. */
function aula5(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'Chamas atrás, crateras que mudam',
      nome: 'Chamas atrás, crateras que mudam',
      boasVindas:
        'A sua pedra está pronta. Hoje ela ganha chamas atrás e crateras que mudam de lugar.',
      contexto:
        'No jogo pronto, cada pedra cai com chamas atrás dela, e as crateras trocam de lugar.',
      olha: {
        texto: 'Olha esta pedra: as chamas ficam atrás dela, e não na frente.',
        x: 400,
        y: 160,
      },
      pergunta: 'Como a chama fica atrás da pedra?',
      resposta: 'É a ordem das formas que decide. Você vai ver nesta aula.',
      convite: 'jogue a versão pronta e olhe as pedras de perto.',
      ponte: 'Jogue a versão pronta e olhe as chamas e as crateras das pedras.',
      naoFazer: 'Não mostrar o Pinta: o desenho vem nas próximas partes.',
    }),
    JEITO_EXPERIENCIAS[5].trecho,
    montagemPinta({
      key: 'chama',
      title: 'A chama atrás da pedra',
      objective:
        'Desenhar a chama com a Caneta e levar a chama para o fundo da pilha, atrás da pedra, com o painel Camadas.',
      inicio:
        'A parte começa com o bloco do Pinta da aula, que abre com a pedra enviada na aula passada.',
      falas: [
        [
          'conversa',
          'O Pinta abre com a pedra que você enviou na aula passada. Hoje ela ganha chamas, na parte de cima do quadro.',
          'apontar a pedra e a parte de cima livre',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Clique na Caneta e escolha um laranja no Preenchimento. No Contorno, escolha Sem cor.',
          'clicar em **Caneta**, escolher laranja no **Preenchimento** e **Sem cor** no **Contorno**',
        ],
        [
          'instrucao',
          'Marque os pontos de uma chama com três pontas, saindo de cima da pedra e entrando um pouco nela. Feche no ponto do começo.',
          'marcar os pontos da chama, com três pontas, entrando um pouco na pedra, e fechar',
        ],
        [
          'descoberta',
          'Olha só: a chama ficou na frente da pedra, cobrindo um pedaço dela. No painel Camadas, a chama está no alto da lista.',
          'apontar a chama cobrindo a pedra e o painel **Camadas**, com a chama no alto da lista',
        ],
        ['pergunta', 'E como eu levo a chama para trás?'],
        [
          'conversa',
          'Com a chama escolhida, clique em Levar bem para o fundo, na barra de cima. Ela desce para o fim da lista, e a pedra passa a cobrir a chama.',
          'clicar em **Levar bem para o fundo** e mostrar a chama no fim da lista **Camadas**',
        ],
        [
          'conversa',
          'No celular, a barra de cima não tem esse botão. Abra Cores e camadas, embaixo do desenho, e arraste a chama para o fim da lista Camadas.',
        ],
        [
          'instrucao',
          'Se quiser, faça uma chama menor, amarela, dentro da laranja. Antes de escolher o amarelo, clique em Selecionar e num lugar vazio do quadro para soltar a seleção. Assim, a chama laranja continua laranja.',
          'clicar em **Selecionar** e num lugar vazio do quadro, e mostrar a chama laranja sem a seleção',
        ],
        [
          'instrucao',
          'Com a Caneta e o amarelo, desenhe a chama menor. Leve a amarela para o fundo também e, depois, um passo para a frente, com Uma camada para a frente.',
          'desenhar uma chama amarela menor e ajustar a ordem',
        ],
      ],
      ponte:
        'Desenhe a chama com a Caneta, saindo de cima da pedra, e clique em Levar bem para o fundo para ela ficar atrás.',
      steps: [
        'O Pinta abre com a pedra da aula passada. Clique em Expandir.',
        'Clique na Caneta. No Preenchimento, escolha laranja; no Contorno, Sem cor.',
        'Marque os pontos de uma chama com três pontas, saindo de cima da pedra, e feche no ponto do começo.',
        'Com a chama escolhida, clique em Levar bem para o fundo, na barra de cima: no painel Camadas, ela vai para o fim da lista. No celular, abra Cores e camadas, embaixo do desenho, e arraste a chama para o fim da lista Camadas.',
        'Se quiser uma chama amarela menor, clique em Selecionar e num lugar vazio do quadro para soltar a seleção. Depois escolha o amarelo, desenhe com a Caneta, leve a amarela para o fundo e clique em Uma camada para a frente.',
      ],
      tests: ['A chama aparece atrás da pedra, e a pedra cobre a ponta de baixo da chama.'],
      ferramentas: [
        'Caneta',
        'Preenchimento',
        'Sem cor',
        'Camadas',
        'Levar bem para o fundo',
        'Selecionar',
        'Uma camada para a frente',
      ],
    }),
    montagemPinta({
      key: 'segundo-quadro',
      title: 'O quadro 2 da pedra',
      objective:
        'Trocar o quadro 2 vazio por uma cópia do quadro 1 e mudar só as crateras e as pontas das chamas.',
      inicio: 'A parte começa com a pedra e as chamas no quadro 1 e o quadro 2 vazio.',
      falas: [
        [
          'conversa',
          'Agora a pedra vai ganhar vida, com um quadro 2 quase igual ao quadro 1.',
          'apontar os dois quadros na faixa **Spritesheet**',
        ],
        EXPANDIR,
        [
          'instrucao',
          'Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro. Depois clique no quadro 1 e em Duplicar quadro.',
          'clicar no quadro 2, em **Apagar quadro**, no quadro 1 e em **Duplicar quadro**',
        ],
        [
          'instrucao',
          'No quadro 2 novo, clique em Fantasma do quadro anterior. O quadro 1 aparece clarinho por baixo.',
          'clicar em **Fantasma do quadro anterior**',
        ],
        [
          'instrucao',
          'Clique em Selecionar e arraste cada cratera um pouquinho para o lado. Só as crateras.',
          'clicar em **Selecionar** e arrastar duas crateras um pouquinho',
        ],
        [
          'instrucao',
          'Com Editar os pontos, clique na chama e puxe as pontas dela um pouco para cima.',
          'clicar em **Editar os pontos**, na chama, e puxar as pontas para cima',
        ],
        ['pergunta', 'E se eu arrastar a pedra inteira?'],
        [
          'conversa',
          'Aí a pedra pula a cada quadro. A pedra fica no lugar, e só os detalhes mudam.',
        ],
      ],
      ponte:
        'Apague o quadro 2 vazio, duplique o quadro 1 e, com o Fantasma, mude só as crateras e as pontas das chamas.',
      steps: [
        'Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro. Clique no quadro 1 e em Duplicar quadro.',
        'No quadro 2 novo, clique em Fantasma do quadro anterior.',
        'Com Selecionar, arraste cada cratera um pouquinho para o lado.',
        'Com Editar os pontos, puxe as pontas da chama um pouco para cima. Não mexa na pedra inteira.',
      ],
      tests: ['No quadro 2, a pedra está no mesmo lugar; só as crateras e as pontas mudaram.'],
      ferramentas: [
        'Apagar quadro',
        'Duplicar quadro',
        'Fantasma do quadro anterior',
        'Selecionar',
        'Editar os pontos',
      ],
    }),
    montagemPinta({
      key: 'ritmo',
      title: 'O ritmo da pedra',
      objective:
        'Tocar a Prévia, conferir que a pedra não pula e enviar o desenho, que vai para o jogo como minha-pedra.',
      inicio: 'A parte começa com os dois quadros da pedra prontos.',
      falas: [
        ['conversa', 'Hora de ver a pedra viva.', 'apontar a **Prévia**'],
        EXPANDIR,
        [
          'instrucao',
          'Na Prévia, clique em Reproduzir. As crateras e as chamas mexem, e a pedra fica no lugar.',
          'clicar em **Reproduzir** na **Prévia** e deixar a pedra animar',
        ],
        ['pergunta', 'E se a pedra estiver pulando?'],
        [
          'conversa',
          'Então ela mudou de lugar no quadro 2. Volte ao quadro 2 e arraste a pedra de volta, com o Fantasma ligado.',
        ],
        [
          'descoberta',
          'Quando você envia, a pedra fica guardada com o nome minha-pedra. Na Aula 7, cada pedra do jogo vai nascer com o seu desenho.',
        ],
      ],
      ponte:
        'Na Prévia, clique em Reproduzir e confira que só as crateras e as chamas mexem, sem a pedra pular.',
      steps: [
        'Na Prévia, clique em Reproduzir: as crateras e as chamas mexem, e a pedra fica no lugar.',
        'Se a pedra pular, volte ao quadro 2 e arraste a pedra de volta, com o Fantasma ligado.',
        'Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar: o desenho fica guardado com o nome minha-pedra, para a Aula 7.',
      ],
      tests: ['Na Prévia, a pedra anima sem pular.', 'Aparece a mensagem Desenho enviado!'],
      ferramentas: ['Prévia', 'Reproduzir', 'Fantasma do quadro anterior'],
      entrega: {
        reconhecimento: 'Pronto, a sua pedra tem chamas atrás e crateras que mudam!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar nas camadas e nos quadros. Quando aparecer Desenho enviado!, clique em Próxima parte.',
      },
    }),
    trechoDoQuiz('Pense nas camadas e nos quadros'),
  ]
  return {
    numero: 5,
    slug: 'aula-05',
    title: 'Chamas atrás, crateras que mudam',
    ferramenta: 'pinta',
    trechos,
  }
}

/** Aula 6: a nave desenhada entra no jogo (imagem, folha e animação). */
function aula6(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'A sua nave no jogo',
      nome: 'A sua nave no jogo',
      boasVindas: 'Chegou a hora: a nave que você desenhou vai entrar no seu jogo.',
      contexto:
        'No jogo pronto, a nave é um desenho do Pinta, com o motor pulsando, e as regras são as de sempre.',
      olha: {
        texto: 'Olha a nave aqui embaixo: o desenho mudou, mas ela anda e dispara como antes.',
        x: 400,
        y: 428,
      },
      pergunta: 'E a minha nave vai pulsar igual a essa?',
      resposta: 'Vai! Nesta aula, você ensina o jogo a mostrar um quadro de cada vez.',
      convite: 'jogue a versão pronta, mova a nave e dispare.',
      ponte: 'Jogue a versão pronta: mova a nave, dispare e olhe o motor pulsando.',
      naoFazer: 'Não mostrar os blocos: a descoberta é da criança.',
    }),
    JEITO_EXPERIENCIAS[6].trecho,
    montagemPoder<JeitoEtapa>({
      key: 'trocar-nave',
      title: 'A sua nave no lugar da nave',
      etapa: 'nave-imagem',
      objective:
        'Trocar a imagem do sprite nave por minha-nave, o seu desenho, com o mesmo tamanho e a mesma caixa.',
      ponte:
        'Troque a nave: em Ao iniciar, no bloco Criar sprite nave, troque nave-falcao-azul por minha-nave. A largura e a altura continuam.',
      falas: [
        [
          'conversa',
          'O seu desenho da nave já chegou aqui: ele está nos materiais do jogo, com o nome minha-nave.',
          '[apontar prévia]',
        ],
        [
          'instrucao',
          'Clique no menu de três pontinhos, lá em cima, e depois em Imagens. Role a lista até o fim.',
          '[clicar "Mais opções"] [clicar "Imagens"]',
        ],
        [
          'descoberta',
          'Tá vendo? A sua nave está aqui, com o selo Seu desenho da aula. Os dois quadros vêm lado a lado, na mesma imagem. Clique em Fechar.',
          '[apontar "minha-nave"] [clicar "Fechar"]',
        ],
        EXPANDIR_ESTUDIO,
        encontrar('Ao iniciar'),
        [
          'instrucao',
          'Procure o bloco Criar sprite nave. No fim dele está a imagem nave-falcao-azul.',
          '[apontar bloco "Criar sprite nave"]',
        ],
        MOSTRAR_O_JOGO,
        [
          'instrucao',
          'Clique em nave-falcao-azul e escolha minha-nave. A largura 56 e a altura 64 continuam.',
          '[abrir campo "nave-falcao-azul" em "Criar sprite nave"] [escolher "minha-nave" em "Criar sprite nave"]',
        ],
        [
          'teste',
          'Clique em Rodar de novo e aperte Enter. A nave é a sua, mas aparece espremida.',
          '[rodar de novo] [tecla Enter] [apontar prévia 400 428]',
        ],
        ['pergunta', 'Por que a minha nave ficou espremida?'],
        [
          'conversa',
          'Porque a imagem minha-nave tem os dois quadros juntos, um do lado do outro. Na próxima parte, o jogo aprende a recortar um quadro de cada vez.',
        ],
      ],
      steps: [
        'Se quiser ver o desenho, abra o menu de três pontinhos e Imagens, e role até o fim: a minha-nave tem o selo Seu desenho da aula. Clique em Fechar.',
        'Clique em Expandir. Encontre a área Ao iniciar e procure o bloco Criar sprite nave.',
        PASSO_MOSTRAR_O_JOGO,
        'Clique em nave-falcao-azul e escolha minha-nave. Largura 56 e altura 64 continuam.',
      ],
      tests: [
        'A nave aparece com o seu desenho, ainda espremida, e voa até a borda direita.',
        'O bloco Usar área de colisão de 75% da nave continua logo abaixo.',
      ],
      blockLabels: ['Criar sprite nave com imagem minha-nave'],
      blockTypes: ['sz_g2d_create_image_sprite', 'sz_g2d_set_hitbox_scale'],
      conferencia:
        'em Ao iniciar, o bloco Criar sprite nave usa a imagem minha-nave, com largura 56 e altura 64, e a área de colisão de 75% continua',
      mostrar: 'Criar sprite nave',
    }),
    montagemPoder<JeitoEtapa>({
      key: 'folha-nave',
      title: 'A folha de quadros da nave',
      etapa: 'folha-nave',
      objective:
        'Carregar a folha folhaNave da imagem minha-nave, com quadros de 32 por 32, o tamanho de um quadro do desenho.',
      ponte:
        'Carregue a folha: logo abaixo da área de colisão da nave, Carregar folha de quadros folhaNave da imagem minha-nave, com quadros de 32 por 32.',
      falas: [
        [
          'conversa',
          'A imagem minha-nave é uma folha de quadros: uma tira com os dois desenhos, de 32 por 32 cada um. O bloco Carregar folha de quadros ensina o jogo a recortar a tira.',
          '[apontar prévia 400 428]',
        ],
        encontrar('Ao iniciar'),
        [
          'instrucao',
          'Logo abaixo de Usar área de colisão de 75 por cento, a da nave, encaixe Carregar folha de quadros, de Jogo 2D, Sprites e Animação.',
          `[arrastar até "${CAIXA_NAVE}"] [abrir categoria Jogo 2D > Sprites > Animação] [encaixar "Carregar folha de quadros" abaixo de "${CAIXA_NAVE}"]`,
        ],
        [
          'instrucao',
          'No nome, troque andar por folhaNave, com o N maiúsculo.',
          `[trocar "andar" por "folhaNave" em "${FOLHA_NOVA}"]`,
        ],
        [
          'instrucao',
          'Na imagem, troque heroi-andando por minha-nave.',
          `[trocar "heroi-andando" por "minha-nave" em "${FOLHA_NAVE}"]`,
        ],
        [
          'instrucao',
          'Os quadros já vêm com 32 por 32, o tamanho de um quadro do seu desenho. Deixe assim.',
          `[apontar bloco "${FOLHA_NAVE}"]`,
        ],
        ['pergunta', 'E por que a nave continua espremida?'],
        [
          'conversa',
          'Porque o bloco só prepara a folha. Quem mostra um quadro de cada vez é a animação, na próxima parte.',
        ],
      ],
      steps: [
        'Em Ao iniciar, logo abaixo de Usar área de colisão de 75% da nave: Carregar folha de quadros (Jogo 2D → Sprites → Animação).',
        'No nome, escreva folhaNave. Na imagem, escolha minha-nave. Os quadros ficam com 32 por 32.',
      ],
      tests: ['O jogo continua igual: a folha só fica preparada.'],
      blockLabels: [
        'Carregar folha de quadros folhaNave da imagem minha-nave com quadros de 32 x 32',
      ],
      blockTypes: ['sz_g2d_load_spritesheet'],
      conferencia:
        'em Ao iniciar, o bloco Carregar folha de quadros tem o nome folhaNave, a imagem minha-nave e quadros de 32 por 32',
      mostrar: FOLHA_NAVE,
      semEfeitoVisivel: true,
    }),
    montagemPoder<JeitoEtapa>({
      key: 'animar-nave',
      title: 'A nave animada',
      etapa: 'nave-animada',
      objective:
        'Animar a nave com a folha folhaNave, do quadro 0 ao 1, conservando a caixa de colisão de 75%.',
      ponte:
        'Anime a nave: logo abaixo da folha, Animar sprite nave com a folha folhaNave, na animação voando.',
      falas: [
        ['conversa', 'Agora a nave vai mostrar um quadro de cada vez.'],
        [
          'instrucao',
          'Logo abaixo de Carregar folha de quadros folhaNave, encaixe Animar sprite, também de Jogo 2D, Sprites e Animação.',
          `[abrir categoria Jogo 2D > Sprites > Animação] [encaixar "Animar sprite" abaixo de "${FOLHA_NAVE}"]`,
        ],
        [
          'instrucao',
          'Troque heroi por nave e andar por folhaNave.',
          `[trocar "heroi" por "nave" em "${ANIMAR_NOVO}"] [trocar "andar" por "folhaNave" em "${ANIMAR_NAVE}"]`,
        ],
        [
          'instrucao',
          'Na animação, clique em Escolher e escolha voando, o nome que veio do Pinta. Os quadros ficam do 0 ao 1.',
          `[abrir campo "Escolher" em "${ANIMAR_NAVE}"] [escolher "voando" em "${ANIMAR_NAVE}"]`,
        ],
        [
          'descoberta',
          'A caixa de colisão de 75 por cento continua a mesma: o desenho mudou, e a área que bate nas pedras não.',
        ],
        [
          'teste',
          'Clique em Rodar de novo e aperte Enter. A nave agora é a sua, do tamanho da nave de antes, e o motor pulsa. Mova a nave e dispare.',
          '[rodar de novo] [tecla Enter] [segurar tecla ArrowRight por 0,6 s] [tecla Space]',
        ],
        ['pergunta', 'E a minha nave ficou mais fácil de acertar?'],
        [
          'conversa',
          'Não ficou. Ela continua com a mesma caixa: o jogo ficou do seu jeito, e as regras continuam as mesmas.',
        ],
      ],
      steps: [
        'Logo abaixo de Carregar folha de quadros folhaNave: Animar sprite (Jogo 2D → Sprites → Animação).',
        'Troque heroi por nave e andar por folhaNave. Na animação, escolha voando: os quadros ficam do 0 ao 1.',
      ],
      tests: [
        'A nave aparece inteira, no tamanho de sempre, com o motor pulsando.',
        'A nave voa até a borda, dispara um laser por toque, e as pedras nascem só depois do Enter.',
      ],
      blockLabels: ['Animar sprite nave com a folha folhaNave na animação voando'],
      blockTypes: ['sz_g2d_animate_sprite', 'sz_g2d_load_spritesheet'],
      conferencia:
        'em Ao iniciar, logo abaixo da folha folhaNave, o bloco Animar sprite nave usa a folha folhaNave, do quadro 0 ao 1, e a área de colisão de 75% continua',
      mostrar: ANIMAR_NAVE,
      entrega: {
        reconhecimento: 'Pronto, a nave do jogo agora é o seu desenho, e ela pulsa!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar na folha de quadros. Quando aparecer Projeto enviado!, clique em Próxima parte.',
        saida: 'Próxima parte',
      },
    }),
    trechoDoQuiz('Pense na folha de quadros'),
  ]
  return { numero: 6, slug: 'aula-06', title: 'A sua nave no jogo', ferramenta: 'estudio', trechos }
}

/** Aula 7: as pedras desenhadas nascem animadas, com a caixa de 100%. */
function aula7(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'As suas pedras nascem animadas',
      nome: 'As suas pedras nascem animadas',
      boasVindas:
        'Agora são as suas pedras que vão cair no jogo, animadas, com as crateras e as chamas mexendo.',
      contexto:
        'No jogo pronto, cada pedra que nasce é um desenho do Pinta, com as crateras mudando.',
      olha: {
        texto: 'Repare: toda pedra nova já nasce animada, com as crateras e as chamas mexendo.',
        x: 400,
        y: 120,
      },
      pergunta: 'Cada pedra precisa aprender a se mexer sozinha?',
      resposta: 'Ela precisa ganhar a animação ao nascer. Você vai ver como nesta aula.',
      convite: 'jogue a versão pronta e olhe as pedras nascendo.',
      ponte:
        'Jogue a versão pronta e olhe as pedras nascendo animadas, com as crateras e as chamas mexendo.',
      naoFazer: 'Não mostrar os blocos: a descoberta é da criança.',
    }),
    JEITO_EXPERIENCIAS[7].trecho,
    montagemPoder<JeitoEtapa>({
      key: 'folha-pedra',
      title: 'A folha de quadros da pedra',
      etapa: 'folha-pedra',
      objective: 'Carregar a folha folhaPedra da imagem minha-pedra, com quadros de 64 por 64.',
      ponte:
        'Carregue a folha da pedra: logo abaixo de Animar sprite nave, Carregar folha de quadros folhaPedra da imagem minha-pedra, com quadros de 64 por 64.',
      falas: [
        [
          'conversa',
          'Agora é a vez das pedras. A sua pedra chegou aos materiais com o nome minha-pedra, em quadros de 64 por 64.',
          '[apontar prévia]',
        ],
        EXPANDIR_ESTUDIO,
        encontrar('Ao iniciar'),
        [
          'instrucao',
          'Logo abaixo de Animar sprite nave, encaixe outro Carregar folha de quadros, de Jogo 2D, Sprites e Animação.',
          `[arrastar até "${ANIMAR_NAVE}"] [abrir categoria Jogo 2D > Sprites > Animação] [encaixar "Carregar folha de quadros" abaixo de "${ANIMAR_NAVE}"]`,
        ],
        [
          'instrucao',
          'Troque andar por folhaPedra e heroi-andando por minha-pedra.',
          `[trocar "andar" por "folhaPedra" em "${FOLHA_NOVA}"] [trocar "heroi-andando" por "minha-pedra" em "${FOLHA_PEDRA}"]`,
        ],
        [
          'instrucao',
          'Nos quadros, troque os dois 32 por 64: a pedra foi desenhada num quadro maior.',
          `[trocar "32" por "64" em "${FOLHA_PEDRA}"] [trocar "32" por "64" em "${FOLHA_PEDRA}"]`,
        ],
        ['pergunta', 'E se eu deixar 32?'],
        [
          'conversa',
          'Aí o jogo recortaria só um pedaço da pedra. O tamanho do quadro precisa ser o mesmo do desenho.',
        ],
      ],
      steps: [
        'Clique em Expandir. Em Ao iniciar, logo abaixo de Animar sprite nave: Carregar folha de quadros (Jogo 2D → Sprites → Animação).',
        'No nome, escreva folhaPedra. Na imagem, escolha minha-pedra. Nos quadros, troque os dois 32 por 64.',
      ],
      tests: ['O jogo continua igual: a folha da pedra só fica preparada.'],
      blockLabels: [
        'Carregar folha de quadros folhaPedra da imagem minha-pedra com quadros de 64 x 64',
      ],
      blockTypes: ['sz_g2d_load_spritesheet'],
      conferencia:
        'em Ao iniciar, o bloco Carregar folha de quadros tem o nome folhaPedra, a imagem minha-pedra e quadros de 64 por 64',
      mostrar: FOLHA_PEDRA,
      semEfeitoVisivel: true,
    }),
    montagemPoder<JeitoEtapa>({
      key: 'trocar-pedra',
      title: 'A sua pedra no relógio',
      etapa: 'pedra-imagem',
      objective:
        'No relógio de 1,5 segundo, criar cada pedra com o nome pedra e a imagem minha-pedra, em 48 por 48.',
      ponte:
        'Troque a pedra: no relógio A cada 1.5 segundos, escreva pedra depois de chamado e troque asteroide-rocha-lunar por minha-pedra.',
      falas: [
        [
          'conversa',
          'As pedras nascem no relógio A cada 1.5 segundos. É lá que a imagem da pedra é escolhida.',
        ],
        encontrar('Enquanto estiver rodando'),
        [
          'instrucao',
          'Siga até o relógio A cada 1.5 segundos. Dentro do Se jogando, procure No grupo asteroides criar um sprite.',
          `[arrastar até "${RELOGIO}"] [apontar bloco "${PEDRA_NASCE}"]`,
        ],
        [
          'instrucao',
          'Depois de chamado, escreva pedra. Com um nome, cada pedra que nasce pode ganhar a animação e a caixa logo em seguida.',
          `[apontar bloco "${PEDRA_NASCE}"]`,
        ],
        MOSTRAR_O_JOGO,
        [
          'instrucao',
          'No fim do bloco, troque asteroide-rocha-lunar por minha-pedra. A largura e a altura continuam 48.',
          `[trocar "asteroide-rocha-lunar" por "minha-pedra" em "${PEDRA_NASCE}"]`,
        ],
        [
          'teste',
          'Clique em Rodar de novo e aperte Enter. As pedras são as suas, mas espremidas: a folha ainda não foi usada.',
          '[rodar de novo] [tecla Enter] [apontar prévia 400 120]',
        ],
        ['pergunta', 'Um nome só serve para todas as pedras?'],
        [
          'conversa',
          'Serve. O bloco roda de novo a cada pedra que nasce, e o nome vale para a pedra que acabou de nascer.',
        ],
      ],
      steps: [
        'Em Enquanto estiver rodando, siga até o relógio A cada 1.5 segundos. Dentro do Se jogando, no bloco No grupo asteroides criar um sprite, escreva pedra depois de chamado.',
        PASSO_MOSTRAR_O_JOGO,
        'No fim do bloco, troque asteroide-rocha-lunar por minha-pedra. Largura e altura continuam 48.',
      ],
      tests: ['Só depois do Enter as pedras nascem, com o seu desenho, ainda espremidas.'],
      blockLabels: ['No grupo asteroides criar um sprite chamado pedra com imagem minha-pedra'],
      blockTypes: ['sz_g2d_spawn_image_in_group', 'sz_g2d_every_seconds'],
      conferencia:
        'no relógio A cada 1.5 segundos, dentro do Se jogando, o bloco que cria a pedra tem o nome pedra e a imagem minha-pedra, em 48 por 48',
      mostrar: PEDRA_NASCE,
      notaDeGravacao: NOME_MANUAL,
    }),
    montagemPoder<JeitoEtapa>({
      key: 'animar-pedra',
      title: 'A pedra nasce animada',
      etapa: 'pedra-animada',
      objective:
        'Logo depois de criar a pedra, animar pedra com a folha folhaPedra, do quadro 0 ao 1.',
      ponte: `Anime cada pedra: logo abaixo do bloco que cria a pedra, Animar sprite pedra com a folha folhaPedra, na animação ${ANIMACAO_PEDRA}.`,
      falas: [
        ['conversa', 'Agora cada pedra vai nascer animada.'],
        [
          'instrucao',
          'Logo abaixo de No grupo asteroides criar um sprite chamado pedra, ainda dentro do Se jogando, encaixe Animar sprite, de Jogo 2D, Sprites e Animação.',
          `[abrir categoria Jogo 2D > Sprites > Animação] [encaixar "Animar sprite" abaixo de "${PEDRA_NASCE}"]`,
        ],
        [
          'instrucao',
          `Troque heroi por pedra e andar por folhaPedra. Na animação, clique em Escolher e escolha ${ANIMACAO_PEDRA}, o nome que veio do Pinta.`,
          `[trocar "heroi" por "pedra" em "${ANIMAR_NOVO}"] [trocar "andar" por "folhaPedra" em "${ANIMAR_PEDRA}"] [abrir campo "Escolher" em "${ANIMAR_PEDRA}"] [escolher "${ANIMACAO_PEDRA}" em "${ANIMAR_PEDRA}"]`,
        ],
        [
          'descoberta',
          'Agora há dois relógios: o A cada 1.5 segundos decide quando nasce uma pedra, e a animação decide quantos desenhos por segundo cada pedra mostra.',
        ],
        [
          'teste',
          'Clique em Rodar de novo e aperte Enter. Cada pedra nasce animada, com as crateras e as chamas mexendo.',
          '[rodar de novo] [tecla Enter] [apontar prévia 400 160]',
        ],
      ],
      steps: [
        'Logo abaixo do bloco que cria a pedra, no mesmo Se jogando: Animar sprite (Jogo 2D → Sprites → Animação).',
        `Troque heroi por pedra e andar por folhaPedra. Na animação, escolha ${ANIMACAO_PEDRA}: os quadros ficam do 0 ao 1.`,
      ],
      tests: ['Cada pedra nasce animada, no tamanho de sempre, só depois do Enter.'],
      blockLabels: [`Animar sprite pedra com a folha folhaPedra na animação ${ANIMACAO_PEDRA}`],
      blockTypes: ['sz_g2d_animate_sprite'],
      conferencia:
        'logo abaixo do bloco que cria a pedra, no mesmo Se jogando, o Animar sprite pedra usa a folha folhaPedra, do quadro 0 ao 1',
      mostrar: ANIMAR_PEDRA,
    }),
    montagemPoder<JeitoEtapa>({
      key: 'caixa-pedra',
      title: 'A caixa da pedra',
      etapa: 'caixa-pedra',
      objective:
        'Dar a cada pedra a área de colisão de 100%: a pedra inteira, de 48 por 48, seja qual for o desenho.',
      ponte:
        'Dê a caixa à pedra: logo abaixo de Animar sprite pedra, Usar área de colisão de 100% para o sprite pedra.',
      falas: [
        [
          'conversa',
          'O seu desenho pode ter espaço vazio em volta da pedra. Sem escolher a caixa, o jogo mede a caixa pela tinta do desenho.',
        ],
        [
          'instrucao',
          'Logo abaixo de Animar sprite pedra, encaixe Usar área de colisão, de Jogo 2D, Colisões e Área de contato.',
          `[abrir categoria Jogo 2D > Colisões > Área de contato] [encaixar "Usar área de colisão" abaixo de "${ANIMAR_PEDRA}"]`,
        ],
        [
          'instrucao',
          'Troque 80 por 100 e jogador por pedra.',
          `[trocar "80" por "100" em "${CAIXA_NOVA}"] [trocar "jogador" por "pedra" em "Usar área de colisão de 100"]`,
        ],
        [
          'descoberta',
          'Com 100 por cento, a caixa é a pedra inteira, 48 por 48, como as pedras do jogo de antes. O seu desenho muda o que você vê, e a regra continua a mesma.',
        ],
        [
          'teste',
          'Clique em Rodar de novo e aperte Enter. Dispare nas suas pedras e deixe uma bater na nave.',
          '[rodar de novo] [tecla Enter] [tecla Space] [segurar tecla ArrowLeft por 0,5 s]',
        ],
        ['pergunta', 'E se a minha pedra tiver muito espaço vazio em volta?'],
        [
          'conversa',
          'A caixa continua a mesma: 48 por 48. O desenho muda o que você vê, e a caixa decide o que bate.',
        ],
      ],
      steps: [
        'Logo abaixo de Animar sprite pedra, no mesmo Se jogando: Usar área de colisão (Jogo 2D → Colisões → Área de contato).',
        'Troque 80 por 100 e jogador por pedra.',
      ],
      tests: [
        'Os tiros acertam as suas pedras, e uma pedra que bate tira uma vida.',
        'A nave continua animada, com a caixa de 75%, e voa até a borda.',
      ],
      blockLabels: ['Usar área de colisão de 100 % do tamanho para o sprite pedra'],
      blockTypes: ['sz_g2d_set_hitbox_scale'],
      conferencia:
        'logo abaixo de Animar sprite pedra, no mesmo Se jogando, o bloco Usar área de colisão tem 100 e o sprite pedra',
      mostrar: 'Usar área de colisão de 100',
      entrega: {
        reconhecimento: 'Pronto, as suas pedras nascem animadas, com a caixa de sempre!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar nos dois relógios. Quando aparecer Projeto enviado!, clique em Próxima parte.',
        saida: 'Próxima parte',
      },
    }),
    trechoDoQuiz('Pense nas pedras animadas'),
  ]
  return {
    numero: 7,
    slug: 'aula-07',
    title: 'As suas pedras nascem animadas',
    ferramenta: 'estudio',
    trechos,
  }
}

/** Aula 8: a descrição, a partida inteira, o quiz e o compartilhar opcional. */
function aula8(): JeitoAula {
  const trechos: JeitoTrecho[] = [
    aberturaDoJeito({
      title: 'Teste e compartilhe',
      nome: 'Teste e compartilhe',
      boasVindas: 'Esta é a última aula. O seu jogo já tem a sua nave e as suas pedras.',
      contexto:
        'Hoje você conta como é o seu jogo, testa a partida inteira e, se quiser, mostra o jogo no Mural.',
      olha: { texto: 'Olha a abertura: antes do Enter, nada se mexe.', x: 400, y: 240 },
      pergunta: 'E se eu achar um erro depois de publicar?',
      resposta:
        'Dá para consertar o jogo e levar a versão nova para o Mural. Nesta aula você vai entender como.',
      convite: 'jogue a versão pronta até o fim e aperte Enter no resultado.',
      ponte: 'Jogue a versão pronta até o fim e aperte Enter na tela do resultado.',
      naoFazer: 'Não mostrar os blocos nem o Mural.',
    }),
    JEITO_EXPERIENCIAS[8].trecho,
    montagemPoder<JeitoEtapa>({
      key: 'descricao',
      title: 'A descrição do seu jogo',
      etapa: 'descricao',
      objective:
        'Trocar a descrição para leitor de tela pela do seu jogo, falando da sua nave e das suas pedras.',
      ponte:
        'Descreva o jogo: em Ao iniciar, no bloco Descrever o jogo para leitor de tela, conte como é o seu jogo, com a sua nave e as suas pedras.',
      falas: [
        [
          'conversa',
          'O jogo tem uma descrição para quem usa leitor de tela, um programa que lê a tela em voz alta. Ela ainda fala da Nave Contra Asteroides.',
          '[apontar prévia]',
        ],
        encontrar('Ao iniciar'),
        [
          'instrucao',
          'Procure o bloco Descrever o jogo para leitor de tela.',
          '[apontar bloco "Descrever o jogo"]',
        ],
        [
          'instrucao',
          'Clique no texto e escreva como é o seu jogo: o nome que você deu, a sua nave, as suas pedras e como se joga. Eu vou começar pelo nome do meu jogo.',
          `[trocar "${DESCRICAO_ANTIGA}" por "${JEITO_GABARITO.descricao}" em "Descrever o jogo"]`,
        ],
        ['pergunta', 'Quem vai ler essa descrição?'],
        [
          'conversa',
          'Quem não enxerga a tela. O leitor de tela lê o texto em voz alta, e a pessoa fica sabendo como é o jogo.',
        ],
      ],
      steps: [
        'Encontre a área Ao iniciar e procure o bloco Descrever o jogo para leitor de tela.',
        'Clique no texto e, no lugar da descrição antiga, da Nave Contra Asteroides, escreva como é o seu jogo: o nome, a sua nave, as suas pedras e como se joga.',
      ],
      tests: ['A descrição fala da sua nave e das suas pedras, com o nome do seu jogo.'],
      blockLabels: ['Descrever o jogo para leitor de tela'],
      blockTypes: ['sz_g2d_set_stage_description'],
      conferencia:
        'em Ao iniciar, o bloco Descrever o jogo para leitor de tela conta como é o seu jogo, com a nave e as pedras, no lugar da descrição antiga',
      mostrar: 'Descrever o jogo',
      semEfeitoVisivel: true,
    }),
    montagemPoder<JeitoEtapa>({
      key: 'teste-completo',
      title: 'A partida inteira',
      etapa: 'final',
      objective:
        'Escrever a frase da vitória e testar a partida inteira: a abertura parada, a partida, um resultado e o recomeço.',
      ponte:
        'Escreva a sua frase da vitória e teste a partida inteira: a abertura parada, a sua nave e as suas pedras, um resultado e o recomeço com Enter.',
      falas: [
        [
          'conversa',
          'Antes de mostrar o seu jogo, vale testar a partida inteira, do começo ao fim, como quem joga pela primeira vez.',
          '[apontar prévia]',
        ],
        encontrar('Enquanto estiver rodando'),
        [
          'instrucao',
          'Siga até Se o estado do jogo é vitoria e procure o Escrever do meio, com Boa viagem, comandante!.',
          `[arrastar até "${FRASE_ANTIGA}"] [apontar bloco "${FRASE_ANTIGA}"]`,
        ],
        [
          'instrucao',
          'Clique no texto e escreva a sua frase da vitória. Eu vou escrever: Voei com a minha nave do meu jeito!',
          `[trocar "${JEITO_GABARITO.fraseOriginal}" por "${JEITO_GABARITO.frase}" em "${FRASE_ANTIGA}"]`,
        ],
        [
          'teste',
          'Clique em Rodar de novo. Antes do Enter, nada se mexe. Aperte Enter, mova a nave, dispare e deixe uma pedra bater.',
          '[rodar de novo] [segurar tecla ArrowRight por 0,3 s] [tecla Space] [tecla Enter] [segurar tecla ArrowLeft por 0,4 s] [tecla Space]',
        ],
        [
          'teste',
          'Jogue até o fim. Depois do resultado, aperte Enter: a abertura volta, com zero acertos e três vidas.',
          '[tecla Enter] [apontar prévia 60 32]',
        ],
        ['pergunta', 'Por que testar tudo de novo, se cada parte já funcionava?'],
        [
          'conversa',
          'Porque uma mudança pode atrapalhar outra. A partida inteira mostra se tudo funciona junto.',
        ],
      ],
      steps: [
        'Encontre a área Enquanto estiver rodando e siga até Se o estado do jogo é vitoria.',
        'No Escrever do meio, em y 232, troque Boa viagem, comandante! pela sua frase da vitória.',
        'Clique em Rodar de novo e teste: antes do Enter nada se mexe; na partida, a sua nave anima, dispara e as suas pedras nascem animadas; jogue até um resultado e aperte Enter.',
      ],
      tests: [
        'A abertura espera o Enter, com zero acertos, três vidas e meta 20.',
        'Na partida, a nave voa até a borda, cada Espaço cria um laser e as pedras nascem animadas.',
        'Depois do resultado, o Enter volta à abertura.',
      ],
      blockLabels: [`${FRASE_NOVA} em x 400 y 232`],
      blockTypes: ['sz_g2d_draw_label', 'sz_g2d_scene_is'],
      conferencia:
        'em Se o estado do jogo é vitoria, o Escrever do meio tem a sua frase, e a nave, as pedras, as caixas e a descrição continuam como você deixou',
      mostrar: FRASE_NOVA,
      notaDeGravacao: PARTIDA_MANUAL,
      entrega: {
        reconhecimento: 'Pronto, o seu jogo está testado do começo ao fim, do seu jeito!',
        depois:
          'Depois do envio, ainda tem algumas perguntas para você pensar na versão publicada. Quando aparecer Projeto enviado!, clique em Próxima parte.',
        saida: 'Próxima parte',
      },
    }),
    trechoDoQuiz('Pense na versão publicada', 'Próxima parte'),
    {
      key: 'compartilhar',
      title: 'Mostre o seu jogo, se quiser',
      kind: 'fecho',
      objetivo:
        'Compartilhar o jogo no Mural é uma escolha: publicar e copiar o link, ou concluir sem publicar.',
      ponte:
        'Seu projeto já foi enviado! Se quiser, compartilhe o jogo no Mural e copie o link para mostrar à sua família. Você também pode continuar a jornada sem publicar. Quando terminar, clique em Concluir aula.',
      text: '[pleased, lively voice] Olha o que você fez: a nave e as pedras são desenhos seus, e o jogo tem o seu nome e a sua frase. [engaging, energetic, conversational voice] O seu projeto já foi enviado na parte anterior. Se quiser compartilhar, clique em Compartilhar no Estúdio. Confira o título e a descrição que aparecem. Clique em Gerar capa e veja se a imagem representa o seu jogo. [confident, clear, unhurried voice] Quando estiver pronto, clique em Publicar. Espere aparecer Seu jogo está no Mural!. Clique em Copiar link de jogar. Você pode pedir ajuda a um adulto para mostrar o link à sua família. [reassuring, encouraging voice] Lembra da experiência? O Mural guarda uma cópia do jogo. Se você mudar o jogo depois, envie a versão nova à equipe e compartilhe de novo para o Mural receber a versão nova. [reassuring, encouraging voice] Compartilhar é uma escolha sua. Se preferir, você pode guardar o projeto sem publicar. [upbeat, encouraging voice] Feche a janela quando terminar e clique em Concluir aula. O seu jogo é do seu jeito!',
      screen:
        'A parte começa com o Estúdio à vista. No "clique em Compartilhar", abrir a revisão [compartilhar]. No "Confira o título e a descrição", apontar a revisão sem editar dados da criança. No "Clique em Gerar capa", gerar a capa de exemplo [clicar "Gerar capa"]. No "clique em Publicar", mostrar a publicação simulada do palco [clicar "Publicar"]. No "Clique em Copiar link de jogar", copiar o link de demonstração [clicar "Copiar link de jogar"]. No "Feche a janela", fechar [clicar "Fechar"]. No "clique em Concluir aula", concluir [concluir aula].',
      steps: [
        'Opcional: clique em Compartilhar, confira o título e a descrição, gere e confira a capa.',
        'Se quiser publicar, clique em Publicar e espere a confirmação. Copie o link de jogar para mostrar a quem você escolher.',
        'Mudou o jogo depois? Envie a versão nova à equipe e compartilhe de novo: o Mural guarda a cópia do jogo enviado quando você publicou.',
        'Quando terminar de compartilhar, feche a janela e clique em Concluir aula. Se preferir não publicar, é só clicar em Concluir aula.',
      ],
      tests: [
        'O projeto já foi enviado na parte anterior; compartilhar não é uma nova entrega nem uma condição para concluir.',
      ],
    },
  ]
  return {
    numero: 8,
    slug: 'aula-08',
    title: 'Teste e compartilhe',
    ferramenta: 'estudio',
    trechos,
  }
}

/** As Aulas 5 a 8, na ordem. */
export function jeitoAulas5a8(): JeitoAula[] {
  return [aula5(), aula6(), aula7(), aula8()]
}
