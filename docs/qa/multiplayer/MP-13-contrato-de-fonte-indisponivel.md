# MP-13: contrato de fonte indisponível

01/12/2026. Bloco B da capacidade financeira concluído e revisado. Código privado, sem publicação. O diário SQL ainda não produz esse estado; normalizador V3 e política V7 continuam pendentes.

`facts.unavailable` admite somente três causas: limite de histórico do provedor, quantidade de capturas e bytes da fonte. Exige capturas vazias, conservando o cabeçalho financeiro real. A lista vazia nessa representação significa conjunto desconhecido, nunca ausência comprovada de dinheiro. Sem o campo, a serialização e o hash históricos permanecem idênticos.

Members devolve revisão explícita `SOURCE_UNAVAILABLE`, sem ID de pagamento inventado e sem janela de cobertura financeira. A composição com ajustes administrativos conserva a revisão em vez de tratá-la como zero financeiro conhecido. A política de execução ainda precisa ser ligada e versionada no bloco D.

Na revisão, os tipos de Members detectaram a falta de exportação do novo tipo pelo ponto público de commerce. Corrigidos os exports de tipo e causas; a nova execução completa de tipos de Members terminou com código zero. Tipos completos de Core também passaram.

Verificação executada:

- Core e Members completos: 7.614 passaram, 834 pulados, zero falhas, 295.141 asserções em 696 arquivos.
- Após a correção do export público: 55 testes direcionados passaram, zero falhas, 1.434 asserções em três arquivos.
- Biome dos seis arquivos passou e os tipos completos de Core/Members passaram. O primeiro teste vermelho está em `.cache/mp13-source-unavailability-contract-red.log`; recibos finais em `.cache/mp13-source-unavailability-contract-final.log` e `.cache/mp13-source-unavailability-members-types.log`.

Não houve migration aplicada, requisição bancária, variável nova ou alteração em staging/produção. Não publicar este checkpoint isoladamente.
