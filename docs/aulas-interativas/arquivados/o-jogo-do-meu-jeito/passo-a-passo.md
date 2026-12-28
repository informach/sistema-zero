# Passo a passo do projeto: O Jogo do Meu Jeito

Extra do Construtor. Em oito aulas, a Nave Contra Asteroides fica do seu jeito: você desenha a nave e a pedra no Pinta, dentro da aula, e leva os desenhos para o jogo no Estúdio. A aparência muda; as regras continuam as mesmas. Você pode consultar quantas vezes quiser.

## Aula 1. Um jogo do seu jeito

### A experiência: A aparência e a regra

**A ideia:** Um jogo tem a aparência, que é o que você vê, e as regras, que dizem o que acontece. Trocar a nave, o cenário ou o título muda a aparência; a caixa, as vidas e a meta continuam as mesmas. Mudar uma regra, como a meta, muda o jogo.

**O que investigar:**

- Trocar a nave muda só a aparência
- A caixa de colisão é a mesma em todas as naves
- O título aparece só na tela de início
- Mudar a meta muda o jogo

### O cenário do seu jogo

**O que fazer:** Trocar o cenário do jogo por um dos outros três, sem mexer nas regras.

1. Clique em Expandir, em cima do Estúdio. Encontre a área Ao iniciar; se ela não estiver aparecendo, arraste um espaço vazio entre os blocos até ela aparecer.
2. Procure o bloco Pôr o cenário atrás de tudo.
3. Clique em cenario-aurora e escolha outro cenário: cenario-orbita, cenario-nebulosa ou cenario-estacao.

**Teste:**

- O jogo abre com o cenário novo.
- Depois do Enter, as pedras caem e a nave dispara como antes.

### O nome do seu jogo

**O que fazer:** Escrever o título do seu jogo na tela de início, no lugar de NAVE CONTRA ASTEROIDES.

1. Encontre a área Enquanto estiver rodando e siga até Se o estado do jogo é inicio.
2. No Escrever maior, em y 182, clique em NAVE CONTRA ASTEROIDES e escreva o nome do seu jogo. Ele não pode ficar vazio.

**Teste:**

- A abertura mostra o seu título.
- Depois do Enter, o título some e a partida funciona como antes: um laser por toque e as pedras nascendo.

## Aula 2. A sua nave em pixel art

### A experiência: A grade de pixels

**A ideia:** Pixel é cada quadradinho da grade. O espelho repete do outro lado o que você desenha, o balde de tinta pinta de uma vez uma área fechada e escapa por qualquer buraco da borda, e a nave ampliada fica maior, com os quadradinhos maiores, sem ficar mais lisa.

**O que investigar:**

- O espelho repete o traço do outro lado
- O balde pinta só dentro da forma fechada
- Com um buraco na borda, a tinta escapa
- Ampliada, a nave fica maior, não mais lisa

### A borda da nave com o espelho

**O que fazer:** Desenhar a borda da nave com o Lápis e o Espelho lado a lado, fechada, deixando as quatro linhas de baixo vazias.

1. Se aparecer a janela Dicas rápidas, clique em Entendi!. Clique em Expandir, em cima do Pinta.
2. Na faixa Spritesheet, embaixo, deixe o quadro 1 da animação voando escolhido.
3. Clique no Espelho lado a lado, na caixa de ferramentas.
4. Clique no Lápis, escolha uma cor escura e desenhe a borda de metade da nave, do bico até a asa: o espelho faz a outra metade.
5. Feche a borda embaixo da nave. Deixe as quatro linhas de baixo da grade vazias.
6. Errou um quadradinho? Use a Borracha.

**Ferramentas do Pinta:** Espelho lado a lado, Lápis, Borracha.

**Teste:**

- A borda está fechada, sem buracos, e as quatro linhas de baixo estão vazias.

### As cores da nave com o balde

**O que fazer:** Pintar o corpo da nave com o Balde de tinta e fazer a janela com o Retângulo.

