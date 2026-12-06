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

## Diagnóstico por etapas

Rodada [47666662941](https://github.com/informach/sistema-zero/actions/runs/47666662941),
fonte `5fb47ac9d312c72508cfd3a36b0eaf34b6c2e315`, **modo diagnóstico: um par por cenário**.
O nome antigo do job ainda mostra o tamanho da matriz completa; a execução usa explicitamente
uma amostra. Isso não equivale à série de vinte amostras nem demonstra melhora estatística.

A imagem passou por tipos do runtime, validações da imagem e testes 3D clássico/Pro, incluindo
retorno incorreto, erro de página e rede bloqueada. No par correto, a referência levou 34,523 s
e a candidata instrumentada 29,600 s, com os cinco resultados corretos. A rodada terminou aprovada:
renomeação coerente e os controles sem memória, sem decisão e sem movimento mantiveram os
resultados esperados. Cada cenário executou um par, não vinte amostras.

Na candidata correta, os tempos por objetivo foram:

| Objetivo | Prontidão | Ações, incluindo seus checkpoints | Total do objetivo |
|---|---:|---:|---:|
| Andar | 3,168 s | 2,990 s | 6,896 s |
| Coletar | 3,147 s | 3,316 s | 7,192 s |
| Sem regador | 2,967 s | 5,826 s | 9,464 s |
| Com regador | 3,261 s | 9,343 s | 13,233 s |
| Uma vez | 3,159 s | 8,827 s | 12,611 s |

Os objetivos se sobrepõem em dois processos: não somar os totais como se fossem tempo de parede.
A espera dos modelos está incluída em prontidão; as leituras de checkpoints estão incluídas
nas ações. O início de cada navegador ficou abaixo de 0,101 s; carregar a página ficou entre
0,300 e 0,427 s. Nesta amostra, a maior parcela está nas ações reais repetidas e na prontidão de
cinco mundos novos. Isso orienta a investigação seguinte; ainda não é uma conclusão sobre todas
as aulas ou sobre os outros trechos da plataforma.

Os registros de tempo são optativos, feitos no host, e contêm somente etapa, índice e duração.
Não entram na página da criança, na resposta pedagógica ou na chave do cache. O instrumento
não troca relógios, passos, sorteios, quantidade de processos ou isolamento. O perfil e o contrato
Python que incorpora a validação comum de nomes foram gerados no GitHub, transportados sem
alteração e confrontados com o fingerprint local de 180 arquivos:
`193e4ae7ff1f58caca711490a3640c70522048c173fd9570106115afa126a02d`.
