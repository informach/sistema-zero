# O padrão da plataforma Kids

Gerado por `node gen/ds.mjs`. A fonte é a pasta `gen/`: `faixas.mjs` (régua e cores), `pecas.mjs` (as peças), `fichas.mjs`
(uma ficha por componente) e `textos.mjs` (as regras). Não edite este arquivo à mão.

Um padrão só para toda a plataforma, com sete tamanhos. A peça, a cor, a palavra e o lugar de cada coisa são iguais nas sete faixas. A faixa muda o tamanho, a quantidade de coisas na tela e a quantidade de festa.

## As cinco regras

1. **Uma função, uma peça.** Voltar é sempre o mesmo Voltar: na trilha, no mapa da biblioteca, no jogo e na ferramenta.
2. **Uma escadinha.** Cada faixa é a anterior com poucos detalhes a mais. Nenhuma criança encontra outra plataforma no dia do aniversário.
3. **As três bibliotecas são iguais entre si, e os cursos também.** Mapa, abertura, jogo e fim são a mesma tela em Matemática, Educação financeira e Computação.
4. **O menu é um só.** Fundo marinho e quadrados coloridos nas sete faixas; mudam os itens e o tamanho. Ele fica à vista nas páginas, nos mapas, nos jogos e nas galerias. Na aula e com uma criação aberta ele começa recolhido, com a alça para voltar.
5. **Nada de texto sozinho na tela.** Espera, vazio, erro e fechado têm desenho, uma frase e um próximo passo.

## Cor

- A cor diz a função: `cor-amarelo` segue, `cor-verde` termina, `cor-azul` tenta de novo e marca o que está escolhido, branco é a outra escolha, `cor-noite` chama um adulto, `cor-vermelho` tira ou para.
- Só um botão amarelo por tela. Letra e desenho sobre amarelo são sempre `sz-ink`.
- Resposta que ainda não deu certo usa `quase-suave`. Vermelho nunca marca erro de quem está aprendendo.
- A cor também diz o lugar, sempre a mesma: Início azul, Aprender verde, Criar roxo, Meu espaço laranja, Mural e Comunidade rosa, Oficinas verde-água. Estúdio azul, Pinta roxo, Molda verde-água, Pensa laranja. Matemática azul, Educação financeira verde, Computação roxo.
- Nos mapas a cor da ilha fica no cenário e na plaquinha. Os botões continuam com a cor da função.
- O fundo é `sz-ground`. Cartão, janela, barra e botão branco são `sz-surface`, com linha `sz-line` e degrau `sz-card-step`.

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

## Do Guia de Perfis Pedagógicos ao desenho

O desenho une duas coisas: o que o Guia diz de cada idade e os conceitos de design e de experiência do usuário. O objetivo é melhorar a
experiência de quem está em cada faixa: encontrar, entender e retomar o que a plataforma oferece. Esta página diz como.

### O que pode mudar

- **O desenho pode melhorar em tudo:** cor, tamanho, relevo, ícone, figura, ordem na página, espaço, esperas, vazios e erros. Vale também dentro do Estúdio, do Pinta, do Molda e do Pensa.
- **Uma função só muda numa faixa com três coisas escritas:** o que o Guia diz daquela faixa, a razão de design e de experiência do usuário, e o que melhora para a pessoa. Função é ação, dado, página, meta, filtro, pergunta, festa ou aviso.
- **Faltou uma das três, fica como está no app.** Copiar uma parte de outra faixa só para ficar igual não é motivo.
- **Já decidido:** o Mural entra na Faísca.

### Vale para as sete faixas

- O próximo passo fica sempre à vista e no mesmo lugar. Ninguém precisa guardar a tarefa na cabeça.
- Ícone e palavra andam juntos. A cor ajuda, mas nunca é a única pista.
- O que já foi feito e o que falta aparecem separados.
- Erro é informação: o recado diz o que houve, o que está guardado e o que fazer. Nunca culpa.
- Desfazer e Voltar ficam perto e sempre iguais, para a pessoa experimentar sem medo.
- Crescer não tira apoio. Figura, exemplo e Apoios continuam nas faixas mais velhas, com um desenho mais discreto.
- Posição na liga e comparação com outras pessoas não são o destaque da página.

### O que cada faixa pede do desenho

| Faixa | O que o Guia diz | O que o desenho faz |
| --- | --- | --- |
| Faísca | Uma instrução por vez. Ainda não lê. O toque preciso é difícil. | Uma decisão por tela, figura antes da palavra, Ouvir com a palavra, botões muito grandes e longe um do outro, poucas opções. O resultado aparece onde a criança tocou. |
| Explorador | Está aprendendo a ler. Retoma uma sequência quando ela está visível. | Frase curta com ícone e Ouvir. Passos sempre à vista, marcados quando ficam prontos. Comandos sempre no mesmo lugar e poucos painéis abertos. |
| Construtor | Organiza um projeto pequeno com uma lista de partes. | Cada parte com nome. O que fazer, a tentativa e a conferência em blocos separados. Regras e valores à vista. |
| Inventor | Junta informações de partes diferentes e testa uma ideia por vez. Precisa de um jeito particular de pedir ajuda. | O principal grande, o detalhe menor. O que eu achava e o que aconteceu lado a lado. Tema juvenil, sem cara de criança pequena. Ajuda discreta. |
| Arquiteto | Compara soluções com critérios e cuida de etapas e pendências. | Mais informação por tela, sempre em grupos com título. Pendências e versões fáceis de achar. Critério escrito ao lado da escolha. |
| Visionário | Conduz um projeto por marcos, mas pode estar começando agora. | Resumo primeiro e detalhe ao abrir. Marcos bem marcados. Linguagem de jovem e entrada simples para iniciante. A identidade é a do Arquiteto. |
| Realizador | É adulto, com experiências muito diferentes. Pode não ter prática com computador. | Palavra por extenso ao lado do ícone, nada escondido só em desenho, retomada fácil depois de uma pausa. Tom de adulto, sem supor que a pessoa é mãe, pai ou professora. A identidade é a do Arquiteto. |

### Antes de dar uma página por pronta

1. A pessoa dessa idade sabe, em poucos segundos, o que fazer agora?
2. O que entrou ou saiu em relação ao app de hoje tem o motivo escrito, com o Guia daquela faixa?
3. Tirando a cor, ainda dá para entender?
4. Se ela errar ou parar no meio, vê como voltar e que nada se perdeu?
5. O tom combina com a idade, sem infantilizar os mais velhos nem exigir leitura dos menores?

Fonte: Guia de Perfis Pedagógicos do Sistema Zero, edição de 6 de dezembro de 2026, partes "O que observar na chegada", "O que não
exigir como ponto de partida", "Competências cognitivas" e "Condições para participar e aprender" de cada faixa.


## Dedé e Debinha crescem com a faixa

Quem usa a plataforma vê os dois com a própria idade. Uma criança nunca aparece para um adolescente, e um adolescente nunca aparece
para uma criança pequena. A evolução é a mesma das aulas animadas.

| Faixa | Quem aparece | Ele veste | Ela veste | Como se mostram |
| --- | --- | --- | --- | --- |
| Faísca, Explorador, Construtor | Dedé e Debinha crianças | Camiseta azul-marinho com estrela | Vestido rosa de gola clara e legging | Gestos grandes e boca aberta de alegria. Brincam junto. |
| Inventor | Dedé e Debinha com 11 anos | Camisa vermelha aberta sobre a camiseta | Jaqueta jeans e saia rosa | Mais altos, sem cara de adulto. Montam e testam junto. |
| Arquiteto | Dedé e Debinha com 13 anos | Moletom azul-marinho com capuz | Cardigã rosa e jeans | Sorriso menor e gesto contido. Planejam e comparam. |
| Visionário | Dedé e Debinha com 16 anos | Jaqueta verde-oliva | Blazer rosa e calça escura | Postura de quem apresenta um projeto. Nunca voltam à miniatura de criança. |
| Realizador | André e Débora, adultos | Camisa azul-marinho por dentro da calça preta, com cinto | Camisa rosa por dentro da calça azul-marinho, com cinto fino | Adultos em situação de adulto: trabalho, decisão, dúvida prática. Aparecem pouco. |

### O que nunca muda

- **Dedé e André:** o mesmo rosto, cabelo preto e óculos pretos. As cores dele são azul-marinho e vermelho.
- **Debinha e Débora:** o mesmo rosto, cabelo castanho ondulado com franja e óculos magenta. A cor dela é rosa.
- É por esses sinais que a pessoa reconhece os dois quando muda de faixa. A roupa, a altura, a expressão e o gesto mudam com a idade.
- Helena, Júlio e o Zappy são iguais nas sete faixas. A professora é sempre a Helena.

### Onde vale

- Em todo lugar em que os dois aparecem: rosto redondo, cenas, capas, jogos, simulados, festas, certificados, esperas e ajuda.
- A versão vem da faixa do perfil. A tela não escolhe uma idade por conta própria.
- Uma cena com os dois tem cinco versões. Enquanto uma delas não existir, a tela usa uma cena sem os dois, nunca a versão de outra idade.
- No Realizador, o texto também muda: escreve-se André e Débora.
- A voz tem a idade da faixa, como nos vídeos.
- Nos cursos para a família aparecem Debinha criança e Dedé com 11 anos.

### Quem são os colegas

- No Mural, no Clube, na turma, nas oficinas e no ranking aparece o personagem que cada pessoa montou, na idade da faixa dela.
- Dedé e Debinha são personagens da casa. Eles nunca fazem o papel de um colega.
- Nos exemplos, os colegas são pessoas diferentes entre si: pele, cabelo, roupa e óculos variam. O mesmo nome tem sempre o mesmo rosto.

### Os arquivos

O nome termina com a versão: `rosto-dede` é a criança, e `rosto-dede-inventor`, `rosto-dede-arquiteto`, `rosto-dede-visionario` e
`rosto-dede-realizador` são as outras. Vale o mesmo para `rosto-debinha`, para os corpos e para as cenas. A fonte é a direção de arte das
aulas animadas (`docs/propostas/aulas-animadas-2026-12-21`), com os desenhos em `art/aulas/flat-2d/prototipos`.

## O que muda em cada faixa

O desenho é um só, com poucos detalhes por faixa. As funções partem do que cada faixa tem hoje no app; esta lista mostra o que muda
entre elas. O porquê de cada escolha está em "Do Guia de Perfis Pedagógicos ao desenho".

### Faísca, 5 e 6 anos

É a base de todas.

- Tudo tem Ouvir com a palavra, e cada tela pede uma coisa por vez.
- Figuras fazem o papel das frases. Falar vem antes de escrever.
- Menu com cinco itens: Início, Aprender, Criar, Mural e Meu espaço.
- O Mural é para ver, jogar, tocar em "Gostei!" e mandar um recadinho escolhendo uma figura, sem texto escrito. Para mostrar um jogo, a criança chama um adulto.
- Zappy grande nos balões, nas esperas e nas festas de tela cheia.
- Galeria sem busca e sem arquivos. Meu espaço com três portas grandes.

### Explorador, 7 e 8 anos

- No Mural, o recadinho passa de figura para frase pronta.
- Entram os números: dias, moedas e o número de cada parada.
- A aula troca as estrelas pela barra dividida em partes.
- Nas ferramentas entram Refazer, mudar o nome e ver a caixa de 30 dias.
- A busca aparece quando há mais de 12 criações. Meu espaço tem seis portas.

### Construtor, 9 e 10 anos

- O Ouvir fica só com o desenho. Embaixo do título entra uma frase curta.
- O Mural passa a fazer parte da Comunidade, com Clube e Nossa turma. "Me ajuda" passa a se chamar "Como fazer".
- "Chamar um adulto" aparece só quando algo está fechado.
- O Zappy entra nas ferramentas para conversar e ajudar. O Pinta ganha as funções completas e o Molda, o nível intermediário.
- A aula mostra "Parte 2 de 5", e a resposta vem com explicação.
- Nas ferramentas entram Plano, Versões e Conferir; nas galerias, filtros e a vista em tabela.
- Nas bibliotecas entra o caderno. A abertura do jogo aparece só na primeira vez.

### Inventor, 11 e 12 anos

- Entram Oficinas no menu e Meu diário no Meu espaço.
- O Estúdio ganha a Ponte: os blocos com o código ao lado. Antes do Inventor ela não aparece.
- Nas ferramentas entram Registro e arquivos.
- A parada mostra as três rodadas, e a data mostra a hora.
- Dedé e Debinha passam a ter 11 anos.

### Arquiteto, 13 e 14 anos

- A tela fica mais densa e os números da semana (dias, XP e moedas) ficam no pé do menu.
- O Ouvir sai da tela e volta para quem liga "Botão para ouvir" em Apoios. "Chamar um adulto" não aparece mais.
- Esperas e festas passam da tela cheia para um cartão. As janelas ficam sem figura.
- O Estúdio ganha o Pro, com código escrito, para quem já terminou um curso naquela linguagem. O Molda passa ao nível profissional.
- Nas ferramentas entra Decisões. No mapa entra "Todas as paradas", com busca.
- O certificado ganha "Copiar link".
- Dedé e Debinha passam a ter 13 anos.

### Visionário, 15 a 17 anos

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- Entram Proposta e Entrega. As criações do Estúdio, do Pinta, do Molda e do Pensa aparecem em cartões grandes, três por linha. Cada lugar do mapa mostra uma barra de progresso.
- Dedé e Debinha passam a ter 16 anos.

### Realizador, 18 anos ou mais

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- O mapa tem busca e pendentes à vista.
- "Para o adulto" vira "Meu registro".
- No lugar de Dedé e Debinha aparecem os adultos André e Débora, no desenho e no texto.
- As quatro ferramentas (Estúdio, Pinta, Molda e Pensa) são as originais, com a galeria original, sem personalização de faixa. Toda função nova das ferramentas entra nelas também.

### A régua

Medidas em pixels. "Botões maiores", em Apoios, usa os tamanhos da faixa anterior; na Faísca, 84 e 96.

| Medida | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Botão, Voltar, Fechar e linha do menu | 68 | 58 | 52 | 50 | 44 | 44 | 44 |
| Botão principal da tela | 84 | 70 | 62 | 58 | 52 | 52 | 52 |
| Ouvir e abas | 56 | 50 | 46 | 44 | 44 | 44 | 44 |
| Quadrado colorido com ícone | 52 | 44 | 38 | 36 | 32 | 32 | 32 |
| Ícone dentro do botão | 28 | 26 | 24 | 22 | 20 | 20 | 20 |
| Parada do mapa e convite "Continuar" | 96 | 84 | 76 | 72 | 64 | 62 | 60 |
| Selo da etapa e baú, na trilha | 112 | 96 | 88 | 84 | 76 | 74 | 72 |
| Selo da etapa de agora | 144 | 112 | 104 | 98 | 90 | 88 | 86 |
| Distância de uma etapa à outra no caminho | 260 | 228 | 210 | 198 | 184 | 180 | 176 |
| Zappy ao lado do balão | 118 | 100 | 84 | 72 | 60 | 56 | 52 |
| Canto do botão (o botão grande soma 3) | 22 | 18 | 16 | 15 | 14 | 14 | 14 |
| Canto do cartão | 28 | 26 | 24 | 22 | 20 | 20 | 20 |
| Canto da janela | 36 | 32 | 28 | 26 | 22 | 22 | 22 |
| Altura do degrau | 5 | 5 | 4 | 4 | 4 | 4 | 4 |
| Espessura da linha | 2 | 2 | 2 | 2 | 1,5 | 1,5 | 1,5 |
| Espaço entre blocos da página | 30 | 28 | 26 | 24 | 22 | 21 | 20 |
| Margem da página no computador | 52 | 48 | 44 | 40 | 40 | 38 | 36 |
| Largura do menu | 276 | 268 | 260 | 252 | 240 | 236 | 232 |
| Largura da janela | 880 | 736 | 680 | 640 | 600 | 600 | 600 |
| Janela larga: duas colunas, comparar ou escolher | 1000 | 960 | 900 | 860 | 800 | 800 | 800 |
| Janela inteira: materiais e galerias | 1240 | 1240 | 1240 | 1240 | 1240 | 1240 | 1240 |
| Título da página | 56 | 48 | 44 | 42 | 38 | 36 | 34 |
| Título de parte da página | 36 | 32 | 28 | 26 | 24 | 23 | 22 |
| Nome no cartão | 24 | 22 | 21 | 20 | 19 | 19 | 18 |
| Texto | 20 | 19 | 18 | 17 | 16 | 16 | 16 |
| Texto de apoio | 18 | 17 | 16 | 15 | 15 | 15 | 15 |
| Letra do botão | 22 | 20 | 18 | 17 | 17 | 17 | 17 |
| Letra do botão principal | 28 | 24 | 21 | 19 | 18 | 18 | 18 |

