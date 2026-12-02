# Ciclos confirmados sem entrega incremental — P1-05

**Objetivo:** pagamento de ciclo confirmado fora de ordem e ignorado pelo
planejador não desaparece do acompanhamento operacional.
**Especificação:** revisao-complementar-p1-05.md, ciclo pago já coberto.
**Execução:** inline pela coordenação, executing-plans, sem DDL ou dependência.

## Regra

Não chamar o caso de "já coberto": a maior data final de uma operação não
prova cobertura de todo o período anterior, especialmente com lacunas ou
operação ainda pendente. Mostrar o fato exato: ciclo verificado, componente
recorrente financiado e sem operação própria para aquele pagamento. Excluir
snapshot/pedido/componente já retidos por outra revisão, cuja causa já aparece.

O resultado operacional é requires_review/no_incremental_operation por ciclo,
com paymentId, paidAt, período e componentIds envolvidos. Ele é derivado das
linhas duráveis existentes, sem ledger novo nem decisão monetária fictícia.
Não marcar componente/assinatura inteira como inválida: outras entregas e
direitos permanecem; não criar licença retroativa ou alongar vigência por isso.
Destinação financeira/estorno pertence à P1-07, não a uma confirmação automática.
Até existir destinação explícita, o fato continua visível; não inventar ACK.

## Construção e testes

- [x] RED SQL: confirmar renovação de janeiro, entregar, depois confirmar
  captura inicial de dezembro. Após5min, atenção precisa listar o ciclo sem
  operação; pedido continua fulfilled, mesmos comandos Members e mesmas
  operações. Reentrega repete o fato sem duplicar ciclo ou entrega.
- [x] Criar cycle-attention.ts com unplannedPaidCycles(detail), projeção readonly
  dos ciclos verificados, financiados e sem operação da mesma charge/componente.
  DTO expõe somente o fato e requires_review/no_incremental_operation.
- [x] Store.attention inclui existência desse mesmo fato após5min de registro
  do ciclo, com joins escopados por pedido/charge/componente, usando índices
  existentes por pedido/componente. Paginação e demais alertas mantidos.
- [x] FamilyOrderAttention inclui unplannedCycles; serviço calcula a projeção
  sem escrever estado ou retirar direitos. Rotas internas/paginação conservadas.
- [x] Prova SQL de componentes independentes: ciclo sem operação de plano não
  atribui o problema ao avulso já entregue; momento anterior5min não qualifica
  sozinho. Não classificar pagamento sem período ou componente sem financiamento.
- [ ] Rodar SQL/regressões e Biome/diff; revisar delta; publicar em staging e
  qualificar tipos/SQL remotos. Sem cobrança/produção/ativação comercial.

P1-18 deve apresentar o ciclo e os componentes à operação, sem traduzir
requires_review em reembolso já feito ou perda do acesso atual da família.
Este recorte não resolve045004 nem a recuperação de avisos financeiros perdidos.

RED SQL0/1→GREEN49/384, contratos152/646, sem falhas/skips. Revisão independente
readonly sem achados; Biome/diff limpos. Publicação/tipos/SQL/rollout pendentes.
