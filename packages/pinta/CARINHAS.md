# Carinhas no Pinta e no Cena Viva

## Para criar um personagem

1. Abra um **personagem** de vetor ou pixel. Deixe espaço para o rosto. Se já desenhou olhos e boca, apague esses traços antes de colocar a carinha para evitar que apareçam em dobro.
2. Clique no ícone de rosto **Carinhas**. Escolha o estilo e toque no desenho no lugar onde fica o centro do rosto. Arraste ou use as setas do teclado. Ajuste o tamanho e o giro.
3. Teste as cinco expressões na fileira da prévia. **Detalhes** combina olhos, sobrancelhas, boca e cor. Em **Desenhar**, o traço substitui somente a expressão selecionada. **Usar estilo** recupera a expressão automática.
4. Clique em **Pronto**. Para retirar a camada sem apagar o desenho, reabra **Carinhas** e escolha **Tirar**. A edição inteira ocupa uma etapa do desfazer.
5. Use o personagem atualizado no Estúdio. Programe **Carinha** para feliz, triste, bravo ou surpreso. Ao voltar ao começo, o rosto fica normal. Um projeto que contém uma cópia antiga precisa receber a versão atualizada do personagem.

As poses usam a mesma posição, escala e inclinação de rosto. Ao desenhar uma segunda pose, mantenha a cabeça no mesmo lugar dentro do quadro. O movimento do personagem inteiro e o espelhamento no palco levam o rosto junto.

## Para manter a integração

- A criação fica disponível em todas as faixas, independentemente da instalação da extensão. A interface usa os tokens do host e o recurso de escuta nas duas primeiras faixas.
- O campo opcional `carinha` no personagem guarda os parâmetros e os traços. O formato editável é o do Pinta. A ponte para o Estúdio gera uma imagem com cinco conjuntos de quadros. Não trate o PNG como arquivo de autoria.
- O núcleo `@sistemazero/core/character-face` define o estilo, as opções e a ordem fixa dos conjuntos. `sprite.faceRows` indica as linhas de um conjunto. A ordem é normal, feliz, triste, bravo e surpreso. O primeiro conjunto continua utilizável por leitores que só reproduzem animações. Uma folha com carinhas não deve oferecer quatro poses novas.
- As expressões não afetam a área de colisão do corpo. Quadros pequenos são ampliados por fator inteiro na ponte para dar nitidez ao rosto. Os limites de transferência do Estúdio continuam valendo.
- O Cena Viva 2D recorta a pose na expressão ativa. Em 3D a textura da figura plana também depende da expressão. Um desenho sem configuração mantém a arte original e recebe um balão. Os personagens oficiais com expressões próprias continuam usando a arte do catálogo.
- Para os modelos nativos 3D, consulte o [guia do Molda](../molda/CARINHAS.md).

## Conferência

Crie duas poses com o corpo diferente, personalize uma emoção e mantenha as demais automáticas. Salve, reabra e teste no Cena Viva 2D e 3D. Confira a troca de pose, espelho, reinício e um desenho sem carinha no mesmo palco. Confira ainda a remoção e o desfazer, a cópia de segurança e o envio do personagem atualizado.

Para usar em código, veja [Carinhas no Studio Pro e em outras extensões](../studio/CARINHAS.md). A edição de sprites também está disponível no bloco de aula.
