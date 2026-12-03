# Conferência e importação do histórico de conversas

P1-02 em implementação. Conferência, captura durável, ledger de classificação e
leitura administrativa do caso estão preparados, sem DI, rota ou aplicação de
dados reais. Integração operacional, importação e corte continuam obrigatórios.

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

## Captura durável preparada

`DrizzleConversationHistoryPlanRepository.capture` registra até200 referências
por comando, com limite inferior explícito e limite superior derivado dos IDs
realmente capturados. Um único SELECT/snapshot calcula os hashes completos da
fonte. Plano, itens, hash agregado e proveniência do operador são gravados na
mesma transação. O ledger conserva a conta, SID e versão reais da aprovação de
captura. Não inclui o texto das mensagens e não substitui seu backup.

O UUID de operação correlaciona o comando inteiro e o operador. Concorrência
ou repetição após nova sessão do mesmo operador devolvem o retrato original,
inclusive vazio, mantendo o SID original da captura. Não atualiza o plano pela
fonte atual. Outra pessoa ou um comando diferente não podem adotar o nonce.
A leitura reconfere hashes, contagens, limites e comando; divergência recusa
sem reconstruir o ledger. A origem ausente permanece ausente.

`0191_clever_sentinels` foi gerada pelo CLI oficial: cria somente
`conversation_history_plans`, `conversation_history_items` e sua FK. IDs da fonte
e snapshots do operador não têm FK para registros que possam ser removidos;
isso conserva a referência auditável após uma remoção, sem dar permissão de uso.
A comparação dos snapshots190/191 confirmou duas tabelas adicionadas, nenhuma
tabela existente alterada e nenhuma outra mudança estrutural. Não houve DML na
migration nem alteração do histórico publicado.

Cinco casos novos verificam captura atômica, nonce concorrente, sessão renovada,
fonte editada/excluída, vazio persistido, integridade e rollback durante INSERT
com prova/pedido alterados pelo chamador. SQL consolidado169/807, foco histórico
9/54, journal3/3; revisão independente limpa. Não houve captura operacional real,
classificação ou importação. Coortes com origem ausente continuam pendentes de
evidência. Capturar referências não aprova o corte nem garante backup do conteúdo.

O plano detalhado está em
`docs/superpowers/plans/2026-12-01-p1-02-importacao-conversas.md`. A importação
deverá registrar coorte/provas/checkpoints, preservar os mesmos IDs e datas por
SQL, recusar fonte alterada ou destino divergente e comparar o conjunto inteiro.
Freeze/drain e corte conjunto de consumidores continuam condições de ativação.
O bloqueio durável e a drenagem da fonte estão preparados sem DI/rota em
`pausa-fonte-conversas.md`. Sua instalação mantém legacy; o importador deverá
exigir pausa explícita e versão frozen antes de copiar qualquer item.
O backup de migração está preparado em `backup-conversas.md`: cópia privada SQL
com hash integral e retenção explícita, sem operação real. A importação deverá
exigir backup verificado e ainda retido, além da cabeça atual da classificação;
nem o backup substitui a revisão nem a classificação substitui a cópia da fonte.
O importador transacional está preparado em `importador-conversas.md`, sem DI ou
aplicação real: preserva IDs/datas, converte cortes temporais e registra recibo
atômico verificável. A reconciliação atual por item/coorte, os consumidores e a
ativação ainda não foram concluídos por essa preparação.
Não retornar ao writer antigo depois de novas mensagens canônicas sem uma
migração reversa explícita. A reconciliação do journal produtivo Members permanece
um gate separado da P1-20.

O ledger posterior está documentado em `classificacao-conversas.md`. A leitura
administrativa paginada do conteúdo capturado, dos fatos Auth e da cabeça global
está em `leitura-caso-historico.md`. Ela preserva watermarks, não materializa
identidades e recusa fonte alterada antes de devolver conteúdo privado. Nenhum
dos componentes isolados aprova importação, licença ou corte de consumidores.