## Como cada tela é montada

A ordem das peças é a mesma nas sete faixas.

### Página comum

Menu à esquerda. À direita, o cabeçalho (Voltar, título, Ouvir, números, Apoios) e os cartões. Uma ação principal.

### Entrada

Uma só para todas as faixas, porque vem antes de a plataforma saber quem entrou: quem vai criar hoje, código, número secreto e ajuda.

### Início

Continuar vem primeiro, com um botão amarelo. Depois, o dia de hoje e as últimas criações. Quando tudo está feito, o Início sugere criar.

### Aprender e trilha

Abas Caminho e Lista. O caminho é o que já existe da Faísca ao Inventor, com selos, bibliotecas e baús, e vale nas sete faixas. Tocar numa etapa abre uma janela com nome, frase e um botão.

### Curso

Voltar, lugar na trilha, um bloco com um botão, as aulas e o que se ganha no fim. A aula trancada diz o motivo. Todos os cursos usam esta página.

### Aula

O ambiente já é igual nas sete faixas: Fechar, barra das partes, conteúdo, faixa de resposta e pé com Próxima parte. Muda só a medida.

### Bibliotecas

Mapa, abertura, jogo e fim, com a mesma barra no alto e o mesmo pé. A etapa da trilha abre o mapa, nunca uma lista de textos. O desafio final é a última parada e usa a mesma tela de jogo, com o convite, as rodadas e a festa. O simulado de prova usa a mesma barra e mantém o menu.

### Criar e galerias

Cada galeria mostra, nesta ordem: continuar, começar algo novo, busca, criações e caixa de 30 dias. Da Faísca ao Visionário, todas as ferramentas usam a mesma galeria. No Realizador, cada ferramenta abre a sua galeria original.

### Ferramentas

O trabalho ocupa a tela toda. A barra é a mesma nas quatro. As ferramentas ficam à esquerda, as cores e opções à direita ou ao lado do trabalho, nunca por cima. Carinhas abre a mesma janela no Pinta e no Molda. No Realizador, as quatro ferramentas são as originais, com todas as funções.

### Jogar

Uma barra: Voltar, nome do jogo, Jogar de novo, Tela cheia e Controles.

### Meu espaço, Mural, Recados e ajuda

Meu espaço leva a personagem, quarto, criações, certificados e ranking. Personagem e quarto abrem com o menu recolhido. Mural, Clube, Recados, Oficinas e ajuda são páginas comuns, com os mesmos cartões, conversas e janelas.

### Arquipélago

É um mundo 3D: abre com o menu recolhido e a alça. A espera, o Voltar e os avisos são os da plataforma.

## As palavras da tela

| Use sempre | No lugar de |
| --- | --- |
| Voltar para (nome do lugar) | Sair, Fechar, Voltar ao início |
| Conferir | Verificar, Corrigir, Checar, Testar resposta |
| Tentar de novo | Tentar novamente, Recarregar, Atualizar |
| Testar de novo | Tentar de novo, quando é um projeto rodando |
| Recomeçar | Reiniciar, Limpar tudo |
| Dica | Pista, Ajuda do jogo |
| Pronto! | Concluir, Finalizar, Terminar (nas ferramentas) |
| Guardado e Guardando | Salvo, Salvando, Sincronizado |
| Guardar | Salvar |
| Agora não | Cancelar, Não, Depois |
| Ver mais | Carregar mais, Mostrar mais |
| Tirar daqui e Trazer de volta | Excluir, Deletar, Desfazer exclusão |
| Trazer um arquivo e Baixar | Importar, Exportar |
| Compartilhar (o botão do Estúdio) e Pôr no Mural (o passo seguinte) | Publicar, Colocar no Mural |
| Minhas criações | Meu acervo, Meus projetos |
| Meu personagem | Meu avatar |
| Meu quarto | Meu ambiente 3D |
| Meus certificados | Certificados |
| Ranking e liga | Minha liga, Ranking dos Criadores |
| Recados | Mensagens, Recados da equipe |
| Área da família | Área dos pais |
| Chamar um adulto | Chame seus pais, Peça ajuda |
| Caminho e Lista | Trilha, Mapa, Visão em lista |
| Parada, rodada | Atividade, fase, nível, etapa (nos mapas) |

### Como escrever

- Frases curtas, na ordem direta. Uma ideia por frase.
- O erro diz o que houve, que está tudo guardado e o que fazer: "O Mural não abriu agora. As suas criações continuam guardadas."
- Sem "Ops!", sem culpa, sem termo de computador.
- Fala com quem está usando: "você". Da família, fala "um adulto da sua família".
- Código da BNCC só na parte do adulto.

## Regras de acabamento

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
15. A tela funciona no celular, no tablet e no computador, sem rolagem para o lado.

## As páginas

### Entrada

Escolher quem vai usar, antes de a plataforma saber a faixa.

#### De cima para baixo

1. A marca
2. Antes de tudo, "Quem vai entrar?": a criança ou o adulto
3. A pergunta "Quem vai criar hoje?", com Ouvir
4. O rosto e o nome de cada pessoa
5. Entrar com o código e pedir ajuda

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | É a mesma tela nas sete faixas. |
| Explorador | Igual. |
| Construtor | Igual. |
| Inventor | Igual. |
| Arquiteto | Igual. |
| Visionário | Igual. |
| Realizador | Igual. |

#### Regras

- Fundo marinho, o mesmo do menu.
- O número secreto e o código usam o mesmo cartão branco.
- Quando não dá certo, o contorno fica laranja, nunca vermelho.

#### Outros estados desta página

- Quem vai entrar?
- O número secreto
- O número secreto não é esse
- Entrar com o código
- O código não serviu
- Ajuda para entrar
- Entrando
- O acesso acabou ou está acabando
- Muitas tentativas
- Os perfis não vieram
- Um jogo que não abriu

Eles estão desenhados no canvas de cada faixa.

### Início

Mostrar por onde continuar e o que já foi feito.

#### De cima para baixo

1. Alto: "Oi, nome!" ("Olá, nome!" do Construtor em diante), Ouvir, números e Apoios
2. Destaque com a aula de agora e um botão amarelo
3. O que a faixa precisa para se organizar: o dia, a semana ou o que ficou para retomar
4. Minhas criações, com "Ver todas"
5. Cursos novos e, do Construtor em diante, o Tema do mês
6. O aviso de que a família acompanha

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Sem números no alto e sem missões. Uma figura grande por parte. |
| Explorador | Entram dias seguidos, moedas, XP, missões e liga. As partes da aula aparecem com número e nome. |
| Construtor | Entram a frase embaixo da saudação, "Últimos lançamentos" e o Tema do mês. As partes viram uma lista, com o nome ao lado do número. |
| Inventor | Entram a hipótese em aberto e a meta do dia. O botão diz "Continuar o teste". |
| Arquiteto | O destaque passa para um cartão branco, com a próxima parte e o objetivo dela. Entram "Para retomar", "Sua trilha agora" e "Quer ir além?". O dia vira a semana. |
| Visionário | Sem missões, sem liga e sem semana. "Para retomar" e as criações ajudam a pessoa a escolher em que trabalhar. Entram "Outros trabalhos" e "Explorar outros percursos". |
| Realizador | Como no Visionário, sem o desafio e sem o aviso da família. |

#### Regras

- Só um botão amarelo na página: o de continuar.
- Se uma parte não vier, o recado fica no lugar dela e o resto funciona.
- A liga mostra só a posição da pessoa e um caminho para o ranking. A lista com os colegas fica na página do ranking.

#### Outros estados desta página

- Início, na primeira vez
- Início, com tudo feito
- Início, quando uma parte não veio
- Início, em dia de oficina

Eles estão desenhados no canvas de cada faixa.

### Aprender

Mostrar a trilha de agora e o que mais dá para aprender na faixa.

#### De cima para baixo

1. Alto: Aprender e Apoios
2. Como aprender, em três passos, do Arquiteto em diante
3. Destaque verde com a etapa de agora, o andamento, Continuar e “Ver o caminho”
4. Para fazer, só quando há pedido
5. Outras trilhas, com o selo, o nome, a frase e o andamento
6. O desafio da faixa seguinte
7. Para relembrar

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Bolinhas grandes, três blocos coloridos e o desafio com um botão. Sem número de etapas. |
| Explorador | Entram a frase de cada trilha, o número de etapas, a faixa do desafio e “Para relembrar” numa linha que abre. |
| Construtor | Entram os números no alto, a frase da faixa, um botão em cada trilha, o andamento do desafio e a lista de trilhas para relembrar. |
| Inventor | Igual à anterior. |
| Arquiteto | O destaque e as trilhas passam para cartões brancos, com barra e “A seguir”. Entra “Como aprender”, com três passos. Os números ficam só no menu. |
| Visionário | O visual do Arquiteto, com a frase, os passos e as trilhas do Visionário. |
| Realizador | O visual do Arquiteto, com os passos e as trilhas do Realizador. Sem desafio. |

#### Regras

- Um botão amarelo só: o de continuar a trilha.
- A ordem das partes é a mesma nas sete faixas.
- Parte sem conteúdo some. Não aparece vazia.
- A cor da trilha é a da matéria: Matemática azul, Educação financeira verde, Computação roxo.

#### Outros estados desta página

- Aprender, com pedidos para fazer
- Aprender, quando a faixa ainda não tem trilha

Eles estão desenhados no canvas de cada faixa.

### Trilha

Mostrar a ordem das etapas, o que já foi feito e por onde continuar.

#### De cima para baixo

1. Voltar e Apoios
2. Banner verde com o nome, a frase e o andamento
3. Caminho ou Lista
4. O nome da unidade
5. O caminho com os selos e o baú no fim
6. Nesta trilha você vai
7. “Quer ir além?”

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Selos grandes e andamento em estrelas. |
| Explorador | Selos um passo menores e andamento em barra. |
| Construtor | Entram os três passos de “Como aprender”. |
| Inventor | Igual à anterior. |
| Arquiteto | Ficam ao lado do caminho a próxima sugestão, o que você vai aprender, o XP da trilha e o convite para ir além. A Lista abre primeiro e mostra a frase de cada etapa. |
| Visionário | A mesma trilha, com o visual do Arquiteto. A Lista mostra também o andamento e o nível. Sem o XP da trilha. |
| Realizador | A mesma trilha, com o visual do Arquiteto e a Lista do Visionário. Não tem convite para ir além. |

#### Regras

- O caminho, os selos e o baú são os do app. Entre as faixas só muda o tamanho.
- Nenhuma etapa fica trancada por ordem: a próxima é uma sugestão.
- A escolha entre Caminho e Lista fica guardada. Se não der para guardar, a tela muda e um aviso curto conta.
- Curso e biblioteca abrem pela mesma janela, que diz o que é a etapa.

#### Outros estados desta página

- A trilha: Lista
- A trilha com as bibliotecas dentro
- A trilha terminada, com o baú pronto
- Uma trilha ainda sem etapas
- Tocar numa etapa: curso
- Tocar numa etapa: biblioteca
- Tocar num desafio
- Tocar numa etapa que já foi feita
- Tocar numa etapa que ainda não abre

Eles estão desenhados no canvas de cada faixa.

### Quer ir além?

Oferecer o que vem na faixa seguinte, sem obrigar.

#### De cima para baixo

1. Voltar, o título e a frase
2. Fala do Zappy
3. Os desafios, com capa, nome e um botão
4. Como funciona
5. Outros desafios, do Construtor em diante

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Três capas com o nome e um botão Começar. |
| Explorador | Diz de que faixa são os desafios. Entram a frase de cada um e “Como funciona”. |
| Construtor | No lugar da frase, quantas aulas ou atividades. Entram os desafios das outras matérias. |
| Inventor | Igual à anterior. |
| Arquiteto | Um desafio em destaque, com os temas e “Aceitar o desafio”. “Como funciona” vira um roteiro de quatro passos. |
| Visionário | Voltam os três cartões, com a frase e o andamento. |
| Realizador | Não existe: é a última faixa. |

#### Regras

- O botão amarelo fica no desafio que já começou.
- Não se cobra, não se compara e pode parar no meio.

#### Outros estados desta página

- Tocar num desafio

Eles estão desenhados no canvas de cada faixa.

### Curso

Mostrar o que o curso faz, em que aula a pessoa está e o que vem depois. É a mesma página para as quatro matérias.

#### De cima para baixo

1. Voltar para a trilha, o nome do curso e Apoios
2. Destaque com a frase do curso, a matéria, o andamento e um botão
3. “Como aprender”, do Arquiteto em diante
4. As aulas, por módulo, com o estado de cada uma
5. O que se ganha no fim, até o Inventor
6. Ao lado, “Você vai entregar” e “Materiais”, do Arquiteto em diante

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Aulas em cartões com a capa e três estrelas. |
| Explorador | Entram a posição na trilha, as partes da aula de agora, o estado escrito e o que se ganha no fim. |
| Construtor | As aulas viram uma lista, com os minutos. A aula fechada diz qual abre antes. |
| Inventor | Entra “Antes de começar”, com as trilhas para relembrar. |
| Arquiteto | O destaque passa para um cartão branco. Saem os prêmios. Entram “Como aprender”, Caminho e Lista, “Você vai entregar” e “Materiais”. |
| Visionário | O visual do Arquiteto, com os passos e os cursos do Visionário. |
| Realizador | O visual do Arquiteto, com os passos e os cursos do Realizador. |

#### Regras

- A cor da plaquinha é a da matéria. O destaque é sempre o verde de Aprender ou o cartão branco.
- Um botão amarelo só: Começar, Continuar ou Voltar para a trilha.
- Com mais de um módulo, só o de agora fica aberto. Os outros mostram quantas aulas já foram.
- Aula fechada diz o motivo, sem culpar.

#### Outros estados desta página

- As aulas em Caminho
- O curso, antes de começar
- O curso terminado
- Computação
- Educação financeira
- Matemática
- Falta pôr no Mural
- Esperando a confirmação do Mural
- Um curso ainda sem aulas
- Este curso não abre

Eles estão desenhados no canvas de cada faixa.

### Para fazer

Juntar num lugar só o que a escola pediu, o que a família sugeriu e o que ficou pela metade.

#### De cima para baixo

1. Voltar para Aprender e o título
2. Fala do Zappy
3. Da escola
4. Da família
5. O que você começou
6. “Você já fez”, no Explorador, ou “Cada coisa no seu lugar”, do Construtor em diante

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Só a capa, a origem e o nome, com Ouvir. |
| Explorador | Entram as partes com título, quem pediu, a data, o estado de cada pedido e “Você já fez”. |
| Construtor | Entram a frase embaixo do título e “Cada coisa no seu lugar”. Sai “Você já fez”. |
| Inventor | Igual à anterior. |
| Arquiteto | Cartões e capas um passo menores. |
| Visionário | Igual à anterior. |
| Realizador | Os pedidos são da turma. Não há sugestão da família. |

#### Regras

- O botão amarelo fica só no primeiro da lista.
- O que não abre em casa diz onde fazer e não tem botão.
- Parte sem pedido some.
- Se uma parte não vier, o recado fica no lugar dela e o resto continua.

#### Outros estados desta página

- Nada para fazer
- Uma parte dos pedidos não veio

Eles estão desenhados no canvas de cada faixa.

### Aula

Assistir, fazer e seguir, sem sair do lugar.

#### De cima para baixo

