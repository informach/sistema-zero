/**
 * A fonte editorial do extra "Minha primeira peça" (Construtor): as falas gravadas (com as marcas
 * do ElevenLabs), as notas de tela, as falas do Zappy na página, os quizzes e o Passo a passo do
 * projeto. O gerador (`gerar-minha-peca.ts`) monta manifestos, roteiros e caderno a partir daqui.
 *
 * É o primeiro contato com o Molda, a oficina 3D (currículo da jornada, extras do Construtor:
 * "Conhecer Molda, salvar um modelo e importá-lo em uma cena preparada", a partir do exemplo
 * "Meu herói do Molda" do Estúdio). É o par 3D do "Meu primeiro desenho no Pinta" do Faísca:
 * a peça nasce num bloco de ferramenta e chega ao jogo por uma vaga de arte.
 *
 * - Aula 1, Conhecer o Molda e fazer a peça: o vídeo apresenta o Molda e as ferramentas (peças,
 *   Mover, Girar, Tamanho, cor e Desfazer) no foguete pronto; o quiz Conhecer pede para adivinhar o
 *   que cada uma faz; na entrega a criança monta a sua peça no bloco de Molda e envia. Não há passo
 *   de guardar: o Molda guarda sozinho cada mudança, e o envio guarda antes de enviar ("Guardar
 *   agora" mora escondido no menu do selo de salvamento).
 *
 * Os rótulos são os da oficina de verdade (`packages/molda`): "Adicionar" é o TÍTULO da seção das
 * formas (diz-se "Em Adicionar, clique em Cilindro"); a forma nova nasce AO LADO da peça escolhida
 * (`scene/placement.ts`; só a primeira nasce no meio), e "Colocar em cima", do Mover, a leva para
 * o topo de outra (`SceneTransformSteps.tsx`); Girar anda um quarto de volta por clique no + de
 * cada linha (lado, altura, frente e fundo); Desfazer e Refazer são ícones de seta.
 * - Aula 2, A peça no jogo: a cena do herói já vem pronta, com uma base dourada no chão; a criança
 *   cria o objeto `peca` com o modelo `minha-peca`, o põe acima da base e o faz cair nela com a
 *   gravidade (qualquer forma pousa na base e fica na altura do herói). O quiz fecha a aula.
 *
 * ⚠️ O palco de gravação não monta no Molda: as partes com o Molda são gravadas à mão, com o Na
 * tela em prosa e as deixas da fala, como a parte do desenho do "Meu primeiro desenho no Pinta".
 * Só os gestos de página (o livro, Próxima parte, Concluir aula) levam colchetes. A montagem no
 * Estúdio da Aula 2 usa os verbos do palco, como a troca da imagem do Pinta.
 */
import { entregar, telaDaConferencia, telaDoEnvio } from './faisca-comum'

export type MinhaPecaTrecho = {
  key: string
  title: string
  kind: 'intro' | 'material' | 'quiz' | 'model' | 'delivery'
  /** Fala do Zappy na página (depois do vídeo ou antes do quiz). Não é gravada. */
  ponte: string
  /** Fala gravada, com as marcas de interpretação. Vazia no quiz (sem vídeo). */
  text: string
  screen: string
  /** As frases que a Debinha (Aula 1) ou o Dedé (Aula 2) dizem na edição kids. */
  kids?: string[]
}

export type MinhaPecaQuiz = {
  passingScore: number
  questions: {
    id: string
    prompt: string
    choices: { id: string; label: string }[]
    correctChoiceIds: string[]
    explanation: string
  }[]
}

export type MinhaPecaAula = {
  slug: 'aula-1' | 'aula-2'
  title: string
  trechos: MinhaPecaTrecho[]
  quiz: MinhaPecaQuiz
}

const GRAVACAO_A_MAO =
  'Gravação à mão: o palco de gravação não monta no Molda, então os gestos no Molda vão em prosa.'

/** O material da Aula 1, na fala comum dos Poderes. */
const material: MinhaPecaTrecho = {
  key: 'material',
  title: 'O seu Passo a passo do projeto',
  kind: 'material',
  screen:
    'O material é o Passo a passo do projeto, o caderno do bloco de materiais. No "Olha, aqui está o Passo a passo do projeto", apontar o material [apontar livro]. No "Nele estão os passos", colocar o livro em tela cheia [livro tela cheia]. No "para conhecer o Molda", passar da capa para a página seguinte [livro próxima]. No "fazer a sua peça", passar mais uma página [livro próxima]. No "e colocar a peça no jogo", passar mais uma página [livro próxima]. No "Por isso, se você esquecer algum passo", passar mais uma página [livro próxima]. No "Se quiser", sair da tela cheia [livro sair da tela cheia]. No "você pode ler aqui mesmo", mostrar o livro no tamanho da aula [apontar livro]. No "também pode clicar em Baixar", clicar no botão **Baixar**, ao lado do nome do arquivo [baixar]. No "Agora clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. Não demonstrar a impressão nem os controles do leitor.',
  ponte:
    'Este é o seu Passo a passo do projeto! Quando precisar de um passo, você pode ler aqui mesmo ou baixar para guardar. Para continuar, clique em Próxima parte.',
  text: '[engaging, energetic, conversational voice] Olha, aqui está o Passo a passo do projeto. Nele estão os passos para conhecer o Molda, fazer a sua peça e colocar a peça no jogo, com as ferramentas e os blocos que você vai usar nas duas aulas. Por isso, se você esquecer algum passo, é só voltar aqui e abrir o material. [upbeat, encouraging voice] Se quiser, você pode ler aqui mesmo. E, se preferir, também pode clicar em Baixar para guardar o material e consultar onde quiser. [confident, clear, unhurried voice] Agora clique em Próxima parte.',
}