1. Clique no Balde de tinta, escolha a cor do corpo e clique dentro da nave.
2. Se a tinta escapar, clique em Desfazer, feche o buraco da borda com o Lápis e use o balde de novo.
3. Clique no Retângulo, escolha outra cor e desenhe a janela no meio do corpo.

**Ferramentas do Pinta:** Balde de tinta, Retângulo, Lápis.

**Teste:**

- O corpo está todo pintado, e o lado de fora da nave continua vazio.

### Um toque de luz

**O que fazer:** Pegar a cor da nave com o Conta-gotas e pintar a luz com um tom mais claro, com o Lápis ou a Linha.

1. Clique no Conta-gotas e clique no corpo da nave.
2. Escolha um tom mais claro dessa cor e, com o Lápis, pinte uma faixa de luz no alto das asas.
3. Se quiser, use a Linha para um risco reto de luz no corpo.

**Ferramentas do Pinta:** Conta-gotas, Lápis, Linha, Espelho lado a lado.

**Teste:**

- A nave tem uma luz mais clara, e a borda continua escura.

### Confira e envie a nave

**O que fazer:** Conferir as quatro linhas de baixo vazias, subir a nave com Selecionar e mover se precisar, e enviar o desenho.

1. Conte as quatro linhas de baixo da grade: elas ficam vazias.
2. Se a nave encostou nelas, clique em Selecionar e mover, marque a nave inteira e arraste para cima. Clique fora para soltar.
3. Clique em Reduzir. Depois clique em Enviar meu desenho, em cima do Pinta, e confirme em Enviar.

**Ferramentas do Pinta:** Selecionar e mover.

**Teste:**

- As quatro linhas de baixo estão vazias, e aparece a mensagem Desenho enviado!

## Aula 3. O motor que pulsa

### A experiência: Os quadros da animação

**A ideia:** Uma animação é uma sequência de quadros que passam bem rápido. Quadros iguais não mostram movimento; uma mudança pequena, como o fogo do motor, faz o desenho pulsar; mudar a nave inteira de lugar faz a nave tremer. Mais quadros por segundo deixam a animação mais rápida.

**O que investigar:**

- Com quadros iguais, nada se mexe
- Uma mudança pequena faz o motor pulsar
- Mudar a nave inteira faz a nave tremer
- Mais quadros por segundo, animação mais rápida

### O fogo do quadro 1

**O que fazer:** Desenhar o fogo curto do motor no quadro 1, com o Lápis, em duas das quatro linhas vazias.

1. O Pinta abre com a nave da aula passada. Clique em Expandir.
2. Na faixa Spritesheet, deixe o quadro 1 da animação voando escolhido.
3. Clique no Lápis e desenhe, em laranja, um fogo curto embaixo do motor, com duas linhas de altura. Pinte o meio de amarelo.

**Ferramentas do Pinta:** Lápis.

**Teste:**

- O quadro 1 tem um fogo curto, e as duas últimas linhas da grade continuam vazias.

### O quadro 2 com o Fantasma

**O que fazer:** Trocar o quadro 2 vazio por uma cópia do quadro 1 e, com o Fantasma, deixar só o fogo mais comprido.

1. Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro.
2. Clique no quadro 1 e em Duplicar quadro: o quadro 2 novo é uma cópia do 1.
3. Com o quadro 2 escolhido, clique em Fantasma do quadro anterior.
4. Com o Lápis, deixe o fogo do quadro 2 mais comprido, nas quatro linhas. Não mexa no corpo da nave.

**Ferramentas do Pinta:** Apagar quadro, Duplicar quadro, Fantasma do quadro anterior, Lápis.

**Teste:**

- Os dois quadros têm a mesma nave; só o fogo do quadro 2 é mais comprido.

### O ritmo do motor

**O que fazer:** Tocar a Prévia, conferir que só o fogo pulsa, escolher a Velocidade e enviar o desenho.

1. Na Prévia, clique em Reproduzir e confira que só o fogo pulsa.
2. Se quiser, clique em Configurações da animação e mude a Velocidade.
3. Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar: o desenho fica guardado com o nome minha-nave, para a Aula 6.