1. Alto: sair, partes da aula e ajuda
2. Coluna da esquerda: Assista e O Zappy fala
3. Linha no meio
4. Coluna da direita, um pouco maior: Faça você
5. Pé: Anterior, o que falta para seguir e Próxima parte
6. Alças nas bordas: menu à esquerda, lista de aulas à direita

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma coluna só, com o vídeo dentro da atividade. A barra do alto é inteira. |
| Explorador | Entram as duas colunas e as partes na barra. O que falta fica numa faixa com Ouvir. |
| Construtor | Entra o nome da aula no alto. O que falta vira uma linha no pé. |
| Inventor | Igual à anterior. |
| Arquiteto | Entram “Parte 1 de 5”, o XP da aula e “Como fazer” no alto. As moedas saem. “Preciso de ajuda” vai para o pé. Sai o Ouvir de cada bloco. |
| Visionário | Igual à anterior, sem o XP no alto. |
| Realizador | Igual à anterior. |

#### Regras

- O ambiente é o mesmo nas seis faixas. Só o tamanho e estes detalhes mudam.
- A resposta aparece sempre na faixa do pé: verde quando deu certo, amarela quando falta algo. Nunca vermelha.
- O que a pessoa montou continua no lugar depois do “Quase!”.
- Próxima parte só fica verde quando a parte está pronta, e o pé diz o que falta.
- No tablet e no celular, uma coluna embaixo da outra.

#### Outros estados desta página

- Falta ver o vídeo
- Fazendo
- Quase
- Isso
- Sem internet
- Guardando
- Aula em preparo

Eles estão desenhados no canvas de cada faixa.

### Pergunta

Ver o que a pessoa entendeu e explicar o porquê.

#### De cima para baixo

1. O alto da aula
2. A pergunta no balão do Zappy
3. As respostas
4. Responder ou Próxima pergunta
5. O pé da aula

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma pergunta falada, com figuras grandes. |
| Explorador | O palco parado, a previsão e três figuras com letra e palavra. O palco roda, e a criança compara na hora. |
| Construtor | Entram a abertura, três perguntas seguidas, respostas em lista e a figura ao lado. A correção vem no fim, com o porquê de cada uma. A meta é em acertos. |
| Inventor | A meta passa a ser em porcentagem. |
| Arquiteto | Sai o Ouvir do balão. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. |

#### Regras

- Resposta diferente é laranja, com o caminho de volta. Nunca vermelha.
- Toda correção traz a resposta certa e o porquê.
- Uma pergunta por vez na tela.
- Só uma resposta pode ser marcada.

#### Outros estados desta página

- Antes de começar
- Respondendo
- Quase lá
- Concluído
- Pausa entre tentativas

Eles estão desenhados no canvas de cada faixa.

### Criar na aula

Montar o projeto da aula com o vídeo ao lado.

#### De cima para baixo

1. O alto da aula
2. Coluna da esquerda: O Zappy fala e Assista
3. Coluna da direita: Crie, com o Estúdio da faixa
4. Objetivos do projeto e Verificar projeto
5. O pé da aula

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Poucos blocos com figura, um de cada vez. |
| Explorador | Gavetas direto na coluna, palco e Rodar à vista. |
| Construtor | O Estúdio com abas. Entram a previsão e, depois de verificar, a lista de conferência. |
| Inventor | O plano vira investigação, e o teste vai para o diário. |
| Arquiteto | O envio mostra os casos de teste. Sai o plano da coluna da esquerda. |
| Visionário | O Estúdio desta faixa, com o mesmo desenho de aula. |
| Realizador | O Estúdio original, sem personalização, na mesma moldura. |

#### Regras

- O Estúdio de dentro da aula é o mesmo de fora.
- Verificar projeto e Enviar são azuis nas sete faixas, como nos vídeos gravados.
- Depois de verificar, o que passou aparece antes do que falta, com uma pista.
- O selo de guardado fica sempre à vista.
- Expandir abre o Estúdio na tela toda sem sair da aula.

#### Outros estados desta página

- Montando
- Falta um objetivo
- Tudo passou
- Sem internet
- Guardando
- Duas versões
- Recomeçar
- Enviar

Eles estão desenhados no canvas de cada faixa.

### Fim da aula

Mostrar o que foi feito e por onde seguir.

#### De cima para baixo

1. Zappy e o título
2. O que ganhou
3. O aviso do Mural, só quando falta publicar
4. A pergunta do fim ou “O que você fez”
5. Pé: ver o que criou ou voltar, e seguir

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Três estrelas, uma frase e um botão. |
| Explorador | XP, moedas e previsão. “Conte o que você mudou”, com respostas de tocar, escrever, falar ou desenhar. |
| Construtor | Entram os casos testados e os dias seguidos. A resposta é escrita ou falada. |
| Inventor | “Investigação concluída!”, com testes e hipóteses. A resposta separa o que sabe, supõe e vai verificar. |
| Arquiteto | Vira cartão, com a liga e “O que você fez”. A pergunta do fim sai. |
| Visionário | No lugar da liga entram as moedas, o progresso do curso e “Ficar nesta aula”. |
| Realizador | Igual à anterior. |

#### Regras

- Um botão de seguir só, verde.
- Sem número que a faixa não use.
- Quem quiser parar vê que está guardado.

#### Outros estados desta página

- Terminou a aula
- Terminou e falta o Mural

Eles estão desenhados no canvas de cada faixa.

### Mapa da biblioteca

Mostrar o caminho de uma matéria e levar para a próxima parada.

#### De cima para baixo

1. Barra: Voltar, placa com o título do mapa e a matéria embaixo, estrelas, caderno ou diário, "Para o adulto" e Ouvir
2. Convite para a próxima parada, com o botão amarelo
3. Níveis, quando a pessoa tem mais de um
4. "Todas as paradas", em Matemática e Educação financeira
5. O caminho: ilhas com o lugar desenhado, a placa com o nome e as paradas numeradas
6. O Zappy ao lado da parada de agora
7. O simulado ou a revisão final, na última ilha

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Três ou quatro ilhas, sem placa na ilha, e até 17 paradas. |
| Explorador | Mais lugares e paradas, com número. A placa da ilha tem o nome e "2 de 4". Entra "Todas as paradas", com busca e filtros. |
| Construtor | Educação financeira se divide em duas partes e ganha o caderno de palavras no Intermediário. |
| Inventor | O convite diz a rodada em que a pessoa parou, e o diário entra na barra. Em Computação a parada mostra o nome das três rodadas. |
| Arquiteto | O mesmo mapa, com paradas e letra menores. |
| Visionário | Entra a barra de progresso em cada lugar. Educação financeira tem "Meu projeto". |
| Realizador | A busca e "Pendentes" ficam no mapa, o convite diz para que serve a parada, "Como usar" explica o mapa e "Para o adulto" vira "Meu registro". Educação financeira tem ainda "Por objetivo" e "Revisão". |

#### Regras

- As três matérias usam a mesma tela. Mudam os lugares desenhados e o tom da água.
- Toda parada pode ser aberta. O caminho é uma sugestão de ordem, e nenhum nível fica trancado.
- O trecho já feito do caminho é amarelo; o que falta é branco.
- A cor da ilha vale para a placa e para as paradas dela. Nenhuma ilha é vermelha.
- Quando as estrelas não vêm, elas somem. Nunca aparecem zeradas.
- No celular fica aberto só o lugar de agora.
- Mapa com até dez paradas não tem lista nem busca.

#### Outros estados desta página

- Mapa de Matemática, Avançado, começando
- Mapa, na hora do simulado final
- Mapa completo
- Fim do mapa
- Abrindo o mapa
- O mapa está demorando
- O mapa não abriu
- Mapa, quando as estrelas não vieram

Eles estão desenhados no canvas de cada faixa.

### Biblioteca sem mapa

Escolher uma atividade de uma biblioteca que não tem mapa, como a de simulados.

#### De cima para baixo

1. Voltar para a trilha, título e Ouvir
2. Um cartão por atividade, com desenho, nome e "Ver a atividade"

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Mostra as brincadeiras em cartões, com a figura de cada uma. |
| Explorador | O cartão tem ícone, nome e Ouvir. |
| Construtor | Entra uma frase embaixo do título. |
| Inventor | Igual à anterior. |
| Arquiteto | Igual à anterior. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. |

#### Regras

- Cartões da mesma altura.
- Botões brancos: a pessoa escolhe.
- Não existe página com a lista de todas as bibliotecas. Elas abrem pela trilha.

#### Outros estados desta página

- Diagnósticos e simulados
- Biblioteca ainda vazia
- Biblioteca que não veio

Eles estão desenhados no canvas de cada faixa.

### Abertura do jogo

Mostrar como se joga e quantas rodadas tem, com um botão só para começar.

#### De cima para baixo

1. Barra com Voltar, nome do jogo e estrelas
2. Balão do Zappy com o convite
3. Lista das três rodadas
4. O jogo em miniatura, com a mão mostrando o primeiro toque
5. Botão amarelo Vamos!

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O balão, o jogo em miniatura e o botão. |
| Explorador | Entra a lista das três rodadas. A abertura também serve para continuar e para jogar de novo. |
| Construtor | Aparece só na primeira vez. Depois, o jogo abre na rodada em que parou. |
| Inventor | Igual à anterior. |
| Arquiteto | Igual à anterior, com os tamanhos da faixa. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. A frase é para uma pessoa adulta. |

#### Regras

- É a mesma tela nas três matérias. Mudam a cor da plaquinha e o cenário.
- Um botão amarelo só.
- A miniatura mostra o jogo de verdade, e não um desenho qualquer.
- O exemplo continua à mão durante o jogo.

#### Outros estados desta página

- Primeira vez
- Continuar
- Jogar de novo
- Uma página abrindo
- Não abriu

Eles estão desenhados no canvas de cada faixa.

### Jogo da biblioteca

Resolver uma rodada mexendo no palco e conferir a resposta.

#### De cima para baixo

1. Barra com Voltar, nome do jogo, rodada, exemplo e adulto
2. Balão do Zappy com a instrução e o Ouvir
3. Palco com a cena à esquerda e a resposta à direita
4. Pé com Dica, Recomeçar, Desfazer e caderno ou diário à esquerda
5. Uma ação só à direita: Conferir ou Testar

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Instrução curta, Dica e Conferir. |
| Explorador | Entram “Ver como”, o Recomeçar com nome e a segunda linha da plaquinha. Em Educação financeira, também a Descoberta. |
| Construtor | Entram Desfazer e tocar na estrela para ir à rodada. Em Educação financeira, do Intermediário em diante, a Descoberta vira caderno de palavras. |
| Inventor | O diário de testes entra nas três matérias. Entra escrever a resposta. |
| Arquiteto | Entra guardar um teste para comparar. |
| Visionário | Igual à anterior, com casos mais difíceis. |
| Realizador | “Para o adulto” vira “Meu registro”. Em Matemática, entra a Calculadora. |

#### Regras

- A instrução fica sempre no balão, no mesmo lugar.
- O pé tem sempre a mesma ordem. O botão da ação nunca fica desligado: tocado antes da hora, ele diz o que falta.
- A pergunta não sai do balão. A dica, o certo e o quase entram embaixo dela, no mesmo balão. Nada cobre o palco.
- A cena ocupa a maior parte da tela, em flat 2D.
- O menu continua à vista.
- No tablet e no celular, o exemplo desce para o pé.

#### Outros estados desta página

- Jogando
- Dica aberta
- Exemplo aberto
- Conferindo
- Certo
- Quase
- Recomeçado
- Sem internet
- Não guardou
- Aberto em outra tela
- Versão nova

Eles estão desenhados no canvas de cada faixa.

### Fim do jogo

Comemorar as três rodadas e levar para a próxima parada.

#### De cima para baixo

1. Cena da festa com Dedé, Debinha e Zappy
2. Três estrelas e a frase “Você fez o jogo todo!”
3. Carta com a pergunta final, nos jogos que têm uma
4. Pé com Voltar ao mapa e Jogar de novo
5. Botão amarelo Próxima parada

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | A festa e as três estrelas. |
| Explorador | A mesma festa, com a próxima parada em amarelo. |
| Construtor | Entra uma frase com o que foi aprendido. Em Computação, entra o Desafio para explicar. |
| Inventor | A festa divide o lugar com a pergunta final do jogo. |
| Arquiteto | Igual à anterior. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. Dedé e Debinha são adultos na cena. |

#### Regras

- A festa é a mesma nas três matérias.
- Um amarelo só: a próxima parada.
- Jogar de novo volta à primeira rodada.

#### Outros estados desta página

- Fim da primeira vez
- Fim ao jogar de novo

Eles estão desenhados no canvas de cada faixa.

### Desafio final e simulado

Mostrar o que já sabe numa prova, uma questão de cada vez, na mesma moldura dos jogos.

#### De cima para baixo

1. Barra com Voltar, nome da prova, questão e trecho
2. Balão do Zappy com a pergunta e o Ouvir
3. Palco com a figura à esquerda e as respostas à direita
4. Plano da prova ao lado, do Construtor em diante
5. Pé com as marcas à esquerda, Pular e Próxima à direita

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Seis perguntas em modo treino, com Conferir em cada uma. |
| Explorador | Quinze questões em três trechos. Ninguém diz se acertou até entregar. |
| Construtor | Entram o plano da prova, a bandeira de revisar, e o rabisco na figura. |
| Inventor | Entram “Conferi” e “Vou verificar”, o tempo de escolha e as questões com itens. |
| Arquiteto | Entram o plano na abertura, riscar alternativas, dizer como conferiu e a segunda volta. |
| Visionário | Entram a estimativa, a folha de consulta, o motivo de pular e quanto fazer hoje. |
| Realizador | Entram a calculadora e o Ler em partes. O tempo não entra no resultado, e a pessoa decide quem vê. |

#### Regras

- A pergunta fica sempre no balão, no mesmo lugar da instrução dos jogos.
- Sem Dica e sem Conferir: a correção vem depois de entregar.
- O tempo só aparece se a pessoa pedir.
- Sair guarda tudo. A volta é na mesma questão.
- A abertura, a pausa e o resultado usam a mesma barra, para nada piscar.

#### Outros estados desta página

- Uma página abrindo
- Respondida
- Para rever
- Pulada
- Pausa
- Faltam questões
- Entregue
- Não entregou
- Não guardou
- Não abriu
- Aberto em outra tela

Eles estão desenhados no canvas de cada faixa.

### Criar

Escolher uma ferramenta ou voltar para uma criação.

#### De cima para baixo

1. Alto: “Criar”, a frase da faixa e o botão de criação nova
2. Continuar: a última criação, com o botão amarelo
3. Do Arquiteto em diante, a orientação dita pelo Zappy
4. As quatro ferramentas, cada uma na sua cor
5. Minhas criações
6. O que vem na próxima faixa, no Construtor e no Inventor

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O Zappy fala as escolhas. Cada ferramenta é um bloco de cor com o verbo. Sem datas. |
| Explorador | Entram a data, a arte em cada bloco e “Ver todas”. |
| Construtor | As ferramentas ganham o nome, o nível e uma frase. Minhas criações vira lista, com filtro e situação: Editável, Publicado e Imagem. Entra o aviso da próxima faixa. |
| Inventor | A lista ganha o tamanho e a hora. O Zappy conta da Ponte. |
| Arquiteto | O “Continuar” vira cartão branco. Entram a orientação e a grade com filtro, com as dúvidas abertas do Pensa. |
| Visionário | As criações vêm num cartão por ferramenta, com “Abrir galeria” e os planos do Pensa. |
| Realizador | Igual ao Visionário. |

#### Regras

- Um só botão amarelo: Continuar. Na primeira vez, o amarelo é o de criação nova; no Explorador, as quatro escolhas valem igual.
- A ferramenta que não abre fica no lugar dela, com o motivo e o caminho.
- A cor é sempre a da ferramenta: Estúdio azul, Pinta roxo, Molda verde-azulado e Pensa laranja.
- Do Construtor em diante o nome é o mesmo do menu.

#### Outros estados desta página

- Criar, na primeira vez
- Criar, com ferramentas que não abrem
- Minhas criações, quando uma parte não veio
- Criar no tablet
- Criar no celular

