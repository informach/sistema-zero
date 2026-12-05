# MP-13: conciliação local com prova monetária

01/12/2026. Checkpoint do serviço local e de seu Admin revisado. MP-13 e o bloco financeiro completo continuam abertos. Não houve publicação ou operação financeira real.

Quatro reproduções ficaram vermelhas no serviço anterior: total original de cartão com REFUNDED tornava-se devolução integral; Pix DEVOLVIDO sem instante efetivo também; a data era a hora da consulta; uma recusa recebida depois de outra revisão local era reaplicada sobre a versão nova. O serviço agora usa o leitor canônico de dinheiro e aplica a observação operacional na fonte carregada antes da consulta, com CAS e prazo original real até o commit.

`observeRefund` deixou de aceitar SUCCEEDED. Só registra UNKNOWN/PENDING/REJECTED, sem produzir dinheiro ou data monetária. A prova integral qualificada mantém seu recibo e liquidação reais. Cartão continua incerto enquanto o contrato disponível só apresentar status e total original. UNKNOWN/PENDING não reenviam POST. A reserva e o controle de execução anterior ao efeito foram preservados.

Duas reproduções adicionais demonstraram que uma advertência aberta podia admitir novo pedido, inclusive depois de uma recusa. O agregado e a guarda SQL passaram a bloquear esse efeito. A releitura anterior ao envio também interrompe um executor quando a advertência foi registrada depois do claim e antes do POST. Um efeito incerto não é transformado em recusa para liberar nova tentativa.

O adapter Pix não seleciona mais o primeiro recebimento de uma coleção. Uma solicitação integral exige um recebimento completo e próprio, valor exato e ausência de outra devolução pendente/concluída. Consulta operacional também valida o recebimento e ID exatos. Vários recebimentos, identidade divergente e principal incompleto são recusados antes do endpoint da devolução. A observação externa integral continua aceitando a soma comprovada de recebimentos e parciais; isso não cria um executor de vários PUTs.

O Admin recebe apenas `financialReviewPending`, sem prova privada ou identidades das ocorrências. Informa a conferência e bloqueia a ação, inclusive com operação REJECTED. Operação incerta continua em acompanhamento. O texto e os testes antigos que equiparavam o total/status do cartão à devolução foram corrigidos. A documentação do pacote acompanha o contrato atual.

## Verificação

- Sete testes específicos do serviço passaram, 30 asserções. Conferem dinheiro, operação incerta, concorrência, prova vinculada, ausência de segundo efeito e interrupção antes do POST.
- Transporte controlado confere recebimentos múltiplos/divergentes e impede acesso ao endpoint de devolução nesses casos. Não usa banco real nem dinheiro.
- Payments completo: 737 passaram, 338 pulados, zero falhas; 2.658 asserções em 77 arquivos.
- PostgreSQL/Redis descartáveis: 291 passaram, cinco pulados, zero falhas; 1.506 asserções em 21 arquivos. Os casos novos conciliam pela aplicação real, com operação correspondente e supersedida, diário/prova/evento atômicos e zero reenvios. O cursor continua depois de linha inválida sem fingir confirmação monetária.
- Admin: quatro testes passaram, 22 asserções, zero falhas. Tipos completos de Payments e Admin passaram. Biome dos 16 arquivos e whitespace passaram.

Recibos em `.cache/mp13-local-refund-evidence-*`, `.cache/mp13-reviewed-new-refund-red.log` e `.cache/mp13-pix-owned-refund-receipt-red.log`. Uma correção de fixture resolveu o controle de fluxo do TypeScript sobre instante preenchido dentro de callback; não foi usado cast para alegar uma data inexistente.

## Pendências do bloco

Crédito em uso não foi liberado com base nessa nova observação insuficiente: há regressão que mantém APPLIED mesmo depois do cancelamento do destino. A revisão dos próprios leitores/reservas de crédito permanece aberta, inclusive a qualificação de reversões históricas. Não se está declarando esse subitem completo.

Também faltam a matriz integrada HTTP/worker/normalização, as provas adicionais de duas conexões/rollback na confirmação integral e os orçamentos de histórico/tamanho. O contrato documentado do cartão não fornece a prova completa exigida; não foi inventado um endpoint ou campo. Uma solicitação Pix de vários recebimentos fica retida para conferência, sem sequência parcial de efeitos não reservados. O bloco privado não deve ser publicado isoladamente.
