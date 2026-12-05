# Recepção autenticada da primeira entrega financeira

Detalhamento do bloco 4 de `2026-12-01-primeira-entrega-financeira.md`. Executar os itens em sequência, revisar cada checkpoint e continuar para o bloco 5. Não publicar nem habilitar o consumidor financeiro parcial.

1. [x] Definir no Core o contrato estrito do corpo completo do grant financeiro, conservando os campos planos existentes e conferindo sua correspondência com o recibo original. Identificadores, datas, política, prazo, termos, oferta, assinatura e fulfillment não podem divergir. O contexto autenticado nunca vem do corpo. Limitar bytes UTF-8 do corpo completo sem impedir um recibo válido no teto atual. Testar divergências, limites e isolamento dos objetos.
2. [x] Restringir a rota paga existente do Gateway ao HMAC do Funil. Retirar headers reservados do chamador, injetar o consumidor financeiro real e a credencial interna existente antes da re-assinatura. Conferir limites e erros com o Gateway real; preservar a rota manual autorizada a indicações/instituições.
3. [x] Preservar o campo financeiro na entrada de Members e validar os bytes brutos assinados antes de qualquer dedupe ou fluxo legado. Conferir o contexto atestado. Entrada financeira sem receptor completo retorna erro transitório, sem consultar catálogo, conceder, marcar entrega ou emitir aviso. Testar versões, null, campos extras, cabeçalhos, limites e reentrega.
4. [x] Integrar a conferência da conta existente em Auth e a atualização financeira autenticada fora de SQL, derivando o contrato de entrega a partir do recibo original. Conferir a titularidade da compra aceita no Funil e a conta atual, sem criar conta a partir do grant. Revisar os contratos das portas existentes antes de acrescentar uma nova.
5. [x] Revisar o conjunto com testes reais de HTTP/HMAC e regressão dos grants manuais/legados. Registrar evidências e atualizar o plano principal. A primeira concessão atômica pertence ao bloco 5 do plano principal e continua pendente até seu próprio review.

## Transporte

Avanço do item 4: `MP-13-conta-ativa-da-compra.md` registra o status explícito na consulta interna existente de Auth e o adaptador estrito de Members. A composição, a derivação do contrato e a revisão HTTP/SQL foram concluídas no recibo MP-13-recepcao-financeira-composta.md.

O recibo financeiro já tem teto de 72 KiB; o corpo existente também repete fulfillment e termos para compatibilidade. O teto do corpo completo deve comportar essa duplicação e campos pequenos, com teste de UTF-8 perto do limite. A observação financeira de até 2 MiB permanece exclusivamente nas consultas privadas. A validação de Members usa o JSON bruto assinado para não aceitar campos removidos pela normalização do framework.

## Referência consultada

A [documentação de configuração do Elysia](https://elysiajs.com/patterns/configuration.html#normalize) descreve a remoção de campos não declarados com `normalize: true`. Declarar o campo preserva o recibo, mas a validação estrita do corpo original continua necessária para não aceitar silenciosamente dados descartados.
