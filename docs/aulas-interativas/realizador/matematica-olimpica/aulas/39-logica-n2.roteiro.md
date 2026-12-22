# Aula 39 · Dedução em cadeia e análise de procedimentos

**Objetivo observável:** Tirar de uma regra “todo A é B” a conclusão garantida para um caso que é A, encadear duas regras e mostrar com um único contraexemplo que a volta (“todo B é A”) não está garantida.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-39.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Quando a regra vale para todos

**Clipe:** `video-39-ideia`

**Na tela:** No "No escritório da Débora, a regra é: toda nota fiscal acima de mil reais vai para a pasta da auditoria.", escritório de contabilidade; Débora com uma nota fiscal na mão; na parede, o aviso da regra; na mesa, a pasta vermelha “Auditoria”. Helena à esquerda. No "Escreva a regra como: se A, então B.", no quadro: A → B; sob o A, “nota acima de R$ 1.000”; sob o B, “vai para a auditoria”; embaixo, “todo A é B”. No "Por que a conclusão é garantida: a regra fala de todas as notas acima de mil, sem exceção, e a nota de mil e duzentos é uma delas.", a nota de R$ 1.200 entra no círculo “acima de R$ 1.000”, que está dentro do círculo “vai para a auditoria”. No "E uma nota de setecentos reais?", pausa de 3 s: uma nota de R$ 700 aparece fora do círculo menor, com um ponto de interrogação. No "Não diz nada.", a nota de R$ 700 fica fora dos dois círculos, com o rótulo “a regra não fala dela”. No "Agora uma decisão no quadro.", o quadro de decisão com as três áreas fixas; na área Situação, a regra do condomínio e o gato cadastrado. No "Três caminhos: ela recebe, porque a regra vale para todo morador com animal cadastrado; não dá para saber sem ver a etiqueta; ou ver se o gato é bravo.", na área Caminhos, três cartões: “Recebe: a regra vale para todos”, “Só vendo a etiqueta”, “O gato é bravo?”. No "Qual caminho dá uma conclusão garantida?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "O primeiro.", na área Razão: “a regra cobre todos, e ela é um deles”; o cartão “Só vendo a etiqueta” ganha o rótulo “confirma, não deduz”. No "Diga em voz alta a conclusão garantida: todo boleto vencido gera multa, e o boleto da internet venceu.", pausa de 3 s: volta ao quadro de decisão completo, parado, com A → B ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório da Débora, a regra é: toda nota fiscal acima de mil reais vai para a pasta da auditoria. Chegou uma nota de mil e duzentos reais. [confident, clear, unhurried voice] Escreva a regra como: se A, então B. A é ser uma nota acima de mil reais; B é ir para a pasta da auditoria. A seta quer dizer: todo caso de A é caso de B. [pleased, lively voice] Por que a conclusão é garantida: a regra fala de todas as notas acima de mil, sem exceção, e a nota de mil e duzentos é uma delas. Se a regra vale para todos, ela vale para o caso que você tem na mão. A condição: a regra é de todos, não da maioria. [curious] E uma nota de setecentos reais? A regra diz para onde ela vai? [short pause] [reassuring, encouraging voice] Não diz nada. A regra só fala das notas acima de mil; essa vai para onde outras regras mandarem. [thoughtful] Agora uma decisão no quadro. No condomínio da Débora, todo morador com animal cadastrado recebe a etiqueta do elevador. A vizinha do quinto andar tem um gato cadastrado. [engaging, energetic, conversational voice] Três caminhos: ela recebe, porque a regra vale para todo morador com animal cadastrado; não dá para saber sem ver a etiqueta; ou ver se o gato é bravo. [curious] Qual caminho dá uma conclusão garantida? [short pause] [pleased, lively voice] O primeiro. A regra cobre todos os moradores com animal cadastrado, e ela é um deles. Ver a etiqueta só confirmaria o que a regra já garante. [upbeat, encouraging voice] Diga em voz alta a conclusão garantida: todo boleto vencido gera multa, e o boleto da internet venceu. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A volta da regra

**Clipe:** `video-39-ideia-1`