Eles estão desenhados no canvas de cada faixa.

### Galeria da ferramenta

Guardar e achar o que foi feito em uma ferramenta. É a mesma página no Estúdio, no Pinta, no Molda e no Pensa.

#### De cima para baixo

1. Alto: Voltar para Criar, a plaquinha na cor da ferramenta, Ouvir, Guardado e Apoios
2. Começar algo novo: na página até o Inventor; no alto, em amarelo, do Arquiteto em diante
3. Procurar, com filtros e ordem, onde a ferramenta tem
4. As criações
5. O que está guardado na conta, com os arquivos
6. Tirei daqui: a caixa de 30 dias

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O Zappy fala, vem o Continuar, dois começos e “Todos os meus desenhos”. Ouvir e o tipo em cada cartão. Sem busca e sem data. |
| Explorador | Entram a data no Continuar, a ordem e a caixa de 30 dias. A busca aparece com 13 criações ou mais. |
| Construtor | As criações vêm em tabela. Entram o nível da faixa, a busca sempre à vista, os filtros e baixar. |
| Inventor | Entram trazer foto, arquivo e mapa no Pinta, e trazer arquivo no Molda. |
| Arquiteto | As criações vêm em cartões. O começo vai para o alto, em amarelo. O Pensa mostra as dúvidas abertas. |
| Visionário | Vira portfólio: três cartões por linha, com as versões no Estúdio e no Pensa. |
| Realizador | São as galerias originais, com todas as funções delas. O primeiro cartão é o de começar. O Pensa tem a ordem e as versões. |

#### Regras

- De uma ferramenta para a outra mudam a cor, o nome, os filtros e as ações que ela tem.
- No Estúdio as opções ficam no “⋯”. No Pinta e no Molda, do Construtor em diante, as três ações ficam à vista, com a palavra.
- Tirar não pergunta: o aviso traz de volta na hora, e a caixa guarda por 30 dias.
- Quando a galeria não vem, a tela diz que está tudo guardado e oferece “Tentar de novo”.
- No tablet e no celular a tabela vira cartões.

#### Outros estados desta página

- Meus desenhos, na primeira vez
- Procurar na galeria
- Escolher os desenhos para baixar
- As opções de um jogo
- Tirar uma criação
- Tirei daqui
- A galeria que não veio
- A galeria no tablet
- A galeria no celular

Eles estão desenhados no canvas de cada faixa.

### Criar novo

Escolher o que vai ser criado, em poucos passos, e abrir a ferramenta.

#### De cima para baixo

1. A pergunta, no alto da janela
2. Em que passo a pessoa está
3. As escolhas em cartões, com a primeira já marcada
4. O botão amarelo e, depois, Voltar

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma pergunta só, com duas figuras, e “Começar”. |
| Explorador | Primeiro o que desenhar, depois o jeito, o tamanho e o nome, um por janela. |
| Construtor | O jeito vem primeiro e o passo aparece no alto. No Estúdio, o nome e o ponto de partida ficam na mesma janela. |
| Inventor | Igual ao Construtor. |
| Arquiteto | As figuras dão lugar aos quadrados coloridos. No Estúdio entram a linguagem e o jeito de criar, com os passos no alto. |
| Visionário | Igual ao Arquiteto, sem os passos no alto da janela do Estúdio. |
| Realizador | São os passos originais de cada ferramenta, com o mesmo visual. |

#### Regras

- Uma pergunta por janela no Pinta e no Molda.
- Sempre há uma escolha marcada: dá para seguir sem pensar.
- Cada escolha tem uma figura ou um quadrado colorido, e uma frase curta.
- Se não der para criar, a tela diz o que fazer e oferece “Tentar de novo”.

#### Outros estados desta página

- Como você quer desenhar?
- O tamanho do desenho
- O nome da criação
- Quando não dá para criar
- Criar novo no celular

Eles estão desenhados no canvas de cada faixa.

### Pinta aberto

Desenhar em tela toda, com os instrumentos da faixa sempre no mesmo lugar.

#### De cima para baixo

1. Barra: Voltar, miniatura, nome, Guardado, Carinhas, painéis da faixa, Apoios, ajuda, Desfazer, Refazer e Pronto!
2. À esquerda, os instrumentos
3. No meio, a folha. As opções do instrumento ficam ao lado dela
4. À direita, cores, partes ou camadas, e a dica do Zappy
5. Embaixo, os quadros do personagem
6. O menu fica recolhido na alça

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Poucos instrumentos, figuras grandes e um passo por vez. |
| Explorador | Seis instrumentos, 12 cores, até 4 partes e 4 quadros. Barra com “Me ajuda”. |
| Construtor | Entram Pegar cor, seis camadas, cores do projeto, Plano, Versões e Conferir. |
| Inventor | Entram as tarefas Desenhar, Animar e Conferir no jogo, as letras do teclado, Registro e Arquivo. |
| Arquiteto | Entram Pontos, Caneta, Texto, Degradê e Misturar, cores com nome, Comparar, Estados e Decisões. |
| Visionário | Instrumentos em grupos, Protótipo e Arte final, Testar com pessoas, Proposta e Entrega. |
| Realizador | É a ferramenta original, já com as Carinhas: os mesmos instrumentos e painéis, com o desenho da plataforma. |

#### Regras

- O Pinta ocupa a tela toda, como o Estúdio e o Molda.
- Nenhuma opção fica por cima do desenho.
- O painel aberto pela barra fica no lugar da coluna da direita.
- Carinhas tem o rosto e o nome escrito. Só aparece em personagem.

#### Outros estados desta página

- Pinta, com formas
- Pinta, mexendo no desenho
- Pinta, com o personagem mexendo
- Pinta, de quadradinhos
- Pinta, com um cenário
- Pinta, montando um mapa
- Pinta no tablet deitado
- Pinta no celular

Eles estão desenhados no canvas de cada faixa.

### Molda aberto

Montar em 3D em tela toda, com as peças sempre no mesmo lugar.

#### De cima para baixo

1. Barra: Voltar, miniatura, nome, Guardado, Carinhas, painéis da faixa, Apoios, ajuda, Desfazer, Refazer e Pronto!
2. À esquerda, as peças
3. No alto, mexer ou olhar, ou as tarefas da faixa
4. No meio, a mesa
5. À direita, a peça escolhida e o que dá para mudar nela
6. O menu fica recolhido na alça

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Cinco peças grandes e um gesto por vez. |
| Explorador | Sete peças. Mover, Tamanho e Girar, um de cada vez, e Ver de 3 jeitos. |
| Construtor | Entram nomes, grupos, mapa das casas, Boneco, Medir, Plano, Versões e Conferir. |
| Inventor | Entram Pintar, Animar, Conferir no jogo, quatro vistas, Registro e Arquivo. |
| Arquiteto | Entram Prever, Relações, o referencial, Decisões e as ferramentas Pivô, Puxar, Malha e Unir. |
| Visionário | Entram metros, Cotas, Corte, Escala, Vistas e projeções, Testar, Proposta e Entrega. |
| Realizador | É a ferramenta original: Modelar, Pintar e Animar, com os mesmos instrumentos e painéis de hoje. |

#### Regras

- Nenhum botão fica por cima do modelo. No Realizador, os de aproximar e afastar ficam no canto da mesa.
- O painel aberto pela barra fica no lugar da coluna da direita.
- No Arquiteto e no Visionário, as partes da coluna abrem e fecham, com o título sempre à vista.
- A vista muda só de onde se olha. O modelo não muda.
- Carinhas tem o rosto e o nome escrito.

#### Outros estados desta página

- Molda, tamanho, giro e previsão
- Molda, olhar de outros lados
- Molda, com personagem e Carinha
- Molda no tablet deitado
- Molda, aparelho sem 3D

Eles estão desenhados no canvas de cada faixa.

### Pensa aberto

Juntar ideias, ligar uma à outra e retomar depois.

#### De cima para baixo

1. Barra: Voltar aos quadros, nome, Guardado, painéis, Apoios, ajuda, Desfazer, Refazer, Mais opções e Pronto!
2. À esquerda, Ideia, Desenhar e Imagem
3. No meio, o quadro
4. À direita, a ideia escolhida
5. Embaixo, a dica do Zappy
6. O menu fica recolhido na alça

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma história em três figuras, com voz. |
| Explorador | Começo, Acontece e Final já ligados. A ideia aberta tem texto, quatro ações e as setas de levar. Sem Zappy de ideias. |
| Construtor | Entram Grupo, Ver lista, Encontrar e Versões à vista, o tipo de cada registro e o Zappy de ideias. |
| Inventor | Partes que dependem de outras, dúvida e hipótese. |
| Arquiteto | Começa vazio. A legenda dos tipos, critérios, fontes e “Dúvida resolvida”. |
| Visionário | Começa vazio. Proposta, referências e marcos. |
| Realizador | O mesmo quadro, com a dica “Comece com uma ideia”. |

#### Regras

- O tipo do cartão tem desenho e palavra. A cor sozinha não conta nada.
- A linha entre duas ideias pode levar palavras.
- A sugestão do Zappy fica separada até a pessoa guardar.
- A ideia aberta fica ao lado do quadro, nunca por cima dele.

#### Outros estados desta página

- Pensa, uma ideia aberta
- Pensa, ligar duas ideias
- Pensa, uma ideia do Zappy
- Pensa, versões
- Pensa no tablet deitado
- Pensa no celular

Eles estão desenhados no canvas de cada faixa.

### Estúdio aberto

Montar o jogo e ver o que cada mudança faz, na mesma tela.

#### De cima para baixo

1. Barra: Voltar, miniatura, nome, Guardado, Rodar e Parar, Blocos e Ponte (do Inventor em diante), Versões, Zappy, Apoios, Desfazer, Refazer, Mais opções e Compartilhar
2. À esquerda, as gavetas de blocos
3. No meio, os blocos
4. À direita, o jogo
5. Embaixo, a gaveta com Mensagens, Problemas e Valores, a partir do Construtor
6. O menu fica recolhido na alça

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma cena, poucas fichas e um passo por vez. |
| Explorador | Seis gavetas coloridas e blocos com figura e palavra, como hoje. Rodar (verde), Parar (vermelho) e Começo ficam em cima do jogo. Sem Ponte e sem Zappy. |
| Construtor | Rodar (azul) e Parar passam para a barra. Entram o Zappy, a Lista de conferência em cima do jogo e a gaveta de baixo, com Valores do jogo. |
| Inventor | Entram a Ponte, as Partes do projeto em cima do jogo e, em Programação, Fichas e coleções. |
| Arquiteto | Valores do jogo vira Investigar. Entram o Estúdio Pro, o Python e a janela Trazer materiais. Saem as Versões, a Lista de conferência e as Partes. |
| Visionário | As mesmas partes do Arquiteto, como no app de hoje. |
| Realizador | É a ferramenta original: as mesmas partes, com o desenho da plataforma. |

#### Regras

- O miolo do Estúdio da Faísca e do Explorador está fechado: os vídeos das aulas gravam essa tela. Cor, figura, nome e lugar das gavetas, dos blocos e dos botões do jogo não mudam.
- O erro marca o bloco e aparece por escrito.
- O jogo fica ao lado dos blocos, nunca por cima.
- A Ponte vem da faixa: do Inventor em diante. O Python pede um curso de Python concluído. O Estúdio Pro pede a faixa (do Arquiteto em diante) e um curso concluído na linguagem.
- Mais opções abre ao lado, em grupos, com desenho e palavra.

#### Outros estados desta página

- Estúdio, jogando
- Estúdio, quando o jogo para
- Estúdio, com o Zappy aberto
- Estúdio, com a missão aberta
- Estúdio, conferindo o jogo
- Estúdio, Mais opções
- Estúdio no tablet deitado
- Estúdio no celular

Eles estão desenhados no canvas de cada faixa.

### Meu espaço

Mostrar quem é a pessoa, o que ela já fez e as portas para o que é dela.

#### De cima para baixo

1. Alto: título, Ouvir, Apoios e, no Explorador, os números
2. Destaque com personagem, nome, faixa, liga e quarto
3. Meu percurso, com quatro números
4. Seis portas, com uma frase em cada
5. Acabou de ganhar, com "Ver todas"
6. Meu diário

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Destaque laranja com rosto e estrelas. Adesivos, conquistas, faixas, duas portas, a viagem e Do meu jeito na mesma página. |
| Explorador | Seis portas, com uma frase em cada. Entram a liga, o XP, as moedas e os dias seguidos. Conquistas, dias e Do meu jeito ganham página própria. O aviso de que a família vê fica no fim. |
| Construtor | Entra Meu percurso, e os números saem do alto. Conquistas, dias e Do meu jeito, que hoje ficam no meio do perfil, viram portas. |
| Inventor | Entra Meu diário. |
| Arquiteto | O destaque passa para um cartão branco, e a página fica mais densa. Meu diário continua. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- Um botão amarelo só: Mudar meu personagem.
- As portas são as mesmas seis, na mesma ordem, em todas as faixas a partir do Explorador.
- A posição na liga aparece na porta, nunca no destaque.
- No primeiro dia, o botão amarelo passa para o convite da primeira aula.

#### Outros estados desta página

- Meu espaço, no primeiro dia

Eles estão desenhados no canvas de cada faixa.

### Meu personagem

Mudar o rosto, o cabelo e a roupa, e ver o resultado na hora.

#### De cima para baixo

1. Barra: voltar, título, Guardado, moedas, Desfazer e Pronto!
2. O personagem, grande, à esquerda
3. As partes do corpo
4. Os tipos e as peças da parte escolhida
5. Me surpreenda e Tirar foto

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Quatro partes por vez e cores grandes. O resto fica em "Mais partes". |
| Explorador | Cinco partes. Entram o preço em cada peça, os tipos de roupa e o botão "Quais roupas". |
| Construtor | O nome da peça fica à vista, o filtro "Peças de" fica aberto e aparecem oito peças por vez. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Painel mais estreito. As janelas do Zappy ficam sem figura. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- Abre com o menu recolhido.
- Experimentar é de graça: a moeda só sai depois de "Quero!".
- Guarda sozinho. Se não guardar, avisa antes de sair.
- Quando uma peça tira outra, o aviso conta e deixa desfazer.

#### Outros estados desta página

- Quais peças aparecem
- Experimentar uma peça
- Trocar moedas por uma peça
- Faltam moedas
- Tirar uma foto
- Guardando a troca
- O personagem não guardou
- O personagem está abrindo
- O personagem não abriu

Eles estão desenhados no canvas de cada faixa.

### Meu quarto

Arrumar o quarto com as peças que a pessoa tem.

#### De cima para baixo

1. Barra: voltar, título, Guardado, moedas, Desfazer e Pronto!
2. O quarto, grande, à esquerda, com os botões dele embaixo
3. Decorar, Construir e No quarto
4. A busca, as famílias de peças e os filtros
5. As peças, com o preço

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Quatro famílias de peças e "Ver mais". Para mexer: mudar de lugar, girar, mudar a cor e tirar. |
| Explorador | Oito famílias à vista, com Construir e No quarto no alto. Entram a busca, os filtros, as setas, o preço em cada peça, Tirar foto e Guardar tudo na caixa. |
| Construtor | Seis peças por vez. Entram Refazer, as paredes, a grade, chegar perto, o tecido e copiar cores. Construir passa de quatro partes para seis. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Painel mais estreito, e o quarto ganha espaço. |
| Visionário | Igual ao Arquiteto. O nome é "Meu quarto", como nas outras faixas. |
| Realizador | Igual ao Visionário. |

#### Regras

- Abre com o menu recolhido.
- Todo movimento tem um botão além de arrastar.
- O que sai do quarto continua sendo da pessoa.
- Se o quarto mudou em outro lugar, as duas versões aparecem e a pessoa escolhe.

#### Outros estados desta página

- A primeira vez no quarto
- Mexer numa peça do quarto
- Mexer numa peça da parede
- Uma peça em cima da outra
- Construir o quarto
- O que está no quarto
- Guardar tudo na caixa
- A foto do quarto
- Trocar moedas por uma peça do quarto
- Faltam moedas para o quarto
- O quarto mudou em outro lugar
- O quarto não guardou
- O quarto não abriu