export const minhaPecaAula1: MinhaPecaAula = {
  slug: 'aula-1',
  title: 'Conhecer o Molda e fazer a peça',
  trechos: [
    {
      key: 'abertura',
      title: 'O Molda, a oficina 3D',
      kind: 'intro',
      kids: ['Dá para fazer qualquer coisa no Molda?', 'E essa peça vai para um jogo?'],
      screen: `${GRAVACAO_A_MAO} A parte é gravada depois da Parte 4, com o foguete de exemplo pronto no bloco do Molda (o modelo \`minha-peca-referencia.molda.json\` desta pasta), e termina na página da Parte 1. No "Olha este foguete aqui", mostrar o bloco do Molda expandido e girar a vista devagar em volta do foguete. No "um cilindro no corpo", apontar o corpo branco. No "um cone na ponta", apontar a ponta vermelha. No "uma bola na janela", apontar a janela azul. No "e duas rampas nas aletas", apontar as duas aletas. Durante a primeira pergunta da Debinha, manter a tela parada. No "Clique numa peça para escolher", clicar na ponta vermelha. No "Mover leva a peça para outro lugar", clicar em **Mover** e puxar a seta de cima um pouco. No "Girar vira a peça no lugar", clicar em **Girar** e uma vez no **+** da linha **lado** (na ponta, girar pela altura não muda nada à vista: o cone é igual de todos os lados). No "Tamanho estica ou encolhe", clicar em **Tamanho** e puxar uma alça. No "E dá para trocar a cor", escolher outra cor para a ponta. No "a seta de voltar", clicar em **Desfazer** (a seta de voltar, no alto) até a ponta voltar como era e sumir o aviso **Você mudou o modelo depois de enviar**: a abertura é gravada depois do envio, e o bloco não pode ficar com o aviso. No "o Molda guarda sozinho cada mudança", manter a tela parada. No "Repare neste número aqui em cima", apontar o contador de triângulos, acima da oficina. Durante a segunda pergunta da Debinha, manter a tela parada. No "Nesta aula, você faz e envia a sua peça", voltar ao tamanho da aula (sem o aviso de mudança no bloco; se ele aparecer, clicar em **Desfazer** de novo antes). No "Quando terminar, clique em Próxima parte", já na página da Parte 1, clicar em **Próxima parte** [próxima parte].`,
      ponte:
        'No Molda, toda criação começa com peças: você escolhe a forma, muda o lugar, gira, muda o tamanho e dá uma cor. Quando terminar o vídeo, clique em Próxima parte.',
      text: '[upbeat, welcoming voice] Oi! Hoje você vai conhecer o Molda, a oficina 3D da plataforma. [interested, animated voice] Olha este foguete aqui. Ele foi feito no Molda só com formas simples: um cilindro no corpo, um cone na ponta, uma bola na janela e duas rampas nas aletas. [curious] Dá para fazer qualquer coisa no Molda? [reassuring, encouraging voice] Dá para fazer muita coisa! Uma casa, um robô, uma árvore, um troféu. No Molda, toda criação começa com peças, como num brinquedo de montar. [confident, clear, unhurried voice] Clique numa peça para escolher. Depois, use as ferramentas. Mover leva a peça para outro lugar. Girar vira a peça no lugar. Tamanho estica ou encolhe a peça, sem mudar a forma dela. [upbeat, encouraging voice] E dá para trocar a cor da peça. [reassuring, encouraging voice] Se errar, não tem problema: a seta de voltar, o Desfazer, volta o último passo. E o Molda guarda sozinho cada mudança. [interested, animated voice] Repare neste número aqui em cima: são os triângulos. Por dentro, todo modelo 3D é feito de triângulos bem pequenos. As formas redondas, como a bola, usam mais triângulos que a caixa. [curious] E essa peça vai para um jogo? [engaging, energetic, conversational voice] Vai, sim! Nesta aula, você faz e envia a sua peça. Na próxima, ela entra num jogo 3D, ao lado de um herói. [upbeat, encouraging voice] Quando terminar, clique em Próxima parte.',
    },
    material,
    {
      key: 'conhecer',
      title: 'Adivinhe o que cada ferramenta faz',
      kind: 'quiz',
      screen: '',
      ponte:
        'Antes de montar a sua peça, adivinhe o que cada ferramenta do Molda faz! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Próxima parte.',
      text: '',
    },
    {
      key: 'fazer',
      title: 'Faça a sua peça',
      kind: 'model',
      kids: ['E se a minha peça ficar torta?'],
      screen: `${GRAVACAO_A_MAO} A parte começa com o bloco do Molda no tamanho da aula, com a oficina vazia. No "clique em Expandir", clicar em **Expandir**. No "em Adicionar, clique em Cilindro", clicar em **Cilindro**, na seção **Adicionar**: o cilindro aparece no meio da oficina. No "clique em Tamanho e puxe a alça de cima", clicar em **Tamanho** e deixar o cilindro alto e fino. No "Agora, em Adicionar, clique em Cone", clicar em **Cone**: o cone aparece ao lado do corpo. No "clique em Mover e em Colocar em cima", clicar em **Mover** e em **Colocar em cima**. No "Depois clique no corpo do foguete", clicar no cilindro: o cone vai para o alto dele. No "escolha o vermelho", dar ao cone a cor vermelha. No "Para a janela, adicione uma Bola", adicionar a **Bola**, diminuir com **Tamanho**, levar para a frente do corpo com **Mover** e dar a cor azul. No "Agora as aletas", adicionar uma **Rampa**, diminuir e levar para um lado do pé do foguete. No "clique em Duplicar", clicar em **Duplicar**. No "clique em Girar e clique duas vezes no botão mais da altura", clicar em **Girar** e duas vezes no **+** da linha **altura**: a cópia dá meia volta. No "leve a cópia para o outro lado", levar a cópia com **Mover**. Durante a pergunta da Debinha, manter o foguete parado. No "clique na seta de voltar", clicar em **Desfazer** (a seta de voltar) e em **Refazer** (a seta de ir em frente), para mostrar. No "Olhe o número de triângulos", apontar o contador, acima da oficina. No "o Molda guarda sozinho cada mudança", manter o foguete parado. No "clique em Reduzir", clicar em **Reduzir**. No "clique em Enviar meu modelo", clicar em **Enviar meu modelo** e, no "confirme em Enviar", em **Enviar**. No "Quando aparecer Modelo enviado", mostrar a mensagem **Modelo enviado!** e clicar em **Concluir aula** [concluir aula]. Não preencher o recado.`,
      ponte:
        'Agora faça a sua peça! Clique em Expandir e junte formas com Adicionar, Mover, Girar, Tamanho e cor. O Molda guarda sozinho cada mudança. Quando terminar, clique em Reduzir. Clique em Enviar meu modelo e confirme em Enviar. Quando aparecer Modelo enviado!, clique em Concluir aula.',
      text: '[upbeat, welcoming voice] Agora é a sua vez de criar uma peça! Eu vou fazer um foguete, mas a sua peça pode ser o que você quiser: um troféu, um robô, uma árvore, um baú. [confident, clear, unhurried voice] Primeiro, clique em Expandir, para o Molda ocupar a tela toda. [confident, clear, unhurried voice] O corpo do foguete é um cilindro. Então, em Adicionar, clique em Cilindro. Depois clique em Tamanho e puxe a alça de cima, até o cilindro ficar alto e fino. [confident, clear, unhurried voice] Agora, em Adicionar, clique em Cone. O cone aparece ao lado do corpo. Com o cone escolhido, clique em Mover e em Colocar em cima. Depois clique no corpo do foguete, e o cone vai para cima dele. Para a cor, escolha o vermelho. [engaging, energetic, conversational voice] Para a janela, adicione uma Bola. Deixe a bola pequena com Tamanho, leve para a frente do corpo com Mover e escolha o azul. [engaging, energetic, conversational voice] Agora as aletas. Adicione uma Rampa, deixe pequena e leve para um lado do pé do foguete. Para fazer a outra igual, clique em Duplicar. Depois clique em Girar e clique duas vezes no botão mais da altura: a cópia dá meia volta. Leve a cópia para o outro lado. [curious] E se a minha peça ficar torta? [reassuring, encouraging voice] Dá para arrumar. Escolha a peça e use Mover, Girar ou Tamanho de novo. Se algo der errado, clique na seta de voltar, o Desfazer. [interested, animated voice] Olhe o número de triângulos, acima da oficina. A sua peça precisa caber no limite. Se passar, tire uma peça ou troque uma bola por uma caixa. [reassuring, encouraging voice] E não precisa guardar: o Molda guarda sozinho cada mudança. [confident, clear, unhurried voice] Quando gostar da sua peça, clique em Reduzir, para voltar à aula. [confident, clear, unhurried voice] Agora clique em Enviar meu modelo e confirme em Enviar. [pleased, lively voice] Pronto, a sua primeira peça está feita! [engaging, energetic, conversational voice] Quando aparecer Modelo enviado!, clique em Concluir aula.',
    },
  ],
  quiz: {
    passingScore: 100,
    questions: [
      {
        id: 'tamanho',
        prompt:
          'Você tem uma **Caixa** e usa **Tamanho** para puxar a alça de cima. O que acontece com a peça?',
        choices: [
          { id: 'a', label: 'Ela vira uma bola.' },
          { id: 'b', label: 'Ela sobe e sai do lugar, do mesmo tamanho.' },
          { id: 'c', label: 'Ela fica mais alta e continua sendo uma caixa.' },
        ],
        correctChoiceIds: ['c'],
        explanation:
          'Tamanho estica ou encolhe a peça. Ela fica mais alta, mas a forma continua a mesma: uma caixa alta ainda é uma caixa. Quem leva a peça para outro lugar é o Mover.',
      },
      {
        id: 'mover',
        prompt:
          'Duas peças estão uma do lado da outra. Você escolhe só a da direita e usa **Mover**. O que anda?',
        choices: [
          { id: 'a', label: 'Só a peça da direita.' },
          { id: 'b', label: 'As duas peças juntas.' },
          { id: 'c', label: 'Nenhuma: o Mover só gira.' },
        ],
        correctChoiceIds: ['a'],
        explanation:
          'As ferramentas mudam a peça escolhida. A outra fica onde estava. Para mexer nas duas, escolha as duas.',
      },
      {
        id: 'girar',
        prompt:
          'Uma **Rampa** sobe para a direita. Você usa **Girar** e dá meia volta. Para que lado ela sobe agora?',
        choices: [
          { id: 'a', label: 'Para a direita, igual antes.' },
          { id: 'b', label: 'Para a esquerda.' },
          { id: 'c', label: 'Ela fica de cabeça para baixo e some.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'Meia volta vira a peça para o lado oposto, sem sair do lugar. É assim que a segunda aleta do foguete fica espelhada.',
      },
      {
        id: 'triangulos',
        prompt:
          'A sua peça precisa caber no limite de triângulos. Qual forma usa **mais** triângulos?',
        choices: [
          { id: 'a', label: 'A Caixa.' },
          { id: 'b', label: 'As duas usam o mesmo tanto.' },
          { id: 'c', label: 'A Bola.' },
        ],
        correctChoiceIds: ['c'],
        explanation:
          'A caixa tem seis lados retos e poucos triângulos. A bola é redonda, e para parecer lisa ela precisa de muitos triângulos pequenos.',
      },
      {
        id: 'nome',
        prompt:
          'O modelo desta aula se chama **minha-peca**. Por que esse nome é importante para a próxima aula?',
        choices: [
          { id: 'a', label: 'É o nome que o jogo usa para achar a sua peça.' },
          { id: 'b', label: 'É a cor da peça.' },
          { id: 'c', label: 'Não importa: o nome some quando você envia.' },
        ],
        correctChoiceIds: ['a'],
        explanation:
          'Quando você envia, a peça vai para os materiais do jogo com o nome minha-peca. Na próxima aula, você escolhe esse nome no bloco que cria o objeto.',
      },
    ],
  },
}

export const minhaPecaAula2: MinhaPecaAula = {
  slug: 'aula-2',
  title: 'A peça no jogo',
  trechos: [
    {
      key: 'abertura',
      title: 'A sua peça num jogo 3D',
      kind: 'intro',
      kids: [
        'Como a minha peça sai do Molda e chega no jogo?',
        'E o herói consegue encostar nela?',
      ],
      screen: `${GRAVACAO_A_MAO.replace('no Molda, então os gestos no Molda vão em prosa', 'no jogo da referência, então os gestos vão em prosa')} A parte é gravada no Estúdio da Parte 2, com o projeto de referência (o foguete em cima da base dourada), e termina na página da Parte 1. No "Olha este jogo aqui", mostrar o Estúdio expandido e clicar em **Rodar de novo**: o herói aparece na grama, e o foguete está em cima da base dourada. No "o herói do Molda", segurar a seta da direita por um instante. No "E ali está o foguete", apontar o foguete. Durante as perguntas do Dedé, manter o jogo parado. No "Olha só: quando o herói encosta no foguete", levar o herói até o foguete com as setas e apontar a mensagem nova, no canto de cima. No "Na próxima parte", voltar à página da Parte 1. No "Quando terminar, clique em Próxima parte", clicar em **Próxima parte** [próxima parte].`,
      ponte:
        'Na próxima parte, você coloca a sua peça em cima da base dourada, com três blocos. Quando terminar o vídeo, clique em Próxima parte.',
      text: '[upbeat, welcoming voice] Oi! Na aula passada, você fez a sua primeira peça no Molda. Hoje ela vai entrar num jogo 3D. [interested, animated voice] Olha este jogo aqui. Este é o herói do Molda, um boneco que anda com as setas e pula com o Espaço. [engaging, energetic, conversational voice] E ali está o foguete, a peça que eu fiz no Molda, em cima de uma base dourada. [curious] Como a minha peça sai do Molda e chega no jogo? [engaging, energetic, conversational voice] Quando você enviou a peça, ela foi para os materiais deste jogo com o nome minha-peca. No jogo, um bloco cria um objeto com esse modelo, outro coloca o objeto no lugar, e a gravidade faz a peça descer até a base. [curious] E o herói consegue encostar nela? [upbeat, encouraging voice] Consegue! Olha só: quando o herói encosta no foguete, a mensagem do canto muda. Esse é o desafio extra da aula. [engaging, energetic, conversational voice] Na próxima parte, você coloca a sua peça no jogo, bloco por bloco. Quando terminar, clique em Próxima parte.',
    },
    {
      key: 'colocar',
      title: 'A peça em cima da base',
      kind: 'delivery',
      kids: ['E se eu mudar a minha peça no Molda?'],
      screen: `A parte começa com o Estúdio no tamanho da aula, com a cena do herói e a base dourada, e o modelo minha-peca nos materiais (envie o modelo da Aula 1 antes de gravar). No "Clique no menu de três pontinhos", abrir o menu do Estúdio [clicar "Mais opções"]. No "e depois em Modelos 3D", abrir os modelos do jogo [clicar "Modelos 3D"]. No "A sua peça está aqui", apontar o modelo **minha-peca** [apontar "minha-peca"]. No "Clique em Fechar", fechar a janela [clicar "Fechar"]. No "Agora clique em Expandir", colocar o Estúdio em tela cheia [expandir estúdio]. No "Encontre essa área", trazer a área **Ao iniciar** para perto do meio [arrastar até "Colocar o objeto base"]. No "logo abaixo do bloco que coloca a base no lugar", apontar o bloco [apontar bloco "Colocar o objeto base"]. No "Abra Jogo 3D", abrir **Jogo 3D**, sem recolher se já estiver aberta [abrir categoria Jogo 3D]. No "depois Objetos", abrir **Objetos** [abrir categoria Jogo 3D > Objetos]. No "e depois Criar", abrir **Criar** [abrir categoria Jogo 3D > Objetos > Criar]. No "Arraste Criar o objeto com o modelo", encaixar o bloco logo abaixo da base [encaixar "Criar o objeto" abaixo de "Colocar o objeto base"]. No "Clique em nave", clicar no nome [abrir campo "nave" em "Criar o objeto nave"]. No "e escreva peca", escrever peca e clicar fora do bloco [escolher "peca" em "Criar o objeto peca"]. No "Depois clique em modelo", clicar no campo do modelo [abrir campo "modelo" em "Criar o objeto peca"]. No "e escolha minha-peca", escolher o modelo [escolher "minha-peca" em "Criar o objeto peca"]. No "Clique no 1 do tamanho", clicar no número [abrir campo "1" em "Criar o objeto peca"]. No "e troque por 2", escrever 2 e clicar fora do bloco [escolher "2" em "Criar o objeto peca"]. No "Abra Jogo 3D, depois Objetos", abrir a gaveta [abrir categoria Jogo 3D > Objetos]. No "e depois Posição, giro e tamanho", abrir **Posição, giro e tamanho** [abrir categoria Jogo 3D > Objetos > Posição, giro e tamanho]. No "Arraste Colocar o objeto", encaixar o bloco logo abaixo da peça [encaixar "Colocar o objeto" abaixo de "Criar o objeto peca"]. No "Clique em caixa", clicar no nome [abrir campo "caixa" em "Colocar o objeto caixa"]. No "e escolha peca", escolher **peca** [escolher "peca" em "Colocar o objeto peca"]. No "No x, escreva 4", escrever 4 no x [escolher "4" no x de "Colocar o objeto peca"]. No "no y, 2", escrever 2 no y [escolher "2" no y de "Colocar o objeto peca"]. No "e no z, menos 3", escrever -3 no z [escolher "-3" no z de "Colocar o objeto peca"]. No "Encontre a área Enquanto estiver rodando", trazer a área para perto do meio [arrastar até "Mover heroi com gravidade"]. No "o bloco Mover heroi com gravidade", apontar o bloco [apontar bloco "Mover heroi com gravidade"]. No "Abra Jogo 3D, depois Movimento", abrir a gaveta [abrir categoria Jogo 3D > Movimento]. No "e depois Andar com o teclado", abrir **Andar com o teclado** [abrir categoria Jogo 3D > Movimento > Andar com o teclado]. No "Arraste Mover com gravidade", encaixar o bloco logo abaixo do bloco do herói [encaixar "Mover jogador com gravidade" abaixo de "Mover heroi com gravidade"]. No "Clique em jogador", clicar no nome [abrir campo "jogador" em "Mover jogador com gravidade"]. No "e escolha peca", escolher **peca** [escolher "peca" em "Mover peca com gravidade"]. No "Depois clique em chao", clicar no chão [abrir campo "chao" em "Mover peca com gravidade"]. No "e escolha base", escolher **base** [escolher "base" em "Mover peca com gravidade"]. Durante a pergunta do Dedé, manter os blocos à vista. No "clique em Rodar de novo, no alto do Estúdio", clicar em **Rodar de novo** [rodar de novo]. No "Olha só: a sua peça cai e fica em cima da base", apontar a peça no jogo [apontar prévia]. No "leve o herói até a peça", segurar a seta da direita e depois a de cima até o herói chegar à peça [segurar seta da direita na prévia por 1 s] [segurar seta de cima na prévia por 0,75 s]. ${telaDaConferencia(
        '"Criar o objeto peca"',
        [
          ['o objeto peca nasce com o modelo minha-peca', 'Criar o objeto peca'],
          ['e vai para x 4, y 2 e z menos 3', 'Colocar o objeto peca'],
          ['ela cai com a gravidade até a base', 'Mover peca com gravidade'],
        ],
      )} ${telaDoEnvio('Pronto, a sua peça agora está num jogo', 'Próxima parte')} Não preencher o recado.`,
      ponte:
        'Agora coloque a sua peça no jogo! Clique em Expandir. Em Ao iniciar, crie o objeto peca com o modelo minha-peca, tamanho 2, em x 4, y 2 e z -3. Em A cada quadro, faça a peca cair com gravidade até a base. Teste, clique em Verificar projeto e envie. Quando aparecer Projeto enviado!, clique em Próxima parte.',
      text: `[upbeat, welcoming voice] Olha só: esta é a cena do herói do Molda, com a base dourada esperando, e a sua peça já chegou aqui! [confident, clear, unhurried voice] Clique no menu de três pontinhos, lá em cima, e depois em Modelos 3D. [interested, animated voice] Tá vendo? A sua peça está aqui, com o nome minha-peca. Clique em Fechar. [confident, clear, unhurried voice] Agora clique em Expandir, para o Estúdio ocupar a tela toda. [engaging, energetic, conversational voice] A peça entra no jogo pela área Ao iniciar. Encontre essa área. O bloco novo vai logo abaixo do bloco que coloca a base no lugar. [confident, clear, unhurried voice] Abra Jogo 3D, depois Objetos, e depois Criar. Arraste Criar o objeto com o modelo e solte logo abaixo desse bloco. [confident, clear, unhurried voice] Clique em nave e escreva peca, sem cedilha. Esse é o nome do objeto no jogo. Depois clique em modelo e escolha minha-peca, a peça que você fez. [confident, clear, unhurried voice] Clique no 1 do tamanho e troque por 2. [engaging, energetic, conversational voice] Agora a peça precisa ir para cima da base. Abra Jogo 3D, depois Objetos, e depois Posição, giro e tamanho. Arraste Colocar o objeto e solte logo abaixo do bloco da peça. Clique em caixa e escolha peca. [confident, clear, unhurried voice] No x, escreva 4, no y, 2, e no z, menos 3. É ali, um pouco acima da base. [engaging, energetic, conversational voice] A sua peça pode ser alta, baixinha ou larga. Para qualquer peça ficar apoiada na base, ela vai cair com a gravidade, igual ao herói. Encontre a área Enquanto estiver rodando. Dentro de A cada quadro da cena, o bloco Mover heroi com gravidade faz o herói cair até o chão. [confident, clear, unhurried voice] Abra Jogo 3D, depois Movimento, e depois Andar com o teclado. Arraste Mover com gravidade e solte logo abaixo desse bloco. Clique em jogador e escolha peca. Depois clique em chao e escolha base. Agora o chão da peça é a base dourada. [curious] E se eu mudar a minha peça no Molda? [reassuring, encouraging voice] Pode mudar! Volte à aula anterior, mude a peça e clique em Enviar de novo. Na próxima vez que você abrir esta aula, o jogo já vem com a peça nova. [upbeat, encouraging voice] Agora teste: clique em Rodar de novo, no alto do Estúdio. Olha só: a sua peça cai e fica em cima da base. Use as setas e leve o herói até a peça. [engaging, energetic, conversational voice] Quer um desafio extra? O Passo a passo mostra como mudar a mensagem quando o herói encosta na peça. ${entregar(
        'em Ao iniciar, o objeto peca nasce com o modelo minha-peca e vai para x 4, y 2 e z menos 3, e em A cada quadro ela cai com a gravidade até a base',
        'Pronto, a sua peça agora está num jogo!',
        'Quando aparecer Projeto enviado!, clique em Próxima parte.',
      )}`,
    },
    {
      key: 'revisao',
      title: 'O que a sua peça faz no jogo',
      kind: 'quiz',
      screen: '',
      ponte:
        'Agora mostre o que você descobriu sobre a sua peça no jogo! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Concluir aula.',
      text: '',
    },
  ],
  quiz: {
    passingScore: 100,
    questions: [
      {
        id: 'modelo',
        prompt:
          'No bloco **Criar o objeto peca com o modelo minha-peca**, o que é o **minha-peca**?',
        choices: [
          { id: 'a', label: 'O nome do herói.' },
          { id: 'b', label: 'O modelo que você fez no Molda.' },
          { id: 'c', label: 'A cor da base dourada.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'O minha-peca é o modelo que você enviou na aula anterior. O peca é o nome do objeto no jogo, que os outros blocos usam.',
      },
      {
        id: 'altura',
        prompt:
          'A peça começa em `x 4, y 2, z -3` e cai com a gravidade até a base. Se você trocar o **y** por **5** e rodar de novo, o que acontece?',
        choices: [
          { id: 'a', label: 'A peça fica no ar, flutuando acima da base.' },
          { id: 'b', label: 'A peça começa mais alto e cai até ficar em cima da base.' },
          { id: 'c', label: 'A peça fica maior.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'O y é a altura de onde a peça começa. Com 5, ela começa mais alto, e a gravidade puxa a peça para baixo até ela encostar na base, o chão dela. Sem a gravidade, ela ficaria no ar.',
      },
      {
        id: 'tamanho',
        prompt: 'E se o **tamanho** do bloco que cria a peça mudar de **2** para **4**?',
        choices: [
          { id: 'a', label: 'Aparecem quatro peças.' },
          { id: 'b', label: 'A peça vai mais para a frente.' },
          { id: 'c', label: 'A peça fica com o dobro do tamanho.' },
        ],
        correctChoiceIds: ['c'],
        explanation:
          'O tamanho é o lado maior da peça, em blocos. Com 4, a peça fica duas vezes maior, com a mesma forma que você fez.',
      },
      {
        id: 'reenviar',
        prompt:
          'Você volta à aula anterior, troca a cor da ponta da peça e clica em **Enviar de novo**. O que acontece com o jogo?',
        choices: [
          { id: 'a', label: 'Nada: o jogo fica sempre com a primeira peça.' },
          { id: 'b', label: 'Na próxima vez que você abrir esta aula, a peça vem com a cor nova.' },
          { id: 'c', label: 'O herói muda de cor.' },
        ],
        correctChoiceIds: ['b'],
        explanation:
          'A peça chega ao jogo com o nome minha-peca. Enviando de novo, o modelo novo toma o lugar do antigo, e os blocos continuam iguais.',
      },
    ],
  },
}

export const minhaPecaAulas: MinhaPecaAula[] = [minhaPecaAula1, minhaPecaAula2]

/** O Passo a passo do projeto: as montagens das duas aulas, para consultar quando quiser. */
export const minhaPecaAjuda: {
  key: string
  aula: 'aula-1' | 'aula-2'
  title: string
  idea: string
  steps: string[]
  test: string
  correction: string
}[] = [
  {
    key: 'ferramentas',
    aula: 'aula-1',
    title: 'As ferramentas do Molda',
    idea: 'No Molda, toda criação começa com peças. Cada ferramenta muda a peça escolhida: Mover troca o lugar, Girar vira a peça e Tamanho estica ou encolhe, sem mudar a forma. Nesta aula, você usa só as ferramentas da aba Modelar: Pintar, Animar e as outras ficam para depois.',
    steps: [
      'Em Adicionar, clique numa forma: Caixa, Rampa, Cilindro, Bola ou Cone. A primeira aparece no meio da oficina; as outras aparecem ao lado da peça escolhida.',
      'Mover: puxe uma das setas. Cada seta leva a peça para um lado: para os lados, para cima ou para a frente. Para pôr a peça em cima de outra, clique em Colocar em cima e depois na peça de baixo.',
      'Girar: clique no + de uma linha (lado, altura, frente e fundo). Cada clique dá um quarto de volta: dois cliques no + da altura dão meia volta.',
      'Tamanho: puxe uma alça. A peça fica mais alta, mais larga ou mais funda.',
      'Cor: com a peça escolhida, escolha uma cor para ela.',
      'A seta de voltar (Desfazer) volta o último passo. O Molda guarda sozinho cada mudança.',
    ],
    test: 'Adicione uma Caixa, use Mover, Girar e Tamanho e dê uma cor. Depois clique na seta de voltar (Desfazer) e veja a peça voltar.',
    correction:
      'Se uma ferramenta não mexer em nada, clique na peça para escolher. Se a peça sumir da vista, use Enquadrar para olhar o modelo inteiro.',
  },
  {
    key: 'fazer',
    aula: 'aula-1',
    title: 'Faça a sua peça',
    idea: 'A sua peça pode ser o que você quiser: um foguete, um troféu, um robô, uma árvore. Ela vai para o jogo da próxima aula com o nome minha-peca.',
    steps: [
      'Clique em Expandir, em cima do Molda, para ele ocupar a tela toda.',
      'Em Adicionar, clique em Cilindro. Com Tamanho, deixe o cilindro alto e fino: é o corpo do foguete.',
      'Em Adicionar, clique em Cone: ele aparece ao lado do corpo. Clique em Mover, em Colocar em cima e depois no corpo. Escolha o vermelho.',
      'Adicione uma Bola, deixe pequena com Tamanho e leve para a frente do corpo: é a janela.',
      'Adicione uma Rampa, deixe pequena e leve para um lado do pé do foguete. Clique em Duplicar. Em Girar, clique duas vezes no + da altura e leve a cópia para o outro lado.',
      'Olhe o número de triângulos, acima da oficina. Se passar do limite, tire uma peça ou troque uma bola por uma caixa.',
      'O Molda guarda sozinho cada mudança. Clique em Reduzir. Clique em Enviar meu modelo e confirme em Enviar.',
    ],
    test: 'A sua peça cabe no limite de triângulos, e aparece a mensagem Modelo enviado!',
    correction:
      'Se uma peça ficou torta, escolha a peça e use Mover, Girar ou Tamanho de novo. Se o envio não foi, clique em Enviar meu modelo de novo.',
  },
  {
    key: 'colocar',
    aula: 'aula-2',
    title: 'A peça em cima da base',
    idea: 'A peça chega aos materiais do jogo com o nome minha-peca. Um bloco cria o objeto peca com esse modelo, outro coloca o objeto acima da base dourada, e a gravidade faz a peça cair e ficar apoiada na base, seja ela alta, baixinha ou larga.',
    steps: [
      'Se quiser ver a peça, abra o menu de três pontinhos e depois Modelos 3D: a minha-peca está lá. Clique em Fechar.',
      'Clique em Expandir, em cima do Estúdio. Encontre a área Ao iniciar e o bloco Colocar o objeto base.',
      'Abra Jogo 3D, depois Objetos e depois Criar. Arraste Criar o objeto com o modelo para logo abaixo de Colocar o objeto base.',
      'Clique em nave e escreva peca, sem cedilha. Clique em modelo e escolha minha-peca. Troque o tamanho 1 por 2.',
      'Abra Jogo 3D, depois Objetos e depois Posição, giro e tamanho. Arraste Colocar o objeto para logo abaixo do bloco da peça.',
      'Clique em caixa e escolha peca. Escreva 4 no x, 2 no y e -3 no z.',
      'Encontre a área Enquanto estiver rodando e o bloco Mover heroi com gravidade, dentro de A cada quadro da cena.',
      'Abra Jogo 3D, depois Movimento e depois Andar com o teclado. Arraste Mover com gravidade para logo abaixo do bloco do herói. Clique em jogador e escolha peca. Clique em chao e escolha base.',
    ],
    test: 'Clique em Rodar de novo: a sua peça cai e fica em cima da base dourada. Leve o herói até ela com as setas. Depois clique em Verificar projeto.',
    correction:
      'Se aparecer um cubo cinza no lugar da peça, confira se o modelo do bloco é minha-peca. Se minha-peca não estiver na lista, volte à aula anterior, clique em Enviar meu modelo e abra esta aula de novo. Se a peça ficar no ar, confira se o bloco da gravidade tem peca e base. Se a peça cair e sumir embaixo do chão, confira x 4 e z -3, com o menos.',
  },
  {
    key: 'extra',
    aula: 'aula-2',
    title: 'Desafio extra: o herói acha a peça',
    idea: 'Um encontro faz alguma coisa quando dois objetos se encostam. Aqui, quando o herói encosta na peça, a mensagem do canto muda.',
    steps: [
      'Abra Jogo 3D, Encostar e Encostar de novo, e pegue Quando personagem encostar em. Arraste o bloco para a área Quando acontecer.',
      'Clique em personagem e escolha heroi. Clique em chave e escolha peca.',
      'Abra Jogo 3D, depois Placar, vida e telas, e depois Na tela. Arraste Escrever na tela para dentro do encontro.',
      'Deixe o canto de cima, à esquerda, e escreva uma mensagem sua, como Achei a minha peça!',
    ],
    test: 'Clique em Rodar de novo e leve o herói até a peça: a mensagem do canto muda.',
    correction:
      'Se a mensagem não mudar, confira se os nomes do encontro são heroi e peca, e se o Escrever na tela está dentro do encontro. A peca também precisa cair com a gravidade até a base: no ar, o herói não alcança.',
  },
]
