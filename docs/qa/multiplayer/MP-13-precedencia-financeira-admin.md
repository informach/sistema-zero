# MP-13: precedência administrativa antes da união financeira

Data: 30/11/2026. Checkpoint local da composição por matrícula. MP-13 continua aberto; o consumidor novo do Funil permanece em 503. Nenhuma chamada financeira real, deploy ou alteração de dados de clientes.

## Cálculo

`normalizeFinancialCaptures` preserva pagamento, instante real de pagamento e limites de cada período confirmado. `normalizeFinancialCoverage` mantém seu contrato anterior e reutiliza esse cálculo para a união financeira. A união compartilhada copia os arrays do chamador.

`normalizeEntitlementFinancialCoverage` exige fonte e escopo da matrícula e interpreta o histórico administrativo completo antes de unir os intervalos. Uma revogação ou expiração administrativa corta o dinheiro anterior no instante registrado. Uma restauração posterior não recupera esse período antigo, mesmo que o vencimento financeiro original seja maior que o prazo pedido ao Admin.

Capturas pagas durante a suspensão não ativam seus períodos futuros depois da restauração. Uma captura estritamente posterior à restauração pode sustentar seu próprio período, começando no máximo entre o início confirmado e a liberação, e terminando no mínimo entre seu fim/estorno e a próxima suspensão. Extensão de matrícula ativa não reduz um período pago legítimo. Cancelar renovação continua preservando o período confirmado.

O cálculo conserva todos os comandos, inclusive revogar e restaurar no mesmo milissegundo: uma lacuna vazia no resumo manual não apaga a barreira para dinheiro anterior. Pagamento e restauração no mesmo instante, sem ordem comum entre os serviços, ficam em conferência. O código não escolhe uma ordem arbitrária. Revogação anterior sem instante conhecido, intenção V1 desconhecida, histórico incompatível, captura financeira incompleta e escopo inválido também não produzem uma fonte positiva confirmada.

A concessão manual continua sendo a fonte independente já calculada pelo prazo efetivamente pedido. Este cálculo não mistura manual com financeiro nem remove permissões de outra matrícula ou licença. A versão retornada continua sendo a versão financeira bruta; a cabeça de hospedagem atribui sua própria revisão normalizada.

## Custo e limites

O parser financeiro conserva o limite de 4.096 capturas e 2 MiB. O histórico administrativo conserva o limite de 4.096 ações e a validação de cada registro contra o escopo real. As ações são ordenadas uma vez e cada captura encontra sua faixa administrativa por busca binária. A composição não faz o produto cartesiano de capturas e ações.

## Evidência

- Domínio: 63 testes passaram, zero falhas, 5.290 asserções, quatro arquivos. O arquivo novo tem 18 cenários, incluindo matriz determinística de limites, compra avulsa com âncora futura, vitalício explícito, restauração menor, estorno e conflitos de autoridade.
- Mutação controlada: ao remover apenas a aplicação das faixas administrativas, seis dos 16 testes então existentes falharam. Restaurada a implementação, os 61 testes daquele lote passaram. Depois foram acrescentados os dois cenários finais acima. A mutação foi revertida no `finally`; não existe variante alternativa produtiva.
- PostgreSQL/HTTP: suíte completa Multiplayer com 110 testes passando, zero falhas, 519 asserções, 18 arquivos. A fixture executa extensões, revogação e restauração pelo serviço real do Admin; lê matrícula e auditoria sob o lock do proprietário; e combina esse histórico com uma compra controlada. O dinheiro antigo termina na revogação, enquanto a janela manual continua limitada ao novo pedido. Não há chamada ao provedor nesse ensaio.
- Regressão Members: 2.879 testes passaram, 834 pulados, zero falhas, 26.486 asserções, 427 arquivos. Gates SQL pulados nessa suíte não foram contados como integração executada.
- Typechecks completos de Members e Multiplayer passaram, incluindo o projeto separado dos testes Multiplayer. Biome conferiu os cinco arquivos de código/testes sem erros, avisos ou mudanças; `git diff --check` passou. Não há alteração de schema ou migration neste lote.

Recibos locais: `.cache/mp13-admin-financial-*.log`. Os dados financeiros de teste são controlados, sem se apresentar como prova de provedor ou comprador Auth.

## Integração ainda obrigatória

O adaptador real ainda precisa conferir a matrícula atual, o snapshot original de benefícios, a conta confirmada e a cabeça financeira fresca sob os locks. A conferência deve ocorrer depois da espera e novamente antes do commit; um hash íntegro não renova o lease de quinze segundos. Capturas devem ser normalizadas uma vez por fonte/âncora e reaproveitadas na composição dos produtos, sem repetir o parser grande por produto.

Ainda falta aplicar esses resultados às cabeças normalizadas e à concessão/revogação na mesma unidade financeira; reagir às ações reais do Admin com reprojeção; completar concessão inicial manual e licença institucional; cobrir os caminhos antigos/síncronos; e concluir o consumidor HTTP financeiro. Este checkpoint é o cálculo de precedência, não o aceite integrado nem autorização de implantação isolada.
