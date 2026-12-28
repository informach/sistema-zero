# Passo a passo do projeto: A Tartaruga

Extra do Construtor. Aqui estão as montagens das duas aulas: ler e mudar a estrela da tartaruga e montar o seu spinner, nos blocos com o código Python junto. Você pode consultar quantas vezes quiser.

## 1. Leia o programa da estrela (Aula 1)

**Relembre:** No modo Ponte, o Estúdio mostra os blocos e o código Python do mesmo programa. Cada bloco de comando é uma linha: mudou o bloco, a linha muda junto.

1. Bibliotecas: usar o módulo turtle traz as ferramentas da tartaruga (import turtle).
2. Configurações: os blocos guardar PONTAS, TAMANHO e COR são os ajustes do desenho. O nome em letras maiúsculas avisa que é um ajuste.
3. Ao iniciar: nova tartaruga cria a tartaruga, com a forma de tartaruga, e guarda ela com o nome t (t = turtle.Turtle(shape="turtle")).
4. Cores da caneta e do preenchimento deixa a linha da cor de COR (t.color), e espessura da caneta deixa a linha mais grossa (t.pensize(3)).
5. O repetir roda PONTAS vezes o que está dentro dele: andar para frente TAMANHO passos (t.forward) e virar à direita (t.right).
6. A virada é a conta 180 menos 180 dividido por PONTAS. Com 5 pontas, são 144 graus.
7. Manter a janela aberta (turtle.done()) deixa o desenho na tela.

**Teste:** Clique em Rodar de novo, no alto do Estúdio: a tartaruga desenha a estrela dourada de 5 pontas.

**Se não funcionar:** Se o modo não for Ponte, clique em Ponte, no alto do Estúdio. Se a tartaruga não desenhar, clique em Rodar de novo mais uma vez.

## 2. Mude a estrela (Aula 1)

**Relembre:** Os ajustes de Configurações mudam o desenho inteiro: o repetir e a virada usam PONTAS. Com um número ímpar maior que 5, a estrela fecha certinho.

1. Clique em Expandir, em cima do Estúdio, e confira se o modo é Ponte.
2. Clique no 5 do bloco guardar PONTAS e escreva um número ímpar maior que 5, como 7 ou 9. Clique fora do bloco: a linha PONTAS do Python muda junto.
3. Se quiser, clique no gold do bloco guardar COR e escreva outra cor em inglês, como deeppink (rosa forte), red (vermelho) ou green (verde). O Python só entende o nome em inglês.
4. Abra Turtle e depois Caneta e cores, e arraste desenhar ponto para logo abaixo do repetir, fora dele.
5. Troque o 10 do desenhar ponto por 30. No Python aparece a linha t.dot(30).
6. Se quiser conferir um palpite do quiz, troque o 150 de TAMANHO por 50 e rode de novo. Depois, volte para 150.
7. Extra: arraste também desenhar círculo e teste onde ele aparece.

**Teste:** Clique em Rodar de novo: a estrela tem o novo número de pontas e termina com um ponto. Depois clique em Verificar projeto.

**Se não funcionar:** Se a estrela não fechar, use um número ímpar maior que 5: com 3 sai um triângulo, e com um número par o desenho não fecha. Se aparecer um erro com as palavras bad color, escreva o nome da cor em inglês, ou volte para gold. Se o ponto aparecer em cada ponta, ele ficou dentro do repetir: arraste para logo abaixo dele.

## 3. Monte o seu spinner (Aula 2)

**Relembre:** Um braço é andar para frente, desenhar ponto e andar para trás. O repetir faz um braço por volta, e a virada de 360 dividido por REPETICOES espalha os braços pela volta inteira.

1. Clique em Expandir e confira se o modo é Ponte. Clique no 1 do bloco guardar REPETICOES e escreva 6.
2. Abra Programação e depois Repetições, e arraste repetir para logo abaixo de espessura da caneta.
3. Abra Variáveis e arraste o bloco variável para cima do 4 do repetir. Ele chega com valor: clique em valor e escreva REPETICOES, com letras maiúsculas.
4. Abra Turtle e depois Movimento, e arraste andar para frente para dentro do repetir. No 100, coloque outra variável e escreva TAMANHO.
5. Abra Caneta e cores e arraste desenhar ponto para logo abaixo do andar para frente. Troque o 10 por 30.
6. Volte a Movimento e arraste andar para trás para logo abaixo do ponto. No 100, coloque outra variável com TAMANHO.
7. Arraste virar à esquerda para o fim do repetir. Em Números e matemática, coloque calcular em cima do 90. Troque o 1 por 360, escolha ÷ no lugar do + e, no lugar do 2, coloque outra variável com REPETICOES.

**Teste:** Clique em Rodar de novo: a tartaruga desenha seis braços. Troque o 6 por 8 e rode de novo: oito braços. Depois clique em Verificar projeto.

**Se não funcionar:** Se aparecer um erro com a palavra NameError, confira se REPETICOES e TAMANHO estão escritos igualzinho, com letras maiúsculas. Se os braços ficarem tortos, confira se o virar à esquerda está dentro do repetir, depois do andar para trás. Se só aparecer um braço, confira se REPETICOES está no número do repetir.

## 4. Desafio extra: o braço numa função (Aula 2)

**Relembre:** Uma função guarda um pedaço do programa com um nome. Depois, é só chamar o nome para ele rodar.

1. Abra Programação e depois Funções, e arraste definir a função para a área Meus moldes. Ela chega com minha_funcao: clique e escreva braco, sem acento.
2. Leve para dentro dela os três blocos do braço: andar para frente, desenhar ponto e andar para trás.
3. No lugar deles, dentro do repetir e antes do virar à esquerda, coloque chamar. Ele também chega com minha_funcao: clique e escreva braco.

**Teste:** Clique em Rodar de novo: o spinner continua igual, e no Python aparece def braco().

**Se não funcionar:** Se aparecer um erro, confira se o nome é o mesmo nos dois blocos, braco, e se o chamar braco está dentro do repetir.

## Entrega

Em cada aula, rode o desenho e clique em Verificar projeto. Corrija o que faltar, clique em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, siga para a próxima parte ou clique em Concluir aula.
