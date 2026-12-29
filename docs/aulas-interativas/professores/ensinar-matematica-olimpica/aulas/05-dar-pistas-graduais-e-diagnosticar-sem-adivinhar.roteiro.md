# Aula 5 · Dar pistas graduais e diagnosticar sem adivinhar

**Objetivo observável:** Diante de uma resposta errada, perguntar como o aluno pensou antes de concluir a causa, dar pistas em degraus (sobre a tarefa, sobre a representação e só depois sobre a relação), registrar a ajuda usada e propor um caso novo.

**Pré-requisitos e apoio:** Não exige formação em matemática olímpica: cada aula mostra o problema, a pergunta que o professor faz e o que observar. Casos comentados, perguntas de reflexão e planos de ação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz do Júlio gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-05.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** o Júlio, professor de matemática, conduz e fala, com o figurino de professor do acervo flat 2D (`art/aulas/flat-2d/`). Os alunos da cena são o Dedé e a Debinha na versão da faixa da turma (criança até o Construtor, depois Inventor, Arquiteto e Visionário); a turma em volta aparece em silhuetas, sem rosto. No clipe que o storyboard indica, um deles diz uma frase curta com a própria voz (o que sente, aposta ou objeta, nunca a resposta). O Zappy só entra na abertura do curso, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta para quem assiste é a vez de pensar na própria turma. A imagem fica parada, o Júlio fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Parte 1 · Tente de novo

**Clipe:** `video-5-ideia`

**Na tela:** No "No terceiro ano, eu corrigia as listas com um X e um bilhete:", sala do terceiro ano; o Júlio na mesa do professor com uma pilha de folhas; em cada uma, um X e um bilhete. No "No dia seguinte, os mesmos erros voltavam, nas mesmas questões.", as folhas voltam para a mesa com os mesmos X nos mesmos lugares. No "Tentei de novo e deu errado de novo.", o Dedé fala, devolvendo a folha; a folha fica parada. No "O que falta num tente de novo?", pausa de 3 s: o bilhete “tente de novo” parado sobre a folha. No "Falta informação.", o Júlio de frente; o bilhete some; um balão “Como você pensou?” aparece ao lado dele. No "Depois, as pistas vêm em degraus.", uma escada de três degraus aparece embaixo do balão, um degrau por vez: “Tarefa”, “Representação”, “Relação”. No "Na sua correção de hoje, qual degrau veio primeiro?", pausa de 3 s: a escada parada, nenhum degrau marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No terceiro ano, eu corrigia as listas com um X e um bilhete: tente de novo. [thoughtful] No dia seguinte, os mesmos erros voltavam, nas mesmas questões. Tentei de novo e deu errado de novo. [curious] O que falta num tente de novo? [short pause] [confident, clear, unhurried voice] Falta informação. E, para dar a informação certa, eu preciso saber como ele pensou, antes de adivinhar a causa. Depois, as pistas vêm em degraus. Primeiro, sobre a tarefa. Depois, sobre a representação. Só no fim, sobre a relação. [curious] Na sua correção de hoje, qual degrau veio primeiro? [short pause] [upbeat, encouraging voice] Clique em Próxima parte.
```

## Parte 2 · Quatro notas e três moedas

**Clipe:** `video-5-caso`

**Na tela:** No "Na lista da Mirim, a Debinha empacou neste problema, de uma prova para o terceiro ano.", sala de aula; o Júlio agachado ao lado da carteira da Debinha; a folha no meio. No "A Lia tem quatro notas de dez reais e três moedas de um real.", o enunciado em letra grande, com quatro notas e três moedas desenhadas só de contorno. No "Ela escreveu sete.", na folha da Debinha, um “7” grande; nada é riscado. No "Antes de corrigir, o que você perguntaria a ela?", pausa de 3 s: o “7” parado na folha. No "Eu perguntei como ela pensou.", a Debinha aponta as quatro notas e as três moedas, uma de cada vez; o Júlio olha, sem escrever nada. No "Então ela contou coisas, não dinheiro.", o degrau “Tarefa” da escada acende; ao lado, as palavras “quanto dinheiro” do enunciado ganham contorno. No "Ela ficou em dúvida.", o degrau “Representação” acende; a Debinha desenha as notas com “10” e as moedas com “1”. No "Ela contou de dez em dez nas notas e de um em um nas moedas, e chegou lá sozinha.", cada nota acende quando é contada, de dez em dez; depois cada moeda, de um em um, até o 43; o degrau “Relação” continua apagado. No "No caderno, a ajuda ficou anotada:", o caderno de registro: “Pista: tarefa e desenho”, “Relação: não precisou”, “Caso novo: amanhã”. No "E na sua turma:", pausa de 3 s: volta ao caderno de registro, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na lista da Mirim, a Debinha empacou neste problema, de uma prova para o terceiro ano. [engaging, energetic, conversational voice] A Lia tem quatro notas de dez reais e três moedas de um real. Quanto dinheiro ela tem? [thoughtful] Ela escreveu sete. [curious] Antes de corrigir, o que você perguntaria a ela? [short pause] [confident, clear, unhurried voice] Eu perguntei como ela pensou. Ela apontou as notas e as moedas e juntou: quatro mais três. Então ela contou coisas, não dinheiro. O primeiro degrau foi sobre a tarefa: a pergunta quer saber quantas coisas, ou quanto dinheiro? [engaging, energetic, conversational voice] Ela ficou em dúvida. Segundo degrau, a representação: desenhe as notas e as moedas, e escreva quanto vale cada uma. [pleased, lively voice] Ela contou de dez em dez nas notas e de um em um nas moedas, e chegou lá sozinha. O terceiro degrau nem foi preciso. [confident, clear, unhurried voice] No caderno, a ajuda ficou anotada: pista de tarefa e de desenho. E, no dia seguinte, um caso novo, sem a mesma ajuda: duas notas de cinco e seis moedas de um real. [curious] E na sua turma: depois da pista, o caso novo vem sem a mesma ajuda? [short pause] [upbeat, encouraging voice] Clique em Próxima parte.
```

