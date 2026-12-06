# Conferência de objetivos — baseline remota de 06/12

Ensaio [47662553654](https://github.com/informach/sistema-zero/actions/runs/47662553654),
fonte `a78b66f56a742807f9fec6e0624370dd8a9ca312`. Todos os jobs passaram. Nenhuma operação
de teste ou build deste ensaio foi executada na máquina da Helena.

## Condições e alcance

Projeto oficial sintético do Jardim Secreto 3D, cinco objetivos. GitHub Ubuntu, container sem rede,
quatro CPUs e limite de 3 GiB. Cada execução recebe um container novo; cada objetivo recebe
contexto novo, com dois processos Chromium isolados. Capturas desligadas e densidade de pixels
0,15, preservando a geometria CSS, os relógios e os passos de navegação do jogo.

A preparação do projeto ocorre antes da medição. O tempo inclui executar o container e o
executor; não inclui fila do Worker, aquisição remota do sandbox, compilação no serviço,
transporte da resposta nem atualização da página. Não é uma medida da espera total do aluno.

Baseline controlada: executor `d9f73b3ce879d4edf67722fd5d3f8dfcfe0dfb5d`, com as camadas e os
contratos atuais. O perfil foi gerado e conferido pelo procedimento oficial. Os dois rótulos
resultaram na **mesma imagem** `sha256:c73849c3f93d5fa9e97064ac399b4aefd206b1191f7b7ecaecfbe9bf0400ac80`.
Portanto, o ensaio estabelece repetibilidade e custo atual; **não demonstra ganho de desempenho**
nem compara duas versões diferentes implantadas.

## Resultados

Percentis pelo posto superior da amostra, sem interpolação.

| Série do projeto correto | Amostras | Mediana | P95 | Menor / maior | Pico de memória |
|---|---:|---:|---:|---:|---:|
| Referência controlada | 4 | 30,869 s | 32,163 s | 30,684 / 32,163 s | 510,1 MiB |
| Série principal | 20 | 30,773 s | 31,094 s | 30,394 / 31,690 s | 523,2 MiB |

Todas as amostras do projeto correto e da renomeação cumpriram os cinco objetivos. Cada cenário
de controle executou três pares de referência/candidata, alternando a ordem:

| Controle | Resultado exigido e observado em todas as execuções |
|---|---|
| Memória renomeada de forma coerente | Cinco objetivos cumpridos |
| Sem guardar a memória | Reação com regador e reação uma única vez não cumpridas |
| Sem decisão de possuir o regador | Reação indevida sem regador detectada |
| Sem movimento | Movimento e percursos dependentes dele não cumpridos |

Falhas técnicas de execução não foram aceitas como controles negativos corretos. O harness
exigiu observações completas, sem erros de página/execução, antes de comparar cada veredicto.

## Pendências

- O alvo de primeira verificação 3D em até 15 segundos permanece não atingido.
- Medir fases internas: inicialização, carregamento/modelos, ações, observações e encerramento.
- Otimizar a fase dominante e repetir a matriz preservando os resultados e o isolamento.
- Qualificar novamente a imagem que incorporará os contratos semânticos; esta fonte é anterior
  ao novo núcleo de identificadores e análise. Não promover um perfil antigo com código novo.
- Os arquivos de amostras estão preservados nos artefatos do workflow e, privadamente, em
  `D:/sz-python-staging-20261206/performance-*`. Nenhum projeto de aluno foi usado.
