# MP-13: transporte e vínculo da atualização financeira

Checkpoint local de 30/11/2026. MP-13 continua aberto. Sem publicação, chamada à Efí ou dados reais.

## Implementação

O cliente do Funil reutiliza a rota privada existente `POST /payments/internal/entitlement-sources/observe`. Assina método, caminho e corpo com sua própria credencial de borda. O consumidor referido no corpo não substitui essa identidade; a re-assinatura para Payments continua no Gateway.

A resposta tem orçamento de 2 MiB mais 4 KiB de envelope, aplicado ao stream antes de decodificar e interpretar JSON. O tamanho declarado não substitui a contagem real. UTF-8 inválido, JSON quebrado e excesso de bytes falham fechados. O prazo inclui o corpo; cancelar um upstream parado não prolonga a espera. Um buffer e uma única corrida de prazo evitam acumular metadados e callbacks por fragmento.

`makeAcceptedPurchaseFinancialRefresh` confere a compra aceita, a conta já vinculada e a fonte exata antes do RPC. Depois verifica consumidor esperado de contexto confiável, versão, eventId, hash recalculado, fonte, contrato original, intervalo de cobrança e lease absoluto de quinze segundos. Ponteiros editáveis do lead não autorizam a consulta. Compra sem comprador confirmado não pode registrar conta por esse serviço.

O resultado é a observação atual, inclusive pendência e estorno. O serviço não concede acesso nem marca entrega. A transação de Members continuará decidindo e gravando os direitos.

## Evidência

- Novos testes de transporte e aplicação: **18 passaram, zero falhas, 49 asserções**, dois arquivos. Repositório em memória e respostas controladas, sem alegar homologação Payments/Auth.
- Funil completo após revisão: **969 passaram, 25 pulados, zero falhas, 227.581 asserções**, 84 arquivos. Casos de banco ficaram explicitamente pulados; não há mudança de SQL ou migrations.
- Astro: **484 arquivos, zero erros, zero avisos e 12 hints**.
- Retirar a conferência da conta fez falhar a negativa de propriedade. Ampliar o orçamento fez falhar a negativa de stream. Restaurados ambos, os direcionados voltaram a passar.
- Biome: seis arquivos limpos. `git diff --check` limpo.

Recibos: `.cache/mp13-refresh-targeted-reviewed.log`, `.cache/mp13-refresh-funnel-all-reviewed.log`, `.cache/mp13-refresh-ownership-mutation-red.log`, `.cache/mp13-refresh-budget-mutation-red.log` e `.cache/mp13-refresh-funnel-types-reviewed.log`.

## Continuidade obrigatória

Conectar endpoint S2S, coordenação entre réplicas e aplicação automática em Members, sem rede dentro de locks. Dimensionar as consultas sem consumir o orçamento de checkout. Revalidar após esperas e preservar a quarentena administrativa. Concluir reação do Admin, concessão/revogação, consumidor financeiro e caminhos legados antes da habilitação.
