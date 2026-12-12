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
