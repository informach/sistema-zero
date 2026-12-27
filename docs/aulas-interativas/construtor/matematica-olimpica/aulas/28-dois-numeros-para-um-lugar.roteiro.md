# Aula 28 · Dois números para um lugar

**Objetivo observável:** Achar e escrever um ponto da malha com dois números, na ordem certa, e contar os passos que levam de um ponto a outro.

**Pré-requisitos e apoio:** Achar um lugar por coluna e linha (aula 27). Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-28.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Primeiro para a direita, depois para cima

**Clipe:** `video-28-ideia`

**Na tela:** No "No aplicativo das estrelas, a Debinha quer achar uma estrela azul.", quintal à noite; Debinha sentada na manta com o tablet; na tela grande, o céu com uma malha de pontos, números de 0 a 6 embaixo e de 0 a 4 do lado, e (5, 2) escrito em cima. Helena à esquerda. No "Esses números se chamam coordenadas.", o canto de baixo, à esquerda, onde ficam os dois zeros, acende. No "Primeiro ande para a direita, depois para cima.", um traço sai do zero, anda 5 pontos para a direita, um de cada vez, e sobe 2; a estrela azul acende no ponto (5, 2). No "Outra estrela brilha três passos para a direita e quatro para cima. Como se escreve o lugar dela?", pausa de 3 s: uma estrela dourada pulsa no ponto três para a direita e quatro para cima; ao lado, dois parênteses vazios. No "Três, quatro.", o 3 e o 4 entram nos parênteses: (3, 4); o traço anda 3 para a direita e sobe 4. No "É como visitar alguém num prédio: primeiro você anda pelo corredor até o elevador, e só depois sobe.", desenho de 2 a 3 s: uma pessoa pequena anda por um corredor no térreo, entra no elevador, e ele sobe. No "Com a mão no ar, faça o caminho até a estrela dourada: três para a direita e quatro para cima.", pausa de 3 s: volta à malha com o caminho até (3, 4) aceso.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No aplicativo das estrelas, a Debinha quer achar uma estrela azul. O lugar dela está escrito com dois números entre parênteses: cinco e dois. [engaging, energetic, conversational voice] Esses números se chamam coordenadas. Eles contam passos, e a contagem começa no canto de baixo, no zero. [confident, clear, unhurried voice] Primeiro ande para a direita, depois para cima. Cinco passos para a direita: um, dois, três, quatro, cinco. Agora dois para cima: um, dois. Achamos a estrela azul! [curious] Outra estrela brilha três passos para a direita e quatro para cima. Como se escreve o lugar dela? [short pause] [pleased, lively voice] Três, quatro. O primeiro número é sempre o da direita, e o segundo é sempre o de cima. [engaging, energetic, conversational voice] É como visitar alguém num prédio: primeiro você anda pelo corredor até o elevador, e só depois sobe. [upbeat, encouraging voice] Com a mão no ar, faça o caminho até a estrela dourada: três para a direita e quatro para cima. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Mudar de um ponto para outro

**Clipe:** `video-28-ideia-1`

