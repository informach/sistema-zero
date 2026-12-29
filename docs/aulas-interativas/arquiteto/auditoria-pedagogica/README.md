# Arquiteto de Mundos · parecer de currículo e recursos

> **Atualização de implementação** · Este parecer registra o diagnóstico anterior. O [roteiro de validação](../simuladores/IMPLEMENTACAO.md) descreve as mudanças locais nas 67 aulas, com 208 desafios, e os limites da conferência.

**29 de dezembro de 2026 · 13 e 14 anos · 8º e 9º anos.** Escopo de 67 aulas, 156 partes de vídeo planejadas e 171 etapas de prática, incluindo 37 missões adicionais. A auditoria considera o material local integrado e compara os contratos de simulação com o código de `origin/staging` em `0141580dab`. Não houve publicação, gravação nem teste com estudantes.

[Mapa das aulas](../REVISAO.md) · [Computação por habilidade](computacao.md) · [Matemática por habilidade](matematica-olimpica.md) · [Planilha BNCC](bncc.csv) · [Treinos dos simulados](olimpiadas.csv) · [OLITEF por parte](olitef.csv)

## Decisão para a equipe

| Curso | O que manter | O que resolver antes de fechar a gravação |
| --- | --- | --- |
| Computação | A feira como problema que atravessa as aulas, a progressão de estruturas para decisões sobre tecnologia e a verificação de fontes | Dar ao estudante mais controle sobre a solução nas aulas 1, 3, 4, 5, 6 e 15. Corrigir a incompatibilidade do computador antes de capturar sua interface. |
| Matemática | A previsão, os dois casos, a procura de contraexemplos e a revisão de um erro | Priorizar os conteúdos ausentes do 8º e 9º anos. Alinhar os treinos olímpicos às aulas que ensinam a estratégia. Reposicionar a recuperação de operações. |
| Educação Financeira | As decisões da vida adolescente, o uso de valores fictícios e a distribuição do simulado | Fazer a comparação de juros com as duas modalidades, integrar uma encomenda da fábrica e dar uma segunda experiência com carteira. Conferir regras variáveis antes de gravar. |

**Recomendação de sequência.** Manter Computação como primeiro curso a produzir. Fazer uma aula piloto com o contrato integrado, o projeto editável e a retomada funcionando antes de gerar as demais vozes. Educação Financeira demanda ajustes localizados. Matemática requer uma revisão da sequência antes do lote de vídeos.

## 1. O perfil pedagógico na prática

O [guia oficial da plataforma](../../../../packages/core/src/pedagogical-guide/official.json), faixa `arquiteto`, §§ 3407–3432, 3526–3604, 4047–4078, 4158–4218 e 4395–4413, pede uma entrada acessível para iniciantes, planejamento explícito, comparação de soluções, autoria e revisão apoiada em evidências.

| Critério | Evidência nos cursos | Intervenção proposta |
| --- | --- | --- |
| Começar sem pressupor domínio técnico | A playlist apresenta regras na aula 1 de Computação. A prática já pede uma decisão no fluxograma. Em Matemática, a primeira atividade é ordenar três algarismos. | Oferecer uma demonstração de entrada, seta e saída a quem precisar. Em Matemática, começar com um problema de várias restrições que permita identificar quem precisa de revisão. |
| Prever, testar e revisar | A previsão de Computação é opcional. Nas outras disciplinas há escolhas iniciais e revisão. Matemática pede localizar um erro na solução. | Manter a previsão sem nota. Oferecer “ainda não sei” e permitir revisar o próprio primeiro teste depois do retorno. |
| Comparar e defender uma escolha | A aula 6 de Computação aceita duas ordens corretas para as retiradas. Matemática 35 compara perímetros. Finanças 3 inverte o vencedor ao variar o lote. | Guardar duas tentativas e pedir que o aluno aponte o dado decisivo. Aceitar evidência selecionada na tela com uma justificativa curta, inclusive sem teclado. |
| Autoria e transferência | Na aula 15 de Computação há mais de uma configuração válida. Em vários casos os valores, a ordem dos testes e as conclusões já vêm propostos. | Propor um caso com escolha livre de um parâmetro. Introduzir depois uma restrição que peça uma revisão, sem obrigar a refazer o que continua válido. |
| Autonomia e colaboração | Os desafios obrigatórios são individuais. A [matriz de Computação](../computacao/roteiros/BNCC.md) também propõe dupla e alternância de papéis. | Permitir agir como autor e revisor de uma proposta fictícia. A dupla fica opcional. Não registrar colaboração real como demonstrada por trabalho individual. |
| Linguagem, esforço e acessibilidade | Há cenários de grêmio, mapa, transporte, edição e trabalho. Na aula 26 de Matemática o vocabulário do título e as primeiras tarefas se afastam. | Explicar a notação no primeiro uso, manter o dado de consulta na tela e evitar que velocidade de escrita ou leitura seja requisito em outra disciplina. |
| Compreender IA e avaliar informação | Computação 11 confronta uma conclusão da IA com uma amostra e uma promessa patrocinada. | Exibir duas respostas fictícias para os mesmos dados. Pedir que o aluno destaque um erro, confira a origem e reformule uma frase. Isso dispensa envio de dados a serviços externos. |