**Ferramentas do Pinta:** Prévia, Reproduzir, Configurações da animação, Velocidade.

**Teste:**

- Na Prévia, o motor pulsa e a nave fica parada.
- Aparece a mensagem Desenho enviado!

## Aula 4. Um asteroide com formas

### A experiência: Formas de vetor

**A ideia:** No vetor, o desenho é feito de formas com pontos ligados por linhas ou curvas. Um ponto suave arredonda o canto. Fechar o caminho é o que fecha o contorno: com o caminho aberto, a cor de dentro continua, mas a linha da borda não dá a volta inteira. O preenchimento pinta o lado de dentro e o contorno a borda, e o vetor ampliado continua com a borda lisa.

**O que investigar:**

- Um ponto suave arredonda o canto
- Fechar o caminho é o que fecha o contorno
- Preenchimento é dentro, contorno é a borda
- Ampliado, o vetor continua liso

### A forma da pedra com a Caneta

**O que fazer:** Marcar os pontos da pedra com a Caneta, na parte de baixo do quadro, e fechar a forma no ponto do começo.

1. Se aparecer a janela Dicas rápidas, clique em Entendi!. Clique em Expandir.
2. Clique no Preenchimento, o quadradinho cheio embaixo da caixa de ferramentas, e escolha a cor da pedra. Deixe o Contorno escuro.
3. Clique na Caneta e marque uns oito pontos em volta da pedra, na parte de baixo do quadro.
4. Clique de novo no ponto do começo para fechar a forma.

**Ferramentas do Pinta:** Preenchimento, Contorno, Caneta.

**Teste:**

- A pedra está fechada, com a cor de dentro, e a parte de cima do quadro está livre.

### Curvas na pedra

**O que fazer:** Arredondar alguns cantos da pedra com Editar os pontos e Ponto suave.

1. Clique em Editar os pontos e clique na pedra.
2. Escolha um ponto e clique em Ponto suave, na barra de cima. Faça o mesmo em alguns pontos, não em todos.
3. Arraste pontos para fora ou para dentro para mudar a forma. Se o quadro ficar grande demais, clique em Ajustar.

**Ferramentas do Pinta:** Editar os pontos, Ponto suave, Ajustar.

**Teste:**

- A pedra tem curvas e algumas pontas, e continua fechada, com a cor de dentro.

### As crateras da pedra

**O que fazer:** Desenhar as crateras com o Círculo, num tom mais escuro e sem contorno, e enviar o desenho.

1. Clique em Selecionar e num lugar vazio do quadro para soltar a seleção.
2. Clique no Círculo e escolha, no Preenchimento, um tom mais escuro. No Contorno, escolha Sem cor.
3. Desenhe três crateras de tamanhos diferentes dentro da pedra.
4. Para mover uma cratera, use Selecionar. Se quiser, faça uma lasca com a Caneta: três pontos, fechando no ponto do começo.
5. Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar.

**Ferramentas do Pinta:** Selecionar, Círculo, Contorno, Sem cor, Caneta.

**Teste:**

- A pedra tem três crateras escuras, sem contorno, e a parte de cima do quadro continua livre.
- Aparece a mensagem Desenho enviado!

## Aula 5. Chamas atrás, crateras que mudam

### A experiência: Camadas e crateras

**A ideia:** As formas ficam empilhadas: a de cima da lista Camadas aparece na frente, e a chama levada para o fundo fica atrás da pedra. Numa animação, mudar só os detalhes (crateras e pontas das chamas) dá vida à pedra; mudar a pedra inteira de lugar faz a pedra pular.

**O que investigar:**

- A forma do alto da lista aparece na frente
- A chama no fundo fica atrás da pedra
- Mudar só os detalhes faz a pedra viver
- Mudar a pedra inteira faz a pedra pular

### A chama atrás da pedra

**O que fazer:** Desenhar a chama com a Caneta e levar a chama para o fundo da pilha, atrás da pedra, com o painel Camadas.

