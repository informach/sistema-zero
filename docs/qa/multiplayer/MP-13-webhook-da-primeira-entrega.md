# MP-13: webhook da primeira entrega

01/12/2026. Checkpoint parcial do bloco 3 da primeira entrega. O bloco continua aberto para confirmação síncrona, polling, atestação de contexto e ordem da captura inicial. Members ainda precisa ligar a nova entrada à unidade financeira; o consumidor público continua 503. Não publicar o lote parcial.

Um teste vermelho demonstrou que o caminho anterior criava comprador mesmo com a consulta financeira indisponível. O webhook novo agora só segue com uma captura qualificada da compra original, consultando a fonte atual antes de Auth. Depois da confirmação/binding do comprador, relê o contrato/buyer e executa outra consulta real. Pendência, alerta, estorno ou prova vencida não enviam concessão, não consomem a entrega e não disparam boas-vindas. Uma conta criada enquanto havia dinheiro confirmado pode permanecer vinculada se o estorno acontecer durante Auth; ela não recebe a concessão e uma reentrega não cria outra conta.

O consumidor esperado é recebido separadamente do aviso, a partir do contexto atestado do Gateway. Os valores efetivos de data/período vêm da captura atual, evitando que o aviso redefina o início do prazo. O grant transmite referência pequena e oferta comercial completa por `FinancialPurchaseDeliverySchema`, sem transportar o corpo financeiro de até 2 MiB ou aceitar autoridade escolhida no payload. O envelope tem teto de 72 KiB em UTF-8, rejeita campos desconhecidos, versões futuras, downgrade e origem incompatível. O receiver de Members ainda precisa interpretar e verificar esse envelope antes de habilitar o lote.

O cliente assina `grant:<paymentId>:<eventId>` para a entrada financeira. Repetição do mesmo evento mantém a identidade; outra versão/evento não é descartada pelo recibo genérico anterior. O corpo inteiro e esse identificador integram a assinatura HMAC. Grants legados mantêm sua identidade anterior neste checkpoint e continuam no trabalho a integrar.

Verificação e revisão:

- Core/commerce e Funil: 1.057 passaram, 25 pulados, zero falhas, 227.992 asserções em 91 arquivos.
- Entrega/recuperação: 25 passaram, zero falhas. Matriz com pendência, estorno, captura diferente, identidade ausente, valor, ledger recorrente, data ausente/futura, revisão, capacidade, contrato e dono. Prova também estorno durante Auth, cache vencido depois do Auth, dados originais, período/cupom, reentrega e falha do espelho depois do recibo.
- Entrega e transporte juntos: 38 passaram, zero falhas, 255 asserções. O teste de transporte verifica a assinatura real do corpo/identificador e a distinção entre consumidor de borda e financeiro.
- Tipos completos de Core passaram; Astro conferiu 485 arquivos, zero erros/avisos e doze sugestões. Biome dos oito arquivos e whitespace passaram. A revisão corrigiu o contexto do literal de versão da fixture, seu contador de consultas e a estabilidade do snapshot imutável entre observações.

O gateway falso genérico continua retornando 503 para autoridade financeira. Os casos positivos configuram explicitamente fatos controlados com conta/fonte/contrato/captura próprios; não constroem dinheiro a partir do aviso recebido. Esses são testes da composição de aplicação e transporte, sem homologação de Auth, bancos reais ou consumidor público.

Recibos `.cache/mp13-first-delivery-{no-authority-red,no-authority-green,recovery-matrix-second,core-funnel-reviewed,reviewed-targeted,core-types,funnel-types-reviewed}.log`. Sem migration, nova variável ou alteração em staging/produção.