Eles estão desenhados no canvas de cada faixa.

### Meus certificados

Guardar, mostrar e baixar o certificado de cada curso.

#### De cima para baixo

1. Alto: voltar e título
2. Um cartão por certificado, com moldura amarela, capa, curso e data
3. Mostrar e Baixar
4. O próximo certificado, com quantas aulas faltam

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Só "Mostrar". Para o papel, chama um adulto. |
| Explorador | Entram a capa, a data, Baixar e o próximo certificado. |
| Construtor | Entram a frase embaixo do título e o número do certificado. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Entra "Copiar link" no certificado aberto. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- O botão amarelo é o de continuar o curso.
- Mostrar abre o certificado na tela, sem baixar arquivo.
- Copiar link é escolha da pessoa: nada é publicado sozinho.

#### Outros estados desta página

- O primeiro certificado
- O certificado aberto
- Nenhum certificado ainda
- Um certificado em conferência
- Os certificados não vieram

Eles estão desenhados no canvas de cada faixa.

### Ranking

Mostrar a liga da semana e o ranking do mês da faixa.

#### De cima para baixo

1. Alto: voltar, título e as abas Minha liga e Ranking do mês
2. O lugar da pessoa e o que falta para subir
3. As cinco ligas
4. A lista, com a pessoa destacada
5. Na aba do mês: o pódio, a lista e o que dá XP

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Nasce desligado e não tem porta. Quem chega pelo endereço vê um recado do Zappy. Se a família ligar, é igual ao Explorador. |
| Explorador | Entram a liga, as divisões, quem sobe e o pódio do mês. |
| Construtor | Entram a seta de quem sobe e de quem desce, a linha de quem desce e quanto vale cada coisa. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Linhas mais juntas. A linha de quem desce sai, e em Do meu jeito dá para deixar a posição só para mim. |
| Visionário | Sem a fileira das cinco ligas. "Só para mim" continua. |
| Realizador | Igual ao Visionário. Os recados não falam da família. |

#### Regras

- A página abre em Minha liga.
- Só aparecem o apelido e a foto do personagem. Sem foto, a primeira letra do apelido.
- A pessoa sempre se vê na lista.
- Se o ranking está desligado, a tela diz isso e mostra outro caminho.
- Gastar moedas nunca muda o lugar.

#### Outros estados desta página

- Ranking do mês
- O ranking no começo
- O ranking em pausa
- O ranking desligado
- O ranking fora deste espaço
- O ranking em conferência

Eles estão desenhados no canvas de cada faixa.

### Mural

Ver e jogar o que outras pessoas criaram, e mostrar uma criação.

#### De cima para baixo

1. Alto: título, frase, Avisos da equipe e Apoios
2. Convite com o Zappy e o único botão amarelo: mostrar um jogo
3. Os pedidos que a criança fez a um adulto, até o Inventor
4. Tema do mês, com os jogos dele
5. Jogos para jogar, com a ordem em cima e, do Construtor em diante, “Quem criou”
6. Cartões iguais: figura do jogo, rosto, nome, “de Fulano” e Jogar. Jogo da equipe leva o selo no lugar do rosto
7. Ver mais

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Só ver, jogar e tocar em “Gostei!”. O recadinho é uma figura. |
| Explorador | Entram Novos e Mais jogados, o tema do mês, o número de “Gostei”, Meus pedidos e, quando a família libera, o Clube. |
| Construtor | Passa a morar em Comunidade. O cartão ganha a frase do jogo, os números de comentários, reações e jogadas e o primeiro comentário. Todos os pedidos ficam na página. |
| Inventor | Igual à anterior. |
| Arquiteto | Quatro cartões na fileira, sem reações nem primeiro comentário no cartão. Entra “Minha turma”. Põe no Mural direto do Estúdio, sem pedido. |
| Visionário | As ordens são Atividade, Mais jogados e Novidades. |
| Realizador | Igual à anterior. |

#### Regras

- Até 12 anos, ou sem data de nascimento, um adulto da família olha antes de o jogo aparecer.
- O nome do cartão é só o primeiro nome.
- O número azul em Avisos da equipe diz quantos são novos.

#### Outros estados desta página

- Mural sem jogos
- O Mural não veio
- Mural fechado
- O Mural, quando os pedidos não vieram

Eles estão desenhados no canvas de cada faixa.

### Um projeto do Mural

Jogar, dizer o que achou e, se quiser, fazer a própria versão.

#### De cima para baixo

1. Alto: Voltar para o Mural e nome do jogo
2. Figura grande à esquerda; quem fez, Jogar e Fazer a minha versão à direita
3. O que a pessoa pode dizer sobre o jogo
4. O que já disseram, com um escudo em cada mensagem para avisar a equipe
5. Algo me incomodou, sempre à vista no fim

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Recadinho escolhendo uma figura. |
| Explorador | Recadinho com três frases prontas: Gostei, Ideia legal e Me fez rir, cada uma com o seu número. Não há lugar para escrever. |
| Construtor | Entram comentário escrito, três começos de frase, oito reações com número, Copiar link e Cartão. |
| Inventor | Os começos de frase falam de teste, sugestão e dúvida. |
| Arquiteto | Saem os começos de frase. Entra o quadro com decisões, próximo teste e créditos. |
| Visionário | No lugar do quadro ficam a descrição e de onde vieram os desenhos e os sons. |
| Realizador | Igual à anterior. |

#### Regras

- O comentário aparece primeiro só para quem escreveu, com “A equipe está olhando”.
- Reação é ícone com número, sem emoji.
- Com acesso de presente, o aviso ocupa o lugar de comentar e não há “Fazer a minha versão”. O resto funciona.

#### Outros estados desta página

- Um recadinho enviado
- Um projeto do Mural, com acesso de presente
- Algo no Mural incomodou
- Fazer a minha versão

Eles estão desenhados no canvas de cada faixa.

### Comunidade

Reunir a turma, o Mural, o Clube e os Recados.

#### De cima para baixo

1. Alto: título, frase da faixa e Apoios
2. As portas com cena: Mural, Clube e Recados
3. Um bom comentário ajuda a criar
4. O lembrete de segurança

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Não existe. O Mural fica direto no menu. |
| Explorador | Não existe. O Mural fica direto no menu, e o Clube abre por ele. |
| Construtor | Aparece no menu, com três começos de comentário. O título é Nossa turma, igual ao item do menu. |
| Inventor | As dicas falam de teste e de discordar com respeito. |
| Arquiteto | O título passa a ser Comunidade. Entra a porta Nossa turma, com os colegas da oficina. As dicas viram quatro critérios, com um exemplo na fala do Zappy. |
| Visionário | Sai a porta Nossa turma. Três coisas que cabem em qualquer comentário: algo que gostou, uma dúvida e uma ideia. |
| Realizador | Igual à anterior. A frase do alto fala com participantes adultos. |

#### Regras

- As portas têm a mesma altura e a mesma ordem do menu.
- A porta mostra o número de recados não lidos.

#### Outros estados desta página

- Nossa turma
- Nossa turma, ainda sem turma

Eles estão desenhados no canvas de cada faixa.

### Oficinas

Entrar no encontro ao vivo e achar os próximos e os que já passaram.

#### De cima para baixo

1. Alto: título e frase
2. O encontro de agora, com a Helena e o botão amarelo
3. Suas oficinas, com quantos encontros a turma tem
4. Próximos encontros, um por linha, com o estado
5. Já aconteceram, com Ver de novo

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Sem lugar no menu. Mostra um encontro só, e um adulto entra junto. |
| Explorador | Sem lugar no menu. O convite aparece no Início em dia de oficina. Os encontros são cartões, um ao lado do outro. O Zappy lembra de chamar um adulto para o vídeo. |
| Construtor | Sem lugar no menu. Os encontros viram linhas. Entram “Suas oficinas” e a data até quando dá para rever. |
| Inventor | Entra no menu. A pessoa escolhe como participar: com câmera, sem câmera ou só pela conversa. |
| Arquiteto | A escolha de como participar é só do Inventor. As linhas ficam mais juntas. |
| Visionário | Igual à anterior. |
| Realizador | A frase do alto fala de desenvolver projetos com orientação. |

#### Regras

- O estado tem cor, ícone e palavra: Ao vivo agora, A sala está abrindo, Marcado, Cancelado.
- A sala começa com câmera e microfone desligados.
- Todo controle da sala tem o nome escrito.

#### Outros estados desta página

- Oficinas, ainda sem encontro
- As oficinas não vieram
- Preparar para a oficina
- A oficina ao vivo
- O encontro terminou
- Ver a oficina de novo

Eles estão desenhados no canvas de cada faixa.

### Recados

Ler o que a equipe respondeu, pedir ajuda e contar algo que incomodou.

#### De cima para baixo

1. Alto: título, frase e Apoios
2. Dois botões do mesmo tamanho: Preciso de ajuda e Algo me incomodou
3. Um pedido que ainda não foi, quando existe
4. As conversas, a mais nova primeiro
5. Ver mais
6. Como funciona um recado

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Rosto grande, uma frase e Abrir. Sem o Como funciona. |
| Explorador | Cada recado diz do que fala: Seu jogo, Seu desenho, Sua dúvida. |
| Construtor | Entram uma frase embaixo dos dois botões e “Como funciona um recado”. |
| Inventor | Igual à anterior. |
| Arquiteto | Sai o Ouvir de cada recado, que volta em Apoios. As linhas ficam mais juntas. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. |

#### Regras

- Só o recado novo tem contorno azul e botão amarelo.
- Algo me incomodou fica sempre à vista, do mesmo tamanho do pedido de ajuda.
- O que foi contado em Algo me incomodou nunca aparece nesta lista.

#### Outros estados desta página

- Recados, com um pedido esperando
- Recados, ainda sem recado
- Os recados não vieram

Eles estão desenhados no canvas de cada faixa.

### Um recado

Ler a conversa inteira com a equipe e responder.

#### De cima para baixo

1. Alto: Voltar para Recados e o nome do que a conversa fala
2. De onde a conversa veio: no Explorador, o jogo ou a aula, com o botão de abrir; do Construtor em diante, a parte da aula, com “Voltar à parte”
3. A conversa: a equipe à esquerda, com rosto; você à direita
4. Responder

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma mensagem por vez, três figuras para responder e falar. |
| Explorador | A conversa inteira. Três frases prontas, que saem no toque, falar ou escrever. |
| Construtor | Saem as frases prontas. O lugar de escrever fica aberto, com o microfone ao lado. |
| Inventor | Igual à anterior. |
| Arquiteto | Os rostos ficam menores e as mensagens mais juntas. |
| Visionário | Igual à anterior. |
| Realizador | Igual à anterior. |

#### Regras

- O botão verde envia. Enquanto vai, ele diz “Enviando” e não aceita outro toque.
- Se não for, o texto continua no lugar, com “Tentar de novo”.

#### Outros estados desta página

- Resposta indo
- A resposta não foi
- Abrindo um recado
- Recado que não existe

Eles estão desenhados no canvas de cada faixa.

### Me ajuda e Como fazer

Achar quem ajuda ou ver como se faz.

#### De cima para baixo

1. Alto: título, frase e Apoios
2. Até o Explorador: as pessoas que ajudam
3. Do Construtor em diante: o lugar de procurar
4. Seis assuntos, cada um na cor do lugar
5. O caminho para a equipe

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Chamar um adulto e seis figuras. Um passo por tela. |
| Explorador | Entram Falar com a equipe, os exemplos e a busca, no fim. Os passos ficam todos à vista, com figura. |
| Construtor | Passa a se chamar Como fazer. A busca vai para o alto, e os passos ficam ao lado do vídeo. |
| Inventor | O caminho para a equipe pede a dúvida em três partes. |
| Arquiteto | Os blocos ficam menores e mais juntos. |
| Visionário | Igual à anterior. |
| Realizador | Entram duas dicas de uso, da mostra de cinema e do simulado. |

#### Regras

- Assunto tem sempre figura, nome e a cor do lugar.
- Procura sem resposta oferece a equipe, nunca uma tela sem saída.
- Toda explicação termina com “Ainda tem dúvida?” e o caminho para a equipe.

#### Outros estados desta página

- Um assunto da ajuda
- Uma explicação
- Uma explicação, com a ferramenta ainda não liberada
- Procurando na ajuda
- Procura sem resposta
- Um assunto ainda sem explicação
- A ajuda não veio

Eles estão desenhados no canvas de cada faixa.

### Festa

Comemorar o que é raro: trilha, curso, faixa nova, ferramenta nova, aniversário e desafio de outra faixa.

#### De cima para baixo

1. Figura grande do que foi ganho
2. Título com o que a pessoa fez
3. Uma frase
4. O que ganhou, em número: XP, moedas, selo
5. Um botão amarelo que segue e um branco

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Tela cheia na cor da festa, com papel picado, figura grande e Ouvir. Só a figura, o título e a frase. |
| Explorador | Entram os prêmios em número e o aviso de conquista nova. O aniversário vem antes da festa da faixa. |
| Construtor | Menos papel picado. Entram o selo novo, o placar e as frases que contam o que vem depois. Aniversário e faixa nova viram uma festa só. |
| Inventor | Igual ao Construtor, um pouco menor. A conquista não abre mais janela. |
| Arquiteto | Vira um cartão no meio da tela, com a mesma figura e a mesma ordem. Os prêmios ficam em três quadros com ícone colorido. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. Não tem “Foi além”, porque não há faixa seguinte. |

#### Regras

- A cor diz a festa: verde trilha, azul curso, roxo faixa nova e desafio, rosa aniversário, azul-petróleo ferramenta.
- Uma festa por vez. Ela não fecha sozinha: na tela cheia há o Fechar no canto; no cartão, tocar fora fecha.
- Som e papel picado param com “Menos movimento”.
- Conquista e baú são janela, porque acontecem mais vezes.
- Só entram números que a pessoa ganhou de verdade.

#### Outros estados desta página

- Faixa nova
- Aniversário
- Curso terminado
- Foi além
- Ferramenta nova
- Conquista nova
- O que tinha no baú
- Festa no tablet
- Festa no celular

Eles estão desenhados no canvas de cada faixa.

### Espera

Mostrar o que está abrindo, já no lugar onde vai abrir.

#### De cima para baixo

1. A moldura do lugar, já funcionando: menu, título e Voltar, ou o alto da aula, ou a barra do jogo ou da ferramenta
2. Cena na cor do lugar: Zappy pensando ao lado do que vai abrir
3. O que está abrindo, com os pontinhos
4. Depois de 8 segundos, no jogo, na aula e na ferramenta: a frase da demora, “Tentar de novo” e uma saída

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Cena grande, pontinhos e Ouvir com a palavra. A saída é “Chamar um adulto”. |
| Explorador | Igual, um pouco menor, com o Ouvir em desenho. |
| Construtor | A saída da demora passa a ser Voltar. |
| Inventor | Igual ao Construtor, com a cena mais baixa. |
| Arquiteto | A mesma cena num cartão menor. A linha que anda entra no lugar dos pontinhos, com uma frase que explica. |
| Visionário | Igual ao Arquiteto, com a frase de retomada que já é dele. |
| Realizador | Igual ao Arquiteto, com a frase de retomada que já é dele. |

#### Regras

- Só aparece depois de 0,4 segundo, para não piscar.
- Uma espera nunca emenda em outra diferente: a demora usa a mesma cena.
- Se só um pedaço espera, o resto da página fica. Cada cartão espera no lugar dele, na cor da ferramenta.
- Nunca só texto, nunca caixa cinza.

#### Outros estados desta página

- Uma parte da página abrindo
- A aula abrindo
- O jogo da biblioteca abrindo
- A ferramenta abrindo
- Está demorando
- Espera no tablet
- Espera no celular

Eles estão desenhados no canvas de cada faixa.

### Quando algo não abre

Dizer o que não abriu, que está tudo guardado e o que fazer agora.

#### De cima para baixo

