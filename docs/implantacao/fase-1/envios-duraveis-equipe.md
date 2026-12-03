# Envios duráveis da equipe por perfil

Este componente da P1-02 prepara a substituição do armazenamento de broadcasts
que dependia da conta criadora. Ele continua sem DI, rotas públicas ou cron.
A seleção comercial do público, a licença positiva e o roteamento de atendimento
devem ser integrados antes de disponibilizá-lo. Um perfil constar do diretório
Auth não concede atendimento institucional nem prova ausência de outros vínculos.

## Preparação e confirmação

`SystemTeamBroadcastService` consulta a própria sessão atual da equipe no Auth.
Criar, confirmar ou cancelar exige `manage`; prévia exige `read`. O repositório
confere a prova até o fim da transação e respeita a cerca local do operador.
Não aceita papel, origem ou prova enviados pelo navegador.

O rascunho guarda o comando completo — ID, título, conteúdo, nome público do
autor e público declarado — e seu hash com o ID real do operador. Reutilizar o
ID com outro comando ou autor é conflito. Repetir o mesmo comando não o reabre.

A seleção usa `appendSelected`, uma fronteira interna que pressupõe a formação
e qualificação do público pelo servidor. Cada chamada obtém do diretório Auth
até 50 perfis explícitos. A lista total pode ser maior; o ensaio SQL seleciona
55 crianças em duas chamadas e entrega em dois lotes. A seleção é aditiva e
idempotente por perfil; um novo envio é necessário para alterar o conteúdo ou
remover um destinatário antes da confirmação.

Cada destinatário precisa existir como perfil ativo e com admissão pronta no
Auth e como criança canônica ativa no Members. Custódia ausente, família fechada
ou perfil local ausente não geram identidade nem destinatário. A origem é a do
registro Auth, mesmo que o criador esteja cercado. O nome guardado é o público;
não são copiados nome privado, email ou telefone do responsável.

A prévia é readonly e calcula no PostgreSQL um manifesto versionado com o hash
do comando e, por perfil em ordem UUID, snapshot de identidade, nome público e
IDs estáveis de conversa/mensagem. A confirmação exige o hash e a contagem
observados, além da própria autorização atual. Só pode ocorrer nos primeiros
30 minutos e não pode preceder a criação. Depois de confirmar, a seleção e o
conteúdo não mudam. O cancelamento encerra somente entregas pendentes.

## Execução durável

O worker lê um lote pendente e consulta `conversation_delivery` no Auth antes de
abrir a transação. A operação e a ordem dos perfis precisam corresponder, com
digest íntegro e janela atual de até dois segundos. Falha de rede, formato ou
prazo conserva a pendência e propaga erro; não fabrica fatos vazios.

Dentro da transação, a ordem é contas, perfis/quota, envio/destinatários e
conversas. O worker confere novamente o propósito e a confirmação persistidos,
a prova que era válida no momento da aceitação e o manifesto atual. A sessão
que confirmou pode ter expirado: ela é registro histórico da aceitação, nunca
uma credencial para obter novos fatos. Não há SID infantil ou de professor
fabricado, nem chamada HTTP segurando locks.

O worker cancela a pendência com motivo explícito quando encontra perfil
ausente, arquivado, admissão pendente, custódia alterada, origem/data de criação
alterada, identidade local ausente/terminal ou remoção do autor. Mudança apenas
de dados públicos/versão não troca a identidade. A cerca da conta criadora ou
de uma conta adulta cujo UUID coincida com o perfil não exclui a criança.

Conversa, mensagem e recibo de entrega são gravados na mesma transação. O
namespace é sempre `learner_profile`, `kids`, `profile`; o contexto geral recebe
o ID do envio e seus metadados. A mensagem tem autoria real da equipe, sequência
1 e request `system_team_broadcast_delivery_v1`. IDs ocupados são erro e
rollback, sem adoção de registros. Falha técnica continua pendente e visível
para tratamento operacional, sem ser convertida em cancelamento de negócio.

Dois workers podem consultar o mesmo lote; os locks serializam a gravação e o
segundo observa o recibo. Repetir entrega ou confirmação não recria conversa,
mensagem ou perfil depois de apagados. Não há recuperação automática de um
destino removido. A contagem de leitura exige a mensagem estável real no destino
com namespace correto e o watermark infantil de sequência, sem inferir leitura
de timestamps.

## Persistência e qualificação

A migration oficial `0197_cuddly_mysterio` cria somente
`system_team_broadcasts` e `system_team_broadcast_recipients`, seus constraints,
um FK interno com nome curto e índices próprios. Não modifica tabelas ou índices
ativos. O tipo do request das mensagens recebe uma variante TypeScript sem DDL.
SQL, snapshot e journal foram gerados pelo comando oficial; a comparação de
snapshots confirma exatamente duas tabelas novas e nenhuma anterior alterada.

Provas locais: 20 testes SQL/67 asserções do componente; regressão conjunta com
o armazenamento de aprendizagem: 282 testes/1.247 asserções, sem falhas. Inclui
55 destinatários, concorrência e ordem inversa, colisão no segundo destino com
rollback do primeiro, fonte trocada/expirada, remoção/custódia, ACK após exclusão
e timeout durante o UPDATE real do recibo depois dos INSERTs. Os testes de
serviço são 6/23; regressão de serviços e journal: 26/104 em dez arquivos.
Revisão independente inicial e do delta final sem novos achados. Tipos e
verificações globais deste novo conjunto ainda precisam do GitHub.

O conjunto anterior `fae583341` foi aprovado em tipos46660486913,
SQL46660486287, interfaces46660486254 e SSH46660486417. O CI global46633020250
do `d560c24` concluiu inclusive deploy-staging; a consulta Railway ainda mostra
Auth `d560c24` SUCCESS97526526. Portanto, os produtores de diretório/lifecycle
mais novos não estão confirmados nesse serviço. Nenhuma preparação implica
ativação desses consumidores.

Não houve envio real, concessão de licença, materialização por leitura,
backfill remoto, corte, nem remoção física V2. O bloqueio de promoção do journal
Members descrito em `reconciliacao-journal-members.md` permanece obrigatório.
Elegibilidade/roteamento, composição dos consumidores, migração/corte conjunto,
remoção V2 e UX ainda precisam ser concluídos. P1-02 e021001 continuam abertos.
