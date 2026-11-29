# Roteiro de produção · A estrela da tartaruga

A professora grava toda a fala principal. Copie o arquivo .elevenlabs.txt para gerar a voz integral. Na montagem kids, Debinha substitui somente as frases das tabelas de substituição, com a voz do arquivo .debinha.elevenlabs.txt e sem voz sobreposta; o adulto usa o master integral. O palco de gravação ainda não monta blocos Python: as partes com o Estúdio são gravadas à mão, com o Estúdio expandido no modo Ponte (os blocos e o código Python, na aba main.py, à vista juntos), um gesto por vez, com o destino à vista antes do bloco. Grave numa janela de 1400 px de largura ou mais: abaixo disso o seletor de modo fica só no ícone (sem o nome Ponte) e, abaixo de 1024 px, os blocos e o código viram as abas Blocos e Código Python. O Na tela dessas partes é prosa, com as deixas da fala; só os gestos de página levam colchetes. Gravação e publicação desta revisão ainda não confirmadas.

**Antes de gravar:** use um perfil de ensaio sem envio nesta aula. Não preencha Recado nos envios. Mostre Objetivo cumprido! e Projeto enviado! só quando esses estados aparecerem de verdade (os objetivos rodam o programa no executor do Estúdio).

## Parte 1. Uma tartaruga que desenha

**Clipe:** `video-abertura`

**Na tela:** Gravação à mão: o palco ainda não monta blocos Python, então os gestos no Estúdio vão em prosa. A parte é gravada no Estúdio da Parte 4, com o projeto de entrada (a estrela de 5 pontas), e termina na página da Parte 1. No "Olha esta tartaruga aqui", mostrar o Estúdio expandido no modo Ponte, com os blocos e o código Python à vista, e clicar em **Rodar de novo**: a tartaruga desenha a estrela dourada. No "o Estúdio mostra os blocos", passar o mouse pelos blocos. No "e também o código Python", passar o mouse pelas linhas do código Python, na aba **main.py**. No "Repare: cada bloco de comando é uma linha", clicar no bloco **repetir** e mostrar a linha `for` destacada no Python. Durante as perguntas da Debinha, manter a tela parada. No "Lá em cima, o bloco usar o módulo turtle", apontar o bloco e a linha `import turtle`. No "Em Configurações", apontar os três blocos **guardar** e as linhas `PONTAS = 5`, `TAMANHO = 150` e `COR = "gold"`. No "Em Ao iniciar, o bloco nova tartaruga", apontar o bloco e a linha `t = turtle.Turtle(shape="turtle")`. No "Depois, cores da caneta e do preenchimento", apontar o bloco e a linha `t.color(COR)`. No "e espessura da caneta", apontar o bloco e a linha `t.pensize(3)`. No "Depois vem o repetir", apontar o **repetir** e os dois blocos de dentro. No "andar para frente", apontar o bloco e a linha `t.forward(TAMANHO)`. No "virar à direita", apontar o bloco e a linha `t.right(180 - 180 / PONTAS)`. No "Por último, manter a janela aberta", apontar o último bloco. No "Quando terminar, clique em Próxima parte", já na página da Parte 1, clicar em **Próxima parte** [próxima parte].

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Hoje você vai conhecer uma tartaruga que desenha.

[interested, animated voice] Olha esta tartaruga aqui: ela anda, vira, e por onde passa deixa uma linha, como uma caneta. Ela acabou de desenhar uma estrela.

[engaging, energetic, conversational voice] Quem manda nela é um programa escrito em Python, uma linguagem que muita gente usa no mundo todo. No modo Ponte, o Estúdio mostra os blocos e também o código Python do mesmo programa.

[interested, animated voice] Repare: cada bloco de comando é uma linha do programa. Quando você muda um bloco, a linha muda junto.

[curious] Mas eu nunca escrevi Python. Vou conseguir?

[reassuring, encouraging voice] Vai, sim! Você monta com os blocos, que já conhece, e vai lendo o Python junto. Vamos ler este programa de cima para baixo.

[confident, clear, unhurried voice] Lá em cima, o bloco usar o módulo turtle traz as ferramentas da tartaruga. Em Python, é a linha import turtle.

[engaging, energetic, conversational voice] Em Configurações ficam os ajustes do desenho, cada um num bloco guardar. PONTAS guarda 5, TAMANHO guarda 150, e COR guarda gold, que é dourado em inglês. O nome em letras maiúsculas avisa que é um ajuste.

[confident, clear, unhurried voice] Em Ao iniciar, o bloco nova tartaruga cria a tartaruga, com a forma de tartaruga, e guarda ela com o nome t. Depois, cores da caneta e do preenchimento deixa a linha dourada, e espessura da caneta deixa a linha mais grossa, para aparecer bem.

[engaging, energetic, conversational voice] Depois vem o repetir. Ele repete PONTAS vezes, ou seja, cinco vezes, o que está dentro dele: andar para frente TAMANHO passos e virar à direita.

