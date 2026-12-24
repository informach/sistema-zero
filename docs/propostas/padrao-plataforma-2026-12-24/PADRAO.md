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

## O que muda em cada faixa

Cada faixa tem tudo da anterior. A lista mostra só os detalhes que entram ou saem.

### Faísca, 5 e 6 anos

É a base de todas.

- Tudo tem Ouvir com a palavra, e cada tela pede uma coisa por vez.
- Figuras fazem o papel das frases. Falar vem antes de escrever.
- Menu com cinco itens: Início, Aprender, Criar, Mural e Meu espaço.
- O Mural é para ver, jogar, tocar em "Gostei!" e mandar um recadinho escolhendo uma figura. Para mostrar um jogo, a criança chama um adulto.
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
- A aula mostra "Parte 2 de 5", e a resposta vem com explicação.
- Nas ferramentas entram Plano, Versões e Conferir; nas galerias, filtros e a vista em tabela.
- Nas bibliotecas entra o caderno. A abertura do jogo aparece só na primeira vez.

### Inventor, 11 e 12 anos

- Entram Oficinas no menu e Meu diário no Meu espaço.
- Nas ferramentas entram Registro e arquivos.
- A parada mostra as três rodadas, e a data mostra a hora.

### Arquiteto, 13 e 14 anos

- A tela fica mais densa e os números da semana ficam no pé do menu.
- O Ouvir sai da tela e volta para quem liga "Botão para ouvir" em Apoios. "Chamar um adulto" não aparece mais.
- Esperas e festas passam da tela cheia para um cartão. As janelas ficam sem figura.
- Nas ferramentas entra Decisões. No mapa entra "Todas as paradas", com busca.
- O certificado ganha "Copiar link".

### Visionário, 15 a 17 anos

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- Entram Proposta, Entrega e o portfólio. Cada lugar do mapa mostra uma barra de progresso.

### Realizador, 18 anos ou mais

- O visual é o do Arquiteto: o mesmo menu, as mesmas cores, o mesmo relevo e o Zappy.
- O mapa tem busca e pendentes à vista.
- "Para o adulto" vira "Meu registro".
- As quatro ferramentas (Estúdio, Pinta, Molda e Pensa) são as originais, com a galeria original, sem personalização de faixa. Toda função nova das ferramentas entra nelas também.

### A régua

Medidas em pixels. "Botões maiores", em Apoios, usa os tamanhos da faixa anterior; na Faísca, 84 e 96.

