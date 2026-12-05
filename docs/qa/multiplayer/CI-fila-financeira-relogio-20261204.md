# CI: relógio proprietário da fila HTTP

Base: `0edef9473`. Correção necessária ao aceite integrado; não altera concessões, cobertura paga, preço ou deadline de acesso.

## Falha e causa

Os CIs canônicos `47255675865` (`24b9d3d57`) e `47256424921` (`8540ea9d3`) reprovaram no mesmo caso de `first-financial-purchase.test.ts`: após emitir e entregar a atualização do estorno, o consumidor durável encontrou zero itens em vez de um. Os quatro grupos de tipos e as baterias de navegador desses checkpoints passaram; o CI integral não passou.

`webhook_deliveries.next_attempt_at` nasce com `now()` no PostgreSQL. `claimDue` comparava essa data com um `new Date()` do processo, com precisão de milissegundos e relógio independente, e calculava o lease no mesmo relógio do processo. Uma notificação recém-gravada podia parecer futura. Um processo adiantado também podia reservar trabalho antes do prazo do banco.

## Reprodução e correção

Nova prova usa PostgreSQL real, migrations oficiais e banco criado exclusivamente pelo helper de testes de Payments. Congela apenas o relógio JavaScript da prova, primeiro 60s atrás e depois adiantado. Confere o item devido, o item futuro, tentativa, duração exata do lease e ausência de reserva duplicada. Restaura o relógio antes de fechar e excluir o banco próprio.

- **Antes:** [47262796947](https://github.com/informach/sistema-zero/actions/runs/47262796947), commit de diagnóstico `5ea96987c`: reprova com zero itens, em vez de um.
- **Depois:** [47263182052](https://github.com/informach/sistema-zero/actions/runs/47263182052), diagnóstico `ecefaf176`: prova SQL passa, **1 teste e 7 verificações**.
- No mesmo runner, o caso original completo também passa: **1 teste, 12 verificações, 50 casos filtrados**, com serviços descartáveis próprios, migrations reais, outbox, Gateway, HTTP assinado, fila e consumidor reais. Agora o teste exige explicitamente `SUCCEEDED` e uma tentativa da entrega do estorno antes de consultar o consumidor.
- Regressão local do worker: **9 testes e 33 verificações**, sem falha.
- Biome e `git diff --check`: limpos.

`claimDue` agora compara com `statement_timestamp()` e grava o lease e `updated_at` na mesma instrução SQL, preservando a duração exata. Mantém `FOR UPDATE SKIP LOCKED`, incremento de tentativa, limite e transação existentes. Não há espera artificial, retry novo, timeout maior, migration ou alteração de contrato financeiro. Reagendamento absoluto já contratado pelo port permanece igual; esta prova qualifica seleção e reserva, não todo relógio dos demais agendadores.

## Limites da evidência

A memória local ficou abaixo da margem de 4 GiB. Por isso o SQL rodou no GitHub em `qa/multiplayer-clock-20261204`, com um workflow de diagnóstico restrito a essa branch. A edição desse workflow e o wrapper de diagnóstico **não entram na branch da implementação** nem substituem o CI obrigatório. A primeira execução de diagnóstico, `47262742716`, tinha um arquivo local com codificação inválida e não conta como reprodução; o UTF-8 foi corrigido antes da execução vermelha válida acima.

Logs ignorados: `.cache/mp-webhook-clock-red.log` e `.cache/mp-webhook-clock-green.log`. Nenhum banco compartilhado, staging ou produção foi acessado. Tipos globais e CI integral da correção permanecem pendentes até a próxima execução canônica.
