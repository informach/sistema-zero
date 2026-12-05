# MP-13: fila financeira durável

O orçamento deste checkpoint foi ampliado posteriormente na [composição do consumidor](MP-13-composicao-privada-do-consumidor.md), de 45 para 75 segundos, por migration nova e sem alterar a prova monetária. As evidências abaixo conservam o estado revisado deste lote original.

As notificações ficam em duas tabelas privadas de Members, com identidade imutável por evento e fonte/versão. A recepção exige o consumidor autenticado separadamente da referência. A fila conserva esse contexto no dono da fonte; o trabalho devolve `expectedConsumerId` dessa coluna, sem obter autenticação do corpo do evento. Nenhuma operação da fila cria conta, contrato, matrícula ou permissão.

Reservas de 45 segundos são exclusivas por fonte, limitadas a quatro trabalhos por lote e coordenadas entre processos por SQL, token e CAS. Os locks terminam antes do processamento. Expiração e novas versões não deixam o executor anterior concluir ou liberar trabalho alheio. A conclusão registra a versão efetivamente observada; pendências guardam somente razões enumeradas, contador e backoff limitado. Esses prazos de agendamento não renovam a observação financeira de quinze segundos.

## Evidências

- Revisão SQL final: **152 testes passaram, nenhuma falha, 1.071 asserções em oito arquivos**, `.cache/mp13-financial-queue-final-sql.log`. Inclui fila, upgrade, primeira compra/reconciliação, inbox, hospedagem, acessos independentes e recuperação do original no Funil.
- Seleção real de quatro fontes entre **4.096 notificações pendentes em 58 ms** nesse ensaio local. Não é uma garantia de latência em produção.
- Regressão completa de Members: **3.096 passaram, 884 SQL pulados, nenhuma falha, 27.412 asserções**, `.cache/mp13-financial-queue-members-full.log`. Precede somente o campo explícito de contexto do trabalho e ajustes de índices/teardown, cobertos pelo ensaio SQL final e tipos atuais. Os conjuntos se sobrepõem; não somar as contagens.
- Typecheck de Members e do grafo de testes Multiplayer terminou com código zero: `.cache/mp13-financial-queue-{members,test}-types.log`. Biome verificou os onze arquivos TypeScript alterados sem erros; diff limpo.

Há provas de reentrega, UUID com caixa diferente, colisão de evento/versão/consumidor, rollback de dono órfão, duas conexões concorrentes, reserva expirada, confirmação forjada, versão nova durante a reserva, backoff, contador máximo, caracteres/limites do consumidor e falhas SQL injetadas na reserva e na conclusão. As falhas provam rollback e retomada; não simulam sucesso financeiro. Os arquivos novos entram pelo diretório `packages/multiplayer/tests` já incluído no runner protegido da fundação.

## Migrações e revisão

As migrations 0212 e 0213 foram geradas pelo comando oficial de Members. A primeira cria somente as duas tabelas e seus índices/checks/FKs; a segunda, custom, protege identidades, dono e conclusão. O upgrade real de 212 para 214 migrations preserva exatamente os registros anteriores, incluindo recibo histórico não qualificado, e o replay não modifica a base. Snapshots mantêm os corpos das tabelas anteriores. Não existe backfill que invente autoridade para registros antigos.

A revisão corrigiu o limite de expressão regular do PostgreSQL: o comprimento de até 1.024 caracteres usa `length` e a expressão verifica apenas caracteres ASCII. O motor POSIX permite limites de repetição somente até 255, conforme a [documentação do PostgreSQL 16](https://www.postgresql.org/docs/16/functions-matching.html). Também acrescentou índice no evento reservado, tratou candidato concluído entre a seleção e a releitura e conservou o contexto autenticado explicitamente no trabalho.

O ensaio integrado revelou que o teardown padrão de cinco segundos não cobria os encerramentos sequenciais dos pools e a remoção da base isolada. Esses quatro hooks agora têm orçamento de trinta segundos e a conexão administrativa tem deadlines de conexão, statement e lock. Nenhum timeout de regra financeira foi ampliado. Na execução final, o pool do upgrade fechou em 1 ms e a base isolada foi removida em 279 ms.

## Limite deste aceite

Esta entrega aceita a persistência e a coordenação da fila. O worker, a primeira entrega completa, o financiamento e a revisão integrada continuam pendentes. A rota pública financeira permanece fechada; MP-13 permanece aberto. Somente trabalho local, sem push, merge, deploy ou banco remoto.
