# Conferência e importação do histórico de conversas

P1-02 em implementação. A conferência está preparada, sem DI, rota ou aplicação
de dados. Coorte durável, classificação, importação e corte ainda são obrigatórios.

`DrizzleConversationHistoryReader.preview` exige uma decisão atual do Auth para
`manage`, com sessão própria e papel `admin` ou `superadmin`. Também recusa a
cerca local de exclusão do operador. Não aceita contexto de estudo como prova.

Cada página usa um snapshot somente de leitura, com limite de 1 a 200 conversas,
ordem por UUID e limite superior capturado na primeira página. A janela é
conferida até o retorno e limita a espera SQL. Um limite superior delimita
trabalho; não congela as páginas nem autoriza uma importação. Inserções/edições
entre páginas ainda exigem a captura e reconciliação duráveis do plano.

O hash é calculado integralmente no PostgreSQL, em UTC, sobre a conversa completa,
suas mensagens ordenadas por `(created_at,id)` e as leituras individuais da equipe.
Inclui autoria, texto, fala, contexto privado, workflow, datas e watermarks.
Timestamps não passam pela Date JavaScript antes do hash: uma diferença de um
microssegundo precisa alterar a assinatura. A resposta contém apenas referências,
origem histórica nullable, contagens e SHA256; não retorna texto, nomes ou contexto
das mensagens.

A prévia não decide `adult_account` versus `learner_profile`, não cria perfil e
não preenche a origem ausente. Vitrine Kids, catálogo atual, igualdade de UUID ou
guardião atual não qualificam essa escolha. Os dois casos produtivos com origem
ausente continuam exigindo prova histórica antes de qualquer importação real.
Nenhum dado real foi classificado ou migrado por este componente.

Quatro testes PostgreSQL verificaram vazio, paginação, origem NULL, detecção de
edições e microssegundos, ausência de conteúdo privado, papel/finalidade, cerca
do operador, expiração e timeout real. Suíte consolidada:164 testes/779 asserções;
foco de histórico/equipe após ajustes de tipos:12/67. Revisão independente limpa.
Sem DDL, novas tabelas, DI ou rotas.

O plano detalhado está em
`docs/superpowers/plans/2026-12-01-p1-02-importacao-conversas.md`. A importação
deverá registrar coorte/provas/checkpoints, preservar os mesmos IDs e datas por
SQL, recusar fonte alterada ou destino divergente e comparar o conjunto inteiro.
Freeze/drain e corte conjunto de consumidores continuam condições de ativação.
Não retornar ao writer antigo depois de novas mensagens canônicas sem uma
migração reversa explícita. A reconciliação do journal produtivo Members permanece
um gate separado da P1-20.