1. O alto da página, com o nome do lugar
2. Zappy num círculo na cor do lugar
3. O que não abriu, pelo nome
4. Uma frase: não foi você, e está guardado
5. “Tentar de novo” em azul e uma saída

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma coluna, com Ouvir e “Chamar um adulto”. |
| Explorador | O Zappy fica ao lado do texto, e o título diz o nome do lugar. A saída é “Ir para o Início”. |
| Construtor | Só “Tentar de novo”. A saída é o menu, que continua à vista. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Cartão mais baixo, Zappy menor e sem Ouvir. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- O menu continua à vista e funcionando.
- Se só um pedaço falhou, o recado fica no lugar do pedaço.
- Sem internet, a página continua e entra a faixa amarela no alto, que some quando a internet volta.
- Quando a pessoa precisa entrar de novo, a janela diz isso, e não que outra pessoa entrou.
- Fechado não é falha: a figura mostra gente, e o botão amarelo leva a um lugar aberto.
- Nunca “Ops!”, nunca “erro”, nunca aviso de canto para falha.

#### Outros estados desta página

- Só uma parte não abriu
- Esta página não existe
- Sem internet
- Versão nova
- Outra pessoa entrou
- É preciso entrar de novo
- O baú não abriu
- Clube desligado pela família
- Mural fechado
- Erro no tablet
- Erro no celular

Eles estão desenhados no canvas de cada faixa.

### Menu da conta

Ir ao próprio espaço, trocar de perfil e sair.

#### De cima para baixo

1. Rosto, nome e faixa
2. O que é da pessoa: espaço, certificados, trocar de perfil
3. Uma linha
4. O que é da família e do aparelho
5. Sair

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Janela com três opções grandes. O que é de adulto fica atrás de “Só para adultos”. |
| Explorador | Abre ao lado do rosto, no pé do menu, no mesmo fundo marinho. As cinco opções ficam à vista: Meu espaço, Trocar de perfil, Área da família, Esquecer este aparelho e Sair. |
| Construtor | Entram Meus certificados e a posição no ranking. Meu perfil fica no lugar de Meu espaço. |
| Inventor | Igual ao Construtor. “Sair” não pergunta mais. |
| Arquiteto | Igual, mais estreito. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- O mesmo fundo marinho e os mesmos quadrados coloridos do menu, em todas as faixas.
- “Esquecer este aparelho” sempre pergunta antes. “Sair” pergunta até o Construtor; do Inventor em diante sai no primeiro toque.
- No celular abre pelo rosto, no alto da tela.
- Nos grupos do menu só um fica aberto por vez; no celular o grupo sobe da barra, com Fechar.

#### Outros estados desta página

- Menu com um grupo aberto
- Quer sair?
- Não deu para sair
- Esquecer este aparelho
- Chamar um adulto
- Menu da conta no celular
- Grupo aberto no celular
- Janela no tablet
- Janela no celular

Eles estão desenhados no canvas de cada faixa.

### Apoios

Deixar a tela mais fácil de ler, de ouvir e de tocar.

#### De cima para baixo

1. Título e Fechar
2. Botões maiores
3. Menos movimento
4. Palavras junto aos ícones
5. Botão para ouvir
6. Onde vale

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Só o nome e a chave de cada um. |
| Explorador | Entra uma frase curta embaixo do nome. O título é “Para ficar mais fácil”, e há o botão “Pronto”. |
| Construtor | O título passa a ser “Apoios”. A frase conta o que muda na tela. O botão para ouvir começa desligado, e a janela fecha pelo X. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Igual, menor. É daqui que o Ouvir volta para a tela. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

#### Regras

- A linha inteira liga e desliga, e vale na hora.
- Vale na plataforma e nas ferramentas, e fica no perfil.
- “Botões maiores” sobe tudo para o tamanho da faixa anterior.
- Se não guardar, o aviso aparece dentro da janela.

#### Outros estados desta página

- Não deu para guardar o apoio
- Apoios no celular

Eles estão desenhados no canvas de cada faixa.


## Os componentes

### Navegação

#### Voltar

Leva para a tela de cima, sempre no alto à esquerda, antes do título.

##### Quando usar

- **Usar:** Em toda tela que não é item do menu, uma vez só: trilha, curso, biblioteca, mapa, jogo, galeria e ferramenta.
- **Não usar:** Para fechar janela ou sair da aula (é o Fechar), para desfazer, nem repetido no fim da página.

##### Como é

- **Partes:** Quadrado branco com linha e degrau, seta de haste. Não existe versão redonda, creme, de vidro, em pílula ou só em texto.
- **Texto:** Na tela aparece só a seta. O leitor de tela diz "Voltar para" e o nome do lugar.
- **Para todos usarem:** É um link de verdade.

##### O que muda por faixa

Só o tamanho, o canto e o degrau.

##### No código

- **Peça:** `Voltar`, em `packages/ui/src/kids/quadrado.tsx`. No Kids, o nome do lugar vem de `voltarPara`, em `nav.ts`
- **Substitui:** Os 49 desenhos de voltar da plataforma, das bibliotecas e das ferramentas

#### Fechar

Fecha o que está por cima da tela ou sai da aula, do simulado e da atividade.

##### Quando usar

- **Usar:** Em toda janela, no alto à direita. Na aula, no simulado e na atividade, no alto à esquerda.
- **Não usar:** Para ir de uma página a outra (é o Voltar).

##### Como é

- **Partes:** O mesmo quadrado do Voltar, com X.
- **Texto:** "Fechar" na janela. "Sair da aula" na aula. A aula guarda tudo antes de sair.
- **Para todos usarem:** Esc também fecha, e o foco volta para quem abriu.

##### O que muda por faixa

Só o tamanho, o canto e o degrau, iguais aos do Voltar.

##### No código

- **Parte de:** `.sz-apoios__fechar`
- **Substitui:** Os 18 desenhos de fechar

#### Cabeçalho da página

Diz onde a pessoa está, no mesmo lugar em todas as páginas.

##### Quando usar

- **Usar:** Uma vez por página, fora da aula, do mapa e do jogo.
- **Não usar:** Junto de um bloco grande que repete o mesmo título.

##### Como é

- **Partes:** Voltar (se houver), título, Ouvir; à direita, os números ou uma ação, e Apoios. No tablet, a ação toma o lugar dos números. No celular, Ouvir e Apoios só com o desenho, a frase e a ação embaixo, e os números na barra de cima.
- **Texto:** O título é o mesmo nome que está no menu ou na porta que levou até ali.
- **Para todos usarem:** Um título principal por página.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ouvir com a palavra. Sem frase embaixo. |
| Explorador | Entram os números à direita (dias, moedas e XP). |
| Construtor | Ouvir vira só o desenho. Entra uma frase curta embaixo do título. |
| Inventor | Igual ao Construtor. |
| Arquiteto | O Ouvir sai da tela e volta com "Botão para ouvir" em Apoios. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Peça:** `Cabecalho`, em `packages/ui/src/kids/cabecalho.tsx`. Nas páginas do Kids, use o `AltoDaPagina` (`moldura/alto-da-pagina.tsx`), com o título e o Voltar do `lugares.ts`
- **Substitui:** FaiscaCabecalho, ConstrutorTopo, KidsPageHeader, TopoConvivio, EspacoTopo, QuartoHeader e os títulos soltos

#### Menu lateral

Leva a qualquer parte da plataforma e fica sempre à esquerda.

##### Quando usar

- **Usar:** Em todas as páginas, nos mapas, nos jogos, no desafio final, no simulado e nas galerias. Na aula e com uma criação aberta ele começa recolhido e volta pela alça.
- **Não usar:** Nunca some sem deixar a alça.

##### Como é

- **Partes:** Marca, itens com quadrado colorido, ajuda, Recados, pessoa.
- **Texto:** Início, Aprender, Criar, Meu espaço. Os itens a mais entram antes de Meu espaço.
- **Para todos usarem:** O item aberto tem contorno, e não só cor. Dá para andar pelo teclado.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Cinco itens: Início, Aprender, Criar, Mural e Meu espaço. |
| Explorador | Os mesmos cinco itens, menores. |
| Construtor | Mural vira Comunidade, com grupos que abrem. "Me ajuda" vira "Como fazer". |
| Inventor | Entra Oficinas. Só o grupo da página aberta fica aberto. |
| Arquiteto | Menu mais estreito, com os números da semana no pé. |
| Visionário | O mesmo menu do Arquiteto. |
| Realizador | O mesmo menu do Arquiteto. |

##### No código

- **Parte de:** `app-sidebar.tsx` e `nav.ts`
- **Substitui:** `aq-menu-item` e `vi-icone` como peças separadas

#### Barra do celular e do tablet em pé

É o menu quando a tela é estreita: fica embaixo, com o desenho e o nome.

##### Quando usar

- **Usar:** No celular e no tablet em pé, nas sete faixas. No tablet deitado vale o menu lateral.
- **Não usar:** Dentro da aula e com uma criação aberta.

##### Como é

- **Partes:** De quatro a cinco itens, cada um com desenho e nome.
- **Texto:** Os mesmos nomes do menu lateral. No máximo cinco: do Inventor em diante, Oficinas fica dentro de Comunidade.
- **Para todos usarem:** Letra de 12 no mínimo. Hoje do Arquiteto em diante ela tem menos de 11.

##### O que muda por faixa

Os itens da faixa e o tamanho. O fundo marinho e os quadrados coloridos são os mesmos nas sete faixas.

##### No código

- **Parte de:** `mobile-nav.tsx`
- **Substitui:** As duas versões de hoje da barra de baixo

#### Abas e filtros

Troca a lista que aparece, sem sair da página.

##### Quando usar

- **Usar:** Com duas a quatro opções: Caminho e Lista, níveis da biblioteca, liga e mês, conversas.
- **Não usar:** Para mudar de página (é um link) ou escolher uma resposta (é o cartão de escolha).

##### Como é

- **Partes:** Caixa branca com degrau, a mesma de Caminho e Lista na trilha. A aberta fica azul, com letra branca.
- **Texto:** Uma ou duas palavras. Para a trilha, sempre "Caminho" e "Lista".
- **Para todos usarem:** A aberta é anunciada. As setas do teclado andam entre elas.

##### O que muda por faixa

Só o tamanho. Desenho junto da palavra até o Inventor.

##### No código

- **Parte de:** `kids-tabs.tsx`
- **Substitui:** Os 8 desenhos de aba (TrailSwitch, ComunidadeAbas, `.cv-alterna`, `.xg-seg` e outros)

### Botões

#### Botões

Cada função tem uma cor, um desenho e uma palavra, iguais nas sete faixas.

##### Quando usar

- **Usar:** Amarelo segue. Verde termina. Azul tenta de novo. Branco é a outra escolha. Marinho chama um adulto. Vermelho tira ou para. No projeto da aula, Verificar projeto e Enviar meu projeto são azuis, porque os vídeos gravados mostram assim. No Estúdio, Rodar é verde com a bandeira e fica junto do jogo na Faísca e no Explorador; do Construtor em diante é azul com o triângulo e fica na barra. Parar é vermelho e Compartilhar é amarelo nas sete faixas.
- **Não usar:** Dois botões amarelos na mesma tela, cor diferente para a mesma função, vermelho para recomeçar.

##### Como é

- **Partes:** Desenho, palavra e degrau. O principal da tela é o tamanho grande.
- **Texto:** Verbo primeiro, até três palavras: Começar, Continuar, Conferir, Pronto!, Tentar de novo, Agora não.
- **Para todos usarem:** Desligado continua com letra legível. Ocupado mostra a palavra da ação ("Guardando") e não muda de largura.

##### O que muda por faixa

Só o tamanho, o canto e o degrau. "Chamar um adulto" existe na Faísca e no Explorador; do Construtor em diante só aparece quando algo está fechado, e não aparece do Arquiteto em diante.

##### No código

- **Parte de:** `.fx-botao` em `packages/ui/src/styles/faixa-faisca.css`
- **Substitui:** `--ex`, `--co`, `--in`, `aq-botao`, `sz-btn-gradient`, `.sz-tool-pill`, BotaoC, Botao3 e os botões próprios das bibliotecas

#### Botões de apoio

São as ações que ajudam sem ser a principal: dica, recomeçar, desfazer, falar e tirar.

##### Quando usar

- **Usar:** No pé do jogo, na aula, nas ferramentas e nos campos de escrever.
- **Não usar:** Como ação principal da tela.

##### Como é

- **Partes:** Botão branco com o quadradinho da cor da função e a palavra.
- **Texto:** Dica, Recomeçar, Desfazer, Me ajuda, Falar, Tirar. A palavra aparece sempre.
- **Para todos usarem:** Nunca só o desenho, a não ser no celular, onde o nome fica para o leitor de tela.

##### O que muda por faixa

Só o tamanho. Falar fica à vista até o Explorador e, depois, dentro do campo.

##### No código

- **Parte de:** `GameStage` (`faisca-game-stage.tsx`)
- **Substitui:** "Pista", "Reiniciar", lâmpadas sozinhas e os outros nomes da Dica

#### Ouvir

Lê a tela com a voz do Zappy.

##### Quando usar

- **Usar:** Ao lado do título, dentro do balão e na pergunta do jogo.
- **Não usar:** Em lugar sem a voz do Zappy pronta: nesse caso a peça não aparece. Nunca usar a voz do aparelho no lugar dela.

##### Como é

- **Partes:** Alto-falante de traço e a palavra, ou só o desenho num círculo.
- **Texto:** "Ouvir", "Parar", "Tentar ouvir".
- **Para todos usarem:** Avisa quando está falando. Quem prefere pode ligar em Apoios em qualquer faixa.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Em toda tela, com a palavra. |
| Explorador | Em toda tela, com a palavra. |
| Construtor | Só o desenho. |
| Inventor | Só o desenho. |
| Arquiteto | Aparece quando "Botão para ouvir" está ligado em Apoios. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** `zappy-ouvir-button.tsx` com `.fx-ouvir`
- **Substitui:** As quatro cópias das galerias, `#audio`, `.listen` e o botão cru das três últimas faixas

#### Campo de escrever

Recebe um nome, uma busca ou um recado.

##### Quando usar

- **Usar:** Dar nome, buscar, responder e pedir ajuda.
- **Não usar:** Quando dá para escolher tocando. Na Faísca, falar vem antes de escrever.

##### Como é

- **Partes:** Pergunta em cima, caixa branca, ajuda ou erro embaixo.
- **Texto:** O erro diz o que fazer: "Escreva um nome com até 40 letras."
- **Para todos usarem:** Letra de 16 no mínimo. O erro tem texto, e não só a cor.

##### O que muda por faixa

Só o tamanho. O botão Falar fica ao lado na Faísca e no Explorador.

##### No código

- **Parte de:** `help/help-search.tsx`
- **Substitui:** Os 15 campos de hoje

#### Liga e desliga

Liga ou desliga uma preferência na hora.

##### Quando usar

- **Usar:** Em Apoios e em Do meu jeito.
- **Não usar:** Para ação que pede confirmar.

##### Como é

- **Partes:** Nome, frase curta e chave. Verde quando está ligado.
- **Texto:** Botões maiores, Menos movimento, Palavras junto aos ícones, Botão para ouvir.
- **Para todos usarem:** Diz "ligado" ou "desligado". "Botões maiores" sobe tudo para o tamanho da faixa anterior.

##### O que muda por faixa

Só o tamanho. É a única família de hoje que já é igual nas sete faixas.

##### No código

- **Parte de:** `band-controls.tsx`
- **Substitui:** Nada: já está certo

### Conteúdo

#### Cartão

Junta tudo o que é de um assunto.

##### Quando usar

- **Usar:** Para cada assunto da página. Na cor do lugar, só para o destaque: o espaço de uma pessoa, a trilha de agora.
- **Não usar:** Cartão dentro de cartão. Dois cartões coloridos na mesma tela.

##### Como é

- **Partes:** Fundo branco, linha e degrau. Na cor do lugar, texto branco e o degrau mais escuro.
- **Texto:** Nome em até duas linhas, sem corte.
- **Para todos usarem:** O cartão que abre é um link só, com o nome inteiro.

##### O que muda por faixa

O canto e o degrau descem um pouco a cada faixa. Hoje o canto cai de 28 para 22 e depois para 14 de uma vez.

##### No código

