# MP-13: consumidores da revisão financeira

01/12/2026. Checkpoint 3 da revisão por captura, concluído e revisado em ambiente privado. Sem deploy, nova cobrança, estorno solicitado ou alteração de cliente.

Pix, boleto/cartão avulso, cartão síncrono, primeira cobrança de assinatura, ciclos e reconciliação usam a observação vinculada à revisão original do Payment. As fontes legadas conhecidas também passam pelo leitor estrito: ausência de prova efetiva não recorre ao parser anterior que poderia fabricar uma data. Advertências qualificadas ficam na própria fonte antes de REVIEW da fila. O GET precede o dedupe, inclusive para um recibo pago já consumido.

O Payment é localizado antes da rede e relido depois; mudança de versão exige GET novo pelo retry existente. A corrida de inserção de ciclo também deixou de reaproveitar a resposta antiga depois de recarregar o vencedor. O save conserva a reserva original de quinze segundos até o commit SQL. A primeira captura conserva ainda a conferência de sua referência explícita ao contrato de assinatura.

Uma cobrança recorrente desconhecida ainda não tem captura própria para invalidar. Seu sinal negativo conserva o recibo em REVIEW sem fabricar um filho ou dinheiro. A identidade do ciclo existente precisa corresponder ao pai/consumidor/método antes do GET. Estorno local confirmado prevalece sobre uma resposta paga antiga. Somente marcação manual pode ser resolvida por nova prova paga específica; contestação e devolução observada conservam auditoria aberta.

## Revisão e testes

Quatro regressões de consumidores reais falharam antes da ligação: Pix retornava conferência sem persistir a advertência; boleto/cartão e a varredura legados ainda usavam a leitura anterior. Depois da mudança, os quatro persistem o mesmo sinal sem outro `payment.paid`. Casos adicionais cobrem primeira captura, cartão síncrono, ciclo cujo dedupe já estava consumido e referência estrangeira.

A revisão encontrou a confirmação da primeira cobrança fora dos cinco leitores inicialmente pesquisados. Ela foi incluída antes de fechar o checkpoint. Não se manteve esse caminho como exceção ao CAS ou ao prazo SQL.

Algumas fixtures legadas mudavam apenas `getCardCharge`; passaram a configurar explicitamente também a observação atual do cartão. O fake continua recusando provas não configuradas por padrão. Nenhum leitor produtivo foi afrouxado para aceitar a fixture, nenhum guard foi desligado e as asserções de pagamento, período, auditoria e evento foram conservadas. O caso de valor divergente agora também exige a exceção finita de conferência.

- Payments: **694 passaram, 332 pulados, zero falhas**, 2.480 asserções em 74 arquivos. Pulados não qualificam SQL.
- PostgreSQL descartável completo: **285 passaram, cinco pulados, zero falhas**, 1.436 asserções em 21 arquivos, 52,03 segundos. Os cinco casos comerciais exigem outro opt-in.
- Os testes SQL novos percorrem fila durável, worker, handler real, parser de payload nativo controlado, Payment, diário/cabeça/outbox e conclusão REVIEW. Uma leitura paga seguinte fecha somente a marcação manual. Nenhuma chamada financeira real é feita.
- Tipos completos de Payments e formatação passaram. Nenhuma migration adicional ou variável nova.

Recibos locais: `.cache/mp13-settlement-consumers-{red,payments,types,all-db,targeted}.log`. Ainda faltam a projeção por captura em Members, estorno externo integral, consumidor financeiro/primeira concessão e revisão integrada. A homologação externa do boleto pago continua pendente. Este checkpoint não encerra MP-13 nem o Multiplayer.