1. O Pinta abre com a pedra da aula passada. Clique em Expandir.
2. Clique na Caneta. No Preenchimento, escolha laranja; no Contorno, Sem cor.
3. Marque os pontos de uma chama com três pontas, saindo de cima da pedra, e feche no ponto do começo.
4. Com a chama escolhida, clique em Levar bem para o fundo, na barra de cima: no painel Camadas, ela vai para o fim da lista. No celular, abra Cores e camadas, embaixo do desenho, e arraste a chama para o fim da lista Camadas.
5. Se quiser uma chama amarela menor, clique em Selecionar e num lugar vazio do quadro para soltar a seleção. Depois escolha o amarelo, desenhe com a Caneta, leve a amarela para o fundo e clique em Uma camada para a frente.

**Ferramentas do Pinta:** Caneta, Preenchimento, Sem cor, Camadas, Levar bem para o fundo, Selecionar, Uma camada para a frente.

**Teste:**

- A chama aparece atrás da pedra, e a pedra cobre a ponta de baixo da chama.

### O quadro 2 da pedra

**O que fazer:** Trocar o quadro 2 vazio por uma cópia do quadro 1 e mudar só as crateras e as pontas das chamas.

1. Na faixa Spritesheet, clique no quadro 2, que está vazio, e em Apagar quadro. Clique no quadro 1 e em Duplicar quadro.
2. No quadro 2 novo, clique em Fantasma do quadro anterior.
3. Com Selecionar, arraste cada cratera um pouquinho para o lado.
4. Com Editar os pontos, puxe as pontas da chama um pouco para cima. Não mexa na pedra inteira.

**Ferramentas do Pinta:** Apagar quadro, Duplicar quadro, Fantasma do quadro anterior, Selecionar, Editar os pontos.

**Teste:**

- No quadro 2, a pedra está no mesmo lugar; só as crateras e as pontas mudaram.

### O ritmo da pedra

**O que fazer:** Tocar a Prévia, conferir que a pedra não pula e enviar o desenho, que vai para o jogo como minha-pedra.

1. Na Prévia, clique em Reproduzir: as crateras e as chamas mexem, e a pedra fica no lugar.
2. Se a pedra pular, volte ao quadro 2 e arraste a pedra de volta, com o Fantasma ligado.
3. Clique em Reduzir. Depois clique em Enviar meu desenho e confirme em Enviar: o desenho fica guardado com o nome minha-pedra, para a Aula 7.

**Ferramentas do Pinta:** Prévia, Reproduzir, Fantasma do quadro anterior.

**Teste:**

- Na Prévia, a pedra anima sem pular.
- Aparece a mensagem Desenho enviado!

## Aula 6. A sua nave no jogo

### A experiência: A folha de quadros

**A ideia:** O Pinta manda a animação para o jogo como uma folha de quadros: os quadros lado a lado numa imagem só. Sem recortar, a nave aparece espremida; recortada no tamanho de um quadro (32 por 32), aparece inteira; num tamanho errado, sai cortada. A animação passa os quadros, e a caixa de colisão da nave continua a mesma.

**O que investigar:**

- Como imagem simples, as duas naves aparecem espremidas
- Com o quadro de 32, cada quadro tem uma nave inteira
- Com o tamanho errado, os cortes saem errados
- Animar troca os quadros, e o fogo pulsa
- A caixa de colisão fica do mesmo tamanho com qualquer desenho

### A sua nave no lugar da nave

**O que fazer:** Trocar a imagem do sprite nave por minha-nave, o seu desenho, com o mesmo tamanho e a mesma caixa.

1. Se quiser ver o desenho, abra o menu de três pontinhos e Imagens, e role até o fim: a minha-nave tem o selo Seu desenho da aula. Clique em Fechar.
2. Clique em Expandir. Encontre a área Ao iniciar e procure o bloco Criar sprite nave.
3. Se o jogo cobrir o fim do bloco, clique no menu de três pontinhos e em Mostrar o jogo, para esconder o jogo. Depois de trocar, faça o mesmo para ele voltar.
4. Clique em nave-falcao-azul e escolha minha-nave. Largura 56 e altura 64 continuam.