[engaging, energetic, conversational voice] A virada é uma conta: 180 menos 180 dividido por PONTAS. Com cinco pontas, a tartaruga vira 144 graus, e a estrela fecha certinho. Por último, manter a janela aberta deixa o desenho na tela.

[curious] E se eu mudar esse cinco?

[reassuring, encouraging voice] Boa pergunta! Antes de testar, você vai tentar adivinhar o que acontece. Quando terminar, clique em Próxima parte.
```

**Substituições na edição kids:**

| ID | Personagem | Ocorrência | Âncora anterior | Fala exata substituída | Âncora posterior | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| video-abertura-K1 | Debinha | 1 | mesmo programa. Repare: cada bloco de comando é uma linha do programa. Quando você muda um bloco, a linha muda junto. | Mas eu nunca escrevi Python. Vou conseguir? | Vai, sim! Você monta com os blocos, que já conhece, e vai lendo o Python junto. Vamos ler este programa de cima para | [curious] |
| video-abertura-K2 | Debinha | 1 | a tartaruga vira 144 graus, e a estrela fecha certinho. Por último, manter a janela aberta deixa o desenho na tela. | E se eu mudar esse cinco? | Boa pergunta! Antes de testar, você vai tentar adivinhar o que acontece. Quando terminar, clique em Próxima parte. | [curious] |

No adulto, manter toda a fala da professora. No kids, silenciar apenas o trecho marcado e substituir pelo áudio do personagem, sem sobrepor vozes.

**Recado na página (não gravar):** Nesta aventura, a tartaruga desenha o que o programa manda. Cada bloco de comando é uma linha de Python. Quando terminar o vídeo, clique em Próxima parte.

## Parte 2. O seu Passo a passo do projeto

**Clipe:** `video-material`

**Na tela:** O material é o Passo a passo do projeto, o caderno do bloco de materiais. No "Olha, aqui está o Passo a passo do projeto", apontar o material [apontar livro]. No "Nele estão os passos", colocar o livro em tela cheia [livro tela cheia]. No "para ler, mudar e criar desenhos", passar da capa para a página seguinte [livro próxima]. No "nas duas aulas", passar mais uma página [livro próxima]. No "com os blocos e as linhas de Python", passar mais uma página [livro próxima]. No "Por isso, se você esquecer algum passo", passar mais uma página [livro próxima]. No "Se quiser", sair da tela cheia [livro sair da tela cheia]. No "você pode ler aqui mesmo", mostrar o livro no tamanho da aula [apontar livro]. No "também pode clicar em Baixar", clicar no botão **Baixar**, ao lado do nome do arquivo [baixar]. No "Agora clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. Não demonstrar a impressão nem os controles do leitor.

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Olha, aqui está o Passo a passo do projeto. Nele estão os passos para ler, mudar e criar desenhos com a tartaruga nas duas aulas, com os blocos e as linhas de Python que você vai usar. Por isso, se você esquecer algum passo, é só voltar aqui e abrir o material.

[upbeat, encouraging voice] Se quiser, você pode ler aqui mesmo. E, se preferir, também pode clicar em Baixar para guardar o material e consultar onde quiser.

[confident, clear, unhurried voice] Agora clique em Próxima parte.
```

**Recado na página (não gravar):** Este é o seu Passo a passo do projeto! Quando precisar de um passo, você pode ler aqui mesmo ou baixar para guardar. Para continuar, clique em Próxima parte.

## Parte 3. Adivinhe antes de rodar

Quiz sem vídeo: escolha, explicação e nova tentativa. Resposta corrigida pelo servidor.

**Recado na página (não gravar):** Antes de mudar o programa, adivinhe o que a tartaruga vai desenhar! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Próxima parte.

## Parte 4. Mude a estrela

**Clipe:** `video-mudar`

**Na tela:** Gravação à mão: o palco ainda não monta blocos Python, então os gestos no Estúdio vão em prosa. A parte começa com o Estúdio no tamanho da aula, com a estrela de 5 pontas. No "clique em Expandir", clicar em **Expandir**. No "confira se o modo é Ponte", apontar o botão **Ponte**, no alto do Estúdio. No "clique em Rodar de novo, no alto do Estúdio", clicar em **Rodar de novo**: a tartaruga desenha a estrela dourada. No "Agora clique no cinco", clicar no 5 do bloco **guardar PONTAS**. No "e escreva sete", apagar o 5, escrever 7 e clicar fora do bloco. No "Olha só: a linha do Python", apontar a linha `PONTAS = 7`. No "clique em Rodar de novo mais uma vez", clicar em **Rodar de novo**: a estrela de 7 pontas aparece. No "Agora clique no gold", clicar no texto **gold** do bloco **guardar COR**, escrever deeppink e clicar fora do bloco. Durante a pergunta da Debinha, manter a estrela à vista. No "Abra Turtle e depois Caneta e cores", abrir **🐢 Turtle** e **Caneta e cores** na paleta. No "arraste desenhar ponto", arrastar **desenhar ponto** até logo abaixo do **repetir**, fora dele, e acima de **manter a janela aberta**. No "Troque o dez por trinta", clicar no 10 do **desenhar ponto**, escrever 30 e clicar fora. No "Repare na linha t.dot", apontar a linha nova no Python. No "Rode de novo", clicar em **Rodar de novo**: a estrela rosa de 7 pontas, com um ponto no fim. No "troque o cento e cinquenta de TAMANHO por cinquenta", clicar no 150 do bloco **guardar TAMANHO**, escrever 50, clicar fora do bloco e clicar em **Rodar de novo**: a estrela fica menor. No "Depois, volte para cento e cinquenta", escrever 150 de novo e clicar em **Rodar de novo**. No "volte aos blocos e confira se ficou assim", mostrar os blocos conferidos. No "Funcionou? Clique em Verificar projeto", clicar em **Verificar projeto** e esperar a lista dos objetivos. No "Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto", clicar em **Enviar meu projeto**. No "e confirme em Enviar", confirmar em **Enviar**, na janela que abriu. No "Pronto, a estrela agora é sua", clicar em **Reduzir**, para voltar ao tamanho da aula. No "Quando aparecer Projeto enviado!, clique em Concluir aula", clicar em **Concluir aula** [concluir aula]. Não preencher o recado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Agora o programa da estrela é seu!

