# MP-13: leitura financeira vinculada à fonte

01/12/2026. Checkpoint interno da entrega 3. Implementação privada, sem publicação, chamada financeira real ou alteração de cliente. A integração dos handlers e a normalização continuam pendentes.

O leitor carrega a revisão do pagamento antes do GET autenticado e relê a mesma identidade depois. Mudança de versão exige uma nova consulta pelo retry existente. Estorno local confirmado prevalece sobre resposta positiva antiga. Advertência qualificada é persistida no Payment e no diário antes do resultado REVIEW; valor divergente conserva o sinal de divergência existente. Nenhuma data monetária vem do callback ou do relógio local.

Uma confirmação paga pode resolver somente a marcação manual, mediante identidade, principal e instante pago próprios. Contestação e devolução observada continuam abertas. A resolução recarrega a versão efetivamente salva antes de qualquer gravação seguinte. O save retornado pelo leitor está vinculado ao agregado observado e ao início original do GET.

O repositório transmite esse início ao PostgreSQL como contexto local da transação, depois do lock da fonte. A migration customizada privada 0041 exige o contexto pertencente ao pagamento ao fechar uma ocorrência. Um constraint trigger diferido confere novamente os 15 segundos depois do trabalho de diário/outbox. Não existe variável de ambiente nova, campo público para fornecer a prova ou relógio reiniciado depois de uma espera.

## Revisão e evidências

- Payments sem banco: 686 passaram, 329 pulados, zero falhas; 2.448 asserções em 73 arquivos. Os pulados não qualificam SQL.
- PostgreSQL descartável completo: 282 passaram, cinco pulados, zero falhas; 1.412 asserções em 21 arquivos. Os cinco casos comerciais exigem outro opt-in.
- A regressão de expiração durante a publicação aceitou indevidamente o commit antes da proteção. Depois, recusou com `23514`, constraint exata `provider_settlement_read_lease`, sem restaurar autoridade. Conferência direcionada final: um passou, zero falhas, três asserções.
- Casos cobrem sinal negativo antes de REVIEW, resolução manual com nova versão, advertência e estorno concorrentes durante o GET, expiração na releitura local, save sem renovar prazo, principal divergente, contexto ausente/estrangeiro e rollback real.
- Tipos completos de Payments passaram. A revisão confirmou que o repositório não atualiza a versão do agregado em memória: o leitor recarrega explicitamente depois de resolver a marcação manual.

Recibos locais: `.cache/mp13-owned-settlement-{payments,types,all-db,expiry-red,expiry-constraint}.log`. A migration 0041 nunca foi aplicada a staging ou produção. Não promover este checkpoint isoladamente: faltam os consumidores canônicos, a projeção por captura, o estorno externo, a primeira concessão e a revisão integrada de MP-13.
