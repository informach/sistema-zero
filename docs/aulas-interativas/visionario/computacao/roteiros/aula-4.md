# Previsão não é promessa

Construir um modelo de saldo e reconhecer limites de uma simulação e de uma decisão automática.

EM13CO11 · EM13CO05 · EM13CO03

## Três dias de reserva

computacao-visionario-a04-p01

Um reservatório começa com doze litros. Em cada dia do modelo, primeiro entra a reposição, depois sai a água da rega. O plano deve entregar três litros por dia durante três dias e preservar pelo menos seis no fim. Um modelo representa essas hipóteses.

**Na tela.** Construir o gráfico dia a dia. Mudar só a reposição.

**Faça você.** Garanta 3 L por dia e reserve ao menos 6 L no fim do terceiro dia.

**Pistas.** Calcule a diferença entre entrada e saída por dia. Preservar a reserva com rega insuficiente não atende ao pedido.

## O que o teste prova

computacao-visionario-a04-p02

Uma rotina pode demorar para terminar. Definir um limite de passos evita travar o painel, mas ultrapassar o limite não prova um ciclo infinito. Existe também um limite teórico. Nenhum algoritmo decide corretamente, para todos os programas e entradas, se eles vão parar.

**Na tela.** Executar um contador que pararia no quarto passo, interrompendo a simulação no terceiro.

**Faça você.** Classifique a interrupção e o alcance de um verificador de parada.

**Pistas.** Um passo a mais mudaria este teste? Uma rotina específica pode ser analisada mesmo sem uma solução universal.

## Para observar

Teste um dia sem reposição e compare com uma projeção. Diferencie tempo de cálculo, incerteza e impossibilidade geral.
