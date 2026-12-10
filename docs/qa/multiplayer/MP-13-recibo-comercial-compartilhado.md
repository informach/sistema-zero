# MP-13: recibo comercial compartilhado

01/12/2026. Primeiro bloco do plano de primeira entrega concluído e revisado. A entrega financeira, Auth e o consumidor público ainda não estão ligados. Não habilitar ou promover este checkpoint isoladamente.

Core/commerce passa a ser o único proprietário do contrato comercial V1/V2, parser, classe de erro e fingerprint. O caminho público anterior do Funil reexporta os mesmos símbolos e conserva a criação da cotação e a escolha de termos. As uniões antes importadas do catálogo são os mesmos valores literais. Não altera versão, campos, regras do parser, encoding ou hash históricos; não reescreve registros.

Members poderá conferir a oferta comercial inteira, incluindo preço, termos, política e produtos/benefícios, contra `purchaseContract.hash` de Payments, e derivar seu contrato de entrega separado. Não se equiparam esses dois hashes nem se importa código de serviço para Core.

Verificação:

- Core/commerce e Funil completo: 1.017 passaram, 25 pulados, zero falhas, 227.807 asserções em 90 arquivos.
- PostgreSQL descartável de contratos aceitos: sete passaram, zero falhas, 52 asserções. Preserva imutabilidade, fonte, recibo, concorrência e rollback da fatura.
- Testes novos fixam o SHA-256 canônico UTF-8 de um recibo com nome acentuado, campos opcionais ausentes, V1 histórico, recusa de downgrade/V2 desconhecido, dinheiro/entrega incompatíveis, cópia isolada, benefícios/termos e semântica de crédito/empilhamento. Os testes anteriores do Funil continuam exercitando o mesmo contrato.
- Tipos completos de Core passaram; Astro conferiu 485 arquivos com zero erros, zero avisos e doze sugestões existentes. A revisão corrigiu o contexto dos tipos literais das fixtures. Biome dos quatro arquivos e whitespace passaram.

Recibos `.cache/mp13-shared-commercial-{receipt-tests,receipt-targeted,funnel-sql,core-types,funnel-types}.log`. Sem migration, variável nova ou serviço externo alterado. O passo seguinte confere fonte/captura atuais antes de criar comprador; compartilhar um recibo não prova pagamento.
