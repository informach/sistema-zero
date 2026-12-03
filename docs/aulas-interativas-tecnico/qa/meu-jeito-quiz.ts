/**
 * Os quizzes de "O Jogo do Meu Jeito" (29/11/2026): um por aula, o "Quiz de fechamento" depois da
 * entrega, com três previsões com cena (`predictionScene`, as 24 cenas `jeito-*` da plataforma) e
 * uma pergunta sem cena (a escolha do teste ou um diagnóstico). Nota 100, explicação em todas.
 *
 * ⚠️ Os ids das cenas de previsão são o CONTRATO com a plataforma (core `manifest-quiz.ts`, members
 * `quiz.ts`, Admin e as cenas `quiz-jeito-*` do member-shell). Enquanto a plataforma não as tem, o
 * tipo daqui é próprio (o `ManifestQuiz` do core recusaria os ids no TypeScript).
 *
 * A certa muda de lugar entre as perguntas (sem vaivém), e cada errada é o erro típico plausível.
 */
import type { JeitoNumero } from './meu-jeito-editorial'

export interface QuizDoJeito {
  kind: 'quiz'
  passingScore: 100
  questions: {
    id: string
    predictionScene?: string
    prompt: string
    choices: { id: 'a' | 'b' | 'c'; label: string }[]
    correctChoiceIds: ['a' | 'b' | 'c']
    explanation: string
  }[]
}

type Pergunta = QuizDoJeito['questions'][number]
const q = (
  id: string,
  predictionScene: string | undefined,
  prompt: string,
  a: string,
  b: string,
  c: string,
  certa: 'a' | 'b' | 'c',
  explanation: string,
): Pergunta => ({
  id,
  ...(predictionScene ? { predictionScene } : {}),
  prompt,
  choices: [
    { id: 'a', label: a },
    { id: 'b', label: b },
    { id: 'c', label: c },
  ],
  correctChoiceIds: [certa],
  explanation,
})
const quiz = (...questions: Pergunta[]): QuizDoJeito => ({
  kind: 'quiz',
  passingScore: 100,
  questions,
})

