# F60 — catálogo integral ausente na cotação de extras

A entrega já reconhecia catálogo integral como base familiar. O leitor da cotação
ainda selecionava planos apenas pelo recurso histórico journey/kids. Uma base nova,
corretamente entregue e com período persistido, aparecia como activeFamilyPlan:null.
Isso ocultava a licença necessária para cotar a vaga extra de uma base vigente.

RED PostgreSQL real6166e7291f, workflow48838665161, job150172281886:96 aprovações e
uma falha no teste da entrega do catálogo integral, em beforeExtra.activeFamilyPlan.
A prova agora lê a cotação depois da entrega real da base e novamente após entregar
uma extra posterior, exigindo a mesma licença e a contagem de extras0→1. Nenhum SQL
de implementação paralelo, período inventado ou alocação sintética substitui a entrega.

A classificação de recursos foi extraída do helper Core existente e compartilhada
com o leitor. A entrega continua exigindo capacidade; o leitor usa apenas concessões
vigentes com a ação de início. A regra histórica da Jornada fica no mesmo helper,
sem torná-la requisito do catálogo novo. Nenhum RPC ou SELECT por recurso foi criado.

Focal Core:15 testes/61 asserções, zero falhas. Biome dos arquivos mudou limpo.
GREEN PostgreSQL330f006f8d/48840038378/job150177190917:97 testes/483 asserções,
zero falhas, incluindo a cotação antes/depois da extra. Os75 focais/291 asserções
também passaram. Tipos acumulados ainda em execução na coleta; não houve deploy.
