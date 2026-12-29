# Consultas de envios nativos da equipe

O componente preparado expõe listagem e detalhe paginado pelo port e pelo
`SystemTeamBroadcastService`. Continua sem DI, rotas públicas ou cron. A
composição futura deve manter o acesso privado e obter a própria autorização
atual de leitura da equipe no Auth; provas e papéis não vêm do navegador.

Envios confirmados são visíveis à equipe global do Sistema Zero, como no fluxo
anterior. Rascunhos e cancelados sem confirmação são visíveis somente ao autor.
Ler um envio de outra pessoa não concede autorização para confirmá-lo ou
cancelá-lo: os comandos conservam a checagem independente de `manage` e autoria.
`isAuthor` na apresentação informa uma relação; não é uma credencial.

A lista filtra por estado, com `confirmed` como padrão, e pagina até 100 itens
por `(createdAt,id)` em ordem decrescente. O SQL devolve a data com seis dígitos
de microssegundos; a paginação usa esse valor exato, sem reconstruí-lo por Date.
Cada página agrega as contagens de todos os seus envios em uma consulta de lote,
sem uma consulta adicional por envio.

O detalhe apresenta conteúdo, autoria pública, estado, datas, resumo, hash do
manifesto e os destinatários da página. Destinatários usam namespace explícito
`learner_profile`, nome público de seleção, status, motivo de cancelamento,
conversa e leitura. O cursor é o UUID do perfil em ordem crescente, com limite
de até 100 e filtro opcional de status.

O resumo mantém o envio inteiro, independentemente do cursor ou filtro da
lista de destinatários. `matchingRecipients` conta os destinatários que atendem
ao filtro antes do cursor. Uma página final vazia não transforma esse total em
zero. O DTO não devolve prova Auth, SID, custódia, snapshot de origem, email,
pagador ou lista de responsáveis.

Lista, detalhe e prévia compartilham a mesma contagem: leitura exige recibo de
entrega, conversa no namespace correto, mensagem estável real de sequência1 e
watermark infantil suficiente. Um timestamp futuro não fabrica leitura; remover
a mensagem deixa de contá-la. O recibo histórico de entrega não é recriado.

As consultas usam a janela atual da equipe até o fim da projeção, cerca local
do operador, timeout e transação `REPEATABLE READ READ ONLY`. Expiração, fonte
indisponível ou corrupção do ledger falham explicitamente; não devolvem uma
lista vazia para disfarçar falha. A validação pura do ledger foi extraída do
reader anterior sem mudar as condições do worker.

Provas SQL: o arquivo de envios passou com26 testes/106 asserções; os seis
casos novos respondem por39 asserções. A regressão com armazenamento de
aprendizagem passou com288 testes/1.286 asserções. Inclui cursor em diferenças
de um microssegundo e UUIDs empatados, separação de rascunhos, leitura por outra
pessoa sem permissão de confirmar, totais antes de filtro/cursor, ausência de
PII no DTO, mensagem removida, GET sem materialização, operador cercado e
ledger corrompido. Um teste bloqueia a tabela de destinatários depois de ler o
cabeçalho, muda a contagem e comprova que a consulta mantém o snapshot anterior;
a consulta seguinte observa a mudança.

Serviço:8 testes/38 asserções, com dois casos novos/15 asserções de validação e
captura de filtros antes da rede e prazo até o retorno. Regressão de serviços e
journal:28 testes/119 asserções em dez arquivos. Revisão independente sem novos
achados. Nenhum DDL ou objeto anterior de persistência foi alterado.

O commit anterior92ba14b2c passou SQL46664209869 e as lanes de tipos de
aprendizagem, identidade e financeiro46664209018; interfaces ainda estava em
execução na consulta. Este novo conjunto precisa de qualificação própria no
GitHub. A implantação dos produtores novos de Auth e a formação comercial do
público/licença/roteamento continuam pré-requisitos da composição pública.
Não há envio real, backfill remoto, remoção V2 ou corte. P1-02 e021001 e o gate
de promoção do journal Members continuam abertos.

Qualificação posterior: b5f37137f passou SQL46666187912, mas a lane de tipos
de aprendizagem46666186985 encontrou dois erros de tipagem registrados em
review032. O fix isoladof3b758e98 conservou os cinco campos do DTO como type de
objeto e removeu recipients duplicado da prévia. SQL26/106 local e
SQL46668177226 remoto aprovados; aprendizagem, identidade e financeiro passaram
46668177516. Interfaces ainda em execução na consulta. Review032: dois resolvidos.
