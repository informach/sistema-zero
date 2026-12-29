# Visionário · parecer pedagógico e curricular

29 de dezembro de 2026 · 15 a 17 anos · Ensino Médio

[Conferência das 71 aulas](CONFERENCIA-POR-AULA.md) · [Roteiros e manifestos integrados](REVISAO.md) · [Demonstrações e passos das atividades](simuladores/producao.md)

> Diagnóstico anterior às mudanças. Consulte o [registro da implementação](IMPLEMENTACAO-VISIONARIO.md) e a [lista de atividades atualizada](REVISAO.md) para preparar a gravação.

**Decisão sugerida.** Preservar a estrutura dos três cursos. Antes de gravar, fechar a entrega autoral de Computação, corrigir as falas pontuais de Finanças e definir a progressão de Matemática. É possível avançar em Computação e Finanças sem esperar a ampliação de Matemática.

| Percurso | O que o material permite observar | Decisão |
| --- | --- | --- |
| Computação | O aluno adapta uma regra, simula, testa limites e avalia decisões digitais. Uma parte da produção e comunicação fica em escolhas guiadas. | Preparar a gravação após decidir como o aluno vai apresentar e revisar o painel. |
| Educação financeira | Compara propostas, identifica premissas, calcula valores e distingue riscos em cenários fictícios. | Corrigir as aulas 10 e 13, tornar a 14 atemporal e revisar as hipóteses do simulado. |
| Matemática olímpica | Há trabalho sólido de investigação, contagem, argumentos e contraexemplos. Parte dos pré-requisitos só aparece nas bibliotecas ou já na questão de prova. | Manter como curso olímpico. Para prometer uma formação abrangente do Ensino Médio, ampliar os objetivos e a prática antes de gravar a sequência completa. |

## Critério e limites

Conferi as 71 aulas, 165 partes previstas e 160 momentos de prática nos arquivos integrados do repositório. Cruzei os roteiros, as instruções, as matrizes de autoria, exemplos de solução, o catálogo de ferramentas, os nove pacotes adicionais das bibliotecas e os simulados. Separei três evidências distintas. Uma fala apresenta o conceito. Uma tarefa comprova que houve oportunidade de fazer. Uma produção individual em outro caso permite observar se houve transferência. A simples presença de um código ou o término de uma atividade não certifica aprendizagem.

Usei o **Guia de Perfis Pedagógicos do Sistema Zero**, arquivo original fornecido, seção Visionário, a partir da página 167, especialmente chegada, Matemática, Computação, apoios e observação. A etapa escolar define a referência curricular e a inscrição nas olimpíadas. A idade ajuda a definir a linguagem e os apoios. A leitura é documental e técnica. Não houve aplicação com estudantes, inspeção da conta de aluno em staging, auditoria integral de todas as alternativas dos bancos ou medição de aprendizagem.

## 1. O jeito de ensinar da faixa

| Critério do guia | Evidência observada | Ajuste sugerido |
| --- | --- | --- |
| Começar pelo problema, oferecer autonomia progressiva | A horta, o festival, a primeira remuneração e os modelos matemáticos dão contexto. Há previsão, experiência e outro caso. | Antes do primeiro desafio, oferecer uma tentativa curta, um exemplo guiado e a opção de seguir. Não pedir profissão, dados pessoais ou uma conta real. |
| Oferecer iniciação e aprofundamento | Há pistas e atividades em três níveis. O caminho obrigatório ainda pode pedir a mesma sequência a quem domina o pré-requisito. | Usar o primeiro caso como diagnóstico. Se a pessoa justificar o procedimento, oferecer a variação mais difícil. Se não conseguir, ensinar a operação em tela antes de avaliar o conceito. |
| Produzir para alguém e justificar escolhas | O conselho da horta é um público possível. Só a aula 1 de Computação traz o bloco Crie, opcional. O painel final é predominantemente guiado. | Concluir com uma peça privada que o aluno possa editar e defender. Aceitar uma entrega pequena e bem compreendida. |
| Documentar teste, apoio e revisão | Há histórico, comparação de versões, diário e rubricas. Em 11 laboratórios orientados o aluno compara duas versões. A máquina verifica a comparação e a presença da anotação, sem avaliar o raciocínio escrito. | Pedir qual variável mudou, que resultado apareceu e por que a nova decisão faz sentido. Separar registro, acerto automático e autoavaliação. |
| Permitir diferentes formas de expressão | 55 das 107 partes de Matemática e 8 das 30 de Computação contêm “em voz alta”. É uma oportunidade útil, mas a fala sozinha não deixa registro. | Oferecer também escrita, seleção de evidências e esquema visual. Não exigir microfone, parceiro, postagem pública ou exposição de dados. |

