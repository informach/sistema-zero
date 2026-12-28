# Roteiro de produção · O meu spinner

A professora grava toda a fala principal. Copie o arquivo .elevenlabs.txt para gerar a voz integral. Na montagem kids, Dedé substitui somente as frases das tabelas de substituição, com a voz do arquivo .dede.elevenlabs.txt e sem voz sobreposta; o adulto usa o master integral. O palco de gravação ainda não monta blocos Python: as partes com o Estúdio são gravadas à mão, com o Estúdio expandido no modo Ponte (os blocos e o código Python, na aba main.py, à vista juntos), um gesto por vez, com o destino à vista antes do bloco. Grave numa janela de 1400 px de largura ou mais: abaixo disso o seletor de modo fica só no ícone (sem o nome Ponte) e, abaixo de 1024 px, os blocos e o código viram as abas Blocos e Código Python. O Na tela dessas partes é prosa, com as deixas da fala; só os gestos de página levam colchetes. Gravação e publicação desta revisão ainda não confirmadas.

**Antes de gravar:** use um perfil de ensaio sem envio nesta aula. Não preencha Recado nos envios. Mostre Objetivo cumprido! e Projeto enviado! só quando esses estados aparecerem de verdade (os objetivos rodam o programa no executor do Estúdio).

## Parte 1. Um spinner feito de repetições

**Clipe:** `video-abertura`

**Na tela:** Gravação à mão: o palco ainda não monta blocos Python, então os gestos no Estúdio vão em prosa. A parte é gravada no Estúdio da Parte 2, com o projeto de demonstração (`tartaruga-aula-2-demonstracao.szproject.json`: o spinner de seis braços montado como na Parte 2, com o braço dentro do repetir, sem a função do desafio extra), e termina na página da Parte 1. Não gravar com a referência: ela tem a função braco, que a criança ainda não viu. No "Olha este spinner aqui", mostrar o Estúdio expandido no modo Ponte e clicar em **Rodar de novo**: a tartaruga desenha os seis braços azuis. No "Cada braço é igual", apontar um braço na tela. No "anda para frente", apontar o bloco **andar para frente** e a linha `t.forward(TAMANHO)`. No "desenha um ponto", apontar **desenhar ponto**. No "anda para trás", apontar **andar para trás** e a linha `t.back(TAMANHO)`. No "Depois ela vira à esquerda", apontar **virar à esquerda** e a linha `t.left(360 / REPETICOES)`. No "O repetir faz isso", apontar o **repetir** e a linha `for`. Durante as perguntas do Dedé, manter a tela parada. No "Uma volta inteira tem 360 graus", desenhar com o mouse uma volta em torno do centro do spinner. No "Na próxima parte", voltar à página da Parte 1. No "Quando terminar, clique em Próxima parte", clicar em **Próxima parte** [próxima parte].

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Na aula passada, você leu e mudou a estrela da tartaruga. Hoje você vai criar um desenho seu: um spinner.

[interested, animated voice] Olha este spinner aqui. Cada braço é igual: a tartaruga anda para frente, desenha um ponto na ponta e anda para trás, de volta ao centro.

[engaging, energetic, conversational voice] Depois ela vira à esquerda e faz o próximo braço. O repetir faz isso REPETICOES vezes. Aqui, REPETICOES guarda seis, então são seis braços.

[engaging, energetic, conversational voice] E quanto ela vira? A conta está no bloco virar à esquerda: 360 dividido por REPETICOES.

[curious] Por que dividir 360 pelo número de braços?

[reassuring, encouraging voice] Uma volta inteira tem 360 graus. Dividindo a volta pelo número de braços, os braços ficam com o mesmo espaço entre eles, e a tartaruga termina no lugar onde começou.

[curious] E dá para fazer com mais braços?