**Teste:**

- A nave aparece com o seu desenho, ainda espremida, e voa até a borda direita.
- O bloco Usar área de colisão de 75% da nave continua logo abaixo.

### A folha de quadros da nave

**O que fazer:** Carregar a folha folhaNave da imagem minha-nave, com quadros de 32 por 32, o tamanho de um quadro do desenho.

1. Em Ao iniciar, logo abaixo de Usar área de colisão de 75% da nave: Carregar folha de quadros (Jogo 2D → Sprites → Animação).
2. No nome, escreva folhaNave. Na imagem, escolha minha-nave. Os quadros ficam com 32 por 32.

**Teste:**

- O jogo continua igual: a folha só fica preparada.

### A nave animada

**O que fazer:** Animar a nave com a folha folhaNave, do quadro 0 ao 1, conservando a caixa de colisão de 75%.

1. Logo abaixo de Carregar folha de quadros folhaNave: Animar sprite (Jogo 2D → Sprites → Animação).
2. Troque heroi por nave e andar por folhaNave. Na animação, escolha voando: os quadros ficam do 0 ao 1.

**Teste:**

- A nave aparece inteira, no tamanho de sempre, com o motor pulsando.
- A nave voa até a borda, dispara um laser por toque, e as pedras nascem só depois do Enter.

## Aula 7. As suas pedras nascem animadas

### A experiência: Pedras que nascem animadas

**A ideia:** Há dois relógios: o de nascer decide quantas pedras aparecem, e a velocidade da animação decide quantos desenhos por segundo cada pedra mostra. Cada pedra nova precisa ganhar a animação, e a caixa de 100% é a pedra inteira, seja qual for o desenho.

**O que investigar:**

- O relógio de nascer muda quantas pedras aparecem
- A velocidade da animação muda o ritmo das crateras e das chamas
- Cada pedra precisa ganhar a animação
- A caixa de 100% é a pedra inteira

### A folha de quadros da pedra

**O que fazer:** Carregar a folha folhaPedra da imagem minha-pedra, com quadros de 64 por 64.

1. Clique em Expandir. Em Ao iniciar, logo abaixo de Animar sprite nave: Carregar folha de quadros (Jogo 2D → Sprites → Animação).
2. No nome, escreva folhaPedra. Na imagem, escolha minha-pedra. Nos quadros, troque os dois 32 por 64.

**Teste:**

- O jogo continua igual: a folha da pedra só fica preparada.

### A sua pedra no relógio

**O que fazer:** No relógio de 1,5 segundo, criar cada pedra com o nome pedra e a imagem minha-pedra, em 48 por 48.

1. Em Enquanto estiver rodando, siga até o relógio A cada 1.5 segundos. Dentro do Se jogando, no bloco No grupo asteroides criar um sprite, escreva pedra depois de chamado.
2. Se o jogo cobrir o fim do bloco, clique no menu de três pontinhos e em Mostrar o jogo, para esconder o jogo. Depois de trocar, faça o mesmo para ele voltar.
3. No fim do bloco, troque asteroide-rocha-lunar por minha-pedra. Largura e altura continuam 48.

**Teste:**

- Só depois do Enter as pedras nascem, com o seu desenho, ainda espremidas.

### A pedra nasce animada

**O que fazer:** Logo depois de criar a pedra, animar pedra com a folha folhaPedra, do quadro 0 ao 1.

1. Logo abaixo do bloco que cria a pedra, no mesmo Se jogando: Animar sprite (Jogo 2D → Sprites → Animação).
2. Troque heroi por pedra e andar por folhaPedra. Na animação, escolha chamas: os quadros ficam do 0 ao 1.

**Teste:**

- Cada pedra nasce animada, no tamanho de sempre, só depois do Enter.

### A caixa da pedra

