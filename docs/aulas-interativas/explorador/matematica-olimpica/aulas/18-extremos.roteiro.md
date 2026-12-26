# Aula 18 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Testar todas as escolhas, guardar cada uma e só então dizer qual é a melhor.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-18.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Testar todas antes de escolher

**Clipe:** `video-18-ideia`

**Na tela:** No "A Debinha vai montar um cercadinho para o coelho com seis placas quadradas de grama.", quintal; Debinha com seis placas de grama e um coelho ao lado. Helena à esquerda. No "Ela quer gastar o mínimo de cerca em volta.", um rolo de cerca aparece ao lado da Debinha. No "Que formato de cercadinho usa menos cerca?", pausa de 3 s: nada se mexe. No "Eu testo todas as formas de juntar as seis placas num retângulo: uma fila de seis, ou duas filas de três.", vista de cima: os dois retângulos de grama aparecem, um de cada vez, e vão para uma tabela. No "Agora conto a cerca em volta de cada um.", o contorno de cada retângulo acende pedaço por pedaço; o 14 e o 10 ficam ao lado de cada um. No "Testei todas, então posso dizer: duas filas de três é o que gasta menos cerca.", os dois cercadinhos lado a lado, na mesma escala, com 14 e 10. No "Desenhe no ar o contorno do cercadinho de duas filas de três.", pausa de 3 s: volta ao quintal; o coelho dentro do cercadinho.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai montar um cercadinho para o coelho com seis placas quadradas de grama. [engaging, energetic, conversational voice] Ela quer gastar o mínimo de cerca em volta. [curious] Que formato de cercadinho usa menos cerca? [short pause] [engaging, energetic, conversational voice] Eu testo todas as formas de juntar as seis placas num retângulo: uma fila de seis, ou duas filas de três. [confident, clear, unhurried voice] Agora conto a cerca em volta de cada um. A fila de seis precisa de catorze pedaços. As duas filas de três precisam de dez. Essa volta inteira se chama contorno. [pleased, lively voice] Testei todas, então posso dizer: duas filas de três é o que gasta menos cerca. [upbeat, encouraging voice] Desenhe no ar o contorno do cercadinho de duas filas de três. [short pause] A volta completa tem dez pedacinhos de cerca.
```

## Parte 2 · Será que existe uma melhor?

**Clipe:** `video-18-aplicar`

**Na tela:** No "Para achar a melhor forma, a gente testa todas.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "O Dedé também quer um cercadinho, com oito placas de grama.", quintal; Dedé com oito placas. Helena à esquerda. No "Ele montou uma fila de oito e contou dezoito pedaços de cerca.", vista de cima: a fila de oito com o contorno de 18. No "Achei, esse é o meu cercadinho!", volta ao quintal; Dedé fala, satisfeito, ao lado da fila de oito. No "Será que existe outra escolha melhor?", pausa de 3 s: nada se mexe. No "Ainda falta testar: duas filas de quatro.", o retângulo de 2 por 4 aparece ao lado, com o contorno de 12. No "Doze é menos que dezoito!", os dois retângulos lado a lado, na mesma escala. No "Por isso eu guardo cada escolha numa tabela e só paro quando testei todas.", uma tabela com cada retângulo testado ao lado do seu contorno: uma fila de oito, 18; duas filas de quatro, 12. No "Agora é a sua vez, com doze quadradinhos.", fusão para o palco do jogo da aula 18: doze quadradinhos soltos e a tabela vazia. No "Qual deles tem o menor contorno?", pausa de 3 s: nenhum retângulo montado.

**Fala para ElevenLabs:**

```text
[thoughtful] Para achar a melhor forma, a gente testa todas. [upbeat, welcoming voice] O Dedé também quer um cercadinho, com oito placas de grama. [thoughtful] Ele montou uma fila de oito e contou dezoito pedaços de cerca. [interested, animated voice] Achei, esse é o meu cercadinho! [curious] Será que existe outra escolha melhor? [short pause] [engaging, energetic, conversational voice] Ainda falta testar: duas filas de quatro. Em volta, doze pedaços de cerca. [pleased, lively voice] Doze é menos que dezoito! A escolha que funcionou primeiro não era a melhor. [engaging, energetic, conversational voice] Por isso eu guardo cada escolha numa tabela e só paro quando testei todas. [upbeat, encouraging voice] Agora é a sua vez, com doze quadradinhos. Que retângulos dá para fazer? [curious] Qual deles tem o menor contorno? [short pause] [upbeat, encouraging voice] Faça um retângulo de cada vez e compare as voltas inteiras.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.

1. **Como no vídeo:** Mude as linhas e guarde cada retângulo que fechar. Rever: “No vídeo: eu testo todas as formas de juntar as seis placas num retângulo.”
2. **Agora outro caso:** Agora são 16 quadradinhos. Guarde cada retângulo que fechar. Rever: “No vídeo: eu guardo cada escolha numa tabela e só paro quando testei todas.”

**Verificação da apostila:** Com 12 quadradinhos, monte todos os retângulos que conseguir. Qual é o menor contorno? Referência para quem acompanha: Uma linha de 12 tem contorno 26; duas de 6, 16; três de 4, 14. O menor é 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