| Medida | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Botão, Voltar, Fechar e linha do menu | 68 | 58 | 52 | 50 | 44 | 44 | 44 |
| Botão principal da tela | 84 | 70 | 62 | 58 | 52 | 50 | 48 |
| Ouvir e abas | 56 | 50 | 46 | 44 | 44 | 44 | 44 |
| Quadrado colorido com ícone | 52 | 44 | 38 | 36 | 32 | 32 | 30 |
| Ícone dentro do botão | 28 | 26 | 24 | 22 | 20 | 20 | 20 |
| Parada do mapa e convite "Continuar" | 96 | 84 | 76 | 72 | 64 | 62 | 60 |
| Selo da etapa e baú, na trilha | 112 | 96 | 88 | 84 | 76 | 74 | 72 |
| Selo da etapa de agora | 144 | 112 | 104 | 98 | 90 | 88 | 86 |
| Distância de uma etapa à outra no caminho | 260 | 228 | 210 | 198 | 184 | 180 | 176 |
| Zappy ao lado do balão | 118 | 100 | 84 | 72 | 60 | 56 | 52 |
| Canto do botão | 22 | 18 | 16 | 15 | 14 | 14 | 14 |
| Canto do cartão | 28 | 26 | 24 | 22 | 20 | 20 | 20 |
| Canto da janela | 36 | 32 | 28 | 26 | 22 | 22 | 22 |
| Altura do degrau | 5 | 5 | 4 | 4 | 4 | 4 | 4 |
| Espessura da linha | 2 | 2 | 2 | 2 | 1,5 | 1,5 | 1,5 |
| Espaço entre blocos da página | 30 | 28 | 26 | 24 | 22 | 21 | 20 |
| Margem da página no computador | 52 | 48 | 44 | 40 | 40 | 38 | 36 |
| Largura do menu | 276 | 268 | 260 | 252 | 240 | 236 | 232 |
| Largura da janela | 880 | 736 | 680 | 640 | 600 | 600 | 600 |
| Título da página | 56 | 48 | 44 | 42 | 38 | 36 | 34 |
| Título de parte da página | 36 | 32 | 28 | 26 | 24 | 23 | 22 |
| Nome no cartão | 24 | 22 | 21 | 20 | 19 | 19 | 18 |
| Texto | 20 | 19 | 18 | 17 | 16 | 16 | 16 |
| Texto de apoio | 18 | 17 | 16 | 15 | 15 | 15 | 15 |
| Letra do botão | 22 | 20 | 18 | 17 | 17 | 17 | 16 |
| Letra do botão principal | 28 | 24 | 21 | 19 | 18 | 18 | 17 |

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
| Pôr no Mural | Publicar, Compartilhar, Colocar no Mural |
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
4. Dedé e Debinha nas cenas, no lugar de criança genérica.
5. A mesma voz do começo ao fim. Sem a voz do Zappy pronta, não há Ouvir.
6. Um desenho para cada significado.
7. Texto inteiro: sem corte, sem reticências no nome de parada, aula ou criação.
8. Alvo de 44 ou mais.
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
2. A pergunta "Quem vai criar hoje?", com Ouvir
3. O rosto e o nome de cada pessoa
4. Entrar com o código e pedir ajuda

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

- O número secreto
- O número secreto não é esse
- Entrar com o código
- O código não serviu
- Ajuda para entrar
- Um jogo que não abriu

Eles estão desenhados no canvas de cada faixa.

### Início

Mostrar por onde continuar e o que já foi feito.

#### De cima para baixo

1. Alto: "Oi, nome!", Ouvir, números e Apoios
2. Destaque com a aula de agora e um botão amarelo
3. Seu dia: dias seguidos, missões e liga
4. Minhas criações, com "Ver todas"
5. Uma novidade
6. O aviso de que a família acompanha

#### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Sem números no alto e sem missões. Uma figura grande por parte. |
| Explorador | Entram dias seguidos, moedas, missões e liga. |
| Construtor | Entram a frase embaixo do nome, o nome das partes da aula e "Ver o curso". |
| Inventor | Quatro criações na fileira. Em dia de oficina, o convite fica acima de tudo. |
| Arquiteto | O dia vira a semana, com meta. O destaque passa para um cartão branco, os números descem para o pé do menu e entra "Quer ir além?". |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto, sem o aviso da família. |

#### Regras

- Só um botão amarelo na página: o de continuar.
- Se uma parte não vier, o recado fica no lugar dela e o resto funciona.

#### Outros estados desta página

- Início, na primeira vez
- Início, com tudo feito
- Início, quando uma parte não veio
- Início, em dia de oficina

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

- **Parte de:** `explorador/pagina.tsx` (VoltarPara) com a receita de `.sz-apoios__fechar`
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

- **Partes:** Voltar (se houver), título, Ouvir; à direita, os números ou uma ação, e Apoios.
- **Texto:** O título é o mesmo nome que está no menu ou na porta que levou até ali.
- **Para todos usarem:** Um título principal por página.

##### O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ouvir com a palavra. Sem frase embaixo. |
| Explorador | Entram os números à direita (dias e moedas). |
| Construtor | Ouvir vira só o desenho. Entra uma frase curta embaixo do título. |
| Inventor | Igual ao Construtor. |
| Arquiteto | O Ouvir sai da tela e volta com "Botão para ouvir" em Apoios. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

##### No código

- **Parte de:** `explorador/pagina.tsx` (LinhaDoTopo)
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

