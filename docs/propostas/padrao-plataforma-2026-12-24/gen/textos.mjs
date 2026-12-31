/** Os textos do design system: regras gerais, o que muda em cada faixa, como cada tela é montada, palavras e acabamento. */
import { FAIXAS, REGUA, ELENCO } from './faixas.mjs'
const linha = (a) => `| ${a.join(' | ')} |`
export const tabela = (cab, ls) => [linha(cab), linha(cab.map(() => '---')), ...ls.map(linha)].join('\n')
export const REGUA_MD = tabela(['Medida', ...FAIXAS.map((f) => f.nome)], Object.values(REGUA).map(([, n, a]) => [n, ...a.map((x) => x === 0 ? 'não tem' : String(x).replace('.', ','))]))
export const README = `Um padrão só para toda a plataforma, com sete tamanhos. A peça, a cor, a palavra e o lugar de cada coisa são iguais nas sete faixas. A faixa muda o tamanho, a quantidade de coisas na tela e a quantidade de festa.

## As cinco regras

1. **Uma função, uma peça.** Voltar é sempre o mesmo Voltar: na trilha, no mapa da biblioteca, no jogo e na ferramenta.
2. **Uma escadinha.** Cada faixa é a anterior com poucos detalhes a mais. Nenhuma criança encontra outra plataforma no dia do aniversário.
3. **As três bibliotecas são iguais entre si, e os cursos também.** Mapa, abertura, jogo e fim são a mesma tela em Matemática, Educação financeira e Computação.
4. **O menu é um só.** Fundo marinho e quadrados coloridos nas sete faixas; mudam os itens e o tamanho. Ele fica à vista nas páginas, nos mapas, nos jogos e nas galerias. Na aula e com uma criação aberta ele começa recolhido, com a alça para voltar.
5. **Nada de texto sozinho na tela.** Espera, vazio, erro e fechado têm desenho, uma frase e um próximo passo.

## Cor

- A cor diz a função: \`cor-amarelo\` segue, \`cor-verde\` termina, \`cor-azul\` tenta de novo e marca o que está escolhido, branco é a outra escolha, \`cor-noite\` chama um adulto, \`cor-vermelho\` tira ou para.
- Só um botão amarelo por tela. Letra e desenho sobre amarelo são sempre \`sz-ink\`.
- Resposta que ainda não deu certo usa \`quase-suave\`. Vermelho nunca marca erro de quem está aprendendo.
- A cor também diz o lugar, sempre a mesma: Início azul, Aprender verde, Criar roxo, Meu espaço laranja, Mural e Comunidade rosa, Oficinas verde-água. Estúdio azul, Pinta roxo, Molda verde-água, Pensa laranja. Matemática azul, Educação financeira verde, Computação roxo.
- Nos mapas a cor da ilha fica no cenário e na plaquinha. Os botões continuam com a cor da função.
- O fundo é \`sz-ground\`. Cartão, janela, barra e botão branco são \`sz-surface\`, com linha \`sz-line\` e degrau \`sz-card-step\`.

## Letra

- Títulos em Baloo 2, texto e botões em Nunito, nas sete faixas.
- Cada faixa tem seis estilos: título, seção, cartão, texto, apoio e botão. Não existe tamanho fora deles.
- Texto nunca abaixo de 16. Texto de apoio nunca abaixo de 14. Nome da barra do celular nunca abaixo de 12.
- Frases curtas. Título em até duas linhas, sem corte com reticências.

## Forma

- Tudo o que se toca tem canto redondo, linha e degrau. Ao apertar, a peça desce o tanto do degrau.
- O canto e o degrau diminuem aos poucos até o Arquiteto. Dali em diante são os mesmos: nenhuma faixa fica sem cor e sem relevo.
- Quem navega pelo teclado vê um contorno escuro de 3, afastado 4, em qualquer peça.
- Um cartão não fica dentro de outro cartão.

## Desenhos e personagens

- Ícones Lucide, de traço. O traço nunca recebe preenchimento. Só tocar, pausar, parar, estrela, coração, fogo e raio podem ser cheios.
- Um desenho tem um significado só. O rosto é Carinhas, o quebra-cabeça é Peças.
- O Zappy é o animado, igual em todo lugar, e aparece nas sete faixas. O desenho 3D antigo não aparece mais.
- Helena, Júlio, Dedé e Debinha são em flat 2D e ocupam o lugar das crianças genéricas. A Vivi não aparece no Kids.
- Dedé e Debinha têm a idade da faixa: crianças até o Construtor, uma versão para cada faixa do Inventor ao Visionário e, no Realizador, os adultos André e Débora. Uma criança nunca aparece para um adolescente. Está em "Dedé e Debinha crescem com a faixa".
- Sem emoji na tela.

## Movimento e voz

- Nada pisca: a espera só aparece depois de 0,4 segundo, e uma espera não emenda em outra diferente.
- "Menos movimento" desliga papel picado, balanço e animação.
- As telas falam só com a voz do Zappy. Sem a voz pronta, o Ouvir não aparece.

## Ferramentas

- A tela original de cada ferramenta (Estúdio, Pinta, Molda e Pensa) é a versão completa. No Realizador as quatro abrem nela, sem personalização de faixa.
- Da Faísca ao Visionário, a mesma ferramenta aparece com a barra, os tamanhos e as opções da faixa.
- Toda função nova entra na original e, junto, nas outras seis faixas, do jeito de cada uma. Foi assim com as Carinhas.

## Aparelhos

- Computador primeiro. No tablet deitado, o mesmo arranjo com menos margem. No tablet em pé e no celular, o menu vai para baixo.
- No celular, os botões da janela ocupam a largura e a ação principal fica sempre à vista.
- O que acontece com cada peça quando a tela encolhe, em cada faixa, está em "Telas menores".`
export const FAIXAS_MD = `# O que muda em cada faixa

O desenho é um só, com poucos detalhes por faixa. As funções partem do que cada faixa tem hoje no app; esta lista mostra o que muda
entre elas. O porquê de cada escolha está em "Do Guia de Perfis Pedagógicos ao desenho".

## Faísca, 5 e 6 anos

É a base de todas.

- Tudo tem Ouvir com a palavra, e cada tela pede uma coisa por vez.
- Figuras fazem o papel das frases. Falar vem antes de escrever.
- Menu com cinco itens: Início, Aprender, Criar, Mural e Meu espaço.
- O Mural é para ver, jogar, tocar em "Gostei!" e mandar um recadinho escolhendo uma figura, sem texto escrito. Para mostrar um jogo, a criança chama um adulto.
- Zappy grande nos balões, nas esperas e nas festas de tela cheia.
- Galeria sem busca e sem arquivos. Meu espaço com três portas grandes.

## Explorador, 7 e 8 anos

- No Mural, o recadinho passa de figura para frase pronta.
- Entram os números: dias, moedas e o número de cada parada.
- A aula troca as estrelas pela barra dividida em partes. O que falta e os objetivos continuam em desenhos, com Ouvir.
- Nas ferramentas entram Refazer, mudar o nome e ver a caixa de 30 dias.
- A busca aparece quando há mais de 12 criações. Meu espaço tem seis portas.

## Construtor, 9 e 10 anos

- O Ouvir fica só com o desenho. Embaixo do título entra uma frase curta.
- O Mural passa a fazer parte da Comunidade, com Clube e Nossa turma. "Me ajuda" passa a se chamar "Como fazer".
- "Chamar um adulto" aparece só quando algo está fechado.
- O Zappy entra nas ferramentas para conversar e ajudar. O Pinta ganha as funções completas e o Molda, o nível intermediário.
- O que falta para seguir ganha uma frase curta ao lado dos desenhos, e os objetivos trocam as figuras pela conta e pela barra. A resposta vem com explicação.
- Nas ferramentas entram Plano, Versões e Conferir; nas galerias, filtros e a vista em tabela.
- Nas bibliotecas entra o caderno. A abertura do jogo aparece só na primeira vez.

## Inventor, 11 e 12 anos

- Entram Oficinas no menu e Meu diário no Meu espaço.
- O Estúdio ganha a Ponte: os blocos com o código ao lado. Antes do Inventor ela não aparece.
- Nas ferramentas entram Registro e arquivos.
- A parada mostra as três rodadas, e a data mostra a hora.
- Dedé e Debinha passam a ter 11 anos.

## Arquiteto, 13 e 14 anos

- A tela fica mais densa e os números da semana (dias, XP e moedas) ficam no pé do menu.
- O Ouvir sai da tela e volta para quem liga "Botão para ouvir" em Apoios. "Chamar um adulto" não aparece mais.
- Esperas e festas passam da tela cheia para um cartão. As janelas ficam sem figura.
- O Estúdio ganha o Pro, com código escrito, para quem já terminou um curso naquela linguagem. O Molda passa ao nível profissional.
- Nas ferramentas entra Decisões. No mapa entra "Todas as paradas", com busca.
- O certificado ganha "Copiar link".
- Dedé e Debinha passam a ter 13 anos.

## Visionário, 15 a 17 anos

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- Entram Proposta e Entrega. As criações do Estúdio, do Pinta, do Molda e do Pensa aparecem em cartões grandes, três por linha. Cada lugar do mapa mostra uma barra de progresso.
- Dedé e Debinha passam a ter 16 anos.

## Realizador, 18 anos ou mais

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- O mapa tem busca e pendentes à vista.
- "Para o adulto" vira "Meu registro".
- No lugar de Dedé e Debinha aparecem os adultos André e Débora, no desenho e no texto.
- As quatro ferramentas (Estúdio, Pinta, Molda e Pensa) são as originais, com a galeria original, sem personalização de faixa. Toda função nova das ferramentas entra nelas também.

## A régua

Medidas em pixels. "Botões maiores", em Apoios, usa os tamanhos da faixa anterior; na Faísca, 84 e 96.

${REGUA_MD}`
export const PEDAGOGIA_MD = `# Do Guia de Perfis Pedagógicos ao desenho

O desenho une duas coisas: o que o Guia diz de cada idade e os conceitos de design e de experiência do usuário. O objetivo é melhorar a
experiência de quem está em cada faixa: encontrar, entender e retomar o que a plataforma oferece. Esta página diz como.

## O que pode mudar

- **O desenho pode melhorar em tudo:** cor, tamanho, relevo, ícone, figura, ordem na página, espaço, esperas, vazios e erros. Vale também dentro do Estúdio, do Pinta, do Molda e do Pensa.
- **Uma função só muda numa faixa com três coisas escritas:** o que o Guia diz daquela faixa, a razão de design e de experiência do usuário, e o que melhora para a pessoa. Função é ação, dado, página, meta, filtro, pergunta, festa ou aviso.
- **Faltou uma das três, fica como está no app.** Copiar uma parte de outra faixa só para ficar igual não é motivo.
- **Já decidido:** o Mural entra na Faísca.

## Vale para as sete faixas

- O próximo passo fica sempre à vista e no mesmo lugar. Ninguém precisa guardar a tarefa na cabeça.
- Ícone e palavra andam juntos. A cor ajuda, mas nunca é a única pista.
- O que já foi feito e o que falta aparecem separados.
- Erro é informação: o recado diz o que houve, o que está guardado e o que fazer. Nunca culpa.
- Desfazer e Voltar ficam perto e sempre iguais, para a pessoa experimentar sem medo.
- Crescer não tira apoio. Figura, exemplo e Apoios continuam nas faixas mais velhas, com um desenho mais discreto.
- Posição na liga e comparação com outras pessoas não são o destaque da página.

## O que cada faixa pede do desenho

| Faixa | O que o Guia diz | O que o desenho faz |
| --- | --- | --- |
| Faísca | Uma instrução por vez. Ainda não lê. O toque preciso é difícil. | Uma decisão por tela, figura antes da palavra, Ouvir com a palavra, botões muito grandes e longe um do outro, poucas opções. O resultado aparece onde a criança tocou. |
| Explorador | Está aprendendo a ler. Retoma uma sequência quando ela está visível. | Frase curta com ícone e Ouvir. Passos sempre à vista, marcados quando ficam prontos. Comandos sempre no mesmo lugar e poucos painéis abertos. |
| Construtor | Organiza um projeto pequeno com uma lista de partes. | Cada parte com nome. O que fazer, a tentativa e a conferência em blocos separados. Regras e valores à vista. |
| Inventor | Junta informações de partes diferentes e testa uma ideia por vez. Precisa de um jeito particular de pedir ajuda. | O principal grande, o detalhe menor. O que eu achava e o que aconteceu lado a lado. Tema juvenil, sem cara de criança pequena. Ajuda discreta. |
| Arquiteto | Compara soluções com critérios e cuida de etapas e pendências. | Mais informação por tela, sempre em grupos com título. Pendências e versões fáceis de achar. Critério escrito ao lado da escolha. |
| Visionário | Conduz um projeto por marcos, mas pode estar começando agora. | Resumo primeiro e detalhe ao abrir. Marcos bem marcados. Linguagem de jovem e entrada simples para iniciante. A identidade é a do Arquiteto. |
| Realizador | É adulto, com experiências muito diferentes. Pode não ter prática com computador. | Palavra por extenso ao lado do ícone, nada escondido só em desenho, retomada fácil depois de uma pausa. Tom de adulto, sem supor que a pessoa é mãe, pai ou professora. A identidade é a do Arquiteto. |

## Antes de dar uma página por pronta

1. A pessoa dessa idade sabe, em poucos segundos, o que fazer agora?
2. O que entrou ou saiu em relação ao app de hoje tem o motivo escrito, com o Guia daquela faixa?
3. Tirando a cor, ainda dá para entender?
4. Se ela errar ou parar no meio, vê como voltar e que nada se perdeu?
5. O tom combina com a idade, sem infantilizar os mais velhos nem exigir leitura dos menores?

Fonte: Guia de Perfis Pedagógicos do Sistema Zero, edição de 6 de dezembro de 2026, partes "O que observar na chegada", "O que não
exigir como ponto de partida", "Competências cognitivas" e "Condições para participar e aprender" de cada faixa.
`
export const TELAS_MD = `# Como cada tela é montada

A ordem das peças é a mesma nas sete faixas.

## Página comum

Menu à esquerda. À direita, o cabeçalho (Voltar, título, Ouvir, números, Apoios) e os cartões. Uma ação principal.

## Entrada

Uma só para todas as faixas, porque vem antes de a plataforma saber quem entrou: quem vai criar hoje, código, número secreto e ajuda.

## Início

Continuar vem primeiro, com um botão amarelo. Depois, o dia de hoje e as últimas criações. Quando tudo está feito, o Início sugere criar.

## Aprender e trilha

Abas Caminho e Lista. O caminho é o que já existe da Faísca ao Inventor, com selos, bibliotecas e baús, e vale nas sete faixas. Tocar numa etapa abre uma janela com nome, frase e um botão.

## Curso

Voltar, lugar na trilha, um bloco com um botão, as aulas e o que se ganha no fim. A aula trancada diz o motivo. Todos os cursos usam esta página.

## Aula

O ambiente é igual nas sete faixas: Fechar, barra das partes, conteúdo, faixa de resposta e pé. Muda a medida e o que cada idade consegue ler.

O pé tem sempre a mesma ordem: à esquerda, Anterior e o que falta para seguir; à direita, a ajuda e o botão de seguir, juntos. O pedido de ajuda mora só ali, nas sete faixas.

O que falta aparece num lugar só, como um caminho de desenhos. Cada desenho é o mesmo do bloco que pede aquilo, com a mesma cor e a mesma palavra. A Faísca e o Explorador veem o desenho, a palavra e o Ouvir. O Construtor vê o desenho e uma frase. A porcentagem do vídeo entra no Inventor.

Os objetivos do projeto seguem a mesma ideia. Na Faísca e no Explorador cada objetivo é contado com figuras: o personagem e os blocos do jogo. Do Construtor em diante, a barra tem uma parte por objetivo, e a lista diz "Passou" ou "Ainda não".

## Bibliotecas

Mapa, abertura, jogo e fim, com a mesma barra no alto e o mesmo pé. A etapa da trilha abre o mapa, nunca uma lista de textos. O desafio final é a última parada e usa a mesma tela de jogo, com o convite, as rodadas e a festa. O simulado de prova usa a mesma barra e mantém o menu.

## Criar e galerias

Cada galeria mostra, nesta ordem: continuar, começar algo novo, busca, criações e caixa de 30 dias. Da Faísca ao Visionário, todas as ferramentas usam a mesma galeria. No Realizador, cada ferramenta abre a sua galeria original.

## Ferramentas

O trabalho ocupa a tela toda. A barra é a mesma nas quatro. As ferramentas ficam à esquerda, as cores e opções à direita ou ao lado do trabalho, nunca por cima. Carinhas abre a mesma janela no Pinta e no Molda. No Realizador, as quatro ferramentas são as originais, com todas as funções.

## Jogar

Uma barra: Voltar, nome do jogo, Jogar de novo, Tela cheia e Controles.

## Meu espaço, Mural, Recados e ajuda

Meu espaço leva a personagem, quarto, criações, certificados e ranking. Personagem e quarto abrem com o menu recolhido. Mural, Clube, Recados, Oficinas e ajuda são páginas comuns, com os mesmos cartões, conversas e janelas.

## Arquipélago

É um mundo 3D: abre com o menu recolhido e a alça. A espera, o Voltar e os avisos são os da plataforma.`
export const MENORES_MD = `# Telas menores

Quando a tela encolhe, a pessoa precisa achar as mesmas coisas. Vale em especial para quem ainda não lê: na Faísca e no Explorador
nenhuma parte da tela pode virar só uma palavra pequena.

## Os três tamanhos

${tabela(['Tamanho', 'Largura', 'Onde acontece'], [
  ['Inteira', '1024 ou mais', 'Computador e tablet deitado'],
  ['Estreita', 'de 640 a 1023', 'Tablet em pé, janela pequena no computador'],
  ['Baixa e estreita', 'de 544 a 895 de largura e menos de 672 de altura, dentro da ferramenta', 'Ferramenta aberta dentro da aula'],
  ['Celular', 'menos de 640', 'Celular'],
  ['Celular deitado', 'tela deitada com menos de 480 de altura', 'Celular na horizontal'],
])}

Nas ferramentas vale o espaço que elas têm, não o tamanho do aparelho. O Estúdio dentro de uma aula pode ficar estreito num
computador grande.

## Regras das sete faixas

1. Nenhuma função some. O que não cabe entra em "Mais opções", com o mesmo desenho e a mesma palavra.
2. O que ficava lado a lado vira partes, com a peça "Partes em tela menor": largura toda, desenho e palavra, a aberta em azul.
3. Alvo de 44 ou mais. A ação principal fica à vista, sem rolar.
4. Nada rola para o lado, a não ser uma fileira de desenhos (gavetas de blocos, tintas) que mostra que continua.
5. Um botão que perde a palavra continua com o nome para o leitor de tela.
6. O texto não encolhe abaixo dos mínimos de letra. O que diminui é o desenho de enfeite e o espaço.
7. No celular deitado, botões e espaços usam uma medida menor, a mesma nas sete faixas, sem passar para baixo de 44.
8. Quando a pessoa toca num botão do pé e a resposta está lá em cima, a tela volta sozinha até a resposta.

## O que muda por faixa

${tabela(['Faixa', 'Tela estreita e celular'], [
  ['Faísca', 'O desenho é maior que a letra e a palavra continua junto, embaixo dele quando falta espaço. O Ouvir fica na linha das partes e diz onde está cada coisa pelo desenho. No Estúdio com o tablet em pé, "Deite o tablet", com figura e voz, para os blocos e o jogo ficarem lado a lado. Filtros continuam à vista, com desenho.'],
  ['Explorador', 'Desenho e palavra juntos, com o Ouvir na linha das partes. Filtros continuam à vista, com desenho. O Estúdio funciona em pé e deitado.'],
  ['Construtor', 'Desenho e palavra nas partes, sem Ouvir nessa linha. O Ouvir do título fica só com o desenho. Os filtros viram uma lista que abre.'],
  ['Inventor', 'Igual ao Construtor. A Ponte troca blocos e código por partes.'],
  ['Arquiteto, Visionário e Realizador', 'Só a palavra nas partes, sem Ouvir nessa linha.'],
])}

## O que cada peça faz

${tabela(['Peça', 'Estreita', 'Celular'], [
  ['Menu', 'Vai para baixo, com desenho e nome', 'Igual. Com a aula, uma criação, o personagem ou o quarto aberto, o alto e a barra saem: a tela fica para a atividade'],
  ['Cabeçalho da página', 'A ação fica no lugar dos números. O Ouvir fica só com o desenho abaixo de 800', 'Voltar, título e Ouvir numa linha; frase e ação embaixo; os números vão para a barra de cima; Apoios só com o desenho'],
  ['Janela', 'Igual', 'Ocupa a largura; os botões também, um embaixo do outro, com o principal primeiro'],
  ['Balão do Zappy', 'Igual', 'O Zappy fica pequeno, ainda ao lado da fala'],
  ['Cartões', 'De três para duas colunas', 'Uma coluna; na Faísca as portas viram linhas com figura'],
  ['Tabela', 'Vira cartões', 'Igual'],
  ['Abas', 'Igual', 'Ocupam a largura e quebram em duas linhas se preciso'],
  ['Filtro', 'Até o Explorador, à vista; depois, lista que abre (abaixo de 768)', 'Igual'],
  ['Procurar', 'Ocupa a linha toda (abaixo de 768)', 'Igual'],
  ['Partes da aula', 'No Explorador fica escrito só o nome da parte de agora', 'O nome da parte de agora'],
  ['Alto da aula', 'Entra "Aulas", que abre a lista de aulas', 'Igual, com a palavra embaixo do desenho'],
  ['Pé da aula', 'O caminho do que falta sobe para uma linha só dele quando não cabe ao lado', 'O caminho em cima; embaixo, a ajuda, com a palavra embaixo do desenho, e o botão de seguir'],
  ['Objetivos do projeto', 'O título e Verificar projeto numa linha, a barra inteira embaixo', 'As figuras em cima e a frase embaixo, em cada objetivo'],
  ['Partes em tela menor', 'Desenho ao lado da palavra', 'Sem largura, o desenho sobe e a palavra fica embaixo: as partes aparecem todas'],
  ['Barra das ferramentas', 'O nome do projeto é o último a encurtar: antes dele, Guardado fica só com o desenho e a miniatura sai (na Faísca ela fica). Versões, Apoios e ajuda entram em "Mais opções" (abaixo de 896)', 'Voltar, nome, "Mais opções" e o último botão'],
  ['Painel do editor', 'Abre por cima do trabalho, do lado direito', 'Sobe de baixo e deixa o trabalho à vista na metade de cima'],
  ['Espera, aviso e festa', 'Desenho em cima, texto embaixo', 'Igual, com o desenho menor'],
  ['Alto da galeria', 'Igual', 'Uma linha só: Voltar, o nome sem o desenho, Ouvir e Apoios. Do Construtor em diante, "Trazer um arquivo" desce para a linha de baixo'],
  ['Barra do mapa e do jogo', '"Ver exemplo" e Calculadora descem para o pé. "Para o adulto" fica só com o desenho abaixo de 800, e até 900 quando a barra também tem Sons ou o diário', 'Voltar e o nome do lugar, sem a segunda linha; "Para o adulto" só com o desenho; as estrelas ou as rodadas numa linha só delas, embaixo da barra. Na Faísca o nome sai e as estrelas ficam no meio da barra. Na parada do mapa ficam só as estrelas, sem o nome das rodadas'],
  ['Mapa', 'Duas ilhas por linha, ou uma quando ela tem muitas paradas', 'Uma ilha por linha, com as paradas em duas colunas. Só a ilha da parada de agora fica aberta; as outras mostram o nome e quantas já foram, e abrem com um toque'],
  ['Convite do mapa', 'Igual', 'Ocupa a largura toda'],
  ['Palco do jogo', 'As duas colunas viram uma embaixo da outra. Se assim não couber, ficam lado a lado, menores: o palco escolhe o jeito que cabe', 'Igual. As peças encolhem até o alvo de 44; depois disso o palco rola para baixo, nunca para o lado'],
  ['Abertura do jogo', 'O Zappy ao lado da fala, os nomes das rodadas lado a lado, e a telinha pega o resto da altura', 'A fala em cima, a telinha embaixo e o "Vamos!" no fim. Do Construtor em diante, os nomes das rodadas saem. O jogo diminui até caber inteiro na telinha'],
  ['Pé do jogo', 'Os apoios quebram em duas linhas se preciso; a ação fica no fim', 'Duas colunas de botões, todos com desenho e palavra; a ação fica por último, à direita ou na linha toda'],
  ['Lista de paradas', 'Uma coluna de lugares', 'Até o Explorador, os filtros ficam à vista em duas colunas; do Construtor em diante, viram um botão só, que abre a lista do aparelho'],
])}

## Estúdio

- **Inteira:** blocos de um lado e jogo do outro.
- **O jogo só começa no Rodar, no Explorador:** mudar um bloco para o jogo e chama o Rodar, com o contorno amarelo. Vale em todas as larguras. Peça: "Rodar, Parar e Começo".
- **Estreita e celular:** Blocos e Jogo viram partes. Do Construtor em diante entra Mensagens. O Rodar acompanha a parte dos blocos.
- **Jogo com a tela deitada e baixa, na Faísca e no Explorador:** personagens e cenários vão para o lado, e o palco usa a altura toda. Em pé, eles ficam embaixo do palco.
- **O Ouvir diz:** "No quebra-cabeça, você monta os blocos. No controle, você vê o jogo."
- No celular as gavetas dos blocos ficam em cima, numa fileira, com o desenho e o nome.
- **Estúdio de código, no celular:** Arquivos, Código, Jogo e Saída são as partes. Uma bolinha ao lado de Jogo mostra se ele está rodando.

## Outras ferramentas

- **Pinta:** nada vira parte. No tablet em pé a coluna do lado desce; no celular a página rola, com os instrumentos presos embaixo, e o que sobra entra em "Mais opções".
- **Pinta e Molda dentro da aula** (ferramenta baixa e estreita): a coluna das cores continua ao lado, mais estreita, e as opções do instrumento ficam em cima do trabalho. A folha ou a mesa aparece inteira desde o começo, com qualquer instrumento, sem apertar Expandir. O Pinta e o Molda viram celular só abaixo de 544.
- **Pensa, no celular:** Plano, Conversa e Carta do jogo.
- **Molda, em tela estreita:** o painel da criação vira Peças, Pintura ou Movimentos, e Ajustar ou Pose.

## Bibliotecas, desafios e atividades

Matemática, Educação financeira e Computação seguem a mesma regra, nas sete faixas.

- **Computador:** o menu fica à esquerda, também dentro do jogo. A barra e o pé ficam presos; só o palco rola, quando precisa.
- **Tablet em pé e celular:** o alto e a barra de baixo da plataforma continuam à vista no mapa e no jogo.
- **Mapa:** nunca rola para o lado. As ilhas se arrumam de novo na largura que existe, com o mesmo desenho e a mesma ordem.
- **Jogo:** a fala, o palco e o pé ficam sempre nesta ordem. O pé continua à vista enquanto o palco rola.
- **Desafio e simulado:** uma questão por vez. As bolinhas das questões ficam numa linha só, que rola até a de agora. As respostas ficam uma embaixo da outra no celular, com a largura toda.
- **Fim do jogo e do mapa:** os botões ficam um embaixo do outro no celular, com o próximo passo primeiro.

## Páginas

${tabela(['Página', 'Estreita', 'Celular'], [
  ['Início', 'Duas colunas', 'Uma coluna; na Faísca as portas viram linhas com figura'],
  ['Aprender', 'Duas colunas', 'Uma coluna'],
  ['Para fazer', 'Igual', 'O Ouvir fica na linha do botão'],
  ['Trilha', 'O mesmo caminho em S, menor', 'Igual; Caminho e Lista ocupam a largura, com o desenho maior na Faísca'],
  ['Curso', 'Uma coluna, a capa em cima', 'Igual, com o Ouvir em cada aula até o Explorador'],
  ['Mapa da biblioteca', 'Duas ilhas por linha', 'Uma ilha por linha; níveis num botão só'],
  ['Jogo, desafio e simulado', 'Uma coluna no palco', 'Igual, com o pé em duas colunas de botões'],
  ['Resposta do projeto', 'Igual', 'O Ouvir fica ao lado da frase, sem descer'],
  ['Meu personagem e Meu quarto', 'Lado a lado a partir de 900; com o tablet em pé, o palco em cima e o painel embaixo', 'O palco em cima e o painel embaixo'],
  ['Mural', 'Duas colunas', 'Uma coluna'],
  ['Recados e Clube', 'Igual', 'O Ouvir e o escudo descem para a linha de baixo'],
  ['Sala ao vivo', 'O painel fica ao lado', 'O painel sobe do pé'],
])}`
export const PALAVRAS_MD = `# As palavras da tela

${tabela(['Use sempre', 'No lugar de'], [
  ['Voltar para (nome do lugar)', 'Sair, Fechar, Voltar ao início'], ['Conferir', 'Verificar, Corrigir, Checar, Testar resposta'], ['Tentar de novo', 'Tentar novamente, Recarregar, Atualizar'],
  ['Testar de novo', 'Tentar de novo, quando é um projeto rodando'], ['Recomeçar', 'Reiniciar, Limpar tudo'], ['Dica', 'Pista, Ajuda do jogo'], ['Pronto!', 'Concluir, Finalizar, Terminar (nas ferramentas)'],
  ['Guardado e Guardando', 'Salvo, Salvando, Sincronizado'], ['Guardar', 'Salvar'], ['Agora não', 'Cancelar, Não, Depois'], ['Ver mais', 'Carregar mais, Mostrar mais'], ['Tirar daqui e Trazer de volta', 'Excluir, Deletar, Desfazer exclusão'],
  ['Trazer um arquivo e Baixar', 'Importar, Exportar'], ['Compartilhar (o botão do Estúdio) e Pôr no Mural (o passo seguinte)', 'Publicar, Colocar no Mural'], ['Minhas criações', 'Meu acervo, Meus projetos'], ['Meu personagem', 'Meu avatar'], ['Meu quarto', 'Meu ambiente 3D'],
  ['Meus certificados', 'Certificados'], ['Ranking e liga', 'Minha liga, Ranking dos Criadores'], ['Recados', 'Mensagens, Recados da equipe'], ['Área da família', 'Área dos pais'], ['Chamar um adulto', 'Chame seus pais, Peça ajuda'], ['Caminho e Lista', 'Trilha, Mapa, Visão em lista'],
  ['Parada, rodada', 'Atividade, fase, nível, etapa (nos mapas)'],
])}

## Como escrever

- Frases curtas, na ordem direta. Uma ideia por frase.
- O erro diz o que houve, que está tudo guardado e o que fazer: "O Mural não abriu agora. As suas criações continuam guardadas."
- Sem "Ops!", sem culpa, sem termo de computador.
- Fala com quem está usando: "você". Da família, fala "um adulto da sua família".
- Código da BNCC só na parte do adulto.`
export const ACABAMENTO_MD = `# Regras de acabamento

Toda tela passa por esta lista antes de ser mostrada.

1. Ícone de traço sem preenchimento por cima.
2. Bico do balão emendado: mesma cor, mesma linha, mesmo degrau.
3. Zappy animado. Nenhum desenho 3D antigo.
4. Dedé e Debinha nas cenas, no lugar de criança genérica, sempre com a idade da faixa. No Realizador, André e Débora.
5. A mesma voz do começo ao fim. Sem a voz do Zappy pronta, não há Ouvir.
6. Um desenho para cada significado.
7. Texto inteiro: sem corte, sem reticências no nome de parada, aula ou criação.
8. Alvo de 44 ou mais. A exceção é a peça pequena que vem em fileira, como a tinta da paleta e a parada do mapa no celular: 36 ou mais, com respiro em volta.
9. Contraste de 4,5 para 1 no texto e de 3 para 1 em ícone, contorno e título grande.
10. Nada escondido atrás de outra coisa: alça, opções e avisos não cobrem botão nem desenho.
11. A tela é usada inteira. Uma criação aberta vai de borda a borda.
12. O desenho mostrado combina com o nome escrito.
13. Nada pisca e nada muda de lugar enquanto abre.
14. A pessoa sempre tem para onde ir: toda tela tem Voltar ou Fechar.
15. A tela funciona no celular, no tablet e no computador, sem rolagem para o lado.`
export const LEVAR_MD = `# Como levar ao app

Nada muda no app antes de a proposta ser aprovada. Depois, esta é a ordem que dá resultado mais cedo e evita retrabalho.

1. **Régua.** Completar \`faixa-tokens.css\` com as medidas novas da tabela (ouvir, ícone, parada, Zappy, cantos, letras, larguras).
2. **Peças no código.** Criar a biblioteca de componentes descrita em "O design system no código", com a trava nos testes.
3. **Consertos que a criança percebe já.** Voltar nos 15 mapas de Matemática; etapa da trilha abrindo o mapa; menu à vista nos jogos; desafio final na tela de jogo, sem a piscada; ícone preenchido; bico do balão; endereço novo das imagens do Zappy.
4. **Moldura.** Menu, cabeçalho e barra do celular nas sete faixas. O Mural entra no menu da Faísca, onde hoje não aparece.
5. **Personagens com a idade da faixa.** Hoje o app tem só Dedé e Debinha crianças, nas sete faixas. As artes de \`public/ilustra\` ganham uma versão por idade, e uma função única escolhe a versão pela faixa do perfil. Vale para jogos, simulados, personagem e quarto, festas e capas.
6. **Bibliotecas.** A barra e o pé, primeiro nas telas React. As caixas isoladas recebem a régua ao abrir.
7. **Aprender, curso e aula.** O caminho em todas as faixas e a página única de curso.
8. **Criar e ferramentas.** A galeria única e a barra das ferramentas, da Faísca ao Visionário. No Realizador, o Pensa passa a abrir na tela original, como já acontece com Estúdio, Pinta e Molda.
9. **Meu espaço, Mural, Recados, ajuda e Oficinas.**
10. **Esperas, avisos, festas e janelas** que ainda sobrarem.
11. **Limpeza.** Apagar as peças trocadas e as telas que nenhuma página abre.

Cada passo passa pela lista de acabamento, pelo celular e pelo tablet, e tem o desempenho medido antes e depois na staging.

## O design system no código

Hoje a mesma função tem vários componentes: o botão, o Voltar, a janela e o cabeçalho existem em versões da Faísca, do Explorador, do Arquiteto e das ferramentas. É por isso que cada tela nova inventa mais uma. O código passa a ter a mesma organização deste design system.

- **Um lugar só.** As peças ficam em \`packages/ui/src/kids\`, uma por ficha e com o mesmo nome da ficha. Os aplicativos, a \`member-shell\` e as ferramentas (Estúdio, Pinta, Molda, Pensa) importam de lá.
- **Variações fechadas.** Cada peça aceita só as variações da ficha, escritas no tipo. O botão, por exemplo, aceita os papéis da tabela de botões e nenhum outro. Não existe variação "Explorador" ou "Construtor".
- **A faixa entra pela régua.** O tamanho vem das medidas \`--fx-*\` lidas do \`data-band\` da página. A peça não pergunta em que faixa está, a não ser no que a ficha diz que muda de forma, como estrelas ou barra no alto da trilha.
- **As caixas isoladas das bibliotecas** (HTML, CSS e JavaScript em \`public/\`) usam um arquivo de estilo gerado a partir das mesmas peças. Ninguém copia o estilo à mão.
- **Trocar e apagar.** A tela que passa a usar a peça nova apaga a antiga na mesma entrega. A entrega só termina quando a busca pelo componente antigo não encontra mais nada.
- **Uma página de amostra** mostra todas as peças nas sete faixas, e as fotos dela são comparadas a cada mudança.
- **Trava nos testes.** O CI reprova cor escrita à mão, medida fora da régua, botão, janela ou Voltar feitos na própria tela e arquivo novo com nome de faixa. As exceções que ainda existem ficam numa lista que só pode diminuir.
- **Regra escrita** no \`CLAUDE.md\` do projeto: antes de criar uma peça, usar a que existe. Se faltar alguma, ela nasce primeiro no design system, nas sete faixas, e só depois na tela.`
const nomeFaixa = (id) => FAIXAS.find((f) => f.id === id).nome
export const PERSONAGENS_MD = `# Dedé e Debinha crescem com a faixa

Quem usa a plataforma vê os dois com a própria idade. Uma criança nunca aparece para um adolescente, e um adolescente nunca aparece
para uma criança pequena. A evolução é a mesma das aulas animadas.

${tabela(['Faixa', 'Quem aparece', 'Ele veste', 'Ela veste', 'Como se mostram'], ELENCO.map((e) => [e.faixas.map(nomeFaixa).join(', '), e.quem, e.dede, e.debinha, e.jeito]))}

## O que nunca muda

- **Dedé e André:** o mesmo rosto, cabelo preto e óculos pretos. As cores dele são azul-marinho e vermelho.
- **Debinha e Débora:** o mesmo rosto, cabelo castanho ondulado com franja e óculos magenta. A cor dela é rosa.
- É por esses sinais que a pessoa reconhece os dois quando muda de faixa. A roupa, a altura, a expressão e o gesto mudam com a idade.
- Helena, Júlio e o Zappy são iguais nas sete faixas. A professora é sempre a Helena.

## Onde vale

- Em todo lugar em que os dois aparecem: rosto redondo, cenas, capas, jogos, simulados, festas, certificados, esperas e ajuda.
- A versão vem da faixa do perfil. A tela não escolhe uma idade por conta própria.
- Uma cena com os dois tem cinco versões. Enquanto uma delas não existir, a tela usa uma cena sem os dois, nunca a versão de outra idade.
- No Realizador, o texto também muda: escreve-se André e Débora.
- A voz tem a idade da faixa, como nos vídeos.
- Nos cursos para a família aparecem Debinha criança e Dedé com 11 anos.

## Quem são os colegas

- No Mural, no Clube, na turma, nas oficinas e no ranking aparece o personagem que cada pessoa montou, na idade da faixa dela.
- Dedé e Debinha são personagens da casa. Eles nunca fazem o papel de um colega.
- Nos exemplos, os colegas são pessoas diferentes entre si: pele, cabelo, roupa e óculos variam. O mesmo nome tem sempre o mesmo rosto.

## Os arquivos

O nome termina com a versão: \`rosto-dede\` é a criança, e \`rosto-dede-inventor\`, \`rosto-dede-arquiteto\`, \`rosto-dede-visionario\` e
\`rosto-dede-realizador\` são as outras. Vale o mesmo para \`rosto-debinha\`, para os corpos e para as cenas. A fonte é a direção de arte das
aulas animadas (\`docs/propostas/aulas-animadas-2026-12-21\`), com os desenhos em \`art/aulas/flat-2d/prototipos\`.`