[upbeat, encouraging voice] Dá, sim! É só mudar o número de REPETICOES, e a conta acerta a virada sozinha. Na próxima parte, você monta o seu spinner, bloco por bloco. Quando terminar, clique em Próxima parte.
```

**Substituições na edição kids:**

| ID | Personagem | Ocorrência | Âncora anterior | Fala exata substituída | Âncora posterior | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| video-abertura-K1 | Dedé | 1 | seis, então são seis braços. E quanto ela vira? A conta está no bloco virar à esquerda: 360 dividido por REPETICOES. | Por que dividir 360 pelo número de braços? | Uma volta inteira tem 360 graus. Dividindo a volta pelo número de braços, os braços ficam com o mesmo espaço entre | [curious] |
| video-abertura-K2 | Dedé | 1 | pelo número de braços, os braços ficam com o mesmo espaço entre eles, e a tartaruga termina no lugar onde começou. | E dá para fazer com mais braços? | Dá, sim! É só mudar o número de REPETICOES, e a conta acerta a virada sozinha. Na próxima parte, você monta o seu | [curious] |

No adulto, manter toda a fala da professora. No kids, silenciar apenas o trecho marcado e substituir pelo áudio do personagem, sem sobrepor vozes.

**Recado na página (não gravar):** Na próxima parte, você monta o seu spinner com repetir, andar e virar. Quando terminar o vídeo, clique em Próxima parte.

## Parte 2. Monte o seu spinner

**Clipe:** `video-criar`

**Na tela:** Gravação à mão: o palco ainda não monta blocos Python, então os gestos no Estúdio vão em prosa. A parte começa com o Estúdio no tamanho da aula, com o projeto de entrada: só a tartaruga, com REPETICOES guardando 1. No "clique em Expandir", clicar em **Expandir** e conferir o modo **Ponte**. No "Agora clique no um e escreva seis", clicar no 1 do bloco **guardar REPETICOES**, escrever 6 e clicar fora do bloco. No "Abra Programação e depois Repetições", abrir **🐍 Programação** e **Repetições** na paleta. No "arraste o repetir", arrastar **repetir** até logo abaixo de **espessura da caneta**, acima de **manter a janela aberta**. No "Abra Programação e depois Variáveis", abrir **Variáveis** e arrastar o bloco **variável** para cima do 4 do **repetir**. No "Clique em valor e escreva REPETICOES", clicar em **valor**, escrever REPETICOES e clicar fora do bloco. No "Abra Turtle e depois Movimento", abrir **🐢 Turtle** e **Movimento** e arrastar **andar para frente** para dentro do **repetir**. No "arraste outra variável para cima do cem", arrastar uma **variável** para cima do 100, clicar em **valor**, escrever TAMANHO e clicar fora do bloco. No "Abra Caneta e cores", arrastar **desenhar ponto** para logo abaixo do **andar para frente** e trocar o 10 por 30. No "Volte a Movimento", arrastar **andar para trás** para logo abaixo do **desenhar ponto**. No "No cem dele", arrastar uma **variável** para cima do 100, clicar em **valor** e escrever TAMANHO. No "arraste virar à esquerda", arrastar **virar à esquerda** para o fim do **repetir**. No "Abra Números e matemática", arrastar **calcular** para cima do 90 do **virar à esquerda**. No "Clique no um e escreva 360", trocar o 1 do **calcular** por 360. No "No sinal de mais, escolha o sinal de dividir", abrir o menu do **+** e escolher **÷** (não **divisão inteira**). No "No lugar do dois", arrastar uma **variável** para cima do 2, clicar em **valor** e escrever REPETICOES. No "Repare na linha t.left", apontar a linha `t.left(360 / REPETICOES)` no Python. Durante a pergunta do Dedé, manter os blocos à vista. No "clique em Rodar de novo, no alto do Estúdio", clicar em **Rodar de novo**: a tartaruga desenha os seis braços. No "Troque o seis por oito", trocar o 6 por 8 e clicar em **Rodar de novo**. No "volte aos blocos e confira se ficou assim", mostrar os blocos conferidos. No "Funcionou? Clique em Verificar projeto", clicar em **Verificar projeto** e esperar a lista dos objetivos. No "Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto", clicar em **Enviar meu projeto**. No "e confirme em Enviar", confirmar em **Enviar**, na janela que abriu. No "Pronto, o spinner é seu", clicar em **Reduzir**, para voltar ao tamanho da aula. No "Quando aparecer Projeto enviado!, clique em Próxima parte", clicar em **Próxima parte** [próxima parte]. Não preencher o recado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Agora é a sua vez de criar! Aqui só tem a tartaruga, e ainda nenhum braço.

[confident, clear, unhurried voice] Primeiro, clique em Expandir, para o Estúdio ocupar a tela toda, e confira se o modo é Ponte.

[confident, clear, unhurried voice] Em Configurações, REPETICOES guarda um. Agora clique no um e escreva seis: o seu spinner vai ter seis braços.

[engaging, energetic, conversational voice] Agora o repetir. Abra Programação e depois Repetições, e arraste o repetir para logo abaixo de espessura da caneta.

[confident, clear, unhurried voice] O repetir vem com o número quatro. Abra Programação e depois Variáveis, e arraste o bloco variável para cima desse quatro. Repare que ele chega com a palavra valor. Clique em valor e escreva REPETICOES, com letras maiúsculas, igualzinho ao de Configurações. Assim, ele repete REPETICOES vezes.

[engaging, energetic, conversational voice] Agora o braço, dentro do repetir. Abra Turtle e depois Movimento, e arraste andar para frente para dentro do repetir. Depois, arraste outra variável para cima do cem, clique em valor e escreva TAMANHO, também com letras maiúsculas.

[confident, clear, unhurried voice] Abra Caneta e cores, e arraste desenhar ponto para logo abaixo do andar para frente. Troque o dez por trinta.

[confident, clear, unhurried voice] Volte a Movimento e arraste andar para trás para logo abaixo do ponto. No cem dele, coloque outra variável com TAMANHO. Assim, a tartaruga volta ao centro.

[engaging, energetic, conversational voice] Por último, arraste virar à esquerda para o fim do repetir. Abra Números e matemática e coloque o calcular em cima do noventa. Clique no um e escreva 360. No sinal de mais, escolha o sinal de dividir. No lugar do dois, coloque outra variável com REPETICOES. Repare na linha t.left, que divide 360 por REPETICOES.

[curious] E se os braços ficarem tortos?

[reassuring, encouraging voice] Confira se o virar à esquerda está dentro do repetir, depois do andar para trás. A tartaruga precisa voltar ao centro antes de virar.

[upbeat, encouraging voice] Agora teste: clique em Rodar de novo, no alto do Estúdio. Tá vendo? A tartaruga desenha os seis braços, um de cada vez.

[reassuring, encouraging voice] Se aparecer um erro com a palavra NameError, o Python não achou um nome: confira se REPETICOES e TAMANHO estão escritos igualzinho, com letras maiúsculas.

[upbeat, encouraging voice] Troque o seis por oito e rode de novo. Olha só: oito braços, e a virada se ajustou sozinha.

[engaging, energetic, conversational voice] Quer um desafio extra? O Passo a passo do projeto mostra como transformar o braço numa função chamada braco. Ele fica na Aula 1, na parte O seu Passo a passo do projeto.

[reassuring, encouraging voice] Se algo não funcionou no seu desenho, volte aos blocos e confira se ficou assim: REPETICOES guarda um número maior que dois, e dentro do repetir estão andar para frente, desenhar ponto, andar para trás e virar à esquerda.

[reassuring, encouraging voice] Depois de corrigir, rode de novo.

[engaging, energetic, conversational voice] Funcionou? Clique em Verificar projeto. Se faltar alguma coisa, corrija os blocos e clique novamente.

[engaging, energetic, conversational voice] Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar.

[pleased, lively voice] Pronto, o spinner é seu!

[engaging, energetic, conversational voice] Quando aparecer Projeto enviado!, clique em Próxima parte.
```

