# MP-13: consulta inicial da fonte financeira

Checkpoint local em 30/11/2026. Sem publicação, dados reais ou chamadas à Efí. É uma leitura de autoridade para preparar a primeira entrega; não concede nem restaura acesso por si só.

## Contrato implementado

`POST /payments/internal/entitlement-sources/current` recebe somente a fonte real, com tipo e UUID. Exige token interno e HMAC do consumidor proprietário. Reutiliza o diário transacional que já lê a cabeça atual completa, incluindo estorno e ledger. Não exige que o chamador fabrique evento, versão ou hash de um aviso que ainda não recebeu. A rota anterior `/observe` continua conferindo uma referência histórica verdadeira.

O Gateway permite a nova rota somente ao Funil, re-assina pelo consumidor real de Payments e injeta o token existente. Corpo limitado a 4 KiB, timeout de dez segundos, 1.200 pedidos/min/principal. Em Payments, as duas rotas compartilham o orçamento interno já separado do checkout. Não há variável de ambiente ou migration nova.

Core define o pedido estrito e a verificação da resposta atual. Fonte solicitada e dono esperado vêm do contexto confiável do chamador. A resposta não escolhe esses valores. Corpo/hash, envelope e lease original de quinze segundos continuam obrigatórios. O cliente do Funil conserva o teto de 2 MiB mais 4 KiB, prazo incluindo stream, cancelamento e descarte de resposta tardia.

A revisão com dois servidores HTTP locais reproduziu um redirecionamento 307 seguido pelo cliente financeiro. O transporte financeiro agora recusa redirects nas duas operações. O ensaio passou depois da correção e o segundo servidor não recebeu o pedido. As chamadas comerciais de outros tipos não tiveram seu comportamento alterado neste lote.

## Evidência e limites

- A regressão HTTP inicial falhou antes da rota existir; depois conferiu token, HMAC de caminho, proprietário real, corpo sem seleção de consumidor, fonte inválida, leitor ausente e configuração ausente.
- **120 testes passaram, zero falhas, 501 asserções**, quatro arquivos: Core, rotas reais de Payments, pipeline real do Gateway com encaminhamento controlado e transporte do Funil. Incluem recusa de outro proprietário, assinatura/caminho divergentes, limite de bytes reais, cancelamento, timeout, redirect e orçamento compartilhado sem interromper checkout.
- Diário financeiro existente em PostgreSQL descartável: **13 passaram, zero falhas, 78 asserções**. Conserva leitura da cabeça atual, integridade, filtros de dono, estorno, versão monotônica e revalidação temporal. Essa execução é separada das rotas HTTP com leitor controlado; não é uma alegação de toda a cadeia implantada em uma única topologia.
- Core, Members, Gateway, Funil e Payments completos: **9.458 passaram, 1.108 pulados, zero falhas, 528.070 asserções**, 888 arquivos. Os casos SQL deste comando são pulados e estão separados da evidência com banco descartável.
- Pacotes Multiplayer selecionados pelo runner: **216 passaram, zero falhas, 50.211 asserções**, 28 arquivos, incluindo SQL, kernel e clientes.
- Tipos completos de Core, Payments e Gateway passaram. Astro conferiu 485 arquivos com zero erros, zero avisos e 12 hints; tipos completos dos testes Multiplayer também passaram. O adaptador genérico de testes foi atualizado para recusar a consulta não configurada com 503, sem simular prova financeira positiva.

Recibos: `.cache/mp13-current-financial-lookup-http-red.log`, `.cache/mp13-financial-read-redirect-red.log`, `.cache/mp13-current-financial-lookup-targeted-reviewed.log`, `.cache/mp13-current-lookup-payments-sql.log`, `.cache/mp13-current-lookup-consumers-all.log`, `.cache/mp13-current-lookup-multiplayer-all.log`, `.cache/mp13-current-lookup-core-types.log`, `.cache/mp13-current-lookup-payments-types.log`, `.cache/mp13-current-lookup-gateway-types.log`, `.cache/mp13-current-lookup-funnel-types-reviewed.log` e `.cache/mp13-current-lookup-multiplayer-types-reviewed.log`.

Ainda é preciso ligar essa observação à primeira concessão/revogação, reobservar depois de resolver o comprador e completar o consumidor financeiro. `entitlement_source.changed` permanece sem confirmação prematura. MP-13 continua aberto.
