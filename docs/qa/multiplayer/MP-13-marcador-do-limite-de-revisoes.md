# MP-13: marcador do limite de revisões

01/12/2026. Primeiro bloco do plano `2026-12-01-capacidade-da-fonte-financeira.md` revisado no domínio e nas entradas/DTOs. O limite completo ainda não está corrigido até a projeção/leitura de direitos: o contrato de indisponibilidade, diário, guards SQL e normalizador continuam pendentes. Lote privado, sem publicação ou dados reais.

O teste vermelho reproduziu perda do novo alerta com 64 ocorrências manuais já resolvidas. Com 63, o histórico aceitava o alerta; com 64, o agregado rejeitava o append antes do save e o registro permanecia aparentemente regular. A reprodução não demonstra ocorrência em produção.

O primeiro alerta que excede o histórico agora guarda `providerFinancialReviewLimit`, sem alterar as 64 ocorrências. O marcador tem ID próprio, pagamento/consumidor/método/valor nativos, revisão original, motivo e instante real de observação, além do limite exato. Forma inválida, identidade estrangeira, versão futura ou desassociação do histórico falham na restauração. Nova observação conserva o primeiro marcador. Não é prova monetária, operação de refund ou ator humano.

O diagnóstico administrativo compartilhado permanece pendente com esse marcador. Entradas de compra e assinatura o recusam antes de qualquer efeito; o DTO público o omite. Getters e snapshots fornecem cópias defensivas. Um fechamento legítimo posterior de uma ocorrência manual antiga pode registrar o dinheiro verdadeiro, preservando o marcador de capacidade. PAID não remove a limitação. A confirmação integral também confere que sua leitura começou depois desse alerta.

## Verificação

- Sete testes direcionados passaram, zero falhas, 40 asserções: 63/64, origem/revisão/histórico, repetição, injeção, DTO, cópias, restauração inválida e fechamento posterior sem apagar a limitação.
- As tabelas adversariais dos serviços de compra e assinatura também conferem os campos privados de prova integral e capacidade, com zero criação/efeito antes da recusa.
- Payments sem banco: 754 passaram, 362 pulados, zero falhas, 2.732 asserções em 79 arquivos.
- Tipos completos de Payments e Biome dos oito arquivos passaram; whitespace limpo.

Recibos: `.cache/mp13-provider-review-capacity-{red,unit}.log` e `.cache/mp13-review-limit-marker-{payments,types}.log`.

## Ligação obrigatória seguinte

Essa metadata isolada ainda não torna a cabeça financeira antiga indisponível para Members. O próximo bloco acrescenta o contrato explícito de indisponibilidade e depois o aplica no diário/SQL e na normalização V3/política V7. Não habilitar nem promover o código antes de concluir essas ligações e sua revisão. O diagnóstico não substitui a proteção da autoridade.

A nova chave exige auditoria histórica readonly antes de implantação. Nenhuma chave desconhecida foi apagada ou reclassificada. Nenhuma migration, variável ou serviço externo foi alterado neste checkpoint.