**O que fazer:** Dar a cada pedra a área de colisão de 100%: a pedra inteira, de 48 por 48, seja qual for o desenho.

1. Logo abaixo de Animar sprite pedra, no mesmo Se jogando: Usar área de colisão (Jogo 2D → Colisões → Área de contato).
2. Troque 80 por 100 e jogador por pedra.

**Teste:**

- Os tiros acertam as suas pedras, e uma pedra que bate tira uma vida.
- A nave continua animada, com a caixa de 75%, e voa até a borda.

## Aula 8. Teste e compartilhe

### A experiência: A versão publicada

**A ideia:** Publicar no Mural guarda uma cópia do jogo daquele instante. Mudar o projeto depois não muda o Mural; para atualizar a cópia, envie a versão nova à equipe e compartilhe de novo. Por isso, vale testar a partida inteira antes de publicar.

**O que investigar:**

- Compartilhar guarda uma cópia do jogo daquele instante
- Mudar o projeto não muda o Mural
- Enviar a versão nova e compartilhar de novo atualiza o Mural
- A partida inteira mostra se tudo funciona junto

### A descrição do seu jogo

**O que fazer:** Trocar a descrição para leitor de tela pela do seu jogo, falando da sua nave e das suas pedras.

1. Encontre a área Ao iniciar e procure o bloco Descrever o jogo para leitor de tela.
2. Clique no texto e, no lugar da descrição antiga, da Nave Contra Asteroides, escreva como é o seu jogo: o nome, a sua nave, as suas pedras e como se joga.

**Teste:**

- A descrição fala da sua nave e das suas pedras, com o nome do seu jogo.

### A partida inteira

**O que fazer:** Escrever a frase da vitória e testar a partida inteira: a abertura parada, a partida, um resultado e o recomeço.

1. Encontre a área Enquanto estiver rodando e siga até Se o estado do jogo é vitoria.
2. No Escrever do meio, em y 232, troque Boa viagem, comandante! pela sua frase da vitória.
3. Clique em Rodar de novo e teste: antes do Enter nada se mexe; na partida, a sua nave anima, dispara e as suas pedras nascem animadas; jogue até um resultado e aperte Enter.

**Teste:**

- A abertura espera o Enter, com zero acertos, três vidas e meta 20.
- Na partida, a nave voa até a borda, cada Espaço cria um laser e as pedras nascem animadas.
- Depois do resultado, o Enter volta à abertura.

### Mostre o seu jogo, se quiser

**O que fazer:** Seu projeto já foi enviado! Se quiser, compartilhe o jogo no Mural e copie o link para mostrar à sua família. Você também pode continuar a jornada sem publicar. Quando terminar, clique em Concluir aula.

1. Opcional: clique em Compartilhar, confira o título e a descrição, gere e confira a capa.
2. Se quiser publicar, clique em Publicar e espere a confirmação. Copie o link de jogar para mostrar a quem você escolher.
3. Mudou o jogo depois? Envie a versão nova à equipe e compartilhe de novo: o Mural guarda a cópia do jogo enviado quando você publicou.
4. Quando terminar de compartilhar, feche a janela e clique em Concluir aula. Se preferir não publicar, é só clicar em Concluir aula.

**Teste:**

- O projeto já foi enviado na parte anterior; compartilhar não é uma nova entrega nem uma condição para concluir.

## Entregas

Nas Aulas 2 a 5, a última parte de desenho envia o desenho: clique em Reduzir, em Enviar meu desenho e confirme em Enviar. Os envios das Aulas 3 e 5 levam a nave e a pedra para o jogo, com os nomes minha-nave e minha-pedra. Nas Aulas 1, 6, 7 e 8, a última montagem envia o projeto: clique em Verificar projeto, corrija o que faltar e, quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar. Depois de cada envio vem o quiz da aula: escolha uma resposta, veja a cena e a explicação e, quando terminar, clique em Concluir aula. Na Aula 8, o quiz termina na Próxima parte: o compartilhar, opcional, vem antes do Concluir aula.