**Substituições na edição kids:**

| ID | Personagem | Ocorrência | Âncora anterior | Fala exata substituída | Âncora posterior | Tags |
| --- | --- | --- | --- | --- | --- | --- |
| video-criar-K1 | Dedé | 1 | No lugar do dois, coloque outra variável com REPETICOES. Repare na linha t.left, que divide 360 por REPETICOES. | E se os braços ficarem tortos? | Confira se o virar à esquerda está dentro do repetir, depois do andar para trás. A tartaruga precisa voltar ao centro | [curious] |

No adulto, manter toda a fala da professora. No kids, silenciar apenas o trecho marcado e substituir pelo áudio do personagem, sem sobrepor vozes.

**Recado na página (não gravar):** Agora monte o seu spinner! Faça REPETICOES guardar 6 e monte o repetir com andar para frente, desenhar ponto, andar para trás e virar à esquerda 360 ÷ REPETICOES. Nos nomes, use uma variável: clique em valor e escreva o nome em maiúsculas. Rode de novo, clique em Verificar projeto, em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, clique em Próxima parte.

## Parte 3. O que o seu spinner faz

Quiz sem vídeo: escolha, explicação e nova tentativa. Resposta corrigida pelo servidor.

**Recado na página (não gravar):** Agora mostre o que você descobriu sobre o seu spinner! Escolha uma resposta e clique em Responder. Leia a explicação. Você pode tentar de novo. Quando terminar, clique em Concluir aula.
