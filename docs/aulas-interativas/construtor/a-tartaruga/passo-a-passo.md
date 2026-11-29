# Passo a passo do projeto: A Tartaruga

Extra do Construtor. Aqui estão as montagens das duas aulas: ler e mudar a estrela da tartaruga e montar o seu spinner, nos blocos com o Python ao lado. Você pode consultar quantas vezes quiser.

## 1. Leia o programa da estrela (Aula 1)

**Relembre:** No modo Ponte, os blocos ficam à esquerda e o Python à direita. Cada bloco é uma linha do programa: mudou o bloco, a linha muda junto.

1. Bibliotecas: usar o módulo turtle traz as ferramentas da tartaruga (import turtle).
2. Configurações: os blocos guardar PONTAS, TAMANHO e COR são os ajustes do desenho. O nome em letras maiúsculas avisa que é um ajuste.
3. Ao iniciar: nova tartaruga cria a tartaruga com o nome t (t = turtle.Turtle()), e cores da caneta deixa a linha da cor de COR.
4. O repetir roda PONTAS vezes o que está dentro dele: andar para frente TAMANHO passos (t.forward) e virar à direita (t.right).
5. A virada é a conta 180 menos 180 dividido por PONTAS. Com 5 pontas, são 144 graus.
6. Manter a janela aberta (turtle.done()) deixa o desenho na tela.

**Teste:** Clique em Rodar de novo, no alto do Estúdio: a tartaruga desenha a estrela dourada de 5 pontas.

**Se não funcionar:** Se o modo não for Ponte, clique em Ponte, no alto do Estúdio. Se a tartaruga não desenhar, clique em Rodar de novo mais uma vez.

## 2. Mude a estrela (Aula 1)

**Relembre:** Os ajustes de Configurações mudam o desenho inteiro: o repetir e a virada usam PONTAS, então a estrela sempre fecha com números ímpares.

1. Clique em Expandir, em cima do Estúdio, e confira se o modo é Ponte.
2. Clique no 5 do bloco guardar PONTAS e escreva outro número ímpar, como 7 ou 9. Clique fora do bloco: a linha PONTAS do Python muda junto.
3. Se quiser, clique no gold do bloco guardar COR e escreva outra cor em inglês, como deeppink (rosa forte), red (vermelho) ou green (verde).
4. Abra Turtle e depois Caneta e cores, e arraste desenhar ponto para logo abaixo do repetir, fora dele.
5. Troque o 10 do desenhar ponto por 30. No Python aparece a linha t.dot(30).
6. Extra: arraste também desenhar círculo e teste onde ele aparece.

**Teste:** Clique em Rodar de novo: a estrela tem o novo número de pontas e termina com um ponto. Depois clique em Verificar projeto.

**Se não funcionar:** Se a estrela não fechar, use um número ímpar em PONTAS. Se o ponto aparecer em cada ponta, ele ficou dentro do repetir: arraste para logo abaixo dele.

## 3. Monte o seu spinner (Aula 2)

**Relembre:** Um braço é andar para frente, desenhar ponto e andar para trás. O repetir faz um braço por volta, e a virada de 360 dividido por REPETICOES espalha os braços pela volta inteira.

1. Clique em Expandir e confira se o modo é Ponte. Clique no 1 do bloco guardar REPETICOES e escreva 6.
2. Abra Programação e depois Repetições, e arraste repetir para logo abaixo de cores da caneta. Abra Variáveis e coloque REPETICOES em cima do número do repetir.
3. Abra Turtle e depois Movimento, e arraste andar para frente para dentro do repetir. Coloque a variável TAMANHO em cima do 100.
4. Abra Caneta e cores e arraste desenhar ponto para logo abaixo do andar para frente. Troque o 10 por 30.
5. Volte a Movimento e arraste andar para trás para logo abaixo do ponto, também com TAMANHO.
6. Arraste virar à esquerda para o fim do repetir. Em Números e matemática, coloque calcular em cima do 90, escreva 360, escolha a divisão e coloque REPETICOES do outro lado.

**Teste:** Clique em Rodar de novo: a tartaruga desenha seis braços. Troque o 6 por 8 e rode de novo: oito braços. Depois clique em Verificar projeto.

**Se não funcionar:** Se os braços ficarem tortos, confira se o virar à esquerda está dentro do repetir, depois do andar para trás. Se só aparecer um braço, confira se REPETICOES está no número do repetir.

## 4. Desafio extra: o braço numa função (Aula 2)

**Relembre:** Uma função guarda um pedaço do programa com um nome. Depois, é só chamar o nome para ele rodar.

1. Abra Programação e depois Funções, e arraste definir a função para a área Meus moldes. Dê o nome braco, sem acento.
2. Leve para dentro dela os três blocos do braço: andar para frente, desenhar ponto e andar para trás.
3. No lugar deles, dentro do repetir, coloque chamar braco, antes do virar à esquerda.

**Teste:** Clique em Rodar de novo: o spinner continua igual, e no Python aparece def braco().

**Se não funcionar:** Se aparecer um erro, confira se o nome é o mesmo nos dois blocos, braco, e se o chamar braco está dentro do repetir.

## Entrega

Em cada aula, rode o desenho e clique em Verificar projeto. Corrija o que faltar, clique em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, siga para a próxima parte ou clique em Concluir aula.