**Na tela:** No "O Dedé pilota um drone de brinquedo por uma malha de pontos.", campinho; Dedé com o controle na mão; ao lado, a malha com o drone em (2, 1) e o alvo de pouso em (4, 5). Helena à esquerda. No "Para mudar de lugar, conte quanto anda para a direita e quanto sobe.", duas setas vazias aparecem ao lado da malha: uma para a direita e uma para cima. No "Do dois até o quatro, quantos passos para a direita?", pausa de 3 s: o drone e o número 2 embaixo dele pulsam; o 4 acende na beirada de baixo. No "Dois passos: do dois para o três, e do três para o quatro.", o drone anda dois pontos para a direita, um de cada vez; o 2 entra na seta da direita. No "Agora são cinco para cima, porque o ponto diz cinco?", o Zappy aparece ao lado da malha, longe do drone, e fala. No "Do um até o cinco: um, dois, três, quatro passos.", o drone sobe quatro pontos, um de cada vez, do 1 ao 5; o 4 entra na seta de cima, e ele pousa em (4, 5). No "Agora é a sua vez, com outra malha.", fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Achar os pontos”, “Comparar os pontos”. No "O primeiro ponto é o quatro, um. Onde ele fica?", pausa de 3 s: visual do jogo: a malha de pontos com números de 0 a 7 embaixo e de 0 a 5 do lado, e (4, 1) escrito em cima; nenhum ponto está marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé pilota um drone de brinquedo por uma malha de pontos. O drone está no ponto dois, um, e precisa pousar no ponto quatro, cinco. [engaging, energetic, conversational voice] Para mudar de lugar, conte quanto anda para a direita e quanto sobe. [curious] Do dois até o quatro, quantos passos para a direita? [short pause] [confident, clear, unhurried voice] Dois passos: do dois para o três, e do três para o quatro. [curious] Agora são cinco para cima, porque o ponto diz cinco? [confident, clear, unhurried voice] Seriam cinco se ele saísse do zero, Zappy. Mas o drone já está no um. Do um até o cinco: um, dois, três, quatro passos. [upbeat, encouraging voice] Agora é a sua vez, com outra malha. O plano tem dois passos: achar os pontos e comparar os pontos. [curious] O primeiro ponto é o quatro, um. Onde ele fica? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Ache na malha o ponto (4, 1). Depois, o (1, 4) e o (6, 3). Rever: “No vídeo: primeiro ande para a direita, depois para cima.”
2. **Agora outro caso:** Leve o robô do ponto (1, 1) ao ponto (6, 4). Ele começa olhando para cima. Rever: “No vídeo: para mudar de lugar, conte quanto anda para a direita e quanto sobe.”

**Verificação da apostila:** Um barco está no ponto (2, 1). Ele anda 6 para a direita e 4 para cima. Em que ponto ele chega? Referência para quem acompanha: No (8, 5). Para a direita, 2 mais 6 são 8. Para cima, 1 mais 4 são 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: trocar a ordem dos números

**Clipe:** `video-28-conferir`

**Na tela:** No "O Dedé escondeu um baú na caixa de areia e deixou a pista: ele está no ponto um, três.", praça; a caixa de areia com barbantes em malha e números de 0 a 4 na beirada; Dedé de braços cruzados, sorrindo; Debinha com uma pazinha; em cima, (1, 3). Helena à esquerda. No "A Debinha andou três passos para a direita e um para cima.", vista de cima: pegadas saem do zero, vão 3 pontos para a direita e sobem 1. No "O tesouro está bem aqui, pode deixar comigo!", Debinha fala, com a pazinha no alto; nada mais se mexe. No "Ela vai achar o baú ali?", pausa de 3 s: nada se mexe. No "Não vai.", ao lado das pegadas aparece (3, 1); em cima, a pista (1, 3), com uma seta para a direita no 1 e uma seta para cima no 3. No "No um, três, é um passo para a direita e três para cima: um, dois, três.", novas pegadas: 1 ponto para a direita e 3 para cima; o baú aparece na areia em (1, 3). No "Trocar a ordem dos números muda o lugar.", Debinha abre o baú, e Dedé bate palmas; os dois pontos ficam marcados na malha. No "Explique em voz alta para a Debinha o que cada número da pista manda fazer.", pausa de 3 s: a cena parada nos dois pontos marcados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé escondeu um baú na caixa de areia e deixou a pista: ele está no ponto um, três. [thoughtful] A Debinha andou três passos para a direita e um para cima. [interested, animated voice] O tesouro está bem aqui, pode deixar comigo! [curious] Ela vai achar o baú ali? [short pause] [reassuring, encouraging voice] Não vai. Ali é o ponto três, um. Os números são os mesmos da pista, mas ela usou o três para andar para a direita, e ele era o de subir. [confident, clear, unhurried voice] No um, três, é um passo para a direita e três para cima: um, dois, três. Olha o baú! [engaging, energetic, conversational voice] Trocar a ordem dos números muda o lugar. [upbeat, encouraging voice] Explique em voz alta para a Debinha o que cada número da pista manda fazer. [short pause] Quando terminar, clique em Concluir aula.
```