[confident, clear, unhurried voice] Primeiro, clique em Expandir, para o Estúdio ocupar a tela toda. Depois, confira se o modo é Ponte, com os blocos e o código Python à vista.

[upbeat, encouraging voice] Agora teste: clique em Rodar de novo, no alto do Estúdio. A tartaruga desenha a estrela de cinco pontas.

[confident, clear, unhurried voice] Vamos mudar as pontas. Agora clique no cinco do bloco guardar PONTAS e escreva sete. Depois clique fora do bloco.

[interested, animated voice] Olha só: a linha do Python mudou junto, e agora diz PONTAS igual a sete.

[upbeat, encouraging voice] Agora clique em Rodar de novo mais uma vez. Tá vendo? A estrela ganhou sete pontas, e a tartaruga fez a conta da virada sozinha.

[confident, clear, unhurried voice] Se quiser outra cor, também dá. Agora clique no gold do bloco guardar COR e escreva o nome de uma cor em inglês, como deeppink, que é rosa forte. Se aparecer um erro com as palavras bad color, o Python não conhece essa cor: escreva o nome em inglês, ou volte para gold.

[curious] E se o desenho ficar esquisito?

[reassuring, encouraging voice] Sem problema: é só voltar o número e rodar de novo. Use números ímpares maiores que cinco, como sete ou nove: com eles, a estrela fecha certinho. Com o três, sai um triângulo.

[engaging, energetic, conversational voice] Agora a tartaruga vai terminar o desenho com um ponto. Abra Turtle e depois Caneta e cores, e arraste desenhar ponto para logo abaixo do repetir, fora dele.

[confident, clear, unhurried voice] Troque o dez por trinta, para o ponto ficar grande. Repare na linha t.dot, que apareceu no Python.

[upbeat, encouraging voice] Rode de novo. A estrela termina com um ponto bem no lugar onde a tartaruga parou.

[engaging, energetic, conversational voice] Quer conferir um palpite do quiz? Se quiser, troque o cento e cinquenta de TAMANHO por cinquenta e rode de novo. A estrela ficou como você pensou? Depois, volte para cento e cinquenta.

[reassuring, encouraging voice] Se algo não funcionou no seu desenho, volte aos blocos e confira se ficou assim: em Configurações, PONTAS guarda um número ímpar maior que cinco, e o desenhar ponto vem logo abaixo do repetir.

[reassuring, encouraging voice] Depois de corrigir, rode de novo.

[engaging, energetic, conversational voice] Funcionou? Clique em Verificar projeto. Se faltar alguma coisa, corrija os blocos e clique novamente.

[engaging, energetic, conversational voice] Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar.

[pleased, lively voice] Pronto, a estrela agora é sua!

[engaging, energetic, conversational voice] Quando aparecer Projeto enviado!, clique em Concluir aula.
```

**Substituições na edição kids:**

| ID | Personagem | Ocorrência | Âncora anterior | Fala exata substituída | Âncora posterior | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| video-mudar-K1 | Debinha | 1 | um erro com as palavras bad color, o Python não conhece essa cor: escreva o nome em inglês, ou volte para gold. | E se o desenho ficar esquisito? | Sem problema: é só voltar o número e rodar de novo. Use números ímpares maiores que cinco, como sete ou nove: com eles, | [curious] |

No adulto, manter toda a fala da professora. No kids, silenciar apenas o trecho marcado e substituir pelo áudio do personagem, sem sobrepor vozes.

**Recado na página (não gravar):** Agora mude a estrela! Clique em Expandir e rode o programa. Troque o 5 de PONTAS por um número ímpar maior que 5 e coloque desenhar ponto logo abaixo do repetir. Rode de novo. Depois clique em Verificar projeto, em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, clique em Concluir aula.
