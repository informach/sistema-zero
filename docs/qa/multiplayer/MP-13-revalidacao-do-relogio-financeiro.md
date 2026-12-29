# MP-13: revalidação de instantes financeiros

Revisão local em 30/11/2026. Sem publicação ou dados reais.

## Defeito reproduzido

A divergência intermitente nos ensaios de estorno levou a uma reprodução determinística em PostgreSQL: um estorno registrado dois segundos à frente do relógio da autoridade gera um snapshot cuja captura ainda precede esse instante. A negativa inicial é correta. Entretanto, mesmo depois de o relógio real passar pelo instante registrado, as observações novas conservavam esse mesmo snapshot e a divergência temporal não podia ser resolvida. Não é um relato de ocorrência na produção.

Não foi relaxada a conferência de datas. O diário verifica o snapshot anterior e, quando os instantes de pagamento/estorno antes futuros passam a ser verificáveis pelo relógio real do banco, publica uma nova versão imutável, sob a mesma fence. Snapshot, cabeça e ponteiro de outbox são gravados no mesmo commit. O snapshot anterior permanece intacto; o instante do estorno não é substituído pelo relógio atual.

Observações normais de fatos já verificáveis continuam sem criar versões. Observar novamente antes do instante futuro também não cria versão. Depois da revalidação, observações repetidas estabilizam na versão nova. Os consumidores conservam suas verificações de corpo, vínculo, versão atual e lease original. Essa mudança não concede curso ou hospedagem por si só.

## Evidência

- A reprodução falhou antes da correção na comparação entre o instante registrado e a captura antiga, após o relógio real já ter passado pelo corte.
- Diário em SQL descartável: **13 passaram, zero falhas, 78 asserções**. O caso novo inclui falha de outbox com rollback, retomada, disputa de duas conexões, uma única versão nova, preservação do corpo anterior e estabilização posterior.
- Payments completo: **507 passaram, 247 pulados, zero falhas, 1.508 asserções**, sessenta arquivos. Os testes SQL desse comando são pulados; a execução com banco descartável acima é a evidência SQL.
- Tipos completos de Payments passaram. Não houve mudança de schema, migração ou formato do contrato.

Recibos: `.cache/mp13-financial-clock-maturity-red.log`, `.cache/mp13-financial-clock-maturity-reviewed.log`, `.cache/mp13-financial-clock-maturity-all.log` e `.cache/mp13-financial-clock-maturity-types-reviewed.log`.

MP-13 permanece aberto até completar a composição automática, reação administrativa, concessão/revogação e consumidor integrado.