### Teste pedagógico mínimo antes da gravação

Um iniciante deve conseguir identificar o objetivo, prever ou pedir um exemplo, realizar a ação, ver o efeito até o fim, mexer em uma variável e explicar a diferença. Testar também a reentrada apenas pela segunda parte em outro dia. Nas aulas com demonstração no computador, mostrar o caminho até o aplicativo, o controle real e o resultado. Medir pausas pela decisão ou pelo efeito visual. Preservar três segundos de margem de edição entre as partes.

## 2. Evidência curricular

**Critério editorial.** Direta significa que a prática central é observável. Parcial significa que há base, mas falta uma ação ou representação importante. Lacuna significa que a prática obrigatória não oferece evidência suficiente. Cada habilidade recebe uma classificação, mesmo se aparecer em mais de uma aula. Um exercício de biblioteca pode ajudar a fechar uma lacuna quando for integrado. A classificação não certifica a aprendizagem de um aluno nem equivale a um percentual de cumprimento normativo.

### Computação

A [BNCC Computação](https://goias.gov.br/educacao/wp-content/uploads/sites/40/2025/11/BNCCComputaoCompletodiagramado.pdf#page=52) e a matriz local incluem 11 habilidades anuais de 8º e 10 de 9º. Das 21, encontrei **10 com evidência direta e 11 parciais**. [Ver as 21 linhas](computacao.md).

A questão central é a diferença entre reconhecer uma boa regra e conseguir construí-la. Na aula 3, escolher a parada e a operação de retorno mostra entendimento, mas não garante que o aluno consiga alterar a função e reutilizá-la. A aula 4 tem um bloco próprio do Estúdio. Nas demais há mecanismos específicos e missões, inclusive fluxogramas, mas não se deve contar cada escolha de alternativa como autoria de um programa.

**Piloto recomendado para a aula 1.** A professora testa uma regra com um estoque mínimo diferente do desafio. O aluno filtra os postos, atualiza um deles e prevê o caso exatamente no limite. Em seguida, cria a regra e a aplica à lista inteira. A verificação deve mostrar a linha que mudou, preservar as demais e aceitar uma solução equivalente. Hoje o fluxograma final testa saldos individuais. O percurso pela lista ainda deve ser incorporado.

### Matemática

Na [BNCC Matemática do 8º e 9º](https://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf#page=314), classifiquei as 50 habilidades anuais em **12 diretas, 22 parciais e 16 lacunas** no percurso obrigatório. [Ver a matriz](matematica-olimpica.md).

Os 611 registros de atividades nos arquivos de importação da biblioteca trazem 44 códigos distintos desses anos. Faltam ali EF08MA16, EF08MA17, EF08MA27, EF09MA02, EF09MA22 e EF09MA23. Há também referências de retomada e aprofundamento de outros anos. O simples uso de um código não permite contar a habilidade como ensinada.

| Registro a revisar | O que pede | O que ainda teria de pedir |
| --- | --- | --- |
| `mo.arquiteto.divisao-euclidiana.basic.1` · EF08MA05 | Reconhecer decimal finito | Gerar uma fração a partir de uma dízima e conferir a equivalência. |
| `mo.arquiteto.angulos.basic.1` · EF09MA15 | Calcular o terceiro ângulo de um triângulo | Registrar e executar um algoritmo de construção de polígono regular. |
| `mo.arquiteto.conjuntos.intermediate.2` · EF08MA26 | Calcular a mediana dos gols | Decidir entre amostra e censo e justificar o método. A mediana se aproxima de EF08MA25. |

**Reorganização sugerida sem perder conteúdo.** Manter os problemas de contagem e prova. Oferecer o valor posicional da aula 1 e as operações das aulas 36–38 como recuperação guiada após uma tentativa inicial. Quem domina o procedimento pode avançar para outro problema na própria tela. Usar as posições liberadas na sequência principal para estas quatro investigações.

1. **Do tamanho de um pixel à escala do mapa.** Na aula 23, comparar ordens de grandeza e potências, localizar uma raiz não exata e separar aproximação de igualdade. Na 26, relacionar dízima e fração. Hoje a 23 se concentra em quadrados perfeitos e a 26 começa por soma e diferença de dois números.
2. **O terreno que muda de forma.** Levar o recorte da aula 37 à fatoração. Comparar formas equivalentes de uma expressão e testar quais raízes fazem sentido no terreno. Distinguir a solução algébrica da restrição física.
3. **Construir e justificar.** Nas aulas 14 a 18 e 31, trabalhar ponto médio, paralelas, circunferência, mediatriz, bissetriz e polígonos. Aproveitar a Oficina de Peças para reconstruir sólidos por vistas e uma experiência com volume e capacidade.
4. **O gráfico convence?** Na aula 25, selecionar uma amostra de registros fictícios, agrupar tempos em intervalos, escolher um gráfico, corrigir um eixo enganoso e produzir uma conclusão curta com uma ressalva. Reutilizar os dados da feira da aula 11 de Computação.

### Olimpíadas de Matemática

O percurso está corretamente diferenciado por ano. O [Canguru](https://www.cangurudematematicabrasil.com.br/pt-br/o-concurso/regulamento) usa B no 8º e C no 9º. Cada simulado tem 30 itens e 100 minutos. Na [OBMEP](https://www.obmep.org.br/docs/2026/21a_OBMEP_REGULAMENTO-2.pdf), ambos os anos correspondem ao nível 2. A primeira fase tem 20 itens e 150 minutos. A segunda tem seis questões discursivas e 180 minutos. Os simulados são autorais e a distribuição interna dos pontos por subitem é da plataforma.

Conferi os 86 vínculos de treino nos [percursos](../matematica-olimpica/simulados/percursos.json). Todos apontam para uma atividade existente e, quando há sufixo de etapa, para uma etapa válida. São 82 referências distintas. Marquei **22 itens prioritários** na [triagem](olimpiadas.csv) por exigirem uma estratégia que não aparece com a mesma clareza na aula indicada. A seleção não implica erro no gabarito. Tampouco valida a dificuldade estatística dos outros itens.

- Canguru C, item 1, pede notação científica e remete à aula 23, centrada na raiz quadrada de uma área. O treino de ordens de grandeza existe na biblioteca. Inserir um exemplo guiado antes do treino.
- Canguru C, itens 5, 6 e 25, pedem ângulos inscritos, ponto médio e fração geratriz. As aulas indicadas trabalham polígonos, distância e barras. Falta ensinar a passagem de uma ideia à outra.
- Na segunda fase da OBMEP, manter uma justificativa construída pelo aluno, com quadro de rascunho, expressão ou desenho e opção de texto curto. A devolutiva deve distinguir resultado correto, argumento suficiente e outro método válido. Não tornar obrigatória a avaliação de outra pessoa.

### Educação Financeira

Usei o [Regulamento OLITEF 2027, seções 6.1 a 6.7](https://upmat-gestao.s3.us-west-2.amazonaws.com/Olitef/2027/Regulamento_da_Olimpiada_OLITEF_2027.pdf#page=6) para o próximo ciclo. O nível 2 contempla os dois anos. O [simulado local](../educacao-financeira/avaliacao/simulado.json) reproduz a estrutura de 20 questões com cinco alternativas, 100 minutos e 74 pontos.

| Macrotema | Fáceis | Médias | Difíceis | Pontos |
| --- | ---: | ---: | ---: | ---: |
| Educação financeira básica | 5 | 3 | 2 | 37 |
| Renda fixa | 3 | 3 | 2 | 31 |
| Renda variável | 2 | 0 | 0 | 6 |

As 28 partes correspondem aos 28 temas do [mapa editorial](../../../aulas-interativas-tecnico/educacao-financeira/pesquisa/cobertura-autoral.json). Os 22 rótulos de assunto dos 55 itens históricos classificados internamente como S07, S11 e S17 estão representados. A [planilha por parte](olitef.csv) identifica a fonte usada e a frequência histórica. Essa comparação é temática. As categorias foram atribuídas pela equipe. O regulamento oficial fixa os macrotemas, sem transformar a lista editorial de 28 tópicos em programa oficial detalhado. Não consegui reabrir o PDF anterior do caderno S14 no endereço registrado. Para o detalhe, usei o [estudo local de fontes](../../../aulas-interativas-tecnico/educacao-financeira/orientacoes/01-Estudo-das-fontes.md) e o inventário.

- **Aula 5.** A tela atual compara a unidade da taxa no regime simples. Acrescentar a comparação entre regimes com o mesmo capital e o mesmo período. O primeiro mês coincide. A diferença só deve aparecer a partir do segundo, com o saldo anterior visível.
- **Aulas 3 e 6.** Adaptar a fábrica de cadernos para custo por unidade, capacidade, prazo e caixa. Uma rodada pode cumprir o lucro e ainda falhar na entrega. O aluno deve identificar qual condição falhou e rever só uma escolha.
- **Aulas 9 a 12.** Sinalizar o que é hipótese do simulador. Conferir referências, datas e condições antes da gravação. Na aula 12, comparar uma carteira concentrada com uma dividida sob o mesmo cenário. Evitar tratar uma simulação isolada como previsão.
- **Aula 13.** Manter como aprofundamento. Quem compreende equivalência temporal deve poder demonstrá-la com uma linha do tempo mesmo sem dominar a escrita de um fluxograma.

## 3. Recursos técnicos e próximos investimentos

### Compatibilidade antes de publicar

Comparei as configurações e soluções reais com os validadores `simConfig` e `simSolution` de [contrato.ts](../../../../packages/core/src/activity-games/explorador/simulador/contrato.ts) na cópia local e no commit remoto `0141580dab`. Para o teste remoto, o arquivo do commit foi carregado em uma pasta temporária, com os caminhos de importação ajustados para usar as dependências locais. Não testei o serviço publicado nem consultei o banco de staging.

| Conjunto testado | Aceito localmente | Aceito pelo contrato remoto |
| --- | ---: | ---: |
| Novas missões das aulas do Arquiteto | 37/37 | 1/37 |
| Missões das bibliotecas do computador | 81/81 | 81/81 |
| Digitação do Arquiteto da versão remota | 27/27 | 27/27 |
| Oficina de Ideias da versão remota | 0/3 | 3/3 |

A pesquisa da aula 12 de Computação é a missão nova aceita nos dois contratos. A versão local usa `workshop` para identificar o tipo de experimento e `flow` para fluxogramas. O contrato remoto usa `workshop` para uma rodada da Oficina de Ideias e reconhece um conjunto diferente de aplicativos. Também há um arquivo local `oficina.ts` e uma pasta remota `oficina/`. É preciso eliminar a ambiguidade das importações.

1. Conciliar as duas versões em uma área isolada, preservando as alterações locais. Manter a leitura dos formatos já publicados e separar os campos de laboratório, fluxograma e empreendimento. Dar um nome próprio ao módulo de experiências.
2. Atualizar o gerador, o avaliador, o catálogo do Admin e o componente do aluno em conjunto. Validar os 148 casos da tabela, testar acerto, tentativa incompleta e retomada. Abrir uma aula de cada tipo com perfil de aluno e conferir a prévia no Admin.
3. Só então importar os manifestos integrados e capturar a interface para a gravação. Preservar o progresso e revisar a publicação de maneira separada. Os testes locais anteriores não bastam para liberar essa etapa.

### O que reaproveitar

- **Computador.** As 37 missões das aulas usam 29 experimentos, sete fluxogramas e uma pesquisa. Ainda há oportunidade de usar arquivos, editor, planilha e apresentação. Na aula 12, fazer o aluno salvar o aviso original, verificar as fontes e produzir uma versão corrigida com data e crédito. Retomar o arquivo ao iniciar a aula 13. Se não houver arquivo anterior, oferecer uma versão inicial equivalente.
- **Digitação.** A versão remota já oferece nove aulas com 27 rodadas. Aproveitar legenda e medidas em Matemática 12 e 33, operadores e variáveis em Computação 1, 5 e 14, e expressão de custo em Finanças 3. A tarefa de copiar um modelo mede fluência no teclado. A autoria deve ser avaliada pela solução. Permitir seleção de símbolos e não condicionar a nota de outra disciplina à velocidade.
- **Oficina de Ideias.** A biblioteca remota `arquiteto/bibliotecas/empreendedorismo/oficina-de-ideias.json` tem uma atividade de três rodadas, com encomendas de 40, 60 e 80 cadernos, dois dias de prazo, custos e metas de lucro. Não encontrei a fábrica nem um bloco de digitação nos 67 manifestos integrados. Criar encomendas diferentes para as aulas e manter as originais para a biblioteca.
- **Estúdio e Oficina de Peças.** Aproveitar o totem da aula 4 como ponte para autoria no projeto de Computação 15. Na aula 18 de Matemática, abrir a [Oficina de Peças](../matematica-olimpica/experiencias/nativas/) a partir do próprio desafio, em vez de depender de o estudante procurar a atividade em outra trilha.

### O que ampliar ou criar

| Prioridade | Recurso | Critério para considerar pronto |
| --- | --- | --- |
| 1 | Histórico de versões e comparação, comum aos três cursos | Salvar A e B, identificar o que mudou, apontar evidência, permitir retorno e restaurar o estado após sair. Reaproveitar o Diário onde disponível. |
| 1 | Fluxograma executável com lista, pilha de chamadas e estados | Executar por etapas, observar valores e transições, desfazer, testar entradas novas e aceitar soluções equivalentes. Usar a catraca e a árvore como casos de verificação. |
| 1 | Geometria dinâmica dentro do computador | Construir pontos e relações, mover uma figura sem quebrar a construção, testar casos extremos e reexecutar um procedimento. Incluir alternativa por teclado e evitar dependência exclusiva de cor. |
| 1 | Planilha com pesquisa simulada e análise de gráficos | Escolher amostra, agrupar intervalos, construir gráfico, variar eixo, comparar com o conjunto e escrever uma conclusão. Reaproveitar os gráficos existentes. |
| 2 | Banco e fábrica com cenários comparáveis | Ligar valores da encomenda ao caixa e à planilha. Mudar só uma condição, inspecionar o resultado mês a mês e registrar a decisão. |

**Projeto integrador sugerido.** A feira recebe um pedido de cadernos. Em Finanças, o aluno escolhe fornecedor e equipe. Em Matemática, calcula custo por unidade, compara dois lotes e representa a margem em um gráfico. Em Computação, programa a regra que aceita uma encomenda apenas se cumprir prazo e lucro. Um atraso muda o cenário. O aluno explica por que manteve ou revisou a decisão. Cada curso fornece os dados necessários no início, inclusive se for feito isoladamente.

**Limite deste parecer.** Trata-se de uma revisão documental, pedagógica e técnica. Não equivale a homologação em staging, certificação curricular, calibração de dificuldade com estudantes ou revisão audiovisual de vídeos gravados. Para as mudanças posteriores à auditoria, consulte o roteiro de validação acima.
