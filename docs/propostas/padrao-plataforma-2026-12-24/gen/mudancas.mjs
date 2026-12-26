/** A lista única do que muda de função em cada faixa, em palavras simples. A base completa (como é hoje no código, o trecho do Guia e a razão de
    design de cada linha) está em ../faixas-no-padrao-2026-12-24/mudancas/. Mudou lá, muda aqui. */
import { tabela } from './textos.mjs'
const T = (...l) => tabela(['O que muda', 'Em quais faixas', 'Por quê'], l)
const CR = 'Construtor ao Realizador', SEIS = 'Explorador ao Realizador', SETE = 'As sete', VR = 'Visionário e Realizador', AR = 'Arquiteto ao Realizador'
export const MUDANCAS_MD = `# O que muda de função em cada faixa

O visual muda em todas as telas. Esta página lista só as mudanças de função: um botão que entra, que sai ou que passa a fazer outra coisa. Na maioria delas, uma faixa ganha o que outra já tem hoje.

A Helena aprovou o visual e esta lista em 24/12/2026. A entrada no app segue o plano de \`docs/implantacao/padrao-plataforma\`. Cada linha tem o trecho do Guia de Perfis Pedagógicos e a razão de design guardados no projeto, em \`docs/propostas/faixas-no-padrao-2026-12-24/mudancas\`.

## Decisões da Helena

- A Faísca ganha o Mural e pode reagir, com "Gostei!" e recadinhos prontos com figura.
- A Faísca pode pôr o próprio jogo no Mural, com um adulto ajudando.
- As moedas do baú ficam fora do limite de 100 moedas por dia: a criança recebe o que a tela promete.
- "Abrir o jogo" aparece na conversa com a equipe nas sete faixas.
- O menu é o mesmo nas sete faixas. O Zappy também acompanha o Realizador.
- Na aula, o pedido de ajuda fica no pé, ao lado do botão de seguir, nas sete faixas.
- "Como prefiro receber ajuda" continua no Arquiteto. "Meu diário" continua no Arquiteto e no Visionário.
- No Realizador, Estúdio, Pinta, Molda e Pensa são os originais.
- No Estúdio do Explorador, o jogo só começa quando a criança aperta Rodar (26/12/2026).
- O Estúdio do Explorador tem Compartilhar e Enviar meu projeto. A Ponte começa no Inventor, e o Estúdio Pro, no Arquiteto.

## Início

${T(
  ['O destaque mostra a próxima parte da aula, com o objetivo', VR, 'A pessoa sabe o que vai fazer antes de abrir a aula'],
  ['"Para retomar", com o teste que falhou e a dúvida aberta', VR + ' (o Arquiteto já tem)', 'Quem ficou dias sem entrar volta ao ponto em que parou'],
  ['As criações aparecem em cartões', VR, 'Hoje há só um link'],
  ['A pergunta sobre a experiência, na primeira vez', VR, 'Quem nunca programou recebe um projeto de entrada'],
  ['A liga mostra só a posição da pessoa', 'Construtor, Inventor e Arquiteto', 'O Início é para continuar o próprio trabalho. A lista de colegas fica no ranking'])}

## Aprender, trilha e cursos

${T(
  ['A etapa que não abre responde ao toque: diz o motivo e mostra outra', SETE, 'Hoje o toque não explica nada, ou quase nada'],
  ['A janela da etapa diz quantas aulas ela tem e se já foi feita', CR, 'Dá para escolher sabendo o tamanho'],
  ['Curso sem aulas mostra um recado e um caminho', 'Faísca ao Inventor', 'Ninguém fica numa página vazia'],
  ['Curso com vários módulos abre só o de agora', SEIS, 'A lista fica curta'],
  ['O curso ganha destaque com Continuar, "Você vai entregar" e Materiais', VR, 'As outras faixas já têm o destaque'],
  ['Na atividade de criar, entra Falar', 'Explorador', 'Escrever não é condição para contar a ideia'],
  ['Recomeçar uma atividade pergunta antes, e terminar com etapa faltando leva até ela', SEIS, 'Um toque sem querer não apaga o trabalho'])}

## Dentro da aula

${T(
  ['O que falta para seguir vira um caminho de desenhos, com os mesmos símbolos dos blocos. A porcentagem do vídeo começa no Inventor', SETE, 'A criança vê o que falta sem precisar ler'],
  ['Os objetivos do projeto aparecem em figuras: o personagem e os blocos do jogo', 'Faísca e Explorador', 'Reconhece o bloco pela figura que já usa na mesa'],
  ['Os objetivos ganham uma barra com uma parte por objetivo', CR, 'Vê de longe quanto o projeto já cumpre'],
  ['O pedido de ajuda fica no pé, ao lado do botão de seguir', SETE, 'A ajuda está sempre no mesmo lugar'],
  ['Me ajuda, avaliar o curso e duas versões do jogo com figuras para tocar', 'Faísca', 'Responde sozinha, sem precisar escrever'],
  ['"Chamar um adulto" quando o projeto não foi ou falta confirmar o nome', 'Faísca e Explorador', 'São problemas que a criança não resolve sozinha'],
  ['A meta do quiz fala em acertos, e não em porcentagem', 'Construtor', '"Acertar 2 de 3" se entende na hora'],
  ['"Trazer a outra versão?" mostra a figura e a hora das duas', CR, 'Escolhe vendo o que vai trocar'],
  ['A resposta do projeto aparece na faixa do pé, com o próximo passo', AR, 'O recado fica perto do botão de seguir'],
  ['Nome da aula, "Parte 1 de 5", "Como fazer" no alto e "O que você fez" no fim', VR, 'As outras faixas já mostram onde a pessoa está'])}

## Bibliotecas

${T(
  ['A trilha abre o mapa, e a lista fica em "Todas as paradas"', CR, 'Mostra a próxima parada, em vez de dezenas de linhas'],
  ['Cada lugar do mapa conta o que já foi feito, como "2 de 4"', SEIS, 'Vê quanto falta em cada parte'],
  ['Trocar de nível, Diário, caderno de palavras, busca e "Para o adulto" na barra do mapa', 'Cada um nas faixas que já o usam em alguma matéria', 'As três matérias passam a funcionar do mesmo jeito'],
  ['A última ilha é o Simulado final ou a Revisão final, e o mapa tem uma tela de fim', SEIS, 'O caminho termina num lugar claro'],
  ['Abertura do jogo e "Ver como" ou "Ver exemplo" nas três matérias', SEIS, 'Hoje cada matéria tem uma parte disso'],
  ['Desfazer no pé do jogo', CR + '. No Explorador, só depois de Recomeçar', 'Errar custa um toque'],
  ['Tocar na estrela leva à rodada nas três matérias', CR, 'Volta à rodada que quer rever'],
  ['O simulado de Computação usa a mesma tela do de Matemática', CR, 'Uma prova só para aprender a usar'])}

## Criar e ferramentas

${T(
  ['A página Criar começa por "Continuar", com a última criação', CR, 'O Explorador já tem. Volta ao projeto num toque'],
  ['Tirar uma criação tem volta, na hora e por 30 dias', CR, 'O Explorador já tem'],
  ['A ajuda abre ao lado do trabalho no Pinta, no Molda e no Pensa', SEIS, 'Lê um passo, faz e lê o seguinte'],
  ['Dá para mudar o nome sem sair do Pinta e do Molda', 'Explorador ao Visionário. No Realizador, só o Molda', 'O nome nasce quando a ideia aparece'],
  ['"Pronto!" fica no mesmo canto no Pinta, no Molda e no Pensa', 'Explorador ao Visionário. No Realizador, só o Pensa', 'Um lugar só para terminar'],
  ['No Pensa, Grupo, Ver lista, Encontrar, Versões e Baixar ficam à vista', CR, 'Hoje estão escondidos em "Mais opções"'],
  ['No Pensa, dúvida, possibilidade e decisão ganham desenho', 'Construtor, Inventor, Visionário e Realizador', 'O Arquiteto já tem'],
  ['Falar em vez de escrever a ideia, no Pensa', 'Explorador', 'O mesmo microfone das outras telas'],
  ['O Pinta mostra o botão "Ver mexer"', 'Arquiteto e Visionário', 'O app tem a animação pronta, mas nenhum botão que a ligue'])}

## Meu espaço

${T(
  ['Conquistas, Dias seguidos e Do meu jeito ganham página própria', CR, 'Um assunto por página, como no Explorador'],
  ['Cada conquista diz quanto falta, como "5 de 7"', CR, 'A meta fica clara, sem comparar com ninguém'],
  ['O certificado abre na tela, e aparece qual é o próximo', 'Abrir na tela: as sete. O próximo: ' + CR, 'Vê o certificado sem procurar o arquivo'],
  ['Meu diário em página própria, com o que achava e o que aconteceu', 'Inventor ao Realizador', 'Compara a ideia com o resultado'],
  ['O ranking abre em "Minha liga"', CR, 'Primeiro o grupo menor, que recomeça toda semana'],
  ['"Só para mim" na liga e "Copiar link" do certificado', 'Realizador (o Visionário mantém)', 'A pessoa escolhe o que mostrar'],
  ['Desfazer sempre à vista no personagem', SEIS, 'Experimenta sem medo'],
  ['O telefone sai da janela do nome', 'Faísca', 'É dado para um adulto preencher'])}

## Mural, recados e ajuda

${T(
  ['No cartão do Mural fica só Jogar. O resto fica no projeto aberto', CR, 'Uma ação por cartão'],
  ['Cada explicação termina com "Falar com a equipe"', CR, 'A saída aparece onde a dúvida sobra. O Explorador já tem'],
  ['Responder, pedir ajuda e contar o que incomodou tocando em figuras', 'Faísca', 'Não depende de alguém para digitar'])}

## Menu, avisos e festas

${T(
  ['"Quer sair agora?" antes de sair', 'Explorador e Construtor', 'Hoje sai no primeiro toque'],
  ['Parte fechada chama um adulto, em vez de abrir a página de assinatura', 'Construtor e Inventor', 'Assinar é assunto de adulto'],
  ['Festa de curso feito, baú que diz o que falta, aviso de internet, versão nova e tempo', CR, 'O Explorador já tem os avisos certos'],
  ['Aviso de conquista nova', 'Construtor', 'O Explorador já tem'],
  ['Mensagem própria quando é preciso entrar de novo', SEIS, 'Hoje aparece que o perfil mudou, e não mudou'])}

## O que pensei e não entrou

- Missões e liga no Início do Realizador, e "Metas da semana" no Arquiteto: não achei base no Guia.

## O que pede trabalho além da tela

- Mural da Faísca: liberar ver, reagir, mandar recadinho pronto e pôr o próprio jogo com um adulto.
- Baú: as moedas dele deixam de contar no limite do dia.
- Quanto falta em cada conquista: o servidor hoje só sabe o que já foi ganho.
- Diário do Arquiteto em diante: a aula precisa guardar o teste, como faz no Inventor.
- "Como prefiro receber ajuda": o app guarda a escolha, mas o Zappy e a equipe ainda não a leem.
`
