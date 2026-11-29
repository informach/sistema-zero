# Passo a passo do projeto: Minha primeira peça

Extra do Construtor. Aqui estão as montagens das duas aulas: conhecer as ferramentas do Molda, fazer a sua peça e colocar a peça num jogo 3D. Você pode consultar quantas vezes quiser.

## 1. As ferramentas do Molda (Aula 1)

**Relembre:** No Molda, toda criação começa com peças. Cada ferramenta muda a peça escolhida: Mover troca o lugar, Girar vira a peça e Tamanho estica ou encolhe, sem mudar a forma. Nesta aula, você usa só as ferramentas da aba Modelar: Pintar, Animar e as outras ficam para depois.

1. Em Adicionar, clique numa forma: Caixa, Rampa, Cilindro, Bola ou Cone. A primeira aparece no meio da oficina; as outras aparecem ao lado da peça escolhida.
2. Mover: puxe uma das setas. Cada seta leva a peça para um lado: para os lados, para cima ou para a frente. Para pôr a peça em cima de outra, clique em Colocar em cima e depois na peça de baixo.
3. Girar: clique no + de uma linha (lado, altura, frente e fundo). Cada clique dá um quarto de volta: dois cliques no + da altura dão meia volta.
4. Tamanho: puxe uma alça. A peça fica mais alta, mais larga ou mais funda.
5. Cor: com a peça escolhida, escolha uma cor para ela.
6. A seta de voltar (Desfazer) volta o último passo. O Molda guarda sozinho cada mudança.

**Teste:** Adicione uma Caixa, use Mover, Girar e Tamanho e dê uma cor. Depois clique na seta de voltar (Desfazer) e veja a peça voltar.

**Se não funcionar:** Se uma ferramenta não mexer em nada, clique na peça para escolher. Se a peça sumir da vista, use Enquadrar para olhar o modelo inteiro.

## 2. Faça a sua peça (Aula 1)

**Relembre:** A sua peça pode ser o que você quiser: um foguete, um troféu, um robô, uma árvore. Ela vai para o jogo da próxima aula com o nome minha-peca.

1. Clique em Expandir, em cima do Molda, para ele ocupar a tela toda.
2. Em Adicionar, clique em Cilindro. Com Tamanho, deixe o cilindro alto e fino: é o corpo do foguete.
3. Em Adicionar, clique em Cone: ele aparece ao lado do corpo. Clique em Mover, em Colocar em cima e depois no corpo. Escolha o vermelho.
4. Adicione uma Bola, deixe pequena com Tamanho e leve para a frente do corpo: é a janela.
5. Adicione uma Rampa, deixe pequena e leve para um lado do pé do foguete. Clique em Duplicar. Em Girar, clique duas vezes no + da altura e leve a cópia para o outro lado.
6. Olhe o número de triângulos, acima da oficina. Se passar do limite, tire uma peça ou troque uma bola por uma caixa.
7. O Molda guarda sozinho cada mudança. Clique em Reduzir. Clique em Enviar meu modelo e confirme em Enviar.

**Teste:** A sua peça cabe no limite de triângulos, e aparece a mensagem Modelo enviado!

**Se não funcionar:** Se uma peça ficou torta, escolha a peça e use Mover, Girar ou Tamanho de novo. Se o envio não foi, clique em Enviar meu modelo de novo.

## 3. A peça em cima da base (Aula 2)

**Relembre:** A peça chega aos materiais do jogo com o nome minha-peca. Um bloco cria o objeto peca com esse modelo, outro coloca o objeto acima da base dourada, e a gravidade faz a peça cair e ficar apoiada na base, seja ela alta, baixinha ou larga.

1. Se quiser ver a peça, abra o menu de três pontinhos e depois Modelos 3D: a minha-peca está lá. Clique em Fechar.
2. Clique em Expandir, em cima do Estúdio. Encontre a área Ao iniciar e o bloco Colocar o objeto base.
3. Abra Jogo 3D, depois Objetos e depois Criar. Arraste Criar o objeto com o modelo para logo abaixo de Colocar o objeto base.
4. Clique em nave e escreva peca, sem cedilha. Clique em modelo e escolha minha-peca. Troque o tamanho 1 por 2.
5. Abra Jogo 3D, depois Objetos e depois Posição, giro e tamanho. Arraste Colocar o objeto para logo abaixo do bloco da peça.
6. Clique em caixa e escolha peca. Escreva 4 no x, 2 no y e -3 no z.
7. Encontre a área Enquanto estiver rodando e o bloco Mover heroi com gravidade, dentro de A cada quadro da cena.
8. Abra Jogo 3D, depois Movimento e depois Andar com o teclado. Arraste Mover com gravidade para logo abaixo do bloco do herói. Clique em jogador e escolha peca. Clique em chao e escolha base.

**Teste:** Clique em Rodar de novo: a sua peça cai e fica em cima da base dourada. Leve o herói até ela com as setas. Depois clique em Verificar projeto.

**Se não funcionar:** Se aparecer um cubo cinza no lugar da peça, confira se o modelo do bloco é minha-peca. Se minha-peca não estiver na lista, volte à aula anterior, clique em Enviar meu modelo e abra esta aula de novo. Se a peça ficar no ar, confira se o bloco da gravidade tem peca e base. Se a peça cair e sumir embaixo do chão, confira x 4 e z -3, com o menos.

## 4. Desafio extra: o herói acha a peça (Aula 2)

**Relembre:** Um encontro faz alguma coisa quando dois objetos se encostam. Aqui, quando o herói encosta na peça, a mensagem do canto muda.

1. Abra Jogo 3D, Encostar e Encostar de novo, e pegue Quando personagem encostar em. Arraste o bloco para a área Quando acontecer.
2. Clique em personagem e escolha heroi. Clique em chave e escolha peca.
3. Abra Jogo 3D, depois Placar, vida e telas, e depois Na tela. Arraste Escrever na tela para dentro do encontro.
4. Deixe o canto de cima, à esquerda, e escreva uma mensagem sua, como Achei a minha peça!

**Teste:** Clique em Rodar de novo e leve o herói até a peça: a mensagem do canto muda.

**Se não funcionar:** Se a mensagem não mudar, confira se os nomes do encontro são heroi e peca, e se o Escrever na tela está dentro do encontro. A peca também precisa cair com a gravidade até a base: no ar, o herói não alcança.

## Entrega

Na Aula 1, o Molda guarda sozinho cada mudança: clique em Reduzir, em Enviar meu modelo e confirme em Enviar. Quando aparecer Modelo enviado!, clique em Concluir aula. Na Aula 2, teste o jogo e clique em Verificar projeto. Corrija o que faltar, clique em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, siga para a próxima parte. Quer outra peça? Volte à Aula 1, mude a peça e clique em Enviar de novo: na próxima vez que você abrir a Aula 2, o jogo vem com a peça nova.