- **Parte de:** `.kids-carta`
- **Substitui:** `fx-carta`, `fx-carta-plana`, `kids-card`, `aq-carta`

#### Cartão de criação

Mostra um jogo, um desenho, um modelo ou um plano, com a arte em primeiro lugar.

##### Quando usar

- **Usar:** Nas galerias das ferramentas, em Minhas criações e no Mural.
- **Não usar:** Com um botão Abrir repetido dentro dele: o cartão inteiro abre.

##### Como é

- **Partes:** Foto, nome, quando foi mexido, mais opções. No Mural: o rosto e o nome de quem fez, Jogar e o coração, que fica azul depois do toque.
- **Texto:** "hoje", "ontem", "há 3 dias". Depois de uma semana, "6 de agosto".
- **Para todos usarem:** As opções dizem "Mais opções de" e o nome da criação.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ouvir no lugar da data. |
| Explorador | Entra a data. As opções abrem uma janela com desenhos. |
| Construtor | Mais colunas e a tabela como segunda forma de ver. |
| Inventor | Igual ao Construtor, com a hora. |
| Arquiteto | Cartão mais compacto. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto, em Minhas criações e no Mural. Dentro das ferramentas vale a galeria original. |

##### No código

- **Parte de:** `creator-gallery-band-explorador-galeria.tsx`
- **Substitui:** ProjectCard, os dois AssetCard, a linha do Pensa e o cartão do Mural

#### Porta

É o atalho grande que leva a um lugar.

##### Quando usar

- **Usar:** Em Criar, Meu espaço e Comunidade.
- **Não usar:** Para uma ação: nesse caso é botão.

##### Como é

- **Partes:** Arte ou quadrado da cor do lugar, nome e o número que interessa.
- **Texto:** O nome do lugar, igual ao do cabeçalho dele.
- **Para todos usarem:** Um link só.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Bloco de cor cheia, com a arte grande. |
| Explorador | Cartão branco com quadrado colorido. |
| Construtor | Igual, com uma frase. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Uma linha por porta. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** `explorador/espaco/pecas.tsx` (Porta)
- **Substitui:** FaixaCartao, CantinhoLink, KidsFeatureCard

#### Selos e números

Conta um estado em uma ou duas palavras.

##### Quando usar

- **Usar:** Feita, Agora, Trancada, Novo, moedas, dias e guardado.
- **Não usar:** Como botão.

##### Como é

- **Partes:** Pílula com desenho e palavra. Moeda sempre com o número.
- **Texto:** Feita, Agora, Depois, Trancada. "Novo" sem letras maiúsculas.
- **Para todos usarem:** Tem sempre desenho e palavra, nunca só a cor.

##### O que muda por faixa

Só o tamanho.

##### No código

- **Parte de:** `curso-do-explorador.tsx` e ZappyCoin
- **Substitui:** Os selos de curso, de aula e de galeria

#### Cartão de escolha

É a opção que a pessoa toca para escolher ou responder.

##### Quando usar

- **Usar:** No quiz, no desafio final, no simulado, ao pedir ajuda, ao contar que algo incomodou e ao escolher o jogo que vai para o Mural.
- **Não usar:** Para arrastar peças.

##### Como é

- **Partes:** Figura, letra ou a arte de uma criação, e um texto curto. A escolhida ganha contorno azul e fundo claro; com arte, ganha também o desenho de certo no canto.
- **Texto:** Na Faísca, uma ou duas palavras e sempre uma figura.
- **Para todos usarem:** O que mostra a escolha é o contorno. A certa e a que ainda falta têm também desenho e palavra.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Três cartões grandes com figura. |
| Explorador | Figura e frase curta. |
| Construtor | Em lista, com letra. Figura quando ajuda. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Lista mais compacta. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** `faisca-card.tsx` e OpcoesComFigura
- **Substitui:** Alternativas do formulário genérico, `.option` das bibliotecas, chips dos Recados

#### Passos

Mostra onde a pessoa está numa tarefa de poucos passos que troca de tela.

##### Quando usar

- **Usar:** Ao mostrar uma criação no Mural: Escolher, Combinar e Pedir.
- **Não usar:** Na aula, que tem a barra dela, nem com mais de quatro passos.

##### Como é

- **Partes:** Uma bola com o número e o nome de cada passo. O que já foi feito fica verde com o desenho de certo.
- **Texto:** Uma palavra por passo, sempre um verbo.
- **Para todos usarem:** O leitor de tela diz "Passo 2 de 3", qual é o de agora e quais já foram feitos.

##### O que muda por faixa

Só o tamanho.

##### No código

- **Parte de:** `mural-mostrar.tsx`
- **Substitui:** Os três passos do Mural do Explorador

### Fala e personagens

#### Balão de fala

Mostra uma fala curta do Zappy ou de alguém da família.

##### Quando usar

- **Usar:** Instrução, convite e resposta, sempre com o personagem ao lado.
- **Não usar:** Para texto comum, aviso de erro ou lista.

##### Como é

- **Partes:** Personagem, caixa e bico. O bico continua a caixa: mesma cor, mesma linha. Nos jogos, a pergunta fica na primeira linha e a dica ou o retorno entra embaixo dela.
- **Texto:** Uma frase. Na Faísca, uma instrução por vez.
- **Para todos usarem:** O bico é enfeite; o texto segue a ordem normal da tela.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Zappy grande e Ouvir dentro. |
| Explorador | Igual, um pouco menor. |
| Construtor | Ouvir só com o desenho. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Só na instrução e no vazio. Sem Ouvir. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** ZappyFala (`faisca-parts.tsx`) com o bico de `dialogue-block.tsx`
- **Substitui:** Os 17 desenhos de balão

#### Zappy

O Zappy guia, espera junto e comemora, sempre no desenho animado.

##### Quando usar

- **Usar:** Falando no balão, pensando na espera e no erro, comemorando no fim, dormindo quando o tempo acaba.
- **Não usar:** O desenho 3D antigo, em lugar nenhum. O parado só vale abaixo de 64.

##### Como é

- **Partes:** Cinco movimentos: fala, chama, pensa, comemora e dorme.
- **Texto:** Só a voz do Zappy fala as telas.
- **Para todos usarem:** Com "Menos movimento" ele fica parado. É enfeite para o leitor de tela.

##### O que muda por faixa

Diminui aos poucos: 118, 100, 84, 72, 60, 56 e 52. Aparece nas sete faixas.

##### No código

- **Parte de:** ZappyAnimated
- **Substitui:** As imagens soltas do Zappy e o "Z" desenhado em alguns jogos

#### Família

Helena, Júlio, Dedé e Debinha aparecem em flat 2D. Dedé e Debinha crescem com a faixa.

##### Quando usar

- **Usar:** Nas cenas de jogos, histórias, festas, ajuda e Recados.
- **Não usar:** Criança genérica no lugar de Dedé e Debinha, e os dois com a idade de outra faixa. A Vivi não aparece no Kids.

##### Como é

- **Partes:** Rosto redondo para Recados e ajuda; corpo inteiro nas cenas. Rosto, cabelo, óculos e cor nunca mudam; roupa, altura e gesto têm a idade da faixa.
- **Texto:** Helena ensina e responde. Júlio mostra a oficina. Dedé e Debinha participam junto. No Realizador, os nomes são André e Débora.
- **Para todos usarem:** Nas cenas com sentido, a descrição diz quem é e o que faz.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Dedé e Debinha crianças, nas cenas e nas festas. |
| Explorador | Os mesmos da Faísca. |
| Construtor | Os mesmos da Faísca. |
| Inventor | Dedé e Debinha com 11 anos: camisa vermelha aberta; jaqueta jeans e saia. |
| Arquiteto | Com 13 anos: moletom com capuz; cardigã e jeans. Aparecem menos. |
| Visionário | Com 16 anos: jaqueta verde-oliva; blazer. Aparecem pouco. |
| Realizador | André e Débora, adultos: camisa social por dentro da calça. Aparecem só quando ajudam. |

##### No código

- **Parte de:** `public/ilustra` (hoje só a versão criança) e as artes da proposta
- **Substitui:** Bia, Lia, Téo e as outras crianças desenhadas dentro dos jogos

### Avisos e janelas

#### Janela

Pede uma decisão ou mostra algo curto sem sair da tela.

##### Quando usar

- **Usar:** Confirmar, escolher, comprar, dar nome.
- **Não usar:** Para ler muito, para formulário longo (é página) ou para festa.

##### Como é

- **Partes:** Figura, título, frase, Fechar e até dois botões. No celular os botões ocupam a largura.
- **Texto:** São três larguras e só três: a comum, a larga (duas colunas, comparar ou escolher) e a inteira (materiais e galerias). A gaveta que abre do lado direito (caderno, calculadora, para o adulto) tem sempre 540. O botão principal vem primeiro e o de sair vem depois, sempre "Agora não". Apagar diz o que vai sumir e se dá para trazer de volta.
- **Para todos usarem:** O foco fica dentro, Esc fecha e o foco volta para quem abriu.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Zappy e Ouvir. |
| Explorador | Zappy e Ouvir, um pouco menor. |
| Construtor | Zappy menor e Ouvir só com o desenho. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Sem figura. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** JanelaDoExplorador (`explorador/janela.tsx`), que passa para `packages/ui`
- **Substitui:** As 8 famílias de janela do app e as 6 das ferramentas

#### Recado de vazio, erro e fechado

Ocupa o lugar do que não apareceu e diz o próximo passo.

##### Quando usar

- **Usar:** Nada para mostrar, não abriu, ainda trancado, sem internet. Se só um pedaço falhou, o recado fica no lugar do pedaço.
- **Não usar:** Aviso de canto para falha: ele some antes de a criança entender.

##### Como é

- **Partes:** Zappy, título, uma frase, um botão.
- **Texto:** Diz o que houve e que está tudo guardado: "O Mural não abriu agora." Sem "Ops!", sem "erro" e sem emoji.
- **Para todos usarem:** A falha é anunciada. O vazio não interrompe.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma coluna, com Ouvir e "Chamar um adulto". |
| Explorador | Zappy ao lado do texto, com Ouvir e "Chamar um adulto". |
| Construtor | Igual ao Explorador; o segundo botão é Voltar. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Cartão menor, sem Ouvir. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Peça:** `Recado`, em `packages/ui/src/kids/avisos.tsx`. Falha no Kids: `PaginaNaoVeio` e `NaoAbriu` (`moldura/nao-abriu.tsx`), com "Tentar de novo" e uma outra saída
- **Substitui:** KidsRecado, KidsEmptyState, os `kids-locked-*`, FaiscaVazio, FaiscaNaoAbriu, HomeRetry e os textos soltos

#### Espera

Mostra que algo está abrindo e o que é.

##### Quando usar

- **Usar:** Ao abrir atividade, jogo, ferramenta e pedaço de página.
- **Não usar:** Texto sozinho no meio da tela. Duas esperas diferentes, uma depois da outra.

##### Como é

- **Partes:** A moldura da tela que vai abrir, já com o Voltar funcionando, e a cena no meio.
- **Texto:** Diz o que abre: "Abrindo o jogo". Depois de 8 segundos: "Está demorando um pouco", com um botão.
- **Para todos usarem:** Só aparece se demorar mais de 0,4 segundo, para não piscar.

##### O que muda por faixa

Cena com o Zappy até o Inventor. Do Arquiteto em diante, cartão com o Zappy menor e uma linha que anda.

##### No código

- **Peça:** `Espera` e `EsperaCurta`, em `packages/ui/src/kids/avisos.tsx`. No Kids, `moldura/esperas.tsx`; para a página inteira, `moldura/pagina-chegando.tsx`
- **Substitui:** Todas as telas que só têm um texto e o esqueleto cinza

#### Aviso curto

Conta que algo deu certo e some sozinho.

##### Quando usar

- **Usar:** Guardado, copiado, tirado daqui (com "Trazer de volta").
- **Não usar:** Para falha ou pedido de decisão. Na Faísca, só para "Trazer de volta".

##### Como é

- **Partes:** Faixa escura com desenho, frase e no máximo uma ação.
- **Texto:** Até seis palavras.
- **Para todos usarem:** Fica 6 segundos e é anunciado.

##### O que muda por faixa

Só o tamanho.

##### No código

- **Parte de:** Aviso das galerias do Explorador
- **Substitui:** O Toaster de fábrica

#### Aviso de falha

Conta, ali mesmo, que uma ação não deu certo e que nada se perdeu.

##### Quando usar

- **Usar:** Dentro da janela ou do cartão, em cima do botão que tenta de novo: enviar, pedir, pôr no Mural.
- **Não usar:** Quando a tela inteira não veio (use o Recado) ou para resposta errada (use a Faixa de resposta).

##### Como é

- **Partes:** Caixa amarela clara com a nuvem e a frase. O botão da janela vira "Tentar de novo".
- **Texto:** "Não deu para enviar agora. O que você contou continua aqui."
- **Para todos usarem:** É anunciado na hora. Muda a cor, o desenho e a palavra.

##### O que muda por faixa

Só o tamanho.

##### No código

- **Peça:** `AvisoDeFalha`, em `packages/ui/src/kids/avisos.tsx`
- **Substitui:** `ErroDaPeca` (`explorador/convivio-pecas.tsx`) e as frases vermelhas soltas

#### Festa

Comemora o que é raro, em tela cheia.

##### Quando usar

- **Usar:** Curso completo, trilha completa, faixa nova, ferramenta nova, aniversário, baú.
- **Não usar:** Para missão do dia ou para cada resposta certa.

##### Como é

- **Partes:** Arte grande, título, o que ganhou e um botão. Cada tipo tem a sua cor.
- **Texto:** "Você completou a trilha!" Diz o que a pessoa fez.
- **Para todos usarem:** Não fecha sozinha. Papel picado e som respeitam "Menos movimento".

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Tela cheia, papel picado e Zappy grande. |
| Explorador | Igual. |
| Construtor | Tela cheia com menos papel picado. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Cartão no meio da tela, com o resumo do que fez. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** FestaDoExplorador (`explorador/momentos.tsx`) e ArquitetoAulaConcluida
- **Substitui:** track-celebrations, tools-celebration, mural-celebration e celebration

#### Chamar um adulto

Vira a tela da criança em um recado grande, que o adulto lê de longe.

##### Quando usar

- **Usar:** Compra, código, algo fechado, algo que incomodou.
- **Não usar:** Para uma falha que a criança resolve tocando em "Tentar de novo".

##### Como é

- **Partes:** Título grande, o que o adulto precisa fazer, "Um adulto está aqui" e "Não precisa mais".
- **Texto:** Fala com o adulto da família. Nunca diz "seus pais".
- **Para todos usarem:** Letra grande e fundo marinho, a mesma cor do botão.

##### O que muda por faixa

Faísca e Explorador: sempre à mão. Construtor e Inventor: só quando algo está fechado. Do Arquiteto em diante não existe.

##### No código

- **Parte de:** TelaDoAdulto (`explorador/convivio-pecas.tsx`)
- **Substitui:** chame-um-adulto e MostrarParaUmAdulto

### Aula e trilha

#### Alto da aula

Mostra a saída e quanto falta, igual em toda aula.

##### Quando usar

- **Usar:** Em toda aula, de curso de jogo ou de biblioteca de vídeo.
- **Não usar:** Na página do curso.

##### Como é

- **Partes:** Fechar, barra das partes e ajuda. É o alto que já existe hoje; muda o Fechar, que passa a ser o mesmo quadrado de toda a plataforma.
- **Texto:** "Sair da aula", "Parte 2 de 5".
- **Para todos usarem:** A barra diz em que parte está. A parte de agora tem contorno, e não só cor.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Barra inteira e três estrelas. A ajuda fica no pé. |
| Explorador | A barra é dividida em partes. Entram as moedas e "Me ajuda". |
| Construtor | Entra o nome da aula. O botão vira "Preciso de ajuda". |
| Inventor | Igual ao Construtor. |
| Arquiteto | Embaixo do nome entra "Parte 2 de 5". Entram os pontos da aula e "Como fazer". |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** FaiscaAulaTopo, ExploradorAulaTopo e ArquitetoAulaTopo, que viram uma peça só
- **Substitui:** KidsLessonProgress

