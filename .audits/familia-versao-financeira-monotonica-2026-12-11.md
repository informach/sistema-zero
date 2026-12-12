# Revisões financeiras conhecidas não podem regredir

O teste remoto e499a9e2b8 / QA48914134867 / Members150436723638 reproduziu dois
problemas com fatos Auth explicitamente atrasados: a versão8 substituía uma
versão9 já gravada, prorrogando indevidamente o corte; e um fato7 consumia a dica8
sem ter observado essa revisão. A terceira falha foi consequência da dica deixada
pelo segundo teste interrompido no mesmo banco descartável, não outro diagnóstico.

A correção compara o fato com o maior número já observado para aquele perfil:
versões etárias e dicas processadas no histórico de alocações, mais a dica ainda
pendente. O histórico encerrado também participa: liberar uma vaga não autoriza
reutilizar uma revisão antiga na reatribuição. Essa leitura usa o índice por
perfil e a chave da inbox e foi incorporada aos SELECT existentes, sem novo RPC
ou ida adicional ao banco.

Uma janela de transporte válida não renova a revisão do nascimento. A aplicação
recusa a admissão e a seleção de perfil existentes com fato atrasado; a reconciliação
não modifica corte, versão, probe ou contador de dica nesse caso. A leitura da
licença retorna indisponível até um fato conhecido alcançar o limite observado.
Uma licença independente válida continua compondo a união positiva.

O número histórico é apenas um limite inferior. Não informa data atual, vínculo,
guarda ou licença. A permissão continua dependendo do fato Auth atual, da família,
da fonte e da concessão vigentes e da janela física original. Não foi acrescentado
campo a contrato HTTP nem alterada a política financeira ou uma migração.

Quatro provas SQL cobrem a regressão de versão na alocação ativa, a dica não
atendida, a reatribuição depois do encerramento e a primeira alocação quando uma
dica mais nova já chegou. Acrescentadas verificações focadas da admissão e do
snapshot. Localmente passaram23 testes/50 asserts, incluindo o início nativo de
trabalho; SQL e tipos precisam ser requalificados na nuvem.

A prova de desempenho agora mede também a leitura real de cobertura, com20mil
alocações ativas e100 registros encerrados do perfil alvo. Mantém10 amostras
sequenciais e EXPLAIN ANALYZE/BUFFERS e GENERIC_PLAN; exporta só métricas, aliases
e índices. A resposta Auth dessa medição é sintética: o tempo da rede/Auth não
está incluído e não representa um percentil de carga de staging.

A primeira rodada06cc91b068 encontrou uma diferença do construtor SQL: em um
SELECT de uma única tabela, o Drizzle removia a qualificação do Column recebido
pela subconsulta. Assim, o filtro do histórico podia se referir ao seu próprio
profile_id e calcular o limite de outros perfis. A função compartilhada agora
preserva a tabela e o nome da coluna como identificadores SQL. A geração local,
sem abrir conexão, confirmou a qualificação nos dois filtros; uma prova SQL
adicional verifica versões9 e7 de dois perfis na mesma fonte sem contaminação.
Também corrigidos os dois imports/chamadas apontados pelo compilador remoto.

O PostgreSQL real de staging foi relido:18.7, server_version_num180007,
Authb3 em12/12 às02:11:38UTC. A bateria Members já executava PostgreSQL18.
A cadeia Auth agora também roda em matriz16/18, incluindo o migrador online.
O relatório de desempenho passa a registrar a versão observada no próprio banco.

Qualificação de `dc9c96dfc6`: workflow `48918244816` concluído com sucesso nos
14 jobs. As cadeias Auth em PostgreSQL 16 e 18 passaram, assim como Members,
tipos e interface. O artefato financeiro registra PostgreSQL 18.7 e 20.101
alocações (20.001 ativas e 100 históricas no perfil alvo). Em 10 amostras
sequenciais, a seleção de candidatos teve p50 de 3,14 ms e p95 de 4,79 ms;
a cobertura teve p50 de 7,68 ms e p95 de 9,05 ms, com duas consultas em cada
operação. São medidas do banco da prova, com Auth sintético, sem rede externa.
Não demonstram ganho comparativo nem latência final em staging sob carga.
