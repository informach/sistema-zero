# Aula 4 · Criar problemas realmente básicos, intermediários e avançados

**Objetivo observável:** Escrever três problemas do mesmo tema que mudam a decisão matemática (aplicar uma relação, organizar casos com uma restrição, provar um limite e construir o caso que o atinge) e explicar a diferença, sem subir o nível só com números maiores.

**Pré-requisitos e apoio:** Não exige formação em matemática olímpica: cada aula mostra o problema, a pergunta que o professor faz e o que observar. Casos comentados, perguntas de reflexão e planos de ação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz do Júlio gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-04.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** o Júlio, professor de matemática, conduz e fala, com o figurino de professor do acervo flat 2D (`art/aulas/flat-2d/`). Os alunos da cena são o Dedé e a Debinha na versão da faixa da turma (criança até o Construtor, depois Inventor, Arquiteto e Visionário); a turma em volta aparece em silhuetas, sem rosto. No clipe que o storyboard indica, um deles diz uma frase curta com a própria voz (o que sente, aposta ou objeta, nunca a resposta). O Zappy só entra na abertura do curso, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta para quem assiste é a vez de pensar na própria turma. A imagem fica parada, o Júlio fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Parte 1 · O avançado com número grande

**Clipe:** `video-4-ideia`

**Na tela:** No "No sexto ano, eu montei três listas de contagem:", sala do sexto ano; três pilhas de folhas na mesa do professor, com etiquetas “Básico”, “Intermediário” e “Avançado”. No "Na básica, três sucos e quatro sanduíches.", duas folhas lado a lado: “3 sucos, 4 sanduíches” e “30 sucos, 40 sanduíches”, com a mesma pergunta embaixo. No "Quem resolveu a básica resolveu a avançada do mesmo jeito, só com uma conta maior.", o Dedé entrega as duas folhas resolvidas ao mesmo tempo. No "Professor, o avançado é igual ao básico, só com número grande.", o Dedé fala, segurando as duas folhas; nada mais se mexe. No "Se o número grande não muda o nível, o que muda?", pausa de 3 s: as duas folhas paradas lado a lado. No "Muda a decisão que o problema pede.", o Júlio de frente; uma escada de três degraus aparece ao lado dele. No "No básico, aplicar uma relação dita.", os degraus ganham rótulo quando nomeados: “Aplicar”, “Organizar casos”, “Provar e construir”. No "A sua última lista avançada pedia uma decisão nova, ou só uma conta maior?", pausa de 3 s: a escada parada, nenhum degrau marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No sexto ano, eu montei três listas de contagem: básica, intermediária e avançada. [engaging, energetic, conversational voice] Na básica, três sucos e quatro sanduíches. Na avançada, trinta sucos e quarenta sanduíches. [thoughtful] Quem resolveu a básica resolveu a avançada do mesmo jeito, só com uma conta maior. Professor, o avançado é igual ao básico, só com número grande. [curious] Se o número grande não muda o nível, o que muda? [short pause] [confident, clear, unhurried voice] Muda a decisão que o problema pede. Pense em três degraus. No básico, aplicar uma relação dita. No intermediário, organizar casos, por exemplo com uma restrição. No avançado, escolher uma estratégia, provar um limite e construir o caso que chega nele. [curious] A sua última lista avançada pedia uma decisão nova, ou só uma conta maior? [short pause] [upbeat, encouraging voice] Clique em Próxima parte.
```

## Parte 2 · A lanchonete em três níveis

**Clipe:** `video-4-caso`

**Na tela:** No "No mês seguinte, eu refiz as três listas com o mesmo tema, a lanchonete da escola, e com decisões diferentes.", sala de aula; no quadro, o desenho de uma lanchonete com copos de suco e sanduíches. No "Básico:", uma tabela de três linhas e quatro colunas; cada casa acende quando é contada, até o 12. No "Intermediário:", na mesma tabela, a casa laranja com queijo ganha um X e um contorno; o total muda para 11. No "Avançado:", o enunciado do avançado em letra grande no quadro; a tabela anterior fica pequena, no canto. No "A Debinha achou quatro sucos e cinco sanduíches, vinte lanches, nove itens, e parou aí.", o caderno da Debinha: “4 × 5 = 20” e “9 itens”, com um ponto final. No "O que ainda falta na solução dela, e que pergunta você faria?", pausa de 3 s: o caderno da Debinha parado. No "Eu perguntei:", no caderno, três tabelas pequenas aparecem uma de cada vez: 4 por 4, 3 por 5, 2 por 6. No "E viu que o máximo, com oito itens, é dezesseis lanches.", duas caixas no quadro: “Construção: 4 sucos e 5 sanduíches” e “Limite: com 8 itens, no máximo 16”. No "É isso que separa os níveis:", o Júlio de frente; ao lado, a escada da cena anterior com os três problemas da lanchonete, um em cada degrau. No "Qual tema da sua turma aguenta esses três degraus?", pausa de 3 s: volta às duas caixas, construção e limite, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No mês seguinte, eu refiz as três listas com o mesmo tema, a lanchonete da escola, e com decisões diferentes. [engaging, energetic, conversational voice] Básico: três sucos e quatro sanduíches. Quantos lanches diferentes, de um suco e um sanduíche? A turma fez uma tabela e chegou a doze. Intermediário: o suco de laranja não pode ir com o sanduíche de queijo. A turma riscou uma casa da tabela: onze. Avançado: a lanchonete quer oferecer pelo menos vinte lanches diferentes com o menor número de itens no cardápio. Quantos itens, no mínimo? [thoughtful] A Debinha achou quatro sucos e cinco sanduíches, vinte lanches, nove itens, e parou aí. [curious] O que ainda falta na solução dela, e que pergunta você faria? [short pause] [confident, clear, unhurried voice] Eu perguntei: e com oito itens, dá? Ela testou quatro e quatro, três e cinco, dois e seis. [pleased, lively voice] E viu que o máximo, com oito itens, é dezesseis lanches. A solução completa tem as duas partes: o cardápio de nove itens que dá vinte, e a razão de oito não bastar. [confident, clear, unhurried voice] É isso que separa os níveis: no básico, aplicar; no intermediário, tirar o caso proibido; no avançado, construir e provar que não dá para fazer melhor. [curious] Qual tema da sua turma aguenta esses três degraus? [short pause] [upbeat, encouraging voice] Clique em Próxima parte.
```