**Modelo de encerramento.** O aluno escolhe uma decisão, testa uma mudança, compara o antes e o depois e deixa uma justificativa curta. Exemplo da horta — “Na primeira versão, uma leitura impossível acionava a bomba. Testei −1 e 0. Agora −1 gera um aviso e 0 continua sendo uma leitura válida.” O sistema conserva o ensaio, identifica a ajuda usada e permite refazer em outro cenário. Reservar esse fechamento para momentos de síntese, sem repetir um formulário em toda aula.

## 2. Computação · Pulso Verde

A [matriz do curso](computacao/producao-flat2d/ALINHAMENTO.md) referencia os **26 códigos EM13CO01 a EM13CO26** do [complemento à BNCC](https://portais.santoandre.sp.gov.br/educacao/wp-content/uploads/sites/17/2026/02/anexo_bncc_computacao.pdf#page=62). A [biblioteca](bibliotecas/computacao/README.md) distribui o aprofundamento pelos três níveis. Há diferenças importantes entre reconhecer uma decisão e ser autor do resultado.

| Habilidades | Evidência e limite | Onde agir |
| --- | --- | --- |
| CO01–06, CO11 e CO16 | Reuso, busca, custo, geração de instruções, limites da automação, previsão e robô. O fluxo executável aproxima a ideia da implementação. | Aulas 1–5 e 15. Fazer o aluno demonstrar um teste que falhou antes da correção e um novo teste que passou. |
| CO07–10, CO12–14 | Redes, privacidade, automação, dados, comparação de grupos e origem das informações. | Aulas 6–11. Na 9, variar composição do conjunto de teste e comparar o erro por grupo. Não é preciso contratar uma IA. |
| CO15, CO17–19, CO23 | A escolha de uma interface, a negociação e a colaboração são em parte simuladas. A simulação individual treina decisões. Não comprova interação real com outros participantes. | Aulas 2, 12 e 14. Usar um registro fictício de navegação, uma revisão recebida e uma contraproposta do conselho. Mostrar o efeito da resposta. Retirar da condição de êxito qualquer observação em dupla sugerida ao mediador. |
| CO20–22 e CO26 | Definir público, crédito e licença é útil. A autoria e a publicação são mais fortes na Mostra Sustentável da biblioteca avançada. | Aulas 10, 13 e 15. Levar o editor e a sala privada ao curso. Criar a peça, testar sem áudio e revisar para outro público. |
| CO24–25 | Rotina de avisos, bem-estar, acolhimento e moderação. | Aulas 11 e 12. Conferir se a pessoa consegue encaminhar sem redistribuir uma mensagem ofensiva. |

**Entrega proposta para a aula 15.** Reaproveitar o painel, a saída do fluxograma e uma fonte. Permitir escolher entre duas apresentações. O conselho simula uma nova restrição, como um sensor fora da faixa. Guardar as versões, os resultados dos testes e a justificativa. A lógica tem correção automática. Clareza, atribuição e acessibilidade recebem critérios de revisão. Preservar a possibilidade de concluir sozinho.

## 3. Matemática · BNCC e olimpíadas

Na coluna de habilidades da [matriz das 42 aulas](matematica-olimpica/producao-flat2d/ALINHAMENTO.md), contei **18 códigos EM13MAT distintos entre os 43 da etapa**, inclusive aproximações e vínculos parciais. É uma contagem de referências explícitas. O trabalho interdisciplinar e as bibliotecas ampliam o alcance. A [BNCC do Ensino Médio](https://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf#page=535) não exige que cada curso isolado esgote a etapa.

**Rever a classificação.** O teorema do resto na aula 8 é um bom aprofundamento olímpico. Trabalhar um cúbico por substituição não demonstra, por si só, modelagem de primeiro ou segundo grau de EM13MAT302. Na aula 10, a indução pela soma dos ímpares também não basta para evidenciar o estudo de uma função afim de EM13MAT501. Na direção oposta, a missão executável da aula 32 fortalece EM13MAT315 e a planilha das aulas 8 e 9 de Computação pode fornecer evidência para EM13MAT102.

### Conexões entre ensino e avaliação

O [Canguru](https://www.cangurudematematicabrasil.com.br/pt-br/o-concurso/regulamento) separa J, para a 1ª e a 2ª séries, e S, para a 3ª. A [OBMEP nível 3](https://www.obmep.org.br/docs/2026/21a_OBMEP_REGULAMENTO-2.pdf) contempla o Ensino Médio. Os [percursos locais](matematica-olimpica/simulados/percursos.json) têm dois simulados de 30 itens, um de 20 e outro discursivo de seis questões. Os formatos estão adequados. A dificuldade não foi calibrada com uma turma. Para o recorte temático, usei também a cópia local do programa Canguru registrada no [inventário de fontes](../../aulas-interativas-tecnico/matematica-olimpica/pesquisa/fontes.json) e o [acervo da OBMEP](https://www.obmep.org.br/provas.htm).

| Item da versão 2 | O que está acontecendo | Ajuste necessário |
| --- | --- | --- |
| J 19 e S 10 → aula 34 | A aula estima raízes. A primeira questão pode ser resolvida por duplicação. A segunda pede conectar logaritmo decimal e quantidade de algarismos. | Ensinar a diferença entre procurar a base e procurar o expoente. Passar por potências de 10 e intervalos. |
| S 13 → aula 6 | A parte de equações não prepara diretamente para uma redução percentual repetida. | Ligar à aula 9 e a uma tabela de fatores sucessivos. Testar perda de 20% por três períodos. |
| S 20 → aula 19 | A aula usa triângulos. A questão pede o tempo que uma roda permanece acima de uma altura. | Fazer uma ponte entre ângulo, altura, gráfico, amplitude, período e leitura do intervalo. |
| S 22 → aula 25 | A atividade trabalha reta e plano. A questão envolve distância no espaço. | Usar a diagonal da base e depois a altura. Pedir duas representações do mesmo percurso. |
| J 29 e S 29 → aula 38 | A prática enumera retângulos inteiros. A receita do cinema exige raciocinar sobre um máximo quadrático. | Mostrar gráfico e tabela. Em J 29 explicitar preços em passos de R$ 0,50 e proporcionalidade da demanda. Se os aumentos só puderem ser inteiros, R$ 22 e R$ 23 empatam. |
| OBMEP 3, fase 2, questão 3 → aula 14 | Calcular ângulos é pré-requisito para investigar o revestimento do piso. | Permitir encaixar polígonos, verificar a volta completa e justificar por que uma disposição falha. |

**Para a OBMEP**, conservar indução, invariantes, contagem por casos, contraexemplos e as discussões após a atividade das aulas 1–23. Nas aulas 10, 22 e 23, pedir uma explicação própria antes de mostrar as lacunas. Reaproveitar as [rubricas e o diário de Matemática](bibliotecas/matematica-olimpica/README.md). O aluno deve poder defender um método diferente do modelo.

**Para quem já domina a base**, reordenar a experiência das aulas 35–42. Manter as recuperações de aritmética para quem precisar e oferecer aos demais o desafio de generalização. A aula 42 pode fechar com a prova do centro do quadrado mágico. A aula 29 precisa de título condizente com soma e diferença. O subtítulo atual promete sinais e frações que ficaram no material complementar.

### Como ampliar até uma formação mais abrangente

Os 25 códigos abaixo estão fora da coluna de referências explícitas da matriz de Matemática. As sugestões agrupam objetivos. Algumas aproveitam o que já existe nas outras disciplinas.

| Complemento | Códigos EM13MAT | O estudante deve conseguir |
| --- | --- | --- |
| Dados e decisões | 101, 102, 104, 106, 202, 406, 407, 510 | Planejar uma amostra da população fictícia, comparar escalas e distribuições, investigar duas variáveis e explicar um limite da conclusão. |
| Projeto de medidas | 201, 313, 314, 505, 506, 509 | Planejar um espaço virtual, comparar piso, escala e projeções, investigar perímetro e área, explicitar precisão e unidades. |
| Função quadrática | 402, 502, 503 | Ir da tabela à expressão e ao gráfico, localizar um extremo e verificar se o valor cabe no domínio. |
| Crescimento, logaritmo e ciclos | 304, 305, 306, 403, 508 | Alternar fatores, expoentes e tempo, inverter a pergunta e investigar o gráfico de uma variação periódica. |
| Integração com Finanças e Computação | 203, 303, 405 | Montar uma planilha de comparação financeira e implementar o procedimento em linguagem de programação, com teste de uma nova entrada. |

A ferramenta de apoio do [simulado](../../../packages/member-shell/src/components/activity-library/explorador-simulado/modelo-visionario.tsx) também merece ajuste. A definição curta de mediana omite a média dos dois centrais para quantidades pares. A razão entre casos favoráveis e possíveis exige equiprobabilidade. A consulta sobre logaritmos deve dar um exemplo de operação inversa.

## 4. Educação financeira · OLITEF

O material local aponta para 2027. Conferi o [regulamento oficial, itens 6.1 a 6.6](https://upmat-gestao.s3.us-west-2.amazonaws.com/Olitef/2027/Regulamento_da_Olimpiada_OLITEF_2027.pdf#page=6), os [materiais oficiais disponíveis](https://www.olitef.com.br/baixar-provas-anteriores), a [matriz da disciplina](educacao-financeira/producao-flat2d/ALINHAMENTO.md) e o [simulado do Visionário](educacao-financeira/avaliacao/simulado.json). O nível 3 atende as três séries do Ensino Médio. Para os subtemas, usei o mapeamento editorial do caderno N3 de 2026 e das provas anteriores. O PDF do caderno não abriu diretamente na consulta desta revisão. Não há aqui uma equivalência certificada com cada microtema de uma prova futura.

| Macrotema | Fácil | Médio | Difícil | Onde se prepara |
| --- | ---: | ---: | ---: | --- |
| Educação financeira básica | 5 | 3 | 2 | Aulas 1–7, 13 e 14 |
| Renda fixa | 3 | 3 | 2 | Aulas 8–11 e 13 |
| Renda variável | 2 | 0 | 0 | Aula 12 e biblioteca de prática |

O simulado confere nos três grupos, número de alternativas, 20 itens, 100 minutos e soma de 74 pontos. A classificação de dificuldade é autoral. A preparação fica mais forte se os itens difíceis de renda fixa tiverem um ensaio anterior com outros valores, especialmente venda antecipada, tributação por prazo e valor presente.

**Correções de conteúdo antes de gravar**

- **10, parte 1.** O exemplo de março está correto. A frase sobre repetir sempre o mesmo dia não contempla o fim do mês. Sugestão de fala — “Neste exemplo, o depósito é do dia vinte e o ciclo termina no dia vinte do mês seguinte. Na virada do mês há uma regra especial para os dias vinte e nove, trinta e trinta e um. Vamos conferir no calendário.” Mostrar a referência ao primeiro dia do mês seguinte e o efeito do menor saldo do período, sem sugerir que qualquer saque zera todo o rendimento. [Banco Central](https://www.bcb.gov.br/estatisticas/remuneradepositospoupanca).
- **13, parte 1.** O cálculo é 1,12 ÷ 1,05 − 1 = 0,06666… A fala diz 6,6%. Sugestão — “O poder de compra cresceu cerca de seis vírgula sete por cento. Se a gente só subtrair as taxas, vai chegar perto, mas vai perder um pedaço da conta.” Mostrar aproximadamente 6,67% na tela. Representar o preço do fone como unidade de poder de compra para evitar a impressão de que se compra uma fração do objeto.
- **14, parte 2.** Usar “A Debinha está se preparando para a OLITEF” para a aula funcionar em qualquer mês.
- **Simulado.** Na questão 14, explicitar o modelo proporcional do CDI, como na aula 9. Na 15, fixar a meta durante todo o exemplo. Na 17, distinguir preço teórico de preço garantido. Na 18, manter o prazo e a base do tributo e revisar a regra antes de cada nova edição. A aula 11 diferencia corretamente o emissor, a plataforma e a cobertura por conglomerado. [FGC](https://fgc.org.br/pt/sobre-garantia-fgc) e [Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026).

## 5. Tecnologia e sequência de implementação

| Prioridade | Reaproveitar primeiro | Ampliar apenas o necessário | Conferência de aceite |
| --- | --- | --- | --- |
| Antes da gravação de Computação | Fluxograma, editor de apresentação, histórico, sala privada e biblioteca avançada | Levar resultados e fontes para uma entrega editável. Incluir uma objeção simulada. | Reabrir o projeto, comparar versões, repetir o teste e distinguir material próprio de conteúdo reutilizado. |
| Antes dos simulados de Matemática | Modos de quadrática, vértice, exponenciais e logaritmos, diagonal espacial, leis de senos e cossenos do [catálogo](../../../packages/core/src/activity-labs/catalog-data.json) | Conectar aula, exemplo, laboratório, nova tentativa e questão equivalente. Acrescentar um modo de ciclos com roda e gráfico vinculados. | Ao mudar o raio, investigar a amplitude. Ao mudar a velocidade, testar o período. Marcar o intervalo acima de uma altura e aplicar a outro exemplo. |
| Antes da gravação de Finanças | Banco, planilha, mercado e comparação de versões | Linha do tempo com depósitos, saques, parcelas, taxa e data de resgate. Pode ser uma visualização da planilha. | O aluno identifica quando muda o saldo, compara na mesma data e explica o que muda ao antecipar um pagamento ou resgate. |
| Progressão transversal | Rubricas, diário, histórico, editor de texto e dados de tentativas | Ligar evidências à aula. O diário local por navegador não assegura retomada em outro dispositivo. Verificar a necessidade de sincronização privada por estudante. | Guardar uma produção, um apoio recebido, uma revisão e a próxima tentativa. Não aceitar só o comprimento de um texto como prova de entendimento. |
| Ampliação curricular | Geometria dinâmica, estatística e oficina de empreendedorismo da faixa | Comparar projeções, testar ladrilhamento e relacionar preço, procura e receita. | O aluno distingue distorção de escala, testando no mapa, e máximo contínuo de uma decisão comercial com passos permitidos. |

A [oficina de empreendedorismo](empreendedorismo/nativo/) já tem demanda, preço, equilíbrio e limite de caixa. Usar uma situação equivalente dentro da aula, sem exigir matrícula prévia. A [digitação](digitacao/nativo/) pode apoiar a escrita de uma fórmula, legenda ou justificativa, sem exigir velocidade para avançar. Toda entrega proposta é individual, privada, com dados fictícios e realizável no ambiente da plataforma.

**Validação pedagógica seguinte.** Fazer uma passagem sem pistas e outra com apoio, errar de propósito, retomar e resolver uma pequena variação sem repetir a demonstração. Registrar se o aluno identificou a tarefa, previu o resultado, percebeu o erro e explicou a mudança. Somente uma aplicação com estudantes pode confirmar ritmo, clareza e autonomia. O diagnóstico registra a situação encontrada antes da implementação.