export const JEITO_QUIZZES: Record<JeitoNumero, QuizDoJeito> = {
  1: quiz(
    q(
      'troca-nave',
      'jeito-troca-nave',
      'A nave Falcão Azul é trocada pela Arraia Lilás, com a mesma largura e a mesma altura. Uma pedra vem na direção da nave. O que acontece?',
      'A pedra passa por dentro da Arraia, porque o desenho é outro.',
      'A pedra bate na nave do mesmo jeito: a caixa e as regras continuam as mesmas.',
      'A nave ganha uma vida a mais por ser nova.',
      'b',
      'Trocar a imagem muda só a aparência. O sprite continua se chamando nave, com a mesma caixa de colisão, a mesma velocidade e as mesmas três vidas.',
    ),
    q(
      'troca-titulo',
      'jeito-troca-titulo',
      'O título da tela de início foi trocado para ROTA DO MEU JEITO. A criança aperta Enter e a partida começa. Onde o título aparece agora?',
      'No alto da tela, durante toda a partida.',
      'No lugar dos acertos.',
      'Em lugar nenhum: o título só aparece na tela de início.',
      'c',
      'O Escrever do título está dentro de Se o estado do jogo é inicio. Quando a partida começa, o estado vira jogando, e o título não é mais escrito.',
    ),
    q(
      'meta-menor',
      'jeito-meta-menor',
      'A meta do jogo muda de 20 para 5 acertos. A criança acerta a quinta pedra. O que acontece?',
      'A vitória aparece: mudar a meta mudou uma regra do jogo.',
      'Nada: a vitória continua pedindo 20 acertos.',
      'A nave perde uma vida.',
      'a',
      'A meta é uma regra: ela decide quantos acertos a vitória pede. Com meta 5, o quinto acerto já leva à vitória. Trocar a aparência não faz isso; mudar uma regra faz.',
    ),
    q(
      'teste-aparencia',
      undefined,
      'Você trocou o cenário e o título. O que conferir para ter certeza de que o jogo continua funcionando?',
      'Só olhar a tela de início.',
      'Abrir o jogo, ver o título novo, apertar Enter e jogar: as pedras caem, a nave dispara e os acertos contam.',
      'Trocar o cenário mais uma vez.',
      'b',
      'A aparência mudou, mas quem prova que as regras continuam é a partida: o título na abertura, o Enter que começa e o jogo de sempre depois dele.',
    ),
  ),
  2: quiz(
    q(
      'espelho',
      'jeito-espelho',
      'O espelho lado a lado está ligado. A criança pinta três quadradinhos na asa esquerda da nave. O que aparece na grade?',
      'Os mesmos três quadradinhos aparecem também na asa direita.',
      'Só os três quadradinhos da esquerda.',
      'A nave inteira fica pintada.',
      'a',
      'O espelho repete do outro lado do meio o que você desenha. Assim, as duas asas ficam iguais com metade do trabalho.',
    ),
    q(
      'balde-vaza',
      'jeito-balde-vaza',
      'A borda da forma tem um buraco de um quadradinho. A criança usa o Balde de tinta dentro da forma. O que acontece?',
      'Só o lado de dentro da forma fica pintado.',
      'O balde não pinta nada.',
      'A tinta escapa pelo buraco e pinta também o lado de fora.',
      'c',
      'O balde pinta todos os quadradinhos da mesma cor que se encostam. Um buraco na borda liga o lado de dentro ao de fora, e a tinta escapa. Feche a borda antes de usar o balde.',
    ),
    q(
      'ampliada',
      'jeito-ampliada',
      'A nave desenhada em 32 por 32 vai aparecer no tamanho do jogo, 56 por 64. Como fica a borda?',
      'Lisinha, como se tivesse sido desenhada grande.',
      'Com os quadradinhos maiores, em degraus: a nave fica maior, não mais lisa.',
      'Borrada, sem dar para ver a nave.',
      'b',
      'Na pixel art, ampliar faz cada quadradinho virar um bloco maior. O desenho não ganha detalhes novos: os degraus da borda só ficam maiores.',
    ),
    q(
      'linhas-vazias',
      undefined,
      'Por que deixar as quatro linhas de baixo da grade vazias antes de enviar a nave?',
      'Para a nave ficar mais leve no jogo.',
      'Porque o jogo não mostra essas linhas.',
      'Para caber o fogo do motor, que a nave ganha na próxima aula.',
      'c',
      'Na Aula 3, a nave ganha um fogo do motor que pulsa. Ele vai nessas linhas vazias, embaixo da nave.',
    ),
  ),
  3: quiz(
    q(
      'quadros-iguais',
      'jeito-quadros-iguais',
      'Os dois quadros da animação voando estão iguaizinhos. A Prévia começa a tocar. O que aparece?',
      'O motor pulsa bem rápido.',
      'A nave pisca e some.',
      'A nave parada: com quadros iguais, não há movimento para ver.',
      'c',
      'A animação troca um quadro pelo outro. Se os dois são iguais, a troca acontece, mas o olho não vê diferença nenhuma.',
    ),
    q(
      'corpo-mexeu',
      'jeito-corpo-mexeu',
      'No segundo quadro, a nave inteira foi arrastada dois quadradinhos para o lado, junto com o fogo. A Prévia toca. O que aparece?',
      'A nave treme de um lado para o outro.',
      'O motor pulsa e a nave fica parada.',
      'A nave anda até a borda e para.',
      'a',
      'A animação mostra um quadro e depois o outro, sem parar. Se a nave inteira muda de lugar, ela pula de um lado para o outro e parece tremer. Para o motor pulsar, só o fogo muda.',
    ),
    q(
      'fps-dobro',
      'jeito-fps-dobro',
      'A animação voando estava a 8 quadros por segundo. A velocidade dobra para 16. O que muda?',
      'A nave fica com o dobro do tamanho.',
      'O motor pulsa duas vezes mais rápido.',
      'Nada: a velocidade só vale no jogo.',
      'b',
      'Quadros por segundo dizem quantos desenhos passam em um segundo. Com 16, cada quadro fica metade do tempo na tela, e o pulsar fica duas vezes mais rápido.',
    ),
    q(
      'fantasma',
      undefined,
      'Para que serve o Fantasma do quadro anterior enquanto você desenha o segundo quadro?',
      'Para mostrar, bem clarinho, o quadro anterior e ajudar a mudar só o que precisa.',
      'Para apagar o quadro anterior.',
      'Para mandar a nave para o jogo.',
      'a',
      'O Fantasma desenha o quadro anterior clarinho por baixo. Assim dá para ver o fogo curto e desenhar o comprido no lugar certo, sem mexer no resto da nave.',
    ),
  ),
  4: quiz(
    q(
      'caminho-aberto',
      'jeito-caminho-aberto',
      'O Preenchimento da pedra é cinza, e o caminho vai ser aberto entre o ponto 6 e o ponto 1. O que aparece?',
      'Só a linha do contorno, sem a cor de dentro.',
      'A pedra continua cinza por dentro, mas a linha do contorno não passa mais entre o ponto 6 e o ponto 1.',
      'A pedra vira um círculo.',
      'b',
      'Abrir o caminho tira só o trecho da borda que fechava a forma. A cor de dentro continua, e a linha do contorno fica aberta entre o ponto 6 e o ponto 1. Fechar o caminho é o que fecha o contorno de novo.',
    ),
    q(
      'sem-contorno',
      'jeito-sem-contorno',
      'O contorno da pedra fica em Sem cor, e o preenchimento continua cinza. Como a pedra aparece?',
      'Cinza, sem a linha escura da borda.',
      'Invisível.',
      'Só com a borda, vazia por dentro.',
      'a',
      'O preenchimento pinta o lado de dentro e o contorno pinta a borda. Sem a cor do contorno, a pedra continua cinza, só sem a linha.',
    ),
    q(
      'vetor-ampliado',
      'jeito-vetor-ampliado',
      'A pedra de vetor, desenhada em 64 por 64, vai aparecer com 192 por 192. Como fica a borda?',
      'Em degraus, como a nave de pixel art.',
      'Borrada.',
      'Lisinha: o computador desenha de novo as linhas e as curvas no tamanho novo.',
      'c',
      'O vetor guarda os pontos e as curvas, não os quadradinhos. Em qualquer tamanho, o desenho é refeito a partir deles, e a borda continua lisa.',
    ),
    q(
      'fechar-caneta',
      undefined,
      'Você marcou os pontos da pedra com a Caneta. Como fechar a forma?',
      'Apertar Esc.',
      'Desenhar mais um ponto longe do começo.',
      'Clicar de novo no ponto do começo.',
      'c',
      'Clicando de novo no ponto do começo, a Caneta liga o último ponto ao primeiro e fecha a forma, que passa a ter cor de dentro. O Esc descarta os pontos.',
    ),
  ),
  5: quiz(
    q(
      'chama-na-frente',
      'jeito-chama-na-frente',
      'A chama está no fim da lista Camadas e vai voltar para o alto da lista, como quando é desenhada por último. Onde ela aparece?',
      'Na frente da pedra, cobrindo um pedaço dela.',
      'Atrás da pedra.',
      'Fora do quadro.',
      'a',
      'Quem está no alto da lista Camadas aparece na frente. Para a chama ficar atrás, leve a chama para o fundo da pilha.',
    ),
    q(
      'so-pontas',
      'jeito-so-pontas',
      'No segundo quadro, só as crateras e as pontas das chamas mudaram um pouquinho. A Prévia toca. O que aparece?',
      'A pedra pula de um lado para o outro.',
      'A pedra parada, com as crateras e as chamas mexendo: parece viva.',
      'A pedra some no segundo quadro.',
      'b',
      'Mudar só os detalhes faz a pedra mexer sem sair do lugar. O corpo da pedra fica parado e as chamas e crateras dão vida a ela.',
    ),
    q(
      'pedra-pula',
      'jeito-pedra-pula',
      'No segundo quadro, a pedra inteira foi levada para baixo, com as chamas e as crateras. A Prévia toca. O que aparece?',
      'As chamas mexem e a pedra fica parada.',
      'Nada muda.',
      'A pedra inteira pula para cima e para baixo.',
      'c',
      'A animação mostra um quadro e depois o outro. Com a pedra inteira em outro lugar, ela pula a cada troca de quadro. Para dar vida sem pular, mude só os detalhes.',
    ),
    q(
      'antes-de-enviar',
      undefined,
      'O desenho da pedra vai para o jogo quando você envia. O que conferir antes de enviar?',
      'Tocar a Prévia: as chamas atrás da pedra e as crateras mudando, sem a pedra pular.',
      'Só o nome do desenho.',
      'Se a pedra está bem pequena.',
      'a',
      'Na Aula 7, a pedra que você enviar nasce animada no jogo. A Prévia mostra antes como ela vai aparecer.',
    ),
  ),
  6: quiz(
    q(
      'folha-espremida',
      'jeito-folha-espremida',
      'A nave usa a imagem minha-nave, que tem os dois quadros lado a lado, mas ainda sem a folha de quadros. Como a nave aparece no jogo?',
      'Animada, com o motor pulsando.',
      'Invisível.',
      'Espremida: os dois quadros juntos no lugar de uma nave.',
      'c',
      'Sem recortar, o jogo põe a imagem inteira, com os dois quadros, no lugar da nave de 56 por 64. Por isso a nave fica espremida.',
    ),
    q(
      'quadro-errado',
      'jeito-quadro-errado',
      'A folha da nave está com quadros de 32 por 32, o tamanho do desenho, e vai ser carregada com quadros de 16 por 16. O que aparece em cada quadro?',
      'A nave inteira, menor.',
      'Só um pedaço da nave em cada quadro: o recorte corta o desenho.',
      'A nave espremida, como antes.',
      'b',
      'O recorte usa o tamanho que o bloco diz. Com 16 por 16, cada quadro pega só um pedaço do desenho de 32 por 32. O tamanho do quadro precisa ser o do desenho.',
    ),
    q(
      'caixa-da-nave',
      'jeito-caixa-da-nave',
      'A caixa de colisão de 75% está à vista na nave de antes. A nave vai trocar para a folha minha-nave, um desenho menor dentro do quadro. O que acontece com a caixa?',
      'Continua a mesma, 42 por 48: 75% da nave de 56 por 64.',
      'Encolhe até a tinta do desenho novo.',
      'Some: a nave nova não tem caixa.',
      'a',
      'O bloco Usar área de colisão de 75% escolhe a caixa a partir do tamanho do sprite. O desenho muda o que você vê; a caixa continua a mesma, e as regras também.',
    ),
    q(
      'ordem-dos-blocos',
      undefined,
      'Em Ao iniciar, em que ordem os blocos da nave precisam ficar?',
      'Animar sprite antes de Carregar folha de quadros.',
      'Qualquer ordem: os blocos rodam todos juntos.',
      'Criar sprite nave, Carregar folha de quadros e, por último, Animar sprite.',
      'c',
      'A animação usa a folha, e a folha usa a imagem. Os blocos rodam de cima para baixo: a nave e a folha precisam existir antes de animar.',
    ),
  ),
  7: quiz(
    q(
      'relogio-lento',
      'jeito-relogio-lento',
      'O relógio das pedras muda de 1,5 para 3 segundos, e a animação continua a 8 quadros por segundo. O que muda?',
      'As crateras e as chamas mexem mais devagar.',
      'Nascem menos pedras, e cada uma continua animada do mesmo jeito.',
      'As pedras param de cair.',
      'b',
      'São dois relógios diferentes. O relógio de nascer decide quantas pedras aparecem; a velocidade da animação decide o ritmo das crateras e das chamas. Mudar um não mexe no outro.',
    ),
    q(
      'sem-animar',
      'jeito-sem-animar',
      'O bloco Animar sprite pedra foi tirado do relógio. As pedras continuam nascendo com a imagem minha-pedra. Como elas aparecem?',
      'Animadas, como antes.',
      'Invisíveis.',
      'Espremidas, com os dois quadros juntos, sem animar.',
      'c',
      'Cada pedra que nasce é nova e precisa ganhar a animação logo depois de nascer. Sem o Animar sprite, ela mostra a folha inteira, espremida.',
    ),
    q(
      'caixa-da-pedra',
      'jeito-caixa-da-pedra',
      'A pedra desenhada tem espaço vazio em volta, e um tiro passa perto da borda do quadrado da pedra, longe da tinta. Se cada pedra nascer com a caixa de 100%, o que acontece?',
      'O tiro passa reto, porque não encostou na tinta.',
      'O tiro acerta: a caixa de 100% é a pedra inteira de 48 por 48.',
      'O tiro some sem acertar.',
      'b',
      'Com a caixa de 100%, a área que bate é o quadrado inteiro da pedra, 48 por 48, como as pedras de antes. Assim, o jogo não fica mais difícil para quem desenhou uma pedra pequena.',
    ),
    q(
      'pedra-sem-nome',
      undefined,
      'As pedras nascem com a imagem minha-pedra, mas o Animar sprite não acha a pedra. O que falta?',
      'Escrever pedra depois de chamado, no bloco que cria a pedra.',
      'Carregar a folha da nave de novo.',
      'Trocar a meta para 30.',
      'a',
      'O Animar sprite procura a pedra pelo nome. Sem o nome pedra no bloco que cria a pedra, não há quem animar.',
    ),
  ),
  8: quiz(
    q(
      'publicada-antiga',
      'jeito-publicada-antiga',
      'O jogo foi publicado no Mural. Depois, a frase da vitória foi trocada no projeto. O que o Mural mostra?',
      'A frase antiga: o Mural guarda a cópia do instante em que publicou.',
      'A frase nova, sozinha.',
      'Nenhuma frase.',
      'a',
      'Publicar guarda uma cópia do jogo daquele instante. O projeto muda e o Mural continua com a cópia, até você enviar a versão nova à equipe e compartilhar de novo.',
    ),
    q(
      'republicar',
      'jeito-republicar',
      'Com a frase nova no projeto, a versão nova é enviada à equipe e o jogo é compartilhado de novo. O que o Mural mostra agora?',
      'As duas frases.',
      'A frase antiga.',
      'A frase nova: compartilhar de novo troca a cópia do Mural.',
      'c',
      'Enviar a versão nova e compartilhar de novo guarda no Mural uma cópia nova, com a frase de agora. É o jeito de levar as mudanças do projeto para o Mural.',
    ),
    q(
      'reinicio',
      'jeito-reinicio',
      'A partida terminou com a vitória. A criança aperta Enter na tela do resultado. O que aparece?',
      'A abertura de volta, com zero acertos e três vidas.',
      'A partida continua com os acertos de antes.',
      'O jogo fecha.',
      'a',
      'O Enter depois do resultado recomeça o jogo: a abertura volta, os acertos voltam a zero e as vidas a três. É parte do teste da partida inteira.',
    ),
    q(
      'teste-completo',
      undefined,
      'Antes de compartilhar, o que testar no jogo?',
      'Só a tela de início.',
      'A abertura parada, a partida com a sua nave e as suas pedras, um resultado e o recomeço com Enter.',
      'Só se a nave anda.',
      'b',
      'A partida inteira mostra se tudo funciona junto: a abertura que espera o Enter, a sua nave e as suas pedras no jogo, o resultado e o recomeço.',
    ),
  ),
}

/** Os ids das 24 cenas de previsão, na ordem das aulas. */
export const JEITO_CENAS_DE_PREVISAO = ([1, 2, 3, 4, 5, 6, 7, 8] as const).flatMap((n) =>
  JEITO_QUIZZES[n].questions.flatMap((p) => (p.predictionScene ? [p.predictionScene] : [])),
)