- **Usar:** Amarelo segue. Verde termina. Azul tenta de novo. Branco é a outra escolha. Marinho chama um adulto. Vermelho tira ou para.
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

- **Usar:** Para cada assunto da página.
- **Não usar:** Cartão dentro de cartão.

##### Como é

- **Partes:** Fundo branco, linha e degrau.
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

- **Partes:** Foto, nome, quando foi mexido, mais opções. No Mural: quem fez, Jogar e coração.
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

- **Usar:** No quiz, no desafio final, no simulado, ao pedir ajuda e ao contar que algo incomodou.
- **Não usar:** Para arrastar peças.

##### Como é

- **Partes:** Figura ou letra e um texto curto. A escolhida ganha contorno azul e fundo claro.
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

### Fala e personagens

#### Balão de fala

Mostra uma fala curta do Zappy ou de alguém da família.

##### Quando usar

- **Usar:** Instrução, convite e resposta, sempre com o personagem ao lado.
- **Não usar:** Para texto comum, aviso de erro ou lista.

##### Como é

- **Partes:** Personagem, caixa e bico. O bico continua a caixa: mesma cor, mesma linha.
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

Helena, Júlio, Dedé e Debinha aparecem em flat 2D, com o mesmo rosto em toda a plataforma.

##### Quando usar

- **Usar:** Nas cenas de jogos, histórias, festas, ajuda e Recados.
- **Não usar:** Criança genérica no lugar de Dedé e Debinha. A Vivi não aparece no Kids.

##### Como é

- **Partes:** Rosto redondo para Recados e ajuda; corpo inteiro nas cenas.
- **Texto:** Helena ensina e responde. Júlio mostra a oficina. Dedé e Debinha brincam junto.
- **Para todos usarem:** Nas cenas com sentido, a descrição diz quem é e o que faz.

##### O que muda por faixa

Iguais nas sete. Do Arquiteto em diante aparecem menos.

##### No código

- **Parte de:** `public/ilustra` e as artes da proposta
- **Substitui:** Bia, Lia, Téo e as outras crianças desenhadas dentro dos jogos

### Avisos e janelas

#### Janela

Pede uma decisão ou mostra algo curto sem sair da tela.

##### Quando usar

- **Usar:** Confirmar, escolher, comprar, dar nome.
- **Não usar:** Para ler muito, para formulário longo (é página) ou para festa.

##### Como é

- **Partes:** Figura, título, frase, Fechar e até dois botões. No celular os botões ocupam a largura.
- **Texto:** O botão de sair é sempre "Agora não". Apagar diz o que vai sumir e se dá para trazer de volta.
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

- **Parte de:** ExploradorRecado (`explorador/pagina.tsx`) e EstadoDaLista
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

- **Parte de:** `faixa/esperas.tsx`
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
- **Para todos usarem:** Toda peça de arrastar também funciona tocando.

##### O que muda por faixa

Só o tamanho. O jogo que roda algo tem "Testar" no palco, e o Conferir continua no pé.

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

- **Partes:** Esquerda: Voltar, miniatura, nome, Guardado. Meio: comandos da ferramenta, como Carinhas. Direita: Apoios, ajuda, Desfazer e Pronto!.
- **Texto:** "Pronto!" termina, nas quatro ferramentas.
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
5. **Bibliotecas.** A barra e o pé, primeiro nas telas React. As caixas isoladas recebem a régua ao abrir.
6. **Aprender, curso e aula.** O caminho em todas as faixas e a página única de curso.
7. **Criar e ferramentas.** A galeria única e a barra das ferramentas, da Faísca ao Visionário. No Realizador, o Pensa passa a abrir na tela original, como já acontece com Estúdio, Pinta e Molda.
8. **Meu espaço, Mural, Recados, ajuda e Oficinas.**
9. **Esperas, avisos, festas e janelas** que ainda sobrarem.
10. **Limpeza.** Apagar as peças trocadas e as telas que nenhuma página abre.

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
