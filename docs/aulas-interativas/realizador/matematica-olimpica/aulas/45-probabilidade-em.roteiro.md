# Aula 45 · Dependência, condicionamento e equiprobabilidade

**Objetivo observável:** Explicar e aplicar dependência, condicionamento e equiprobabilidade, conferindo condições e resultado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** fala integral, com ilustrações matemáticas próprias. Nenhuma voz ou gravação é declarada pronta.

**Personagens:** toda criança ilustrada é Dedé ou Debinha, conforme as referências oficiais em `matematica-olimpica/assets/personagens/`. Preservar rosto, cabelo, óculos, proporções e estilo. Pose, expressão e figurino podem variar. O Zappy conduz as instruções da atividade; o avatar docente explica a matéria.

**Personagens adultos:** usar André e Débora como evoluções adultas do Dedé e da Debinha, mantendo fisionomia reconhecível. No Realizador aluno, representar adultos jovens de 18 a 24 anos; nos casos de mediação, ajustar ao papel da cena. A escolha do avatar docente Helena ou Júlio permanece independente.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participacao:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidencia:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Formaderegistro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A ideia que organiza a solução

**Clipe:** `video-45-ideia`

**Na tela:** No "O espaço amostral precisa corresponder ao experimento", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] O espaço amostral precisa corresponder ao experimento. Resultados ordenados de dois lançamentos são pares, e suas somas não são equiprováveis. Para a união de eventos, some probabilidades e retire a interseção contada duas vezes. Uma probabilidade condicional restringe o universo aos casos em que a condição ocorreu; divida a interseção pela probabilidade da condição quando ela for positiva. Independência significa que conhecer um evento não altera a chance do outro; não é o mesmo que eventos disjuntos. Em retiradas sem reposição, a composição muda a cada etapa. Para ensaios independentes com duas saídas e chance fixa, a lei binomial combina a escolha das posições com o produto das probabilidades. Uma simulação pode apoiar a intuição, mas a justificativa depende do modelo e de suas hipóteses.
```

## Parte 2 · Casos favoráveis, casos possíveis

**Clipe:** `video-45-ideia-1`

**Na tela:** No "Comece dizendo o que esta situação pede", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Comece dizendo o que esta situação pede. Escolha desenho, tabela ou conta para acompanhá-la. Atualize o conjunto de possibilidades pela informação recebida. Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O novo universo é {2,4,6}, três possibilidades equiprováveis. Se alguma operação ou palavra for nova, retome-a com o exemplo antes de avançar.
```

## Parte 3 · Contar para calcular

**Clipe:** `video-45-ideia-2`

**Na tela:** No "Use a representação que ajudar a organizar os dados e registre uma previsão", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Use a representação que ajudar a organizar os dados e registre uma previsão. Atualize o conjunto de possibilidades pela informação recebida. Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O novo universo é {2,4,6}, três possibilidades equiprováveis. Compare o raciocínio com o modelo. Apoio de leitura continua disponível.
```

## Parte 4 · Ou, e, não

**Clipe:** `video-45-ideia-3`

**Na tela:** No "Resolva este caso em etapas e mantenha um registro que permita retomar depois", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Resolva este caso em etapas e mantenha um registro que permita retomar depois. Atualize o conjunto de possibilidades pela informação recebida. Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O contrário é nenhuma cara, com chance 1 dividido por 4. Logo, 1 menos 1 dividido por 4 é igual a 3 dividido por 4. Confira a unidade e as condições; você pode explicar por fala ou esquema antes da escrita.
```

## Parte 5 · Dado que...

**Clipe:** `video-45-ideia-4`

**Na tela:** No "Observe uma mudança na pergunta e decida quais partes do método permanecem úteis", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Observe uma mudança na pergunta e decida quais partes do método permanecem úteis. Atualize o conjunto de possibilidades pela informação recebida. Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. O contrário é nenhuma cara, com chance 1 dividido por 4. Logo, 1 menos 1 dividido por 4 é igual a 3 dividido por 4. Diga por que a resposta atende à situação, além de conferir a conta.
```

## Parte 6 · Decidir com probabilidade

**Clipe:** `video-45-ideia-5`

**Na tela:** No "Prepare uma justificativa para este novo caso, com o apoio necessário", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Atualize o conjunto de possibilidades pela informação recebida.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Prepare uma justificativa para este novo caso, com o apoio necessário. Atualize o conjunto de possibilidades pela informação recebida. Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. P(A) é igual a 1 dividido por 2; P(B) é igual a 1 dividido por 3; interseção é igual a {6}, chance 1 dividido por 6, igual ao produto. São independentes e não disjuntos, pois 6 pertence a ambos. Combine uma retomada em outro contexto e observe se consegue escolher o método. A experiência anterior não dispensa essa verificação.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-45-conferir`

**Na tela:** No "Tratar somas equiprováveis porque os dados são justos, ou confundir independência com impossibilidade de acontecer junto", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Tratar somas equiprováveis porque os dados são justos, ou confundir independência com impossibilidade de acontecer junto. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Faça você na aula

Na edição da aula, inserir a seção antes do vídeo de fechamento. Escolher uma representação, justificar a estratégia e aplicá-la a outro problema.

Pedir uma hipótese antes de consultar o apoio. Depois da escolha, orientar a leitura da devolutiva e a passagem para o segundo caso.

### Explore o caso

Dois lançamentos independentes de moeda justa. Qual chance de sair pelo menos uma cara?

**Apoio.** Conte o caso que fica de fora: duas coroas.

**Resposta e devolutiva.** 3/4. Duas coroas têm chance 1/4. O complementar vale 3/4.

### Aplique em outro caso

Entre 10 pessoas, 6 usam ônibus e 2 dessas também usam bicicleta. Entre quem usa ônibus, qual fração também pedala?

**Apoio.** Reduza o espaço de referência às pessoas que usam ônibus.

**Resposta e devolutiva.** 1/3. A referência tem 6 pessoas. Duas em seis dão 1/3.
