# MP-13: contrato de revisão por captura

30/11/2026. Primeiro checkpoint da revisão na fonte. Somente contrato compartilhado e testes; não há produtor novo habilitado nem revisão financeira aplicada a cliente.

O Core define o registro estrito de proveniência `AUTHENTICATED_PROVIDER_DETAIL`, com identidade local/nativa, consumidor, método, principal e até 64 ocorrências auditáveis. A observação tem relógio próprio; resolução monetária exige instante efetivo separado. Uma resposta positiva simples só representa resolução de marcação manual, nunca de contestação/devolução. O agregado e seus chamadores ainda precisam provar e gravar essa resolução.

Cada captura financeira admite `providerReview` opcional sem default. Ausência mantém a representação histórica; null, registro malformado, metadata livre e vínculo divergente são recusados. Resolução paga precisa coincidir com a data da captura. Resolução integral precisa corresponder a REFUNDED e ao mesmo instante registrado, sem presumir efeito a partir da solicitação.

Revisão local: uma regressão falhou antes do campo novo. Os testes passaram depois, cobrindo hash/JSON canônicos anteriores idênticos, cópia defensiva, dono/ID/principal, alvo Pix/Cobranças, cronologia, duplicatas, recusa de resolução indevida e limite exato de 64 ocorrências válidas versus a 65ª.

Verificação: **5.353 testes de Core/Payments passaram, 316 pulados, zero falhas**, 270.868 asserções em 336 arquivos. Tipos completos de Core, Payments e Members passaram; Biome dos cinco arquivos limpo. Recibos em `.cache/mp13-capture-review-contract-{red,runtime,core-types,payments-types,members-types}.log`.

Ainda não concluídos: metadata reservada/privada no Payment, gravação do sinal por leitura autenticada, fence contra writer antigo, projeção financeira e autoridade de execução. O contrato não substitui esses itens e não encerra MP-13. Snapshots históricos não foram reescritos; nenhuma migration ou publicação ocorreu neste checkpoint.
