# Contratos dos testes SQL de Payments em 04/12/2026

O CI geral `47288463698` passou nos quatro grupos de tipos, kernel, navegadores, suíte do Estúdio e fundação Multiplayer. Parou em cinco testes DB de Payments. Esta correção modifica somente três arquivos de teste, preservando o comportamento do produto.

| Causa verificada | Ajuste da prova |
| --- | --- |
| A criação da assinatura também registra `FINANCIAL_SOURCE_CHANGED_EVENT`. A prova de calendário contava somente `subscription.created`. | Conferir exatamente os dois eventos permitidos e recusar evento financeiro adicional, sem trocar o número esperado às cegas. |
| A fixture de captura tardia mudava `getCardCharge`, mas conservava a observação nativa inicial com status anterior. | Usar o apoio existente `observeCurrentCardCharges` nesta fixture de ciclo de vida, mantendo o serviço real, SQL real e a identidade da cobrança. |
| Depois de perder a resposta da operadora, os serviços agora recuperam a criação durável como `UNKNOWN`; a prova ainda esperava a exceção anterior. | Conferir o registro recuperável e repetir após expiração/cleanup: mesmo id, estado `UNKNOWN`, uma única criação no provedor. Conflito de payload continua recusado. |

Provas: as cinco falhas estão no log do CI geral. Os três arquivos corrigidos passaram localmente em PostgreSQL descartável criado pela ferramenta oficial com rótulo de propriedade e removido no `finally`: 12 testes, nenhuma falha.

[Rodada isolada 47300257110](https://github.com/informach/sistema-zero/actions/runs/47300257110), SHA `7a6f485eef859151062d0d0ca2d1e307c27a1180`: comando completo `bun --no-env-file test ./tests/db`, 244 testes aprovados, 149 explicitamente ignorados por seus contratos de ambiente, nenhuma falha, em 30 arquivos. As provas dos cinco casos corrigidos foram executadas, sem skip. Tipos completos de Payments: saída zero.

Os skips não são aprovações de cenários de outros ambientes. A qualificação própria da fundação e o CI geral continuam necessários. Esta rodada não substitui o restante do CI geral que foi interrompido na falha. Nenhum banco compartilhado, cobrança real ou deploy foi feito.
