# Autorização da equipe para recados

P1-02 em implementação. O produtor privado Auth está registrado; o consumidor
de armazenamento está preparado, sem DI. Autorização do destino e integração
pública ainda precisam ser concluídas.

## O que o Auth comprova

`POST /auth/internal/staff-conversation-authority` recebe a conta e o SID reais
da equipe, derivados da sessão autenticada, e a finalidade `read`, `reply` ou
`manage`. Exige token interno configurado, recusa Bearer e headers `x-auth-*` e
responde `private, no-store`. Não tem rota pública no Gateway.

A consulta confirma usuário ativo, ausência de intenção/recibo de remoção,
senha definida e papel atual `staff`, `admin` ou `superadmin`. O SID precisa ser
do próprio usuário, vigente e sem revogação, Kids, desktop ou impersonação.
Os predicados são lidos juntos, em snapshot somente de leitura. Papel e versão
na resposta vêm da conta persistida; não são declarações do navegador.

Uma decisão positiva inclui o pedido correlacionado, papel, versão real da
conta e validade máxima de dois segundos, limitada também pela expiração da
sessão. O prazo começa antes da transação e é conferido antes do retorno.
Relógio inválido/regressivo, consulta vencida e timeout SQL recusam por
indisponibilidade (`STAFF_AUTHORITY_UNAVAILABLE`,503). Uma negativa inclui só
o pedido e `state: denied`, sem dados de autoridade.

## O que permanece no Members

Essa prova confirma uma sessão atual da equipe global do Sistema Zero. Não
autoriza automaticamente uma criança, instituição ou conversa. O consumidor
precisa correlacionar exatamente o pedido, conferir prazo até a leitura/efeito
e validar o destino de atendimento. Conversas de escola/instituição seguem os
vínculos e responsáveis próprios previstos na proposta. Ler como equipe não
pode marcar a conversa como lida pela criança; responder mantém autoria da
conta profissional, sem assumir o perfil infantil.

Não usar contexto de estudo, licença comercial ou o criador histórico como
substituto dessa autorização. Não renovar a prova durante uma transação para
salvar efeito calculado sob autorização anterior. Jobs continuam precisando de
finalidade durável própria; não podem reaproveitar uma sessão da equipe expirada.

## Evidências e ativação

`createStaffConversationAuthorityHttpGateway` envia somente o pedido à origem
privada e correlaciona conta, SID e finalidade inclusive nas negativas. Recusa
falha de rede/HTTP, formato inválido, papel incompatível e prova futura/vencida.
Captura o pedido antes da rede e não aceita ampliação posterior da validade.

`DrizzleStaffConversationRepository` tem portas próprias de leitura, resposta
e marca de leitura. O alvo contém sujeito e vitrine/escopo selecionados pelo
servidor; é um seletor de armazenamento, não prova de atendimento. Para crianças,
a origem vem do perfil canônico persistido. GET e resposta não criam um perfil
ausente. Escritas travam contas em ordem, perfil/quota e conversa, reconferindo
terminalidade e origem depois da espera. A cerca de exclusão do criador não
apaga a criança; a do profissional atual impede sua operação.

Resposta, sequência, workflow e watermark próprio da equipe são atômicos. O
recibo correlaciona corpo completo, conversa e autor real; replay não avança a
leitura de uma nova mensagem do aluno. A marca de leitura do aluno permanece
separada. A paginação de mensagens usa a mesma consulta qualificada do leitor
infantil, sem fabricar seu contexto de estudo. A union TS do JSON de recibo
admite o comando de equipe; não houve mudança SQL ou migration.

Members:5 testes de gateway/31 asserções;8 cenários SQL novos e regressão
consolidada160/753; gateway e HTTP legado de recados29/118. Revisão independente
sem novos achados. Nenhuma rota ou DI de consumidor foi ativada.

Contrato Core:2 testes/12 asserções. Cinco casos SQL novos cobrem papéis e
rebaixamento atuais, SID alheio, status/senha/remoção, contextos proibidos,
revogação, expiração real, relógio, endpoint S2S e timeout PostgreSQL real.
Regressão Auth consolidada:190 testes SQL/894 asserções e135 testes HTTP/524
asserções. Revisão independente sem novos achados. Nenhuma migration nova.

O CI de tipos do produtor7ac (`46613978026`) identificou `level: silent` não
pertencente ao contrato do logger em uma fixture. Corrigido para `error`;
os cinco testes SQL focados passaram novamente5/29. A qualificação de tipos
dessa correção permanece no GitHub; não foi executada localmente.

Antes de usar o produtor em rotas públicas de conversas, confirmar o SHA Auth
implantado com esse contrato e concluir os consumidores, classificação e corte
conjunto do plano. O registro do produtor não encerra P1-02 ou021001.
