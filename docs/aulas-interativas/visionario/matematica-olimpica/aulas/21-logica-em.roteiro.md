# Aula 21 · Argumentos com quantificadores e conectivos

**Objetivo observável:** Tirar de uma regra “para todo” a conclusão que ela garante para um elemento do grupo, derrubar um “para todo” com um único contraexemplo e mostrar que uma implicação não vale ao contrário, achando um caso que respeita a regra e quebra a volta.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-21.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O regulamento da feira de ciências

**Clipe:** `video-21-ideia`

**Na tela:** No "O regulamento da feira de ciências diz: todo projeto que usa eletricidade precisa de um professor orientador.", bancada de projeto; na parede, o regulamento com a regra em destaque; na bancada, o protótipo da Debinha com uma placa solar; Dedé ao lado. Helena à esquerda. No "Dá para concluir que ela precisa de orientador, sem ler o resto do regulamento?", pausa de 3 s: o regulamento e a placa solar, parados. No "Na notação, o A de cabeça para baixo se lê para todo.", ∀x ∈ G, P(x); sob ∀, “para todo”; sob x, “um projeto qualquer”; sob ∈ G, “do grupo dos que usam eletricidade”; sob P(x), “x precisa de orientador”. No "Para todo x do grupo, a propriedade vale.", dentro do círculo G, vários projetos; o da Debinha entra no círculo e ganha a etiqueta P(x) com um visto. No "E se nenhum projeto da feira usar eletricidade?", o Zappy entra voando ao lado da notação; o círculo G aparece vazio. No "Boa pergunta, Zappy!", Helena de frente; o círculo G vazio com a etiqueta “verdadeira, sem exemplo”; ao lado, “derrubar: um x de G sem P(x)”. No "Teste no quadro: todo número primo é ímpar.", o quadro de fronteira, com as três áreas fixas; na área Afirmação: “Todo primo é ímpar”. No "Sete é primo e ímpar: só confirma.", na área Casos: “7” com um visto e “2” com um X vermelho; na área Condição: “primo maior que 2”, com contorno verde. No "Diga em voz alta: o que basta mostrar para derrubar uma frase com para todo?", pausa de 3 s: volta à notação e ao quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O regulamento da feira de ciências diz: todo projeto que usa eletricidade precisa de um professor orientador. O projeto da Debinha usa uma placa solar. [curious] Dá para concluir que ela precisa de orientador, sem ler o resto do regulamento? [short pause] [confident, clear, unhurried voice] Na notação, o A de cabeça para baixo se lê para todo. Para todo x do grupo G, P de x: o x é um projeto qualquer, G é o grupo dos que usam eletricidade, e P de x diz que x precisa de orientador. [pleased, lively voice] Para todo x do grupo, a propriedade vale. Não sobra nenhum de fora. O projeto da Debinha é um x do grupo, então vale para ele também. [curious] E se nenhum projeto da feira usar eletricidade? [thoughtful] Boa pergunta, Zappy! A regra continua verdadeira, só que sem ninguém para conferir. Para derrubar um para todo, é preciso mostrar um x do grupo sem a propriedade. Teste no quadro: todo número primo é ímpar. [engaging, energetic, conversational voice] Sete é primo e ímpar: só confirma. Dois é primo e é par: derruba. A condição que salva é o domínio: todo primo maior que dois é ímpar. [upbeat, encouraging voice] Diga em voz alta: o que basta mostrar para derrubar uma frase com para todo? [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A porta aberta: tabela-verdade ou contraexemplo

**Clipe:** `video-21-ideia-1`

**Na tela:** No "No jogo do Dedé, a regra é: se o personagem pega a chave, a porta abre.", quarto do Dedé; no monitor, a fase do jogo com a porta aberta e o personagem longe da chave; Dedé no teclado, Debinha ao lado. Helena à esquerda. No "A Debinha procurou no código um caso com a porta aberta e sem a chave.", na metade esquerda, o código do jogo; o bloco “quando o tempo acaba: abrir a porta” se acende, com a porta aberta e a chave no chão ao lado. No "O Dedé chamou de p o personagem pega a chave, e de q a porta abre.", na metade direita, na mesma altura, a tabela-verdade de p → q com quatro linhas (V V V, V F F, F V V, F F V); sob p, “pega a chave”; sob q, “a porta abre”; sob a seta, “se… então”; a linha F V V acesa. No "As duas respostas concordam.", pausa de 3 s: as duas metades paradas. No "O contraexemplo da Debinha prova que esta volta falha.", embaixo do código, “derruba esta volta”; embaixo da tabela, “vale para qualquer p e q”, com contorno verde; ao lado, as colunas de p → q e de ¬q → ¬p, iguais, e a de q → p, diferente. No "Agora é a sua vez, com cartões.", fusão para o palco do jogo da aula 21; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. No "A placa diz: todo triângulo é liso.", visual do jogo: a placa “Todo triângulo é liso” e o cartão virado com o contorno de um triângulo. No "Antes de tocar, aposte: a regra fala de todo triângulo.", pausa de 3 s: o cartão continua virado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, a regra é: se o personagem pega a chave, a porta abre. Um jogador viu a porta aberta e perguntou: então ele pegou a chave? [engaging, energetic, conversational voice] A Debinha procurou no código um caso com a porta aberta e sem a chave. Achou: quando o tempo da fase acaba, a porta abre sozinha. O Dedé chamou de p o personagem pega a chave, e de q a porta abre. Na tabela-verdade de se p então q, a frase só é falsa quando p é verdade e q é falsa. Na linha com p falsa e q verdade, a regra continua valendo. [curious] As duas respostas concordam. Qual delas serve para qualquer outra regra? [short pause] [pleased, lively voice] O contraexemplo da Debinha prova que esta volta falha. A tabela do Dedé vale para qualquer implicação: se p então q não diz se q então p. Um caso com q e sem p derruba a volta. E a mesma tabela mostra que se não q, então não p diz o mesmo que a regra. [upbeat, encouraging voice] Agora é a sua vez, com cartões. O plano tem três passos: ler a regra, olhar o cartão e concluir. [engaging, energetic, conversational voice] A placa diz: todo triângulo é liso. O cartão está virado, e só aparece o contorno de um triângulo. [curious] Antes de tocar, aposte: a regra fala de todo triângulo. Ela diz algo dos quadrados? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Comece pelo plano: toque na placa e leia a regra. Rever: “No vídeo: para todo x do grupo, a propriedade vale. Não sobra nenhum de fora.”
2. **Agora outro caso:** Um cartão é liso. Precisa ser quadrado? Monte cartões e teste a regra. Rever: “No vídeo: se p então q não diz se q então p. Um caso com q e sem p derruba a volta.”

**Verificação da apostila:** Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa. Referência para quem acompanha: Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o livro da biblioteca

**Clipe:** `video-21-conferir`

**Na tela:** No "A regra da biblioteca da escola: o livro sai se a pessoa tem a carteirinha ou se um professor assina o pedido.", sala da 2ª série; na porta, o cartaz da biblioteca com a regra; Dedé com o livro na mão e sem carteirinha; Debinha escrevendo no caderno. Helena à esquerda. No "Dedé, sem a carteirinha, seu livro não sai hoje.", Debinha fala, levantando os olhos do caderno para o Dedé; nada mais se mexe. No "Ela escreveu um argumento em linhas.", a prova em linhas da Debinha: “1. O Dedé não tem a carteirinha.” “2. Para o livro sair, é preciso a carteirinha.” “3. Logo, o livro não sai. Vale sempre.”. No "Procure o caso em que o livro do Dedé sai mesmo assim.", pausa de 3 s: nada se mexe; as três linhas paradas. No "Se a professora de física assina o pedido, o livro sai.", o pedido com a assinatura da professora aparece ao lado; a linha 2 ganha um contorno laranja. No "A frase A ou B só é falsa quando as duas são falsas: a negação de A ou B é não A e não B.", embaixo da prova: ¬(A ∨ B) = ¬A ∧ ¬B; sob A, “tem a carteirinha”; sob B, “um professor assina”; uma tabela pequena com a única linha F F acesa. No "A Debinha reescreveu a linha dois: o livro não sai só se faltam as duas coisas, a carteirinha e a assinatura.", a linha 2 riscada e, ao lado, “2. O livro não sai só sem carteirinha E sem assinatura.”. No "Enuncie em voz alta quando uma frase com ou é falsa.", pausa de 3 s: a cena parada na prova reescrita e na notação.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A regra da biblioteca da escola: o livro sai se a pessoa tem a carteirinha ou se um professor assina o pedido. O Dedé esqueceu a carteirinha. [confident, clear, unhurried voice] Dedé, sem a carteirinha, seu livro não sai hoje. Ela escreveu um argumento em linhas. Linha um: o Dedé não tem a carteirinha. Linha dois: para o livro sair, é preciso a carteirinha. Linha três: logo, o livro do Dedé não sai. Vale sempre. [curious] Procure o caso em que o livro do Dedé sai mesmo assim. [short pause] [reassuring, encouraging voice] Se a professora de física assina o pedido, o livro sai. A linha dois trocou o ou por uma condição só, como se a outra saída não existisse. [confident, clear, unhurried voice] A frase A ou B só é falsa quando as duas são falsas: a negação de A ou B é não A e não B. O argumento da Debinha vale só no caso em que ninguém assinou. [pleased, lively voice] A Debinha reescreveu a linha dois: o livro não sai só se faltam as duas coisas, a carteirinha e a assinatura. [upbeat, encouraging voice] Enuncie em voz alta quando uma frase com ou é falsa. [short pause] Quando terminar, clique em Concluir aula.
```