## Parte 3 · Nesta semana: um tema, três decisões

**Clipe:** `video-4-aplicar`

**Na tela:** No "Nesta semana, escolha um tema da sua turma e escreva três problemas, um em cada degrau.", o Júlio de frente; a escada de três degraus com espaços em branco. No "Ao lado de cada um, uma frase:", ao lado de cada degrau, uma linha em branco; a frase “números maiores” aparece no degrau de cima e ganha um X discreto. No "No avançado, combine com a turma o que é uma solução completa:", as duas caixas “Construção” e “Limite” aparecem pequenas ao lado do degrau de cima. No "Pense agora:", pausa de 3 s: a escada parada com os espaços em branco.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Nesta semana, escolha um tema da sua turma e escreva três problemas, um em cada degrau. [confident, clear, unhurried voice] Ao lado de cada um, uma frase: qual decisão nova ele pede. Se a frase do avançado for só que os números são maiores, ele ainda não é avançado. [thoughtful] No avançado, combine com a turma o que é uma solução completa: mostrar que dá, e mostrar que não dá para fazer melhor. [curious] Pense agora: qual tema você vai usar, e qual vai ser a restrição do intermediário? [short pause] [upbeat, encouraging voice] No Faça você, dois casos para decidir o que realmente muda o nível. Clique em Próxima parte.
```

## Faça você na aula

Na edição da aula, inserir a seção depois do último vídeo, antes da conclusão. Ler a evidência de aprendizagem e justificar a próxima decisão didática.

Pedir uma hipótese antes de consultar o apoio. Depois da escolha, orientar a leitura da devolutiva e a passagem para o segundo caso.

### Explore o caso

No 7º ano, o problema básico pede quantas duplas diferentes se formam com quatro alunos. Qual versão é de fato intermediária?

**Apoio.** O intermediário pede para organizar casos, por exemplo com uma restrição.

**Resposta e devolutiva.** Com a condição de que dois alunos não fiquem juntos. A restrição obriga a decidir quais casos saem e a conferir a lista. Com mais alunos, a decisão é a mesma e só a conta cresce.

### Aplique em outro caso

No 9º ano, um problema avançado pede o maior número de peças que cabem numa caixa. Um aluno mostrou um arranjo com dez peças e parou. O que falta?

**Apoio.** Um exemplo que funciona mostra que o valor é possível; ainda falta outra parte.

**Resposta e devolutiva.** Mostrar por que onze peças não cabem. Sem o limite, dez é só um exemplo que deu certo. O argumento de que onze não cabe é o que torna a resposta completa.