**Na tela:** No "Na loja, a regra é: todo cliente com o cartão da loja ganha frete grátis.", loja de materiais; André no caixa com o pedido “frete grátis”; Débora no balcão. No cartaz, “Cartão da loja: frete grátis”. Helena à esquerda. No "O André olha o histórico do balcão: nos últimos pedidos com frete grátis, quase todos eram de clientes com cartão.", na metade esquerda, o histórico do André: uma lista de pedidos com frete grátis, quase todos com o ícone do cartão. No "A Débora procura um caso que cumpre a regra e quebra a volta: uma compra grande, sem cartão, com frete grátis pela promoção.", na metade direita, na mesma altura: A → B e, riscada, B → A; embaixo, o contraexemplo “compra grande, sem cartão, frete grátis”. No "E se a loja dissesse: só quem tem o cartão ganha frete grátis?", pausa de 3 s: as duas metades paradas; a regra do cartaz muda para “Só com o cartão: frete grátis”, com um ponto de interrogação. No "Passaria: só quem tem é outra regra, que fala justamente da volta.", na direita, “só quem tem” ganha contorno e B → A deixa de estar riscada; o contraexemplo some. No "O histórico mostra o que costuma acontecer e ajuda a estimar, mas não garante.", embaixo da esquerda, “Mostra o costume”; embaixo da direita, “Um caso decide: a volta não vale, sem o só”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 39; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. No "Na placa, uma regra sobre os quadrados.", visual do jogo: a placa da regra e o cartão virado, só com o contorno do quadrado. No "Antes de virar, aposte: a regra basta para saber como o cartão é por dentro?", pausa de 3 s: ninguém toca a placa nem o cartão.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, a regra é: todo cliente com o cartão da loja ganha frete grátis. Um cliente ganhou frete grátis. Ele tem o cartão? [engaging, energetic, conversational voice] O André olha o histórico do balcão: nos últimos pedidos com frete grátis, quase todos eram de clientes com cartão. Para ele, deve ter. [confident, clear, unhurried voice] A Débora procura um caso que cumpre a regra e quebra a volta: uma compra grande, sem cartão, com frete grátis pela promoção. A regra continua cumprida, e a volta cai. Um único caso que cumpre a regra e quebra a volta derruba a volta. [curious] E se a loja dissesse: só quem tem o cartão ganha frete grátis? A volta passaria a valer? [short pause] [reassuring, encouraging voice] Passaria: só quem tem é outra regra, que fala justamente da volta. Com ela, a promoção sem cartão não existiria. [pleased, lively voice] O histórico mostra o que costuma acontecer e ajuda a estimar, mas não garante. O contraexemplo decide com um caso só: a volta não está garantida, a não ser que a regra diga só. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ler a regra, olhar o cartão e concluir. [engaging, energetic, conversational voice] Na placa, uma regra sobre os quadrados. O cartão virado mostra só o contorno de um quadrado. [curious] Antes de virar, aposte: a regra basta para saber como o cartão é por dentro? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Comece pelo plano: toque na placa e leia a regra. Rever: “No vídeo: se a regra vale para todos, ela vale para o caso que você tem na mão.”
2. **Agora outro caso:** Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra. Rever: “No vídeo: um único caso que cumpre a regra e quebra a volta derruba a volta.”

**Verificação da apostila:** Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa. Referência para quem acompanha: Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o crachá da portaria

**Clipe:** `video-39-conferir`

**Na tela:** No "O André ajuda na portaria do cursinho numa noite de simulado.", sala do cursinho, perto da porta; André com a lista do simulado; Débora sentada numa carteira. Helena à esquerda. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Todo aluno matriculado tem crachá.” 2. “A pessoa mostrou um crachá.” 3. “Quem tem crachá é aluno.” 4. “Logo, é aluna: entra no simulado.”. No "Procure a linha que ninguém garantiu.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três é a volta da regra.", ao lado da linha 3, um crachá de professora, com um X sobre “quem tem crachá é aluno”; a linha 3 ganha contorno e o rótulo “a volta”. No "O André reescreveu a linha três: ter crachá não garante ser aluno; confiro o nome na lista do simulado.", André risca a linha 3 e escreve “Crachá não garante: conferir na lista.”; Débora confere. No "Diga em voz alta o que a regra todo aluno matriculado tem crachá garante, e o que ela não garante.", pausa de 3 s: a solução reescrita parada, com o crachá ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André ajuda na portaria do cursinho numa noite de simulado. A regra do prédio: todo aluno matriculado tem crachá. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: todo aluno matriculado tem crachá. Dois: uma pessoa mostrou um crachá na portaria. Três: quem tem crachá é aluno matriculado. Quatro: então ela é aluna e pode entrar na sala do simulado. [curious] Procure a linha que ninguém garantiu. [short pause] [reassuring, encouraging voice] A linha três é a volta da regra. Professores e funcionários também têm crachá e cumprem a regra da linha um sem ser alunos. Basta um caso desses para a linha três cair. [pleased, lively voice] O André reescreveu a linha três: ter crachá não garante ser aluno; confiro o nome na lista do simulado. A conclusão da linha quatro só vem depois da lista. [upbeat, encouraging voice] Diga em voz alta o que a regra todo aluno matriculado tem crachá garante, e o que ela não garante. [short pause] Quando terminar, clique em Concluir aula.
```
