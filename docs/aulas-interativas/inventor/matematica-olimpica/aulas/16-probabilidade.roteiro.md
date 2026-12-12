# Aula 16 · Contar chances sem supor igualdade indevida

**Objetivo observável:** Explicar e aplicar contar chances sem supor igualdade indevida, conferindo condições e resultado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** fala integral, com ilustrações matemáticas próprias. Nenhuma voz ou gravação é declarada pronta.

**Personagens:** toda criança ilustrada é Dedé ou Debinha, conforme as referências oficiais em `matematica-olimpica/assets/personagens/`. Preservar rosto, cabelo, óculos, proporções e estilo. Pose, expressão e figurino podem variar. O Zappy conduz as instruções da atividade; o avatar docente explica a matéria.

**Evolução dos personagens:** usar Dedé e Debinha em transição ou versão adolescente adequada a esta faixa. Preservar a fisionomia reconhecível dos originais; amadurecer proporções, postura, expressão e figurino. Conferir lado a lado com as referências oficiais antes de aprovar a arte.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participacao:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidencia:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Formaderegistro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A ideia que organiza a solução

**Clipe:** `video-16-ideia`

**Na tela:** No "Probabilidade compara casos favoráveis e possíveis quando os resultados elementares têm a mesma chance", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Probabilidade compara casos favoráveis e possíveis quando os resultados elementares têm a mesma chance. Uma roleta com setores de tamanhos diferentes não permite contar setores como se fossem iguais. Duas etapas pedem pares ordenados ou uma árvore; retirar uma peça sem reposição modifica a segunda escolha. O evento contrário pode simplificar a conta: chance de pelo menos um sucesso é um menos a chance de nenhum sucesso. Frequência observada em poucas tentativas pode diferir da probabilidade teórica. Uma simulação ajuda a comparar, mas não demonstra a fórmula. Antes de calcular, declare o experimento, seus resultados possíveis e por que o modelo é adequado. Confira se a resposta fica entre zero e um e se respeita casos extremos.
```

## Parte 2 · Medir uma chance

**Clipe:** `video-16-ideia-1`

**Na tela:** No "Vamos começar por um caso concreto e dar significado a cada símbolo usado", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma urna tem 5 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Defina os resultados possíveis e confira se têm a mesma chance.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Vamos começar por um caso concreto e dar significado a cada símbolo usado. Defina os resultados possíveis e confira se têm a mesma chance. Uma urna tem 5 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Casos favoráveis é igual a 5; possíveis é igual a 8; chance é igual a 5 dividido por 8. Relacione o resultado ao desenho ou à tabela antes de generalizar. Compare outro caso: Um saco tem 3 fichas verdes e 2 amarelas, iguais ao toque. Qual é a chance de sortear uma verde? Pause para tentar. Ao continuar, confira: São 3 fichas favoráveis entre 5 no total: 3 dividido por 5.
```

## Parte 3 · Duas escolhas, novos casos

**Clipe:** `video-16-ideia-2`

**Na tela:** No "Formule uma previsão para este segundo caso e registre por que a espera", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma urna tem 6 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Defina os resultados possíveis e confira se têm a mesma chance.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Formule uma previsão para este segundo caso e registre por que a espera. Defina os resultados possíveis e confira se têm a mesma chance. Uma urna tem 6 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Casos favoráveis é igual a 6; possíveis é igual a 10; chance é igual a 6 dividido por 10. Compare previsão e resultado. Separe o que observou da explicação que propôs. Compare outro caso: Uma moeda equilibrada é lançada duas vezes. Quantas sequências de resultados são possíveis? Pause para tentar. Ao continuar, confira: As sequências são cara-cara, cara-coroa, coroa-cara e coroa-coroa: quatro.
```

## Parte 4 · Casos favoráveis e possíveis

**Clipe:** `video-16-ideia-3`

**Na tela:** No "Acompanhe a mesma relação numa representação diferente", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma urna tem 2 peças A e 5 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Defina os resultados possíveis e confira se têm a mesma chance.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Acompanhe a mesma relação numa representação diferente. Defina os resultados possíveis e confira se têm a mesma chance. Uma urna tem 2 peças A e 5 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Primeira A: 2 dividido por 7. Segunda A, após A: 1 dividido por 6. Multiplique. Indique o que cada parte do registro representa e onde as duas leituras concordam. Compare outro caso: Uma sacola tem 3 fichas azuis e 5 amarelas, todas com a mesma chance. Qual é a probabilidade de retirar azul? Pause para tentar. Ao continuar, confira: Em casos equiprováveis, a probabilidade é favoráveis dividido pelo total.
```

## Parte 5 · Eventos em sequência

**Clipe:** `video-16-ideia-4`

**Na tela:** No "Teste uma mudança por vez e observe quais condições continuam necessárias", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Uma urna tem 3 peças A e 6 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Defina os resultados possíveis e confira se têm a mesma chance.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Teste uma mudança por vez e observe quais condições continuam necessárias. Defina os resultados possíveis e confira se têm a mesma chance. Uma urna tem 3 peças A e 6 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Primeira A: 3 dividido por 9. Segunda A, após A: 2 dividido por 8. Multiplique. Um caso favorável pode apoiar uma hipótese, mas sozinho não prova que ela vale sempre. Compare outro caso: Uma sacola tem 5 fichas azuis e 7 amarelas, todas com a mesma chance. Qual é a probabilidade de retirar azul? Pause para tentar. Ao continuar, confira: Em casos equiprováveis, a probabilidade é favoráveis dividido pelo total.
```

## Parte 6 · Modelo e frequência

**Clipe:** `video-16-ideia-5`

**Na tela:** No "Agora a tarefa pede explicar ou justificar", apresentar a relação desta parte [na edição: Mostrar o enunciado por etapas, usando exatamente estes dados: Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7. Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. Defina os resultados possíveis e confira se têm a mesma chance.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Agora a tarefa pede explicar ou justificar. Prepare um argumento antes de conferir. Defina os resultados possíveis e confira se têm a mesma chance. Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7. Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. Há 36 pares ordenados equiprováveis. Soma 2 só tem (1,1): 1 dividido por 36. Soma 7 tem seis pares: 6 dividido por 36 é igual a 1 dividido por 6. As somas não são equiprováveis. Confira se o argumento atende a todos os casos declarados. Uma fala ou um esquema pode preparar a escrita. Compare outro caso: Uma sacola tem 7 fichas azuis e 9 amarelas, todas com a mesma chance. Qual é a probabilidade de retirar azul? Pause para tentar. Ao continuar, confira: Em casos equiprováveis, a probabilidade é favoráveis dividido pelo total.
```

## Parte 7 · Uma escolha sua

**Clipe:** `video-16-conferir`

**Na tela:** No "Dividir pelo número de categorias quando elas têm chances diferentes, ou manter a composição inicial após", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.].

**Fala para ElevenLabs:**

```text
[engaging, energetic, conversational voice] Dividir pelo número de categorias quando elas têm chances diferentes, ou manter a composição inicial após uma retirada sem reposição. Antes de calcular, escolha uma representação. Depois, volte à pergunta e confira todas as condições. Na biblioteca, você vai reencontrar essa ideia com apoios diferentes. Quando terminar, clique em Concluir aula.
```

## Verificação formativa

Uma urna tem 4 peças A e 4 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A?

**Referência para quem acompanha:** Primeira A: 4/8. Segunda A, após A: 3/7. Multiplique.

## Experiência ou aplicação breve

Urna e roleta com modelo explícito; previsão, simulação em lotes e comparação entre frequência e valor teórico.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
