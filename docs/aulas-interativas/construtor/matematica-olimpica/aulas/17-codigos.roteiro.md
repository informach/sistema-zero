# Aula 17 · Códigos e números escondidos

**Objetivo observável:** Descobrir o número escondido num código tirando dos dois lados o que já se conhece, começando pela pista mais simples e conferindo os valores em todas as pistas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-17.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Tirar o que você já conhece

**Clipe:** `video-17-ideia`

**Na tela:** No "O Dedé e a Debinha montaram um clube de detetives, e o enigma de hoje é uma balança.", quarto do Dedé com a placa “Clube dos detetives” na porta; Dedé de capa e lupa, Debinha ao lado; na escrivaninha, uma balança de dois pratos reta. Helena à esquerda. No "Num prato, dois saquinhos iguais e cinco bolinhas de gude soltas.", prato da esquerda: 2 saquinhos fechados e 5 bolinhas; prato da direita: 19 bolinhas; o fiel reto. No "Detetive não abre o saquinho, descobre pela balança!", Dedé fala, erguendo a lupa diante da balança; nada mais se mexe. No "Quantas bolinhas tem em cada saquinho?", pausa de 3 s: nada se mexe. No "Lembra da balança da feira de ciências?", cinco bolinhas saem da esquerda e cinco da direita, juntas; a balança continua reta: 2 saquinhos contra 14 bolinhas. No "Sobram dois saquinhos contra catorze bolinhas.", as 14 bolinhas se separam em dois grupos de 7, um embaixo de cada saquinho. No "Como um bom detetive confere essa resposta?", pausa de 3 s: nada se mexe. No "Volta para a balança do começo: sete, mais sete, mais cinco dá dezenove.", cada saquinho se abre e mostra 7 bolinhas; com as 5 soltas, são 19 contra 19, e a balança fica reta. No "Num código, um desenho igual vale sempre o mesmo número.", Helena volta; atrás dela, a balança reta e os dois detetives comemorando. No "Com o dedo no ar, desenhe a balança e mostre de onde saem as cinco bolinhas.", pausa de 3 s: a balança do começo de volta, com os saquinhos fechados, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé e a Debinha montaram um clube de detetives, e o enigma de hoje é uma balança. [engaging, energetic, conversational voice] Num prato, dois saquinhos iguais e cinco bolinhas de gude soltas. No outro, dezenove bolinhas soltas. [interested, animated voice] Detetive não abre o saquinho, descobre pela balança! [curious] Quantas bolinhas tem em cada saquinho? [short pause] [engaging, energetic, conversational voice] Lembra da balança da feira de ciências? Primeiro, tire o que você já conhece dos dois lados: cinco bolinhas de um prato e cinco do outro. [confident, clear, unhurried voice] Sobram dois saquinhos contra catorze bolinhas. Repartindo catorze em dois grupos iguais, dá sete em cada. [curious] Como um bom detetive confere essa resposta? [short pause] [pleased, lively voice] Volta para a balança do começo: sete, mais sete, mais cinco dá dezenove. Os dois pratos batem, então o enigma está resolvido. [engaging, energetic, conversational voice] Num código, um desenho igual vale sempre o mesmo número. Por isso dá para tirar o que você conhece e repartir o que sobra. [upbeat, encouraging voice] Com o dedo no ar, desenhe a balança e mostre de onde saem as cinco bolinhas. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Comece pela pista mais simples

**Clipe:** `video-17-aplicar`

**Na tela:** No "Agora a Debinha trouxe um bilhete secreto, em que cada desenho esconde um número.", quarto do Dedé; Debinha de casaquinho de detetive segura um bilhete grande; Dedé ao lado com a lupa. Helena à esquerda. No "Na primeira pista, coração mais coração dá doze.", o bilhete de perto: pista 1, dois corações e 12; pista 2, um coração, um sol e 10; cada pista aparece quando é falada. No "O Dedé começou chutando os dois números ao mesmo tempo, e cada chute bagunçava o outro.", um balão de pensamento sobre o Dedé com números riscados ao lado do coração e do sol. No "Por qual pista vale a pena começar?", pausa de 3 s: nada se mexe. No "A Debinha começou pela pista mais simples, a que só tem um tipo de desenho.", a pista 1 ganha contorno; o 12 se separa em 6 e 6, um embaixo de cada coração. No "Com o coração descoberto, a segunda pista fica fácil: seis mais o sol dá dez, então o sol vale quatro.", na pista 2, o coração ganha um 6 e o sol ganha um 4. No "Depois, ela conferiu numa pista nova, sol mais sol mais coração: quatro, mais quatro, mais seis, catorze.", uma terceira pista aparece, com dois sóis, um coração e o 14. No "Chutar os dois de uma vez deixa tudo solto.", lado a lado: o balão de chutes riscados do Dedé e as três pistas resolvidas da Debinha. No "Agora é a sua vez, de volta à balança.", fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 6”, “Repartir”, “Conferir”. No "As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos.", visual do jogo: a balança reta com 2 peças iguais e 6 cubinhos de um lado e 16 cubinhos do outro, aparecendo quando nomeados. No "Quanto vale cada peça?", pausa de 3 s: nenhum cubinho sai dos pratos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Agora a Debinha trouxe um bilhete secreto, em que cada desenho esconde um número. [engaging, energetic, conversational voice] Na primeira pista, coração mais coração dá doze. Na segunda, coração mais sol dá dez. [thoughtful] O Dedé começou chutando os dois números ao mesmo tempo, e cada chute bagunçava o outro. [curious] Por qual pista vale a pena começar? [short pause] [engaging, energetic, conversational voice] A Debinha começou pela pista mais simples, a que só tem um tipo de desenho. Se dois corações iguais dão doze, cada coração vale seis. [confident, clear, unhurried voice] Com o coração descoberto, a segunda pista fica fácil: seis mais o sol dá dez, então o sol vale quatro. [pleased, lively voice] Depois, ela conferiu numa pista nova, sol mais sol mais coração: quatro, mais quatro, mais seis, catorze. Os valores servem em todas as pistas. [engaging, energetic, conversational voice] Chutar os dois de uma vez deixa tudo solto. Por isso, comece pela pista mais simples e confira os valores em todas. [upbeat, encouraging voice] Agora é a sua vez, de volta à balança. O plano tem três passos: tirar o seis, repartir e conferir. [engaging, energetic, conversational voice] As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos. [curious] Quanto vale cada peça? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos.

1. **Como no vídeo:** As duas peças são iguais. Tire 6 cubinhos dos dois lados, um de cada vez. Rever: “No vídeo: tire o que você já conhece dos dois lados.”
2. **Agora outro caso:** Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1. Rever: “No vídeo: comece pela pista mais simples e confira os valores em todas.”

**Verificação da apostila:** Duas peças iguais e mais 6 unidades somam 16. Quanto vale cada peça? Referência para quem acompanha: Retire 6: sobram 10; divida por duas peças: 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
