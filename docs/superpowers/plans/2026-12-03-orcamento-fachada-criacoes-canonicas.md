# Orçamento original da fachada canônica de criações

Recorte aprovado por Root: propagar `LearningStorageSqlBudget` explicitamente pelos dez métodos
expostos por `canonicalLearningCreationStore`, sem DI, FREE, rotas, R2 ou DDL. Geração 0222,
prefixos selados, promoção segura e recusas tipadas existentes permanecem.

1. Conferir consultas diretas e helpers de list/get/usage/reserve/commit/remove e heads/tickets.
2. Fazer read/inspect/write entregar o callback local da operação a cada primitiva. Helpers de
   uma consulta recebem o callback ou são chamados imediatamente após seu rearme. Bind legado
   com duas instruções rearma ambas. Nenhum budget é guardado na instância do repositório.
3. Rearmar antes de locks, SELECT/INSERT/UPDATE e execução de builders preguiçosos, inclusive
   paleta/Studio, pisos, objetos de retirada e expiração de unidades. Defaults sem efeito ficam
   apenas para os chamadores legados preservados; caminhos canônicos passam callback real.
4. Preservar ACK de intenção já confirmada antes da redução por TTL do ticket pendente.
5. Provar em PostgreSQL que uma espera real no SELECT FOR UPDATE não deixa o SQL subsequente
   usar o timeout antigo. Trigger de fixture compara o timeout efetivo com o prazo original;
   a barreira é testemunhada por pg_stat_activity/pg_blocking_pids e sempre drenada em finally.
6. Rodar regressão dirigida existente da fachada (oito casos) e registrar manifesto, sem tsc,
   build ou suítes globais. SQL somente na janela coordenada Root.

O defeito de orçamento não implica que o finalguard permitisse persistência após expiry: ele
já revertia. O risco é executar cada instrução posterior com o orçamento antigo, prolongando
locks/consumo além do restante da janela. A correção mantém o prazo original até o finalguard.

## Evidência e congelamento

Produção concluída/congelada para a integração Root do guard comercial. SQL novo RED0/2 com
callback write desconectado temporariamente; arquivo restaurado em finally por bytes/SHA256.
GREEN2/6 com callback real, seguido dos oito casos existentes/47 asserções verdes. Os dois novos
casos testemunham o bloqueio de linha e conferem timeout efetivo no SQL depois da espera.
Logs e inventário exato constam em `.tmp/canonical-creations-budget-manifest.json`.

Após revisar migrations compartilhadas0225/0226, Root executou a rodada integrada fachada+
budget+policy desde0 até225/226: **13 testes/62 asserções verdes em25,03s**, incluindo o ACK
adicional após expiry do ticket. Log `.tmp/canonical-free-license-integrated-first.log`. Root
ligou o guard V1 somente à reserva canônica e atualizou as fixtures com matrículas reais de C,
sem bypass; SHARE conserva a licença atéCOMMIT. A prova pendente está encerrada. Todos os GUIDs
e processos foram limpos, sem nova edição de produção pela revisora após o congelamento.