## Parte 3 · Nesta semana: uma pergunta e três pistas no papel

**Clipe:** `video-5-aplicar`

**Na tela:** No "Nesta semana, escolha um problema da próxima lista e prepare, antes da aula, uma pergunta e três pistas.", o Júlio de frente; um bloquinho ao lado. No "A pergunta é para ver como o aluno pensou.", no bloquinho, quatro linhas aparecem uma de cada vez: “Como você pensou?”, “Tarefa”, “Representação”, “Relação”. No "Ler o enunciado junto é apoio de leitura, e não pista.", ao lado do bloquinho, duas etiquetas: “Leitura” e “Pista”, separadas por uma linha. No "Qual vai ser o problema, e qual será a sua primeira pista sobre a tarefa?", pausa de 3 s: o bloquinho parado com as linhas em branco.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Nesta semana, escolha um problema da próxima lista e prepare, antes da aula, uma pergunta e três pistas. [confident, clear, unhurried voice] A pergunta é para ver como o aluno pensou. As pistas seguem os degraus: a tarefa, a representação, e só no fim a relação. [thoughtful] Ler o enunciado junto é apoio de leitura, e não pista. Anote os dois em separado. [curious] Qual vai ser o problema, e qual será a sua primeira pista sobre a tarefa? [short pause] [upbeat, encouraging voice] No Faça você, dois casos para escolher a pista certa. Clique em Próxima parte.
```

## Faça você na aula

Na edição da aula, inserir a seção depois do último vídeo, antes da conclusão. Ler a evidência de aprendizagem e justificar a próxima decisão didática.

Pedir uma hipótese antes de consultar o apoio. Depois da escolha, orientar a leitura da devolutiva e a passagem para o segundo caso.

### Explore o caso

Numa lista da Mirim, um aluno do 3º ano responde 7 para a pergunta: quantas rodas têm cinco bicicletas? Antes de corrigir, o que fazer?

**Apoio.** O mesmo número errado pode vir de caminhos diferentes.

**Resposta e devolutiva.** Pedir que ele mostre como chegou ao sete. Sem ouvir o caminho, não dá para saber se ele somou cinco e dois, leu errado ou contou outra coisa. A pista certa depende disso.

### Aplique em outro caso

Ele mostrou que juntou as cinco bicicletas com as duas rodas. A pista sobre a tarefa não bastou. Qual é o degrau seguinte?

**Apoio.** Depois da tarefa, vem a representação; a relação fica para o fim.

**Resposta e devolutiva.** Pedir que desenhe as bicicletas com as rodas. O desenho dá outra entrada e deixa a conta com ele. Dizer a multiplicação pula para o último degrau e resolve por ele.