#### Pé da aula

Leva para a próxima parte e diz o que falta para seguir.

##### Quando usar

- **Usar:** Em toda aula.
- **Não usar:** Com a ajuda repetida se ela já está no alto.

##### Como é

- **Partes:** O que falta, Anterior, Próxima parte ou Concluir aula.
- **Texto:** "Próxima parte", "Concluir aula". O aviso diz a ação: "Assista ao vídeo para seguir."
- **Para todos usarem:** Quando a Próxima está desligada, o motivo está escrito.

##### O que muda por faixa

Só o tamanho. O aviso do que falta vem com Ouvir até o Explorador e em uma linha depois.

##### No código

- **Parte de:** `lesson-sections.tsx` e `faixa-aula.css`
- **Substitui:** A Próxima azul do Arquiteto e o verde claro (#58a700), que não dá para ler bem

#### Faixa de resposta

Diz se deu certo e qual é o próximo passo.

##### Quando usar

- **Usar:** No quiz, na atividade, no teste do projeto, no desafio e no simulado.
- **Não usar:** Vermelho para resposta errada. Janela por cima do jogo.

##### Como é

- **Partes:** Desenho, frase, explicação curta e botão.
- **Texto:** "Isso!", "Quase!", "Continuar", "Tentar de novo".
- **Para todos usarem:** Muda a cor, o desenho e a palavra. É anunciada.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Frase curta com Ouvir. |
| Explorador | Igual. |
| Construtor | Entra a explicação e o que passou no teste. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Texto mais direto. |
| Visionário | Igual. |
| Realizador | Igual. |

##### No código

- **Parte de:** `faisca-aula.tsx` e `explorador-aula.tsx`
- **Substitui:** As caixas de resposta de cada bloco

#### Trilha

É o caminho que já existe no app: as etapas em ordem, com imagem, o que já foi feito, onde continuar e o baú no fim da unidade.

##### Quando usar

- **Usar:** Em toda trilha, nas sete faixas, com o mesmo desenho.
- **Não usar:** Para lista sem ordem. Também não se cria outro desenho de caminho para uma faixa: só o tamanho muda.

##### Como é

- **Partes:** Cartão da unidade, caminho em S com pontinhos, selo de cada etapa, nome ao lado, plaquinha roxa quando a etapa é biblioteca, "Começar" em cima da etapa de agora e baú do ediSVG no fim. Ao lado do caminho cabe a animação da unidade, também do ediSVG.
- **Texto:** O nome da etapa fica sempre visível, sem corte.
- **Para todos usarem:** É uma lista em ordem, e o estado é dito em texto. Com "Menos movimento", o baú e a animação ficam parados.

##### O que muda por faixa

Só o tamanho: selo, distância entre as etapas e letra. A curva, as cores e a ordem das peças são as mesmas.

##### No código

- **Parte de:** `faisca-trilha.tsx`, `band-tracks/trail-step.tsx`, `band-tracks/track-chest.tsx`, `trail-unit-body.tsx` e `trilha.css`
- **Substitui:** O zigue-zague do Arquiteto e a pilha de cartões do Visionário e do Realizador

#### Alto da trilha

Diz qual é a trilha, quanto já foi feito e deixa trocar entre Caminho e Lista.

##### Quando usar

- **Usar:** No começo de toda trilha aberta, embaixo do Voltar.
- **Não usar:** No curso e na biblioteca.

##### Como é

- **Partes:** Bloco verde com o nome, o objetivo, o Ouvir e o andamento. Embaixo, Caminho ou Lista.
- **Texto:** "2 de 7 feitos".
- **Para todos usarem:** O andamento é lido em texto.

##### O que muda por faixa

Estrelas na Faísca e barra do Explorador em diante, como já é hoje. O resto só muda de tamanho.

##### No código

- **Parte de:** `FaiscaTrilha` e `TrailSwitch`
- **Substitui:** O banner roxo do Inventor e os títulos soltos do Arquiteto em diante

#### Selo da etapa

A imagem redonda de cada curso ou biblioteca, que a pessoa reconhece sem precisar ler.

##### Quando usar

- **Usar:** No caminho, na lista e na janela da etapa.
- **Não usar:** Como botão solto fora da trilha.

##### Como é

- **Partes:** Imagem, aro e bolinha: dourado com visto (feita), azul com anel (agora), cinza (a fazer).
- **Texto:** O nome vem ao lado, nunca dentro do selo.
- **Para todos usarem:** O selo é enfeite para o leitor de tela; o nome da etapa e o estado vêm no link.

##### O que muda por faixa

O tamanho. Os selos da Faísca já têm desenho próprio. As outras faixas ganham os delas no mesmo traço; até lá, vale o ícone que o app sugere pelo título.

##### No código

- **Parte de:** `TrailSeal` e `TrailBadgeArt`; os desenhos ficam em `docs/aulas-interativas/faisca/selos`
- **Substitui:** 

#### Baú da unidade

Guarda o prêmio e abre quando a unidade termina.

##### Quando usar

- **Usar:** No fim de cada unidade da trilha e de cada módulo do curso.
- **Não usar:** Para prêmio de missão ou de jogo.

##### Como é

- **Partes:** O baú do ediSVG em três estados: fechado (linha tracejada), pronto (aro dourado e "Abrir") e aberto.
- **Texto:** "Baú da unidade", "Abre quando a unidade terminar", "Baú aberto".
- **Para todos usarem:** O fechado não parece botão. O pronto é um botão de verdade.

##### O que muda por faixa

O tamanho. A abertura é a animação do ediSVG nas sete faixas.

##### No código

- **Parte de:** `track-chest.tsx`, `chest-icon.tsx` e as artes `chest` e `chestOpen` de `packages/edisvg`
- **Substitui:** O baú antigo em Rive e a caixa cinza do Realizador

### Bibliotecas

#### Barra do mapa e do jogo

É a mesma barra em Matemática, Educação financeira e Computação: diz onde a pessoa está e por onde sai.

##### Quando usar

- **Usar:** No mapa, na abertura, no jogo, no fim, no desafio final e no simulado.
- **Não usar:** Nas páginas comuns (é o cabeçalho) e na aula.

##### Como é

- **Partes:** Voltar, plaquinha na cor da matéria, estrelas, Para o adulto, Ouvir.
- **Texto:** No mapa, "Voltar para" e o nome da trilha. No jogo, "Voltar ao mapa".
- **Para todos usarem:** As estrelas são lidas: "2 de 3 estrelas".

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Só o nome do lugar. |
| Explorador | Entra a segunda linha: matéria, faixa e nível. |
| Construtor | Entra o caderno. |
| Inventor | O caderno vira diário. |
| Arquiteto | Igual ao Inventor. |
| Visionário | Igual ao Inventor. |
| Realizador | "Para o adulto" vira "Meu registro". |

##### No código

- **Parte de:** ExpedicaoMapaBarra e FaiscaGameBar, que viram uma peça só
- **Substitui:** As barras das 8 famílias de biblioteca e a do simulado

#### Paradas e convite do mapa

A parada abre um jogo; o convite no alto leva direto para a parada certa.

##### Quando usar

- **Usar:** Em toda biblioteca: um caminho com lugares, paradas e o desafio final no fim.
- **Não usar:** Lista de texto como primeira vista.

##### Como é

- **Partes:** Círculo com desenho, número, nome inteiro e três estrelas. Convite com o nome da parada e a seta.
- **Texto:** "Começar", "Continuar", "Jogar de novo". O nome da parada em até duas linhas, sem corte.
- **Para todos usarem:** Lida como "Parada 3, Onde guardar?, 2 de 3 estrelas".

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ilhas grandes, sem número. Zappy na parada de agora. |
| Explorador | Entra o número. O mapa pode crescer para baixo. |
| Construtor | Os lugares mostram "2 de 5". |
| Inventor | A parada mostra as três rodadas. |
| Arquiteto | Cenário mais leve. Entra "Todas as paradas", com busca. |
| Visionário | O mesmo mapa, com uma barra de progresso em cada lugar. |
| Realizador | O mesmo mapa, com busca e pendentes à vista. |

##### No código

- **Parte de:** `public/computacao-faisca` (desenho) e `faisca-mapa.tsx` (código)
- **Substitui:** Os 8 desenhos de mapa e a lista `library-step.tsx`

#### Pé do jogo

Fica embaixo de todo jogo, com os mesmos três botões nos mesmos lugares.

##### Quando usar

- **Usar:** Em todos os jogos das três matérias e no desafio final.
- **Não usar:** Dica no alto, Conferir com outro nome, botão só com desenho.

##### Como é

- **Partes:** Dica e Recomeçar à esquerda, Conferir à direita.
- **Texto:** Dica, Recomeçar, Conferir. Depois do acerto, "Próxima rodada" e "Próxima parada".
- **Para todos usarem:** Toda peça de arrastar também funciona tocando. O botão da ação nunca fica desligado: tocado antes da hora, ele diz o que falta.

##### O que muda por faixa

Só o tamanho. A ação fica sempre no pé, uma só: "Testar" no jogo que roda um plano, "Conferir" nos outros.

##### No código

- **Parte de:** GameStage (`faisca-game-stage.tsx`)
- **Substitui:** Os pés da Vila, de Finanças, de Matemática e das sete Computações

#### Fim do jogo e do mapa

Festeja e mostra o próximo passo.

##### Quando usar

- **Usar:** No fim de cada jogo, do mapa e do desafio final.
- **Não usar:** "Você concluiu esta atividade." sozinho na tela.

##### Como é

- **Partes:** Três estrelas, frase, Próxima parada, Voltar ao mapa e Jogar de novo.
- **Texto:** "Você fez o jogo todo!"
- **Para todos usarem:** O foco vai para o próximo passo.

##### O que muda por faixa

A festa diminui aos poucos. Do Visionário em diante aparece o resumo do que foi feito.

##### No código

- **Parte de:** `faisca-jogos.tsx`
- **Substitui:** As janelas de fim da Vila e das Computações e a tela genérica

### Ferramentas

#### Barra das ferramentas

É a mesma barra no Estúdio, no Pinta, no Molda e no Pensa, com cada coisa no seu lugar, da Faísca ao Visionário.

##### Quando usar

- **Usar:** Com uma criação aberta. O trabalho ocupa a tela toda, com as ferramentas nas bordas.
- **Não usar:** Opção flutuando por cima do desenho. Sobra vazia dos lados.

##### Como é

- **Partes:** Esquerda: Voltar, miniatura, nome, Guardado. Meio: comandos da ferramenta, como Carinhas. Direita: Apoios, ajuda, Desfazer e o último botão, que é Pronto! no Pinta, no Molda e no Pensa e Compartilhar no Estúdio.
- **Texto:** "Pronto!" termina no Pinta, no Molda e no Pensa. No Estúdio o último botão é "Compartilhar", que leva o jogo ao Mural.
- **Para todos usarem:** A ordem é a mesma nas quatro, também para o teclado.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Poucos botões, com a palavra. |
| Explorador | Entram Refazer e mudar o nome. |
| Construtor | Entram Plano, Versões e Conferir. |
| Inventor | Entram Registro e arquivos. |
| Arquiteto | Entra Decisões. O que não cabe vai para "Mais". |
| Visionário | Entram Proposta e Entrega. |
| Realizador | Não usa esta peça. As quatro ferramentas abrem na tela original, com a barra original delas. Função nova entra nela também. |

##### No código

- **Parte de:** FaiscaSceneBar (`FaiscaSceneWorkshop.tsx`)
- **Substitui:** EditorTopbar do Pinta e do Molda, as barras do Pensa e do Cenários

#### Selo de guardado

Mostra se a criação está guardada.

##### Quando usar

- **Usar:** Ao lado do nome, nas quatro ferramentas e nos avatares.
- **Não usar:** "Salvo", "Sincronizado" e outras palavras para a mesma coisa.

##### Como é

- **Partes:** Pílula com desenho e palavra. Quando falha, vira botão.
- **Texto:** "Guardado", "Guardando", "Guardado neste computador", "Não guardou. Tentar de novo".
- **Para todos usarem:** Avisa sem repetir a cada segundo.

##### O que muda por faixa

Só o tamanho. No Realizador, dentro das ferramentas vale o aviso original.

##### No código

- **Parte de:** `.pin-faisca-selo`
- **Substitui:** Os 9 desenhos e 4 textos de hoje

## Como levar ao app

Nada muda no app antes de a proposta ser aprovada. Depois, esta é a ordem que dá resultado mais cedo e evita retrabalho.

1. **Régua.** Completar `faixa-tokens.css` com as medidas novas da tabela (ouvir, ícone, parada, Zappy, cantos, letras, larguras).
2. **Peças no código.** Criar a biblioteca de componentes descrita em "O design system no código", com a trava nos testes.
3. **Consertos que a criança percebe já.** Voltar nos 15 mapas de Matemática; etapa da trilha abrindo o mapa; menu à vista nos jogos; desafio final na tela de jogo, sem a piscada; ícone preenchido; bico do balão; endereço novo das imagens do Zappy.
4. **Moldura.** Menu, cabeçalho e barra do celular nas sete faixas. O Mural entra no menu da Faísca, onde hoje não aparece.
5. **Personagens com a idade da faixa.** Hoje o app tem só Dedé e Debinha crianças, nas sete faixas. As artes de `public/ilustra` ganham uma versão por idade, e uma função única escolhe a versão pela faixa do perfil. Vale para jogos, simulados, personagem e quarto, festas e capas.
6. **Bibliotecas.** A barra e o pé, primeiro nas telas React. As caixas isoladas recebem a régua ao abrir.
7. **Aprender, curso e aula.** O caminho em todas as faixas e a página única de curso.
8. **Criar e ferramentas.** A galeria única e a barra das ferramentas, da Faísca ao Visionário. No Realizador, o Pensa passa a abrir na tela original, como já acontece com Estúdio, Pinta e Molda.
9. **Meu espaço, Mural, Recados, ajuda e Oficinas.**
10. **Esperas, avisos, festas e janelas** que ainda sobrarem.
11. **Limpeza.** Apagar as peças trocadas e as telas que nenhuma página abre.

Cada passo passa pela lista de acabamento, pelo celular e pelo tablet, e tem o desempenho medido antes e depois na staging.

### O design system no código

Hoje a mesma função tem vários componentes: o botão, o Voltar, a janela e o cabeçalho existem em versões da Faísca, do Explorador, do Arquiteto e das ferramentas. É por isso que cada tela nova inventa mais uma. O código passa a ter a mesma organização deste design system.

- **Um lugar só.** As peças ficam em `packages/ui/src/kids`, uma por ficha e com o mesmo nome da ficha. Os aplicativos, a `member-shell` e as ferramentas (Estúdio, Pinta, Molda, Pensa) importam de lá.
- **Variações fechadas.** Cada peça aceita só as variações da ficha, escritas no tipo. O botão, por exemplo, aceita os papéis da tabela de botões e nenhum outro. Não existe variação "Explorador" ou "Construtor".
- **A faixa entra pela régua.** O tamanho vem das medidas `--fx-*` lidas do `data-band` da página. A peça não pergunta em que faixa está, a não ser no que a ficha diz que muda de forma, como estrelas ou barra no alto da trilha.
- **As caixas isoladas das bibliotecas** (HTML, CSS e JavaScript em `public/`) usam um arquivo de estilo gerado a partir das mesmas peças. Ninguém copia o estilo à mão.
- **Trocar e apagar.** A tela que passa a usar a peça nova apaga a antiga na mesma entrega. A entrega só termina quando a busca pelo componente antigo não encontra mais nada.
- **Uma página de amostra** mostra todas as peças nas sete faixas, e as fotos dela são comparadas a cada mudança.
- **Trava nos testes.** O CI reprova cor escrita à mão, medida fora da régua, botão, janela ou Voltar feitos na própria tela e arquivo novo com nome de faixa. As exceções que ainda existem ficam numa lista que só pode diminuir.
- **Regra escrita** no `CLAUDE.md` do projeto: antes de criar uma peça, usar a que existe. Se faltar alguma, ela nasce primeiro no design system, nas sete faixas, e só depois na tela.
